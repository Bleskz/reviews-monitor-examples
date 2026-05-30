"""Run the Reviews Monitor Actor and print what changed.

Setup:
    pip install -r requirements.txt
    export APIFY_TOKEN=your_token_here
    python basic_run.py
"""

import os
from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])

run = client.actor("monitorlab/reviews-monitor").call(
    run_input={
        "googlePlayUrls": ["com.spotify.music"],
        "appleAppStoreUrls": ["324684580"],
        "googleMapsUrls": [],
        "maxReviewsPerTarget": 100,
        "deltasOnly": True,
    }
)

items = list(client.dataset(run["defaultDatasetId"]).iterate_items())

reviews = [i for i in items if i.get("record_kind") == "review"]
health = [i for i in items if i.get("record_kind") == "health"]
summary = next((i for i in items if i.get("record_kind") == "summary"), None)

print(f"\nRun {run['id']} — {len(reviews)} review deltas\n")

for r in reviews:
    tag = r["change_type"].ljust(15)
    stars = "★" * r["rating_normalized_0_5"] + "☆" * (5 - r["rating_normalized_0_5"])
    print(f"  [{tag}] {r['source'].ljust(16)} {stars}  {r['target_label']}")
    text = r.get("text", "")
    print(f"                    {text[:90]}{'…' if len(text) > 90 else ''}")
    if r.get("needs_response"):
        print(f"                    -> needs_response: true")

print("\nHealth:")
for h in health:
    if h.get("ok") and not h.get("degraded"):
        status = "ok"
    elif h.get("degraded"):
        status = "DEGRADED"
    else:
        status = "FAILED"
    total = h.get("total_available", "?")
    print(f"  {h['source'].ljust(16)} {h['target_label'].ljust(30)} {status}  ({h.get('reviews_returned', 0)} of {total})")

if summary:
    print(f"\n{summary['headline']}\n")
