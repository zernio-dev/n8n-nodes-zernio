import type {
  IDataObject,
  IExecuteSingleFunctions,
  IHttpRequestOptions,
  IN8nHttpFullResponse,
  INodeExecutionData,
  JsonObject,
} from "n8n-workflow";
import { NodeApiError, NodeOperationError } from "n8n-workflow";

interface V2ErrorBody {
  error?: { code?: string; message?: string; requestId?: string; issues?: Array<{ path: string; message: string }> };
}

function parseJsonParameter(context: IExecuteSingleFunctions, name: string): IDataObject {
  const raw = context.getNodeParameter(name, "{}") as string | IDataObject;
  if (typeof raw !== "string") return raw;
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw) as IDataObject;
  } catch {
    throw new NodeOperationError(context.getNode(), `The "${name}" parameter is not valid JSON`);
  }
}

const ABSOLUTE_URL = /^([a-z][a-z\d+\-.]*:)?\/\//i;

export async function setIdempotencyKey(
  this: IExecuteSingleFunctions,
  requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
  if (requestOptions.method === "GET") return requestOptions;
  const custom = this.getNodeParameter("idempotencyKey", "") as string;
  const key = custom || `n8n-${this.getExecutionId()}-${this.getNode().id}-${this.getItemIndex()}-${Date.now()}`;
  requestOptions.headers = { ...requestOptions.headers, "Idempotency-Key": key };
  return requestOptions;
}

export async function mergeAdditionalBody(
  this: IExecuteSingleFunctions,
  requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
  const extra = parseJsonParameter(this, "additionalBody");
  requestOptions.body = { ...extra, ...((requestOptions.body as IDataObject | undefined) ?? {}) };
  return requestOptions;
}

export async function applyRawRequest(
  this: IExecuteSingleFunctions,
  requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
  if (ABSOLUTE_URL.test(requestOptions.url.trim())) {
    throw new NodeOperationError(this.getNode(), "Path must be relative to https://api.zernio.com/v2, e.g. /posts");
  }
  requestOptions.qs = parseJsonParameter(this, "query");
  if (requestOptions.method !== "GET") requestOptions.body = parseJsonParameter(this, "body");
  return requestOptions;
}

export async function throwV2Error(
  this: IExecuteSingleFunctions,
  items: INodeExecutionData[],
  response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
  if (response.statusCode < 400) return items;
  const error = (response.body as V2ErrorBody | undefined)?.error;
  const issues = (error?.issues ?? []).map((issue) => `${issue.path}: ${issue.message}`);
  const description = [error?.code, ...issues, error?.requestId ? `requestId ${error.requestId}` : undefined]
    .filter(Boolean)
    .join(" | ");
  throw new NodeApiError(this.getNode(), (response.body ?? {}) as JsonObject, {
    message: error?.message ?? `Zernio API v2 answered ${response.statusCode}`,
    description,
    httpCode: String(response.statusCode),
  });
}
