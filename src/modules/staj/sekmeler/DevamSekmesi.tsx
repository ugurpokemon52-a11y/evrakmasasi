import { useMemo, useState } from 'react';
import { Buton, SecimAlani, Uyari } from '@/components/ui';
import { GUNLER } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { blobKaydetVeIndir } from '@/modules/documents/dosyaServisi';
import { devamExcel } from '../belgeler';
import { useStaj } from '../ortak';
import { ayAdi, ayGunleri, BOS_DEVAM, buAy, devamTopluYaz, devamYaz, egitimAylari, useBelge } from '../servis';
import { DEVAM, DEVAM_SIRASI, type DevamAyi, type DevamDurumu } from '../types';

export default function DevamSekmesi() {
  const { isletmeler, ogrenciler, profil, ayar } = useStaj();
  const [ay, setAy] = useState(buAy());
  const [isl, setIsl] = useState(isletmeler[0]?.id ?? '');
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);
  const devam = useBelge<DevamAyi>('stajDevam', ay, BOS_DEVAM);
  const isletme = isletmeler.find(i => i.id === isl);
  const gunler = useMemo(() => (isletme ? ayGunleri(ay, isletme.egitimGunleri) : []), [ay, isletme]);
  const l = ogrenciler.filter(o => o.isletmeId === isl);
  // Yazma sürerken ekranda hemen görünmesi için yerel değişiklikler
  const [yerel, setYerel] = useState<Record<string, DevamDurumu | ''>>({});
  const durum = (oid: string, t: string): DevamDurumu | '' => (`${oid}|${t}` in yerel ? yerel[`${oid}|${t}`] : devam?.kayitlar[oid]?.[t] ?? '');

  const dokun = (oid: string, t: string) => {
    const yeni = DEVAM_SIRASI[(DEVAM_SIRASI.indexOf(durum(oid, t)) + 1) % DEVAM_SIRASI.length];
    setYerel(y => ({ ...y, [`${oid}|${t}`]: yeni }));
    devamYaz(ay, oid, t, yeni).catch(e => setHata(hataMesaji(e)));
  };
  const gunuDoldur = (t: string) => {
    const d = l.filter(o => !durum(o.id, t)).map(o => ({ ogrId: o.id, tarih: t, durum: 'G' as DevamDurumu }));
    setYerel(y => ({ ...y, ...Object.fromEntries(d.map(x => [`${x.ogrId}|${t}`, 'G'])) }));
    devamTopluYaz(ay, d).catch(e => setHata(hataMesaji(e)));
  };
  const say = (oid: string) => gunler.reduce((a, g) => {
    const d = durum(oid, g.tarih);
    if (g.tatil || !d) return a;
    return DEVAM[d].ozurlu ? { ...a, oz: a.oz + DEVAM[d].devamsizlik } : { ...a, ozs: a.ozs + DEVAM[d].devamsizlik };
  }, { oz: 0, ozs: 0 });

  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <SecimAlani id="d-ay" etiket="Ay" value={ay} onChange={e => { setAy(e.target.value); setYerel({}); }}>{egitimAylari().map(a => <option key={a.v} value={a.v}>{a.ad}</option>)}</SecimAlani>
        <SecimAlani id="d-isl" etiket="İşletme" value={isl} onChange={e => setIsl(e.target.value)}>{isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}</option>)}</SecimAlani>
        <Buton type="button" tur="ikincil" yukleniyor={yuk} onClick={async () => {
          if (!devam) return; setYuk(true);
          try { await blobKaydetVeIndir(await devamExcel(ay, isletmeler, ogrenciler, devam, profil, ayar), `${ayAdi(ay)} Devam Çizelgesi.xlsx`, 'xlsx', { tur: 'staj-devam', turAdi: 'Staj devam çizelgesi', kaynak: null }); }
          catch (e) { setHata(hataMesaji(e)); } finally { setYuk(false); }
        }}>Excel (tüm işletmeler)</Buton>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {Object.entries(DEVAM).map(([k, v]) => <span key={k} className={`rounded-md px-2 py-1 font-semibold ${v.renk}`}>{k} {v.ad}</span>)}
        <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-500 dark:bg-slate-800">T Tatil</span>
      </div>
      <p className="text-sm text-slate-500">Kutuya her dokunuşta durum değişir ve hemen kaydedilir. Gün başlığına dokunursan o günün boş kutuları “Geldi” olur.</p>
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      {!isletme ? <Uyari tur="bilgi">Önce işletme ekle.</Uyari> : !l.length ? <Uyari tur="bilgi">Bu işletmede öğrenci yok.</Uyari> : !gunler.length ? <Uyari tur="bilgi">Bu ayda eğitim günü yok.</Uyari> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left dark:bg-slate-800">Öğrenci</th>
                {gunler.map(g => <th key={g.tarih} className="px-0.5 py-1"><button type="button" disabled={!!g.tatil} onClick={() => gunuDoldur(g.tarih)} title={g.tatil ?? 'Boş kutuları “Geldi” yap'} className="w-10 rounded py-1 text-xs hover:bg-slate-200 disabled:opacity-50 dark:hover:bg-slate-700">{g.gun}<span className="block text-[10px] text-slate-500">{GUNLER[g.hafta].slice(0, 3)}</span></button></th>)}
                <th className="px-2 text-xs">Özürsüz</th><th className="px-2 text-xs">Özürlü</th>
              </tr>
            </thead>
            <tbody>
              {l.map(o => {
                const s = say(o.id);
                return (
                  <tr key={o.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="sticky left-0 z-10 max-w-44 truncate bg-white px-3 py-1 font-medium dark:bg-slate-900">{o.no} {o.ad}</td>
                    {gunler.map(g => {
                      const d = durum(o.id, g.tarih);
                      return (
                        <td key={g.tarih} className="p-0.5 text-center">
                          {g.tatil ? <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-slate-100 text-xs text-slate-400 dark:bg-slate-800" title={g.tatil}>T</span>
                            : <button type="button" aria-label={`${o.ad} ${g.gun}: ${d ? DEVAM[d].ad : 'boş'}`} onClick={() => dokun(o.id, g.tarih)}
                              className={`h-10 w-10 rounded font-bold ${d ? DEVAM[d].renk : 'border border-dashed border-slate-300 dark:border-slate-700'}`}>{d}</button>}
                        </td>
                      );
                    })}
                    <td className="text-center font-semibold">{s.ozs}</td><td className="text-center font-semibold">{s.oz}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
