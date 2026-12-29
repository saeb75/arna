import {
  analyticsEventsSchema,
  analyticsFacetsSchema,
  analyticsFunnelSchema,
  analyticsPeopleSchema,
  analyticsRetentionSchema,
  type AnalyticsEvents,
  type AnalyticsEventsQuery,
  type AnalyticsFacets,
  type AnalyticsFilter,
  type AnalyticsFunnel,
  type AnalyticsPeople,
  type AnalyticsPeopleQuery,
  type AnalyticsRetention,
  type AnalyticsRetentionQuery,
} from "@glotmate/contracts";
import { api } from "@/api";

/** `/v1/admin/analytics/*` — kullanıcı yolculuğu; hepsi salt okunur */
export class AdminAnalyticsService {
  static async facets(): Promise<AnalyticsFacets> {
    return analyticsFacetsSchema.parse((await api.get("/v1/admin/analytics/facets")).data);
  }

  static async funnel(filter: AnalyticsFilter): Promise<AnalyticsFunnel> {
    return analyticsFunnelSchema.parse((await api.get("/v1/admin/analytics/funnel", { params: filter })).data);
  }

  static async people(query: AnalyticsPeopleQuery): Promise<AnalyticsPeople> {
    return analyticsPeopleSchema.parse((await api.get("/v1/admin/analytics/people", { params: query })).data);
  }

  static async retention(query: AnalyticsRetentionQuery): Promise<AnalyticsRetention> {
    return analyticsRetentionSchema.parse((await api.get("/v1/admin/analytics/retention", { params: query })).data);
  }

  static async events(query: AnalyticsEventsQuery): Promise<AnalyticsEvents> {
    return analyticsEventsSchema.parse((await api.get("/v1/admin/analytics/events", { params: query })).data);
  }
}
