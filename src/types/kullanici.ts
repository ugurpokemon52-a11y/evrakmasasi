import type { Timestamp } from 'firebase/firestore';

export type Kademe = 'okul-oncesi' | 'ilkokul' | 'ortaokul' | 'lise' | 'mesleki';

export const KADEMELER: { deger: Kademe; ad: string }[] = [
  { deger: 'okul-oncesi', ad: 'Okul öncesi' },
  { deger: 'ilkokul', ad: 'İlkokul' },
  { deger: 'ortaokul', ad: 'Ortaokul' },
  { deger: 'lise', ad: 'Lise' },
  { deger: 'mesleki', ad: 'Mesleki ve teknik' }
];

export type Rol = 'ogretmen' | 'admin';
export type Paket = 'ucretsiz' | 'premium';

/** users/{uid} belgesi */
export interface KullaniciProfili {
  uid: string;
  adSoyad: string;
  eposta: string;
  brans: string;
  kademe: Kademe | '';
  il: string;
  ilce: string;
  okulId: string | null;
  okulAdi: string;
  mudurAdi: string;
  rol: Rol;
  paket: Paket;
  profilTamam: boolean;
  olusturma: Timestamp | null;
  guncelleme: Timestamp | null;
}

/** Kayıt ve profil formunda düzenlenebilen alanlar */
export type ProfilAlanlari = Pick<KullaniciProfili, 'adSoyad' | 'brans' | 'kademe' | 'il' | 'ilce' | 'okulId' | 'okulAdi' | 'mudurAdi'>;

export const BOS_PROFIL: ProfilAlanlari = {
  adSoyad: '', brans: '', kademe: '', il: '', ilce: '', okulId: null, okulAdi: '', mudurAdi: ''
};

export function profilEksikleri(p: ProfilAlanlari): string[] {
  const eksik: string[] = [];
  if (p.adSoyad.trim().length < 3) eksik.push('Ad soyad');
  if (!p.brans.trim()) eksik.push('Branş');
  if (!p.kademe) eksik.push('Kademe');
  if (!p.il) eksik.push('İl');
  if (!p.ilce) eksik.push('İlçe');
  if (!p.okulAdi.trim()) eksik.push('Okul');
  if (!p.mudurAdi.trim()) eksik.push('Okul müdürü');
  return eksik;
}
