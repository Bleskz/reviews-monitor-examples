# Why the deletion guard exists

If your monitor naively emits `deleted` for every review that disappears from one run to the next, you'll see a "deletion wave" every time a source has a bad day. Apple throttles. Google Maps degrades. Networks drop. Your `maxReviewsPerTarget` setting got bumped down.

A review that was in yesterday's state but isn't in today's state did one of two things:

1. **The user (or platform) deleted it.**
2. **The fetch was truncated** — the review is still there, just outside the window today's run returned.

Reason (2) is far more common than reason (1) in practice. The deletion guard is three checks. Only emit `deleted` if **all three pass**:

```ts
function shouldEmitDeletion(
  prior: ReviewFingerprint,
  health: { ok: boolean; reviews_returned: number; degraded: boolean },
  prevWindowSize: number,
  currentOldestIso: string
): boolean {
  // (a) the current run must be healthy
  if (!health.ok || health.degraded) return false;

  // (b) the fetch must not be truncated:
  //     today's count must be at least half of what the previous window held
  if (health.reviews_returned < prevWindowSize * 0.5) return false;

  // (c) the missing review's date must fall inside today's window
  //     (older reviews "rolled out the back" — that's not a deletion)
  if (prior.date_iso < currentOldestIso) return false;

  return true;
}
```

## What to do when the guard blocks a deletion

Carry the fingerprint forward in state. Otherwise the review vanishes from your monitor's memory entirely, and a real deletion later on can never be detected.

```ts
// in the next run's state-update step:
const carryForward = priorFingerprints.filter(f =>
  currentIds.has(f.review_id) || !shouldEmitDeletion(f, health, prevWindowSize, currentOldestIso)
);
```

The cost is small (a few extra fingerprints in the state blob); the benefit is that the monitor stays honest even after a throttled day.

## Why this is non-obvious

The naive version of a delta diff looks like a one-line set-difference. It even works for a while — until the first time a source throttles and your downstream sees 50 fake deletions. Most teams find out about this the hard way; that's why the guard is built in.
