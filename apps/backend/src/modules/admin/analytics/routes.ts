import {
  analyticsEventsQuerySchema,
  analyticsFilterSchema,
  analyticsPeopleQuerySchema,
  analyticsRetentionQuerySchema,
  userJourneyQuerySchema,
} from "@glotmate/contracts";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AdminError } from "../queries.js";
import { getEvents, getFacets, getFunnel, getPeople, getRetention } from "./index.js";
import { getUserJourney } from "./userJourney.js";

/** Kullanıcı yolculuğu panosu — hepsi salt okunur, `/admin/analytics/*` + kullanıcı ayrıntısı */
export default async function analyticsRoutes(app: FastifyInstance) {
  const get = <T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, run: (q: T) => Promise<unknown>) =>
    app.get(path, { preHandler: app.requireAdmin }, async (request, reply) => {
      const q = schema.safeParse(request.query ?? {});
      if (!q.success) return reply.code(400).send({ error: "invalid_params" });
      return await run(q.data);
    });

  app.get("/admin/analytics/facets", { preHandler: app.requireAdmin }, async () => await getFacets());
  get("/admin/analytics/funnel", analyticsFilterSchema, getFunnel);
  get("/admin/analytics/people", analyticsPeopleQuerySchema, getPeople);
  get("/admin/analytics/retention", analyticsRetentionQuerySchema, getRetention);
  get("/admin/analytics/events", analyticsEventsQuerySchema, getEvents);

  app.get("/admin/users/:id/journey", { preHandler: app.requireAdmin }, async (request, reply) => {
    const p = z.object({ id: z.string().uuid() }).safeParse(request.params);
    const q = userJourneyQuerySchema.safeParse(request.query ?? {});
    if (!p.success || !q.success) return reply.code(400).send({ error: "invalid_params" });
    try {
      return await getUserJourney(p.data.id, q.data.before);
    } catch (err) {
      if (err instanceof AdminError) return reply.code(404).send({ error: err.code });
      throw err;
    }
  });
}
