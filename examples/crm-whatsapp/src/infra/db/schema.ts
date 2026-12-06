import { index, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'

/**
 * One Postgres schema for both drivers (PGlite and a Postgres server).
 * Every table carries `session_id`: it is the tenant boundary, and the
 * primary keys start with it.
 */

const timestamptz = (name: string) => timestamp(name, { mode: 'date', withTimezone: true })

export const contacts = pgTable(
  'contacts',
  {
    createdAt: timestamptz('created_at').notNull(),
    id: text('id').notNull(),
    lastInboundAt: timestamptz('last_inbound_at'),
    lastMessageAt: timestamptz('last_message_at').notNull(),
    lastMessagePreview: text('last_message_preview').notNull(),
    name: text('name'),
    phoneNumber: text('phone_number'),
    sessionId: text('session_id').notNull(),
    stage: text('stage', { enum: ['new', 'negotiating', 'closed'] }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.sessionId, table.id] }),
    index('contacts_session_last_message_idx').on(table.sessionId, table.lastMessageAt),
  ],
)

export const messages = pgTable(
  'messages',
  {
    contactId: text('contact_id').notNull(),
    direction: text('direction', { enum: ['inbound', 'outbound'] }).notNull(),
    id: text('id').notNull(),
    sentAt: timestamptz('sent_at').notNull(),
    sessionId: text('session_id').notNull(),
    text: text('text'),
    type: text('type').notNull(),
  },
  (table) => [
    // The unique constraint that makes webhook processing idempotent.
    primaryKey({ columns: [table.sessionId, table.id] }),
    index('messages_session_contact_sent_idx').on(table.sessionId, table.contactId, table.sentAt),
  ],
)

/** Demo sessions. The API token is never stored here. */
export const sessions = pgTable(
  'sessions',
  {
    createdAt: timestamptz('created_at').notNull(),
    expiresAt: timestamptz('expires_at').notNull(),
    id: text('id').primaryKey(),
    webhookKeyHash: text('webhook_key_hash').notNull().unique(),
  },
  (table) => [index('sessions_expires_at_idx').on(table.expiresAt)],
)
