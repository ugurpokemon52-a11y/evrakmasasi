import type { Timestamp } from 'firebase/firestore';

/** Devam durumları: Geldi, Devamsız, İzinli, Raporlu, Sabah yarım gün (öğleden sonra yok), Öğleden sonra yarım gün (sabah yok) */
export type DevamDurumu = 'G' | 'D' | 'İ' | 'R' | 'S' | 'Ö';
export const DEVAM: Record<DevamDurumu, { ad: string; renk: string; devamsizlik: number; ozurlu: boolean }> = {
  G: { ad: 'Geldi', renk: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200', devamsizlik: 0, ozurlu: false },
  D: { ad: 'Devamsız', renk: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200', devamsizlik: 1, ozurlu: false },
  İ: { ad: 'İzinli', renk: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200', devamsizlik: 1, ozurlu: true },
  R: { ad: 'Raporlu', renk: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200', devamsizlik: 1, ozurlu: true },
  S: { ad: 'Sabah yarım gün', renk: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200', devamsizlik: 0.5, ozurlu: false },
  Ö: { ad: 'Öğleden sonra yarım gün', renk: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-200', devamsizlik: 0.5, ozurlu: false }
};
export const DEVAM_SIRASI: (DevamDurumu | '')[] = ['', 'G', 'D', 'İ', 'R', 'S', 'Ö'];

export interface Isletme {
  id: string; ad: string; adres: string; yetkili: string; egitici: string; telefon: string; alan: string; dal: string;
  /** Öğrencilerin işletmede bulunduğu günler (1=Pzt … 5=Cuma) */
  egitimGunleri: number[];
  /** Koordinatör öğretmenin işletmeye gittiği günler */
  koordinatorlukGunleri: number[];
  sozlesmeTarihi: string;
}

export interface StajOgrencisi {
  id: string; ad: string; no: string; sinif: string; alan: string; dal: string; isletmeId: string; veliAd: string; veliTel: string;
  /** Öğrenci paneli giriş kodu (10 hane) ve geçerli olduğu eğitim yılı */
  kod: string | null; kodYili: string | null;
  /** Öğrenci panelinde gösterilen, öğrencinin kendi kaydına yazılmış bilgiler */
  isletmeAdi: string; okulAdi: string; ogretmenAdi: string;
}

/** stajDevam/{yyyy-MM} */
export interface DevamAyi { kayitlar: Record<string, Record<string, DevamDurumu>> }

/** stajZiyaret/{id} — günlük rehberlik formu */
export interface Ziyaret { id: string; tarih: string; isletmeId: string; saat: string; ogrenciler: string[]; calismalar: string; gozlem: string; sorun: string; cozum: string }

/** stajAylik/{yyyy-MM_isletmeId} — aylık rehberlik formu */
export interface AylikForm { id: string; ay: string; isletmeId: string; cevaplar: Record<string, string> }

/** stajNotlar/{donem} */
export interface NotDonemi { puanlar: Record<string, (number | null)[]> }

export interface Fesih { id: string; ogrenciId: string; tarih: string; gerekce: string; aciklama: string }

export interface DekontKaydi { durum: 'teslim' | 'reddedildi'; tarih: string; tutar: string; dosyaYolu: string | null; dosyaAdi: string | null; kaynak: 'ogretmen' | 'ogrenci' }
/** stajDekontlar/{ogrenciId} */
export interface DekontBelgesi { aylar: Record<string, DekontKaydi> }

/** stajBildirimleri/{id} — öğrencinin gönderdiği, öğretmen onayı bekleyen kayıt */
export interface Bildirim {
  id: string; ogrenciId: string; tur: 'devamsizlik' | 'dekont';
  /** devamsızlık: yyyy-MM-dd; dekont: yyyy-MM */
  tarih: string; neden: 'raporlu' | 'izinli' | 'mazeret' | null; aciklama: string;
  dosyaYolu: string | null; dosyaAdi: string | null; tutar: string;
  durum: 'bekliyor' | 'onaylandi' | 'reddedildi'; ogretmenNotu: string; olusturma: Timestamp | null;
}

/** stajAyar/genel */
export interface StajAyari { kriterler: { ad: string; puan: number }[]; koordinatorMudurYrd: string }

export const VARSAYILAN_KRITERLER = [
  { ad: 'İş sağlığı ve güvenliği kurallarına uyma', puan: 15 }, { ad: 'Mesleki bilgi ve uygulama becerisi', puan: 25 },
  { ad: 'İşi zamanında ve planlı yapma', puan: 15 }, { ad: 'Araç-gereç ve malzemeyi doğru kullanma', puan: 10 },
  { ad: 'Sorumluluk ve görev bilinci', puan: 10 }, { ad: 'İletişim ve iş birliği', puan: 10 },
  { ad: 'Devam, kılık-kıyafet ve iş yeri kurallarına uyum', puan: 15 }
];

export const AYLIK_SORULAR: { id: string; soru: string }[] = [
  { id: 'devam', soru: 'Öğrencilerin işletmeye devam durumu nasıldır?' },
  { id: 'calisma', soru: 'Öğrenciler bu ay işletmede alanlarıyla ilgili hangi çalışmaları yaptı?' },
  { id: 'plan', soru: 'Eğitim, işletmelerde mesleki eğitim çerçeve planına uygun yürütülüyor mu?' },
  { id: 'isg', soru: 'İş sağlığı ve güvenliği önlemleri yeterli mi? Öğrenciler kişisel koruyucu donanım kullanıyor mu?' },
  { id: 'egitici', soru: 'Usta öğretici / eğitici personel ile iş birliği nasıl yürüyor?' },
  { id: 'uyum', soru: 'Öğrencilerin işletmeye uyumu ve davranışları nasıl?' },
  { id: 'ucret', soru: 'Öğrenci ücretleri zamanında ödeniyor mu, dekontlar teslim edildi mi?' },
  { id: 'sorun', soru: 'Karşılaşılan sorunlar nelerdir?' },
  { id: 'oneri', soru: 'Alınan önlemler ve öneriler nelerdir?' }
];

export const FESIH_GEREKCELERI = ['Öğrencinin okulla ilişiğinin kesilmesi', 'Öğrencinin başka okula nakli', 'İşletmenin faaliyetine son vermesi', 'İşletmenin eğitim için gerekli şartları yerine getirmemesi', 'Öğrencinin sağlık nedeniyle eğitimi sürdürememesi', 'Öğrenci/veli talebi (geçerli mazeret)', 'Disiplin cezası', 'Diğer'];
