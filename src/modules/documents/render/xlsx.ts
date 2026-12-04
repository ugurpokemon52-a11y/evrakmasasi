import ExcelJS from 'exceljs';
import { bilgiTablosu, cubukTablosu, hucreNesnesi, type Belge, type Blok } from '../model';

const INCE = { style: 'thin' as const, color: { argb: 'FF000000' } };
const KENAR = { top: INCE, left: INCE, bottom: INCE, right: INCE };

/** Belgeyi tek sayfalık Excel çalışma kitabına çevirir; tablolar gerçek hücre olarak yazılır. */
export async function xlsxUret(belge: Belge): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'EvrakMasası';
  const ws = wb.addWorksheet('Belge', {
    pageSetup: { paperSize: 9, orientation: belge.yatay ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } }
  });

  // Sütun sayısı: en geniş tablo
  const tablolar = belge.bloklar.flatMap(b => (b.t === 'tablo' ? [b] : b.t === 'bilgi' ? [bilgiTablosu(b)] : b.t === 'cubuk' ? [cubukTablosu(b)] : []));
  const sutun = Math.max(4, ...tablolar.map(t => t.genislikler?.length ?? t.basliklar?.length ?? 4));
  const enGenis = tablolar.find(t => (t.genislikler?.length ?? t.basliklar?.length) === sutun);
  const toplamKarakter = belge.yatay ? 190 : 120;
  ws.columns = Array.from({ length: sutun }, (_, i) => ({ width: Math.max(6, ((enGenis?.genislikler?.[i] ?? 100 / sutun) / 100) * toplamKarakter) }));

  let r = 1;
  const birlesikSatir = (metin: string, o: { kalin?: boolean; boyut?: number; hiza?: 'left' | 'center' | 'right' | 'justify' } = {}) => {
    ws.mergeCells(r, 1, r, sutun);
    const c = ws.getCell(r, 1);
    c.value = metin;
    c.font = { name: 'Times New Roman', size: o.boyut ?? 11, bold: o.kalin };
    c.alignment = { horizontal: o.hiza ?? 'left', vertical: 'top', wrapText: true };
    const satirSayisi = metin.split('\n').reduce((a, s) => a + Math.max(1, Math.ceil(s.length / (toplamKarakter * 1.1))), 0);
    ws.getRow(r).height = Math.max(16, satirSayisi * 15);
    r++;
  };

  const tablo = (b: Extract<Blok, { t: 'tablo' }>) => {
    const yaz = (hucreler: ReturnType<typeof hucreNesnesi>[], baslik: boolean) => {
      let c = 1; let enUzun = 1;
      for (const h of hucreler) {
        const span = Math.min(h.birlestir ?? 1, sutun - c + 1);
        if (span > 1) ws.mergeCells(r, c, r, c + span - 1);
        const cell = ws.getCell(r, c);
        cell.value = h.metin;
        cell.font = { name: 'Times New Roman', size: b.kucuk ? 9 : 10, bold: baslik || h.kalin };
        cell.alignment = { horizontal: baslik || h.hiza === 'orta' ? 'center' : 'left', vertical: 'top', wrapText: true };
        if (baslik || h.dolgu) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } };
        for (let k = c; k < c + span; k++) ws.getCell(r, k).border = KENAR;
        const gen = (ws.getColumn(c).width ?? 10) * span;
        enUzun = Math.max(enUzun, h.metin.split('\n').reduce((a, s) => a + Math.max(1, Math.ceil(s.length / (gen * 1.15))), 0));
        c += span;
      }
      ws.getRow(r).height = Math.max(15, enUzun * 13);
      r++;
    };
    if (b.basliklar) yaz(b.basliklar.map(x => ({ metin: x })), true);
    for (const s of b.satirlar) yaz(s.map(hucreNesnesi), false);
    r++;
  };

  for (const b of belge.bloklar) {
    switch (b.t) {
      case 'baslik': birlesikSatir(b.metin, { kalin: true, boyut: b.seviye === 2 ? 11 : 12, hiza: 'center' }); break;
      case 'paragraf': birlesikSatir(b.metin, { kalin: b.kalin, hiza: b.hiza === 'orta' ? 'center' : b.hiza === 'sag' ? 'right' : 'left' }); break;
      case 'tablo': tablo(b); break;
      case 'bilgi': tablo(bilgiTablosu(b)); break;
      case 'cubuk': tablo(cubukTablosu(b)); break;
      case 'liste': b.maddeler.forEach((m, i) => birlesikSatir((b.numarali ? `${i + 1}. ` : '• ') + m)); break;
      case 'imza': {
        r++;
        const w = Math.floor(sutun / b.kisiler.length) || 1;
        b.kisiler.forEach((k, i) => {
          const c1 = i * w + 1, c2 = i === b.kisiler.length - 1 ? sutun : c1 + w - 1;
          if (c2 > c1) ws.mergeCells(r, c1, r + 3, c2);
          const c = ws.getCell(r, c1);
          c.value = [k.ust, '', k.ad, k.gorev].filter(x => x !== undefined).join('\n');
          c.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
          c.font = { name: 'Times New Roman', size: 11 };
        });
        r += 5; break;
      }
      case 'onay': {
        const c1 = Math.max(1, sutun - Math.max(1, Math.round(sutun * 0.4)) + 1);
        ws.mergeCells(r, c1, r + 4, sutun);
        const c = ws.getCell(r, c1);
        c.value = `UYGUNDUR\n${b.tarih || '…/…/……'}\n\n${b.mudur}\nOkul Müdürü`;
        c.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
        c.font = { name: 'Times New Roman', size: 11 };
        r += 6; break;
      }
      case 'bosluk': r++; break;
      case 'sayfaSonu': ws.getRow(r).addPageBreak(); r++; break;
    }
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
