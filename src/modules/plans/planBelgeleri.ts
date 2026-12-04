import { buyukHarfTR, GUNLER, isoGun, tarihTR } from '@/lib/format';
import type { KullaniciProfili } from '@/types/kullanici';
import type { Belge, Blok, Hucre } from '@/modules/documents/model';
import { haftaEtiketi, haftalar, takvim, type Hafta } from './takvim';
import type { Plan } from './types';

export const okulBasligi = (p: Pick<KullaniciProfili, 'ilce' | 'okulAdi'>) => buyukHarfTR(`${p.ilce} ${p.okulAdi}`.trim());
const ogretmenListesi = (plan: Plan, profil: KullaniciProfili) =>
  (plan.ogretmenler || profil.adSoyad).split(',').map(s => s.trim()).filter(Boolean);

export function planHaftalari(plan: Plan): Hafta[] {
  return haftalar(takvim(plan.egitimYili), plan.baslangic ?? undefined);
}

export function yillikPlanBasligi(plan: Plan, profil: KullaniciProfili) {
  return `${plan.egitimYili} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(profil.okulAdi)} ${plan.sinif}. SINIF${plan.sube ? ' ' + buyukHarfTR(plan.sube) + ' ŞUBESİ' : ''} ${buyukHarfTR(plan.dersAdi)} DERSİ ÜNİTELENDİRİLMİŞ YILLIK PLANI${plan.acikLise ? ' (AÇIK LİSE)' : ''}`;
}

export function yillikPlanBelgesi(plan: Plan, profil: KullaniciProfili): Belge {
  const V = plan.varsayilan;
  const satirlar: Hucre[][] = [];
  let sonAy = '';
  for (const h of planHaftalari(plan)) {
    const ay = h.ay === sonAy ? '' : buyukHarfTR(h.ay);
    sonAy = h.ay;
    if (h.tatil) { satirlar.push([{ metin: ay, kalin: true, hiza: 'orta' }, { metin: haftaEtiketi(h), hiza: 'orta' }, { metin: h.tatil, birlestir: 7, kalin: true, hiza: 'orta', dolgu: true }]); continue; }
    const w = plan.haftalar[h.bas] ?? {};
    const notlar = [...new Set([h.kismiTatil, plan.sinavHaftalari.includes(h.bas) ? 'Yazılı sınav haftası' : null, ...(w.aciklama ?? '').split(/,\s*/)].filter(Boolean))].join(', ');
    satirlar.push([
      { metin: ay, kalin: true, hiza: 'orta' }, { metin: `${h.no}. Hafta\n${haftaEtiketi(h)}`, hiza: 'orta' }, { metin: w.sure || String(plan.haftalikSaat), hiza: 'orta' },
      [w.unite, w.konu].filter(Boolean).join('\n'), w.kazanim ?? '', w.yontem || V.yontem, w.arac || V.arac, w.degerlendirme || V.degerlendirme, notlar
    ]);
  }
  return {
    baslik: `${plan.egitimYili} ${plan.sinif}. Sınıf${plan.sube ? ' ' + plan.sube : ''} ${plan.dersAdi}${plan.acikLise ? ' (Açık Lise)' : ''} Yıllık Plan`,
    yatay: true,
    bloklar: [
      { t: 'baslik', metin: yillikPlanBasligi(plan, profil), seviye: 1 },
      { t: 'bosluk' },
      { t: 'tablo', kucuk: true, basliklar: ['AY', 'HAFTA', 'SÜRE', 'ÜNİTE / KONU', 'KAZANIMLAR / ÖĞRENME ÇIKTILARI', 'YÖNTEM VE TEKNİKLER', 'ARAÇ-GEREÇ', 'DEĞERLENDİRME', 'BELİRLİ GÜN VE HAFTALAR / AÇIKLAMA'], genislikler: [6, 9, 5, 17, 20, 11, 10, 11, 11], satirlar },
      { t: 'paragraf', metin: `Bu plan, öğretim programı ve ${plan.egitimYili} eğitim öğretim yılı çalışma takvimi esas alınarak hazırlanmıştır. Belirli gün ve haftalar ilgili konularla ilişkilendirilerek işlenecektir.`, boyut: 'kucuk' },
      { t: 'imza', kisiler: ogretmenListesi(plan, profil).map(ad => ({ ad, gorev: 'Ders Öğretmeni' })) },
      { t: 'onay', mudur: profil.mudurAdi, tarih: tarihTR(plan.onayTarihi) }
    ]
  };
}

/** Yıllık plandaki bir haftanın her ders günü için ayrı günlük plan sayfası üretir. */
export function gunlukPlanBelgesi(plan: Plan, haftaBas: string, profil: KullaniciProfili): Belge {
  const h = planHaftalari(plan).find(x => x.bas === haftaBas);
  if (!h || h.tatil) throw new Error('Bu hafta tatil; günlük plan üretilemez.');
  const w = plan.haftalar[haftaBas] ?? {};
  const V = plan.varsayilan;
  const gunler = (plan.dersGunleri.length ? plan.dersGunleri : [{ gun: 1, saat: plan.haftalikSaat }]).filter(g => h.dersGunleri.includes(g.gun));
  if (!gunler.length) throw new Error('Bu haftada dersin işlendiği gün tatile denk geliyor.');
  const [y, m, g0] = h.bas.split('-').map(Number);
  const konu = w.konu || 'Konu girilmedi';
  const kazanim = w.kazanim || 'Kazanım girilmedi';
  const bloklar: Blok[] = [];
  gunler.forEach((g, i) => {
    const gunTarih = new Date(y, m - 1, g0 + g.gun - 1);
    if (i) bloklar.push({ t: 'sayfaSonu' });
    bloklar.push(
      { t: 'baslik', metin: okulBasligi(profil), seviye: 1 },
      { t: 'baslik', metin: `${plan.dersAdi.toLocaleUpperCase('tr-TR')} DERSİ GÜNLÜK PLANI${plan.acikLise ? ' (AÇIK LİSE)' : ''}`, seviye: 2 },
      { t: 'paragraf', metin: 'BÖLÜM I', kalin: true, hiza: 'sol' },
      { t: 'bilgi', ikiSutun: true, satirlar: [
        ['Tarih', `${tarihTR(isoGun(gunTarih))} ${GUNLER[gunTarih.getDay()]}`], ['Hafta', `${h.no}. hafta (${haftaEtiketi(h)})`],
        ['Ders', plan.dersAdi], ['Sınıf / Şube', `${plan.sinif}${plan.sube ? ' / ' + plan.sube : ''}`],
        ['Süre', `${g.saat} ders saati (${g.saat * 40} dk)`], ['Ünite', w.unite || '—']
      ] },
      { t: 'paragraf', metin: 'BÖLÜM II', kalin: true, hiza: 'sol' },
      { t: 'bilgi', satirlar: [
        ['Konu', konu], ['Kazanımlar / öğrenme çıktıları', kazanim], ['Yöntem ve teknikler', w.yontem || V.yontem],
        ['Araç-gereç ve kaynaklar', w.arac || V.arac]
      ] },
      { t: 'paragraf', metin: 'BÖLÜM III — ÖĞRENME-ÖĞRETME SÜRECİ', kalin: true, hiza: 'sol' },
      { t: 'tablo', genislikler: [22, 78], satirlar: [
        [{ metin: 'Giriş\n(dikkat çekme, güdüleme)', kalin: true }, `Öğrencilerin ön bilgileri “${konu.split('\n')[0]}” ile ilgili sorularla yoklanır. Konunun günlük yaşamla ve meslekle ilişkisi örnek bir durumla gösterilerek dikkat çekilir. Dersin hedefleri öğrencilerle paylaşılır.`],
        [{ metin: 'Gelişme', kalin: true }, `Konu ${(w.yontem || V.yontem).toLocaleLowerCase('tr-TR')} yöntemleriyle işlenir. Kazanımlara yönelik örnekler ve uygulamalar yapılır; öğrencilerin soru sormasına ve tartışmasına fırsat verilir. Gerekli yerlerde ${(w.arac || V.arac).toLocaleLowerCase('tr-TR')} kullanılır.`],
        [{ metin: 'Sonuç', kalin: true }, 'Dersin ana noktaları öğrencilerle birlikte özetlenir. Anlaşılmayan noktalar tekrar edilir ve bir sonraki dersin konusu hakkında bilgi verilir.']
      ] },
      { t: 'paragraf', metin: 'BÖLÜM IV — ÖLÇME VE DEĞERLENDİRME', kalin: true, hiza: 'sol' },
      { t: 'tablo', genislikler: [22, 78], satirlar: [
        [{ metin: 'Değerlendirme', kalin: true }, w.degerlendirme || V.degerlendirme],
        [{ metin: 'Açıklamalar', kalin: true }, [h.kismiTatil, w.aciklama].filter(Boolean).join(', ') || '—']
      ] },
      { t: 'imza', kisiler: [{ ad: profil.adSoyad, gorev: `${profil.brans} Öğretmeni` }, { ust: 'UYGUNDUR', ad: profil.mudurAdi, gorev: 'Okul Müdürü' }] }
    );
  });
  return { baslik: `${plan.sinif}. Sınıf ${plan.dersAdi} ${h.no}. Hafta Günlük Planları`, bloklar };
}
