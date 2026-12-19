import { rateKey } from "../../lib/rateKey.js";
import { pushTokenBodySchema } from "@glotmate/contracts";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { registerPushToken } from "./service.js";

const byUser = (req: FastifyRequest) => rateKey(req);

/**
 * PUT /v1/me/push-token — bildirim izni olan istemci her açılışta yazar (idempotent).
 * Gönderim uçları admin modülündedir (`/v1/admin/push/*`).
 */
export default async function pushRoutes(app: FastifyInstance) {
  app.put(
    "/me/push-token",
    { preHandler: app.requireAuth, config: { rateLimit: { max: 30, timeWindow: "1 hour", keyGenerator: byUser } } },
    async (request, reply) => {
      const body = pushTokenBodySchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send({ error: "invalid_input" });
      await registerPushToken(request.userId, body.data);
      return { ok: true };
    },
  );
}
