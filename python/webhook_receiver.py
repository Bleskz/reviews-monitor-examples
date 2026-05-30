"""Receive Reviews Monitor webhook alerts and forward them to Slack.

In the Actor input, set webhookUrl to: https://<your-host>/reviews-monitor

Setup:
    pip install -r requirements.txt
    export SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
    uvicorn webhook_receiver:app --port 3000
Then expose port 3000 (ngrok, Cloudflare Tunnel, fly.io, whatever).
"""

import os
import httpx
from fastapi import FastAPI, Request

app = FastAPI()


@app.post("/reviews-monitor")
async def receive_alert(request: Request) -> dict[str, str]:
    payload = await request.json()
    kind = payload.get("kind")

    if kind == "rating_drop":
        text = f":warning: *Rating drop* — *{payload['target_label']}* ({payload['source']})\n{payload['summary']}"
    elif kind == "neg_spike":
        text = f":rotating_light: *Negative spike* — *{payload['target_label']}*\n{payload['summary']}"
    elif kind == "review_bomb":
        text = f":no_entry: *Review-bombing suspected* — *{payload['target_label']}*\n{payload['summary']}"
    else:
        text = f"Unknown alert kind: {kind}"

    slack_url = os.environ.get("SLACK_WEBHOOK_URL")
    if slack_url:
        async with httpx.AsyncClient() as client:
            await client.post(slack_url, json={"text": text})
    else:
        print(f"[would post to slack] {text}")

    return {"status": "ok"}
