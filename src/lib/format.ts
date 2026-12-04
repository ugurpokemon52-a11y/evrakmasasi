export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

type TarihGirdisi = Date | string | number | { toDate(): Date } | null | undefined;

function tarihe(d: TarihGirdisi): Date | null {
  if (d == null) return null;
  if (d instanceof Date) return d;
  if (typeof d === 'object' && 'toDate' in d) return d.toDate();
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, g] = d.split('-').map(Number);
    return new Date(y, m - 1, g);
  }
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? null : x;
}

const iki = (n: number) => String(n).padStart(2, '0');

/** dd.MM.yyyy */
export function tarihTR(d: TarihGirdisi): string {
  const x = tarihe(d);
  return x ? `${iki(x.getDate())}.${iki(x.getMonth() + 1)}.${x.getFullYear()}` : '';
}

/** 4 Aralık 2026 */
export function uzunTarihTR(d: TarihGirdisi): string {
  const x = tarihe(d);
  return x ? `${x.getDate()} ${AYLAR[x.getMonth()]} ${x.getFullYear()}` : '';
}

/** Yerel tarihten yyyy-MM-dd (toISOString UTC'ye kaydırdığı için kullanılmaz). */
export function isoGun(d: Date = new Date()): string {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

export const buyukHarfTR = (s: string) => s.toLocaleUpperCase('tr-TR');
export const kucukHarfTR = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Arama için Türkçe karakterleri sadeleştirir. */
export function aramaAnahtari(s: string): string {
  return kucukHarfTR(s)
    .replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c] ?? c)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Eğitim öğretim yılı: Eylül ve sonrası yeni yıl sayılır. */
export function egitimYili(d: Date = new Date()): string {
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${y + 1}`;
}
