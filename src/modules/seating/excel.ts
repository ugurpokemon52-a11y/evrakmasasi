import ExcelJS from 'exceljs';
import { buyukHarfTR } from '@/lib/format';
import { koltukAdi, koltuklar } from './duzen';
import type { OturmaPlani } from './types';

const INCE = { style: 'thin' as const, color: { argb: 'FF000000' } };
const KALIN = { style: 'medium' as const, color: { argb: 'FF1E3A8A' } };

/** 1. sayfa: tek sayfalık sınıf krokisi. 2. sayfa: alfabetik oturma listesi. */
export async function oturmaExcel(p: OturmaPlani, ust: { okul: string; ogretmen: string }): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'EvrakMasası';
  const ogr = new Map(p.ogrenciler.map(o => [o.id, o]));
  const maxKisi = Math.max(1, ...p.siralar.map(s => s.kisi));
  const kenarSol = 2, kenarUst = 5;
  const sutunSayisi = p.genislik * (maxKisi + 1) + 3;

  const ws = wb.addWorksheet('Kroki', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } } });
  ws.columns = Array.from({ length: sutunSayisi }, (_, i) => ({ width: i === 0 || i === sutunSayisi - 1 ? 6 : (i - 1) % (maxKisi + 1) === maxKisi ? 3 : 15 }));

  const birlesik = (r: number, c1: number, c2: number, metin: string, o: { kalin?: boolean; boyut?: number; dolgu?: string } = {}) => {
    if (c2 > c1) ws.mergeCells(r, c1, r, c2);
    const c = ws.getCell(r, c1);
    c.value = metin; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.font = { name: 'Calibri', size: o.boyut ?? 11, bold: o.kalin };
    if (o.dolgu) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: o.dolgu } };
  };
  birlesik(1, 1, sutunSayisi, buyukHarfTR(`${ust.okul} ${p.sinif} SINIFI OTURMA PLANI`), { kalin: true, boyut: 14 });
  ws.getRow(1).height = 24;
  // Tahta ve öğretmen masası
  const tahtaBas = Math.floor(sutunSayisi * 0.25), tahtaBit = Math.floor(sutunSayisi * 0.75);
  birlesik(3, tahtaBas, tahtaBit, 'YAZI TAHTASI', { kalin: true, dolgu: 'FF1E3A8A' });
  ws.getCell(3, tahtaBas).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  const masaC1 = p.esyalar.ogretmenMasasi === 'sol' ? kenarSol : kenarSol + (p.genislik - 1) * (maxKisi + 1);
  birlesik(4, masaC1, masaC1 + Math.max(1, maxKisi) - 1, 'ÖĞRETMEN MASASI', { kalin: true, dolgu: 'FFFFEDD5', boyut: 9 });
  ws.getRow(4).height = 22;
  ws.getRow(3).height = 30;

  // Sıralar
  for (const s of p.siralar) {
    const r = kenarUst + s.y * 2;
    const c0 = kenarSol + s.x * (maxKisi + 1);
    for (let i = 0; i < s.kisi; i++) {
      const o = ogr.get(p.yerlesim[`${s.id}-${i}`] ?? '');
      const c = ws.getCell(r, c0 + i);
      c.value = o ? `${o.no ? o.no + '\n' : ''}${o.ad}` : '';
      c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      c.font = { name: 'Calibri', size: 10, bold: !!o?.sabit };
      c.border = { top: KALIN, bottom: KALIN, left: i === 0 ? KALIN : INCE, right: i === s.kisi - 1 ? KALIN : INCE };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: o ? (o.cinsiyet === 'K' ? 'FFFCE7F3' : o.cinsiyet === 'E' ? 'FFE0F2FE' : 'FFF8FAFC') : 'FFFFFFFF' } };
    }
    ws.getRow(r).height = 40;
  }
  const sonSatir = kenarUst + p.derinlik * 2;
  // Kapı ve pencere
  const kapiR = p.esyalar.kapi.konum === 'on' ? 3 : sonSatir;
  const kapiC = p.esyalar.kapi.kenar === 'sol' ? 1 : sutunSayisi;
  birlesik(kapiR, kapiC, kapiC, 'KAPI', { kalin: true, dolgu: 'FFE2E8F0', boyut: 7 });
  if (p.esyalar.pencere !== 'yok') {
    const pc = p.esyalar.pencere === 'sol' ? 1 : sutunSayisi;
    ws.mergeCells(kenarUst, pc, Math.max(kenarUst, sonSatir - 2), pc);
    const c = ws.getCell(kenarUst, pc);
    c.value = 'P\nE\nN\nC\nE\nR\nE'; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.font = { size: 8, bold: true, color: { argb: 'FF0369A1' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  }
  birlesik(sonSatir + 1, 1, sutunSayisi, `Sınıf öğretmeni: ${ust.ogretmen}`, { boyut: 10 });

  // Liste
  const ls = wb.addWorksheet('Liste', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ls.columns = [{ header: 'S.No', width: 6 }, { header: 'Okul No', width: 10 }, { header: 'Adı Soyadı', width: 32 }, { header: 'Oturduğu yer', width: 34 }];
  const yerler = new Map(Object.entries(p.yerlesim).map(([k, o]) => [o, k]));
  [...p.ogrenciler].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).forEach((o, i) => {
    const k = yerler.get(o.id);
    ls.addRow([i + 1, o.no, o.ad, k ? koltukAdi(p, k) + (o.sabit ? ' (sabit)' : '') : 'Yerleşmedi']);
  });
  ls.getRow(1).font = { bold: true };
  ls.eachRow(r => r.eachCell(c => { c.border = { top: INCE, bottom: INCE, left: INCE, right: INCE }; }));
  ls.getRow(1).eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } }; });
  void koltuklar;

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
