import type { Timestamp } from 'firebase/firestore';
import type { Kademe } from '@/types/kullanici';

/* ---------- Müfredat (Firestore: mufredat/{dersId}) ---------- */
export interface Kazanim { kod?: string; metin: string }
export interface Konu { ad: string; /** temel haftalık saatteki toplam ders saati */ saat: number; kazanimlar: Kazanim[] }
export interface Unite { ad: string; konular: Konu[] }
export interface MufredatDersi {
  id: string;
  ad: string;
  kademe: Kademe;
  sinif: number;
  alan?: string;
  /** Plan varyantları; ilki konu saatlerinin hesaplandığı temel saat */
  haftalikSaatler: number[];
  uniteler: Unite[];
  yontem?: string;
  arac?: string;
  degerlendirme?: string;
  /** Örnek/deneme içeriği: resmi programla karşılaştırılmalı */
  ornek?: boolean;
  aciklama?: string;
}

/* ---------- Kullanıcının planı (Firestore: users/{uid}/planlar/{id}) ---------- */
export interface HaftaIcerik {
  unite?: string;
  konu?: string;
  kazanim?: string;
  sure?: string;
  yontem?: string;
  arac?: string;
  degerlendirme?: string;
  aciklama?: string;
}

export interface Plan {
  id: string;
  dersId: string | null;
  dersAdi: string;
  sinif: number;
  kademe: Kademe | '';
  alan: string;
  sube: string;
  haftalikSaat: number;
  egitimYili: string;
  /** Açık lise gibi geç başlayan dersler için (yyyy-MM-dd) */
  baslangic: string | null;
  acikLise: boolean;
  ogretmenler: string;
  /** Günlük plan için dersin işlendiği günler (1=Pzt … 5=Cuma) ve her gündeki saat */
  dersGunleri: { gun: number; saat: number }[];
  haftalar: Record<string, HaftaIcerik>;
  sinavHaftalari: string[];
  varsayilan: { yontem: string; arac: string; degerlendirme: string };
  onayTarihi: string;
  olusturma: Timestamp | null;
  guncelleme: Timestamp | null;
}

export const VARSAYILAN_YONTEM = 'Anlatım, soru-cevap, tartışma, gösterip yaptırma';
export const VARSAYILAN_ARAC = 'Ders kitabı, etkileşimli tahta, çalışma kâğıtları';
export const VARSAYILAN_DEGERLENDIRME = 'Gözlem, soru-cevap, kontrol listesi';
