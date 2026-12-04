import type { Unite } from '@/modules/plans/types';

/**
 * Müfredatı düz metinle düzenlemek için biçim:
 *   # Ünite adı
 *   - Konu adı | 4            (4 = temel haftalık saatteki toplam ders saati)
 *     * Kazanım metni
 *     * [MAT.9.1.1] Kodlu kazanım metni
 */
export function uniteleriMetneCevir(u: Unite[]): string {
  return u.map(x => [`# ${x.ad}`, ...x.konular.flatMap(k => [`- ${k.ad} | ${k.saat}`, ...k.kazanimlar.map(z => `  * ${z.kod ? `[${z.kod}] ` : ''}${z.metin}`)])].join('\n')).join('\n\n');
}

export function metniUnitelereCevir(metin: string): { uniteler: Unite[]; hatalar: string[] } {
  const uniteler: Unite[] = [];
  const hatalar: string[] = [];
  metin.split(/\r?\n/).forEach((ham, i) => {
    const s = ham.trim();
    if (!s) return;
    if (s.startsWith('#')) { uniteler.push({ ad: s.replace(/^#+\s*/, ''), konular: [] }); return; }
    const u = uniteler[uniteler.length - 1];
    if (s.startsWith('-')) {
      if (!u) { hatalar.push(`${i + 1}. satır: konudan önce “# Ünite” satırı olmalı.`); return; }
      const [ad, saat] = s.replace(/^-\s*/, '').split('|').map(x => x.trim());
      const n = Number(saat);
      if (!saat || !Number.isFinite(n) || n <= 0) hatalar.push(`${i + 1}. satır: “${ad}” için saat yazılmamış (ör. “- ${ad} | 4”).`);
      u.konular.push({ ad, saat: n > 0 ? n : 2, kazanimlar: [] });
      return;
    }
    if (s.startsWith('*')) {
      const k = u?.konular[u.konular.length - 1];
      if (!k) { hatalar.push(`${i + 1}. satır: kazanımdan önce “- Konu | saat” satırı olmalı.`); return; }
      const m = s.replace(/^\*\s*/, '').match(/^\[([^\]]+)\]\s*(.*)$/);
      k.kazanimlar.push(m ? { kod: m[1].trim(), metin: m[2].trim() } : { metin: s.replace(/^\*\s*/, '') });
      return;
    }
    hatalar.push(`${i + 1}. satır anlaşılamadı: “${s.slice(0, 40)}” (#, - ya da * ile başlamalı).`);
  });
  return { uniteler, hatalar };
}
