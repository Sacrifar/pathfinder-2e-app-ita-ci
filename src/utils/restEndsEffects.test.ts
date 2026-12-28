/**
 * Ogni effetto di libreria è classificato: finisce col riposo lungo (`endsWithRest`) o gli sopravvive. Un effetto nuovo, o una durata
 * scritta in un modo nuovo, rende il test rosso: si legge il testo di ciò che lo dà e lo si mette in `ENDS_WITH_REST` o qui.
 */
import { describe, expect, it } from 'vitest';
import { getEffectLibrary } from '../data/effectLibrary';
import { ENDS_WITH_REST, endsWithRest } from './compositionDuration';

/** Effetti senza durata, o di almeno un giorno, che il riposo non chiude */
const STAYS_WITHOUT_DURATION: readonly string[] = [
    // Sempre attivi: aure, pietre, carte, scudi e armi incisi, stendardi
    'Aura of Life', 'Aura of Righteousness', 'Aura of Despair', 'Marshal\'s Aura', 'Cavalier\'s Banner', 'Ascended Celestial Nimbus',
    'Aura Junction (Air)', 'Aura Junction (Water)', 'Overwatch Field', 'Pale Horse', 'Undying Conviction', 'Dawnfire Beacon (Major)',
    'Aeon Stone Resonance (Pearly White Spindle)', 'Eye of the Unseen', 'Clockwork Cloak', 'Euryale (Curse) Card', 'Throne Card',
    'Beastmaster\'s Sigil - Ranged Weapon', 'Phantasmal Doorknob - Weapon', 'Emblazon Armament', 'Emblazon Antimagic', 'Emblazon Energy',
    'Bathe in Blood',
    // Permanenti: «Failure As success, but the effect is permanent»
    'Outcast\'s Curse (Failure)', 'Sage\'s Curse (Failure)',
    // Finché qualcuno non fa qualcosa, o fino al prossimo tiro (anche a giorni di distanza)
    'Aquatic Combat', 'Arboreal\'s Revenge (Speed Penalty)', 'Disarm (Success)', 'Weapon Tampered With (Critical Success)',
    '-2 circumstance penalty to attack rolls made with this attack until healed', 'Treat Poison', 'Treat Disease', 'Expel Maelstrom (Misfortune)',
    // 24 ore
    'Unending Subsistence',
];

/** Durate scritte che un riposo di 8 ore non supera di sicuro */
const LONGER_THAN_A_REST = /^(12|24) hours$|^(3|365) days$/;

describe('effetti di libreria e riposo lungo', () => {
    it('ogni effetto è classificato', () => {
        const unknown = getEffectLibrary().filter(def => !endsWithRest(def)
            && !LONGER_THAN_A_REST.test(def.duration ?? '') && !STAYS_WITHOUT_DURATION.includes(def.name));
        expect(unknown.map(def => `${def.name} [${def.duration ?? '-'}]`)).toEqual([]);
    });

    it('le due liste nominano effetti che esistono, e nessuno sta in entrambe', () => {
        const names = new Set(getEffectLibrary().map(def => def.name));
        expect([...ENDS_WITH_REST, ...STAYS_WITHOUT_DURATION].filter(name => !names.has(name))).toEqual([]);
        expect(ENDS_WITH_REST.filter(name => STAYS_WITHOUT_DURATION.includes(name))).toEqual([]);
    });

    it.each([
        ['Cat Nap', true], ['False Vitality', true], ['Sairazul Blue', true], ['Journeybread (Power)', true], ['Fly', true],
        ['Forbidding Ward', true], ['Inspiring Marshal Stance', true], ['Stalwart\'s Ring', true],
        ['Architect\'s Pattern Book', false], ['Energy Aegis', false], ['Temper Armament', false], ['Unending Subsistence', false],
        ['Outcast\'s Curse (Failure)', false], ['Sage\'s Curse (Failure)', false],
    ])('%s → %s', (name, ends) => {
        expect(endsWithRest(getEffectLibrary().find(def => def.name === name)!)).toBe(ends);
    });
});
