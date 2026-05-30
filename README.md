# Reviews Monitor — examples

Client examples, schemas, and integration snippets for the **[Reviews Monitor Apify Actor](https://apify.com/monitorlab/reviews-monitor)** — a multi-source review monitor for Google Play, Apple App Store, and Google Maps that detects what changed since the last run, normalizes ratings and sentiment, and fires webhook alerts on rating drops.

> This repo contains **client-side code and public schemas only**. The Actor itself is closed-source. The point of these examples is to make the Actor easy to consume from any stack.

## What you'll find here

| Path | What it is |
|---|---|
| [`schema/`](./schema/) | The `UnifiedReview` JSON Schema and a per-field explainer |
| [`nodejs/`](./nodejs/) | Run the Actor and process deltas in Node.js |
| [`python/`](./python/) | Same flow in Python (`apify-client`) |
| [`n8n/`](./n8n/) | How to call the Actor from an n8n workflow |
| [`docs/`](./docs/) | The five change types, the webhook payload shapes, and the deletion-guard explainer |

## Quick start (Node.js)

```bash
npm install apify-client
```

```js
import { ApifyClient } from "apify-client";

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

const run = await client.actor("monitorlab/reviews-monitor").call({
  googlePlayUrls: ["com.spotify.music"],
  appleAppStoreUrls: ["324684580"],
  maxReviewsPerTarget: 100,
  deltasOnly: true,
});

const { items } = await client.dataset(run.defaultDatasetId).listItems();

for (const item of items) {
  if (item.record_kind === "review") {
    console.log(`[${item.change_type}] ${item.target_label}: ${item.rating_normalized_0_5}★ — ${item.text}`);
  } else if (item.record_kind === "summary") {
    console.log(item.headline);
  }
}
```

Full runnable example: [`nodejs/basic-run.js`](./nodejs/basic-run.js).

## The output shape, in one paragraph

Every run emits three record kinds:

- **`review`** — one per review delta (`new` / `rating_changed` / `text_changed` / `owner_replied` / `deleted`). Carries normalized rating (0–5), sentiment, language, `needs_response` boolean, and a hashed author.
- **`health`** — one per source per run. Tells you whether the source actually worked and whether the fetch was complete or degraded.
- **`summary`** — one per run. Has delta counts, aggregate shifts, and a plain-English `headline` ready for a Slack message or an AI agent.

Run #1 captures a baseline (alerts auto-suppressed). Run #2+ emits only what changed. See [`docs/change-types.md`](./docs/change-types.md) for the full enum.

## License

MIT. Use freely.
