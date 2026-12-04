import { belirliGunler, haftalar, takvim } from './takvim';
import type { HaftaIcerik, MufredatDersi } from './types';

/**
 * Müfredattaki konuları ders haftalarına sırayla dağıtır.
 * Konu saatleri temel haftalık saate göre yazılır; başka bir varyantta orantılı ölçeklenir.
 * Konular bittikten sonra kalan haftalar "genel tekrar" olarak doldurulur.
 */
export function mufredatiDagit(ders: MufredatDersi, haftalikSaat: number, egitimYili: string, baslangic: string | null): Record<string, HaftaIcerik> {
  const oran = haftalikSaat / (ders.haftalikSaatler[0] || haftalikSaat);
  const kuyruk = ders.uniteler.flatMap(u => u.konular.map(k => ({ unite: u.ad, konu: k.ad, kalan: Math.max(1, Math.round(k.saat * oran)), kazanim: k.kazanimlar.map(x => (x.kod ? `${x.kod} ` : '') + x.metin).join('\n') })));
  const sonuc: Record<string, HaftaIcerik> = {};
  const dersHaftalari = haftalar(takvim(egitimYili), baslangic ?? undefined).filter(h => h.no !== null);

  let i = 0;
  for (const h of dersHaftalari) {
    // Hafta içinde tatil günü varsa kapasite gün oranında azalır (en az 1 saat).
    const kapasite = Math.max(1, Math.round(haftalikSaat * (h.dersGunleri.length / 5)));
    let bos = kapasite;
    const uniteler: string[] = [], konular: string[] = [], kazanimlar: string[] = [];
    while (bos > 0 && i < kuyruk.length) {
      const k = kuyruk[i];
      const al = Math.min(bos, k.kalan);
      if (!uniteler.includes(k.unite)) uniteler.push(k.unite);
      if (!konular.includes(k.konu)) { konular.push(k.konu); if (k.kazanim && !kazanimlar.includes(k.kazanim)) kazanimlar.push(k.kazanim); }
      k.kalan -= al; bos -= al;
      if (k.kalan <= 0) i++;
    }
    const icerik: HaftaIcerik = konular.length
      ? { unite: uniteler.join('\n'), konu: konular.join('\n'), kazanim: kazanimlar.join('\n'), sure: String(kapasite) }
      : { unite: 'Genel tekrar', konu: 'Yıl içinde işlenen konuların tekrarı ve değerlendirilmesi', kazanim: 'Öğrenilenleri bütüncül olarak değerlendirir.', sure: String(kapasite) };
    const bg = belirliGunler(h);
    if (bg.length) icerik.aciklama = bg.join(', ');
    sonuc[h.bas] = icerik;
  }
  return sonuc;
}

/** Müfredatı olmayan ders için yapıştırılan satırları haftalara dağıtır: "Ünite | Konu | Kazanım". */
export function satirlariDagit(metin: string, haftaBaslari: string[], mevcut: Record<string, HaftaIcerik>, baslangicIndeksi = 0, ustuneYaz = true) {
  const yeni = { ...mevcut };
  const satirlar = metin.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  let i = baslangicIndeksi, n = 0;
  for (const s of satirlar) {
    while (i < haftaBaslari.length && !ustuneYaz && yeni[haftaBaslari[i]]?.konu) i++;
    if (i >= haftaBaslari.length) break;
    const p = s.split(/\t|\s*\|\s*/);
    const h = { ...(yeni[haftaBaslari[i]] ?? {}) };
    if (p.length >= 2) { h.unite = p[0]; h.konu = p[1]; if (p[2]) h.kazanim = p.slice(2).join(' '); } else h.konu = p[0];
    yeni[haftaBaslari[i]] = h; i++; n++;
  }
  return { haftalar: yeni, yerlesen: n, toplam: satirlar.length };
}
