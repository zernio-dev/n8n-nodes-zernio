# Zernio workflows for n8n

Each example starts inactive and uses built-in n8n nodes. You can try it without installing the Zernio community node.

## Choose a workflow

- **[Draft social posts from an RSS feed](https://raw.githubusercontent.com/zernio-dev/n8n-nodes-zernio/master/examples/rss.json?utm_source=github&utm_medium=referral&utm_campaign=n8n_workflows&utm_content=rss)**<br>
  Enter your feed URL and a connected account ID in **Publishing settings**. Connect OpenAI in **Write a caption**. When enabled, the workflow sends drafts to Zernio for approval.
- **[Schedule posts from Google Sheets](https://raw.githubusercontent.com/zernio-dev/n8n-nodes-zernio/master/examples/calendar.json?utm_source=github&utm_medium=referral&utm_campaign=n8n_workflows&utm_content=calendar)**<br>
  Connect Google Sheets in **Read calendar** and enter the spreadsheet ID. Use the column headings in the yellow note. Try one row marked `Approved` with a unique ID and a time one hour ahead in UTC.
- **[Schedule one vertical video on three networks](https://raw.githubusercontent.com/zernio-dev/n8n-nodes-zernio/master/examples/video.json?utm_source=github&utm_medium=referral&utm_campaign=n8n_workflows&utm_content=video)**<br>
  Add Instagram, YouTube and LinkedIn account IDs. Supply the YouTube link and a public link to your original MP4. Check the rights and visibility settings. YouTube starts private.
- **[Answer common questions on Instagram or Facebook](https://raw.githubusercontent.com/zernio-dev/n8n-nodes-zernio/master/examples/replies.json?utm_source=github&utm_medium=referral&utm_campaign=n8n_workflows&utm_content=replies)**<br>
  In **Reply settings**, choose one account with Zernio Inbox access and write answers safe to share publicly. Connect OpenAI in both classification steps. Leave the post ID blank for direct messages only.
- **[Download a weekly CSV report](https://raw.githubusercontent.com/zernio-dev/n8n-nodes-zernio/master/examples/weekly.json?utm_source=github&utm_medium=referral&utm_campaign=n8n_workflows&utm_content=weekly)**<br>
  Run once and open **Download weekly CSV**. The report counts each post once by its scheduled date in the previous Monday-to-Sunday week, in UTC.

## Import and test

1. Save a link above as a JSON file. In a new n8n workflow, open the **…** menu and choose **Import JSON** or **Import from File**. If your menu offers **Import from URL**, paste the link there instead.
2. Read the yellow setup note. In each **HTTP Request** to `api.zernio.com`, select **Generic Credential Type** → **Bearer Auth**. Save your Zernio API key there without the `Bearer` prefix. Reuse that credential for all Zernio requests.
3. Use a test account and sample data. Leave `enableWrites` or `enableReplies` off and run manually. Tests can still read live data and incur OpenAI charges.
4. Check the results before enabling posts or replies. Publish the workflow in n8n to start its timer. The video workflow runs manually, so turn writes back off after scheduling.
