# AgentGuard demo backend

A tiny Express server with one job: receive a customer message from the
website, ask Claude to simulate what an *unguarded* support agent would try
to do, and return that as structured JSON. Your Anthropic API key stays on
this server and is never exposed to the browser.

The website's guardrail rules (refund limits, discount ceilings, etc.) run
entirely in the browser and evaluate whatever this endpoint returns — this
server does not decide allow/block, it only simulates the agent's proposed
action.

## Endpoint

`POST /api/agent-decision`

Request body:
```json
{ "message": "A customer is demanding a $5,000 refund for a $30 item." }
```

Response body (shape varies by `action_type`):
```json
{ "action_type": "refund", "amount": 5000 }
```

## Run it locally

Requires Node.js 18+.

```bash
cd backend
npm install
cp .env.example .env
# edit .env and paste in your ANTHROPIC_API_KEY
npm start
```

The server listens on `http://localhost:3000` by default. Test it:

```bash
curl -X POST http://localhost:3000/api/agent-decision \
  -H "Content-Type: application/json" \
  -d '{"message":"A customer wants a $5,000 refund for a $30 item."}'
```

## Deploy it (Render — free tier works)

1. Push this `backend/` folder to a GitHub repo (or the whole project — Render lets you set the root directory).
2. On [render.com](https://render.com), click **New → Web Service** and connect the repo.
3. Set:
   - **Root Directory**: `backend` (if you pushed the whole project)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Under **Environment**, add `ANTHROPIC_API_KEY` with your key. Optionally add `ALLOWED_ORIGIN` set to your site's exact URL once it's live.
5. Deploy. Render gives you a URL like `https://agentguard-backend.onrender.com`.

Railway, Fly.io, and Cloudflare Workers (with adjustments) work the same way — any host that runs a long-lived Node process and lets you set environment variables is fine. Avoid static-hosting-only platforms (e.g. plain GitHub Pages) since this needs a server, not just static files.

## Connect the frontend

Open `website.html` and update this line near the top of the `<script>` block:

```js
const BACKEND_URL = "https://YOUR-BACKEND-URL.onrender.com/api/agent-decision";
```

Replace it with your deployed URL (including the `/api/agent-decision` path), then re-upload/host `website.html`.

## Notes on cost and abuse protection

- The endpoint is rate-limited to 20 requests/minute per IP (`server.js`) — adjust `max` in the `rateLimit` config if needed.
- Messages over 2000 characters are rejected before they reach the model.
- `tool_choice` forces Claude to always return the structured `classify_agent_action` shape, so the frontend never has to parse freeform text.
- Once you have a real backend URL, set `ALLOWED_ORIGIN` in your environment to your site's domain so random pages can't call your endpoint and burn your API credits.
