package com.huseyinocak.evrakmasasi;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * EvrakMasası web uygulamasını (assets/www, Vite derlemesi) WebView içinde çalıştırır.
 * Dosyalar https://appassets.androidplatform.net adresinden sunulur; böylece Firebase, IndexedDB ve
 * sayfa yönlendirmeleri tarayıcıdaki gibi çalışır. Bilinmeyen yollar index.html'e düşer (SPA).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ADRES = "https://" + HOST + "/";
    private static final int DOSYA_SEC = 41;
    private WebView web;
    private ValueCallback<Uri[]> dosyaCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(0xFF1E3A8A);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);

        web.addJavascriptInterface(new Kopru(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                return yerelDosya(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost()) || !req.isForMainFrame()) return false;
                // Drive bağlantıları vb. dış adresler telefonun tarayıcısında / ilgili uygulamada açılır.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Bağlantı açılamadı", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (dosyaCallback != null) dosyaCallback.onReceiveValue(null);
                dosyaCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Dosya seç"), DOSYA_SEC);
                } catch (Exception e) {
                    dosyaCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(ADRES);
    }

    /** assets/www altındaki dosyayı döndürür; uzantısız ya da bulunamayan yollarda index.html. */
    private WebResourceResponse yerelDosya(String yol) {
        if (yol == null || yol.isEmpty() || yol.equals("/")) yol = "/index.html";
        InputStream akis = null;
        String bulunan = yol;
        if (yol.lastIndexOf('.') > yol.lastIndexOf('/')) {
            try {
                akis = getAssets().open("www" + yol);
            } catch (IOException ignored) {
                akis = null;
            }
        }
        if (akis == null) {
            bulunan = "/index.html";
            try {
                akis = getAssets().open("www/index.html");
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<>(), null);
            }
        }
        String mime = mimeTuru(bulunan);
        boolean metin = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("svg+xml");
        Map<String, String> basliklar = new HashMap<>();
        basliklar.put("Cache-Control", bulunan.equals("/index.html") ? "no-cache" : "max-age=31536000");
        return new WebResourceResponse(mime, metin ? "UTF-8" : null, 200, "OK", basliklar, akis);
    }

    private static String mimeTuru(String yol) {
        String y = yol.toLowerCase();
        if (y.endsWith(".html")) return "text/html";
        if (y.endsWith(".js") || y.endsWith(".mjs")) return "text/javascript";
        if (y.endsWith(".css")) return "text/css";
        if (y.endsWith(".json") || y.endsWith(".webmanifest")) return "application/json";
        if (y.endsWith(".svg")) return "image/svg+xml";
        if (y.endsWith(".png")) return "image/png";
        if (y.endsWith(".jpg") || y.endsWith(".jpeg")) return "image/jpeg";
        if (y.endsWith(".webp")) return "image/webp";
        if (y.endsWith(".ico")) return "image/x-icon";
        if (y.endsWith(".ttf")) return "font/ttf";
        if (y.endsWith(".woff2")) return "font/woff2";
        if (y.endsWith(".woff")) return "font/woff";
        if (y.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == DOSYA_SEC && dosyaCallback != null) {
            Uri[] sonuc = null;
            if (res == RESULT_OK && data != null && data.getData() != null) sonuc = new Uri[]{data.getData()};
            dosyaCallback.onReceiveValue(sonuc);
            dosyaCallback = null;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /** Google giriş sonucunu web tarafına iletir: window.__googleSonuc(jeton, hata) */
    private void googleSonucu(String jeton, String hata) {
        String js = "window.__googleSonuc && window.__googleSonuc("
                + (jeton == null ? "null" : JSONObject.quote(jeton)) + ","
                + (hata == null ? "null" : JSONObject.quote(hata)) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private class Kopru {
        @JavascriptInterface
        public void googleGiris(String webClientId) {
            runOnUiThread(() -> {
                try {
                    GetSignInWithGoogleOption secenek = new GetSignInWithGoogleOption.Builder(webClientId).build();
                    GetCredentialRequest istek = new GetCredentialRequest.Builder().addCredentialOption(secenek).build();
                    CredentialManager yonetici = CredentialManager.create(MainActivity.this);
                    yonetici.getCredentialAsync(MainActivity.this, istek, new CancellationSignal(), getMainExecutor(),
                            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                                @Override
                                public void onResult(GetCredentialResponse sonuc) {
                                    Credential k = sonuc.getCredential();
                                    if (k instanceof CustomCredential
                                            && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(k.getType())) {
                                        try {
                                            googleSonucu(GoogleIdTokenCredential.createFrom(k.getData()).getIdToken(), null);
                                        } catch (Exception e) {
                                            googleSonucu(null, "Google yanıtı okunamadı.");
                                        }
                                    } else {
                                        googleSonucu(null, "Beklenmeyen giriş türü.");
                                    }
                                }

                                @Override
                                public void onError(GetCredentialException e) {
                                    if (e instanceof GetCredentialCancellationException) googleSonucu(null, "Google girişi iptal edildi.");
                                    else if (e instanceof NoCredentialException) googleSonucu(null, "Telefonda Google hesabı bulunamadı. Ayarlar › Hesaplar'dan bir Google hesabı ekle.");
                                    else googleSonucu(null, "Google girişi başarısız: " + e.getMessage());
                                }
                            });
                } catch (Exception e) {
                    googleSonucu(null, "Google girişi başlatılamadı: " + e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public void saveFile(String ad, String b64, String mime) {
            try {
                byte[] veri = Base64.decode(b64, Base64.DEFAULT);
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, ad);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/EvrakMasasi");
                ContentResolver cr = getContentResolver();
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new Exception("Dosya oluşturulamadı");
                try (OutputStream os = cr.openOutputStream(uri)) {
                    if (os == null) throw new Exception("Dosya yazılamadı");
                    os.write(veri);
                }
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "İndirilenler/EvrakMasasi klasörüne kaydedildi", Toast.LENGTH_LONG).show();
                    Intent paylas = new Intent(Intent.ACTION_SEND);
                    paylas.setType(mime);
                    paylas.putExtra(Intent.EXTRA_STREAM, uri);
                    paylas.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    Intent ac = new Intent(Intent.ACTION_VIEW);
                    ac.setDataAndType(uri, mime);
                    ac.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    Intent secici = Intent.createChooser(paylas, ad);
                    secici.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{ac});
                    try { startActivity(secici); } catch (Exception ignored) { }
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Kaydedilemedi: " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }
    }
}
