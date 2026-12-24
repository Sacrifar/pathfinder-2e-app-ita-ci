/**
 * PG di riferimento: Necromante, metodo letale Mietitore (reaper), umano, Int chiave, Leather e spada lunga.
 * Parte del Necromante Burattinaio (`./necromancer`): stesse caratteristiche, gradi, slot e armatura; cambiano i dati del metodo letale.
 *
 * Fonte: Impossible Magic, "Fatal Method" / "Reaper" (`PF 2e - Impossible Magic.txt` ~1791-1801): "Reaper's Edge: You become trained in martial
 * weapons and medium armor. At 11th level, you become an expert in martial weapons, and at 13th you become an expert in medium armor."
 * Il Mietitore non ha Thrall Proliferation (2 servitori per Create Thrall, non 3).
 * La CA resta quella con Leather (la categoria media è verificata dal grado `rank:armor:medium`).
 */
import type { ReferenceSpec } from '../referenceSpec';
import puppeteer from './necromancer';

const REAPER = 'u9U4ySRgjX77gwsq';
const BONE = '4Y2Bt7bvuOeptAqS';
// Longsword: Player Core, tabella delle armi marziali (gruppo spada, 1d8 T)
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    ...puppeteer,
    id: 'necromancer-reaper',
    source: 'Impossible Magic, Necromancer (NECROMANCER ADVANCEMENT), metodo letale Mietitore',
    classChoices: { classSpecializationId: [REAPER, BONE] },
    ranks: {
        ...puppeteer.ranks,
        armor: { ...puppeteer.ranks.armor, medium: [[1, 'T'], [13, 'E']] }, // Reaper's Edge: addestrato; esperto al 13°
        weapon: { ...puppeteer.ranks.weapon, martial: [[1, 'T'], [11, 'E']] }, // Reaper's Edge: addestrato; esperto all'11°
    },
    gear: {
        1: { armor: puppeteer.gear[1].armor, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: puppeteer.gear[5].armor, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: puppeteer.gear[10].armor, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: puppeteer.gear[20].armor, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Come il Burattinaio salvo colpire e danno con la spada lunga (marziale: addestrato fino al 10°, esperto dall'11°; For +0; specializzazione dal 13°)
    anchors: {
        1: { ...puppeteer.anchors[1], attack: 0 + (1 + 2) + 0, damage: '1d8' },
        5: { ...puppeteer.anchors[5], attack: 0 + (5 + 2) + 1, damage: '2d8' },
        10: { ...puppeteer.anchors[10], attack: 0 + (10 + 2) + 2, damage: '2d8' },
        20: { ...puppeteer.anchors[20], attack: 0 + (20 + 4) + 3, damage: '4d8+2' }, // major striking, esperto: specializzazione +2
    },
    known: [],
};

export default spec;
