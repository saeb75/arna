CREATE TABLE "user_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"client_event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"session_id" uuid NOT NULL,
	"props" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"platform" text NOT NULL,
	"app_version" text,
	"at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_installs" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"platform" text,
	"app_version" text,
	"first_app_version" text,
	"country" text,
	"locale" text,
	"acq_status" text,
	"acq_source" text,
	"acq_campaign" text,
	"acq_ad_group" text,
	"acq_creative" text,
	"acq_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "user_events_client_idx" ON "user_events" USING btree ("client_event_id");--> statement-breakpoint
CREATE INDEX "user_events_user_idx" ON "user_events" USING btree ("user_id","at");--> statement-breakpoint
CREATE INDEX "user_events_name_idx" ON "user_events" USING btree ("name","at");--> statement-breakpoint
CREATE INDEX "user_events_at_idx" ON "user_events" USING btree ("at");
