# AGENTS.md

Instructions for AI coding agents (and people) changing this example. It is an n8n workflow that replies to a WhatsApp message through the Zapster API when the message contains a keyword. Zapster is an independent product, not affiliated with WhatsApp or Meta.

## Files

```
workflow.json     the n8n workflow, imported with "Import from File"
README.md         setup guide in English
README.pt-BR.md   the same guide in Portuguese; keep both in sync
```

There is no `package.json` and nothing to build. The example is the JSON file.

## Before you change an API call

Read https://developer.zapsterapi.com first. Never guess an endpoint, a header, a payload field or a webhook event name. The workflow depends on:

- the webhook envelope `{ type, data }` of the `message.received` event, with `data.recipient.id`, `data.recipient.type` and `data.content.text`;
- the `X-Instance-ID` header that Zapster sends with every webhook delivery;
- `POST https://api.zapsterapi.com/v1/wa/messages` with `recipient` and `text` in the body and the instance in the `X-Instance-ID` header.

## Rules for `workflow.json`

- Never put a token in the file. Authentication is an n8n Header Auth credential (`Authorization: Bearer <token>`) that the user creates after importing. Remove any `credentials` block before committing an export.
- Node names are referenced in expressions (`$('Zapster webhook')`) and in `connections`. When you rename a node, update both.
- Build the request body with `JSON.stringify(...)` so quotes in the reply text cannot break the JSON.
- Check that the file still parses: `python3 -m json.tool workflow.json > /dev/null`.
- When the workflow changes, update the node names, paths and steps in both READMEs.

## Responsible use

This example only replies to people who wrote first. Do not turn it into bulk or unsolicited sending. See the responsible use rules in the repository README.
