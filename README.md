# EvrakMasası

Öğretmenler için ücretsiz evrak asistanı. Bütün modüller herkese açık; belge üretme kotası yok.

Firebase'in **ücretsiz Spark planında** çalışır: kredi kartı, Storage ya da Cloud Functions gerekmez.

**Teknoloji:** React 18 · Vite 6 · TypeScript · Tailwind CSS 4 · Firebase (Authentication, Firestore, Hosting)

| Modül | Adres | İçerik |
|---|---|---|
| Plan ve evrak | `/planlar` | Takvime göre yıllık plan, tek tıkla günlük planlar, 9 evrak şablonu (zümre, ŞÖK, BEP, kulüp, sosyal etkinlik, rehberlik, okul temelli planlama) |
| Dosyalarım | `/dosyalarim` | Üretilen belgelerin kaydı; kaynağından yeniden üretme |
| Oturma planı | `/oturma-plani` | Sürükle-bırak sınıf krokisi, otomatik dağıtım, Excel çıktısı (girişsiz denenebilir) |
| Sınav analizi | `/sinav-analizi` | Kazanım ve soru bazında başarı, Excel şablonla not girişi, PDF/Excel rapor |
| Mesleki eğitim | `/staj` | İşletme/öğrenci, devam çizelgesi, rehberlik formları, not fişi, dekont takibi (liste indirme), fesih bildirimi |
| Hazır evraklar | `/arsiv` | Kategori ağacı, arama, önizleme, indirme (dosyalar yöneticinin Google Drive'ında) |
| Okullar | `/okullar` | İl/ilçe filtresi, öğretmen değerlendirmeleri, soru-cevap |
| Sınav görevleri | `/sinav-gorevleri` | Son başvuru sayacı; açık görevler ana sayfada |
| Yönetim | `/admin` | Müfredat, arşiv, sınav görevleri, okullar, kullanıcılar, şikâyetler, istatistik |

---

## 1. Yerelde çalıştırma

Gerekenler: Node.js 20+.

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env
npm run dev                   # http://localhost:5173
```

`.env` boşken site açılır, üstte turuncu bir uyarı görünür; giriş gerektiren sayfalar çalışmaz.

## 2. Firebase projesini kurma

1. <https://console.firebase.google.com> › **Proje ekle** (ör. `evrakmasasi`).
2. **Plan:** Ücretsiz **Spark** planında kal; faturalandırma eklemene gerek yok.
3. **Authentication › Sign-in method:** **E-posta/Şifre** ve **Google**'ı etkinleştir.
4. **Firestore Database › Veritabanı oluştur:** konum `eur3 (europe-west)`, üretim modu.
5. **Proje ayarları › Genel › Web uygulaması (</>)** ekle; `firebaseConfig` değerlerini `.env` dosyasına yaz:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=evrakmasasi.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=evrakmasasi
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

6. Firebase CLI ile projeyi bağla, kuralları ve dizinleri yükle:

```bash
npm i -g firebase-tools
firebase login
firebase use --add                     # projeni seç, takma ad: default
firebase deploy --only firestore:rules,firestore:indexes
```

## 3. İlk veriler ve yönetici

```bash
# Proje ayarları › Hizmet hesapları › Yeni özel anahtar → proje köküne service-account.json (git'e eklenmez)
# Yönetici: e-postanı .env.production › VITE_YONETICI_EPOSTALARI ve firestore.rules › admin() listesine ekle (ya da: node scripts/admin-yap.mjs senin@epostan.com)
node scripts/mufredat-yukle.mjs                        # örnek müfredat (ya da /admin › Müfredat › Örnek müfredatı yükle)
node scripts/okul-yukle.mjs scripts/okullar.ornek.json # örnek okullar (ya da /admin › Okullar › Toplu içe aktar)
```

Müfredat `/admin › Müfredat` bölümünde düz metinle düzenlenir:

```
# 1. Ünite: Ruh Sağlığının Temelleri
- Ruh sağlığının tanımı ve önemi | 4
  * Ruh sağlığı kavramını açıklar.
  * [CG.9.1.2] Kodlu kazanım metni
```

### Hazır evrak arşivine belge ekleme

Dosyalar senin Google Drive'ında durur, sitede yalnızca bağlantısı tutulur:

1. Dosyayı Drive'a yükle › sağ tık › **Paylaş** › Genel erişim: **Bağlantıya sahip olan herkes** (Görüntüleyen).
2. **Bağlantıyı kopyala**.
3. `/admin › Hazır evrak` bölümünde kategori, ad ve türü seçip bağlantıyı yapıştır › **Ekle**.

Konudaki sayı, dersin ilk haftalık saat varyantına göre toplam ders saatidir; plan sihirbazı konuları haftalara bu saatlere göre dağıtır. Uygulamayla gelen üç ders **örnek** içeriktir, resmi programla karşılaştırılıp düzenlenmelidir.

## 4. Yayına alma (Firebase Hosting)

### Elle

```bash
npm run yayinla          # derler ve yalnızca siteyi yayınlar
npm run yayinla:hepsi    # site + kurallar + dizinler
```

Site `https://PROJE.web.app` adresinde açılır.

### Kendi alan adın

1. **Hosting › Özel alan adı ekle** › alan adını yaz (ör. `evrakmasasi.com.tr`).
2. Firebase'in verdiği **TXT** ve **A** kayıtlarını alan adı sağlayıcının DNS paneline ekle; SSL sertifikası birkaç saat içinde kendiliğinden kurulur.
3. **Authentication › Ayarlar › Yetkili alan adları** listesine aynı alan adını ekle; yoksa Google ile giriş çalışmaz.

### GitHub'a her gönderimde otomatik yayın

`.github/workflows/yayinla.yml` hazır: `main` dalına gönderilen her değişiklik canlıya çıkar, pull request'ler için 7 günlük önizleme adresi oluşur.

1. `firebase init hosting:github` komutunu çalıştır; GitHub deposunu seç. `FIREBASE_SERVICE_ACCOUNT_...` sırrını kendisi ekler. Oluşturduğu iş akışı dosyalarını silip bu depodakini kullanabilirsin; sırrın adını `FIREBASE_SERVICE_ACCOUNT` olarak değiştir ya da iş akışındaki adı uyarla.
2. Depoda **Settings › Secrets and variables › Actions** bölümüne `FIREBASE_PROJECT_ID` ekle (Firebase web ayarları `.env.production` dosyasında).

Kurallar iş akışıyla yayınlanmaz; değiştirdiğinde `firebase deploy --only firestore:rules,firestore:indexes` çalıştır.

## Android uygulaması (APK)

`android/` klasörü web uygulamasını telefona kurulan bir uygulamaya çevirir; veriler yine aynı Firebase projesinde durur, telefonla bilgisayar aynı hesabı görür.

1. Firebase web ayarlarını `.env.production` dosyasına yaz ve projeyi GitHub'a gönder.
2. **Actions › APK derle › Run workflow** (her `main` gönderiminde de kendiliğinden çalışır).
3. Birkaç dakika sonra APK, deponun **Releases** bölümünde `EvrakMasasi-vN.apk` adıyla iner. Telefonda açıp kur (“bilinmeyen kaynaklara izin ver” istenir).

Uygulamada farklar: Google ile giriş Android'in kendi hesap seçicisiyle yapılır (Firebase'de Android uygulaması ve imza anahtarının SHA-1 parmak izi kayıtlı olmalı; web istemci kimliği `.env.production` içinde `VITE_GOOGLE_WEB_CLIENT_ID`); indirilen dosyalar **İndirilenler/EvrakMasasi** klasörüne kaydedilir ve paylaşım menüsü açılır; Drive bağlantıları telefonun tarayıcısında açılır. Güncellemeler aynı imza anahtarıyla (`android/app/evrakmasasi.jks`) derlendiği için eski sürümün üstüne kurulur.

## 5. Güvenlik

- **Kurallar:** `firestore.rules`. Her öğretmen yalnızca kendi verisini görür; admin yetkisi yalnızca sunucudan (custom claim) verilir; ortak içeriğe (müfredat, arşiv, okullar, sınav görevleri) yalnızca admin yazar.
- **Kuralları test etme:** Java 11+ gerekir.

```bash
npm run test:kurallar
```

  Emülatörü başlatır, `tests/kurallar.test.mjs` içindeki 17 senaryoyu (profil, öğretmen verisi, okul yorumları, şikâyet, arşiv) çalıştırır ve kapatır.
- **Öneri:** Yayına aldıktan sonra **App Check › reCAPTCHA Enterprise** ile Firestore için App Check'i açarak sahte istemcileri engelleyebilirsin.

## 6. Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü + üretim derlemesi (`dist/`) |
| `npm run preview` | Derlenmiş sürümü yerelde aç |
| `npm run test:kurallar` | Güvenlik kuralı testleri (emülatör) |
| `npm run yayinla` | Siteyi Firebase Hosting'e yayınla |
| `npm run yayinla:hepsi` | Site, kurallar ve dizinler |

## 7. Klasör yapısı

```
src/
  App.tsx · main.tsx · index.css
  lib/                    firebase, tarih biçimleri (dd.MM.yyyy), hata mesajları, şikâyet
  contexts/               oturum (öğretmen / admin), tema
  components/             arayüz parçaları, menüler, korumalı rotalar, profil formu
  pages/                  ana sayfa, giriş, kayıt, profil, 404
  modules/
    plans/                takvim, müfredat dağıtımı, yıllık/günlük plan
    documents/            belge modeli, Word/PDF/Excel çiziciler, şablonlar, Dosyalarım, arsiv/
    seating/              oturma planı
    exam-analysis/        sınav analizi
    staj/                 mesleki eğitim koordinatörlüğü
    schools/              il-ilçe verisi, okul seçici, okul sayfaları, sınav görevleri
    admin/                yönetim paneli
scripts/                  admin yetkisi, müfredat/okul yükleme, il-ilçe üretme
tests/                    güvenlik kuralı testleri
```

PDF çıktılarında Türkçe karakterler için Liberation Serif (SIL OFL) yazı tipi gömülür (`public/fonts`). İl-ilçe listesi [turkey-neighbourhoods](https://github.com/muratgozel/turkey-neighbourhoods) (MIT) paketinden üretilmiştir.
