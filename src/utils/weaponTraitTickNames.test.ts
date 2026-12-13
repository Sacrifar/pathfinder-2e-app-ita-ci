import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GHOST_TOUCH_NAME_SUFFIX } from './barbarianRage';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { setActiveLanguage } from './defaultLanguage';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getWeaponTraitTicks } from './weaponTraitTicks';
import type { OptionalRollModifier } from './situationalEffects';

/* QA E1-6: la spunta sulla carta diceva «Colpo di ritorno», il titolo del tiro «+1 Backswing». Il titolo legge lo stesso nome italiano
 * della casella. */

afterEach(() => { clearArmedModifiers(); setActiveLanguage(null); });

const titleOf = (tick: OptionalRollModifier) => {
    clearArmedModifiers();
    setArmedModifier(tick, true);
    return applyArmedModifiers(tick.selectors[0], 10).labelSuffix;
};

describe('titolo del tiro con le spunte dei tratti delle armi', () => {
    const ticks = getWeaponTraitTicks(createEmptyCharacter() as Character, ['backstabber', 'backswing', 'forceful', 'jousting-d8'], 3, 3);

    // Anche il nome del Colpo nel titolo: la Furia dello Spirito vi aggiunge il Tocco Spettrale (era «(Ghost Touch)» in tutte e due le lingue)
    it('la runa aggiunta dalla Furia dello Spirito ha il nome italiano della runa', () => {
        expect(GHOST_TOUCH_NAME_SUFFIX).toEqual({ en: ' (Ghost Touch)', it: ' (Tocco Spettrale)' });
        expect(readFileSync(join(__dirname, '../components/desktop/WeaponsPanel.tsx'), 'utf8')).not.toMatch(/\(Ghost Touch\)/);
    });

    it('ci sono tutte le spunte dei tratti', () => {
        expect(ticks.map(m => m.source)).toEqual(['Backstabber', 'Backswing', 'Forceful (2nd attack)', 'Forceful (3rd attack)', 'Jousting']);
    });

    it.each(ticks.map((tick): [string, string, OptionalRollModifier] => [tick.source, tick.sourceIt ?? '', tick]))('%s si legge «%s»', (english, italian, tick) => {
        expect(italian).toBeTruthy();
        setActiveLanguage('it');
        expect(titleOf(tick)).toContain(italian);
        expect(titleOf(tick)).not.toContain(english);
        setActiveLanguage('en');
        expect(titleOf(tick)).toContain(english);
    });

    // La regola vale per ogni spunta fatta così: nome uguale alla fonte e solo la fonte tradotta
    it('anche una spunta che traduce solo la fonte; un nome diverso dalla fonte resta il suo', () => {
        setActiveLanguage('it');
        const tick: OptionalRollModifier = { id: 'x', name: 'Deafened', source: 'Deafened', sourceIt: 'Assordato', bonus: -2, bonusType: 'status', selectors: ['perception'], conditions: [] };
        expect(titleOf(tick)).toContain('Assordato');
        expect(titleOf({ ...tick, name: 'Parte con un nome suo', nameIt: 'Nome italiano suo' })).toContain('Nome italiano suo');
    });
});
