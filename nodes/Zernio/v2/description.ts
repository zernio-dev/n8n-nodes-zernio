import type {
  IHttpRequestMethods,
  IN8nRequestOperationPaginationGeneric,
  INodeProperties,
  INodePropertyOptions,
  INodeTypeDescription,
} from "n8n-workflow";
import { applyRawRequest, mergeAdditionalBody, setIdempotencyKey, throwV2Error } from "./hooks";
import type { V2Field, V2Operation } from "./operations";
import { V2_OPERATIONS, V2_RESOURCES } from "./operations";

export const V2_BASE_URL = "https://api.zernio.com/v2";

export const zernioV2RequestDefaults: INodeTypeDescription["requestDefaults"] = {
  baseURL: V2_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": "n8n-nodes-zernio (node v2)",
  },
};

const IDEMPOTENCY_KEY_DESCRIPTION =
  "A retry with the same key returns the first result. Give each input item its own key (e.g. an expression on the item), since one key on several items replays or refuses them. Leave empty to send a new key on every run.";

const show = (resource: string, operation: string) => ({ show: { resource: [resource], operation: [operation] } });

function urlOf(op: V2Operation): string {
  const url = op.path.replace(/\{(\w+)\}/g, (_, name: string) => `{{ encodeURIComponent($parameter.${name}) }}`);
  return url.includes("{{") ? `=${url}` : url;
}

function sendValue(field: V2Field): string | undefined {
  if (field.kind === "json") return '={{ typeof $value === "string" ? JSON.parse($value) : $value }}';
  if (field.kind === "list") return '={{ String($value).split(",").map((s) => s.trim()).filter(Boolean) }}';
  if (field.kind === "dateTime") return "={{ DateTime.fromISO(String($value)).toISO() }}";
  return undefined;
}

function propertyType(field: V2Field): INodeProperties["type"] {
  if (field.kind === "list") return "string";
  return field.kind;
}

function defaultOf(field: V2Field): INodeProperties["default"] {
  if (field.kind === "boolean") return false;
  if (field.kind === "number") return 0;
  if (field.kind === "json") return "[]";
  return "";
}

function fieldProperty(field: V2Field, displayOptions?: INodeProperties["displayOptions"]): INodeProperties {
  const property: INodeProperties = {
    displayName: field.displayName,
    name: field.name,
    type: propertyType(field),
    default: defaultOf(field),
    description: field.description,
  };
  if (displayOptions) property.displayOptions = displayOptions;
  if (field.required) property.required = true;
  if (field.in !== "path") {
    property.routing = { send: { type: field.in, property: field.name, value: sendValue(field) } };
  }
  return property;
}

const NEXT_PAGE_REQUEST = {
  qs: "={{ Object.assign({}, $request.qs, $response.body && $response.body.pagination && $response.body.pagination.nextCursor ? { cursor: $response.body.pagination.nextCursor } : {}) }}",
} as unknown as IN8nRequestOperationPaginationGeneric["properties"]["request"];

function operationRouting(op: V2Operation): INodePropertyOptions["routing"] {
  const preSend = [setIdempotencyKey, ...(op.jsonBody ? [mergeAdditionalBody] : [])];
  const routing: INodePropertyOptions["routing"] = {
    request: { method: op.method, url: urlOf(op), ignoreHttpStatusErrors: true },
    send: { preSend },
    output: { postReceive: [throwV2Error] },
  };
  if (op.paged) {
    routing.send = { preSend, paginate: "={{ $parameter.returnAll }}" };
    routing.operations = {
      pagination: {
        type: "generic",
        properties: {
          continue: "={{ !!$response.body && !!$response.body.pagination && $response.body.pagination.hasMore === true && !!$response.body.pagination.nextCursor }}",
          request: NEXT_PAGE_REQUEST,
        },
      },
    };
    routing.output = { postReceive: [throwV2Error, { type: "rootProperty", properties: { property: "data" } }] };
  }
  return routing;
}

const OPERATION_SELECTOR: INodeProperties = {
  displayName: "Operation",
  name: "operation",
  type: "options",
  default: "",
  noDataExpression: true,
};

function operationSelector(resource: string): INodeProperties {
  const ops = V2_OPERATIONS.filter((op) => op.resource === resource);
  return {
    ...OPERATION_SELECTOR,
    default: ops[0].value,
    displayOptions: { show: { resource: [resource] } },
    options: ops.map((op) => ({ name: op.name, value: op.value, action: op.action, routing: operationRouting(op) })),
  };
}

function collectionOf(op: V2Operation, fields: V2Field[]): INodeProperties {
  const isQuery = fields[0].in === "query";
  return {
    displayName: isQuery ? "Filters" : "Fields",
    name: isQuery ? "filters" : "fields",
    type: "collection",
    placeholder: isQuery ? "Add Filter" : "Add Field",
    default: {},
    displayOptions: show(op.resource, op.value),
    options: fields.map((field) => fieldProperty(field)),
  };
}

function pagingFields(op: V2Operation): INodeProperties[] {
  return [
    {
      displayName: "Return All",
      name: "returnAll",
      type: "boolean",
      default: false,
      description: "Whether to return all results or only up to a given limit",
      displayOptions: show(op.resource, op.value),
    },
    {
      displayName: "Limit",
      name: "limit",
      type: "number",
      typeOptions: { minValue: 1, maxValue: 100 },
      default: 50,
      description: "Max number of results to return",
      displayOptions: { show: { resource: [op.resource], operation: [op.value], returnAll: [false] } },
      routing: { send: { type: "query", property: "limit" } },
    },
  ];
}

function writeFields(op: V2Operation): INodeProperties[] {
  const fields: INodeProperties[] = [];
  if (op.jsonBody) {
    fields.push({
      displayName: "Additional Body (JSON)",
      name: "additionalBody",
      type: "json",
      default: "{}",
      description: "Any other body field of this operation (see docs.zernio.com); fields set above win",
      displayOptions: show(op.resource, op.value),
    });
  }
  if (!op.idempotent) return fields;
  fields.push({
    displayName: "Idempotency Key",
    name: "idempotencyKey",
    type: "string",
    default: "",
    description: IDEMPOTENCY_KEY_DESCRIPTION,
    displayOptions: show(op.resource, op.value),
  });
  return fields;
}

function operationFields(op: V2Operation): INodeProperties[] {
  const required = op.fields.filter((f) => f.required || f.in === "path");
  const optional = op.fields.filter((f) => !f.required && f.in !== "path");
  const properties = required.map((field) => fieldProperty(field, show(op.resource, op.value)));
  if (op.paged) properties.push(...pagingFields(op));
  if (optional.length) properties.push(collectionOf(op, optional));
  if (op.method !== "GET") properties.push(...writeFields(op));
  return properties;
}

const rawRequestProperties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["request"] } },
    options: [
      {
        name: "Call",
        value: "call",
        action: "Call any API v2 operation",
        routing: {
          request: { method: '={{ $parameter.method }}' as IHttpRequestMethods, url: "={{ $parameter.path }}", ignoreHttpStatusErrors: true },
          send: { preSend: [applyRawRequest, setIdempotencyKey] },
          output: { postReceive: [throwV2Error] },
        },
      },
    ],
    default: "call",
  },
  {
    displayName: "Method",
    name: "method",
    type: "options",
    options: ["GET", "POST", "PATCH", "PUT", "DELETE"].map((m) => ({ name: m, value: m })),
    default: "GET",
    displayOptions: show("request", "call"),
  },
  {
    displayName: "Path",
    name: "path",
    type: "string",
    required: true,
    default: "",
    placeholder: "/posts",
    description: "Path of the v2 operation, relative to https://api.zernio.com/v2 (see docs.zernio.com)",
    displayOptions: show("request", "call"),
  },
  {
    displayName: "Query (JSON)",
    name: "query",
    type: "json",
    default: "{}",
    displayOptions: show("request", "call"),
  },
  {
    displayName: "Body (JSON)",
    name: "body",
    type: "json",
    default: "{}",
    displayOptions: { show: { resource: ["request"], operation: ["call"], method: ["POST", "PATCH", "PUT", "DELETE"] } },
  },
  {
    displayName: "Idempotency Key",
    name: "idempotencyKey",
    type: "string",
    default: "",
    description: IDEMPOTENCY_KEY_DESCRIPTION,
    displayOptions: { show: { resource: ["request"], operation: ["call"], method: ["POST", "PATCH", "PUT", "DELETE"] } },
  },
];

export const zernioV2Properties: INodeProperties[] = [
  {
    displayName: "Resource",
    name: "resource",
    type: "options",
    noDataExpression: true,
    options: V2_RESOURCES,
    default: "post",
  },
  ...V2_RESOURCES.filter((r) => r.value !== "request").map((r) => operationSelector(r.value)),
  ...V2_OPERATIONS.flatMap(operationFields),
  ...rawRequestProperties,
];
