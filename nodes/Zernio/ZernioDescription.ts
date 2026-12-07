import type {
  ILoadOptionsFunctions,
  INodeProperties,
  INodePropertyOptions,
  INodeTypeDescription,
} from "n8n-workflow";
import { buildNodeProperties } from "./utils/nodeBuilder";
import {
  loadPlatformAccounts,
  SUPPORTED_PLATFORMS,
} from "./utils/platformHelpers";
import {
  profilesResource,
  postsResource,
  mediaResource,
  accountsResource,
  connectResource,
  usageResource,
  facebookResource,
  linkedinResource,
  cloneResource,
  webhooksResource,
  queueResource,
  accountGroupsResource,
  analyticsResource,
  blueskyResource,
  pinterestResource,
  redditResource,
  telegramResource,
  googlebusinessResource,
  snapchatResource,
  invitesResource,
  logsResource,
  apiKeysResource,
  usersResource,
  toolsResource,
  conversionsResource,
} from "./resources";

export const ZERNIO_NODE_DESCRIPTION =
  "Zernio is the unified API for social media posting, messaging, ads and conversions. This node publishes and schedules posts and manages media, accounts, profiles, queues, analytics and webhooks across X/Twitter, Instagram, Facebook, LinkedIn, TikTok, YouTube, Threads, Bluesky, Pinterest, Reddit, Telegram, Google Business, Snapchat and more, and sends conversions to ad platforms";

export const zernioRequestDefaults: INodeTypeDescription["requestDefaults"] = {
  baseURL: "https://zernio.com/api/v1",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": "n8n-nodes-zernio (node v1)",
  },
};

/**
 * Resource/operation parameters shared by the Zernio node and the hidden
 * legacy "late" node type that keeps pre-rebrand workflows working.
 */
export const zernioProperties: INodeProperties[] = buildNodeProperties({
  profiles: profilesResource,
  posts: postsResource,
  media: mediaResource,
  accounts: accountsResource,
  connect: connectResource,
  usage: usageResource,
  facebook: facebookResource,
  linkedin: linkedinResource,
  clone: cloneResource,
  // Core resources
  webhooks: webhooksResource,
  queue: queueResource,
  accountGroups: accountGroupsResource,
  analytics: analyticsResource,
  // Platform management resources
  bluesky: blueskyResource,
  pinterest: pinterestResource,
  reddit: redditResource,
  telegram: telegramResource,
  googlebusiness: googlebusinessResource,
  snapchat: snapchatResource,
  // Additional resources
  invites: invitesResource,
  logs: logsResource,
  apiKeys: apiKeysResource,
  users: usersResource,
  tools: toolsResource,
  conversions: conversionsResource,
});

/**
 * Builds the loadOptions methods (account pickers per platform) for a Zernio node.
 */
export function buildZernioLoadOptions(credentialType: string) {
  return {
    loadOptions: Object.fromEntries(
      SUPPORTED_PLATFORMS.map((platform) => [
        `get${platform.value.charAt(0).toUpperCase() + platform.value.slice(1)}Accounts`,
        async function (
          this: ILoadOptionsFunctions
        ): Promise<INodePropertyOptions[]> {
          return loadPlatformAccounts(this, platform.value, credentialType);
        },
      ])
    ),
  };
}

