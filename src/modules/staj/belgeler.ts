import { buyukHarfTR, egitimYili, GUNLER, isoGun, tarihTR } from '@/lib/format';
import type { Belge, Blok, Hucre } from '@/modules/documents/model';
import type { KullaniciProfili } from '@/types/kullanici';
import { ayAdi, ayGunleri } from './servis';
import { AYLIK_SORULAR, DEVAM, type AylikForm, type DevamAyi, type Fesih, type Isletme, type StajAyari, type StajOgrencisi, type Ziyaret } from './types';

const okul = (p: KullaniciProfili) => buyukHarfTR(`${p.ilce} ${p.okulAdi}`.trim());
const isletmeBilgi = (i: Isletme, p: KullaniciProfili): Blok => ({ t: 'bilgi', ikiSutun: true, satirlar: [['İşletme', i.ad], ['Eğitici personel', i.egitici], ['Alan / dal', [i.alan || p.brans, i.dal].filter(Boolean).join(' / ')], ['Koordinatör öğretmen', p.adSoyad]] });

/* ---------- Günlük rehberlik formu ---------- */
export function gunlukRehberlikBlok(z: Ziyaret, i: Isletme, ogr: StajOgrencisi[], p: KullaniciProfili): Blok[] {
  const d = new Date(`${z.tarih}T12:00:00`);
  return [
    { t: 'baslik', metin: okul(p) },
    { t: 'baslik', metin: 'İŞLETMELERDE MESLEKİ EĞİTİM KOORDİNATÖR ÖĞRETMEN GÜNLÜK REHBERLİK FORMU', seviye: 2 },
    { t: 'bilgi', satirlar: [['Ziyaret tarihi / saati', `${tarihTR(z.tarih)} ${GUNLER[d.getDay()]} ${z.saat}`], ['İşletme', i.ad], ['Adres / telefon', `${i.adres} ${i.telefon}`.trim()], ['Yetkili / eğitici personel', `${i.yetkili} / ${i.egitici}`], ['Alan / dal', [i.alan || p.brans, i.dal].filter(Boolean).join(' / ')]] },
    { t: 'tablo', basliklar: ['No', 'Görüşülen öğrenci', 'Sınıf'], genislikler: [15, 60, 25], satirlar: ogr.filter(o => z.ogrenciler.includes(o.id)).map(o => [{ metin: o.no, hiza: 'orta' }, o.ad, { metin: o.sinif, hiza: 'orta' }]) },
    { t: 'tablo', genislikler: [28, 72], satirlar: [
      [{ metin: 'Yapılan çalışmalar', kalin: true }, z.calismalar], [{ metin: 'Gözlemler / öğrencilerin durumu', kalin: true }, z.gozlem || '—'],
      [{ metin: 'Karşılaşılan sorunlar', kalin: true }, z.sorun || '—'], [{ metin: 'Alınan önlemler / öneriler', kalin: true }, z.cozum || '—']
    ] },
    { t: 'imza', kisiler: [{ ust: 'İşletme Yetkilisi / Eğitici Personel', ad: i.egitici || i.yetkili }, { ust: 'Koordinatör Öğretmen', ad: p.adSoyad }] }
  ];
}
export function gunlukRehberlikBelgesi(l: { z: Ziyaret; i: Isletme }[], ogr: StajOgrencisi[], p: KullaniciProfili, baslik: string): Belge {
  return { baslik, bloklar: l.flatMap(({ z, i }, k) => [...(k ? [{ t: 'sayfaSonu' } as Blok] : []), ...gunlukRehberlikBlok(z, i, ogr, p)]) };
}

/* ---------- Aylık rehberlik formu ---------- */
export function aylikRehberlikBelgesi(l: { f: AylikForm; i: Isletme }[], ziyaretler: Ziyaret[], ay: string, p: KullaniciProfili, ayar: StajAyari): Belge {
  const bloklar: Blok[] = l.flatMap(({ f, i }, k) => {
    const z = ziyaretler.filter(x => x.isletmeId === i.id && x.tarih.startsWith(ay)).sort((a, b) => a.tarih.localeCompare(b.tarih));
    return [
      ...(k ? [{ t: 'sayfaSonu' } as Blok] : []),
      { t: 'baslik', metin: okul(p) },
      { t: 'baslik', metin: `İŞLETMELERDE MESLEKİ EĞİTİM ${buyukHarfTR(ayAdi(ay))} AYI KOORDİNATÖR ÖĞRETMEN AYLIK REHBERLİK FORMU`, seviye: 2 },
      isletmeBilgi(i, p),
      { t: 'paragraf', metin: `Ziyaret tarihleri: ${z.length ? z.map(x => tarihTR(x.tarih)).join(', ') : 'Bu ay ziyaret kaydı yok.'}`, hiza: 'sol' },
      { t: 'tablo', genislikler: [6, 36, 58], basliklar: ['No', 'SORU', 'CEVAP'], satirlar: AYLIK_SORULAR.map((s, n) => [{ metin: String(n + 1), hiza: 'orta' }, { metin: s.soru, kalin: true }, f.cevaplar[s.id] || '—']) },
      { t: 'imza', kisiler: [{ ust: 'Koordinatör Öğretmen', ad: p.adSoyad }, { ust: 'Koordinatör Müdür Yardımcısı', ad: ayar.koordinatorMudurYrd }] },
      { t: 'onay', mudur: p.mudurAdi }
    ];
  });
  return { baslik: `${ayAdi(ay)} Aylık Rehberlik Formu`, bloklar };
}

/* ---------- Not fişi ---------- */
export function notFisiBelgesi(donem: string, isletmeler: Isletme[], ogr: StajOgrencisi[], puanlar: Record<string, (number | null)[]>, ayar: StajAyari, p: KullaniciProfili): Belge {
  const K = ayar.kriterler;
  const bloklar: Blok[] = isletmeler.flatMap((i, k) => {
    const l = ogr.filter(o => o.isletmeId === i.id);
    const satirlar: Hucre[][] = l.map(o => {
      const n = puanlar[o.id] ?? [];
      const dolu = n.some(x => x !== null && x !== undefined);
      return [{ metin: o.no, hiza: 'orta' }, o.ad, ...K.map((_, x) => ({ metin: n[x] === null || n[x] === undefined ? '' : String(n[x]), hiza: 'orta' as const })), { metin: dolu ? String(n.reduce<number>((a, b) => a + (Number(b) || 0), 0)) : '', kalin: true, hiza: 'orta' }];
    });
    const w = (100 - 8 - 26 - 8) / K.length;
    return [
      ...(k ? [{ t: 'sayfaSonu' } as Blok] : []),
      { t: 'baslik', metin: okul(p) },
      { t: 'baslik', metin: `İŞLETMELERDE MESLEKİ EĞİTİM ${egitimYili()} ${donem}. DÖNEM ÖĞRENCİ DEĞERLENDİRME (NOT) FİŞİ`, seviye: 2 },
      isletmeBilgi(i, p),
      { t: 'tablo', kucuk: true, basliklar: ['No', 'Adı Soyadı', ...K.map(x => `${x.ad} (${x.puan})`), 'TOPLAM'], genislikler: [8, 26, ...K.map(() => w), 8], satirlar },
      { t: 'imza', kisiler: [{ ust: 'Eğitici Personel', ad: i.egitici }, { ust: 'İşletme Yetkilisi', ad: i.yetkili }, { ust: 'Koordinatör Öğretmen', ad: p.adSoyad }] }
    ];
  });
  return { baslik: `${egitimYili()} ${donem}. Dönem İşletme Not Fişleri`, yatay: true, bloklar };
}

/* ---------- Fesih bildirimi ---------- */
export function fesihBelgesi(f: Fesih, o: StajOgrencisi, i: Isletme | undefined, p: KullaniciProfili): Belge {
  return {
    baslik: `${o.ad} Sözleşme Fesih Bildirimi`,
    bloklar: [
      { t: 'paragraf', metin: `T.C.\n${buyukHarfTR(p.ilce)} KAYMAKAMLIĞI\n${buyukHarfTR(p.okulAdi)} MÜDÜRLÜĞÜNE`, kalin: true, hiza: 'orta' },
      { t: 'bosluk' },
      { t: 'paragraf', metin: 'Konu: İşletmelerde mesleki eğitim sözleşmesinin feshi', hiza: 'sol' },
      { t: 'bosluk' },
      { t: 'paragraf', girinti: true, metin: `Okulumuz ${o.alan || p.brans} alanı ${o.sinif} sınıfı ${o.no} numaralı öğrencisi ${o.ad} ile ${i?.ad ?? ''} işletmesi arasında ${i?.sozlesmeTarihi ? tarihTR(i.sozlesmeTarihi) + ' tarihinde ' : ''}imzalanan işletmelerde mesleki eğitim sözleşmesi, aşağıda belirtilen gerekçe ile ${tarihTR(f.tarih)} tarihi itibarıyla feshedilmiştir.` },
      { t: 'tablo', genislikler: [30, 70], satirlar: [[{ metin: 'Fesih gerekçesi', kalin: true }, f.gerekce], [{ metin: 'Açıklama', kalin: true }, f.aciklama || '—'], [{ metin: 'İşletme adresi', kalin: true }, i?.adres ?? '']] },
      { t: 'paragraf', girinti: true, metin: 'Gereğini bilgilerinize arz ederim.' },
      { t: 'imza', kisiler: [{ ad: '' }, { ust: tarihTR(f.tarih), ad: p.adSoyad, gorev: 'Koordinatör Öğretmen' }] },
      { t: 'imza', kisiler: [{ ust: 'İşletme Yetkilisi', ad: i?.yetkili ?? '' }, { ust: 'Öğrenci', ad: o.ad }, { ust: 'Veli', ad: o.veliAd }] }
    ]
  };
}

/* ---------- Giriş kodu listesi ---------- */
export function kodListesiBelgesi(ogr: StajOgrencisi[], p: KullaniciProfili, adres: string): Belge {
  return {
    baslik: `${egitimYili()} Öğrenci Paneli Giriş Kodları`,
    bloklar: [
      { t: 'baslik', metin: okul(p) },
      { t: 'baslik', metin: `${egitimYili()} İŞLETMELERDE MESLEKİ EĞİTİM ÖĞRENCİ PANELİ GİRİŞ KODLARI`, seviye: 2 },
      { t: 'paragraf', metin: `Öğrenciler ${adres} adresine girip kendilerine verilen 10 haneli kodla dekont yükleyebilir ve devamsızlık bildirebilir. Kodlar yalnızca bu eğitim öğretim yılı için geçerlidir; kimseyle paylaşılmamalıdır.` },
      { t: 'tablo', basliklar: ['No', 'Adı Soyadı', 'Sınıf', 'Giriş kodu'], genislikler: [12, 45, 15, 28], satirlar: ogr.filter(o => o.kod).map(o => [{ metin: o.no, hiza: 'orta' }, o.ad, { metin: o.sinif, hiza: 'orta' }, { metin: `${o.kod!.slice(0, 5)} ${o.kod!.slice(5)}`, kalin: true, hiza: 'orta' }]) },
      { t: 'paragraf', metin: `Düzenleme tarihi: ${tarihTR(isoGun())}`, boyut: 'kucuk', hiza: 'sag' }
    ]
  };
}

/* ---------- Devam çizelgesi (Excel, işletme başına bir sayfa) ---------- */
export async function devamExcel(ay: string, isletmeler: Isletme[], ogr: StajOgrencisi[], devam: DevamAyi, p: KullaniciProfili, ayar: StajAyari): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'EvrakMasası';
  const ince = { style: 'thin' as const, color: { argb: 'FF000000' } };
  const kenar = { top: ince, left: ince, bottom: ince, right: ince };
  for (const i of isletmeler) {
    const l = ogr.filter(o => o.isletmeId === i.id);
    if (!l.length) continue;
    const gunler = ayGunleri(ay, i.egitimGunleri);
    const ws = wb.addWorksheet(i.ad.replace(/[\\/*?:[\]]/g, '').slice(0, 30) || 'İşletme', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 } });
    const sutun = 2 + gunler.length + 3;
    ws.columns = [{ width: 8 }, { width: 26 }, ...gunler.map(() => ({ width: 5 })), { width: 9 }, { width: 9 }, { width: 9 }];
    const birlesik = (r: number, metin: string, o: { kalin?: boolean; boyut?: number; hiza?: 'left' | 'center' } = {}) => {
      ws.mergeCells(r, 1, r, sutun); const c = ws.getCell(r, 1);
      c.value = metin; c.font = { name: 'Times New Roman', bold: o.kalin, size: o.boyut ?? 11 }; c.alignment = { horizontal: o.hiza ?? 'center', vertical: 'middle', wrapText: true };
    };
    birlesik(1, okul(p), { kalin: true, boyut: 12 });
    birlesik(2, `İŞLETMELERDE MESLEKİ EĞİTİM ${buyukHarfTR(ayAdi(ay))} AYI DEVAM-DEVAMSIZLIK ÇİZELGESİ`, { kalin: true });
    birlesik(3, `İşletme: ${i.ad}    Eğitici personel: ${i.egitici}    Alan/dal: ${[i.alan || p.brans, i.dal].filter(Boolean).join(' / ')}    Koordinatör öğretmen: ${p.adSoyad}`, { hiza: 'left', boyut: 10 });
    const bas = ws.getRow(5);
    ['No', 'Adı Soyadı', ...gunler.map(g => `${g.gun}\n${GUNLER[g.hafta].slice(0, 3)}`), 'Özürsüz', 'Özürlü', 'Toplam'].forEach((x, k) => { const c = bas.getCell(k + 1); c.value = x; c.font = { bold: true, size: 9 }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = kenar; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } }; });
    bas.height = 28;
    l.forEach((o, n) => {
      const r = ws.getRow(6 + n);
      const k = devam.kayitlar[o.id] ?? {};
      let ozursuz = 0, ozurlu = 0;
      r.getCell(1).value = o.no; r.getCell(2).value = o.ad;
      gunler.forEach((g, x) => {
        const d = k[g.tarih];
        r.getCell(3 + x).value = g.tatil ? 'T' : d ?? '';
        if (!g.tatil && d) { if (DEVAM[d].ozurlu) ozurlu += DEVAM[d].devamsizlik; else ozursuz += DEVAM[d].devamsizlik; }
      });
      r.getCell(3 + gunler.length).value = ozursuz; r.getCell(4 + gunler.length).value = ozurlu; r.getCell(5 + gunler.length).value = ozursuz + ozurlu;
      for (let c = 1; c <= sutun; c++) { const h = r.getCell(c); h.border = kenar; h.font = { name: 'Times New Roman', size: 10 }; h.alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' }; }
    });
    let r = 7 + l.length;
    birlesik(r++, 'G: Geldi   D: Devamsız   İ: İzinli   R: Raporlu   S: Sabah yarım gün (öğleden sonra yok)   Ö: Öğleden sonra yarım gün (sabah yok)   T: Tatil', { hiza: 'left', boyut: 9 });
    r++;
    const ucte = Math.max(1, Math.floor(sutun / 3));
    [['Eğitici Personel', i.egitici], ['İşletme Yetkilisi', i.yetkili], ['Koordinatör Öğretmen', p.adSoyad]].forEach(([ust, ad], k) => {
      const c1 = k * ucte + 1, c2 = k === 2 ? sutun : c1 + ucte - 1;
      ws.mergeCells(r, c1, r + 3, c2);
      const c = ws.getCell(r, c1); c.value = `${ust}\n\n\n${ad}`; c.alignment = { horizontal: 'center', vertical: 'top', wrapText: true }; c.font = { name: 'Times New Roman', size: 11 };
    });
    void ayar;
  }
  if (!wb.worksheets.length) wb.addWorksheet('Boş').getCell(1, 1).value = 'Öğrencisi olan işletme yok.';
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
