/**
 * Hazır evraklar: metinleri internet örnekleri ve mevzuat araştırılarak (Gemini ile) hazırlanıp
 * kontrol edilmiş evraklar (hazir.json). Her biri düzenlenebilir bir şablona dönüştürülür:
 * {YER_TUTUCU} alanları profilden ya da formdaki bilgilerden doldurulur, kalanlar çıktıda noktalı satır olur.
 */
import { buyukHarfTR, tarihTR } from '@/lib/format';
import type { KullaniciProfili } from '@/types/kullanici';
import type { Blok } from '../model';
import ham from './hazir.json';
import { bugun, l, m, maddeler, yil, type Alan, type Sablon, type Veri } from './tip';

interface HamBolum { baslik: string; metin?: string; maddeler?: string[]; tablo?: { sutunlar: string[]; satirlar: string[][] } }
interface HamEvrak { id: string; ad: string; kategori: string; baslik: string; bolumler: HamBolum[]; imzalar: string[]; onay: boolean; dayanak: string }

const ACIKLAMA: Record<string, string> = {
  'veli-toplanti-1': 'Gündem, her maddenin görüşme metni ve kararlarıyla hazır 1. dönem veli toplantısı tutanağı.',
  'veli-toplanti-2': 'Karne sonuçları, devamsızlık ve 2. dönem çalışmalarını içeren veli toplantısı tutanağı.',
  'ogretmen-mazeret-izni': '657 sayılı DMK 104. maddeye göre mazeret izni talep dilekçesi.',
  'ogretmen-hastalik-raporu-dilekcesi': 'Sağlık raporunun okul müdürlüğüne teslimi için dilekçe.',
  'okul-mudurlugune-genel-dilekce': 'Her konuda kullanılabilecek okul müdürlüğüne dilekçe.',
  'ogrenci-olay-tespit-tutanagi': 'Disiplin sürecine esas, tarafsız dille olay tespit tutanağı.',
  'veli-gorusme-formu': 'Sınıf rehber öğretmeninin veliyle yaptığı görüşmenin kaydı.',
  'ogrenci-gozlem-formu': 'Tarihli davranış gözlem kayıtları ve değerlendirme.',
  'sinif-rehberlik-yillik-plani': '2026-2027 "Selamlaşma" hedefine göre Eylül-Haziran aylık sınıf rehberlik planı.',
  'sinif-rehberlik-faaliyet-raporu': 'Planlanan ve gerçekleşen rehberlik çalışmalarının dönem/yıl sonu raporu.',
  'nobetci-ogretmen-gorev-talimati': 'Yönetmeliğe göre nöbet esasları, günlük görevler ve tebliğ-tebellüğ.',
  'atolye-demirbas-teslim-tutanagi': 'Atölye/laboratuvar demirbaş ve malzemelerinin devir teslimi.',
  'belirli-gun-haftalar-etkinlik-raporu': 'Belirli gün ve haftalar kapsamında yapılan etkinliğin raporu.',
  'gezi-veli-izin-belgesi': 'Okul gezisi için veli onay ve muvafakat belgesi.'
};

type Kategori = Sablon['kategori'];
const KATEGORI: Record<string, Kategori> = { 'Toplantı': 'Toplantı', 'Dilekçe': 'Dilekçe', 'Tutanak': 'Tutanak', 'Rehberlik': 'Rehberlik', 'Planlama': 'Planlama' };

/** Profilden ve ortak alanlardan doldurulan yer tutucular */
function bilinenler(v: Veri, p: KullaniciProfili): Record<string, string> {
  const tarih = m(v, 'tarih') ? tarihTR(m(v, 'tarih')) : '';
  return {
    OKUL: buyukHarfTR(p.okulAdi), IL_ILCE: buyukHarfTR(p.ilce || p.il), EGITIM_OGRETIM_YILI: m(v, 'egitimYili'),
    SINIF: m(v, 'sinif'), TARIH: tarih, TUTANAK_TARIHI: tarih, OGRETMEN_AD_SOYAD: p.adSoyad, AD_SOYAD: p.adSoyad,
    SORUMLU_OGRETMEN: p.adSoyad, BRANS: p.brans, ALAN_ADI: p.brans
  };
}

/** {YER_TUTUCU} → değer; bilinmeyenler noktalı satır. */
function doldur(metin: string, d: Record<string, string>) {
  return metin.replace(/\{([A-Z0-9_ÇĞİÖŞÜ]+)\}/g, (_, k: string) => d[k] || '……………………');
}

function sablonaCevir(e: HamEvrak): Sablon {
  const alanlar: Alan[] = [
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'tarih', ad: 'tarih', etiket: 'Tarih', yarim: true },
    { tip: 'metin', ad: 'sinif', etiket: 'Sınıf / şube', yarim: true, ipucu: 'Gerekmiyorsa boş bırakın' },
    { tip: 'uzunMetin', ad: 'baslik', etiket: 'Belge başlığı', ipucu: 'Okul ve ilçe adı profilinden gelir.' },
    { tip: 'bolum', etiket: 'İçerik', ipucu: '{SÜSLÜ_PARANTEZLİ} yerleri doldurun; boş bırakılanlar çıktıda noktalı satır olur.' }
  ];
  const varsayilan: Veri = { egitimYili: '', tarih: '', sinif: '', baslik: e.baslik };
  e.bolumler.forEach((b, i) => {
    const ad = `b${i}`;
    if (b.tablo) {
      alanlar.push({ tip: 'liste', ad, etiket: b.baslik, ekleMetni: 'Satır ekle', alanlar: b.tablo.sutunlar.map((s, j) => ({ ad: `c${j}`, etiket: s, tip: 'uzunMetin' as const })) });
      varsayilan[ad] = b.tablo.satirlar.map(r => Object.fromEntries(b.tablo!.sutunlar.map((_, j) => [`c${j}`, r[j] ?? ''])));
    } else if (b.maddeler) {
      alanlar.push({ tip: 'maddeler', ad, etiket: b.baslik, ipucu: 'Her satır bir madde.' });
      varsayilan[ad] = b.maddeler.join('\n');
    } else {
      alanlar.push({ tip: 'uzunMetin', ad, etiket: b.baslik });
      varsayilan[ad] = b.metin ?? '';
    }
  });
  const dilekce = e.kategori === 'Dilekçe';
  // Dilekçede imza, dilekçe/muvafakat metninin hemen altına; yoksa en sona
  const bulunan = e.bolumler.findIndex(b => /DİLEKÇE METNİ|MUVAFAKAT/i.test(b.baslik));
  const imzaSirasi = bulunan >= 0 ? bulunan : e.bolumler.length - 1;

  const belgeAdi = (v: Veri) => `${m(v, 'sinif') ? m(v, 'sinif') + ' ' : ''}${e.ad}${m(v, 'tarih') ? ' ' + tarihTR(m(v, 'tarih')) : ''}`;

  return {
    id: `hazir-${e.id}`,
    ad: e.ad,
    aciklama: ACIKLAMA[e.id] ?? e.dayanak,
    kategori: KATEGORI[e.kategori] ?? 'Tutanak',
    bicimler: ['docx', 'pdf'],
    alanlar,
    varsayilan: () => ({ ...varsayilan, egitimYili: yil(), tarih: bugun() }),
    baslik: belgeAdi,
    belge: (v, p) => {
      const d = bilinenler(v, p);
      const bloklar: Blok[] = m(v, 'baslik').split('\n').map(s => s.trim()).filter(Boolean)
        .map((s, i, a) => ({ t: 'baslik', metin: doldur(s, d), seviye: i === a.length - 1 && a.length > 1 ? 2 : 1 } as Blok));
      e.bolumler.forEach((b, i) => {
        const ad = `b${i}`;
        const baslikGoster = !(dilekce && /DİLEKÇE METNİ/i.test(b.baslik));
        if (baslikGoster) bloklar.push({ t: 'paragraf', metin: b.baslik, kalin: true, hiza: 'sol' });
        if (b.tablo) {
          const satirlar = l(v, ad).map(r => b.tablo!.sutunlar.map((_, j) => doldur(r[`c${j}`] ?? '', d)));
          bloklar.push({ t: 'tablo', basliklar: b.tablo.sutunlar, satirlar });
        } else if (b.maddeler) {
          bloklar.push({ t: 'liste', maddeler: maddeler(v, ad).map(s => doldur(s, d)) });
        } else {
          m(v, ad).split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)
            .forEach(par => bloklar.push({ t: 'paragraf', metin: doldur(par, d), girinti: true }));
        }
        // Dilekçede metnin hemen altına tarih ve imza
        if (dilekce && i === imzaSirasi) bloklar.push({ t: 'imza', kisiler: [{ ust: d.TARIH || '…/…/20…', ad: e.imzalar[0]?.includes('Veli') ? '' : p.adSoyad, gorev: e.imzalar[0]?.replace(/\s*\(.*\)/, '') || 'İmza' }] });
      });
      if (!dilekce) {
        const kisiler = e.imzalar.filter(g => !/Ek:/i.test(g)).map(g => ({ ad: /Öğretmen|Düzenleyen|Gözlemi Yapan|Sorumlu/i.test(g) && !/Rehber Öğretmeni \/|Tanık|Teslim Alan|Psikolojik/i.test(g) ? p.adSoyad : '', gorev: g }));
        for (let i = 0; i < kisiler.length; i += 3) bloklar.push({ t: 'imza', kisiler: kisiler.slice(i, i + 3) });
      }
      if (e.onay) bloklar.push({ t: 'onay', mudur: p.mudurAdi, tarih: d.TARIH });
      bloklar.push({ t: 'paragraf', metin: `Dayanak: ${e.dayanak}`, boyut: 'kucuk', hiza: 'sol' });
      return { baslik: belgeAdi(v), bloklar };
    }
  };
}

export const HAZIR_SABLONLAR: Sablon[] = (ham as HamEvrak[]).map(sablonaCevir);
