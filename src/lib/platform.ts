/** Android uygulamasının WebView'e eklediği köprü (android/ klasörü). Tarayıcıda yoktur. */
interface AndroidKoprusu { saveFile(ad: string, base64: string, mime: string): void }

export const androidKopru: AndroidKoprusu | undefined = (window as unknown as { Android?: AndroidKoprusu }).Android;
/** Uygulama Android APK içinde mi çalışıyor? */
export const uygulamaIcinde = !!androidKopru;
