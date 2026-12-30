import type { Copione } from '../banco/azioni';

type Talenti = readonly { slug: string; livello: number }[];
// Battlecry!, Warrior Jotunborn. Vale anche senza un'arma favorita.
export const faccePugno = (retaggio?: string) => retaggio === 'Warrior Jotunborn' ? 6 : 4;

// Divine Mysteries, Battle Harbinger Spells Per Day. Dal 5° restano i due ranghi più alti, fino a 8 e 9.
export function slotCredo(livello: number, rango: number) {
    const massimo = Math.min(9, Math.ceil(livello / 2));
    if (rango < 1 || rango > massimo || rango < massimo - 1) return 0;
    return (livello === 1 || livello === 3) && rango === massimo ? 1 : 2;
}
const presente = (voci: Talenti, livello: number, slug: string) => voci.some(v => v.slug === slug && v.livello <= livello);

// PC, Eternal Blessing e Bless. I copioni partono senza sospensioni e senza altri bonus di status al tiro.
export const bonusAttacco = (voci: Talenti, livello: number) => Number(presente(voci, livello, 'eternal-blessing'));
export const passoMAP = (agile: boolean, voci: Talenti, livello: number) =>
    !agile ? 5 : presente(voci, livello, 'agile-grace') ? 3 : 4;

// PC, Fighter Weapon Mastery e Weapon Legend. Il pugno appartiene al gruppo brawling.
export function gradoPugno(azioni: Copione, livello: number, comune: number) {
    const gruppi = azioni.filter(a => a.a === 'scelta classe' && a.livello <= livello
        && (a.tipo === 'fighterWeaponGroup' || a.tipo === 'fighterWeaponLegend'));
    const scelta = gruppi[gruppi.length - 1];
    if (scelta?.a !== 'scelta classe' || scelta.valore !== 'brawling') return comune;
    return Math.max(comune, scelta.tipo === 'fighterWeaponLegend' ? 4 : 3);
}

// Root Leshy sostituisce il valore della stirpe. Cryptomnesia è circostanza, non competenza.
export const pfStirpe = (retaggio: string | undefined, pf: number | undefined) => retaggio === 'Root Leshy' || retaggio === 'New Moon Sarangay' ? 10 : pf;
export const ricordi = (stirpe: string | undefined, grado: number) => Number(stirpe === 'Samsaran' && grado === 0);
