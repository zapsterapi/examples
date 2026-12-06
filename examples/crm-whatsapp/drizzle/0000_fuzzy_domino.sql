CREATE TABLE "contacts" (
	"created_at" timestamp with time zone NOT NULL,
	"id" text NOT NULL,
	"last_inbound_at" timestamp with time zone,
	"last_message_at" timestamp with time zone NOT NULL,
	"last_message_preview" text NOT NULL,
	"name" text,
	"phone_number" text,
	"session_id" text NOT NULL,
	"stage" text NOT NULL,
	CONSTRAINT "contacts_session_id_id_pk" PRIMARY KEY("session_id","id")
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"contact_id" text NOT NULL,
	"direction" text NOT NULL,
	"id" text NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"session_id" text NOT NULL,
	"text" text,
	"type" text NOT NULL,
	CONSTRAINT "messages_session_id_id_pk" PRIMARY KEY("session_id","id")
);
--> statement-breakpoint
CREATE INDEX "contacts_session_last_message_idx" ON "contacts" USING btree ("session_id","last_message_at");--> statement-breakpoint
CREATE INDEX "messages_session_contact_sent_idx" ON "messages" USING btree ("session_id","contact_id","sent_at");