<p align="center">
  <img src="./.github/assets/banner.png" alt="Zapster API examples: ready-to-run projects that connect WhatsApp to your own systems" width="100%">
</p>

# Zapster API examples

Ready-to-run examples for integrating WhatsApp with the [Zapster API](https://zapsterapi.com), a REST API that connects WhatsApp to your own systems. Each example is a small, complete project that you can copy, configure with your API key and run. Use them as a starting point for your own integration or as a reference next to the [documentation](https://developer.zapsterapi.com).

## Examples

| Example | Description | Stack | Status |
| --- | --- | --- | --- |
| [`crm-whatsapp`](./examples/crm-whatsapp) | A minimal CRM for WhatsApp: a board of contacts with stages, conversations and replies | Next.js, Drizzle, Postgres (PGlite locally) | Available |
| [`n8n-auto-reply`](./examples/n8n-auto-reply) | An n8n workflow that replies automatically when a message contains a keyword | n8n (no code) | Available |

Every example runs on its own. A code example has its own `package.json`, `.env.example` and `README.md`, and it does not depend on any other folder in this repository. A no-code example, such as an n8n workflow, is a file you import into the tool, and its README explains how.

## Quick start

Requirements: Node.js 22 or newer.

1. Create an account at [zapsterapi.com](https://zapsterapi.com) and get an API key. The [documentation](https://developer.zapsterapi.com) explains how to create the key and connect a WhatsApp number.

2. Copy the example you want. You do not need to clone the whole repository:

   ```bash
   npx degit zapsterapi/examples/examples/<example-name> my-app
   cd my-app
   ```

3. Create your `.env` file from the template and fill in the values:

   ```bash
   cp .env.example .env
   ```

4. Install the dependencies and start the app:

   ```bash
   npm install
   npm run dev
   ```

Each example README lists its own variables, commands and any extra setup step. When the example README and this page disagree, follow the example README.

## Using with AI coding agents

This repository is prepared for AI coding agents such as Claude Code, Cursor and Codex.

- [`AGENTS.md`](./AGENTS.md) describes the conventions of this repository, where the API documentation lives and the rules an agent must follow when it changes or creates an example.
- [`skills/`](./skills) holds reusable agent skills for common Zapster API tasks. It is empty for now and will be filled as examples are added.

If you copied a single example, point your agent to the example README and to [developer.zapsterapi.com](https://developer.zapsterapi.com). Ask it to read the documentation before it writes API calls, so it does not guess endpoints or payload fields.

## Telemetry

Some examples include anonymous usage telemetry. We use it to learn which examples are used, so we know which ones to maintain. Each example README states whether that example has telemetry.

### What is sent

**1. A client identifier on the API requests the example already makes.** An example with telemetry adds two headers to its Zapster API requests:

```
User-Agent: zapster-examples/<example-name>/<version>
X-Zapster-Client: examples/<example-name>
```

This makes no extra network call and sends nothing to any other party. The Zapster API only sees which example made a request that was already going to happen.

**2. One "example started" event per process start.** The event is sent as JSON to `POST https://telemetry.zapsterapi.com/v1/events/examples`, in the background with a timeout of at most 2 seconds. It never blocks startup, and a failure to send it is ignored, so it cannot crash the app. The payload contains only:

- the example name
- the example version
- a random install id: a UUID generated on your machine and stored in a local file. It is not linked to your Zapster account or to your API key
- the Node.js version
- the operating system platform (for example `linux`, `darwin` or `win32`)

### What is never sent

Telemetry never includes API keys or tokens, phone numbers, message content, contact names, hostnames, file paths or environment variables. The collector uses the IP address of the request that delivers the event only for rate limiting. It does not store it and does not pass it on.

### First run notice

The first time an example with telemetry starts, it prints a one-line notice saying that telemetry is on and how to turn it off.

### How to disable it

Set either of these environment variables, in your shell or in the `.env` file of the example:

```bash
ZAPSTER_TELEMETRY_DISABLED=1
# or the cross-tool standard:
DO_NOT_TRACK=1
```

When telemetry is disabled:

- the "example started" event is not sent
- no install id is created or read
- the `X-Zapster-Client` header is not sent
- the `User-Agent` header is reduced to the generic value `zapster-examples`, with no example name and no version

The example works the same way with telemetry disabled.

### Where the code lives

In each example that has telemetry, all of the telemetry code lives in one small, readable file, so anyone can audit it. That file lists the endpoint the event is sent to, the exact payload and the location of the install id file. The example README links to that file and to this section. You can also delete the file and its call sites: no example depends on telemetry to work.

## Responsible use

These examples are meant for conversations that people expect and want, such as customer support, order updates and replies to contacts who wrote to you first.

- Do not use them to send unsolicited messages or bulk messaging. This repository does not accept examples built for that purpose.
- Follow the WhatsApp terms and policies that apply to your use, and the laws that apply to you, including privacy and consent rules.
- Zapster is an independent product. It is not affiliated with, endorsed by or sponsored by WhatsApp or Meta.
- A number connected through the unofficial connection can be restricted or banned by WhatsApp at any time. Nobody can guarantee that it will not happen, and neither these examples nor the Zapster API remove that risk. Read the [documentation](https://developer.zapsterapi.com) to understand the available connection types before you go to production.

## Contributing

Issues and pull requests are welcome. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the workflow and the checklist, and [`AGENTS.md`](./AGENTS.md) for the rules every example follows.

## License

[MIT](./LICENSE). Copyright (c) 2026 Rigel Softwares LTDA (Zapster).
