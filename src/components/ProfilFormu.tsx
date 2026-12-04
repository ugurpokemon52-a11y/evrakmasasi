import type { ReactNode } from 'react';
import { Alan, SecimAlani } from '@/components/ui';
import { BRANSLAR } from '@/lib/branslar';
import OkulSecici from '@/modules/schools/OkulSecici';
import { KADEMELER, type Kademe, type ProfilAlanlari } from '@/types/kullanici';

interface Props { deger: ProfilAlanlari; degisti: (d: ProfilAlanlari) => void; ust?: ReactNode }

/** Kayıt, profil tamamlama ve profil düzenleme ekranlarının ortak alanları. */
export default function ProfilFormu({ deger, degisti, ust }: Props) {
  const set = <K extends keyof ProfilAlanlari>(k: K, v: ProfilAlanlari[K]) => degisti({ ...deger, [k]: v });
  return (
    <div className="grid gap-4">
      {ust}
      <Alan id="adSoyad" etiket="Ad soyad" required autoComplete="name" value={deger.adSoyad} onChange={e => set('adSoyad', e.target.value)}
        ipucu="Belgelerdeki imza alanlarına bu ad yazılır." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Alan id="brans" etiket="Branş" required list="brans-listesi" value={deger.brans} onChange={e => set('brans', e.target.value)} placeholder="Yazmaya başlayın" />
          <datalist id="brans-listesi">{BRANSLAR.map(b => <option key={b} value={b} />)}</datalist>
        </div>
        <SecimAlani id="kademe" etiket="Kademe" required value={deger.kademe} onChange={e => set('kademe', e.target.value as Kademe)}>
          <option value="">Kademe seçin</option>
          {KADEMELER.map(k => <option key={k.deger} value={k.deger}>{k.ad}</option>)}
        </SecimAlani>
      </div>
      <OkulSecici zorunlu deger={deger} degisti={o => degisti({ ...deger, ...o })} />
      <Alan id="mudurAdi" etiket="Okul müdürünün adı soyadı" required value={deger.mudurAdi} onChange={e => set('mudurAdi', e.target.value)}
        ipucu="Belgelerin “Uygundur” bölümüne yazılır." />
    </div>
  );
}
