"use client";

import { useEffect } from "react";
import { AudioCacheController } from "@/controllers/AudioCacheController";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";

/**
 * Görünmez oynatıcı — ekranın tek DOM yan etkisi. Store'daki `playing` kaydını R2'nin
 * herkese açık adresinden çalar; biter/düşerse controller'a haber verir. `nonce` aynı
 * kaydı baştan çaldırır (yeniden üretimden sonra yeni ses).
 */
export function AudioUrlPlayer() {
  const playing = useAudioCacheStore((s) => s.playing);
  useEffect(() => {
    if (!playing) return;
    const audio = new Audio(playing.url);
    audio.onended = () => AudioCacheController.stopPlaying();
    audio.onerror = () => AudioCacheController.stopPlaying();
    void audio.play().catch(() => AudioCacheController.stopPlaying());
    return () => audio.pause();
  }, [playing]);
  return null;
}
