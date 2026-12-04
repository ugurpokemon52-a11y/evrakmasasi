import { tarihTR, isoGun } from '@/lib/format';
import type { KullaniciProfili } from '@/types/kullanici';
import type { Belge, Hucre } from '@/modules/documents/model';
import type { Sinav } from './types';

/** 100 puanı soru sayısına en dengeli şekilde böler (fark en fazla 1 puan). */
export function dengeliDagit(n: number): number[] {
  if (n <= 0) return [];
  const taban = Math.floor(100 / n), artan = 100 - taban * n;
  return Array.from({ length: n }, (_, i) => taban + (i >= n - artan ? 1 : 0));
}

export const toplamPuan = (s: Pick<Sinav, 'sorular'>) => s.sorular.reduce((a, q) => a + (Number(q.puan) || 0), 0);

export interface Rapor {
  katilan: number;
  ortalama: number;
  enYuksek: number;
  enDusuk: number;
  standartSapma: number;
  basarili: number;
  ogrenciToplam: { id: string; no: string; ad: string; toplam: number | null; girmedi: boolean }[];
  sorular: { no: number; puan: number; ortalama: number; basari: number; kazanimlar: string[] }[];
  kazanimlar: { id: string; metin: string; basari: number; soruSayisi: number; sorular: number[] }[];
}

export function raporHesapla(s: Sinav): Rapor {
  const katilanlar = s.ogrenciler.filter(o => !o.girmedi);
  const puan = (oid: string, i: number) => Number(s.puanlar[oid]?.[i] ?? 0) || 0;
  const ogrenciToplam = s.ogrenciler.map(o => ({ id: o.id, no: o.no, ad: o.ad, girmedi: o.girmedi, toplam: o.girmedi ? null : s.sorular.reduce((a, _, i) => a + puan(o.id, i), 0) }));
  const toplamlar = ogrenciToplam.filter(o => o.toplam !== null).map(o => o.toplam as number);
  const n = toplamlar.length;
  const ortalama = n ? toplamlar.reduce((a, b) => a + b, 0) / n : 0;
  const standartSapma = n ? Math.sqrt(toplamlar.reduce((a, b) => a + (b - ortalama) ** 2, 0) / n) : 0;
  const sorular = s.sorular.map((q, i) => {
    const ort = n ? katilanlar.reduce((a, o) => a + puan(o.id, i), 0) / n : 0;
    return { no: i + 1, puan: q.puan, ortalama: ort, basari: q.puan ? (ort / q.puan) * 100 : 0, kazanimlar: q.kazanimlar };
  });
  const kazanimlar = s.kazanimlar.map(k => {
    const ilgili = s.sorular.map((q, i) => ({ q, i })).filter(x => x.q.kazanimlar.includes(k.id));
    const alinan = ilgili.reduce((a, { i }) => a + katilanlar.reduce((b, o) => b + puan(o.id, i), 0), 0);
    const tam = ilgili.reduce((a, { q }) => a + q.puan, 0) * n;
    return { id: k.id, metin: k.metin, basari: tam ? (alinan / tam) * 100 : 0, soruSayisi: ilgili.length, sorular: ilgili.map(x => x.i + 1) };
  }).filter(k => k.soruSayisi > 0);
  return {
    katilan: n, ortalama, standartSapma, enYuksek: n ? Math.max(...toplamlar) : 0, enDusuk: n ? Math.min(...toplamlar) : 0,
    basarili: toplamlar.filter(t => t >= s.basariSiniri).length, ogrenciToplam, sorular, kazanimlar
  };
}

const f1 = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function raporBelgesi(s: Sinav, r: Rapor, p: KullaniciProfili): Belge {
  const kNo = new Map(s.kazanimlar.map((k, i) => [k.id, `K${i + 1}`]));
  const baslik = `${s.egitimYili} ${s.sinif}${s.sube ? '/' + s.sube : ''} ${s.dersAdi} ${s.ad} Analizi`;
  const satirlar: Hucre[][] = r.ogrenciToplam.map((o, i) => [
    { metin: String(i + 1), hiza: 'orta' }, o.no, o.ad,
    ...s.sorular.map((_, k) => ({ metin: o.girmedi ? '' : String(s.puanlar[o.id]?.[k] ?? ''), hiza: 'orta' as const })),
    { metin: o.girmedi ? 'G' : String(o.toplam), kalin: true, hiza: 'orta' }
  ]);
  const genislikNot = Math.max(3, Math.min(7, 55 / Math.max(1, s.sorular.length)));
  return {
    baslik, yatay: s.sorular.length > 10,
    bloklar: [
      { t: 'baslik', metin: `${p.ilce} ${p.okulAdi}`.toLocaleUpperCase('tr-TR') },
      { t: 'baslik', metin: `${s.egitimYili} ${s.sinif}. SINIF${s.sube ? ' ' + s.sube.toLocaleUpperCase('tr-TR') + ' ŞUBESİ' : ''} ${s.dersAdi.toLocaleUpperCase('tr-TR')} DERSİ ${s.ad.toLocaleUpperCase('tr-TR')} ANALİZİ`, seviye: 2 },
      { t: 'bilgi', ikiSutun: true, satirlar: [
        ['Sınava giren', `${r.katilan} / ${s.ogrenciler.length}`], ['Sınıf ortalaması', f1(r.ortalama)],
        ['En yüksek / en düşük', `${r.enYuksek} / ${r.enDusuk}`], ['Standart sapma', f1(r.standartSapma)],
        [`Başarılı (≥ ${s.basariSiniri})`, `${r.basarili} öğrenci (%${f1(r.katilan ? (r.basarili / r.katilan) * 100 : 0)})`], ['Rapor tarihi', tarihTR(isoGun())]
      ] },
      { t: 'cubuk', baslik: 'Kazanım bazında başarı', esik: s.basariSiniri, ogeler: r.kazanimlar.map(k => ({ etiket: `${kNo.get(k.id)} ${k.metin}`, deger: k.basari })) },
      { t: 'cubuk', baslik: 'Soru bazında başarı', esik: s.basariSiniri, ogeler: r.sorular.map(q => ({ etiket: `${q.no}. soru (${q.puan} puan) ${q.kazanimlar.map(k => kNo.get(k)).join(', ')}`, deger: q.basari })) },
      { t: 'tablo', basliklar: ['Kod', 'KAZANIM', 'SORULAR', 'BAŞARI'], genislikler: [8, 62, 15, 15], satirlar: r.kazanimlar.map(k => [kNo.get(k.id) ?? '', k.metin, k.sorular.join(', '), { metin: `%${f1(k.basari)}`, hiza: 'orta', kalin: k.basari < s.basariSiniri }]) },
      { t: 'sayfaSonu' },
      { t: 'paragraf', metin: 'ÖĞRENCİ PUANLARI', kalin: true, hiza: 'sol' },
      { t: 'tablo', kucuk: true, basliklar: ['S.No', 'No', 'Adı Soyadı', ...s.sorular.map((q, i) => `${i + 1}\n(${q.puan})`), 'Top.'], genislikler: [5, 7, 100 - 5 - 7 - 7 - genislikNot * s.sorular.length, ...s.sorular.map(() => genislikNot), 7], satirlar },
      { t: 'paragraf', metin: `G: sınava girmedi. Kazanımlar ${s.basariSiniri} puanın altında kalan başarı oranında koyu gösterilmiştir.`, boyut: 'kucuk' },
      { t: 'imza', kisiler: [{ ad: p.adSoyad, gorev: `${s.dersAdi} Öğretmeni` }, { ust: 'UYGUNDUR', ad: p.mudurAdi, gorev: 'Okul Müdürü' }] }
    ]
  };
}

/* ---------------- Excel: şablon, içe aktarma, rapor ---------------- */
export async function notSablonu(s: Sinav): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Notlar');
  ws.addRow(['No', 'Adı Soyadı', ...s.sorular.map((q, i) => `S${i + 1} (${q.puan})`), 'Girmedi (X)']);
  for (const o of s.ogrenciler) ws.addRow([o.no, o.ad, ...s.sorular.map((_, i) => s.puanlar[o.id]?.[i] ?? null), o.girmedi ? 'X' : null]);
  ws.getRow(1).font = { bold: true };
  ws.columns.forEach((c, i) => { c.width = i === 1 ? 30 : 10; });
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 1 }];
  // Her puan hücresine 0 ile sorunun puanı arasında değer kuralı
  s.sorular.forEach((q, i) => {
    for (let r = 2; r <= s.ogrenciler.length + 60; r++) {
      ws.getCell(r, i + 3).dataValidation = { type: 'decimal', allowBlank: true, operator: 'between', formulae: [0, q.puan], showErrorMessage: true, errorTitle: 'Geçersiz puan', error: `Bu soru en fazla ${q.puan} puan.` };
    }
  });
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export interface IceAktarSonucu { ogrenciler: Sinav['ogrenciler']; puanlar: Sinav['puanlar']; eslesen: number; yeni: number; hatali: number }

/** Doldurulmuş şablonu okur; öğrenciler numaraya, numara yoksa ada göre eşleşir, listede olmayanlar eklenir. */
export async function notIceAktar(dosya: File, s: Sinav): Promise<IceAktarSonucu> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await dosya.arrayBuffer());
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('Dosyada çalışma sayfası yok.');
  const ogrenciler = [...s.ogrenciler];
  const puanlar = { ...s.puanlar };
  let eslesen = 0, yeni = 0, hatali = 0;
  const hucre = (v: unknown) => (v && typeof v === 'object' && 'result' in v ? (v as { result: unknown }).result : v);
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const no = String(hucre(row.getCell(1).value) ?? '').trim();
    const ad = String(hucre(row.getCell(2).value) ?? '').trim();
    if (!no && !ad) return;
    let o = ogrenciler.find(x => (no && x.no === no) || (!no && x.ad.toLocaleLowerCase('tr-TR') === ad.toLocaleLowerCase('tr-TR')));
    if (o) eslesen++; else { o = { id: Math.random().toString(36).slice(2, 9), no, ad: ad || no, girmedi: false }; ogrenciler.push(o); yeni++; }
    const p = s.sorular.map((q, i) => {
      const v = hucre(row.getCell(i + 3).value);
      if (v === null || v === undefined || v === '') return null;
      const sayi = Number(String(v).replace(',', '.'));
      if (Number.isNaN(sayi) || sayi < 0 || sayi > q.puan) { hatali++; return null; }
      return sayi;
    });
    const girmedi = String(hucre(row.getCell(s.sorular.length + 3).value) ?? '').trim() !== '';
    const idx = ogrenciler.findIndex(x => x.id === o!.id);
    ogrenciler[idx] = { ...o, girmedi };
    puanlar[o.id] = p;
  });
  return { ogrenciler, puanlar, eslesen, yeni, hatali };
}

export async function raporExcel(s: Sinav, r: Rapor): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'EvrakMasası';
  const kNo = new Map(s.kazanimlar.map((k, i) => [k.id, `K${i + 1}`]));
  const kalin = (ws: import('exceljs').Worksheet) => { ws.getRow(1).font = { bold: true }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } }; };

  const ozet = wb.addWorksheet('Özet');
  ozet.columns = [{ width: 28 }, { width: 40 }];
  [['Sınav', s.ad], ['Ders', s.dersAdi], ['Sınıf', `${s.sinif}${s.sube ? '/' + s.sube : ''}`], ['Eğitim yılı', s.egitimYili], ['Sınava giren', `${r.katilan} / ${s.ogrenciler.length}`],
    ['Ortalama', Number(r.ortalama.toFixed(2))], ['En yüksek', r.enYuksek], ['En düşük', r.enDusuk], ['Standart sapma', Number(r.standartSapma.toFixed(2))], [`Başarılı (≥ ${s.basariSiniri})`, r.basarili]]
    .forEach(x => ozet.addRow(x));
  ozet.getColumn(1).font = { bold: true };

  const not = wb.addWorksheet('Notlar');
  not.addRow(['No', 'Adı Soyadı', ...s.sorular.map((q, i) => `S${i + 1} (${q.puan})`), 'Toplam', 'Durum']);
  for (const o of r.ogrenciToplam) not.addRow([o.no, o.ad, ...s.sorular.map((_, i) => (o.girmedi ? null : s.puanlar[o.id]?.[i] ?? null)), o.toplam, o.girmedi ? 'Girmedi' : (o.toplam ?? 0) >= s.basariSiniri ? 'Başarılı' : 'Başarısız']);
  not.columns.forEach((c, i) => { c.width = i === 1 ? 30 : 10; });
  kalin(not);

  const soru = wb.addWorksheet('Soru analizi');
  soru.addRow(['Soru', 'Puan', 'Ortalama', 'Başarı %', 'Kazanımlar']);
  r.sorular.forEach(q => soru.addRow([q.no, q.puan, Number(q.ortalama.toFixed(2)), Number(q.basari.toFixed(1)), q.kazanimlar.map(k => kNo.get(k)).join(', ')]));
  soru.columns = [{ width: 8 }, { width: 8 }, { width: 10 }, { width: 10 }, { width: 30 }];
  kalin(soru);

  const kaz = wb.addWorksheet('Kazanım analizi');
  kaz.addRow(['Kod', 'Kazanım', 'Sorular', 'Başarı %']);
  r.kazanimlar.forEach(k => kaz.addRow([kNo.get(k.id), k.metin, k.sorular.join(', '), Number(k.basari.toFixed(1))]));
  kaz.columns = [{ width: 8 }, { width: 70 }, { width: 14 }, { width: 10 }];
  kaz.getColumn(2).alignment = { wrapText: true };
  kalin(kaz);
  for (const [ws, kol] of [[soru, 'D'], [kaz, 'D']] as const) {
    const son = ws.rowCount;
    if (son > 1) ws.addConditionalFormatting({ ref: `${kol}2:${kol}${son}`, rules: [{ type: 'dataBar', priority: 1, minLength: 0, maxLength: 100, cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: 100 }], color: { argb: 'FF1E3A8A' } } as never] });
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
