import type { Timestamp } from 'firebase/firestore';

export type Cinsiyet = 'K' | 'E' | '';
export type HazirDuzen = 'tekli' | 'ikili' | 'uclu' | 'u' | 'kume';

/** Izgaradaki bir sıra/masa. y=0 tahtaya en yakın sıradır. */
export interface Sira { id: string; x: number; y: number; kisi: number }

export interface Ogrenci { id: string; no: string; ad: string; cinsiyet: Cinsiyet; boy: string; sabit: boolean }

export type Kenar = 'sol' | 'sag';
export interface Esyalar {
  ogretmenMasasi: Kenar;
  kapi: { kenar: Kenar; konum: 'on' | 'arka' };
  pencere: Kenar | 'yok';
}

export interface OturmaPlani {
  id: string;
  ad: string;
  sinif: string;
  genislik: number;
  derinlik: number;
  siralar: Sira[];
  esyalar: Esyalar;
  ogrenciler: Ogrenci[];
  /** koltukId (siraId-index) → öğrenci id */
  yerlesim: Record<string, string>;
  /** Yan yana oturmaması gereken öğrenci çiftleri */
  ayriCiftler: [string, string][];
  olusturma?: Timestamp | null;
  guncelleme?: Timestamp | null;
}

export interface Koltuk { id: string; sira: Sira; i: number }
