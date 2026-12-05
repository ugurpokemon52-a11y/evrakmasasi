import type { KullaniciProfili } from '@/types/kullanici';
import type { Belge, Bicim, Kisi } from '../model';
import { buyukHarfTR, egitimYili, isoGun } from '@/lib/format';

export type Satir = Record<string, string>;
export type Veri = Record<string, string | Satir[]>;

export interface AltAlan { ad: string; etiket: string; tip?: 'metin' | 'uzunMetin' | 'tarih' | 'secim'; secenekler?: string[] }

export type Alan =
  | { tip: 'metin' | 'uzunMetin' | 'tarih' | 'sayi'; ad: string; etiket: string; ipucu?: string; zorunlu?: boolean; yarim?: boolean }
  | { tip: 'secim'; ad: string; etiket: string; secenekler: string[]; yarim?: boolean; ipucu?: string }
  | { tip: 'liste'; ad: string; etiket: string; alanlar: AltAlan[]; ekleMetni?: string; ipucu?: string }
  | { tip: 'maddeler'; ad: string; etiket: string; ipucu?: string }
  | { tip: 'bolum'; etiket: string; ipucu?: string };

export interface Sablon {
  id: string;
  ad: string;
  aciklama: string;
  kategori: 'Toplantı' | 'Dilekçe' | 'Tutanak' | 'Özel eğitim' | 'Kulüp ve etkinlik' | 'Rehberlik' | 'Planlama';
  bicimler: Bicim[];
  alanlar: Alan[];
  varsayilan: (p: KullaniciProfili) => Veri;
  baslik: (v: Veri, p: KullaniciProfili) => string;
  belge: (v: Veri, p: KullaniciProfili) => Belge;
  /** Seçim alanı değişince bazı alanları yeniden doldurmak için (ör. zümre dönemine göre gündem) */
  secimDegisince?: Record<string, (v: Veri, p: KullaniciProfili) => Partial<Veri>>;
}

/* ---------- şablonların ortak yardımcıları ---------- */
export const m = (v: Veri, ad: string) => (typeof v[ad] === 'string' ? (v[ad] as string) : '');
export const l = (v: Veri, ad: string) => (Array.isArray(v[ad]) ? (v[ad] as Satir[]) : []);
export const maddeler = (v: Veri, ad: string) => m(v, ad).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
export const bugun = () => isoGun();
export const yil = () => egitimYili();
export const okulUst = (p: KullaniciProfili) => buyukHarfTR(`${p.ilce} ${p.okulAdi}`.trim());
export const satirlarG = (dizi: [string, string][]): Satir[] => dizi.map(([madde, gorusme]) => ({ madde, gorusme }));

/** Katılımcı listesini üçerli imza satırlarına böler. */
export function imzaGruplari(kisiler: Kisi[], grup = 3) {
  const out: Kisi[][] = [];
  for (let i = 0; i < kisiler.length; i += grup) out.push(kisiler.slice(i, i + grup));
  return out.map(k => ({ t: 'imza' as const, kisiler: k }));
}
