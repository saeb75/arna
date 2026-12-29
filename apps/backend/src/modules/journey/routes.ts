import { attributionBodySchema, journeyBatchSchema } from "@glotmate/contracts";
import type { FastifyInstance } from "fastify";
import { rateKey } from "../../lib/rateKey.js";
import { saveAttribution, saveEvents } from "./service.js";

const limit = (max: number) => ({ rateLimit: { max, timeWindow: "1 minute", keyGenerator: rateKey } });

/**
 * YOLCULUK OLAYLARI — mobil toplu yollar. İdempotent: aynı olay iki kez gelirse tek satır.
 * Özetleri admin modülü okur (`/v1/admin/analytics/*`).
 */
export default async function journeyRoutes(app: FastifyInstance) {
  app.post("/me/events", { preHandler: app.requireAuth, config: limit(60) }, async (request, reply) => {
    const body = journeyBatchSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: "invalid_input" });
    await saveEvents(request.userId, body.data);
    return { ok: true };
  });

  app.post("/me/attribution", { preHandler: app.requireAuth, config: limit(20) }, async (request, reply) => {
    const body = attributionBodySchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: "invalid_input" });
    await saveAttribution(request.userId, body.data);
    return { ok: true };
  });
}
