// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { getLoreNameIt } from '../data/translations';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { loadSummonTexts, summonTextIt } from './summonTexts';
import { localizeMonsterForDisplay } from './summonLocalization';

/* QA ondata 3, FL-5: «Shade (Astral Plane)» nell'Archivio del GM aveva la descrizione di «Incarnazione Planare - Piano Astrale (Gli Slegati)» in inglese e «Conoscenza (Astral Plane)». */
beforeAll(async () => { await loadSummonTexts(); });

describe('FL-5: Shade (Astral Plane) in italiano', () => {
    it('Conoscenza (Piano Astrale), e le altre Conoscenze dei piani con un nome già usato nelle capacità planari', () => {
        expect(getLoreNameIt('Astral Plane Lore')).toBe('Conoscenza (Piano Astrale)');
        // nomi già in uso nei titoli «Incarnazione Planare - …» (nessun nome nuovo)
        expect(getLoreNameIt('Ethereal Plane Lore')).toBe('Conoscenza (Piano Etereo)');
        expect(getLoreNameIt("Creation's Forge Lore")).toBe('Conoscenza (Fucina della Creazione)');
        expect(getLoreNameIt('Elysium Lore')).toBe('Conoscenza (Elisio)');
        expect(getLoreNameIt('Heaven Lore')).toBe('Conoscenza (Cielo)');
        // già presenti
        expect(getLoreNameIt('Plane of Fire Lore')).toBe('Conoscenza (Piano del Fuoco)');
    });

    it('la capacità «Incarnazione Planare - Piano Astrale (Gli Slegati)» ha il testo in italiano, in metri', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature('shade-astral-plane'))!, { id: 'db:shade-astral-plane' });
        const action = monster.actions.find(a => a.name === 'Planar Incarnation - Astral Plane (The Untethered)')!;
        expect(action).toBeTruthy();
        const it = summonTextIt(action.text);
        expect(it, 'testo italiano assente').toBeTruthy();
        expect(it).toContain('Piano Astrale (Gli Slegati)');
        expect(it).toContain('6 m');
        // («shade» resta: è il nome della creatura, «Shade» in creatures-summon.json)
        expect(it).not.toMatch(/\b(plane|silver|Language|ability|speed|feet|fist|bludgeoning|Melee)\b/);
        // alla resa in italiano: nome della capacità e testo
        const shown = localizeMonsterForDisplay(monster, 'it');
        const shownAction = shown.actions.find(a => a.name === action.name)!;
        expect(shownAction.nameIt).toBe('Incarnazione Planare - Piano Astrale (Gli Slegati)');
        expect(shownAction.textIt).toBe(it);
    });
});
