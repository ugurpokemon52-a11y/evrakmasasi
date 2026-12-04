# EvrakMasası

Öğretmenler için evrak asistanı: plan ve tutanak üretimi, staj koordinatörlüğü, sınav analizi, oturma planı ve öğretmenler odası.

**Teknoloji:** React 18 · Vite 6 · TypeScript · Tailwind CSS 4 · Firebase (Auth, Firestore, Storage, Hosting)

## Aşama durumu

| Aşama | İçerik | Durum |
|---|---|---|
| 1 | İskelet, Firebase, giriş/kayıt, profil, ana sayfa, tema, yönlendirme | ✅ |
| 2 | Plan ve evrak üretici + Dosyalarım | ✅ |
| 3 | Oturma planı + sınav analizi | ✅ |
| 4 | Mesleki eğitim / staj + öğrenci paneli | ✅ |
| 5 | Hazır evrak arşivi, okul veritabanı, sınav görevleri, admin paneli | ✅ |
| 6 | Öğretmenler odası | ⏳ |
| 7 | Paketler/kota, güvenlik kuralları, dağıtım | ⏳ |

## Kurulum

Gerekenler: Node.js 20 veya üstü, bir Google hesabı.

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # http://localhost:5173
```

`.env` boşken uygulama açılır, üstte turuncu bir uyarı çıkar ve giriş gerektiren sayfalar çalışmaz.

### Firebase projesini bağlama

1. <https://console.firebase.google.com> › **Proje ekle** (ör. `evrakmasasi`).
2. **Build › Authentication › Başlayın** › Sign-in method: **E-posta/Şifre** ve **Google**'ı etkinleştir.
3. **Build › Firestore Database › Veritabanı oluştur** › konum `eur3 (europe-west)` › üretim modu.
4. **Build › Storage › Başlayın** (Blaze planı isteyebilir; Aşama 2'ye kadar gerekmez).
5. **Proje ayarları › Genel › Uygulamalarınız › Web (</>)** › uygulamayı kaydet › çıkan `firebaseConfig` değerlerini `.env` dosyasına yaz:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=evrakmasasi.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=evrakmasasi
VITE_FIREBASE_STORAGE_BUCKET=evrakmasasi.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

6. Güvenlik kurallarını yükle:

```bash
npm i -g firebase-tools
firebase login
firebase use --add            # projeyi seç, takma ad: default
firebase deploy --only firestore:rules,storage
```

### Müfredatı yükleme (Aşama 2)

Yıllık plan sihirbazındaki dersler `mufredat` koleksiyonundan gelir. Koleksiyon boşken uygulama içindeki **örnek** dersleri gösterir (9. sınıf Çocuk Ruh Sağlığı, 11. sınıf Yetersizlik Türleri ve Kaynaştırma Eğitimi, 11. sınıf Çocuklara İlk Yardım). Örnek içerik resmi programla karşılaştırılıp düzenlenmelidir.

```bash
node scripts/mufredat-yukle.mjs                       # örnek müfredat
node scripts/mufredat-yukle.mjs benim-derslerim.json  # kendi listen
```

Biçim için `src/modules/plans/data/ornekMufredat.json` dosyasına bakın. Konu `saat` değeri, dersin ilk haftalık saat varyantına göre toplam ders saatidir; başka varyantta orantılı ölçeklenir.

### Dosyalarım ve Storage

Üretilen her belge tarayıcıya indirilir ve `users/{uid}/dosyalar` altına kaydedilir. Dosyanın kendisi Storage'a (`kullanicilar/{uid}/dosyalar/`) yüklenir.
Yeni Firebase projelerinde Storage, **Blaze (kullandıkça öde)** planını gerektirir; küçük kullanımda ücretsiz kotalar içinde kalır.
Storage açılmamışsa belge yine indirilir, Dosyalarım'da “yalnızca kayıt” olarak görünür ve kaynağından yeniden üretilebilir.

### Oturma planı ve sınav analizi (Aşama 3)

- **Oturma planı** giriş yapmadan 30 kişilik örnek sınıfla denenebilir (tarayıcıda saklanır). Giriş yapınca planlar `users/{uid}/oturmaPlanlari` altında tutulur.
- **Sınav analizi** `users/{uid}/sinavlar` altında tutulur; sınavlar sonradan açılıp düzenlenebilir.
- Yeni koleksiyonlar için kuralları yeniden yükleyin: `firebase deploy --only firestore:rules`

### Staj koordinatörlüğü ve öğrenci paneli (Aşama 4)

Öğrenciler `/ogrenci` adresinden öğretmenin verdiği **10 haneli kodla** giriş yapar (hesap/şifre yok). Kodu `ogrenciGiris` Cloud Function'ı doğrular ve öğrenciye yalnızca kendi kaydını görebildiği bir oturum açar. Kodlar eğitim öğretim yılına bağlıdır; yeni yılda eski kodlar çalışmaz.

Kurulum (Functions için proje **Blaze** planında olmalı):

```bash
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules,storage
```

Ardından Google Cloud konsolunda **IAM** sayfasında `PROJE_NO-compute@developer.gserviceaccount.com` hizmet hesabına **Service Account Token Creator** rolünü ver (öğrenci token'ı üretmek için gerekir). Bu yapılmazsa öğrenci girişi “internal” hatası verir.

Güvenlik: Öğrenci yalnızca kendi `stajOgrencileri` ve `stajDekontlar` belgesini okuyabilir, yalnızca “bekliyor” durumunda bildirim oluşturabilir ve yalnızca kendi dekont klasörüne 10 MB'a kadar fotoğraf/PDF yükleyebilir. Hatalı kod denemeleri IP başına 15 dakikada 10 ile sınırlıdır.

### Yönetim paneli (Aşama 5)

`/admin` adresi yalnızca admin yetkisi olan kullanıcılara açılır (`node scripts/admin-yap.mjs eposta`, sonra çıkış yapıp yeniden gir).

- **Müfredat:** Dersler düz metinle düzenlenir: `# Ünite`, `- Konu | saat`, `* Kazanım` ya da `* [KOD] Kazanım`. JSON içe/dışa aktarma var.
- **Hazır evrak:** Kategori › alt başlık seçip PDF, Word, Excel ya da görsel yükle (en fazla 25 MB). Dosyalar `arsiv/` klasörüne gider; herkes önizleyebilir, girişli kullanıcı indirebilir.
- **Sınav görevleri:** Tarih-saatler Türkiye saatiyle girilir; ana sayfada açık görevlerden üçü gösterilir.
- **Okullar:** Tek tek ya da `kurumKodu;Okul adı;İl;İlçe;Tür` satırlarıyla toplu eklenir.
- **Kullanıcılar:** Paket (ücretsiz/premium) değiştirilir.
- **Şikâyetler:** Okul değerlendirmeleri ve soru-cevaplar için gelen şikâyetler; içerik silinebilir ya da yoksayılabilir.

Okul listesindeki il/ilçe filtreleri için bileşik dizinler `firestore.indexes.json` dosyasındadır:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

### Okul listesini yükleme

Kayıt formundaki okul seçimi `okullar` koleksiyonundan gelir. Bir ilçede okul yoksa öğretmen okulunun adını elle yazar.

```bash
# Proje ayarları › Hizmet hesapları › Yeni özel anahtar → proje köküne service-account.json
node scripts/okul-yukle.mjs scripts/okullar.ornek.json
```

Kendi listenizi aynı biçimde (`kurumKodu, ad, il, ilce, tur`) hazırlayıp yükleyebilirsiniz.

### Admin yetkisi

```bash
node scripts/admin-yap.mjs eposta@ornek.com
```

### Emülatörle yerel çalışma (isteğe bağlı)

```bash
firebase emulators:start      # ayrı bir terminalde
# .env içinde VITE_USE_EMULATORS=1
npm run dev
```

## Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü + üretim derlemesi (`dist/`) |
| `npm run preview` | Derlenmiş sürümü yerelde aç |
| `firebase deploy --only hosting` | Firebase Hosting'e yayınla |

## Klasör yapısı

```
src/
  App.tsx                 rotalar
  main.tsx                sağlayıcılar (tema, oturum)
  index.css               Tailwind teması (koyu mavi + turuncu)
  lib/                    firebase, tarih biçimleri (dd.MM.yyyy), hata mesajları, branş listesi
  contexts/               AuthContext (giriş, kayıt, profil), TemaContext (açık/koyu)
  types/kullanici.ts      kullanıcı profili modeli
  components/             arayüz parçaları, üst/alt menü, korumalı rota, profil formu
  pages/                  ana sayfa, giriş, kayıt, şifre yenileme, profil, 404
  modules/
    schools/              il-ilçe verisi (81 il, 973 ilçe), okul seçici, okul servisi
    plans/                takvim (2026-2027), müfredat dağıtımı, yıllık/günlük plan belgeleri, sayfalar
    documents/            belge modeli, Word/PDF/Excel çiziciler, 9 evrak şablonu, Dosyalarım
    seating/              oturma planı: düzen, eşyalar, sürükle-bırak, otomatik dağıtım, kaydırma, Excel kroki
    exam-analysis/        sınav analizi: puan dağıtımı, not matrisi, Excel şablon/içe aktarma, kazanım raporu
    admin/                yönetim paneli: istatistik, müfredat, arşiv, sınav görevleri, okullar, kullanıcılar, şikâyetler
    staj/                 işletme/öğrenci, devam çizelgesi, rehberlik formları, not fişi, dekont + ZIP, fesih, öğrenci kodları, öğrenci paneli
    community/            (Aşama 6)
functions/                Cloud Functions (öğrenci kodu ile giriş)
scripts/                  okul yükleme, admin yetkisi, il-ilçe üretme
firestore.rules  storage.rules  firebase.json
```

PDF çıktılarında Türkçe karakterler için Liberation Serif (SIL OFL) yazı tipi gömülür (`public/fonts`).

İl-ilçe listesi [turkey-neighbourhoods](https://github.com/muratgozel/turkey-neighbourhoods) (MIT) paketinden üretilmiştir.
