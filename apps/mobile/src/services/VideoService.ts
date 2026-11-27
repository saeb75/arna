type ExpoVideo = typeof import("expo-video");
let mod: ExpoVideo | null | undefined;

/**
 * expo-video (açılış videosu). Native modül bu derlemede yoksa (paket eklenmeden önce alınmış
 * build'e OTA ile gelen kod) import fırlatır — tembel ve korumalı yüklenir; yoksa null ve ekran
 * videonun poster karesine düşer. Asla fırlatmaz.
 */
export class VideoService {
  static module(): ExpoVideo | null {
    if (mod !== undefined) return mod;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mod = require("expo-video") as ExpoVideo;
    } catch {
      mod = null;
    }
    return mod;
  }
}
