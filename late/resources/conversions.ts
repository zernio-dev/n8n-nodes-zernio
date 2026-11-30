// Conversion operations: send a conversion event to every ad platform destination saved for a profile
import type { LateResourceModule } from "../types";
import { conversionsSendPreSend, handleApiErrorResponse } from "../utils/routingHooks";
import { buildProfileIdField } from "../utils/commonFields";

const showOnSend = {
  show: {
    resource: ["conversions"],
    operation: ["send"],
  },
};

export const conversionsResource: LateResourceModule = {
  operations: [
    {
      name: "Send Conversion",
      value: "send",
      action: "Send a conversion",
      routing: {
        request: {
          method: "POST",
          url: "/events",
          ignoreHttpStatusErrors: true,
          returnFullResponse: true,
        },
        send: {
          preSend: [conversionsSendPreSend],
        },
        output: {
          postReceive: [
            handleApiErrorResponse,
            { type: "rootProperty", properties: { property: "body" } },
          ],
        },
      },
    },
  ],

  fields: [
    {
      ...buildProfileIdField("conversions", ["send"]),
      description:
        "The profile the conversion belongs to. Its saved destinations (Meta, Google Ads, TikTok, LinkedIn and more) receive it.",
    },
    {
      displayName: "Event Name",
      name: "eventName",
      type: "options",
      default: "Purchase",
      displayOptions: showOnSend,
      options: [
        { name: "Complete Registration", value: "CompleteRegistration" },
        { name: "Contact", value: "Contact" },
        { name: "Custom", value: "custom", description: "Send your own event name" },
        { name: "Lead", value: "Lead" },
        { name: "Purchase", value: "Purchase" },
        { name: "Schedule", value: "Schedule" },
        { name: "Start Trial", value: "StartTrial" },
        { name: "Subscribe", value: "Subscribe" },
      ],
      description: "The standard event name, or Custom to send your own",
    },
    {
      displayName: "Custom Event Name",
      name: "customEventName",
      type: "string",
      default: "",
      required: true,
      displayOptions: {
        show: {
          resource: ["conversions"],
          operation: ["send"],
          eventName: ["custom"],
        },
      },
      placeholder: "QualifiedLead",
      description:
        "Custom names only work on platforms that accept custom events (Meta, OpenAI Ads and Reddit)",
    },
    {
      displayName: "User Data",
      name: "userData",
      type: "collection",
      placeholder: "Add User Field",
      default: {},
      displayOptions: showOnSend,
      description:
        "Who converted. Send plain values: Zernio hashes them for each platform. More fields mean higher match rates.",
      options: [
        {
          displayName: "Email",
          name: "email",
          type: "string",
          placeholder: "name@email.com",
          default: "",
        },
        {
          displayName: "External ID",
          name: "externalId",
          type: "string",
          default: "",
          description: "Your stable customer ID, e.g. the CRM user ID",
        },
        {
          displayName: "Facebook Browser ID (Fbp)",
          name: "fbp",
          type: "string",
          default: "",
          description: "Meta browser ID, from the _fbp cookie",
        },
        {
          displayName: "Facebook Click ID (Fbc)",
          name: "fbc",
          type: "string",
          default: "",
          description: "Meta click ID, from the _fbc cookie or the fbclid URL parameter",
        },
        {
          displayName: "First Name",
          name: "firstName",
          type: "string",
          default: "",
        },
        {
          displayName: "Google Click ID (Gclid)",
          name: "gclid",
          type: "string",
          default: "",
          description: "Google click ID, from the gclid URL parameter",
        },
        {
          displayName: "IP Address",
          name: "ipAddress",
          type: "string",
          default: "",
          description: "The visitor's IP address",
        },
        {
          displayName: "Last Name",
          name: "lastName",
          type: "string",
          default: "",
        },
        {
          displayName: "LinkedIn Click ID (Li_fat_id)",
          name: "li_fat_id",
          type: "string",
          default: "",
          description: "LinkedIn click ID, from the li_fat_id URL parameter",
        },
        {
          displayName: "Phone",
          name: "phone",
          type: "string",
          default: "",
          placeholder: "+14155550123",
          description: "Phone number, ideally in E.164 format",
        },
        {
          displayName: "TikTok Click ID (Ttclid)",
          name: "ttclid",
          type: "string",
          default: "",
          description: "TikTok click ID, from the ttclid URL parameter",
        },
        {
          displayName: "User Agent",
          name: "userAgent",
          type: "string",
          default: "",
          description: "The visitor's browser user agent",
        },
      ],
    },
    {
      displayName: "Additional Fields",
      name: "additionalFields",
      type: "collection",
      placeholder: "Add Field",
      default: {},
      displayOptions: showOnSend,
      options: [
        {
          displayName: "Action Source",
          name: "actionSource",
          type: "options",
          default: "web",
          options: [
            { name: "App", value: "app" },
            { name: "CRM", value: "crm" },
            { name: "Offline", value: "offline" },
            { name: "Phone Call", value: "phone_call" },
            { name: "System Generated", value: "system_generated" },
            { name: "Website", value: "web" },
          ],
          description: "Where the conversion happened",
        },
        {
          displayName: "Currency",
          name: "currency",
          type: "string",
          default: "",
          placeholder: "USD",
          description: "ISO 4217 currency code of the value",
        },
        {
          displayName: "Event ID",
          name: "eventId",
          type: "string",
          default: "",
          placeholder: "order_abc_123",
          description:
            "Unique key that deduplicates the conversion, also sent as the Idempotency-Key header. Use the same ID as your pixel to avoid double counting. A random ID is generated when empty.",
        },
        {
          displayName: "Event Time",
          name: "eventTime",
          type: "string",
          default: "",
          placeholder: "1744732800",
          description:
            "When the conversion happened, as unix seconds or an ISO 8601 date with a timezone (2026-11-30T10:00:00Z). Now when empty.",
        },
        {
          displayName: "Order ID",
          name: "orderId",
          type: "string",
          default: "",
          description:
            "Your order ID. Sent as order_id to Meta on Purchase events and as the transaction ID to Google Analytics.",
        },
        {
          displayName: "Source URL",
          name: "sourceUrl",
          type: "string",
          default: "",
          placeholder: "https://example.com/checkout/thank-you",
          description: "The page where the conversion happened",
        },
        {
          displayName: "Test Code",
          name: "testCode",
          type: "string",
          default: "",
          description:
            "Forwarded as each platform's test event code. Test conversions are sent but not stored.",
        },
        {
          displayName: "Value",
          name: "value",
          type: "number",
          default: 0,
          typeOptions: {
            numberPrecision: 2,
          },
          description: "Conversion value in the given currency",
        },
      ],
    },
  ],
};
