# EvrakMasası

Öğretmenler için ücretsiz evrak asistanı. Bütün modüller herkese açık; belge üretme kotası yok.

**Teknoloji:** React 18 · Vite 6 · TypeScript · Tailwind CSS 4 · Firebase (Authentication, Firestore, Storage, Cloud Functions, Hosting)

| Modül | Adres | İçerik |
|---|---|---|
| Plan ve evrak | `/planlar` | Takvime göre yıllık plan, tek tıkla günlük planlar, 9 evrak şablonu (zümre, ŞÖK, BEP, kulüp, sosyal etkinlik, rehberlik, okul temelli planlama) |
| Dosyalarım | `/dosyalarim` | Üretilen bütün Word / PDF / Excel dosyaları |
| Oturma planı | `/oturma-plani` | Sürükle-bırak sınıf krokisi, otomatik dağıtım, Excel çıktısı (girişsiz denenebilir) |
| Sınav analizi | `/sinav-analizi` | Kazanım ve soru bazında başarı, Excel şablonla not girişi, PDF/Excel rapor |
| Mesleki eğitim | `/staj` | İşletme/öğrenci, devam çizelgesi, rehberlik formları, not fişi, dekont + ZIP, fesih, öğrenci kodları |
| Öğrenci paneli | `/ogrenci` | Öğrenci 10 haneli kodla girer; dekont yükler, devamsızlık bildirir |
| Hazır evraklar | `/arsiv` | Kategori ağacı, arama, önizleme, indirme |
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
2. **Faturalandırma:** Projeyi **Blaze (kullandıkça öde)** planına geçir. Storage ve Cloud Functions bunu gerektirir; okul ölçeğindeki kullanım ücretsiz kotalar içinde kalır. **Google Cloud › Faturalandırma › Bütçeler** bölümünden 50 TL gibi bir bütçe uyarısı kurman önerilir.
3. **Authentication › Sign-in method:** **E-posta/Şifre** ve **Google**'ı etkinleştir.
4. **Firestore Database › Veritabanı oluştur:** konum `eur3 (europe-west)`, üretim modu.
5. **Storage › Başlayın:** konum olarak **`us-central1`** seç. Yeni Storage alanlarında ücretsiz kota (Always Free) yalnızca `us-central1`, `us-east1` ve `us-west1` bölgelerinde geçerli; Avrupa bölgesi seçilirse küçük de olsa ücret çıkar. Bölge sonradan değiştirilemez.
6. **Proje ayarları › Genel › Web uygulaması (</>)** ekle; `firebaseConfig` değerlerini `.env` dosyasına yaz:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=evrakmasasi.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=evrakmasasi
VITE_FIREBASE_STORAGE_BUCKET=evrakmasasi.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

7. Firebase CLI ile projeyi bağla ve her şeyi yükle:

```bash
npm i -g firebase-tools
firebase login
firebase use --add                     # projeni seç, takma ad: default
cd functions && npm install && cd ..
firebase deploy --only firestore:rules,firestore:indexes,storage,functions
```

8. **Öğrenci girişi için IAM izni:** <https://console.cloud.google.com/iam-admin/iam> sayfasında `PROJE_NO-compute@developer.gserviceaccount.com` hizmet hesabına **Service Account Token Creator** rolünü ekle. Bu yapılmazsa öğrenci kodla giriş yaparken “Sunucuda bir hata oluştu” görür.

## 3. İlk veriler ve yönetici

```bash
# Proje ayarları › Hizmet hesapları › Yeni özel anahtar → proje köküne service-account.json (git'e eklenmez)
node scripts/admin-yap.mjs senin@epostan.com          # kendine yönetici yetkisi ver, sonra çıkış yapıp yeniden gir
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

Konudaki sayı, dersin ilk haftalık saat varyantına göre toplam ders saatidir; plan sihirbazı konuları haftalara bu saatlere göre dağıtır. Uygulamayla gelen üç ders **örnek** içeriktir, resmi programla karşılaştırılıp düzenlenmelidir.

## 4. Yayına alma (Firebase Hosting)

### Elle

```bash
npm run yayinla          # derler ve yalnızca siteyi yayınlar
npm run yayinla:hepsi    # site + kurallar + dizinler + functions
```

Site `https://PROJE.web.app` adresinde açılır.

### Kendi alan adın

1. **Hosting › Özel alan adı ekle** › alan adını yaz (ör. `evrakmasasi.com.tr`).
2. Firebase'in verdiği **TXT** ve **A** kayıtlarını alan adı sağlayıcının DNS paneline ekle; SSL sertifikası birkaç saat içinde kendiliğinden kurulur.
3. **Authentication › Ayarlar › Yetkili alan adları** listesine aynı alan adını ekle; yoksa Google ile giriş çalışmaz.

### GitHub'a her gönderimde otomatik yayın

`.github/workflows/yayinla.yml` hazır: `main` dalına gönderilen her değişiklik canlıya çıkar, pull request'ler için 7 günlük önizleme adresi oluşur.

1. `firebase init hosting:github` komutunu çalıştır; GitHub deposunu seç. `FIREBASE_SERVICE_ACCOUNT_...` sırrını kendisi ekler. Oluşturduğu iş akışı dosyalarını silip bu depodakini kullanabilirsin; sırrın adını `FIREBASE_SERVICE_ACCOUNT` olarak değiştir ya da iş akışındaki adı uyarla.
2. Depoda **Settings › Secrets and variables › Actions** bölümüne `FIREBASE_PROJECT_ID` ve `.env` dosyasındaki altı `VITE_FIREBASE_...` değerini ekle.

Kurallar ve functions iş akışıyla yayınlanmaz; onları değiştirdiğinde `firebase deploy --only firestore:rules,storage,functions` çalıştır.

## 5. Güvenlik

- **Kurallar:** `firestore.rules` ve `storage.rules`. Her öğretmen yalnızca kendi verisini görür; öğrenci kodu yalnızca kendi kaydını açar; admin yetkisi yalnızca sunucudan (custom claim) verilir; ortak içeriğe (müfredat, arşiv, okullar, sınav görevleri) yalnızca admin yazar.
- **Kuralları test etme:** Java 11+ gerekir.

```bash
npm run test:kurallar
```

  Emülatörü başlatır, `tests/kurallar.test.mjs` içindeki 35 senaryoyu (profil, öğretmen verisi, öğrenci paneli, okul yorumları, şikâyet, arşiv, Storage) çalıştırır ve kapatır.
- **Öğrenci kodları:** 10 hane, eğitim yılına bağlı; hatalı denemeler IP başına 15 dakikada 10 ile sınırlı.
- **Öneri:** Yayına aldıktan sonra **App Check › reCAPTCHA Enterprise** ile Firestore, Storage ve Functions için App Check'i açarak sahte istemcileri engelleyebilirsin.

## 6. Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü + üretim derlemesi (`dist/`) |
| `npm run preview` | Derlenmiş sürümü yerelde aç |
| `npm run test:kurallar` | Güvenlik kuralı testleri (emülatör) |
| `npm run yayinla` | Siteyi Firebase Hosting'e yayınla |
| `npm run yayinla:hepsi` | Site, kurallar, dizinler ve functions |

## 7. Klasör yapısı

```
src/
  App.tsx · main.tsx · index.css
  lib/                    firebase, tarih biçimleri (dd.MM.yyyy), hata mesajları, şikâyet
  contexts/               oturum (öğretmen / öğrenci / admin), tema
  components/             arayüz parçaları, menüler, korumalı rotalar, profil formu
  pages/                  ana sayfa, giriş, kayıt, profil, 404
  modules/
    plans/                takvim, müfredat dağıtımı, yıllık/günlük plan
    documents/            belge modeli, Word/PDF/Excel çiziciler, şablonlar, Dosyalarım, arsiv/
    seating/              oturma planı
    exam-analysis/        sınav analizi
    staj/                 mesleki eğitim koordinatörlüğü ve öğrenci paneli
    schools/              il-ilçe verisi, okul seçici, okul sayfaları, sınav görevleri
    admin/                yönetim paneli
functions/                Cloud Functions (öğrenci kodu ile giriş)
scripts/                  admin yetkisi, müfredat/okul yükleme, il-ilçe üretme
tests/                    güvenlik kuralı testleri
```

PDF çıktılarında Türkçe karakterler için Liberation Serif (SIL OFL) yazı tipi gömülür (`public/fonts`). İl-ilçe listesi [turkey-neighbourhoods](https://github.com/muratgozel/turkey-neighbourhoods) (MIT) paketinden üretilmiştir.
