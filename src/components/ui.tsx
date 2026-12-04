import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

type Tur = 'birincil' | 'vurgu' | 'ikincil' | 'hayalet' | 'tehlike';
const TURLER: Record<Tur, string> = {
  birincil: 'bg-marka-900 text-white hover:bg-marka-800 dark:bg-marka-600 dark:hover:bg-marka-500',
  vurgu: 'bg-vurgu-500 text-white hover:bg-vurgu-600',
  ikincil: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  hayalet: 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
  tehlike: 'border border-red-300 bg-white text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400'
};
export const butonSinifi = (tur: Tur = 'birincil', ek = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${TURLER[tur]} ${ek}`;

export function Buton({ tur = 'birincil', yukleniyor, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tur?: Tur; yukleniyor?: boolean }) {
  return (
    <button {...p} disabled={p.disabled || yukleniyor} className={butonSinifi(tur, className)}>
      {yukleniyor && <Donen kucuk />}
      {children}
    </button>
  );
}

export function LinkButon({ to, tur = 'birincil', children, className = '' }: { to: string; tur?: Tur; children: ReactNode; className?: string }) {
  return <Link to={to} className={butonSinifi(tur, className)}>{children}</Link>;
}

export function Alan({ etiket, ipucu, hata, id, ...p }: InputHTMLAttributes<HTMLInputElement> & { etiket: string; ipucu?: string; hata?: string; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="etiket">{etiket}{p.required && <span className="text-vurgu-600"> *</span>}</label>
      <input id={id} {...p} className="girdi" aria-invalid={!!hata} />
      {hata ? <p className="mt-1 text-sm text-red-600">{hata}</p> : ipucu && <p className="mt-1 text-sm text-slate-500">{ipucu}</p>}
    </div>
  );
}

export function SecimAlani({ etiket, id, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { etiket: string; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="etiket">{etiket}{p.required && <span className="text-vurgu-600"> *</span>}</label>
      <select id={id} {...p} className="girdi">{children}</select>
    </div>
  );
}

export function Uyari({ tur = 'bilgi', children }: { tur?: 'bilgi' | 'hata' | 'basari' | 'dikkat'; children: ReactNode }) {
  const r = {
    bilgi: 'border-marka-200 bg-marka-50 text-marka-900 dark:border-marka-900 dark:bg-marka-950/50 dark:text-marka-100',
    hata: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200',
    basari: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
    dikkat: 'border-vurgu-100 bg-vurgu-50 text-vurgu-700 dark:border-vurgu-700/40 dark:bg-vurgu-700/10 dark:text-vurgu-100'
  }[tur];
  return <div role={tur === 'hata' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${r}`}>{children}</div>;
}

export function Donen({ kucuk }: { kucuk?: boolean }) {
  return <span aria-hidden className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${kucuk ? 'h-4 w-4' : 'h-8 w-8'}`} />;
}

export function SayfaYukleniyor() {
  return <div className="flex min-h-[50vh] items-center justify-center text-marka-800 dark:text-marka-300"><Donen /><span className="sr-only">Yükleniyor</span></div>;
}

export function Logo({ kucuk }: { kucuk?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight text-marka-900 dark:text-white">
      <svg viewBox="0 0 64 64" className={kucuk ? 'h-7 w-7' : 'h-9 w-9'} aria-hidden>
        <rect width="64" height="64" rx="14" fill="#1e3a8a" />
        <path d="M20 14h18l8 8v28a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z" fill="#fff" />
        <path d="M38 14v8h8z" fill="#bfd3fe" />
        <path d="M23 30h18v3H23zm0 7h18v3H23zm0 7h11v3H23z" fill="#1e3a8a" />
        <circle cx="46" cy="46" r="9" fill="#f97316" />
        <path d="m42 46 3 3 5-6" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={kucuk ? 'text-lg' : 'text-xl'}>Evrak<span className="text-vurgu-500">Masası</span></span>
    </span>
  );
}

export function SayfaBasligi({ baslik, aciklama, sag }: { baslik: string; aciklama?: string; sag?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">{baslik}</h1>
        {aciklama && <p className="mt-1 max-w-2xl text-slate-600 dark:text-slate-400">{aciklama}</p>}
      </div>
      {sag}
    </div>
  );
}
