# AGENTS.md

Instructions for AI coding agents (and people) changing this example. It is a minimal CRM for WhatsApp built on the Zapster API. Zapster is an independent product, not affiliated with WhatsApp or Meta.

## Before you write an API call

Read https://developer.zapsterapi.com first. Never guess an endpoint, a header, a payload field or a webhook event name. If the documentation does not describe something, leave a `TODO` that links the page you checked and say so. Every Zapster API call in this app goes through `src/infra/zapster/`.

## Commands

```bash
npm install
npm run dev         # http://localhost:3000
npm run test        # Vitest
npm run lint
npm run typecheck
npm run build
npm run db:generate # after changing src/infra/db/schema.ts
```

## Layers

```
src/app/         routes only: read the request, call the container, render
src/server/      server actions: validate input, call a use case, revalidate
src/core/        pure domain: entities, ports, use cases. No Next.js, no IO
src/infra/       adapters: env, database, Zapster API, credentials, telemetry
src/container.ts composition root: the only place that wires infra into core
src/ui/          presentational components. No data access
```

Rules:

- `core` imports nothing from `infra`, `app`, `server` or `ui`. Use cases receive their dependencies as ports (interfaces in `src/core/ports/`).
- `process.env` is read only in `src/infra/config/env.ts`.
- HTTP calls to the Zapster API live only in `src/infra/zapster/http-client.ts`.
- Keep the app stateless: no in-memory caches, queues or timers that would break with more than one replica. State goes to the database or to the session cookie.
- One responsibility per file. File names use kebab-case.
- Tests are colocated (`*.test.ts`). Use cases are tested with the in-memory repositories in `src/core/testing/`.

## Two modes

- **Self-hosted**: `ZAPSTER_API_TOKEN` and `ZAPSTER_INSTANCE_ID` are set. One tenant.
- **Demo**: no token in the environment. The visitor pastes a token on `/setup`. The token lives only in an encrypted `httpOnly` cookie. Never write it to the database, to a log, to `localStorage` or to a URL.

Every database row carries a `session_id`, and every query filters by it. Do not add a query without that filter.

## Security and data

- Never log tokens, the webhook key, phone numbers or message content.
- Webhook deliveries can repeat. Handlers must be idempotent: messages are unique by `(session_id, id)`.
- Seed and screenshot data must be obviously fake.

## Responsible use

This example is reply-first: contacts appear when they write to the connected number. Do not add bulk sending, contact import for broadcast, or any way to message people who did not write first in demo mode. See the responsible use rules in the repository README.

## Recipes

Step-by-step recipes for common changes live in `.claude/skills/`.

## Brand

`src/ui/brand/` holds the Zapster tokens and logo. One green accent on a near-black background, text on green uses `primary-ink`. Do not imitate the WhatsApp interface and do not use the WhatsApp logo.
