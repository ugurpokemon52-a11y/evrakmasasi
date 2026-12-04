import { buyukHarfTR, tarihTR } from '@/lib/format';
import type { KullaniciProfili } from '@/types/kullanici';
import type { Blok } from '../model';
import { bugun, imzaGruplari, l, m, maddeler, okulUst, satirlarG, yil, type Sablon, type Veri } from './tip';

const ZUMRE_GUNDEM: Record<string, [string, string][]> = {
  'Dönem başı': [
    ['Açılış ve yoklama', 'Zümre başkanı toplantıyı açtı, yoklama yapıldı ve zümre öğretmenlerinin tamamının toplantıya katıldığı görüldü.'],
    ['Bir önceki toplantıda alınan kararların gözden geçirilmesi', 'Geçen dönem sonunda alınan kararlar okundu; uygulananlar ve uygulanamayanlar nedenleriyle değerlendirildi.'],
    ['Mevzuat ve öğretim programlarının incelenmesi', 'Ortaöğretim kurumları yönetmeliği, derslerin öğretim programları ve ilgili genelgeler incelendi. Programlardaki değişiklikler zümreye aktarıldı.'],
    ['Yıllık planların hazırlanması', 'Yıllık planlar çalışma takvimine göre hazırlandı. Konuların haftalara dağılımında tatil haftaları ve sınav dönemleri dikkate alındı.'],
    ['Ölçme ve değerlendirme', 'Yazılı ve uygulamalı sınavların sayısı, tarihleri ve ortak sınav yapılacak dersler mevzuata göre belirlendi. Yazılı sınavların açık uçlu sorulardan oluşmasına karar verildi.'],
    ['Öğretim yöntem ve teknikleri, araç-gereç ve kaynaklar', 'Derslerde öğrenci merkezli yöntemlerin kullanılmasına; MEB ders kitaplarının temel kaynak olarak kullanılmasına karar verildi.'],
    ['İş sağlığı ve güvenliği', 'Atölye ve laboratuvar kullanım kuralları gözden geçirildi; öğrencilerin ilk derslerde bilgilendirilmesine karar verildi.'],
    ['Belirli gün ve haftalar', 'Belirli gün ve haftaların ilgili derslerde işlenmesi kararlaştırıldı.'],
    ['Özel eğitim gereksinimi olan öğrenciler', 'Kaynaştırma/bütünleştirme yoluyla eğitim alan öğrenciler için BEP hazırlanmasına ve rehberlik servisiyle iş birliği yapılmasına karar verildi.'],
    ['Dilek ve temenniler', 'Yeni dönemin başarılı geçmesi dileğiyle toplantı sona erdi.']
  ],
  'Dönem ortası': [
    ['Açılış ve yoklama', 'Zümre başkanı toplantıyı açtı ve yoklama yapıldı.'],
    ['Dönem başı kararlarının uygulanma durumu', 'Dönem başında alınan kararların uygulanma durumu değerlendirildi.'],
    ['Yıllık planlara uyum', 'Yıllık planlara uygun ilerlendiği, gecikme olan konular için telafi yapılacağı belirtildi.'],
    ['Yapılan sınavların değerlendirilmesi', 'Yapılan sınavların sonuçları kazanım bazında incelendi; başarının düşük olduğu konular belirlendi.'],
    ['Başarıyı artırmaya yönelik önlemler', 'Başarısı düşük öğrencilere ek çalışma ve tekrar etkinlikleri yapılmasına karar verildi.'],
    ['Dilek ve temenniler', 'Toplantı iyi dileklerle sona erdi.']
  ],
  'Dönem sonu': [
    ['Açılış ve yoklama', 'Zümre başkanı toplantıyı açtı ve yoklama yapıldı.'],
    ['Dönem başı kararlarının değerlendirilmesi', 'Dönem başında alınan kararlar okunarak uygulanma durumları değerlendirildi.'],
    ['Öğrenci başarı durumunun değerlendirilmesi', 'Derslerin şubelere göre başarı oranları incelendi.'],
    ['Yıllık planların uygulanma durumu', 'Yıllık planlarda öngörülen konuların zamanında işlendiği görüldü.'],
    ['Karşılaşılan sorunlar ve çözüm önerileri', ''],
    ['Gelecek döneme yönelik öneriler', ''],
    ['Dilek ve temenniler', 'Toplantı iyi dileklerle sona erdi.']
  ]
};

const SOK_GUNDEM: [string, string][] = [
  ['Açılış ve yoklama', 'Kurul, okul müdürü/müdür yardımcısı başkanlığında toplandı ve yoklama yapıldı.'],
  ['Şubenin genel başarı durumu', 'Şubenin derslere göre başarı durumu incelendi.'],
  ['Başarısız öğrenciler ve alınacak önlemler', 'Başarısı düşük öğrencilerle bireysel görüşme yapılmasına, velilerin bilgilendirilmesine ve destekleme çalışmaları düzenlenmesine karar verildi.'],
  ['Devam-devamsızlık durumu', 'Devamsızlığı yüksek öğrenciler belirlendi; velileriyle iletişime geçilmesi kararlaştırıldı.'],
  ['Öğrencilerin davranış ve uyum durumu', ''],
  ['Rehberlik çalışmaları ve özel eğitim gereksinimi olan öğrenciler', 'Rehberlik servisinin çalışmaları ve BEP uygulanan öğrencilerin durumu değerlendirildi.'],
  ['Dilek ve temenniler', '']
];

const TOPLANTI_ALANLARI = [
  { tip: 'metin', ad: 'tarih', etiket: 'Tarih', yarim: true },
  { tip: 'metin', ad: 'saat', etiket: 'Saat', yarim: true },
  { tip: 'metin', ad: 'yer', etiket: 'Toplantı yeri', yarim: true },
  { tip: 'metin', ad: 'baskan', etiket: 'Toplantı başkanı', yarim: true }
] as const;

function toplantiBelgesi(baslik: string, v: Veri, p: KullaniciProfili, katilimciGorevAdi: string): Blok[] {
  const gundem = l(v, 'gundem');
  const kararlar = maddeler(v, 'kararlar');
  return [
    { t: 'baslik', metin: okulUst(p) },
    { t: 'baslik', metin: baslik, seviye: 2 },
    { t: 'bilgi', ikiSutun: true, satirlar: [['Toplantı no', m(v, 'toplantiNo')], ['Tarih / saat', `${tarihTR(m(v, 'tarih'))} ${m(v, 'saat')}`], ['Toplantı yeri', m(v, 'yer')], ['Toplantı başkanı', m(v, 'baskan')]] },
    { t: 'paragraf', metin: 'GÜNDEM MADDELERİ', kalin: true, hiza: 'sol' },
    { t: 'liste', numarali: true, maddeler: gundem.map(g => g.madde) },
    { t: 'paragraf', metin: 'GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ', kalin: true, hiza: 'sol' },
    ...gundem.map((g, i): Blok => ({ t: 'paragraf', metin: `${i + 1}. ${g.madde}: ${g.gorusme ?? ''}`, girinti: true })),
    ...(kararlar.length ? [{ t: 'paragraf', metin: 'ALINAN KARARLAR', kalin: true, hiza: 'sol' } as Blok, { t: 'liste', numarali: true, maddeler: kararlar } as Blok] : []),
    ...imzaGruplari(l(v, 'katilimcilar').map(k => ({ ad: k.ad, gorev: k[katilimciGorevAdi] }))),
    { t: 'onay', mudur: p.mudurAdi, tarih: tarihTR(m(v, 'tarih')) }
  ];
}

export const zumre: Sablon = {
  id: 'zumre',
  ad: 'Zümre öğretmenler kurulu tutanağı',
  aciklama: 'Dönem başı, ortası ve sonu için hazır gündem maddeleri ve görüşme metinleri.',
  kategori: 'Toplantı',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'secim', ad: 'donem', etiket: 'Toplantı', secenekler: ['Dönem başı', 'Dönem ortası', 'Dönem sonu'], yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'zumreAdi', etiket: 'Zümre (ders/alan)', yarim: true },
    { tip: 'metin', ad: 'toplantiNo', etiket: 'Toplantı no', yarim: true },
    ...TOPLANTI_ALANLARI.map(a => (a.ad === 'tarih' ? { ...a, tip: 'tarih' as const } : { ...a })),
    { tip: 'liste', ad: 'katilimcilar', etiket: 'Katılımcılar', alanlar: [{ ad: 'ad', etiket: 'Ad soyad' }, { ad: 'gorev', etiket: 'Görevi' }], ekleMetni: 'Öğretmen ekle' },
    { tip: 'liste', ad: 'gundem', etiket: 'Gündem ve görüşmeler', alanlar: [{ ad: 'madde', etiket: 'Gündem maddesi' }, { ad: 'gorusme', etiket: 'Görüşme', tip: 'uzunMetin' }], ekleMetni: 'Madde ekle' },
    { tip: 'maddeler', ad: 'kararlar', etiket: 'Alınan kararlar', ipucu: 'Her satıra bir karar yazın.' }
  ],
  varsayilan: p => ({
    donem: 'Dönem başı', egitimYili: yil(), zumreAdi: p.brans, toplantiNo: '1', tarih: bugun(), saat: '15.30', yer: 'Öğretmenler odası', baskan: p.adSoyad,
    katilimcilar: [{ ad: p.adSoyad, gorev: `${p.brans} Öğretmeni` }],
    gundem: satirlarG(ZUMRE_GUNDEM['Dönem başı']),
    kararlar: 'Yıllık planların çalışma takvimine göre uygulanmasına karar verildi.\nYazılı sınavların açık uçlu sorulardan oluşmasına karar verildi.'
  }),
  secimDegisince: { donem: v => ({ gundem: satirlarG(ZUMRE_GUNDEM[m(v, 'donem')] ?? ZUMRE_GUNDEM['Dönem başı']) }) },
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'zumreAdi')} ${m(v, 'donem')} Zümre Toplantı Tutanağı`,
  belge: (v, p) => ({
    baslik: `${m(v, 'egitimYili')} ${m(v, 'zumreAdi')} ${m(v, 'donem')} Zümre Toplantı Tutanağı`,
    bloklar: toplantiBelgesi(`${m(v, 'egitimYili')} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(m(v, 'zumreAdi'))} ZÜMRESİ ${buyukHarfTR(m(v, 'donem'))} ZÜMRE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI`, v, p, 'gorev')
  })
};

export const sok: Sablon = {
  id: 'sok',
  ad: 'Şube öğretmenler kurulu (ŞÖK) tutanağı',
  aciklama: 'Şubenin başarı, devam ve davranış durumunu değerlendiren kurul tutanağı.',
  kategori: 'Toplantı',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'metin', ad: 'sube', etiket: 'Sınıf / şube', yarim: true, ipucu: 'ör. 11/A' },
    { tip: 'secim', ad: 'donem', etiket: 'Dönem', secenekler: ['1. Dönem', '2. Dönem'], yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'toplantiNo', etiket: 'Toplantı no', yarim: true },
    ...TOPLANTI_ALANLARI.map(a => (a.ad === 'tarih' ? { ...a, tip: 'tarih' as const } : { ...a })),
    { tip: 'liste', ad: 'katilimcilar', etiket: 'Kurul üyeleri', alanlar: [{ ad: 'ad', etiket: 'Ad soyad' }, { ad: 'ders', etiket: 'Dersi / görevi' }], ekleMetni: 'Öğretmen ekle' },
    { tip: 'liste', ad: 'gundem', etiket: 'Gündem ve görüşmeler', alanlar: [{ ad: 'madde', etiket: 'Gündem maddesi' }, { ad: 'gorusme', etiket: 'Görüşme', tip: 'uzunMetin' }], ekleMetni: 'Madde ekle' },
    { tip: 'maddeler', ad: 'kararlar', etiket: 'Alınan kararlar', ipucu: 'Her satıra bir karar yazın.' }
  ],
  varsayilan: p => ({
    sube: '', donem: '1. Dönem', egitimYili: yil(), toplantiNo: '1', tarih: bugun(), saat: '15.30', yer: 'Öğretmenler odası', baskan: p.mudurAdi,
    katilimcilar: [{ ad: p.mudurAdi, ders: 'Okul Müdürü' }, { ad: p.adSoyad, ders: p.brans }],
    gundem: satirlarG(SOK_GUNDEM), kararlar: ''
  }),
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'sube')} ${m(v, 'donem')} ŞÖK Tutanağı`,
  belge: (v, p) => ({
    baslik: `${m(v, 'egitimYili')} ${m(v, 'sube')} ${m(v, 'donem')} ŞÖK Tutanağı`,
    bloklar: toplantiBelgesi(`${m(v, 'egitimYili')} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(m(v, 'donem'))} ${buyukHarfTR(m(v, 'sube'))} ŞUBESİ ŞUBE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI`, v, p, 'ders')
  })
};
