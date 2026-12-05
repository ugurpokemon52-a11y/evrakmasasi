/** Android uygulamasının WebView'e eklediği köprü (android/ klasörü). Tarayıcıda yoktur. */
interface AndroidKoprusu {
  saveFile(ad: string, base64: string, mime: string): void;
  /** Android'in kendi Google hesap seçicisini açar; sonuç window.__googleSonuc(idToken, hata) ile döner. (v4 ve sonrası) */
  googleGiris?(webClientId: string): void;
}

export const androidKopru: AndroidKoprusu | undefined = (window as unknown as { Android?: AndroidKoprusu }).Android;
/** Uygulama Android APK içinde mi çalışıyor? */
export const uygulamaIcinde = !!androidKopru;
/** Google ile giriş bu ortamda kullanılabilir mi? (tarayıcı ya da yerel girişi olan APK) */
export const googleDestekli = !uygulamaIcinde || typeof androidKopru?.googleGiris === 'function';

/** APK'da Android'in Google hesap seçicisiyle kimlik jetonu alır. */
export function androidGoogleJetonu(): Promise<string> {
  const istemci = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;
  if (!androidKopru?.googleGiris || !istemci) return Promise.reject(new Error('Google ile giriş bu sürümde yok.'));
  return new Promise((coz, reddet) => {
    (window as unknown as { __googleSonuc: (j: string | null, h: string | null) => void }).__googleSonuc = (jeton, hata) => {
      if (jeton) coz(jeton); else reddet(new Error(hata || 'Google girişi tamamlanmadı.'));
    };
    androidKopru.googleGiris!(istemci);
  });
}
