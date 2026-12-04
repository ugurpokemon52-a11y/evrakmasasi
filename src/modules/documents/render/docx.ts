import {
  AlignmentType, BorderStyle, Document, PageBreak, PageOrientation, Packer, Paragraph, ShadingType, Table, TableCell,
  TableRow, TextRun, WidthType, type IBorderOptions
} from 'docx';
import { bilgiTablosu, cubukTablosu, hucreNesnesi, type Belge, type Blok, type Hiza, type Kisi } from '../model';

const FONT = 'Times New Roman';
const HIZA: Record<Hiza, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  sol: AlignmentType.LEFT, orta: AlignmentType.CENTER, sag: AlignmentType.RIGHT, iki: AlignmentType.JUSTIFIED
};
const CIZGI: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const YOK: IBorderOptions = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const kenar = (b: IBorderOptions) => ({ top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b });

/** Metindeki satır sonlarını korur. */
function satirlar(metin: string, o: { kalin?: boolean; boyut: number }) {
  return metin.split('\n').map((s, i) => new TextRun({ text: s, bold: o.kalin, size: o.boyut, font: FONT, break: i ? 1 : 0 }));
}

function paragraf(metin: string, o: { kalin?: boolean; hiza?: Hiza; boyut?: number; girinti?: boolean; sonra?: number } = {}) {
  return new Paragraph({
    alignment: HIZA[o.hiza ?? 'sol'],
    spacing: { after: o.sonra ?? 80, line: 276 },
    indent: o.girinti ? { firstLine: 567 } : undefined,
    children: satirlar(metin, { kalin: o.kalin, boyut: o.boyut ?? 22 })
  });
}

function tablo(b: Extract<Blok, { t: 'tablo' }>) {
  const boyut = b.kucuk ? 16 : 20;
  const sutun = Math.max(b.basliklar?.length ?? 0, ...b.satirlar.map(s => s.reduce((a, h) => a + (hucreNesnesi(h).birlestir ?? 1), 0)));
  const gen = b.genislikler ?? Array(sutun).fill(100 / sutun);
  const hucre = (h: ReturnType<typeof hucreNesnesi>, i: number, baslik: boolean) => {
    const span = h.birlestir ?? 1;
    const w = gen.slice(i, i + span).reduce((a, x) => a + x, 0);
    return new TableCell({
      columnSpan: span > 1 ? span : undefined,
      width: { size: w, type: WidthType.PERCENTAGE },
      shading: baslik || h.dolgu ? { type: ShadingType.CLEAR, color: 'auto', fill: 'E6E6E6' } : undefined,
      margins: { top: 40, bottom: 40, left: 70, right: 70 },
      children: [new Paragraph({
        alignment: HIZA[h.hiza ?? (baslik ? 'orta' : 'sol')],
        children: satirlar(h.metin, { kalin: baslik || h.kalin, boyut })
      })]
    });
  };
  const rows: TableRow[] = [];
  if (b.basliklar) rows.push(new TableRow({ tableHeader: true, cantSplit: true, children: b.basliklar.map((x, i) => hucre({ metin: x }, i, true)) }));
  for (const s of b.satirlar) {
    let i = 0;
    rows.push(new TableRow({ cantSplit: true, children: s.map(h => { const n = hucreNesnesi(h); const c = hucre(n, i, false); i += n.birlestir ?? 1; return c; }) }));
  }
  return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: kenar(CIZGI), rows }), paragraf('', { sonra: 60 })];
}

function imza(kisiler: Kisi[]) {
  const w = 100 / kisiler.length;
  return [paragraf('', { sonra: 200 }), new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: kenar(YOK),
    rows: [new TableRow({
      children: kisiler.map(k => new TableCell({
        width: { size: w, type: WidthType.PERCENTAGE }, borders: kenar(YOK),
        children: [
          ...(k.ust ? [paragraf(k.ust, { hiza: 'orta', sonra: 400 })] : [paragraf('', { sonra: 400 })]),
          paragraf(k.ad || ' ', { hiza: 'orta', sonra: 0 }),
          paragraf(k.gorev ?? '', { hiza: 'orta', sonra: 0 })
        ]
      }))
    })]
  })];
}

function blok(b: Blok): (Paragraph | Table)[] {
  switch (b.t) {
    case 'baslik': return [paragraf(b.metin, { kalin: true, hiza: 'orta', boyut: b.seviye === 2 ? 22 : 24, sonra: b.seviye === 2 ? 160 : 60 })];
    case 'paragraf': return [paragraf(b.metin, { kalin: b.kalin, hiza: b.hiza ?? 'iki', girinti: b.girinti, boyut: b.boyut === 'kucuk' ? 18 : 22 })];
    case 'tablo': return tablo(b);
    case 'bilgi': return tablo(bilgiTablosu(b));
    case 'cubuk': return tablo(cubukTablosu(b));
    case 'liste': return b.maddeler.map((m, i) => new Paragraph({
      spacing: { after: 40 }, indent: { left: 400, hanging: 300 },
      children: [new TextRun({ text: (b.numarali ? `${i + 1}. ` : '• ') + m, size: 22, font: FONT })]
    }));
    case 'imza': return imza(b.kisiler);
    case 'onay': return [new Table({
      width: { size: 100, type: WidthType.PERCENTAGE }, borders: kenar(YOK),
      rows: [new TableRow({ children: [
        new TableCell({ width: { size: 60, type: WidthType.PERCENTAGE }, borders: kenar(YOK), children: [paragraf('')] }),
        new TableCell({ width: { size: 40, type: WidthType.PERCENTAGE }, borders: kenar(YOK), children: [
          paragraf('UYGUNDUR', { hiza: 'orta', sonra: 0, kalin: true }), paragraf(b.tarih || '…/…/……', { hiza: 'orta', sonra: 400 }),
          paragraf(b.mudur, { hiza: 'orta', sonra: 0 }), paragraf('Okul Müdürü', { hiza: 'orta', sonra: 0 })
        ] })
      ] })]
    })];
    case 'bosluk': return [paragraf('', { sonra: 120 })];
    case 'sayfaSonu': return [new Paragraph({ children: [new PageBreak()] })];
  }
}

export async function docxUret(belge: Belge): Promise<Blob> {
  const kenarBosluk = belge.yatay ? 567 : 851;
  const doc = new Document({
    creator: 'EvrakMasası', title: belge.baslik,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: {
        page: {
          size: { orientation: belge.yatay ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT, width: 11906, height: 16838 },
          margin: { top: kenarBosluk, bottom: kenarBosluk, left: kenarBosluk, right: kenarBosluk }
        }
      },
      children: belge.bloklar.flatMap(blok)
    }]
  });
  return Packer.toBlob(doc);
}
