---
name: send-media
description: Planned recipe. Add sending of images, audio or documents from the CRM reply form. Media is not implemented in this example yet. Use as a starting plan when asked to add it.
---

# Send media (planned)

Status: not implemented. The app sends text replies only, and received media is listed as a placeholder such as `[image]`. This file is a plan, not a description of existing code.

## Before writing code

Read the send endpoint in the documentation: https://developer.zapsterapi.com/pt-BR/v1/api-reference/messages/sending. It documents a `media` object on the same endpoint the app already uses for text. Confirm there, and do not assume from memory:

- which fields `media` accepts (a URL, base64 content, a caption, a file name);
- size and format limits, and any difference between connection types;
- what the response looks like.

For showing received media, read the message event schema: https://developer.zapsterapi.com/pt-BR/v1/webhooks/available-events. Check how long a received media URL stays valid before deciding to store it.

## Suggested steps

1. **Port.** Add a `sendMedia` method to `MessagingGateway` in `src/core/ports/messaging-gateway.ts`, with an input in domain terms.
2. **Gateway.** Implement it in `src/infra/zapster/zapster-messaging-gateway.ts` using the existing HTTP client. Add a test with a mocked client that asserts the exact request body.
3. **Use case.** Create `src/core/use-cases/send-media-reply.ts` next to `send-reply.ts`. Keep the same rules: the contact must exist, and in reply-only mode the contact must have written first. Validate type and size here.
4. **Storage decision.** The app is stateless and has no file storage. Either accept a public URL from the user, or add an upload target (object storage) behind a new port. Do not write uploads to the local disk: it breaks with more than one replica.
5. **Screen.** Extend `src/ui/conversation/reply-form.tsx` and render media in `src/ui/conversation/message-list.tsx`. Store what is needed to render it in a new nullable column (see the `add-contact-field` recipe for the migration steps).
6. **Roadmap.** Move the item in `ROADMAP.md` only after running it against a real number.

## Responsible use

Media replies follow the same rule as text: reply to people who wrote to you. Do not add a way to send one file to many contacts.
