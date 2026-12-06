# Contributing

Thanks for helping improve the Zapster API examples. This guide explains how to report a problem, propose an example and send a pull request.

The technical rules for examples live in [`AGENTS.md`](./AGENTS.md). Read it before you write code. This file covers the process.

## Ways to contribute

- **Report a bug.** An example does not install, does not run or behaves differently from its README.
- **Fix a bug or improve an example.** Small, focused pull requests are the easiest to review.
- **Improve the documentation.** Clearer setup steps, missing environment variables, typos.
- **Propose a new example.** Open an issue first (see below).

## Before you start

- **Search the open issues and pull requests** to avoid duplicate work.
- **For a new example or a large change, open an issue first** and describe the use case, the stack and which Zapster API features it uses. Wait for a maintainer to agree before you write the code, so your time is not spent on something that will not be merged.
- **Small fixes** (typos, broken links, a one-line bug fix) can go straight to a pull request.

## Reporting a bug

Open an issue and include:

- the example name;
- what you did, step by step;
- what you expected and what happened instead;
- the error message or log, with every API key, token and phone number removed;
- your Node.js version and operating system;
- whether you ran the example inside this repository or as a standalone copy.

Questions about your Zapster account, billing or a specific instance are not handled here. Contact [support@zapsterapi.com](mailto:support@zapsterapi.com).

## Security issues

Do not open a public issue for a security problem, such as a way to leak an API key or run code through an example. Email [support@zapsterapi.com](mailto:support@zapsterapi.com) with the details instead, and give us time to fix it before you share it publicly.

## Development setup

Requirements: Node.js 22 or later and pnpm 9.

```bash
git clone https://github.com/zapsterapi/examples.git
cd examples
pnpm install
pnpm build
```

To work on one example, go into its folder, copy `.env.example` to `.env`, fill in your own API key and follow the example README. Use a test number and your own contacts while you develop.

## Workflow

1. Fork the repository and create a branch from `main`. Name it after the change, for example `fix/crm-whatsapp-webhook-retry` or `feat/send-message-python`.
2. Make your change. Keep the pull request focused on one thing.
3. Run the checks below.
4. Commit using [Conventional Commits](https://www.conventionalcommits.org): a title of at most 50 characters, with the example name as the scope when the change is inside one, for example `fix(crm-whatsapp): handle empty message body`. Add a body only when it explains something the title does not.
5. Open a pull request against `main` and fill in the description: what changed, why, and how you tested it. Link the issue with `Closes #<number>` when there is one.

## Checks before opening a pull request

- [ ] `pnpm install` and `pnpm build` pass from the repository root.
- [ ] `pnpm lint` and `pnpm test` pass for the examples you touched, when they have those scripts.
- [ ] **The example runs standalone.** Copy its folder to a directory outside this repository, then run `npm install` and the start command from its README. This is the check that matters most.
- [ ] The example has no `workspace:*` dependency and does not import from another example.
- [ ] Every new environment variable is listed in `.env.example` with a placeholder and in the example README.
- [ ] No API key, token, real phone number, customer data or local database file is committed.
- [ ] Code, comments and documentation are in English.
- [ ] A new example has its own README and a row in the table of the root `README.md`.
- [ ] Telemetry, if the example has it, follows the [Telemetry](./README.md#telemetry) rules and can be disabled.

## What we will not merge

- Features for bulk or unsolicited messaging: mass broadcast, contact list scraping, number generation, or anything meant to evade WhatsApp limits or detection.
- Text that promises a number will not be restricted or banned.
- Third-party analytics or tracking SDKs.
- Examples that only run inside this repository.
- Large changes without a prior issue.

The full responsible use rules are in [`AGENTS.md`](./AGENTS.md#responsible-use).

## Using AI coding agents

You are welcome to use AI agents to write your contribution. Point the agent to [`AGENTS.md`](./AGENTS.md) and to the [documentation](https://developer.zapsterapi.com), and review everything it produces. You are responsible for the pull request, including checking that endpoints and payload fields match the documentation.

## Review

A maintainer reviews pull requests as time allows. Expect questions and change requests. They are part of the process. Once the checks pass and the review is approved, a maintainer merges the pull request.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](./LICENSE) of this repository.
