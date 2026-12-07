import type {
  IDataObject,
  IExecuteSingleFunctions,
  IHttpRequestOptions,
  IN8nHttpFullResponse,
  INodeExecutionData,
  JsonObject,
} from "n8n-workflow";
import { NodeApiError } from "n8n-workflow";

interface V2ErrorBody {
  error?: { code?: string; message?: string; requestId?: string; issues?: Array<{ path: string; message: string }> };
}

function parseJsonParameter(context: IExecuteSingleFunctions, name: string): IDataObject {
  const raw = context.getNodeParameter(name, "{}") as string | IDataObject;
  if (typeof raw !== "string") return raw;
  return raw.trim() ? (JSON.parse(raw) as IDataObject) : {};
}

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
