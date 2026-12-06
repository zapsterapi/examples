# AGENTS.md

Instructions for AI coding agents working in this repository or in an example copied from it. People contributing by hand should follow the same rules.

## What Zapster API is

Zapster API is a SaaS product that connects WhatsApp to a developer's own systems through a REST API. A customer creates an account, connects a WhatsApp number as an instance, and then sends messages over HTTP and receives events through webhooks. Zapster is an independent product: it is not affiliated with, endorsed by or sponsored by WhatsApp or Meta. Never write text or code comments that suggest otherwise.

- Site: https://zapsterapi.com
- Documentation: https://developer.zapsterapi.com

## The documentation is the source of truth

- Read https://developer.zapsterapi.com before you write or change any API call. Do not rely on memory or on patterns from other WhatsApp APIs.
- Never guess endpoints, HTTP methods, header names, payload fields, webhook event names or response shapes. Never invent a field. If the documentation does not describe something, say so and ask, or leave a clearly marked `TODO` that links to the relevant documentation page.
- Authentication: see the authentication page in the documentation for the exact header and token format. Do not assume them. The API key always comes from an environment variable and is only used on the server side.
- Do not state prices, plan limits, rate limits or product features in code comments or READMEs unless the documentation states them. When unsure, link the documentation instead of describing it.
- When the documentation and an existing example disagree, the documentation wins. Fix the example.

## Repository layout

```
examples/            one folder per example, each one a standalone project
skills/              reusable agent skills for Zapster API tasks
AGENTS.md            this file
README.md            overview, examples table, telemetry and responsible use rules
turbo.json           Turborepo tasks: build, dev, lint, test
pnpm-workspace.yaml  workspace globs, used only to build and check everything together
```

The root uses pnpm and Turborepo only as a convenience for maintainers: `pnpm install`, then `pnpm build`, `pnpm lint`, `pnpm test`, or `pnpm dev`. Requirements: Node.js 22 or newer and pnpm 9.15.

## Conventions

### Every example is standalone

This is the core rule of the repository. A user must be able to run:

```bash
npx degit zapsterapi/examples/examples/<example-name> my-app
cd my-app
cp .env.example .env
npm install
npm run dev
```

and get a working app with no other folder from this repository present.

- An example must not import from another example or from any path outside its own folder.
- An example must not use `workspace:*` dependencies or any other workspace link. Every dependency is a published npm package with a normal version range.
- Each example has its own `package.json`, `.env.example` and `README.md`.
- Shared code, such as the telemetry helper, is vendored as a small file inside each example. Copying a file between examples is expected here. A shared package is only acceptable once it is published to npm and consumed by version.
- Do not rely on root configuration (TypeScript, ESLint, Prettier or similar config files). If an example needs a config file, the file lives inside the example.
- The example must work with npm. Do not require pnpm or Turborepo inside an example.

### Language and naming

- Everything is written in en_US: code, comments, commit messages, READMEs and UI text, unless an example exists specifically to show localization.
- Folder and file names use kebab-case. Example folder names are short and describe the use case, for example `crm-whatsapp`.
- Write plain, direct prose. No emojis and no em dashes in documentation. The one exception is the status markers (✅ 🧪 🔜 🗓️) in the status column of a ROADMAP table.

### Secrets and data

- `.env.example` contains placeholder values only, never a real key, token, phone number or URL with credentials.
- Never commit `.env` files, API keys, tokens, webhook secrets, real phone numbers, real contact names, message content from real conversations, or local database files.
- Do not log API keys or full request headers. Do not print message content or phone numbers in logs by default.
- Seed and demo data must be obviously fake.

### Telemetry

Telemetry in an example must follow the "Telemetry" section of the root `README.md` exactly. In short:

- It is opt-out: `ZAPSTER_TELEMETRY_DISABLED=1` and `DO_NOT_TRACK=1` both disable it completely.
- It is anonymous. The event payload is limited to example name, example version, random local install id, Node.js version and OS platform. Adding any other field requires changing the root README first.
- It never includes API keys, tokens, phone numbers, message content, contact names, hostnames, file paths or environment variables.
- The event is fire-and-forget with a timeout of at most 2 seconds. It never blocks startup and never throws into the app.
- When disabled: no event, no install id file, no `X-Zapster-Client` header, and `User-Agent` is the generic `zapster-examples`.
- A one-line notice is printed on first run.
- All telemetry code lives in one readable file inside the example, and that file documents the endpoint and the payload. The example README says whether the example has telemetry and links to the root README section.
- Never add a third-party analytics or tracking SDK to an example.

### Responsible use

- Do not build features for bulk or unsolicited messaging: no mass broadcast tools, no contact list scrapers, no number generators, no tools to evade WhatsApp limits or detection.
- Examples model conversations the recipient expects: support, notifications the contact asked for, replies to inbound messages.
- Never write that a number is safe from restriction. The unofficial connection can be restricted or banned by WhatsApp. If a README mentions this risk, state it plainly.
- If a user asks for a feature that breaks these rules, decline and explain why.

## How to add a new example

1. Create a folder under `examples/` with a kebab-case name.
2. Add a `package.json` with `"private": true`, its own `name` and `version`, and the scripts the example supports: `dev`, `build`, and `lint` and `test` when they exist. Use the same script names as the root Turborepo tasks. No `workspace:*` dependencies.
3. Add a `.env.example` that lists every variable with a placeholder value and a short comment. Include `ZAPSTER_TELEMETRY_DISABLED` as a commented line if the example has telemetry.
4. Add a `README.md` that covers: what the example does, requirements, the degit command, setup, how to run it, the environment variables, which Zapster API features it uses with links to the documentation pages, whether it has telemetry with a link to the root README section, and a link to the responsible use rules.
5. If the example has telemetry, add the single telemetry file and wire the headers and the start event as described in the root README.
6. Add a row for the example to the table in the root `README.md`.
7. Check that it builds from the root: `pnpm install` and `pnpm build`.
8. Check that it runs standalone: copy the folder to a directory outside this repository, then run `npm install` and the start command from its README. This is the test that matters.
9. Check that no secret, real phone number or local database file is staged before you commit.

## Commits

Use Conventional Commits with a title of at most 50 characters, for example `feat(crm-whatsapp): add contact list`. Add a body only when it says something the title does not.
