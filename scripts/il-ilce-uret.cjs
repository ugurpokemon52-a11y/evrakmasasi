// İl/ilçe listesini yeniden üretmek için:
//   npm i -D turkey-neighbourhoods && node scripts/il-ilce-uret.cjs
const fs = require('fs');
const t = require('turkey-neighbourhoods');
const d = t.getDistrictsOfEachCity();
const out = t.getCities().map(x => ({ kod: x.code, ad: x.name, ilceler: [...d[x.code]].sort((a, b) => a.localeCompare(b, 'tr')) }));
fs.writeFileSync('src/modules/schools/data/ilIlce.ts',
  '// Kaynak: turkey-neighbourhoods (MIT). scripts/il-ilce-uret.cjs ile üretildi.\n' +
  'export interface Il { kod: string; ad: string; ilceler: string[] }\n' +
  'export const ILLER: Il[] = ' + JSON.stringify(out) + ';\n');
console.log('Yazıldı:', out.length, 'il');
