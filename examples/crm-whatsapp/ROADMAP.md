# Roadmap

Where this example stands.

| Status | Meaning |
| :---: | --- |
| ✅ | **Ready.** Run end to end in a running app. Anything that involves the Zapster API was run against the real API with a real WhatsApp number. |
| 🧪 | **Supported.** Implemented and covered by automated tests, but not run end to end against the real API. |
| 🔜 | **Coming soon.** Next in line. |
| 🗓️ | **Planned.** Not built yet. |

## Messaging

| Feature | Status | Notes |
| --- | :---: | --- |
| Receive text messages | ✅ | A message sent to the connected number creates a contact in the New column. |
| Send a text reply | ✅ | From the contact page. |
| Messages typed on the phone | 🧪 | `message.sent` with origin `whatsapp` shows up in the conversation. |
| Repeated webhook deliveries stored once | 🧪 | Checked by posting the same event twice to a running app, not by a real redelivery from the API. |
| Media messages listed | 🧪 | Shown as a placeholder such as `[image]`, with the caption when there is one. |
| Group conversations ignored | 🧪 | |
| Retry on rate limit | 🧪 | Waits for `Retry-After` when the API answers `429`. |
| Show and send media | 🗓️ | Images, audio and documents. |
| Delivery and read status of replies | 🗓️ | |
| Live updates without polling | 🗓️ | |

## Calls

| Feature | Status | Notes |
| --- | :---: | --- |
| Call history on the contact | 🔜 | Received, missed and rejected calls in the conversation timeline. Unofficial connection only. |
| Place and answer calls from the CRM | 🔜 | |

## Contacts and board

| Feature | Status | Notes |
| --- | :---: | --- |
| Board with New, Negotiating and Closed | ✅ | |
| Move a contact between stages | ✅ | |
| Fill the board with fictional contacts | ✅ | `npm run seed` |
| Drag and drop on the board | 🗓️ | |
| Notes and custom fields on a contact | 🗓️ | |
| Search and filters | 🗓️ | |

## Modes and security

| Feature | Status | Notes |
| --- | :---: | --- |
| Self-hosted mode | ✅ | One account and one instance, configured with environment variables. |
| Demo mode setup | ✅ | Paste a token, list instances and choose one. |
| Demo mode webhook | ✅ | The app creates its own webhook on the chosen instance and leaves existing webhooks untouched. |
| Demo mode receive and reply | ✅ | |
| Demo mode sign out | ✅ | Removes the webhook the session created, from the instance and from the account, and stops accepting its deliveries. |
| Encrypted session cookie | ✅ | `httpOnly`, `secure` on HTTPS, `sameSite=lax`, expires after 24 hours. |
| Reply-only guard in demo mode | 🧪 | The server refuses to message a contact who did not write first. |
| Cleanup of expired demo sessions | 🧪 | Runs when a visitor connects. |
| Login for self-hosted mode | 🗓️ | Until then, do not expose a self-hosted app to the internet without your own access control. |
| Request throttling for the public demo | 🗓️ | |
| Scheduled cleanup of expired sessions | 🗓️ | Instead of running it when a visitor connects. |

## Data and deployment

| Feature | Status | Notes |
| --- | :---: | --- |
| Run standalone | ✅ | `npm install` and `npm run dev`, outside the repository. |
| PGlite local database | ✅ | |
| Postgres through `DATABASE_URL` | 🧪 | Same schema and migrations as PGlite. The repository tests run on PGlite only. |
| Official WhatsApp API instances | 🧪 | The events used exist for both connection types, but only an instance on the unofficial connection was tested. |
| Docker image and compose file with Postgres | 🗓️ | |
