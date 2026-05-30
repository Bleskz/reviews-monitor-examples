// Run the Reviews Monitor Actor and print what changed.
//
// Setup:
//   1. npm install
//   2. export APIFY_TOKEN=your_token_here   (get one at apify.com/account#/integrations)
//   3. node basic-run.js

import { ApifyClient } from "apify-client";

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

const run = await client.actor("monitorlab/reviews-monitor").call({
  googlePlayUrls: ["com.spotify.music"],
  appleAppStoreUrls: ["324684580"],
  googleMapsUrls: [],
  maxReviewsPerTarget: 100,
  deltasOnly: true,
});

const { items } = await client.dataset(run.defaultDatasetId).listItems();

const reviews = items.filter((i) => i.record_kind === "review");
const health = items.filter((i) => i.record_kind === "health");
const summary = items.find((i) => i.record_kind === "summary");

console.log(`\nRun ${run.id} — ${reviews.length} review deltas\n`);

for (const r of reviews) {
  const tag = r.change_type.padEnd(15);
  const stars = "★".repeat(r.rating_normalized_0_5) + "☆".repeat(5 - r.rating_normalized_0_5);
  console.log(`  [${tag}] ${r.source.padEnd(16)} ${stars}  ${r.target_label}`);
  console.log(`                    ${r.text.slice(0, 90)}${r.text.length > 90 ? "…" : ""}`);
  if (r.needs_response) console.log(`                    -> needs_response: true`);
}

console.log("\nHealth:");
for (const h of health) {
  const status = h.ok && !h.degraded ? "ok" : h.degraded ? "DEGRADED" : "FAILED";
  console.log(`  ${h.source.padEnd(16)} ${h.target_label.padEnd(30)} ${status}  (${h.reviews_returned} of ${h.total_available ?? "?"})`);
}

if (summary) {
  console.log(`\n${summary.headline}\n`);
}
