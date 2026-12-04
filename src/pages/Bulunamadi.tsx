import { LinkButon } from '@/components/ui';

export default function Bulunamadi() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-6xl font-extrabold text-marka-900 dark:text-marka-300">404</p>
      <h1 className="mt-3 text-xl font-bold">Bu sayfa masada yok</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">Adres yanlış yazılmış ya da sayfa taşınmış olabilir.</p>
      <LinkButon to="/" tur="birincil" className="mt-6">Ana sayfaya dön</LinkButon>
    </div>
  );
}
