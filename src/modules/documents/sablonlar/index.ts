import { aylikRehberlik, kulupRapor, kulupYillik, okulTemelli, sosyalEtkinlik } from './etkinlik';
import { bep, bepGelisim } from './ozelEgitim';
import { HAZIR_SABLONLAR } from './hazir';
import type { Sablon } from './tip';
import { sok, zumre } from './toplanti';

export const SABLONLAR: Sablon[] = [zumre, sok, bep, bepGelisim, kulupYillik, kulupRapor, sosyalEtkinlik, aylikRehberlik, okulTemelli, ...HAZIR_SABLONLAR];
export const sablon = (id: string) => SABLONLAR.find(s => s.id === id);
export type { Sablon, Veri } from './tip';
