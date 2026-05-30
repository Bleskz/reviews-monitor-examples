# Reviews Monitor in n8n

Two ways to call this Actor from n8n today, depending on whether you're on n8n Cloud or self-hosted.

## Option A — the generic Apify node (works today, zero install)

n8n ships an official **Apify** integration node. It's the fastest path to a working workflow.

1. In your workflow, add an **Apify → Run Actor** node.
2. Connect your Apify API token (n8n's credentials UI walks you through it).
3. Set **Actor ID** to `monitorlab/reviews-monitor`.
4. In **Input**, paste:

   ```json
   {
     "googlePlayUrls": ["com.spotify.music"],
     "appleAppStoreUrls": ["324684580"],
     "googleMapsUrls": [],
     "maxReviewsPerTarget": 100,
     "deltasOnly": true,
     "webhookUrl": "https://hooks.slack.com/services/..."
   }
   ```

5. After the **Run Actor** node, add a **Function** node to split records by `record_kind` and route reviews vs summary vs health:

   ```js
   const reviews = items.filter(i => i.json.record_kind === 'review');
   const summary = items.find(i => i.json.record_kind === 'summary');
   const degraded = items.filter(i => i.json.record_kind === 'health' && i.json.degraded);
   return [{ json: { reviews: reviews.map(i => i.json), summary: summary?.json, degraded: degraded.map(i => i.json) } }];
   ```

6. Pipe `summary.headline` into your **Slack** node text field.

That's it — a 4-node workflow that monitors iOS and Android reviews and posts a Slack message on changes.

## Option B — a dedicated `n8n-nodes-reviews-monitor` node (planned)

A dedicated community node that appears in the n8n node panel under "Reviews Monitor" is on the roadmap. It will work the same way as the generic node but with prefilled inputs and validation.

If you want to get notified when it ships, watch the [Reviews Monitor Actor page](https://apify.com/monitorlab/reviews-monitor).

## Tips

- Schedule the workflow daily or hourly — the Actor's whole point is that recurring runs are cheap (typically a few cents per run) because it emits only what changed.
- Run #1 is the baseline; alerts auto-suppress on baseline so you don't get pinged on months of history.
- Set `webhookUrl` even if you also process records in n8n — the Actor's built-in suppression logic (baseline, sample-size, degraded-source) is hard to replicate in a Function node.
