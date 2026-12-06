# Roadmap

Where this example stands.

- **Ready**: run end to end in a running app. Anything that involves the Zapster API was run against the real API with a real WhatsApp number.
- **Supported**: implemented and covered by automated tests, but not run end to end against the real API.
- **Planned**: not built.

## Ready

- Self-hosted mode: a message sent to the connected number creates a contact in the New column.
- Self-hosted mode: sending a text reply from the contact page.
- Demo mode: pasting a token, listing instances and choosing one.
- Demo mode: the app creates its own webhook on the chosen instance and leaves existing webhooks untouched.
- Demo mode: receiving a message and sending a text reply.
- Demo mode: signing out removes the webhook the session created (from the instance and from the account) and stops accepting its deliveries.
- Session cookie is encrypted, `httpOnly`, `secure` on HTTPS and `sameSite=lax`, and expires after 24 hours.
- Running standalone with `npm install` and `npm run dev`, outside the repository.
- PGlite as the local database.
- Moving a contact between stages.
- Filling the board with fictional contacts (`npm run seed`).

## Supported

- Repeated webhook deliveries are stored once. Checked by posting the same event twice to a running app, not by a real redelivery from the API.
- Messages typed on the phone (`message.sent` with origin `whatsapp`) appear in the conversation.
- Media messages are listed as a placeholder such as `[image]`, with the caption when there is one.
- Group conversations are ignored.
- Reply-only guard in demo mode: the server refuses to message a contact who did not write first.
- Cleanup of expired demo sessions and their data.
- Retry with `Retry-After` when the API answers `429`.
- Postgres server through `DATABASE_URL`, using the same schema and migrations as PGlite. The repository tests run on PGlite only.
- Instances connected through the official WhatsApp API. The events used exist for both connection types, but only an instance on the unofficial connection was tested.

## Planned

- Login for self-hosted mode.
- Showing and sending media (images, audio, documents).
- Delivery and read status of replies.
- Drag and drop on the board.
- Notes and custom fields on a contact.
- Search and filters.
- Docker image and a compose file with Postgres.
- A scheduled job for the expired session cleanup, instead of running it when a visitor connects.
- Request throttling for the public demo.
- Live updates without polling.
