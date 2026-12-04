import { jsPDF } from 'jspdf';
import autoTable, { type CellDef, type RowInput } from 'jspdf-autotable';
import { bilgiTablosu, hucreNesnesi, type Belge, type Blok, type Hiza } from '../model';

let fontlar: Promise<[string, string]> | null = null;

async function base64(url: string): Promise<string> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('PDF yazı tipi yüklenemedi');
  const b = new Uint8Array(await r.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Türkçe karakterler için Liberation Serif (Times New Roman ölçülerinde) gömülür. */
function fontYukle() {
  fontlar ??= Promise.all([base64('/fonts/LiberationSerif-Regular.ttf'), base64('/fonts/LiberationSerif-Bold.ttf')]);
  return fontlar;
}

const HIZA: Record<Hiza, 'left' | 'center' | 'right' | 'justify'> = { sol: 'left', orta: 'center', sag: 'right', iki: 'justify' };
const F = 'LibSerif';

export async function pdfUret(belge: Belge): Promise<Blob> {
  const [normal, kalin] = await fontYukle();
  const doc = new jsPDF({ orientation: belge.yatay ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  doc.addFileToVFS('LibSerif-Regular.ttf', normal);
  doc.addFont('LibSerif-Regular.ttf', F, 'normal');
  doc.addFileToVFS('LibSerif-Bold.ttf', kalin);
  doc.addFont('LibSerif-Bold.ttf', F, 'bold');
  doc.setProperties({ title: belge.baslik, creator: 'EvrakMasası' });

  const kenar = belge.yatay ? 10 : 15;
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const genislik = W - kenar * 2;
  let y = kenar;

  const yer = (h: number) => { if (y + h > H - kenar) { doc.addPage(); y = kenar; } };
  const yaz = (metin: string, o: { kalin?: boolean; boyut?: number; hiza?: Hiza; girinti?: boolean } = {}) => {
    const boyut = o.boyut ?? 11;
    doc.setFont(F, o.kalin ? 'bold' : 'normal').setFontSize(boyut);
    const satirH = boyut * 0.42;
    const parcalar = metin.split('\n');
    for (const p of parcalar) {
      const sat = doc.splitTextToSize(p || ' ', genislik - (o.girinti ? 10 : 0)) as string[];
      sat.forEach((s, i) => {
        yer(satirH);
        const h = o.hiza ?? 'sol';
        const x = h === 'orta' ? W / 2 : h === 'sag' ? W - kenar : kenar + (o.girinti && i === 0 ? 10 : 0);
        const sonSatir = i === sat.length - 1;
        doc.text(s, x, y + satirH * 0.8, { align: h === 'iki' && !sonSatir ? 'justify' : h === 'iki' ? 'left' : HIZA[h], maxWidth: genislik - (o.girinti && i === 0 ? 10 : 0) });
        y += satirH;
      });
    }
    y += 1.5;
  };

  const tablo = (b: Extract<Blok, { t: 'tablo' }>) => {
    const boyut = b.kucuk ? 7.5 : 9.5;
    const hucre = (x: ReturnType<typeof hucreNesnesi>, baslik = false): CellDef => ({
      content: x.metin, colSpan: x.birlestir,
      styles: { fontStyle: baslik || x.kalin ? 'bold' : 'normal', fillColor: baslik || x.dolgu ? [230, 230, 230] : false, halign: HIZA[x.hiza ?? (baslik ? 'orta' : 'sol')] === 'justify' ? 'left' : HIZA[x.hiza ?? (baslik ? 'orta' : 'sol')] as 'left' }
    });
    const sutun = b.genislikler?.length ?? b.basliklar?.length ?? Math.max(...b.satirlar.map(s => s.reduce((a, h) => a + (hucreNesnesi(h).birlestir ?? 1), 0)));
    const gen = b.genislikler ?? Array(sutun).fill(100 / sutun);
    autoTable(doc, {
      startY: y,
      margin: { left: kenar, right: kenar, top: kenar, bottom: kenar },
      head: b.basliklar ? [b.basliklar.map(x => hucre({ metin: x }, true))] : undefined,
      body: b.satirlar.map(s => s.map(h => hucre(hucreNesnesi(h)))) as RowInput[],
      theme: 'grid',
      styles: { font: F, fontSize: boyut, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 1.2, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: 'bold', valign: 'middle' },
      columnStyles: Object.fromEntries(gen.map((g, i) => [i, { cellWidth: (genislik * g) / 100 }])),
      rowPageBreak: 'avoid'
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;
  };

  for (const b of belge.bloklar) {
    switch (b.t) {
      case 'baslik': yaz(b.metin, { kalin: true, boyut: b.seviye === 2 ? 11.5 : 12.5, hiza: 'orta' }); if (b.seviye === 2) y += 2; break;
      case 'paragraf': yaz(b.metin, { kalin: b.kalin, hiza: b.hiza ?? 'iki', girinti: b.girinti, boyut: b.boyut === 'kucuk' ? 9 : 11 }); break;
      case 'tablo': tablo(b); break;
      case 'bilgi': tablo(bilgiTablosu(b)); break;
      case 'liste': b.maddeler.forEach((m, i) => yaz((b.numarali ? `${i + 1}. ` : '• ') + m)); break;
      case 'imza': {
        yer(30); y += 8;
        const w = genislik / b.kisiler.length;
        doc.setFont(F, 'normal').setFontSize(11);
        b.kisiler.forEach((k, i) => {
          const x = kenar + w * i + w / 2;
          if (k.ust) doc.text(k.ust, x, y, { align: 'center', maxWidth: w - 4 });
          doc.text(k.ad || '', x, y + 14, { align: 'center', maxWidth: w - 4 });
          if (k.gorev) doc.text(k.gorev, x, y + 19, { align: 'center', maxWidth: w - 4 });
        });
        y += 26; break;
      }
      case 'onay': {
        yer(32); y += 6;
        const x = kenar + genislik * 0.8;
        doc.setFont(F, 'bold').setFontSize(11).text('UYGUNDUR', x, y, { align: 'center' });
        doc.setFont(F, 'normal').text(b.tarih || '…/…/……', x, y + 5, { align: 'center' });
        doc.text(b.mudur, x, y + 19, { align: 'center' });
        doc.text('Okul Müdürü', x, y + 24, { align: 'center' });
        y += 30; break;
      }
      case 'cubuk': {
        const satirH = 6.5, etiketW = genislik * 0.45, cubukW = genislik * 0.45;
        if (b.baslik) yaz(b.baslik, { kalin: true });
        for (const o of b.ogeler) {
          yer(satirH);
          doc.setFont(F, 'normal').setFontSize(8.5);
          const et = (doc.splitTextToSize(o.etiket, etiketW - 2) as string[])[0];
          doc.text(et, kenar, y + 4.2);
          const x0 = kenar + etiketW;
          doc.setFillColor(235, 238, 245).rect(x0, y + 1, cubukW, satirH - 2, 'F');
          const renk: [number, number, number] = o.deger >= (b.esik ?? 50) ? [30, 58, 138] : [234, 88, 12];
          doc.setFillColor(...renk).rect(x0, y + 1, (cubukW * Math.max(0, Math.min(100, o.deger))) / 100, satirH - 2, 'F');
          doc.setTextColor(0).text(`%${o.deger.toFixed(1)}`, x0 + cubukW + 2, y + 4.2);
          y += satirH;
        }
        y += 3; break;
      }
      case 'bosluk': y += 4; break;
      case 'sayfaSonu': doc.addPage(); y = kenar; break;
    }
  }
  return doc.output('blob');
}
