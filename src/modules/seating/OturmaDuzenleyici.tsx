import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Buton, SecimAlani, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { hataMesaji } from '@/lib/hatalar';
import { blobKaydetVeIndir } from '@/modules/documents/dosyaServisi';
import { dosyaAdi } from '@/modules/documents/model';
import { duzenUret, HAZIR_DUZENLER, kapasite, kaydir, koltukAdi, ogrenciSatirlari, ornekSinif, otomatikDagit, yeniSira, yerlesimiTemizle, type DagitimAyari, type DuzenAyari } from './duzen';
import SinifCizimi, { OgrenciKarti } from './SinifCizimi';
import type { Cinsiyet, HazirDuzen, OturmaPlani } from './types';

const ADIMLAR = ['Düzen', 'Eşyalar', 'Öğrenciler', 'Çıktı'];
const sayiGirdisi = 'w-16 rounded-lg border border-slate-300 bg-white px-2 py-2 text-center dark:border-slate-700 dark:bg-slate-900';

function Yerlesmeyenler({ p }: { p: OturmaPlani }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'bos' });
  const yerlesen = new Set(Object.values(p.yerlesim));
  const l = p.ogrenciler.filter(o => !yerlesen.has(o.id));
  return (
    <div ref={setNodeRef} className={`rounded-2xl border-2 border-dashed p-3 ${isOver ? 'border-vurgu-500 bg-vurgu-50 dark:bg-vurgu-700/10' : 'border-slate-300 dark:border-slate-700'}`}>
      <p className="mb-2 text-sm font-semibold">Yerleşmeyen öğrenciler ({l.length})</p>
      {l.length === 0 ? <p className="text-sm text-slate-500">Herkes yerleşti. Bir öğrenciyi koltuktan çıkarmak için buraya sürükle.</p> : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5">{l.map(o => <div key={o.id} className="h-12"><OgrenciKarti o={o} koltuk={null} kucuk /></div>)}</div>
      )}
    </div>
  );
}

export default function OturmaDuzenleyici({ baslangic, kaydet }: { baslangic: OturmaPlani; kaydet?: (p: OturmaPlani) => Promise<string> }) {
  const { profil, kullanici } = useAuth();
  const [p, setP] = useState<OturmaPlani>(baslangic);
  const [gecmis, setGecmis] = useState<OturmaPlani[]>([]);
  const [adim, setAdim] = useState(0);
  const [seciliSira, setSeciliSira] = useState<string | null>(null);
  const [duzen, setDuzen] = useState<DuzenAyari>({ sablon: 'ikili', gruplar: baslangic.genislik || 3, siralar: baslangic.derinlik || 5, kisi: 2 });
  const [dagitim, setDagitim] = useState<DagitimAyari>({ boyaGore: false, kizErkekAyri: false, karistir: true });
  const [yapistir, setYapistir] = useState('');
  const [cift, setCift] = useState<[string, string]>(['', '']);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata' | 'dikkat' | 'bilgi'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);

  const sensorler = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }), useSensor(KeyboardSensor));

  /** Geri alınabilir değişiklik */
  const degistir = (f: (x: OturmaPlani) => OturmaPlani) => { setGecmis(g => [...g.slice(-29), p]); setP(x => { const y = f(x); return { ...y, yerlesim: yerlesimiTemizle(y) }; }); setDurum(null); };
  const geriAl = () => { const son = gecmis[gecmis.length - 1]; if (son) { setP(son); setGecmis(gecmis.slice(0, -1)); } };

  const birakildi = (e: DragEndEvent) => {
    const a = String(e.active.id), hedef = e.over ? String(e.over.id) : null;
    if (!hedef) return;
    if (a.startsWith('sira:') && hedef.startsWith('hucre:')) {
      const [, x, y] = hedef.split(':').map(Number);
      degistir(q => ({ ...q, siralar: q.siralar.map(s => (s.id === a.slice(5) ? { ...s, x, y } : s)), genislik: Math.max(q.genislik, x + 1), derinlik: Math.max(q.derinlik, y + 1) }));
      return;
    }
    if (!a.startsWith('ogr:')) return;
    const ogrId = a.slice(4);
    const kaynak = (e.active.data.current as { koltuk: string | null }).koltuk;
    degistir(q => {
      const y = { ...q.yerlesim };
      if (kaynak) delete y[kaynak];
      if (hedef.startsWith('koltuk:')) {
        const k = hedef.slice(7);
        const eski = y[k];
        if (eski && kaynak) y[kaynak] = eski; // iki öğrencinin yeri değişir
        y[k] = ogrId;
      }
      return { ...q, yerlesim: y };
    });
  };

  const sira = p.siralar.find(s => s.id === seciliSira);
  const kap = kapasite(p);
  const yerlesen = Object.keys(p.yerlesim).length;
  const ogrMap = new Map(p.ogrenciler.map(o => [o.id, o]));

  const kaydetTikla = async () => {
    if (!kaydet) return;
    setYuk(true);
    try { const id = await kaydet(p); setP(x => ({ ...x, id })); setDurum({ tur: 'basari', m: 'Oturma planı kaydedildi.' }); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };
  const excel = async () => {
    setYuk(true);
    try {
      const { oturmaExcel } = await import('./excel');
      const blob = await oturmaExcel(p, { okul: profil ? `${profil.ilce} ${profil.okulAdi}` : '', ogretmen: profil?.adSoyad ?? '' });
      const r = await blobKaydetVeIndir(blob, `${dosyaAdi(`${p.sinif || p.ad} Oturma Planı`)}.xlsx`, 'xlsx', { tur: 'oturma-plani', turAdi: 'Oturma planı', kaynak: p.id && !['ornek', 'yeni'].includes(p.id) ? { tip: 'oturma', id: p.id } : null });
      setDurum({ tur: 'basari', m: r.kayitId ? 'Excel dosyası indirildi ve Dosyalarım\'a kaydedildi.' : 'Excel dosyası indirildi.' });
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };

  return (
    <DndContext sensors={sensorler} onDragEnd={birakildi}>
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="etiket">Plan adı</span><input className="girdi" value={p.ad} onChange={e => setP({ ...p, ad: e.target.value })} /></label>
            <label><span className="etiket">Sınıf / şube</span><input className="girdi" value={p.sinif} onChange={e => setP({ ...p, sinif: e.target.value })} placeholder="ör. 9/A" /></label>
          </div>
          <div className="flex gap-2">
            <Buton type="button" tur="ikincil" disabled={!gecmis.length} onClick={geriAl}>↶ Geri al</Buton>
            {kaydet && <Buton type="button" yukleniyor={yuk} onClick={kaydetTikla}>Kaydet</Buton>}
          </div>
        </div>

        <nav aria-label="Adımlar" className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
          {ADIMLAR.map((a, i) => (
            <button key={a} type="button" onClick={() => setAdim(i)} aria-current={adim === i ? 'step' : undefined}
              className={`min-h-11 rounded-xl text-sm font-semibold ${adim === i ? 'bg-white text-marka-900 shadow dark:bg-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
              <span className="hidden sm:inline">{i + 1}. </span>{a}
            </button>
          ))}
        </nav>

        <p className="text-sm text-slate-600 dark:text-slate-400">{p.siralar.length} sıra · {kap} koltuk · {p.ogrenciler.length} öğrenci · {yerlesen} yerleşti{kap < p.ogrenciler.length && <span className="font-semibold text-red-600"> · koltuk sayısı yetmiyor</span>}</p>
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}

        {adim === 0 && (
          <>
            <div className="kart grid gap-4">
              <div className="flex flex-wrap gap-2">
                {HAZIR_DUZENLER.map(h => (
                  <button key={h.id} type="button" onClick={() => setDuzen({ ...duzen, sablon: h.id as HazirDuzen, kisi: h.kisi })} aria-pressed={duzen.sablon === h.id}
                    className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${duzen.sablon === h.id ? 'border-marka-900 bg-marka-900 text-white dark:border-marka-500 dark:bg-marka-600' : 'border-slate-300 dark:border-slate-700'}`}>{h.ad}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-end gap-4">
                <label className="text-sm"><span className="etiket">{duzen.sablon === 'u' ? 'Genişlik (sıra)' : 'Yan yana grup'}</span><input type="number" min={1} max={8} className={sayiGirdisi} value={duzen.gruplar} onChange={e => setDuzen({ ...duzen, gruplar: Math.max(1, Math.min(8, Number(e.target.value))) })} /></label>
                <label className="text-sm"><span className="etiket">{duzen.sablon === 'u' ? 'Derinlik (sıra)' : 'Arka arkaya sıra'}</span><input type="number" min={1} max={10} className={sayiGirdisi} value={duzen.siralar} onChange={e => setDuzen({ ...duzen, siralar: Math.max(1, Math.min(10, Number(e.target.value))) })} /></label>
                <label className="text-sm"><span className="etiket">Sıra kişi sayısı</span><input type="number" min={1} max={4} className={sayiGirdisi} value={duzen.kisi} onChange={e => setDuzen({ ...duzen, kisi: Math.max(1, Math.min(4, Number(e.target.value))) })} /></label>
                <Buton type="button" onClick={() => (!Object.keys(p.yerlesim).length || window.confirm('Düzen yeniden kurulacak ve öğrencilerin yerleri sıfırlanacak. Devam edilsin mi?')) && degistir(q => ({ ...q, ...duzenUret(duzen), yerlesim: {} }))}>Düzeni uygula</Buton>
              </div>
              <p className="text-sm text-slate-500">Boş kareye dokununca {duzen.kisi} kişilik sıra eklenir. Sıraları sürükleyerek boş karelere taşıyabilirsin; bir sıraya dokunup kişi sayısını değiştirebilir ya da silebilirsin.</p>
              {sira && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-marka-50 p-3 text-sm dark:bg-slate-800">
                  <span className="font-semibold">{sira.y + 1}. sıra, {sira.x + 1}. grup:</span>
                  <Buton type="button" tur="ikincil" className="min-h-9 px-3" disabled={sira.kisi <= 1} onClick={() => degistir(q => ({ ...q, siralar: q.siralar.map(s => (s.id === sira.id ? { ...s, kisi: s.kisi - 1 } : s)) }))}>− kişi</Buton>
                  <span>{sira.kisi} kişilik</span>
                  <Buton type="button" tur="ikincil" className="min-h-9 px-3" disabled={sira.kisi >= 4} onClick={() => degistir(q => ({ ...q, siralar: q.siralar.map(s => (s.id === sira.id ? { ...s, kisi: s.kisi + 1 } : s)) }))}>+ kişi</Buton>
                  <Buton type="button" tur="tehlike" className="min-h-9 px-3" onClick={() => { degistir(q => ({ ...q, siralar: q.siralar.filter(s => s.id !== sira.id) })); setSeciliSira(null); }}>Sırayı sil</Buton>
                </div>
              )}
            </div>
            <SinifCizimi p={p} mod="duzen" seciliSira={seciliSira} siraSec={id => setSeciliSira(id === seciliSira ? null : id)}
              hucreEkle={(x, y) => degistir(q => ({ ...q, siralar: [...q.siralar, yeniSira(x, y, duzen.kisi)], genislik: Math.max(q.genislik, x + 1), derinlik: Math.max(q.derinlik, y + 1) }))} />
          </>
        )}

        {adim === 1 && (
          <>
            <div className="kart grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SecimAlani id="masa" etiket="Öğretmen masası" value={p.esyalar.ogretmenMasasi} onChange={e => degistir(q => ({ ...q, esyalar: { ...q.esyalar, ogretmenMasasi: e.target.value as 'sol' | 'sag' } }))}><option value="sol">Ön sol</option><option value="sag">Ön sağ</option></SecimAlani>
              <SecimAlani id="kapiK" etiket="Kapı duvarı" value={p.esyalar.kapi.kenar} onChange={e => degistir(q => ({ ...q, esyalar: { ...q.esyalar, kapi: { ...q.esyalar.kapi, kenar: e.target.value as 'sol' | 'sag' } } }))}><option value="sol">Sol</option><option value="sag">Sağ</option></SecimAlani>
              <SecimAlani id="kapiY" etiket="Kapının yeri" value={p.esyalar.kapi.konum} onChange={e => degistir(q => ({ ...q, esyalar: { ...q.esyalar, kapi: { ...q.esyalar.kapi, konum: e.target.value as 'on' | 'arka' } } }))}><option value="on">Önde (tahta tarafı)</option><option value="arka">Arkada</option></SecimAlani>
              <SecimAlani id="pencere" etiket="Pencereler" value={p.esyalar.pencere} onChange={e => degistir(q => ({ ...q, esyalar: { ...q.esyalar, pencere: e.target.value as 'sol' | 'sag' | 'yok' } }))}><option value="sol">Sol duvar</option><option value="sag">Sağ duvar</option><option value="yok">Yok</option></SecimAlani>
            </div>
            <SinifCizimi p={p} mod="yerlesim" />
          </>
        )}

        {adim === 2 && (
          <>
            <div className="kart grid gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dagitim.boyaGore} onChange={e => setDagitim({ ...dagitim, boyaGore: e.target.checked })} />Boya göre (kısalar önde)</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dagitim.kizErkekAyri} onChange={e => setDagitim({ ...dagitim, kizErkekAyri: e.target.checked })} />Kız ve erkek ayrı sırada</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dagitim.karistir} onChange={e => setDagitim({ ...dagitim, karistir: e.target.checked })} />Karıştır</label>
                <Buton type="button" tur="vurgu" onClick={() => {
                  const r = otomatikDagit(p, dagitim);
                  degistir(q => ({ ...q, yerlesim: r.yerlesim }));
                  setDurum(r.yerlesmeyen ? { tur: 'dikkat', m: `${r.yerlesmeyen} öğrenci kurallara uygun koltuk bulamadı; elle yerleştirebilirsin.` } : { tur: 'basari', m: 'Öğrenciler dağıtıldı. Beğenmezsen “Geri al”.' });
                }}>Otomatik dağıt</Buton>
              </div>
              <div className="flex flex-wrap gap-2">
                <Buton type="button" tur="ikincil" onClick={() => degistir(q => ({ ...q, yerlesim: kaydir(q, 'arka') }))}>Herkesi bir arkaya kaydır</Buton>
                <Buton type="button" tur="ikincil" onClick={() => degistir(q => ({ ...q, yerlesim: kaydir(q, 'yan') }))}>Herkesi bir yana kaydır</Buton>
                <Buton type="button" tur="tehlike" onClick={() => degistir(q => ({ ...q, yerlesim: Object.fromEntries(Object.entries(q.yerlesim).filter(([, o]) => ogrMap.get(o)?.sabit)) }))}>Yerleşimi temizle</Buton>
              </div>
              <p className="text-sm text-slate-500">Öğrenciyi sürükleyip bir koltuğa bırak; dolu koltuğa bırakırsan iki öğrencinin yeri değişir. “Sabit” işaretli öğrenciler dağıtım ve kaydırmada yerinde kalır.</p>
            </div>
            <SinifCizimi p={p} mod="yerlesim" />
            <Yerlesmeyenler p={p} />

            <div className="kart grid gap-4">
              <h2 className="font-semibold">Öğrenci listesi ({p.ogrenciler.length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead><tr className="text-left text-slate-500"><th className="py-1">No</th><th>Adı soyadı</th><th>Cinsiyet</th><th>Boy (cm)</th><th>Sabit</th><th>Yeri</th><th /></tr></thead>
                  <tbody>
                    {p.ogrenciler.map(o => {
                      const koltuk = Object.entries(p.yerlesim).find(([, x]) => x === o.id)?.[0];
                      const g = (alan: Partial<typeof o>) => degistir(q => ({ ...q, ogrenciler: q.ogrenciler.map(x => (x.id === o.id ? { ...x, ...alan } : x)) }));
                      return (
                        <tr key={o.id} className="border-t border-slate-100 dark:border-slate-800">
                          <td className="py-1 pr-1"><input aria-label="No" className="w-16 rounded border border-slate-200 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900" value={o.no} onChange={e => g({ no: e.target.value })} /></td>
                          <td className="pr-1"><input aria-label="Ad soyad" className="w-full rounded border border-slate-200 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900" value={o.ad} onChange={e => g({ ad: e.target.value })} /></td>
                          <td><select aria-label="Cinsiyet" className="rounded border border-slate-200 px-1 py-1 dark:border-slate-700 dark:bg-slate-900" value={o.cinsiyet} onChange={e => g({ cinsiyet: e.target.value as Cinsiyet })}><option value="">—</option><option value="K">Kız</option><option value="E">Erkek</option></select></td>
                          <td><input aria-label="Boy" type="number" className="w-16 rounded border border-slate-200 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900" value={o.boy} onChange={e => g({ boy: e.target.value })} /></td>
                          <td><input type="checkbox" aria-label="Sabit koltuk" checked={o.sabit} disabled={!koltuk} title={koltuk ? '' : 'Önce bir koltuğa yerleştir'} onChange={e => g({ sabit: e.target.checked })} /></td>
                          <td className="whitespace-nowrap text-xs text-slate-500">{koltuk ? koltukAdi(p, koltuk) : '—'}</td>
                          <td><button type="button" className="px-2 text-red-600" aria-label={`${o.ad} sil`} onClick={() => degistir(q => ({ ...q, ogrenciler: q.ogrenciler.filter(x => x.id !== o.id), ayriCiftler: q.ayriCiftler.filter(c => !c.includes(o.id)) }))}>✕</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="grid gap-2">
                <label htmlFor="yapistir" className="etiket">Toplu ekle (her satıra: No Ad Soyad, isteğe bağlı K/E ve boy)</label>
                <textarea id="yapistir" className="girdi min-h-24" value={yapistir} onChange={e => setYapistir(e.target.value)} placeholder={'101 Ayşe Demir K 152\n102 Mehmet Yıldız E 160'} />
                <div className="flex flex-wrap gap-2">
                  <Buton type="button" disabled={!yapistir.trim()} onClick={() => { const l = ogrenciSatirlari(yapistir); degistir(q => ({ ...q, ogrenciler: [...q.ogrenciler, ...l] })); setYapistir(''); setDurum({ tur: 'basari', m: `${l.length} öğrenci eklendi.` }); }}>Listeye ekle</Buton>
                  <Buton type="button" tur="ikincil" onClick={() => degistir(q => ({ ...q, ogrenciler: [...q.ogrenciler, { id: Math.random().toString(36).slice(2, 9), no: '', ad: 'Yeni öğrenci', cinsiyet: '', boy: '', sabit: false }] }))}>Tek öğrenci ekle</Buton>
                  <Buton type="button" tur="ikincil" onClick={() => window.confirm('Liste 30 kişilik örnek sınıfla değiştirilsin mi?') && degistir(q => ({ ...q, ogrenciler: ornekSinif().ogrenciler, yerlesim: {}, ayriCiftler: [] }))}>30 kişilik örnek</Buton>
                </div>
              </div>
              <div className="grid gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="etiket">Yan yana oturmasın</p>
                <div className="flex flex-wrap items-center gap-2">
                  {[0, 1].map(i => (
                    <select key={i} aria-label={`${i + 1}. öğrenci`} className="girdi w-auto" value={cift[i]} onChange={e => setCift(i === 0 ? [e.target.value, cift[1]] : [cift[0], e.target.value])}>
                      <option value="">Öğrenci seç</option>{p.ogrenciler.map(o => <option key={o.id} value={o.id}>{o.ad}</option>)}
                    </select>
                  ))}
                  <Buton type="button" tur="ikincil" disabled={!cift[0] || !cift[1] || cift[0] === cift[1]} onClick={() => { degistir(q => ({ ...q, ayriCiftler: [...q.ayriCiftler, cift] })); setCift(['', '']); }}>Ekle</Buton>
                </div>
                {p.ayriCiftler.map(([a, b], i) => (
                  <span key={i} className="flex items-center gap-2 text-sm">{ogrMap.get(a)?.ad} ↔ {ogrMap.get(b)?.ad}
                    <button type="button" className="text-red-600" onClick={() => degistir(q => ({ ...q, ayriCiftler: q.ayriCiftler.filter((_, k) => k !== i) }))}>kaldır</button></span>
                ))}
              </div>
            </div>
          </>
        )}

        {adim === 3 && (
          <div className="kart grid gap-4">
            <h2 className="font-semibold">Çıktı</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Excel dosyasında iki sayfa olur: tek sayfaya sığan sınıf krokisi ve alfabetik oturma listesi.</p>
            {yerlesen < p.ogrenciler.length && <Uyari tur="dikkat">{p.ogrenciler.length - yerlesen} öğrenci henüz yerleşmedi; listede “Yerleşmedi” olarak görünür.</Uyari>}
            <div className="flex flex-wrap gap-2">
              <Buton type="button" tur="vurgu" yukleniyor={yuk} onClick={excel}>Excel olarak indir</Buton>
              {kaydet ? <Buton type="button" tur="ikincil" yukleniyor={yuk} onClick={kaydetTikla}>Planı kaydet</Buton>
                : !kullanici && <Link to="/giris?donus=/oturma-plani" className="inline-flex min-h-11 items-center px-3 font-semibold text-marka-800 hover:underline dark:text-marka-300">Kaydetmek için giriş yap</Link>}
            </div>
            <SinifCizimi p={p} mod="yerlesim" />
          </div>
        )}
      </div>
    </DndContext>
  );
}
