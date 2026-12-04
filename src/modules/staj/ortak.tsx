import { createContext, useContext, type ReactNode } from 'react';
import { GUNLER } from '@/lib/format';
import type { KullaniciProfili } from '@/types/kullanici';
import type { Isletme, StajAyari, StajOgrencisi } from './types';

export interface StajVeri { isletmeler: Isletme[]; ogrenciler: StajOgrencisi[]; ayar: StajAyari; profil: KullaniciProfili; isletme: (id: string) => Isletme | undefined }
export const StajCtx = createContext<StajVeri | null>(null);
export const useStaj = () => { const v = useContext(StajCtx); if (!v) throw new Error('StajCtx yok'); return v; };

export function GunSecici({ etiket, deger, degisti }: { etiket: string; deger: number[]; degisti: (g: number[]) => void }) {
  return (
    <fieldset>
      <legend className="etiket">{etiket}</legend>
      <div className="flex flex-wrap gap-1.5">
        {[1, 2, 3, 4, 5].map(g => (
          <label key={g} className={`flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-sm ${deger.includes(g) ? 'border-marka-600 bg-marka-50 dark:bg-slate-800' : 'border-slate-300 dark:border-slate-700'}`}>
            <input type="checkbox" checked={deger.includes(g)} onChange={e => degisti(e.target.checked ? [...deger, g].sort() : deger.filter(x => x !== g))} />{GUNLER[g].slice(0, 3)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Satir({ children, sag }: { children: ReactNode; sag?: ReactNode }) {
  return <li className="flex flex-wrap items-center gap-3 px-4 py-3"><div className="min-w-0 flex-1 basis-48">{children}</div>{sag && <div className="flex items-center gap-2">{sag}</div>}</li>;
}
export const Liste = ({ children }: { children: ReactNode }) => <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">{children}</ul>;
export const Bos = ({ children }: { children: ReactNode }) => <div className="kart text-center text-slate-600 dark:text-slate-400">{children}</div>;
export const KucukBtn = ({ children, onClick, tehlike }: { children: ReactNode; onClick: () => void; tehlike?: boolean }) => (
  <button type="button" onClick={onClick} className={`min-h-9 rounded-lg px-2.5 text-sm font-semibold hover:underline ${tehlike ? 'text-red-700 dark:text-red-400' : 'text-marka-800 dark:text-marka-300'}`}>{children}</button>
);
