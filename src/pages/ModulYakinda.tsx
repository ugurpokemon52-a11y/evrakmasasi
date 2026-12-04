import { Link, useLocation } from 'react-router-dom';
import Ikon from '@/components/Ikon';
import { MODULLER } from '@/components/layout/menu';
import { LinkButon } from '@/components/ui';

/** Henüz yazılmamış modüllerin yönlendirme yer tutucusu; her aşamada gerçek sayfayla değiştirilir. */
export default function ModulYakinda() {
  const { pathname } = useLocation();
  const m = MODULLER.find(x => pathname.startsWith(x.yol));
  if (!m) return null;
  return (
    <div className="mx-auto max-w-xl py-8 text-center">
      <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-marka-50 text-marka-900 dark:bg-slate-800 dark:text-marka-200">
        <Ikon ad={m.ikon} className="h-8 w-8" />
      </span>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{m.ad}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{m.aciklama}</p>
      <p className="mt-4 inline-block rounded-full bg-vurgu-50 px-3 py-1 text-sm font-medium text-vurgu-700 dark:bg-vurgu-700/10 dark:text-vurgu-400">Hazırlanıyor · {m.asama}. aşamada açılacak</p>
      <div className="mt-6 flex justify-center gap-3">
        <LinkButon to="/" tur="ikincil">Ana sayfaya dön</LinkButon>
        <Link to="/profil" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-marka-800 hover:underline dark:text-marka-300">Profilim</Link>
      </div>
    </div>
  );
}
