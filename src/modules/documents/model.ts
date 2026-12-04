/**
 * Biçimden bağımsız belge modeli. Plan ve evrak şablonları bu modeli üretir;
 * Word (docx), PDF (jspdf) ve Excel (exceljs) çiziciler aynı modeli kullanır.
 */
export type Hiza = 'sol' | 'orta' | 'sag' | 'iki';

export interface HucreNesnesi {
  metin: string;
  kalin?: boolean;
  /** Yatayda birleştirilecek sütun sayısı */
  birlestir?: number;
  /** Gri zemin (başlık/tatil satırı) */
  dolgu?: boolean;
  hiza?: Hiza;
}
export type Hucre = string | HucreNesnesi;

export interface Kisi { ust?: string; ad: string; gorev?: string }

export type Blok =
  | { t: 'baslik'; metin: string; seviye?: 1 | 2 }
  | { t: 'paragraf'; metin: string; kalin?: boolean; hiza?: Hiza; girinti?: boolean; boyut?: 'kucuk' | 'normal' }
  | { t: 'tablo'; basliklar?: string[]; satirlar: Hucre[][]; genislikler?: number[]; kucuk?: boolean; ad?: string }
  | { t: 'bilgi'; satirlar: [string, string][]; ikiSutun?: boolean }
  | { t: 'liste'; maddeler: string[]; numarali?: boolean }
  | { t: 'imza'; kisiler: Kisi[] }
  | { t: 'onay'; mudur: string; tarih?: string }
  /** Yatay çubuk grafik; değerler yüzde (0-100) */
  | { t: 'cubuk'; baslik?: string; ogeler: { etiket: string; deger: number }[]; esik?: number }
  | { t: 'bosluk' }
  | { t: 'sayfaSonu' };

export interface Belge {
  /** Dosya adı ve belge özelliği için başlık */
  baslik: string;
  yatay?: boolean;
  bloklar: Blok[];
}

export type Bicim = 'docx' | 'pdf' | 'xlsx';

export const BICIM_BILGI: Record<Bicim, { ad: string; uzanti: string; mime: string }> = {
  docx: { ad: 'Word', uzanti: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  pdf: { ad: 'PDF', uzanti: 'pdf', mime: 'application/pdf' },
  xlsx: { ad: 'Excel', uzanti: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
};

export const hucreMetni = (h: Hucre) => (typeof h === 'string' ? h : h.metin);
export const hucreNesnesi = (h: Hucre): HucreNesnesi => (typeof h === 'string' ? { metin: h } : h);

/** Bilgi bloğunu tabloya çevirir (iki sütunlu düzende 4 hücre/satır). */
export function bilgiTablosu(b: Extract<Blok, { t: 'bilgi' }>): Extract<Blok, { t: 'tablo' }> {
  const satirlar: Hucre[][] = [];
  if (b.ikiSutun) {
    for (let i = 0; i < b.satirlar.length; i += 2) {
      const [a, c] = [b.satirlar[i], b.satirlar[i + 1]];
      satirlar.push([{ metin: a[0], kalin: true }, a[1], { metin: c?.[0] ?? '', kalin: true }, c?.[1] ?? '']);
    }
    return { t: 'tablo', satirlar, genislikler: [20, 30, 20, 30] };
  }
  for (const [k, v] of b.satirlar) satirlar.push([{ metin: k, kalin: true }, v]);
  return { t: 'tablo', satirlar, genislikler: [30, 70] };
}

/** Türkçe karakterleri koruyarak dosya adı üretir. */
export function dosyaAdi(baslik: string): string {
  return baslik.replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'belge';
}

/** Çubuk grafiği tablo olarak gösterir (Word/Excel için). */
export function cubukTablosu(b: Extract<Blok, { t: 'cubuk' }>): Extract<Blok, { t: 'tablo' }> {
  return {
    t: 'tablo', basliklar: [b.baslik ?? 'Öğe', 'Başarı', ''], genislikler: [50, 12, 38],
    satirlar: b.ogeler.map(o => [o.etiket, { metin: `%${o.deger.toFixed(1)}`, hiza: 'orta' }, '█'.repeat(Math.max(0, Math.round(o.deger / 5)))])
  };
}
