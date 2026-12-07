export type FieldKind = "string" | "number" | "boolean" | "json" | "list" | "dateTime";

export interface V2Field {
  name: string;
  displayName: string;
  kind: FieldKind;
  in: "path" | "query" | "body";
  required?: boolean;
  description?: string;
}

export interface V2Operation {
  resource: string;
  value: string;
  name: string;
  action: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  fields: V2Field[];
  paged?: boolean;
  jsonBody?: boolean;
  idempotent?: boolean;
}

const path = (name: string, displayName: string): V2Field => ({ name, displayName, kind: "string", in: "path", required: true });
const query = (name: string, displayName: string, kind: FieldKind = "string", description?: string): V2Field => ({ name, displayName, kind, in: "query", description });
const body = (name: string, displayName: string, kind: FieldKind = "string", extra: Partial<V2Field> = {}): V2Field => ({ name, displayName, kind, in: "body", ...extra });

const POST_BODY: V2Field[] = [
  body("content", "Content", "string", { description: "Text of the post" }),
  body("platforms", "Platforms (JSON)", "json", { description: 'Destinations, e.g. [{"platform":"twitter","accountId":"..."}]' }),
  body("scheduledFor", "Scheduled For", "dateTime", { description: "ISO 8601 date and time. Leave empty with Publish Now or Is Draft." }),
  body("publishNow", "Publish Now", "boolean"),
  body("isDraft", "Is Draft", "boolean"),
  body("mediaItems", "Media Items (JSON)", "json", { description: 'e.g. [{"type":"image","url":"https://..."}]' }),
  body("timezone", "Timezone", "string"),
  body("profileId", "Profile ID", "string"),
];

export const V2_RESOURCES = [
  { name: "Post", value: "post", description: "Create, schedule, list and retry posts" },
  { name: "Account", value: "account", description: "Connected social accounts and their health" },
  { name: "Profile", value: "profile", description: "Profiles that group accounts" },
  { name: "Conversation", value: "conversation", description: "Inbox conversations and direct messages" },
  { name: "Comment", value: "comment", description: "Comments on posts and replies" },
  { name: "Metric", value: "metric", description: "Post and account metrics" },
  { name: "Webhook", value: "webhook", description: "Webhook endpoints" },
  { name: "Media", value: "media", description: "Check media before posting" },
  { name: "Job", value: "job", description: "Jobs started by slow writes" },
  { name: "API Request", value: "request", description: "Call any Zernio API v2 operation" },
];

export const V2_OPERATIONS: V2Operation[] = [
  { resource: "post", value: "create", name: "Create", action: "Create a post", method: "POST", path: "/posts", jsonBody: true, idempotent: true, fields: POST_BODY },
  { resource: "post", value: "validate", name: "Validate", action: "Validate a post without creating it", method: "POST", path: "/posts/validations", jsonBody: true, fields: POST_BODY },
  {
    resource: "post", value: "list", name: "List", action: "List posts", method: "GET", path: "/posts", paged: true,
    fields: [query("status", "Status"), query("profileId", "Profile ID"), query("accountId", "Account ID"), query("fromDate", "From Date"), query("toDate", "To Date")],
  },
  { resource: "post", value: "get", name: "Get", action: "Get a post", method: "GET", path: "/posts/{postId}", fields: [path("postId", "Post ID")] },
  { resource: "post", value: "update", name: "Update", action: "Update a post", method: "PATCH", path: "/posts/{postId}", jsonBody: true, fields: [path("postId", "Post ID"), ...POST_BODY.filter((f) => f.name !== "profileId")] },
  { resource: "post", value: "delete", name: "Delete", action: "Delete a post", method: "DELETE", path: "/posts/{postId}", fields: [path("postId", "Post ID")] },
  { resource: "post", value: "retry", name: "Retry", action: "Retry a failed post", method: "POST", path: "/posts/{postId}/retries", jsonBody: true, fields: [path("postId", "Post ID")] },

  { resource: "account", value: "list", name: "List", action: "List accounts", method: "GET", path: "/accounts", paged: true, fields: [query("profileId", "Profile ID"), query("platform", "Platform"), query("status", "Status")] },
  { resource: "account", value: "get", name: "Get", action: "Get an account", method: "GET", path: "/accounts/{accountId}", fields: [path("accountId", "Account ID")] },
  { resource: "account", value: "listHealth", name: "List Health", action: "List the health of accounts", method: "GET", path: "/account-health", paged: true, fields: [query("profileId", "Profile ID"), query("platform", "Platform"), query("status", "Status")] },
  { resource: "account", value: "getHealth", name: "Get Health", action: "Get the health of an account", method: "GET", path: "/accounts/{accountId}/health", fields: [path("accountId", "Account ID")] },

  { resource: "profile", value: "list", name: "List", action: "List profiles", method: "GET", path: "/profiles", paged: true, fields: [query("name", "Name"), query("externalId", "External ID")] },
  { resource: "profile", value: "get", name: "Get", action: "Get a profile", method: "GET", path: "/profiles/{profileId}", fields: [path("profileId", "Profile ID")] },
  {
    resource: "profile", value: "create", name: "Create", action: "Create a profile", method: "POST", path: "/profiles", jsonBody: true, idempotent: true,
    fields: [body("name", "Name", "string", { required: true }), body("description", "Description"), body("color", "Color"), body("timezone", "Timezone"), body("externalId", "External ID")],
  },
  {
    resource: "profile", value: "update", name: "Update", action: "Update a profile", method: "PATCH", path: "/profiles/{profileId}", jsonBody: true,
    fields: [path("profileId", "Profile ID"), body("name", "Name"), body("description", "Description"), body("color", "Color"), body("timezone", "Timezone"), body("isDefault", "Is Default", "boolean")],
  },
  { resource: "profile", value: "delete", name: "Delete", action: "Delete a profile", method: "DELETE", path: "/profiles/{profileId}", idempotent: true, fields: [path("profileId", "Profile ID")] },

  {
    resource: "conversation", value: "list", name: "List", action: "List conversations", method: "GET", path: "/conversations", paged: true,
    fields: [query("accountId", "Account ID"), query("profileId", "Profile ID"), query("platform", "Platform"), query("status", "Status")],
  },
  { resource: "conversation", value: "listMessages", name: "List Messages", action: "List the messages of a conversation", method: "GET", path: "/conversations/{conversationId}/messages", paged: true, fields: [path("conversationId", "Conversation ID")] },
  {
    resource: "conversation", value: "sendMessage", name: "Send Message", action: "Send a message", method: "POST", path: "/messages", jsonBody: true, idempotent: true,
    fields: [
      body("conversationId", "Conversation ID", "string", { description: "Reply in an existing conversation" }),
      body("accountId", "Account ID", "string", { description: "With To: the account that sends" }),
      body("to", "To", "string", { description: "With Account ID: the recipient (phone number, user id...)" }),
      body("message", "Message"),
      body("attachmentUrl", "Attachment URL"),
    ],
  },

  {
    resource: "comment", value: "listCommentedPosts", name: "List Commented Posts", action: "List posts with comments", method: "GET", path: "/comments/posts", paged: true,
    fields: [query("accountId", "Account ID"), query("profileId", "Profile ID"), query("platform", "Platform")],
  },
  {
    resource: "comment", value: "list", name: "List", action: "List the comments of a post", method: "GET", path: "/comments", paged: true,
    fields: [query("accountId", "Account ID"), query("postId", "Post ID")],
  },
  {
    resource: "comment", value: "reply", name: "Reply", action: "Reply to a comment", method: "POST", path: "/comments/{commentId}/replies", jsonBody: true, idempotent: true,
    fields: [path("commentId", "Comment ID"), body("text", "Text", "string", { required: true })],
  },

  {
    resource: "metric", value: "getPostMetrics", name: "Get Post Metrics", action: "Get post metrics", method: "GET", path: "/metrics/posts", paged: true,
    fields: [query("postId", "Post IDs", "string", "Comma-separated"), query("accountId", "Account IDs", "string", "Comma-separated"), query("profileId", "Profile ID"), query("fromDate", "From Date", "string", "YYYY-MM-DD"), query("toDate", "To Date", "string", "YYYY-MM-DD"), query("metrics", "Metrics", "string", "Comma-separated metric names from the catalog")],
  },
  {
    resource: "metric", value: "getAccountMetrics", name: "Get Account Metrics", action: "Get account metrics", method: "GET", path: "/metrics/accounts", paged: true,
    fields: [query("accountId", "Account IDs", "string", "Comma-separated"), query("profileId", "Profile ID"), query("fromDate", "From Date", "string", "YYYY-MM-DD"), query("toDate", "To Date", "string", "YYYY-MM-DD"), query("metrics", "Metrics", "string", "Comma-separated metric names from the catalog")],
  },

  { resource: "webhook", value: "list", name: "List", action: "List webhooks", method: "GET", path: "/webhooks", paged: true, fields: [] },
  { resource: "webhook", value: "get", name: "Get", action: "Get a webhook", method: "GET", path: "/webhooks/{webhookId}", fields: [path("webhookId", "Webhook ID")] },
  {
    resource: "webhook", value: "create", name: "Create", action: "Create a webhook", method: "POST", path: "/webhooks", jsonBody: true, idempotent: true,
    fields: [body("name", "Name", "string", { required: true }), body("url", "URL", "string", { required: true }), body("events", "Events", "list", { required: true, description: "Comma-separated event names, e.g. post.published" }), body("isActive", "Is Active", "boolean")],
  },
  {
    resource: "webhook", value: "update", name: "Update", action: "Update a webhook", method: "PATCH", path: "/webhooks/{webhookId}", jsonBody: true,
    fields: [path("webhookId", "Webhook ID"), body("name", "Name"), body("url", "URL"), body("events", "Events", "list", { description: "Comma-separated event names" }), body("isActive", "Is Active", "boolean")],
  },
  { resource: "webhook", value: "delete", name: "Delete", action: "Delete a webhook", method: "DELETE", path: "/webhooks/{webhookId}", fields: [path("webhookId", "Webhook ID")] },

  { resource: "media", value: "validate", name: "Validate", action: "Check a media URL for each platform", method: "POST", path: "/media/validations", jsonBody: true, fields: [body("url", "URL", "string", { required: true })] },

  { resource: "job", value: "get", name: "Get", action: "Get a job", method: "GET", path: "/jobs/{jobId}", fields: [path("jobId", "Job ID")] },
];
