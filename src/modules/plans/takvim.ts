import { AYLAR, isoGun } from '@/lib/format';

export interface Aralik { ad: string; bas: string; bit: string }
export interface CalismaTakvimi {
  egitimYili: string;
  baslangic: string;
  donem2: string;
  bitis: string;
  tatiller: Aralik[];
  resmiTatiller: { ad: string; tarih: string }[];
  /** Okuldan okula değişir; plan oluşturulurken varsayılan olarak işaretlenir, plan içinden değiştirilebilir. */
  sinavHaftalari: string[];
}

/** MEB 2026-2027 çalışma takvimi (genelge, 13.06.2026). */
export const TAKVIMLER: Record<string, CalismaTakvimi> = {
  '2026-2027': {
    egitimYili: '2026-2027',
    baslangic: '2026-09-14',
    donem2: '2027-02-08',
    bitis: '2027-06-25',
    tatiller: [
      { ad: '1. DÖNEM ARA TATİLİ', bas: '2026-11-16', bit: '2026-11-20' },
      { ad: 'YARIYIL TATİLİ', bas: '2027-01-25', bit: '2027-02-05' },
      { ad: '2. DÖNEM ARA TATİLİ', bas: '2027-03-08', bit: '2027-03-12' }
    ],
    resmiTatiller: [
      { ad: 'Cumhuriyet Bayramı', tarih: '2026-10-29' },
      { ad: 'Yılbaşı', tarih: '2027-01-01' },
      { ad: 'Ramazan Bayramı', tarih: '2027-03-09' }, { ad: 'Ramazan Bayramı', tarih: '2027-03-10' }, { ad: 'Ramazan Bayramı', tarih: '2027-03-11' },
      { ad: 'Ulusal Egemenlik ve Çocuk Bayramı', tarih: '2027-04-23' },
      { ad: 'Kurban Bayramı', tarih: '2027-05-17' }, { ad: 'Kurban Bayramı', tarih: '2027-05-18' },
      { ad: 'Kurban Bayramı / Gençlik ve Spor Bayramı', tarih: '2027-05-19' }
    ],
    sinavHaftalari: ['2026-11-02', '2027-01-04', '2027-04-05', '2027-05-31']
  }
};

export const VARSAYILAN_YIL = '2026-2027';
export const takvim = (yil: string) => TAKVIMLER[yil] ?? TAKVIMLER[VARSAYILAN_YIL];

const tarih = (s: string) => { const [y, m, g] = s.split('-').map(Number); return new Date(y, m - 1, g); };
const ekle = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export interface Hafta {
  /** Pazartesi (yyyy-MM-dd) — haftanın kimliği */
  bas: string;
  /** Cuma */
  bit: string;
  /** Ders haftası sırası; tam tatil haftasında null */
  no: number | null;
  ay: string;
  donem: 1 | 2;
  tatil: string | null;
  /** Hafta içinde tatil olan günlerin adları */
  kismiTatil: string | null;
  /** Hafta içindeki ders günleri (1=Pzt … 5=Cuma) */
  dersGunleri: number[];
}

export function tatilAdi(t: CalismaTakvimi, gun: string): string | null {
  for (const x of t.tatiller) if (gun >= x.bas && gun <= x.bit) return x.ad;
  return t.resmiTatiller.find(x => x.tarih === gun)?.ad ?? null;
}

/** Takvimdeki bütün haftalar; `baslangic` verilirse o tarihten önceki haftalar atlanır ve numaralar 1'den başlar. */
export function haftalar(t: CalismaTakvimi, baslangic?: string): Hafta[] {
  const bas = tarih(baslangic && baslangic > t.baslangic ? baslangic : t.baslangic);
  const bit = tarih(t.bitis);
  let p = ekle(bas, -((bas.getDay() + 6) % 7));
  const out: Hafta[] = [];
  let no = 0;
  while (p <= bit) {
    const cuma = ekle(p, 4);
    const dersGunleri: number[] = [];
    const tatiller = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const g = ekle(p, i);
      if (g < bas || g > bit) continue;
      const ta = tatilAdi(t, isoGun(g));
      if (ta) tatiller.add(ta); else dersGunleri.push(i + 1);
    }
    const tam = dersGunleri.length === 0;
    if (!tam) no++;
    const ayTarihi = cuma.getMonth() !== p.getMonth() && cuma.getDate() >= 3 ? cuma : p;
    out.push({
      bas: isoGun(p), bit: isoGun(cuma), no: tam ? null : no, ay: AYLAR[ayTarihi.getMonth()],
      donem: isoGun(p) >= t.donem2 ? 2 : 1, tatil: tam ? [...tatiller][0] ?? 'TATİL' : null,
      kismiTatil: !tam && tatiller.size ? [...tatiller].join(', ') : null, dersGunleri
    });
    p = ekle(p, 7);
  }
  return out;
}

export function haftaEtiketi(h: Pick<Hafta, 'bas' | 'bit'>) {
  const f = (s: string) => `${s.slice(8, 10)}.${s.slice(5, 7)}`;
  return `${f(h.bas)} - ${f(h.bit)}`;
}

/** Belirli gün ve haftalar (ay-gün aralığı). */
const BELIRLI: [string, string, string][] = [
  ['09-14', '09-18', 'Okulların açılması, uyum haftası'], ['09-15', '09-21', 'İlköğretim Haftası'],
  ['10-01', '10-01', 'Dünya Yaşlılar Günü'], ['10-04', '10-04', 'Hayvanları Koruma Günü'],
  ['10-13', '10-19', 'Ahilik Kültürü Haftası'], ['10-29', '10-29', 'Cumhuriyet Bayramı'], ['10-29', '11-04', 'Kızılay Haftası'],
  ['11-10', '11-16', 'Atatürk Haftası'], ['11-20', '11-20', 'Dünya Çocuk Hakları Günü'], ['11-24', '11-24', 'Öğretmenler Günü'],
  ['12-03', '12-03', 'Dünya Engelliler Günü'], ['12-10', '12-16', 'İnsan Hakları ve Demokrasi Haftası'],
  ['12-12', '12-18', 'Tutum, Yatırım ve Türk Malları Haftası'], ['01-10', '01-16', 'Enerji Tasarrufu Haftası'],
  ['03-01', '03-07', 'Yeşilay Haftası'], ['03-08', '03-08', 'Dünya Kadınlar Günü'],
  ['03-12', '03-12', "İstiklal Marşı'nın Kabulü ve Mehmet Akif Ersoy'u Anma Günü"], ['03-18', '03-18', 'Şehitler Günü'],
  ['03-21', '03-26', 'Orman Haftası'], ['03-29', '04-04', 'Kütüphaneler Haftası'], ['04-07', '04-13', 'Sağlık Haftası'],
  ['04-15', '04-22', 'Turizm Haftası'], ['04-23', '04-23', 'Ulusal Egemenlik ve Çocuk Bayramı'],
  ['05-03', '05-09', 'Trafik ve İlk Yardım Haftası'], ['05-10', '05-16', 'Engelliler Haftası'],
  ['05-19', '05-19', "Atatürk'ü Anma, Gençlik ve Spor Bayramı"], ['06-05', '06-05', 'Dünya Çevre Günü']
];

export function belirliGunler(h: Pick<Hafta, 'bas' | 'bit'>): string[] {
  const y1 = Number(h.bas.slice(0, 4)) - (Number(h.bas.slice(5, 7)) < 8 ? 1 : 0);
  const pazar = isoGun(ekle(tarih(h.bit), 2));
  return BELIRLI.filter(([s, e]) => {
    const y = Number(s.slice(0, 2)) >= 8 ? y1 : y1 + 1;
    return `${y}-${s}` <= pazar && `${y}-${e}` >= h.bas;
  }).map(x => x[2]);
}
