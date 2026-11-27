import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin";

/**
 * Google ile giriş (GlotCast deseni) — telefonun kendi Google sheet'i açılır,
 * dönen ID belirteci Supabase'e verilir (`linkIdentity` / `signInWithIdToken`);
 * oturumun kendisi Supabase'indir, burada yalnız Google tarafı var.
 *
 * Kimlikler EAS env'den (ve yerelde `.env.local`'den): `webClientId` Supabase
 * Google sağlayıcısındaki "Client ID" ile AYNI olmalı (belirtecin `aud`'u odur),
 * `iosClientId` iOS uygulama kimliği. İkisi yoksa düğme gösterilmez.
 */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;

let configured = false;

function configure(): void {
  if (configured) return;
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, iosClientId: IOS_CLIENT_ID });
  configured = true;
}

export class GoogleAuthService {
  /** Bu build'de Google girişi ayarlı mı (web client id olmadan belirteç Supabase'e uymaz) */
  static get available(): boolean {
    return !!WEB_CLIENT_ID;
  }

  /** Seçilen Google hesabının ID belirteci; kullanıcı vazgeçerse null */
  static async signIn(): Promise<{ token: string } | null> {
    configure();
    try {
      const response = await GoogleSignin.signIn();
      if (isCancelledResponse(response)) return null;
      if (!response.data.idToken) throw new Error("google_no_id_token");
      return { token: response.data.idToken };
    } catch (err) {
      if (isErrorWithCode(err) && (err.code === statusCodes.IN_PROGRESS || err.code === statusCodes.SIGN_IN_CANCELLED)) return null;
      throw err;
    }
  }

  /** Cihazdaki Google hesabını unut — sonraki giriş hesap seçiciyi yeniden açar */
  static async signOut(): Promise<void> {
    if (!WEB_CLIENT_ID) return;
    configure();
    await GoogleSignin.signOut().catch(() => undefined);
  }
}
