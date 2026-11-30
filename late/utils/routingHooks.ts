import { randomBytes, randomUUID } from "crypto";
import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from "n8n-workflow";
import { NodeApiError, NodeOperationError } from "n8n-workflow";
import { processParametersWithExpressions } from "./expressionProcessor";

/**
 * Minimal multipart/form-data builder that avoids the 'form-data' npm package.
 * n8n Cloud rejects community nodes with external dependencies.
 */
class MultipartFormData {
  private boundary = `----n8nBoundary${randomBytes(16).toString("hex")}`;
  private parts: Buffer[] = [];

  append(name: string, value: Buffer, options: { filename: string; contentType: string }) {
    const header =
      `--${this.boundary}\r\n` +
      `Content-Disposition: form-data; name="${name}"; filename="${options.filename}"\r\n` +
      `Content-Type: ${options.contentType}\r\n\r\n`;
    this.parts.push(Buffer.from(header), value, Buffer.from("\r\n"));
  }

  getHeaders(): Record<string, string> {
    return { "Content-Type": `multipart/form-data; boundary=${this.boundary}` };
  }

  getBody(): Buffer {
    return Buffer.concat([...this.parts, Buffer.from(`--${this.boundary}--\r\n`)]);
  }
}

/**
 * Utility functions for routing hooks that process expressions
 */

/**
 * Post-receive hook that surfaces API error messages in n8n UI.
 * Requires ignoreHttpStatusErrors: true and returnFullResponse: true on the request.
 */
export async function handleApiErrorResponse(
  this: any,
  items: any[],
  responseData: any,
): Promise<any[]> {
  const statusCode = responseData?.statusCode;
  if (statusCode && statusCode >= 400) {
    const body = responseData.body;
    let errorMessage = `Zernio API Error (${statusCode})`;

    if (typeof body === 'object' && body !== null) {
      if (body.error) errorMessage += `: ${body.error}`;
      if (body.details) {
        errorMessage += ` - ${typeof body.details === 'string' ? body.details : JSON.stringify(body.details)}`;
      }
      if (body.code) errorMessage += ` [${body.code}]`;
    } else if (typeof body === 'string') {
      errorMessage += `: ${body}`;
    }

    throw new NodeApiError(this.getNode(), { message: errorMessage });
  }
  return items;
}

/**
 * Builds the platforms array from selected platforms and accounts
 */
function buildPlatformsArray(
  executeFunctions: any,
  itemIndex: number
): Array<{ platform: string; accountId: string }> {
  const selectedPlatforms = executeFunctions.getNodeParameter(
    "selectedPlatforms",
    itemIndex,
    []
  ) as string[];
  return selectedPlatforms
    .map((platform: string) => {
      const accountsParam = `${platform}Accounts`;
      const accounts = executeFunctions.getNodeParameter(
        accountsParam,
        itemIndex,
        []
      ) as string[];
      return accounts
        .filter((id: string) => id && id !== "none" && id !== "error" && id.length === 24)
        .map((id: string) => ({
          platform,
          accountId: id,
        }));
    })
    .flat();
}

/**
 * Builds the tags array from comma-separated string
 */
function buildTagsArray(
  executeFunctions: any,
  itemIndex: number,
  allowUndefined = false
): string[] | undefined {
  const tags = executeFunctions.getNodeParameter("tags", itemIndex, "");
  if (!tags) return allowUndefined ? undefined : [];

  return (tags as string)
    .split(",")
    .map((tag: string) => tag.trim())
    .filter((tag: string) => tag);
}

/**
 * Builds TikTok settings if TikTok is selected.
 * Returns snake_case keys (the Zernio API normalizer maps them as-is).
 * Optional fields are emitted only when the user set them, so the API's
 * DEFAULT_TIKTOK_SETTINGS apply on the server side when omitted.
 */
function buildTikTokSettings(executeFunctions: any, itemIndex: number): any {
  const selectedPlatforms = executeFunctions.getNodeParameter(
    "selectedPlatforms",
    itemIndex,
    []
  ) as string[];
  if (!selectedPlatforms.includes("tiktok")) return undefined;

  // Forward optional TikTok fields only when the user actually set them.
  // The API normalizer applies DEFAULT_TIKTOK_SETTINGS server-side, so omitting
  // a key here lets the platform default win (auto_add_music=false, etc.).
  // Sending an explicit value would override that default unnecessarily.
  const settings: Record<string, any> = {
    privacy_level: executeFunctions.getNodeParameter("tiktokPrivacyLevel", itemIndex, "PUBLIC_TO_EVERYONE"),
    allow_comment: executeFunctions.getNodeParameter("tiktokAllowComments", itemIndex, true),
    allow_duet: executeFunctions.getNodeParameter("tiktokAllowDuet", itemIndex, true),
    allow_stitch: executeFunctions.getNodeParameter("tiktokAllowStitch", itemIndex, true),
  };

  const mediaType = executeFunctions.getNodeParameter("tiktokMediaType", itemIndex, "VIDEO") as string;

  // Emit media_type only when user opted into PHOTO. Keeps existing
  // VIDEO-only workflows byte-identical to pre-feature behavior.
  if (mediaType === "PHOTO") {
    settings.media_type = "PHOTO";

    const description = executeFunctions.getNodeParameter("tiktokDescription", itemIndex, "") as string;
    if (description) settings.description = description;

    settings.auto_add_music = executeFunctions.getNodeParameter("tiktokAutoAddMusic", itemIndex, false);
  } else {
    // VIDEO branch: AIGC + cover timestamp are video-only per TikTok API.
    const aigc = executeFunctions.getNodeParameter("tiktokVideoMadeWithAi", itemIndex, false);
    if (aigc) settings.video_made_with_ai = true;

    const coverMs = executeFunctions.getNodeParameter("tiktokVideoCoverTimestampMs", itemIndex, 1000);
    // Default 1000ms matches libs/platforms/tiktok.ts fallback; omit when default
    // so payload stays identical to pre-feature behavior.
    if (typeof coverMs === "number" && coverMs !== 1000) {
      settings.video_cover_timestamp_ms = coverMs;
    }
  }

  // 'none' is the n8n UI default and means "no disclosure". The API treats absence
  // as 'none' too, so we omit the key entirely to avoid sending redundant data
  // and to keep the request payload aligned with the legacy (4-field) behavior.
  const commercialType = executeFunctions.getNodeParameter("tiktokCommercialContentType", itemIndex, "none") as string;
  if (commercialType !== "none") {
    settings.commercial_content_type = commercialType;
    if (commercialType === "brand_content") {
      settings.brand_partner_promote = executeFunctions.getNodeParameter("tiktokBrandPartnerPromote", itemIndex, false);
    }
    if (commercialType === "brand_organic") {
      settings.is_brand_organic_post = executeFunctions.getNodeParameter("tiktokIsBrandOrganic", itemIndex, false);
    }
  }

  return settings;
}

/**
 * Pre-send hook for posts create operation
 */
/**
 * Attach thread/conversation items to the matching platform targets as
 * platformSpecificData.threadItems, which is what the Late API actually reads.
 * The thread items were previously sent as top-level twitterThread /
 * threadsConversation / blueskyThread fields, which the API silently ignores, so
 * threads never published (#28). Each n8n thread item carries { content, mediaItems
 * (a nested fixedCollection) }, so unwrap mediaItems.items into a plain array.
 */
function attachThreadItems(
  platforms: Array<{ platform: string; accountId: string; platformSpecificData?: any }>,
  threadsByPlatform: Record<string, any[]>
): void {
  for (const entry of platforms) {
    const rawItems = threadsByPlatform[entry.platform];
    if (!rawItems || rawItems.length === 0) continue;
    const threadItems = rawItems.map((it: any) => ({
      content: it.content ?? "",
      mediaItems: it.mediaItems?.items ?? [],
    }));
    entry.platformSpecificData = {
      ...(entry.platformSpecificData ?? {}),
      threadItems,
    };
  }
}

/**
 * Resolve media items, preferring the "Media Items (JSON)" field when set. The
 * fixedCollection Media Items field can't accept a whole array via expression, so
 * this lets workflows pass a dynamic [{ url, type }] array (e.g. from a prior node).
 */
function resolveMediaItems(ctx: any, fixedCollectionItems: any[]): any[] {
  const json = ctx.getNodeParameter("mediaItemsJson", 0, "");
  if (!json) return fixedCollectionItems;
  let parsed: any;
  try {
    parsed = typeof json === "string" ? JSON.parse(json) : json;
  } catch {
    throw new NodeOperationError(
      ctx.getNode(),
      'Media Items (JSON) must be a valid JSON array, e.g. [{"url":"https://...","type":"image"}]'
    );
  }
  if (!Array.isArray(parsed)) {
    throw new NodeOperationError(ctx.getNode(), "Media Items (JSON) must be a JSON array.");
  }
  return parsed;
}

export async function postsCreatePreSend(
  this: any,
  requestOptions: any
): Promise<any> {
  const { processParametersWithExpressions } = await import(
    "./expressionProcessor"
  );

  // Process expressions in parameters that need it
  const processedParams = processParametersWithExpressions(
    "posts",
    "create",
    this,
    0
  );

  // Build platforms and validate before sending
  const platforms = buildPlatformsArray(this, 0);
  const publishNow = this.getNodeParameter("publishNow", 0, false);
  const isDraft = this.getNodeParameter("isDraft", 0, false);

  if (!isDraft && platforms.length === 0) {
    throw new NodeOperationError(
      this.getNode(),
      'No valid accounts selected. Please select at least one account for each platform you want to post to. ' +
      'If no accounts appear in the dropdown, make sure you have connected accounts in your Zernio dashboard (https://zernio.com).',
    );
  }

  // Threads publish via platforms[].platformSpecificData.threadItems, not top-level fields.
  attachThreadItems(platforms, {
    twitter: processedParams.twitterThreadItems?.items || [],
    threads: processedParams.threadsThreadItems?.items || [],
    bluesky: processedParams.blueskyThreadItems?.items || [],
  });

  // Build the body with processed parameters
  requestOptions.body = {
    content: this.getNodeParameter("content", 0),
    platforms,
    scheduledFor: this.getNodeParameter("scheduledFor", 0, undefined),
    timezone: this.getNodeParameter("timezone", 0, "UTC"),
    publishNow,
    isDraft,
    visibility: this.getNodeParameter("visibility", 0, "public"),
    tags: buildTagsArray(this, 0),
    mediaItems: resolveMediaItems(this, processedParams.mediaItems?.items || []),
    tiktokSettings: buildTikTokSettings(this, 0),
  };

  return requestOptions;
}

/**
 * Pre-send hook for posts update operation
 */
export async function postsUpdatePreSend(
  this: any,
  requestOptions: any
): Promise<any> {
  const { processParametersWithExpressions } = await import(
    "./expressionProcessor"
  );

  const processedParams = processParametersWithExpressions(
    "posts",
    "update",
    this,
    0
  );

  const platforms = buildPlatformsArray(this, 0);
  attachThreadItems(platforms, {
    twitter: processedParams.twitterThreadItems?.items || [],
    threads: processedParams.threadsThreadItems?.items || [],
    bluesky: processedParams.blueskyThreadItems?.items || [],
  });

  requestOptions.body = {
    content: this.getNodeParameter("content", 0),
    platforms,
    scheduledFor: this.getNodeParameter("scheduledFor", 0),
    timezone: this.getNodeParameter("timezone", 0),
    publishNow: this.getNodeParameter("publishNow", 0),
    isDraft: this.getNodeParameter("isDraft", 0),
    visibility: this.getNodeParameter("visibility", 0),
    tags: buildTagsArray(this, 0, true), // Allow undefined for updates
    mediaItems: resolveMediaItems(this, processedParams.mediaItems?.items || []),
    tiktokSettings: buildTikTokSettings(this, 0),
  };

  return requestOptions;
}

/**
 * Pre-send hook for the media upload operation.
 * Handles two input modes to support all n8n binary data storage backends:
 *
 * 1. "binary" mode (default): Reads binary data from the incoming n8n item
 *    using helpers.getBinaryDataBuffer(). This correctly materializes the file
 *    bytes regardless of whether n8n stores them in-memory (default mode) or
 *    on disk (filesystem-v2 mode on n8n Cloud). Solves the "No files provided"
 *    error that occurs when filesystem-v2 IBinaryData metadata objects are
 *    passed as string values instead of actual file bytes.
 *
 * 2. "manual" mode: Reads base64-encoded data from the files fixedCollection
 *    parameter. Decodes to Buffer for multipart upload. This preserves backward
 *    compatibility for users who paste base64 data directly.
 *
 * In both modes, constructs a FormData body with files appended under the
 * "files" field name, which the Late API expects (formData.getAll('files')
 * on the server at /api/v1/media/route.ts).
 *
 * @param requestOptions - The HTTP request options to modify
 * @returns Modified request options with FormData body and proper headers
 */

/**
 * Ensures a filename has a proper file extension by inferring it from the MIME type.
 * Some n8n nodes don't set fileName with an extension, which causes uploaded URLs
 * to lack a file extension (e.g., "upload" instead of "upload.webp").
 *
 * @param filename - The original filename (may lack an extension)
 * @param mimeType - The MIME type to infer the extension from
 * @returns The filename with a proper extension appended if it was missing
 */
function ensureFilenameExtension(filename: string, mimeType: string): string {
  // Check if filename already has an extension (contains a dot with chars after it)
  if (/\.[a-zA-Z0-9]+$/.test(filename)) return filename;

  const extMap: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/svg+xml": ".svg",
    "image/bmp": ".bmp",
    "image/tiff": ".tiff",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
    "video/webm": ".webm",
    "video/mpeg": ".mpeg",
    "application/pdf": ".pdf",
  };

  const ext = extMap[mimeType];
  return ext ? filename + ext : filename;
}

export async function mediaUploadPreSend(
  this: any,
  requestOptions: any
): Promise<any> {
  const inputMode = this.getNodeParameter("inputMode", 0, "binary") as string;
  const formData = new MultipartFormData();

  if (inputMode === "binary") {
    // Binary mode: read binary data from the incoming n8n item.
    // getBinaryDataBuffer handles both in-memory and filesystem-v2 storage
    // backends transparently, which is the core fix for the reported issue.
    const binaryPropertyName = this.getNodeParameter(
      "binaryPropertyName",
      0,
      "data"
    ) as string;

    // Retrieve the actual file bytes. The function signature varies between
    // IExecuteSingleFunctions (1 arg: propertyName) and IExecuteFunctions
    // (2 args: itemIndex, propertyName). We try both for robustness since
    // the Late node uses `this: any` and n8n's routing engine may provide
    // either interface depending on version.
    let fileBuffer: Buffer;
    try {
      fileBuffer = await this.helpers.getBinaryDataBuffer(
        0,
        binaryPropertyName
      );
    } catch {
      fileBuffer = await this.helpers.getBinaryDataBuffer(binaryPropertyName);
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new NodeOperationError(
        this.getNode(),
        `No binary data found in property "${binaryPropertyName}". ` +
          "Make sure a previous node (e.g., Read Binary File, HTTP Request, " +
          'Telegram) outputs binary data with this property name. Check the "Binary" ' +
          "tab in the previous node's output to verify the property name.",
      );
    }

    // Extract filename and mimeType from the binary metadata object.
    // Try multiple access patterns for compatibility across n8n contexts.
    let filename = "upload";
    let mimeType = "application/octet-stream";

    try {
      // IExecuteFunctions style: getInputData returns all items
      const inputData = this.getInputData();
      const binaryMeta = inputData?.[0]?.binary?.[binaryPropertyName];
      if (binaryMeta) {
        filename = binaryMeta.fileName || filename;
        mimeType = binaryMeta.mimeType || mimeType;
      }
    } catch {
      // Fallback: evaluate an expression to access $binary metadata
      try {
        const binaryMeta = this.evaluateExpression(
          `={{$binary["${binaryPropertyName}"]}}`,
          0
        );
        if (binaryMeta && typeof binaryMeta === "object") {
          filename = (binaryMeta as any).fileName || filename;
          mimeType = (binaryMeta as any).mimeType || mimeType;
        }
      } catch {
        // Use defaults if we cannot read metadata
      }
    }

    // Ensure filename has a proper extension by inferring from MIME type when missing.
    // Some n8n nodes (e.g., HTTP Request) don't set fileName with an extension,
    // which causes uploaded URLs to lack a file extension.
    filename = ensureFilenameExtension(filename, mimeType);

    // Append file to FormData. The form-data package handles Buffer directly
    // and generates proper Content-Disposition headers with the filename.
    formData.append("files", fileBuffer, {
      filename,
      contentType: mimeType,
    });
  } else {
    // Manual mode: decode base64 data from the files fixedCollection parameter.
    // This preserves the original behavior for users pasting base64 data.
    const filesParam = this.getNodeParameter("files", 0, { items: [] }) as {
      items: Array<{
        filename: string;
        data: string;
        mimeType: string;
        fileSize?: number;
      }>;
    };

    const items = filesParam?.items || [];

    if (items.length === 0) {
      throw new NodeOperationError(
        this.getNode(),
        "No files provided. Add at least one file in the Files collection.",
      );
    }

    for (const item of items) {
      // Strip data URI prefix if present (e.g., "data:image/jpeg;base64,/9j/...")
      let base64Data = item.data;
      if (base64Data.includes(",")) {
        base64Data = base64Data.split(",").pop() || "";
      }

      const fileBuffer = Buffer.from(base64Data, "base64");
      let filename = item.filename || "upload";
      const mimeType = item.mimeType || "application/octet-stream";

      // Ensure filename has a proper extension by inferring from MIME type when missing
      filename = ensureFilenameExtension(filename, mimeType);

      formData.append("files", fileBuffer, {
        filename,
        contentType: mimeType,
      });
    }
  }

  // Replace the request body with the constructed multipart form data.
  // getBody() returns the full multipart buffer and getHeaders() generates
  // the correct Content-Type header including the boundary.
  requestOptions.body = formData.getBody();
  requestOptions.headers = {
    ...requestOptions.headers,
    ...formData.getHeaders(),
  };

  return requestOptions;
}

const CLICK_ID_FIELDS = ["fbc", "fbp", "gclid", "ttclid", "li_fat_id"];

// Expressions in string fields can resolve to numbers (an order ID, a phone), and the API only takes strings there.
function textOf(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return String(value).trim() || undefined;
}

function withoutEmptyValues(fields: IDataObject): IDataObject {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => textOf(value) !== undefined));
}

function buildConversionUser(userData: IDataObject): IDataObject {
  const user: IDataObject = {};
  const clickIds: IDataObject = {};
  for (const [field, rawValue] of Object.entries(userData)) {
    const value = textOf(rawValue);
    if (value === undefined) continue;
    if (CLICK_ID_FIELDS.includes(field)) clickIds[field] = value;
    else user[field] = value;
  }
  if (Object.keys(clickIds).length > 0) user.clickIds = clickIds;
  return user;
}

function toUnixSeconds(ctx: IExecuteSingleFunctions, rawEventTime: unknown): number {
  const eventTime = textOf(rawEventTime);
  if (eventTime === undefined) return Math.floor(Date.now() / 1000);
  const numeric = Number(eventTime);
  // Values past 1e11 can only be milliseconds (1e11 seconds is the year 5138).
  if (Number.isFinite(numeric)) return Math.floor(numeric > 1e11 ? numeric / 1000 : numeric);
  const parsed = Date.parse(eventTime);
  if (Number.isNaN(parsed)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Event Time "${eventTime}" is neither unix seconds nor an ISO 8601 date.`
    );
  }
  return Math.floor(parsed / 1000);
}

/**
 * Builds the POST /v1/events body for one conversion. User values are sent plain:
 * the API hashes them per platform, so hashing here would break matching.
 */
export async function conversionsSendPreSend(
  this: IExecuteSingleFunctions,
  requestOptions: IHttpRequestOptions
): Promise<IHttpRequestOptions> {
  const selectedEventName = this.getNodeParameter("eventName") as string;
  const eventName =
    selectedEventName === "custom"
      ? textOf(this.getNodeParameter("customEventName"))
      : selectedEventName;
  if (!eventName) {
    throw new NodeOperationError(this.getNode(), "Custom Event Name is required.");
  }

  const { eventId, eventTime, orderId, testCode, ...eventFields } = withoutEmptyValues(
    this.getNodeParameter("additionalFields", {}) as IDataObject
  );
  const resolvedEventId = textOf(eventId) ?? randomUUID();

  const event: IDataObject = {
    eventName,
    eventTime: toUnixSeconds(this, eventTime),
    eventId: resolvedEventId,
    user: buildConversionUser(this.getNodeParameter("userData", {}) as IDataObject),
    ...eventFields,
  };
  if (orderId !== undefined) event.platformData = { order_id: textOf(orderId) };

  requestOptions.body = {
    profileId: this.getNodeParameter("profileId"),
    events: [event],
    ...(testCode !== undefined ? { testCode: textOf(testCode) } : {}),
  };
  requestOptions.headers = {
    ...requestOptions.headers,
    "Idempotency-Key": resolvedEventId,
  };

  return requestOptions;
}
