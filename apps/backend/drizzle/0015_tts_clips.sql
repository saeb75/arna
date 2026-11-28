CREATE TABLE "tts_clips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cache_key" text NOT NULL,
	"version" integer NOT NULL,
	"provider" text NOT NULL,
	"voice_id" text NOT NULL,
	"model_id" text NOT NULL,
	"runs" jsonb NOT NULL,
	"text" text NOT NULL,
	"chars" integer NOT NULL,
	"origin" text NOT NULL,
	"catalog_lesson_id" text,
	"language" text,
	"object_key" text NOT NULL,
	"bytes" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"levels" text NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	"last_hit_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"regenerated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "tts_clips_key_idx" ON "tts_clips" USING btree ("cache_key");--> statement-breakpoint
CREATE INDEX "tts_clips_voice_idx" ON "tts_clips" USING btree ("provider","voice_id","model_id");--> statement-breakpoint
CREATE INDEX "tts_clips_lesson_idx" ON "tts_clips" USING btree ("catalog_lesson_id");--> statement-breakpoint
CREATE INDEX "tts_clips_created_idx" ON "tts_clips" USING btree ("created_at");