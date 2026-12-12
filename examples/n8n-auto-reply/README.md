# Auto-reply to a keyword with n8n

[Leia em português](./README.pt-BR.md)

An [n8n](https://n8n.io) workflow that answers a WhatsApp message automatically through the [Zapster API](https://zapsterapi.com/?utm_source=github&utm_medium=examples&utm_content=n8n-auto-reply). When someone writes a message that contains "horário" (or "horario", or "hours") to your connected number, the workflow replies with your business hours. Every other message is ignored.

There is no code to install. You import one JSON file into n8n, add your API token as a credential and register a webhook. Zapster is an independent product and is not affiliated with WhatsApp or Meta.

## How it works

```
Zapster webhook  ──>  Asks about hours?  ──true──>  Send reply
 (message.received)    (IF node)          └─false─>  Ignore
```

1. **Zapster webhook** (Webhook node) receives the `message.received` event that Zapster sends for every new message on your instance.
2. **Asks about hours?** (IF node) lets the message through only when all three conditions are true:
   - the event type (`body.type`) is `message.received`;
   - the conversation is a private chat (`body.data.recipient.type` is `chat`), so groups are ignored;
   - the message text (`body.data.content.text`) matches the regular expression `/hor[aá]rio|hours/i`.
3. **Send reply** (HTTP Request node) calls `POST https://api.zapsterapi.com/v1/wa/messages` with the contact as `recipient` and your reply as `text`. The instance is taken from the `X-Instance-ID` header that Zapster sends with every webhook, so the reply goes out from the same number that received the message.

## Requirements

- A Zapster account with an API token and one connected instance. [Create an account](https://zapsterapi.com/?utm_source=github&utm_medium=examples&utm_content=n8n-auto-reply) and see [API tokens](https://developer.zapsterapi.com/en/v1/concepts/tokens) in the documentation.
- n8n, either n8n Cloud or self-hosted, reachable from the internet over HTTPS so Zapster can deliver webhooks to it.

## Get the workflow

Download only this folder:

```bash
npx degit zapsterapi/examples/examples/n8n-auto-reply n8n-auto-reply
```

Or open [`workflow.json`](./workflow.json) on GitHub and download the raw file.

## Setup

1. **Import.** In n8n, create a new workflow, open the menu (three dots) and choose **Import from File**. Select `workflow.json`.
2. **Add your token.** Open the **Send reply** node. Under **Credential for Header Auth**, create a new credential with:
   - Name: `Authorization`
   - Value: `Bearer <your-api-token>`

   The token lives only in the n8n credential. It is not part of the JSON file, so you can share the workflow without leaking it.
3. **Activate and copy the URL.** Open the **Zapster webhook** node, copy the **Production URL** and activate the workflow. To try it before activating, use the **Test URL** and click **Listen for test event**. Remember that the test URL only works while n8n is listening.
4. **Register the webhook on your instance** with the `message.received` event. You can do it in the Zapster dashboard or through the API:

   ```bash
   curl -X POST "https://api.zapsterapi.com/v1/wa/instances/<your-instance-id>/webhooks" \
     -H "Authorization: Bearer <your-api-token>" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "<your-n8n-production-url>",
       "name": "n8n auto-reply",
       "events": ["message.received"]
     }'
   ```

   See [Webhooks](https://developer.zapsterapi.com/en/v1/concepts/webhooks) and the [create webhook reference](https://developer.zapsterapi.com/pt-BR/v1/api-reference/instance/create-webhook).
5. **Test.** From another phone, send a message with the word "horário" to your connected number. The reply should arrive within a few seconds. In n8n, the **Executions** tab shows each event that arrived and which branch it took.

## Customize

- **Reply text.** In the **Send reply** node, edit the `text` value inside the JSON body.
- **Keyword.** In the **Asks about hours?** node, change the regular expression of the third condition. For example, `/pre[cç]o|price/i` answers questions about prices. The `i` flag makes it case insensitive and `[aá]` accepts the word with or without the accent.
- **Fixed instance.** If several instances send events to this workflow and only one should reply, replace the value of the `X-Instance-ID` header in **Send reply** with that instance id.
- **More than one keyword.** Duplicate the IF and HTTP Request nodes, or replace the IF with a **Switch** node that has one output per keyword.

## Troubleshooting

- **Nothing arrives in n8n.** Check that the workflow is active and that the URL registered on the instance is the Production URL, not the Test URL. Check that the webhook is subscribed to `message.received`.
- **The event arrives but goes to Ignore.** Open the execution and look at `body.data.recipient.type` (group messages are ignored on purpose) and `body.data.content.text` (media without a caption has no text).
- **The regex condition fails or is missing after import.** The name of the regex operator in the IF node can vary between n8n versions. Open the third condition, choose the string operator **matches regex** again and paste `/hor[aá]rio|hours/i`.
- **401 in Send reply.** The token in the credential is wrong or is missing the `Bearer ` prefix.
- **400 in Send reply.** Usually the `X-Instance-ID` header or the `recipient` is empty. Check that the request came from Zapster and not from a manual test with a different body.
- **The same message is answered twice.** Webhook deliveries can be retried. This workflow does not deduplicate events. If that matters to you, store the `body.data.id` of each answered message and skip repeated ids.

## Zapster API features used

| Feature | Where | Documentation |
| --- | --- | --- |
| Receive the `message.received` webhook | Zapster webhook node | [Webhooks](https://developer.zapsterapi.com/en/v1/concepts/webhooks) |
| Send a text message | Send reply node | [Sending messages](https://developer.zapsterapi.com/pt-BR/v1/api-reference/messages/sending) |

Prefer ready-made nodes over a JSON import? Zapster also has n8n community nodes with a trigger and actions: see the [n8n integration](https://developer.zapsterapi.com/pt-BR/v1/integrations/n8n/installation).

## Telemetry

This example has no telemetry. It is a static workflow file and sends nothing beyond the API calls you configure. See the [Telemetry](../../README.md#telemetry) section of the repository README for the examples that do.

## Responsible use

Use this workflow to answer people who wrote to you first. Do not use it for bulk or unsolicited messaging. A number connected through the unofficial connection can be restricted or banned by WhatsApp at any time, and nothing in this example removes that risk. Read the [responsible use rules](../../README.md#responsible-use).
