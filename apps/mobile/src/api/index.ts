import axios, { AxiosError } from "axios";
import { supabase } from "../lib/supabase";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Oturum yerine BU belirteçle — ayrılınan hesabın kalan ölçüm olayları (JourneyController) */
    asUser?: string;
  }
}

/**
 * TEK axios instance — CLAUDE.md sözleşmesi:
 *   · Bileşenler bu modülü import EDEMEZ; yalnız controller'lar kullanır.
 *   · JWT'yi interceptor ekler; hiçbir controller elle header kurmaz.
 *   · 401 tek yerde yakalanır: AuthController.recover() oturumu tazelemeyi dener,
 *     olmazsa yeni bir misafirle kapıdan geçer (misafir-önce modeli: login ekranı yok).
 */
export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:6560",
});

api.interceptors.request.use(async (config) => {
  const token = config.asUser ?? (await supabase.auth.getSession()).data.session?.access_token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    if (err.response?.status === 401 && !err.config?.asUser) {
      // Döngüsel import olmasın diye dinamik: controller → api → controller
      const { AuthController } = await import("../controllers/AuthController");
      void AuthController.recover();
    }
    throw err;
  },
);

/** Backend'in `{ error: "kod" }` zarfından kodu çıkarır; yoksa genel kod döner. */
export function errorCode(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    return data?.error ?? `http_${err.response?.status ?? "network"}`;
  }
  return "unknown";
}
