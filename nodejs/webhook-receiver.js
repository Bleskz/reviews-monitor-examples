// Receive Reviews Monitor webhook alerts and forward them to Slack.
//
// In the Actor input, set webhookUrl to: https://<your-host>/reviews-monitor
//
// Setup:
//   1. npm install
//   2. export SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
//   3. node webhook-receiver.js
// Then expose port 3000 (ngrok, Cloudflare Tunnel, fly.io, whatever).

import express from "express";

const app = express();
app.use(express.json());

app.post("/reviews-monitor", async (req, res) => {
  const payload = req.body;

  // Three alert kinds: rating_drop, neg_spike, review_bomb.
  // Route them differently if you want — different channels, different mentions.
  let text;
  switch (payload.kind) {
    case "rating_drop":
      text = `:warning: *Rating drop* — *${payload.target_label}* (${payload.source})\n${payload.summary}`;
      break;
    case "neg_spike":
      text = `:rotating_light: *Negative spike* — *${payload.target_label}*\n${payload.summary}`;
      break;
    case "review_bomb":
      text = `:no_entry: *Review-bombing suspected* — *${payload.target_label}*\n${payload.summary}`;
      break;
    default:
      text = `Unknown alert kind: ${payload.kind}`;
  }

  if (process.env.SLACK_WEBHOOK_URL) {
    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } else {
    console.log("[would post to slack]", text);
  }

  res.status(200).send("ok");
});

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`Listening on :${port}/reviews-monitor`));
