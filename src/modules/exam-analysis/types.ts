import type { Timestamp } from 'firebase/firestore';
import type { Kademe } from '@/types/kullanici';

export interface SinavKazanimi { id: string; metin: string }
export interface Soru { puan: number; kazanimlar: string[] }
export interface SinavOgrencisi { id: string; no: string; ad: string; girmedi: boolean }

/** users/{uid}/sinavlar/{id} */
export interface Sinav {
  id: string;
  ad: string;
  egitimYili: string;
  kademe: Kademe | '';
  sinif: number;
  sube: string;
  dersId: string | null;
  dersAdi: string;
  kazanimlar: SinavKazanimi[];
  sorular: Soru[];
  ogrenciler: SinavOgrencisi[];
  /** öğrenci id → soru sırasına göre alınan puanlar (boş = null) */
  puanlar: Record<string, (number | null)[]>;
  basariSiniri: number;
  adim: number;
  olusturma?: Timestamp | null;
  guncelleme?: Timestamp | null;
}
