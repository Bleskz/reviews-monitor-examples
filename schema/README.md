# Schemas

## `unified-review.schema.json`

JSON Schema (draft 2020-12) for the `record_kind: "review"` records emitted by the Reviews Monitor Actor.

You can use it to:

- Generate types in TypeScript (`json-schema-to-typescript`), Python (`datamodel-code-generator`), Rust (`schemars`), or Go (`schema-generate`).
- Validate downstream consumers in CI.
- Document your own integration without re-typing the field list.

Example: TypeScript types in one line:

```bash
npx json-schema-to-typescript schema/unified-review.schema.json > UnifiedReview.ts
```

## Companion record shapes (not yet exported as JSON Schema)

Two more record kinds accompany the reviews in every run. They share the `record_kind` discriminator.

### `health` (one per source per run)

```json
{
  "record_kind": "health",
  "source": "google_maps",
  "target_label": "Joe's Pizza Brooklyn",
  "ok": true,
  "reviews_returned": 27,
  "total_available": 312,
  "degraded": false,
  "message": null
}
```

`ok: false` or `degraded: true` is your signal that this run can't be trusted for that source. Suppress alerts and don't emit deletions based on a degraded fetch.

### `summary` (one per run)

```json
{
  "record_kind": "summary",
  "delta_counts": { "new": 2, "owner_replied": 1, "text_changed": 1, "deleted": 0 },
  "shifts": [
    { "source": "google_play", "target_label": "Spotify", "avg_drop": -0.4 }
  ],
  "unanswered_negatives": 17,
  "headline": "Average rating on Spotify dropped 0.4 to 4.1. 17 negative reviews awaiting a reply."
}
```

`headline` is designed to be readable by AI agents over MCP — they can relay run results without parsing the arrays.
