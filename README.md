# n8n-nodes-zernio

<img src="https://zernio.com/brand/logo-primary.png" alt="Zernio Logo" width="200"/>

An n8n community node for the [Zernio API](https://zernio.com) - the professional social media management platform.

[Import a sample n8n workflow](https://github.com/zernio-dev/n8n-nodes-zernio/tree/master/examples) for RSS, Google Sheets, video, replies or weekly reports. All five use built-in n8n nodes.

**Schedule and manage social media posts across multiple platforms:**
- 🐦 **Twitter/X** - Posts, threads, and automation
- 📸 **Instagram** - Posts, Stories, Reels with Business account support
- 👤 **Facebook** - Page management and posting
- 💼 **LinkedIn** - Personal and company page posting
- 🎵 **TikTok** - Direct video posting with privacy controls
- 📹 **YouTube** - Videos and Shorts with custom thumbnails
- 🧵 **Threads** - Meta's social platform
- 🦋 **Bluesky** - Decentralized social network
- 📌 **Pinterest** - Pin to boards
- 🤖 **Reddit** - Post to subreddits
- ✈️ **Telegram** - Channel posting
- 📍 **Google Business** - Business profile posts and reviews
- 👻 **Snapchat** - Public profile posting

## Version History

See [CHANGELOG.md](CHANGELOG.md).

## Installation

### From n8n Community Nodes Panel (Recommended)

1. Go to **Settings** → **Community Nodes** in your n8n instance
2. Select **Install** and enter `n8n-nodes-zernio`
3. Click **Install** and restart n8n
4. The Zernio node will appear in your node palette

> **Note:** `n8n-nodes-late` is the deprecated pre-rebrand package name (Zernio was formerly Late). It is still published for existing installs but marked deprecated on npm. New installs should use `n8n-nodes-zernio`.

### From npm

```bash
npm install n8n-nodes-zernio
```

### From Source

```bash
git clone https://github.com/zernio-dev/n8n-nodes-zernio.git
cd n8n-nodes-zernio
npm install
npm run build
```

## Credentials Setup

In a new **Zernio** node, open **Credential** and select a saved **Zernio API** or **Zernio Legacy API** entry.

If you're new to Zernio, [create an account](https://zernio.com), generate an API key in the dashboard and use it to create a **Zernio API** credential in n8n.

## Upgrading from Late

Update the package you already have to 0.11.1 or later. An in-place update keeps its original name (`n8n-nodes-late` or `n8n-nodes-zernio`). Saved **Zernio (Legacy)** nodes stay in your workflows. Only **Zernio** appears in the node picker.

Replacing a legacy node with v3 is optional.

1. Add a **Zernio** node. Under **Credential**, select your saved **Zernio Legacy API** entry to reuse the same key.
2. Choose the matching operation and check how each input and output field maps to the new node. For example, an expression that reads `_id` in API v1 should read `id` in API v2.
3. Test the new node and check what the next step receives before removing the v1 node.

## Quick Start (node v3)

Run each example separately. In a **Zernio** node, choose the **Resource** first, then the **Operation**.

### 1. Create a profile

Choose **Profile → Create** and enter a **Name**, such as `Studio`. Run the node to create a profile for your social accounts.

### 2. Find a connected account

Connect a social account to the profile in the [Zernio dashboard](https://zernio.com/dashboard). Node v3 has no **Connect** resource. In n8n, run **Account → List** and find the account’s `platform` and `id`.

### 3. Schedule a post

Choose **Post → Create**. Under **Fields**, add **Content** for the post text and **Scheduled For** for a future date and time.

Add **Platforms (JSON)** and paste this example. Replace `linkedin` with the account’s `platform` and `your-id` with its `id` from step 2.

```json
[
  {
    "platform": "linkedin",
    "accountId": "your-id"
  }
]
```

Check the account and time, then run the node once to schedule the post.

## Node versions and API v2

- **New nodes** default to **v3** and use [Zernio API v2](https://docs.zernio.com) at `https://api.zernio.com/v2`.
- **Saved v2 nodes** stay on v2 and use API v2.
- **Saved v1 nodes**, including **Zernio (Legacy)**, stay on v1 and use API v1. [API v1 support](https://docs.zernio.com/resources/migrations/migrating-from-v1) ends March 7, 2027.

Node v2 and v3 share the same resources. In workflow JSON, use singular names such as `profile`, `account` and `post`.

- **Post** supports Create, Validate, List, Get, Update, Delete and Retry.
- **Profile** groups social accounts. **Account** lists connected accounts and checks their health.
- **Conversation** lets you read and send messages. **Comment** lists posts with comments, reads comments and posts replies.
- **Metric** retrieves post and account metrics. **Webhook** manages webhook endpoints.
- **Media** validates a media URL. **Job** checks the status of a background task.
- **API Request** calls a v2 operation by method and path.

### Working with API v2

- List operations take **Return All** (follows `pagination.nextCursor`) or **Limit** (up to 100) and output one item per row.
- Writes send an `Idempotency-Key`. On the operations that honour it (Post create, Profile create and delete, Send Message, Comment reply, Webhook create, and API Request), set **Idempotency Key** to make a retry return the first result. Give each input item its own key.
- Fields not shown in the form go in **Additional Body (JSON)**.
- A v2 error stops the node with the API's message, and its `code`, issues and `requestId` in the description.

### Send conversions on node v3

Use a credential with ads access and a profile with a forwarding rule for the event. Choose **API Request → Call**, set **Method** to `POST` and **Path** to `/tracking/events`. Paste this into **Body (JSON)**.

```json
{
  "profileId": "your-profile-id",
  "events": [
    {
      "eventName": "Purchase",
      "eventTime": 1798329600,
      "eventId": "order-123",
      "user": { "externalId": "your-user-id" }
    }
  ]
}
```

Replace the sample values with your profile’s `id`, the event name, the time it happened in Unix seconds, a unique event ID and the user’s details. If a browser pixel also reports this conversion, use the same event ID in both places.

The node sends the required `Idempotency-Key` automatically. To retry the same request, set **Idempotency Key** to the same value on each attempt. By default, the API responds with `202`. Check `queuedDestinations` for the number of destinations queued for delivery and `warnings` for any issues.

<details>
<summary>Existing node v1 workflows only · API v1 operations and examples</summary>

## Supported Operations (node version 1)

### Profiles
- **List** - Get all profiles
- **Create** - Create new profile (subject to plan limits)
- **Update** - Update profile details
- **Delete** - Delete profile (must be empty)

### Posts
- **List** - Get posts with pagination and filters
- **Get** - Get specific post details
- **Create** - Schedule or publish posts
- **Update** - Edit draft/scheduled posts
- **Delete** - Delete posts (published posts cannot be deleted)
- **Retry** - Retry failed posts
- **Logs** - Get publishing logs for a post
- **Bulk Upload** - Upload multiple posts at once

### Media
- **Upload** - Upload images/videos up to 5GB
- **Presign** - Get presigned URL for large file uploads

### Social Accounts
- **List** - View connected accounts
- **Get** - Get specific account details
- **Update** - Update account settings (e.g., display name)
- **Delete** - Disconnect accounts
- **Health** - Check account connection health
- **All Health** - Check health of all accounts
- **Follower Stats** - Get follower statistics

### Account Groups
- **List** - Get all account groups
- **Get** - Get specific group details
- **Create** - Create new account group
- **Update** - Update group settings
- **Delete** - Delete account group

### Connect Platform
- **Connect** - Initiate OAuth for new platforms

### Usage Statistics
- **Get Stats** - Monitor usage against plan limits

### Analytics
- **Get** - Get post analytics across platforms
- **YouTube Daily Views** - Get daily view statistics for YouTube

### Queue (Scheduling Slots)
- **List** - Get queue slots for a profile
- **Create** - Create new queue slot
- **Update** - Update slot time
- **Delete** - Remove queue slot
- **Preview** - Preview upcoming scheduled posts
- **Next Slot** - Get next available slot time

### Webhooks
- **Get** - Get webhook configuration
- **Create** - Create new webhook endpoint
- **Update** - Update webhook settings
- **Delete** - Remove webhook
- **Test** - Send test webhook event
- **Logs** - View webhook delivery history

### Conversions
- **Send Conversion** - Send a conversion to every ad platform destination saved for a profile

### Facebook Management
- **List Pages** - Get available Facebook pages
- **Select Page** - Connect specific page
- **List Account Pages** - Get pages for a specific account
- **Update Page** - Change active page

### LinkedIn Management
- **Update Organization** - Switch between personal/company posting

### Google Business Management
- **List Locations** - Get available business locations
- **Select Location** - Connect specific location
- **List Account Locations** - Get locations for an account
- **Switch Location** - Change active location
- **List Reviews** - Get business reviews
- **Reply Review** - Respond to a review
- **Delete Reply** - Remove review response

### Pinterest Management
- **List Boards** - Get available Pinterest boards
- **Select Board** - Connect specific board

### Bluesky Management
- **Connect** - Connect Bluesky account with credentials
- **Disconnect** - Disconnect Bluesky account

### Reddit Management
- **List Subreddits** - Get saved subreddits for posting
- **Update Subreddits** - Update subreddit list
- **Search** - Search for subreddits
- **Feed** - Get subreddit feed (hot, new, top, rising)

### Snapchat Management
- **List Profiles** - Get available public profiles
- **Select Profile** - Connect specific profile

### Telegram Management
- **Get Status** - Check Telegram connection status
- **Initiate** - Start Telegram connection flow

### Clone Connection
- **Clone Connection** - Reuse OAuth across profiles

### Team Management
- **Invites: Create** - Invite team members with profile access

### API Keys
- **List** - Get all API keys
- **Create** - Generate new API key
- **Delete** - Revoke API key

### Users
- **List** - Get team members
- **Get** - Get user details

### Logs
- **List** - Get publishing logs with filters
- **Get** - Get specific log entry

## Advanced Features (node v1)

### Platform-Specific Settings

These examples show parts of the API v1 post body. In the node, select the platform and account and fill in the corresponding post fields.

#### Twitter/X Threads
Create multi-tweet threads:

```json
{
  "platforms": [
    {
      "platform": "twitter",
      "accountId": "twitter_account_123",
      "platformSpecificData": {
        "threadItems": [
          {"content": "Tweet 1 - Introduction"},
          {"content": "Tweet 2 - Details"},
          {"content": "Tweet 3 - Conclusion"}
        ]
      }
    }
  ]
}
```

#### Instagram Stories
Post to Instagram Stories:

```json
{
  "platforms": [
    {
      "platform": "instagram",
      "accountId": "instagram_account_123",
      "platformSpecificData": {
        "contentType": "story"
      }
    }
  ],
  "mediaItems": [
    {"type": "image", "url": "https://your-story-image.jpg"}
  ]
}
```

#### TikTok Privacy, Photo Carousel and Disclosure Settings

Control TikTok privacy plus optional PHOTO carousel media type (with background
music), commercial content disclosure, and AIGC labeling:

```json
{
  "platforms": [
    {
      "platform": "tiktok",
      "accountId": "tiktok_account_123",
      "platformSpecificData": {
        "tiktokSettings": {
          "privacy_level": "PUBLIC_TO_EVERYONE",
          "allow_comment": true,
          "allow_duet": true,
          "allow_stitch": true,
          "media_type": "PHOTO",
          "auto_add_music": true,
          "commercial_content_type": "brand_organic",
          "is_brand_organic_post": true,
          "video_made_with_ai": false
        }
      }
    }
  ]
}
```

PHOTO carousel posts require `media_type: "PHOTO"` and support `auto_add_music`
to attach TikTok-recommended background music. Brand and AIGC disclosures are
optional but required by TikTok policy when applicable.

#### YouTube Settings
Add custom thumbnails and first comments:

```json
{
  "platforms": [
    {
      "platform": "youtube",
      "accountId": "youtube_account_123",
      "platformSpecificData": {
        "firstComment": "Thanks for watching! Don't forget to like and subscribe!"
      }
    }
  ],
  "mediaItems": [
    {
      "type": "video",
      "url": "https://your-video.mp4",
      "thumbnail": "https://your-custom-thumbnail.jpg"
    }
  ],
  "tags": ["tutorial", "automation", "n8n"]
}
```

#### Bluesky Threads
Create multi-post threads on Bluesky:

```json
{
  "platforms": [
    {
      "platform": "bluesky",
      "accountId": "bluesky_account_123",
      "platformSpecificData": {
        "threadItems": [
          {"content": "Post 1 - Introduction"},
          {"content": "Post 2 - Details"},
          {"content": "Post 3 - Conclusion"}
        ]
      }
    }
  ]
}
```

### Media Upload

For a saved **Media → Upload** node, select **Manual (Base64 Data)** and replace `base64_encoded_data` with the file contents encoded as base64.

```json
{
  "resource": "media",
  "operation": "upload",
  "inputMode": "manual",
  "files": {
    "items": [
      {
        "filename": "image.jpg",
        "mimeType": "image/jpeg",
        "data": "base64_encoded_data"
      }
    ]
  }
}
```

For large files (>4MB), use the presign operation:

```json
{
  "resource": "media",
  "operation": "presign",
  "filename": "video.mp4",
  "contentType": "video/mp4"
}
```

### Webhooks

Set up webhooks to receive real-time notifications:

```json
{
  "resource": "webhooks",
  "operation": "create",
  "name": "Post updates",
  "url": "https://your-server.com/webhook",
  "events": ["post.published", "post.failed"]
}
```

Available webhook events:
- `post.scheduled` - Post scheduled
- `post.published` - Post published successfully
- `post.failed` - Post failed to publish
- `post.partial` - Post partially published (some platforms failed)

### Send Conversions

The **Conversions > Send Conversion** operation sends one conversion (a purchase, lead, sign-up...) to `POST /v1/events`. You need ads access and a saved destination for the profile. Zernio forwards the event to matching destinations. The v1 node can send the event without showing the API response in its output.

- **Profile ID** and **Event Name** are required. Pick a standard name (Purchase, Lead, Complete Registration, Subscribe, Start Trial, Schedule, Contact) or **Custom**.
- **User Data**: send plain values (email, phone, names, external ID, IP, user agent, click IDs such as fbc, fbp, gclid, ttclid, li_fat_id). Zernio hashes them for each platform; never hash them yourself.
- **Event ID** deduplicates the conversion. Map it from your source (an order ID, a lead ID) so re-runs and retries are not double counted; a random ID is generated when empty.
- **Event Time** accepts unix seconds or an ISO 8601 date and defaults to now.
- **Test Code** forwards each platform's test event code; test conversions are sent but not stored.

```json
{
  "resource": "conversions",
  "operation": "send",
  "profileId": "507f1f77bcf86cd799439011",
  "eventName": "Purchase",
  "userData": { "email": "jane@example.com", "gclid": "Cj0KCQ..." },
  "additionalFields": { "value": 49.9, "currency": "USD", "eventId": "order_1234" }
}
```

</details>

## Platform Requirements

- **Instagram**: Business account required (Personal/Creator accounts not supported)
- **Facebook**: Must be admin of Facebook pages
- **LinkedIn**: Company pages require admin access
- **TikTok**: Creator account recommended
- **YouTube**: Channel access required
- **Twitter/X**: Standard account
- **Threads**: Standard account
- **Bluesky**: Standard account (uses app password)
- **Pinterest**: Business account recommended
- **Reddit**: Account with posting privileges
- **Telegram**: Bot token required
- **Google Business**: Business profile owner/manager access
- **Snapchat**: Public profile required

## Plan Limits

Zernio enforces usage limits based on your plan:

- **Free**: 10 posts/month, 2 Social Sets - $0/mo
- **Build**: 120 posts/month, 10 Social Sets - $13/mo (billed yearly)
- **Accelerate**: Unlimited posts, 50 Social Sets - $33/mo (billed yearly)
- **Unlimited**: Unlimited posts, Unlimited Social Sets - $667/mo (billed yearly)

Optional add-ons available: Analytics, Comments + DMs

In node v1, choose **Usage Statistics → Get Stats** to check your usage.

## Error Handling

The node handles various error scenarios:

- **403**: Plan limits exceeded
- **401**: Invalid API key
- **400**: Invalid request data
- **404**: Resource not found
- **429**: Rate limit exceeded

Check the node output for detailed error messages and upgrade suggestions.

## Development

### Prerequisites
- Node.js 18+
- TypeScript
- n8n development environment

### Setup
```bash
git clone https://github.com/zernio-dev/n8n-nodes-zernio.git
cd n8n-nodes-zernio
npm install
npm run build
```

### Linting
```bash
npm run lint        # Check for issues
npm run lintfix     # Fix automatically
```

`npm run lint` uses the same ESLint rules as n8n's community node scanner (`npx @n8n/scan-community-package n8n-nodes-zernio`), so a clean lint means the package passes the verification scan. Releases are published from GitHub Actions with npm provenance, which n8n requires for community nodes.

## Support

- **Documentation**: [Zernio API Docs](https://docs.zernio.com)
- **Dashboard**: [zernio.com/dashboard](https://zernio.com/dashboard)
- **Email**: [miki@zernio.com](mailto:miki@zernio.com)
- **Issues**: [GitHub Issues](https://github.com/zernio-dev/n8n-nodes-zernio/issues)

## License

MIT

## Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests.

---

**Made with love by the Zernio team**

[Website](https://zernio.com) | [Documentation](https://docs.zernio.com) | [Dashboard](https://zernio.com/dashboard)
