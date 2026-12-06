---
name: add-webhook-event-handler
description: Add support for a new Zapster webhook event type (for example message.delivered or message.read) to the CRM. Use when the app should react to an event it currently ignores.
---

# Add a webhook event handler

Unknown event types are acknowledged with `200` and skipped. To make the app react to one, follow these steps in order.

## 1. Read the event in the documentation

Open https://developer.zapsterapi.com/pt-BR/v1/webhooks/available-events and find the event. Write down the exact type name and the fields of `data` you need. Do not guess a field. Check whether the event exists for the connection type you use (some events exist only for one of them).

## 2. Describe the event in the domain

In `src/core/ports/webhook-processor.ts`, add a member to the `WebhookEvent` union with only the data the use case needs, already in domain terms (camelCase, `Date` objects).

## 3. Parse the payload

In `src/infra/zapster/webhook-events.ts`:

- add a zod schema for the `data` of the new event, validating only the fields you read;
- add a branch in `parseWebhookEvent` that returns `{ kind: 'event', event }`.

Add cases to `webhook-events.test.ts`: a valid payload (copy the shape from the documentation and replace the values with fake data) and a payload with a required field missing.

## 4. Write the use case

Create `src/core/use-cases/<verb>-<noun>.ts` with a colocated test that uses the repositories in `src/core/testing/`. The use case must be idempotent: the same event can be delivered more than once. If it needs to store something new, add a method to the right port in `src/core/ports/` and implement it in both the in-memory and the Drizzle repository.

## 5. Register the handler

In `src/core/webhook/create-webhook-processor.ts`, add one entry to the `handlers` map and add the type to `HANDLED_EVENT_TYPES`. TypeScript fails the build until the map has an entry for every member of `WebhookEvent`.

## 6. Subscribe to the event

`HANDLED_EVENT_TYPES` is what demo mode subscribes to when it creates a webhook, so new demo sessions get the event automatically. In self-hosted mode the webhook was registered by hand: update its `events` list through the API (see the README) and update the `curl` example in the README.

## 7. Check

```bash
npm run test && npm run typecheck && npm run lint
```

Then update `ROADMAP.md`: the new event goes under "Supported" until you have run it against a real number.
