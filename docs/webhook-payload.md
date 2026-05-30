# Webhook payloads

Set `webhookUrl` in the Actor input. The Actor POSTs JSON to it when an alert condition fires. Three `kind`s exist — route them to different Slack channels or different on-call schedules by branching on the field.

## `rating_drop`

```json
{
  "kind": "rating_drop",
  "source": "google_play",
  "target_id": "com.spotify.music",
  "target_label": "Spotify",
  "from_avg": 4.5,
  "to_avg": 4.1,
  "delta": -0.4,
  "sample_size": 100,
  "summary": "Average rating on Spotify dropped 0.4 to 4.1 (last 100 reviews)."
}
```

Fires when the recent-window average falls by ≥ `avgDropThreshold` (default 0.3) versus the previous run.

## `neg_spike`

```json
{
  "kind": "neg_spike",
  "source": "apple_app_store",
  "target_label": "Spotify",
  "new_negatives": 17,
  "summary": "17 new negative reviews on Spotify in the last 24 hours."
}
```

Fires when at least `negSpikeThreshold` (default 5) new negative reviews appear in a single run.

## `review_bomb`

```json
{
  "kind": "review_bomb",
  "source": "google_play",
  "target_label": "Spotify",
  "burst_count": 42,
  "window_minutes": 60,
  "summary": "Review-bombing suspected on Spotify: 42 mostly-one-star reviews in 60 minutes."
}
```

A burst of mostly-one-star reviews in a short window. Different from a slow drift down — usually warrants a louder, separately-routed alert.

## Suppression rules

The Actor never POSTs when:

- The current run is a **baseline** run (no prior state existed).
- The recent-window sample size is below ~10.
- The source's `health` record has `degraded: true`.

If you're rolling your own equivalent, plan for these three from the start. They convert the alert from "noisy daily annoyance" to "fires maybe twice a month, every time worth a look."

## Slack / Discord / Teams formatting

Slack incoming webhook:

```json
{
  "text": ":warning: *Rating drop detected*\n*Spotify* (google_play)\nRecent-review average dropped 0.4 to 4.1 (last 100 reviews). 17 negative reviews awaiting a reply."
}
```

For Discord, swap `:warning:` for `⚠️`. For Teams Incoming Webhook connector, the same JSON works.
