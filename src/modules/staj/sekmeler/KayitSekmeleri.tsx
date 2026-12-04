import { useState } from 'react';
import { Alan, Buton, SecimAlani, Uyari } from '@/components/ui';
import { hataMesaji } from '@/lib/hatalar';
import { Bos, GunSecici, KucukBtn, Liste, Satir, useStaj } from '../ortak';
import { kaydet, ogrenciSil, sil } from '../servis';
import type { Isletme, StajOgrencisi } from '../types';

const BOS_ISLETME: Omit<Isletme, 'id'> = { ad: '', adres: '', yetkili: '', egitici: '', telefon: '', alan: '', dal: '', egitimGunleri: [3, 4, 5], koordinatorlukGunleri: [3], sozlesmeTarihi: '' };

export function IsletmelerSekmesi() {
  const { isletmeler, ogrenciler, profil } = useStaj();
  const [form, setForm] = useState<(Omit<Isletme, 'id'> & { id?: string }) | null>(null);
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);
  const kaydetTikla = async () => {
    if (!form?.ad.trim()) return setHata('İşletme adını yaz.');
    setYuk(true); setHata('');
    try {
      const { id, ...v } = form;
      const yeniId = await kaydet('stajIsletmeleri', id ?? null, v);
      // Öğrenci panelinde görünen işletme adını güncelle
      await Promise.all(ogrenciler.filter(o => o.isletmeId === yeniId && o.isletmeAdi !== v.ad).map(o => kaydet('stajOgrencileri', o.id, { isletmeAdi: v.ad })));
      setForm(null);
    } catch (e) { setHata(hataMesaji(e)); } finally { setYuk(false); }
  };
  return (
    <div className="grid gap-4">
      {form ? (
        <div className="kart grid gap-4 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{form.id ? 'İşletmeyi düzenle' : 'Yeni işletme'}</h2>
          <div className="sm:col-span-2"><Alan id="i-ad" etiket="İşletme adı" required value={form.ad} onChange={e => setForm({ ...form, ad: e.target.value })} /></div>
          <div className="sm:col-span-2"><Alan id="i-adres" etiket="Adres" value={form.adres} onChange={e => setForm({ ...form, adres: e.target.value })} /></div>
          <Alan id="i-yetkili" etiket="İşletme yetkilisi" value={form.yetkili} onChange={e => setForm({ ...form, yetkili: e.target.value })} />
          <Alan id="i-egitici" etiket="Usta öğretici / eğitici personel" value={form.egitici} onChange={e => setForm({ ...form, egitici: e.target.value })} />
          <Alan id="i-tel" etiket="Telefon" type="tel" value={form.telefon} onChange={e => setForm({ ...form, telefon: e.target.value })} />
          <Alan id="i-soz" etiket="Sözleşme tarihi" type="date" value={form.sozlesmeTarihi} onChange={e => setForm({ ...form, sozlesmeTarihi: e.target.value })} />
          <Alan id="i-alan" etiket="Alan" value={form.alan} placeholder={profil.brans} onChange={e => setForm({ ...form, alan: e.target.value })} />
          <Alan id="i-dal" etiket="Dal" value={form.dal} onChange={e => setForm({ ...form, dal: e.target.value })} />
          <GunSecici etiket="Öğrencilerin işletmede olduğu günler" deger={form.egitimGunleri} degisti={g => setForm({ ...form, egitimGunleri: g })} />
          <GunSecici etiket="Koordinatörlük (ziyaret) günleri" deger={form.koordinatorlukGunleri} degisti={g => setForm({ ...form, koordinatorlukGunleri: g })} />
          {hata && <div className="sm:col-span-2"><Uyari tur="hata">{hata}</Uyari></div>}
          <div className="flex gap-2 sm:col-span-2"><Buton type="button" yukleniyor={yuk} onClick={kaydetTikla}>Kaydet</Buton><Buton type="button" tur="hayalet" onClick={() => setForm(null)}>Vazgeç</Buton></div>
        </div>
      ) : <Buton type="button" tur="vurgu" className="justify-self-start" onClick={() => setForm({ ...BOS_ISLETME, alan: profil.brans })}>+ İşletme ekle</Buton>}
      {isletmeler.length === 0 ? <Bos>Henüz işletme yok.</Bos> : (
        <Liste>
          {isletmeler.map(i => (
            <Satir key={i.id} sag={<><KucukBtn onClick={() => setForm(i)}>Düzenle</KucukBtn><KucukBtn tehlike onClick={() => {
              if (ogrenciler.some(o => o.isletmeId === i.id)) return setHata('Bu işletmeye bağlı öğrenciler var; önce öğrencileri başka işletmeye aktar.');
              if (window.confirm(`“${i.ad}” silinsin mi?`)) sil('stajIsletmeleri', i.id).catch(e => setHata(hataMesaji(e)));
            }}>Sil</KucukBtn></>}>
              <p className="font-semibold">{i.ad}</p>
              <p className="text-sm text-slate-500">{ogrenciler.filter(o => o.isletmeId === i.id).length} öğrenci · {i.egitici || i.yetkili || 'eğitici girilmedi'} · {i.telefon}</p>
            </Satir>
          ))}
        </Liste>
      )}
      {hata && !form && <Uyari tur="hata">{hata}</Uyari>}
    </div>
  );
}

const BOS_OGRENCI = (okulAdi: string, ogretmenAdi: string, alan: string): Omit<StajOgrencisi, 'id'> => ({ ad: '', no: '', sinif: '12/A', alan, dal: '', isletmeId: '', veliAd: '', veliTel: '', kod: null, kodYili: null, isletmeAdi: '', okulAdi, ogretmenAdi });

export function OgrencilerSekmesi() {
  const { isletmeler, ogrenciler, profil, isletme } = useStaj();
  const [form, setForm] = useState<(Omit<StajOgrencisi, 'id'> & { id?: string }) | null>(null);
  const [toplu, setToplu] = useState('');
  const [topluIsletme, setTopluIsletme] = useState('');
  const [topluSinif, setTopluSinif] = useState('12/A');
  const [durum, setDurum] = useState<{ tur: 'hata' | 'basari'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);
  const okulAdi = `${profil.ilce} ${profil.okulAdi}`.trim();

  const kaydetTikla = async () => {
    if (!form?.ad.trim()) return setDurum({ tur: 'hata', m: 'Ad soyad yaz.' });
    setYuk(true);
    try { const { id, ...v } = form; await kaydet('stajOgrencileri', id ?? null, { ...v, isletmeAdi: isletme(v.isletmeId)?.ad ?? '', okulAdi, ogretmenAdi: profil.adSoyad }); setForm(null); setDurum(null); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };
  const topluEkle = async () => {
    const satirlar = toplu.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    setYuk(true);
    try {
      for (const s of satirlar) {
        const m = s.match(/^(\d+)[\s.\t;,-]+(.+)$/);
        await kaydet('stajOgrencileri', null, { ...BOS_OGRENCI(okulAdi, profil.adSoyad, profil.brans), no: m ? m[1] : '', ad: (m ? m[2] : s).replace(/\t/g, ' ').trim(), sinif: topluSinif, isletmeId: topluIsletme, isletmeAdi: isletme(topluIsletme)?.ad ?? '' });
      }
      setToplu(''); setDurum({ tur: 'basari', m: `${satirlar.length} öğrenci eklendi.` });
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };

  return (
    <div className="grid gap-4">
      {form ? (
        <div className="kart grid gap-4 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{form.id ? 'Öğrenciyi düzenle' : 'Yeni öğrenci'}</h2>
          <Alan id="o-ad" etiket="Ad soyad" required value={form.ad} onChange={e => setForm({ ...form, ad: e.target.value })} />
          <Alan id="o-no" etiket="Okul no" value={form.no} onChange={e => setForm({ ...form, no: e.target.value })} />
          <Alan id="o-sinif" etiket="Sınıf / şube" value={form.sinif} onChange={e => setForm({ ...form, sinif: e.target.value })} />
          <SecimAlani id="o-isl" etiket="İşletme" value={form.isletmeId} onChange={e => setForm({ ...form, isletmeId: e.target.value })}><option value="">Seçilmedi</option>{isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}</option>)}</SecimAlani>
          <Alan id="o-alan" etiket="Alan" value={form.alan} onChange={e => setForm({ ...form, alan: e.target.value })} />
          <Alan id="o-dal" etiket="Dal" value={form.dal} onChange={e => setForm({ ...form, dal: e.target.value })} />
          <Alan id="o-veli" etiket="Veli adı soyadı" value={form.veliAd} onChange={e => setForm({ ...form, veliAd: e.target.value })} />
          <Alan id="o-velitel" etiket="Veli telefonu" type="tel" value={form.veliTel} onChange={e => setForm({ ...form, veliTel: e.target.value })} />
          {durum && <div className="sm:col-span-2"><Uyari tur={durum.tur}>{durum.m}</Uyari></div>}
          <div className="flex gap-2 sm:col-span-2"><Buton type="button" yukleniyor={yuk} onClick={kaydetTikla}>Kaydet</Buton><Buton type="button" tur="hayalet" onClick={() => setForm(null)}>Vazgeç</Buton></div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Buton type="button" tur="vurgu" onClick={() => setForm(BOS_OGRENCI(okulAdi, profil.adSoyad, profil.brans))}>+ Öğrenci ekle</Buton>
        </div>
      )}
      {!form && (
        <details className="kart">
          <summary className="cursor-pointer font-semibold">Toplu ekle (e-Okul listesinden)</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="toplu" className="etiket">Her satıra: No Ad Soyad</label><textarea id="toplu" className="girdi min-h-28" value={toplu} onChange={e => setToplu(e.target.value)} placeholder={'123 Ayşe Yılmaz\n145 Zeynep Kaya'} /></div>
            <Alan id="t-sinif" etiket="Sınıf / şube" value={topluSinif} onChange={e => setTopluSinif(e.target.value)} />
            <SecimAlani id="t-isl" etiket="İşletme" value={topluIsletme} onChange={e => setTopluIsletme(e.target.value)}><option value="">Sonra seçeceğim</option>{isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}</option>)}</SecimAlani>
            <Buton type="button" className="justify-self-start" disabled={!toplu.trim()} yukleniyor={yuk} onClick={topluEkle}>Ekle</Buton>
          </div>
        </details>
      )}
      {durum && !form && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      {ogrenciler.length === 0 ? <Bos>Henüz öğrenci yok.</Bos> : (
        <Liste>
          {ogrenciler.map(o => (
            <Satir key={o.id} sag={<><KucukBtn onClick={() => setForm(o)}>Düzenle</KucukBtn><KucukBtn tehlike onClick={() => window.confirm(`${o.ad} silinsin mi? Giriş kodu da geçersiz olur.`) && ogrenciSil(o).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }))}>Sil</KucukBtn></>}>
              <p className="font-semibold">{o.no} {o.ad}</p>
              <p className="text-sm text-slate-500">{o.sinif} · {isletme(o.isletmeId)?.ad ?? <span className="text-vurgu-700">işletme seçilmedi</span>}{o.veliTel ? ` · veli ${o.veliTel}` : ''}</p>
            </Satir>
          ))}
        </Liste>
      )}
    </div>
  );
}
