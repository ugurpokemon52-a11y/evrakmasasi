/** okullar/{kurumKodu} belgesi. Okul veritabanı modülü (Aşama 5) bu koleksiyonu genişletir. */
export interface Okul {
  id: string;
  ad: string;
  il: string;
  ilce: string;
  kurumKodu?: string;
  tur?: string;
  aramaAdi?: string;
}
