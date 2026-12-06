# CRM for WhatsApp

A minimal CRM for WhatsApp built on the [Zapster API](https://zapsterapi.com). People who write to your WhatsApp number show up as contacts on a board with three stages (New, Negotiating, Closed). You open a contact, read the conversation and reply from the app.

It is a small Next.js project meant to be read, copied and changed. Zapster is an independent product and is not affiliated with WhatsApp or Meta.

![Board with contacts in three stages](./docs/screenshots/board.png)

| Conversation | Demo setup |
| --- | --- |
| ![Conversation with a reply form](./docs/screenshots/conversation.png) | ![Setup screen of the demo mode](./docs/screenshots/setup.png) |

Before the first message arrives, the board shows an [empty state](./docs/screenshots/empty-state.png). The screenshots use fictional names and phone numbers.

## What it shows

- Receiving messages through a webhook, with idempotent processing (deliveries can repeat).
- Sending a text reply through the API.
- Handling the API rate limit (`429` with `Retry-After`).
- A layered structure that keeps the Zapster API behind a small port, so the domain code has no HTTP in it.
- Two ways to run the same code: for yourself, or as a public demo where each visitor brings their own token.

What is ready, what is supported and what is planned is in [ROADMAP.md](./ROADMAP.md).

## Requirements

- Node.js 22 or newer.
- A Zapster account with an API token and one connected instance. The [documentation](https://developer.zapsterapi.com) explains both.
- A public HTTPS address so the API can deliver webhooks to your machine. In local development a tunnel does this: [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) or [ngrok](https://ngrok.com/download).

## Get the code

```bash
npx degit zapsterapi/examples/examples/crm-whatsapp my-crm
cd my-crm
cp .env.example .env
npm install
```

## The two modes

| | Self-hosted | Demo |
| --- | --- | --- |
| When | `ZAPSTER_API_TOKEN` and `ZAPSTER_INSTANCE_ID` are set | both are empty |
| Who uses it | you, one WhatsApp number | any visitor, each with their own token |
| Where the token lives | your environment | an encrypted cookie in the visitor's browser |
| Webhook | you register it once | the app registers one per session and removes it on sign out |
| Sending | replies to any contact on the board | replies only to contacts who wrote first |

### Self-hosted mode

1. Start a tunnel to port 3000 and copy the HTTPS address it prints:

   ```bash
   cloudflared tunnel --url http://localhost:3000
   # or: ngrok http 3000
   ```

2. Fill in `.env`:

   ```bash
   ZAPSTER_API_TOKEN=<your-api-token>
   ZAPSTER_INSTANCE_ID=<your-instance-id>
   WEBHOOK_KEY=<output of: openssl rand -hex 32>
   APP_URL=https://<your-tunnel-address>
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

4. Register the webhook on your instance. The URL ends with your `WEBHOOK_KEY`:

   ```bash
   curl -X POST "https://api.zapsterapi.com/v1/wa/instances/<your-instance-id>/webhooks" \
     -H "Authorization: Bearer <your-api-token>" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://<your-tunnel-address>/api/webhooks/zapster/<your-webhook-key>",
       "name": "crm-whatsapp example",
       "events": ["message.received", "message.sent"]
     }'
   ```

   The answer has the `id` of the webhook. Keep it if you want to remove the webhook later.

5. Open http://localhost:3000 and send a WhatsApp message to your connected number from another phone. The contact appears in the New column within a few seconds. Open it and send a reply.

To remove the webhook when you are done:

```bash
curl -X DELETE "https://api.zapsterapi.com/v1/wa/instances/<your-instance-id>/webhooks/<webhook-id>" \
  -H "Authorization: Bearer <your-api-token>"
curl -X DELETE "https://api.zapsterapi.com/v1/webhooks/<webhook-id>" \
  -H "Authorization: Bearer <your-api-token>"
```

Self-hosted mode has no login screen. Do not expose it to the internet without putting your own authentication in front of it: anyone who can open the app can read the conversations and send replies.

### Demo mode

Demo mode is for hosting the example publicly so people can try it with their own account.

1. Start a tunnel as above (or deploy the app) and fill in `.env`:

   ```bash
   ZAPSTER_API_TOKEN=
   ZAPSTER_INSTANCE_ID=
   APP_URL=https://<your-public-address>
   SESSION_SECRET=<output of: openssl rand -hex 32>
   ```

2. Start the app with `npm run dev` and open the public address. You land on `/setup`.
3. Paste a test API token, then choose a connected instance.
4. Send a WhatsApp message to that number from another phone, then reply from the board.
5. Click "Sign out". The app removes the webhook it created and deletes your contacts and messages.

How the demo treats a visitor's token and data:

- The token is kept only in an encrypted, `httpOnly` cookie that expires after 24 hours. It is never written to the database, to `localStorage` or to logs.
- The app adds one webhook of its own to the chosen instance, with a URL that only that session knows. It never changes or removes webhooks that already existed.
- Every database row belongs to a random session id. Signing out deletes them. Rows of sessions that expired without a sign out are deleted the next time someone connects.
- If a session expires without a sign out, the app can no longer remove its webhook, because the token is gone. Deliveries to that webhook are answered with `404`. The webhook is named "crm-whatsapp example (demo session)", so it is easy to find and remove in the Zapster dashboard.
- The demo is reply-only. It has no screen to start a conversation, and the server refuses to message a contact who did not write first.

### Try the board without a number

In self-hosted mode you can fill the board with fictional contacts. With the app running:

```bash
npm run seed
```

The script posts fake webhook events to your local app. It does not call the Zapster API and sends nothing to WhatsApp. Any non-empty value works for `ZAPSTER_API_TOKEN` and `ZAPSTER_INSTANCE_ID` if you only want to look at the board this way; replies will fail until the values are real.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `ZAPSTER_API_TOKEN` | self-hosted | API token. Set together with `ZAPSTER_INSTANCE_ID`. Leave both empty for demo mode. |
| `ZAPSTER_INSTANCE_ID` | self-hosted | The instance (WhatsApp number) the CRM works with. |
| `WEBHOOK_KEY` | self-hosted | Secret that is part of the webhook URL. At least 32 characters. |
| `APP_URL` | yes | Public HTTPS address of the app. Default: `http://localhost:3000`. |
| `SESSION_SECRET` | demo, in production | Encrypts the session cookie. At least 32 characters. In development a default is used and a warning is printed. |
| `DATABASE_URL` | no | Postgres connection string. When empty, PGlite stores the data in a local folder. |
| `PGLITE_DATA_DIR` | no | Folder of the PGlite database. Default: `.zapster/pglite`. |
| `ZAPSTER_API_URL` | no | Base URL of the API. Default: `https://api.zapsterapi.com/v1`. |
| `ZAPSTER_TELEMETRY_DISABLED` | no | Set to `1` to turn telemetry off. `DO_NOT_TRACK=1` does the same. |
| `ZAPSTER_TELEMETRY_URL` | no | Override of the "example started" endpoint, for testing or your own collector. Empty or unset uses `https://telemetry.zapsterapi.com/v1/events/examples`. |

## Commands

```bash
npm run dev          # start in development
npm run build        # production build
npm run start        # run the production build
npm run test         # unit and repository tests (Vitest)
npm run lint
npm run typecheck
npm run seed         # fictional contacts for a local self-hosted app
npm run db:generate  # create a migration after changing the schema
```

## How it is built

```
src/
├── app/            routes only: pages, the webhook endpoint, the health check
├── server/         server actions: validate input, call a use case
├── core/           the domain, with no framework and no IO
│   ├── entities/   contact, message, credentials, demo session
│   ├── ports/      interfaces the domain needs: repositories, gateways, credentials
│   ├── use-cases/  receive-message, send-reply, move-contact, demo session lifecycle
│   └── webhook/    the map from event type to handler
├── infra/          adapters behind the ports
│   ├── config/     the only reader of process.env
│   ├── db/         Drizzle schema, repositories, migrations runner
│   ├── zapster/    the HTTP client, the gateways, webhook payload validation
│   ├── credentials/ environment and session-cookie credentials, webhook key
│   └── telemetry/  the single telemetry file
├── container.ts    composition root: wires infra into core
└── ui/             components, including the brand tokens in ui/brand/
```

A few decisions worth knowing before you change things:

- **Webhook security.** The Zapster documentation does not describe a signature for webhook deliveries, so the endpoint is protected by a long random key in its URL (`/api/webhooks/zapster/<key>`), compared in constant time. Keep the URL secret, serve it over HTTPS, and remember that the path shows up in access logs.
- **Idempotency.** Messages have a unique constraint on `(session_id, id)`. A repeated delivery is acknowledged and changes nothing.
- **Replies and the `message.sent` event.** A reply sent from the app is stored right away with the id returned by the send endpoint. `message.sent` events with origin `zapsterapi` are skipped, so the reply is not shown twice. Events with origin `whatsapp` (typed on the phone) are stored, so the conversation stays complete. A side effect: messages sent through the API by another system do not appear in the conversation.
- **Database.** One Postgres schema, two drivers. Without `DATABASE_URL` the app uses PGlite, a Postgres that runs inside the Node.js process and stores its data in a folder. That is convenient for one process. With `DATABASE_URL` it uses a Postgres server. Migrations in `drizzle/` are applied on startup.
- **Stateless app.** Nothing is cached in memory between requests. With `DATABASE_URL` set you can run several replicas. The board refreshes by polling every few seconds.
- **Rate limit.** The HTTP client waits for `Retry-After` and retries a few times when the API answers `429`.

## Zapster API features used

| Feature | Where | Documentation |
| --- | --- | --- |
| Send a text message | `src/infra/zapster/zapster-messaging-gateway.ts` | [Sending messages](https://developer.zapsterapi.com/pt-BR/v1/api-reference/messages/sending) |
| List instances | `src/infra/zapster/zapster-instance-gateway.ts` | [List instances](https://developer.zapsterapi.com/pt-BR/v1/api-reference/instance/list-instances) |
| Create a webhook on an instance | `src/infra/zapster/zapster-instance-gateway.ts` | [Create webhook](https://developer.zapsterapi.com/pt-BR/v1/api-reference/instance/create-webhook) |
| Remove a webhook | `src/infra/zapster/zapster-instance-gateway.ts` | [From an instance](https://developer.zapsterapi.com/pt-BR/v1/api-reference/instance/delete-webhook), [from the account](https://developer.zapsterapi.com/pt-BR/v1/api-reference/webhooks/delete-webhook) |
| `message.received` and `message.sent` events | `src/infra/zapster/webhook-events.ts` | [Events](https://developer.zapsterapi.com/pt-BR/v1/webhooks/intro), [available events](https://developer.zapsterapi.com/pt-BR/v1/webhooks/available-events) |
| Rate limit handling | `src/infra/zapster/http-client.ts` | [Rate limit](https://developer.zapsterapi.com/en/v1/concepts/rate-limit) |

## Tests

```bash
npm run test
```

Use cases are tested with in-memory repositories. The Drizzle repositories are tested against an in-memory PGlite with the real migrations, so the unique constraint that makes webhooks idempotent is covered.

## Using with AI coding agents

[`AGENTS.md`](./AGENTS.md) has the rules of this project, and `.claude/skills/` has step-by-step recipes for common changes: adding a webhook event handler, adding a contact field and sending media.

## Telemetry

This example has anonymous usage telemetry, as described in the [Telemetry section of the repository README](https://github.com/zapsterapi/examples#telemetry). It adds a `User-Agent` and an `X-Zapster-Client` header to the API requests the app already makes. On each start it also sends one anonymous "example started" event to `https://telemetry.zapsterapi.com/v1/events/examples` (override it with `ZAPSTER_TELEMETRY_URL`). All of the code is in [`src/infra/telemetry/telemetry.ts`](./src/infra/telemetry/telemetry.ts). Turn it off with `ZAPSTER_TELEMETRY_DISABLED=1` or `DO_NOT_TRACK=1`.

## Responsible use

This example is for conversations people expect: it lists contacts who wrote to you and lets you answer them. It has no bulk sending and no contact import. Read the [responsible use rules](https://github.com/zapsterapi/examples#responsible-use) of the repository before you build on it. A number connected through the unofficial connection can be restricted or banned by WhatsApp at any time, and nothing in this example removes that risk.

## License

[MIT](https://github.com/zapsterapi/examples/blob/main/LICENSE).
