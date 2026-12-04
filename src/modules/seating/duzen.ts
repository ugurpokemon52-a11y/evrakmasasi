import type { Cinsiyet, HazirDuzen, Koltuk, Ogrenci, OturmaPlani, Sira } from './types';

const yeniId = () => Math.random().toString(36).slice(2, 9);

/* ---------------- Düzen üretimi ---------------- */
export interface DuzenAyari { sablon: HazirDuzen; gruplar: number; siralar: number; kisi: number }

export const HAZIR_DUZENLER: { id: HazirDuzen; ad: string; kisi: number }[] = [
  { id: 'tekli', ad: 'Tekli sıralar', kisi: 1 },
  { id: 'ikili', ad: 'İkili sıralar', kisi: 2 },
  { id: 'uclu', ad: 'Üçlü sıralar', kisi: 3 },
  { id: 'u', ad: 'U düzeni', kisi: 2 },
  { id: 'kume', ad: 'Kümeler (4 kişilik masalar)', kisi: 4 }
];

/** Hazır düzenden sıra listesi ve ızgara boyutu üretir. */
export function duzenUret(a: DuzenAyari): Pick<OturmaPlani, 'siralar' | 'genislik' | 'derinlik'> {
  const siralar: Sira[] = [];
  if (a.sablon === 'u') {
    const W = Math.max(3, a.gruplar), H = Math.max(2, a.siralar);
    for (let y = 0; y < H; y++) { siralar.push({ id: yeniId(), x: 0, y, kisi: a.kisi }); siralar.push({ id: yeniId(), x: W - 1, y, kisi: a.kisi }); }
    for (let x = 1; x < W - 1; x++) siralar.push({ id: yeniId(), x, y: H - 1, kisi: a.kisi });
    return { siralar, genislik: W, derinlik: H };
  }
  for (let y = 0; y < a.siralar; y++) for (let x = 0; x < a.gruplar; x++) siralar.push({ id: yeniId(), x, y, kisi: a.kisi });
  return { siralar, genislik: a.gruplar, derinlik: a.siralar };
}

export function yeniSira(x: number, y: number, kisi: number): Sira { return { id: yeniId(), x, y, kisi }; }

/** Koltuklar önden arkaya, soldan sağa sıralı. */
export function koltuklar(p: Pick<OturmaPlani, 'siralar'>): Koltuk[] {
  return [...p.siralar].sort((a, b) => a.y - b.y || a.x - b.x)
    .flatMap(s => Array.from({ length: s.kisi }, (_, i) => ({ id: `${s.id}-${i}`, sira: s, i })));
}

export function kapasite(p: Pick<OturmaPlani, 'siralar'>) { return p.siralar.reduce((a, s) => a + s.kisi, 0); }

/** Koltuğun yanındaki koltuklar: aynı sıradaki komşu ve yan sıranın bitişik ucu. */
export function komsular(p: Pick<OturmaPlani, 'siralar'>, k: Koltuk): string[] {
  const out: string[] = [];
  if (k.i > 0) out.push(`${k.sira.id}-${k.i - 1}`);
  if (k.i < k.sira.kisi - 1) out.push(`${k.sira.id}-${k.i + 1}`);
  const sol = p.siralar.find(s => s.y === k.sira.y && s.x === k.sira.x - 1);
  const sag = p.siralar.find(s => s.y === k.sira.y && s.x === k.sira.x + 1);
  if (k.i === 0 && sol) out.push(`${sol.id}-${sol.kisi - 1}`);
  if (k.i === k.sira.kisi - 1 && sag) out.push(`${sag.id}-0`);
  return out;
}

/** Sıradan kaldırılan koltuklardaki öğrencileri yerleşimden çıkarır. */
export function yerlesimiTemizle(p: OturmaPlani): Record<string, string> {
  const gecerli = new Set(koltuklar(p).map(k => k.id));
  const ogr = new Set(p.ogrenciler.map(o => o.id));
  return Object.fromEntries(Object.entries(p.yerlesim).filter(([k, o]) => gecerli.has(k) && ogr.has(o)));
}

/* ---------------- Otomatik dağıtım ---------------- */
export interface DagitimAyari { boyaGore: boolean; kizErkekAyri: boolean; karistir: boolean }

function karisik<T>(d: T[]): T[] { const a = [...d]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/**
 * Sabit öğrencilerin yerini korur; diğerlerini kurallara göre yerleştirir.
 * Kurallar sağlanamazsa koltuk boş bırakılır ve öğrenci "yerleşmeyenler" listesinde kalır.
 */
export function otomatikDagit(p: OturmaPlani, a: DagitimAyari): { yerlesim: Record<string, string>; yerlesmeyen: number } {
  const K = koltuklar(p);
  const ogrMap = new Map(p.ogrenciler.map(o => [o.id, o]));
  const yerlesim: Record<string, string> = {};
  for (const [k, o] of Object.entries(p.yerlesim)) if (ogrMap.get(o)?.sabit) yerlesim[k] = o;
  const yerlesen = new Set(Object.values(yerlesim));
  let kuyruk = p.ogrenciler.filter(o => !yerlesen.has(o.id));
  if (a.boyaGore) {
    const boy = (o: Ogrenci) => Number(o.boy) || 999;
    kuyruk = (a.karistir ? karisik(kuyruk) : kuyruk).sort((x, y) => boy(x) - boy(y));
  } else if (a.karistir) kuyruk = karisik(kuyruk);
  else kuyruk = [...kuyruk].sort((x, y) => (Number(x.no) || 0) - (Number(y.no) || 0) || x.ad.localeCompare(y.ad, 'tr'));

  const ayri = new Set(p.ayriCiftler.flatMap(([x, y]) => [`${x}|${y}`, `${y}|${x}`]));
  const uygun = (k: Koltuk, o: Ogrenci) => {
    if (a.kizErkekAyri && o.cinsiyet) {
      for (let i = 0; i < k.sira.kisi; i++) {
        const d = yerlesim[`${k.sira.id}-${i}`];
        const c: Cinsiyet | undefined = d ? ogrMap.get(d)?.cinsiyet : undefined;
        if (c && c !== o.cinsiyet) return false;
      }
    }
    return komsular(p, k).every(n => !yerlesim[n] || !ayri.has(`${o.id}|${yerlesim[n]}`));
  };

  for (const k of K) {
    if (yerlesim[k.id] || !kuyruk.length) continue;
    // Boya göre dağıtımda sırayı fazla bozmamak için yalnızca yakındaki öğrencilere bakılır.
    const bak = a.boyaGore ? Math.min(kuyruk.length, 6) : kuyruk.length;
    const j = kuyruk.slice(0, bak).findIndex(o => uygun(k, o));
    if (j >= 0) { yerlesim[k.id] = kuyruk[j].id; kuyruk.splice(j, 1); }
  }
  return { yerlesim, yerlesmeyen: kuyruk.length };
}

/* ---------------- Dönüşümler ---------------- */
/** Herkesi bir arkaya (yön=1) ya da bir yana kaydırır; sabit öğrenciler yerinde kalır. */
export function kaydir(p: OturmaPlani, yon: 'arka' | 'yan'): Record<string, string> {
  const ogrMap = new Map(p.ogrenciler.map(o => [o.id, o]));
  const yeni: Record<string, string> = {};
  const sabitKoltuk = new Set<string>();
  for (const [k, o] of Object.entries(p.yerlesim)) if (ogrMap.get(o)?.sabit) { yeni[k] = o; sabitKoltuk.add(k); }
  const gruplar = new Map<number, Sira[]>();
  for (const s of p.siralar) { const anahtar = yon === 'arka' ? s.x : s.y; gruplar.set(anahtar, [...(gruplar.get(anahtar) ?? []), s]); }
  for (const liste of gruplar.values()) {
    liste.sort((a, b) => (yon === 'arka' ? a.y - b.y : a.x - b.x));
    liste.forEach((s, i) => {
      const hedef = liste[(i + 1) % liste.length];
      for (let k = 0; k < s.kisi; k++) {
        const o = p.yerlesim[`${s.id}-${k}`];
        if (!o || ogrMap.get(o)?.sabit) continue;
        const hk = `${hedef.id}-${Math.min(k, hedef.kisi - 1)}`;
        if (!yeni[hk] && !sabitKoltuk.has(hk)) yeni[hk] = o;
      }
    });
  }
  return yeni;
}

/* ---------------- Yardımcılar ---------------- */
export function koltukAdi(p: Pick<OturmaPlani, 'siralar'>, koltukId: string): string {
  const [sid, i] = [koltukId.slice(0, koltukId.lastIndexOf('-')), Number(koltukId.slice(koltukId.lastIndexOf('-') + 1))];
  const s = p.siralar.find(x => x.id === sid);
  if (!s) return '';
  return `${s.y + 1}. sıra, ${s.x + 1}. grup${s.kisi > 1 ? `, soldan ${i + 1}.` : ''}`;
}

const ADLAR = ['Ayşe Demir', 'Melis Polat', 'Mehmet Yıldız', 'Yiğit Koç', 'Defne Şahin', 'Ecrin Aydın', 'Çınar Demir', 'Mert Güneş', 'İrem Kaplan', 'Zeynep Kaya',
  'Yusuf Aydın', 'Kuzey Kaya', 'Sude Er', 'Nehir Koç', 'Ahmet Polat', 'Emir Doğan', 'Azra Doğan', 'Asya Güneş', 'Umut Er', 'Deniz Ak', 'Elif Çelik', 'Nisa Aksoy',
  'Berat Çelik', 'Ömer Er', 'Miray Yıldız', 'Eylül Arslan', 'Kerem Arslan', 'Aras Şahin', 'Eymen Aksoy', 'Ali Osman Kaplan'];
const KIZ = new Set(['Ayşe', 'Melis', 'Defne', 'Ecrin', 'İrem', 'Zeynep', 'Sude', 'Nehir', 'Azra', 'Asya', 'Elif', 'Nisa', 'Miray', 'Eylül']);

/** Giriş yapmadan denemek için 30 kişilik örnek sınıf. */
export function ornekSinif(): OturmaPlani {
  const d = duzenUret({ sablon: 'ikili', gruplar: 3, siralar: 5, kisi: 2 });
  return {
    id: 'ornek', ad: 'Örnek sınıf', sinif: '9/A', ...d,
    esyalar: { ogretmenMasasi: 'sag', kapi: { kenar: 'sag', konum: 'on' }, pencere: 'sol' },
    ogrenciler: ADLAR.map((ad, i) => ({ id: yeniId(), no: String(101 + i), ad, cinsiyet: KIZ.has(ad.split(' ')[0]) ? 'K' : 'E', boy: String(150 + ((i * 7) % 35)), sabit: false })),
    yerlesim: {}, ayriCiftler: []
  };
}

/** "No Ad Soyad [K/E] [boy]" satırlarını öğrenciye çevirir. */
export function ogrenciSatirlari(metin: string): Ogrenci[] {
  return metin.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => {
    const parca = s.split(/\t|;|,/).map(x => x.trim()).filter(Boolean);
    let tum = parca.length > 1 ? parca : s.split(/\s+/);
    let no = '', cinsiyet: Cinsiyet = '', boy = '';
    if (/^\d+$/.test(tum[0])) { no = tum[0]; tum = tum.slice(1); }
    const son = tum[tum.length - 1];
    if (/^\d{2,3}$/.test(son)) { boy = son; tum = tum.slice(0, -1); }
    const cs = tum[tum.length - 1]?.toLocaleUpperCase('tr-TR');
    if (cs === 'K' || cs === 'E' || cs === 'KIZ' || cs === 'ERKEK') { cinsiyet = cs.startsWith('K') ? 'K' : 'E'; tum = tum.slice(0, -1); }
    return { id: yeniId(), no, ad: tum.join(' '), cinsiyet, boy, sabit: false };
  }).filter(o => o.ad);
}
