# Change types

Every `record_kind: "review"` carries a `change_type`. It's the load-bearing field — alerts, dashboards, and reply queues all key off it.

| change_type | When it fires | Typical downstream action |
|---|---|---|
| `new` | Review id wasn't in the previous run | Score sentiment, add to reply queue if negative, count toward `neg_spike` |
| `rating_changed` | Same review id, the star count differs from last run | Re-classify, re-check `needs_response` |
| `text_changed` | Same review id, the body's hash differs | Re-classify, escalate if it was a quiet 5★ that turned into a 1★ rant |
| `owner_replied` | Same review id, owner response went from null to non-null | Remove from reply queue |
| `deleted` | Review id was in the previous run, not in the current one — **and** the deletion guard passed | Audit (deleted reviews are rare; many are platform-removed for ToS) |
| `unchanged` | Only emitted when `deltasOnly: false`. Same review, no change | Usually ignored |

## The deletion guard

A missing review id could mean the review was deleted *or* the fetch was truncated. Throttled fetches and degraded sources are far more common than actual deletions. The Actor emits `deleted` only when **all three** of the following hold:

1. **The run is healthy.** The `health` record for the source has `ok: true` and `degraded: false`.
2. **The fetch is not truncated.** Today's `reviews_returned` is at least 50% of the previous run's window size.
3. **The missing review's date is inside today's window.** Reviews older than the oldest one returned this run have rolled out the back — that's not a deletion.

If any check fails, the review is not emitted as deleted, and its fingerprint is carried forward in state so a real deletion can still be detected later.

## Baseline runs

The first time the Actor runs against a target, there's no prior state — every review is `new`. The run is flagged `baseline: true` and webhook alerts are suppressed for it. (Otherwise you'd trigger the `neg_spike` threshold from months of historical negatives.)

Day-2 onward, alerts fire normally.
