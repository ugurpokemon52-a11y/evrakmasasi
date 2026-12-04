import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { CSSProperties, ReactNode } from 'react';
import type { Ogrenci, OturmaPlani, Sira } from './types';

export const ogrRenk = (o?: Ogrenci) => (o?.cinsiyet === 'K' ? 'bg-pink-50 border-pink-300 dark:bg-pink-950/40 dark:border-pink-800' : o?.cinsiyet === 'E' ? 'bg-sky-50 border-sky-300 dark:bg-sky-950/40 dark:border-sky-800' : 'bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600');

export function OgrenciKarti({ o, koltuk, kucuk }: { o: Ogrenci; koltuk: string | null; kucuk?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `ogr:${o.id}`, data: { ogrId: o.id, koltuk } });
  const stil: CSSProperties = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 } : {};
  return (
    <div ref={setNodeRef} style={stil} {...listeners} {...attributes} title={`${o.no} ${o.ad}`}
      className={`touch-none select-none rounded-lg border px-1.5 py-1 text-center leading-tight shadow-sm ${ogrRenk(o)} ${isDragging ? 'opacity-80 shadow-lg ring-2 ring-vurgu-500' : ''} ${kucuk ? 'w-full text-[11px]' : 'text-xs'} cursor-grab`}>
      {o.sabit && <span aria-label="Sabit" className="float-right text-vurgu-600">●</span>}
      <span className="block truncate font-semibold">{o.ad.split(' ')[0]}</span>
      <span className="block truncate text-[10px] text-slate-500">{o.ad.split(' ').slice(1).join(' ')}{o.no ? ` · ${o.no}` : ''}</span>
    </div>
  );
}

function Koltuk({ id, o }: { id: string; o?: Ogrenci }) {
  const { setNodeRef, isOver } = useDroppable({ id: `koltuk:${id}`, data: { koltuk: id } });
  return (
    <div ref={setNodeRef} className={`flex h-14 w-[4.5rem] items-stretch rounded-md p-0.5 ${isOver ? 'bg-vurgu-100 ring-2 ring-vurgu-500' : ''}`}>
      {o ? <OgrenciKarti o={o} koltuk={id} kucuk /> : <span className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300 text-[10px] text-slate-400 dark:border-slate-700">boş</span>}
    </div>
  );
}

function SiraKutusu({ s, mod, secili, sec, ogr, yerlesim }: { s: Sira; mod: 'duzen' | 'yerlesim'; secili: boolean; sec: () => void; ogr: Map<string, Ogrenci>; yerlesim: Record<string, string> }) {
  const drag = useDraggable({ id: `sira:${s.id}`, disabled: mod !== 'duzen', data: { siraId: s.id } });
  const stil: CSSProperties = drag.transform ? { transform: `translate3d(${drag.transform.x}px, ${drag.transform.y}px, 0)`, zIndex: 40 } : {};
  if (mod === 'duzen') {
    return (
      <button ref={drag.setNodeRef} style={stil} type="button" {...drag.listeners} {...drag.attributes} onClick={sec}
        className={`flex h-12 touch-none items-center justify-center gap-1 rounded-lg border-2 bg-amber-100 px-1 dark:bg-amber-900/40 ${secili ? 'border-vurgu-500 ring-2 ring-vurgu-300' : 'border-amber-300 dark:border-amber-700'} cursor-grab`}
        aria-label={`${s.y + 1}. sıra ${s.x + 1}. grup, ${s.kisi} kişilik`}>
        {Array.from({ length: s.kisi }, (_, i) => <span key={i} className="h-6 w-6 rounded bg-white/80 dark:bg-slate-900/60" />)}
      </button>
    );
  }
  return (
    <div className={`rounded-xl border-2 border-amber-300 bg-amber-100 p-0.5 dark:border-amber-700 dark:bg-amber-900/30 ${s.kisi === 4 ? 'grid grid-cols-2' : 'flex'}`}>
      {Array.from({ length: s.kisi }, (_, i) => <Koltuk key={i} id={`${s.id}-${i}`} o={ogr.get(yerlesim[`${s.id}-${i}`] ?? '')} />)}
    </div>
  );
}

function BosHucre({ x, y, ekle }: { x: number; y: number; ekle: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `hucre:${x}:${y}`, data: { x, y } });
  return (
    <button ref={setNodeRef} type="button" onClick={ekle} aria-label={`${y + 1}. sıra ${x + 1}. gruba sıra ekle`}
      className={`h-12 rounded-lg border border-dashed text-lg text-slate-300 hover:border-marka-400 hover:text-marka-500 dark:border-slate-700 ${isOver ? 'border-vurgu-500 bg-vurgu-50' : 'border-slate-300'}`}>+</button>
  );
}

const Duvar = ({ yon, children }: { yon: 'dikey' | 'yatay'; children: ReactNode }) => (
  <div className={`flex items-center justify-center text-[10px] font-bold tracking-widest ${yon === 'dikey' ? 'w-5 [writing-mode:vertical-rl]' : 'h-5'}`}>{children}</div>
);

/** Sınıfın kuşbakışı çizimi. mod=duzen: sıra ekle/taşı; mod=yerlesim: öğrenci sürükle-bırak. */
export default function SinifCizimi({ p, mod, seciliSira, siraSec, hucreEkle }: { p: OturmaPlani; mod: 'duzen' | 'yerlesim'; seciliSira?: string | null; siraSec?: (id: string) => void; hucreEkle?: (x: number, y: number) => void }) {
  const ogr = new Map(p.ogrenciler.map(o => [o.id, o]));
  const { esyalar: e } = p;
  const genis = mod === 'duzen' ? p.genislik + 1 : p.genislik;
  const derin = mod === 'duzen' ? p.derinlik + 1 : p.derinlik;
  const hucreler: ReactNode[] = [];
  for (let y = 0; y < derin; y++) for (let x = 0; x < genis; x++) {
    const s = p.siralar.find(k => k.x === x && k.y === y);
    hucreler.push(
      <div key={`${x}-${y}`} style={{ gridColumn: x + 1, gridRow: y + 1 }} className="flex items-center justify-center">
        {s ? <SiraKutusu s={s} mod={mod} secili={seciliSira === s.id} sec={() => siraSec?.(s.id)} ogr={ogr} yerlesim={p.yerlesim} />
          : mod === 'duzen' ? <BosHucre x={x} y={y} ekle={() => hucreEkle?.(x, y)} /> : null}
      </div>
    );
  }
  const pencere = <Duvar yon="dikey"><span className="rounded bg-sky-100 px-0.5 py-3 text-sky-700 dark:bg-sky-950 dark:text-sky-300">PENCERE</span></Duvar>;
  const kapi = (k: 'sol' | 'sag') => e.kapi.kenar === k ? <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold dark:bg-slate-700">KAPI</span> : null;
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto w-max min-w-full">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="flex w-24 justify-start">{e.kapi.konum === 'on' && kapi('sol')}{e.ogretmenMasasi === 'sol' && <span className="ml-1 rounded-lg bg-vurgu-100 px-2 py-1 text-[11px] font-bold text-vurgu-700">ÖĞRETMEN</span>}</span>
          <span className="flex-1 rounded-md bg-marka-900 py-1.5 text-center text-xs font-bold tracking-widest text-white dark:bg-marka-700">YAZI TAHTASI</span>
          <span className="flex w-24 justify-end">{e.ogretmenMasasi === 'sag' && <span className="mr-1 rounded-lg bg-vurgu-100 px-2 py-1 text-[11px] font-bold text-vurgu-700">ÖĞRETMEN</span>}{e.kapi.konum === 'on' && kapi('sag')}</span>
        </div>
        <div className="flex gap-2">
          {e.pencere === 'sol' ? pencere : <div className="w-5" />}
          <div className="grid flex-1 gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(${genis}, minmax(max-content, 1fr))` }}>{hucreler}</div>
          {e.pencere === 'sag' ? pencere : <div className="w-5" />}
        </div>
        {e.kapi.konum === 'arka' && <div className={`mt-3 flex ${e.kapi.kenar === 'sol' ? 'justify-start' : 'justify-end'}`}>{kapi(e.kapi.kenar)}</div>}
      </div>
    </div>
  );
}
