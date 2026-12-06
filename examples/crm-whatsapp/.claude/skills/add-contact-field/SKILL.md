---
name: add-contact-field
description: Add a new field to contacts in the CRM (for example a note, a company name or an owner), from the database to the screen. Use when a contact needs to hold more data.
---

# Add a contact field

Example used below: a free-text `note` on each contact.

## 1. Entity

Add the field to `Contact` in `src/core/entities/contact.ts`. Decide whether it is nullable. Update `makeContact` in `src/core/testing/factories.ts`.

## 2. Schema and migration

Add the column to the `contacts` table in `src/infra/db/schema.ts` (snake_case column name, camelCase property). A new column on an existing table must be nullable or have a default. Then generate the migration:

```bash
npm run db:generate
```

Commit the new files in `drizzle/`. The app applies migrations on startup.

## 3. Repository

Fields that come from WhatsApp (name, phone number) are written by `save` in `src/infra/db/drizzle-contact-repository.ts`. A field edited by the user must NOT be in the `set` of that upsert, or the next incoming message would overwrite it. Follow the pattern of `stage` instead:

- add a method to `ContactRepository` in `src/core/ports/contact-repository.ts`, such as `updateNote(sessionId, id, note)`;
- implement it in the Drizzle repository and in `InMemoryContactRepository`, always filtering by `sessionId`;
- add a case to `src/infra/db/repositories.test.ts`.

Also make sure `recordMessage` in `src/core/use-cases/record-message.ts` carries the existing value over when it rebuilds the contact.

## 4. Use case

Create `src/core/use-cases/update-contact-note.ts` with a colocated test. Validate the input here (length, trimming) and throw a `DomainError` with a message that is safe to show. Add the new code to `DomainErrorCode` in `src/core/errors.ts`.

## 5. Wire it

Expose the use case in `src/container.ts` (both modes share the `shared` block) and add a server action to `src/server/actions.ts` that reads the form, calls the container and revalidates the contact page.

## 6. Screen

Add the form to `src/app/contacts/[id]/page.tsx`, built from the components in `src/ui/components/`. Keep data access out of `src/ui/`.

## 7. Check

```bash
npm run test && npm run typecheck && npm run lint
```
