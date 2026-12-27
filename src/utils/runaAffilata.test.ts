/**
 * Runa Affilata (Keen, GM Core): «Attacks with this weapon are a critical hit on a 19 on the die as long as that result is a success. This
 * property has no effect on a 19 if the result would be a failure.» Foundry non ha regole sulla runa (`system.rules` vuoto): la scheda la
 * legge dalle rune risolte del Colpo (quelle incise, quelle incorporate delle armi specifiche, quella di Blessed Armament) e la porta sia
 * nella soglia del dado da solo (`critOnNatural`, senza CA) sia nel grado contro la CA digitata (`degreeStatics`).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { resolveDegree } from './degreeOfSuccess';
import { localizeSourceName } from './sourceNameLabel';

const weapon = (name: string): LoadedWeapon => getWeapons().find(w => w.name === name)!;
const fighter = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level } as Character);

const view = (w: LoadedWeapon, runes?: object, level = 13) => {
    const entry = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, instanceId: 'i1', ...(runes ? { runes } : {}) } as EquippedItem;
    const c = { ...fighter(level), equipment: [entry] } as Character;
    return buildWeaponStrikeView(c, w, entry, false, () => '').view;
};

beforeAll(async () => { await loadContentTranslations(); });

describe('runa Affilata: il 19 naturale che colpisce è un critico', () => {
    it('spada lunga con la runa: soglia del critico 19 sul dado da solo', () => {
        expect(view(weapon('Longsword'), { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['keen'] }).critOnNatural).toBe(19);
    });

    it('stessa spada senza la runa: nessuna soglia allargata (controllo)', () => {
        expect(view(weapon('Longsword'), { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] }).critOnNatural).toBeUndefined();
    });

    it('contro la CA digitata: 19 che colpisce → successo critico (Affilata); 19 che manca resta un fallimento', () => {
        const rules = view(weapon('Longsword'), { potencyRune: 2, propertyRunes: ['keen'] }).degreeStatics ?? [];
        const hit = resolveDegree({ total: 30, natural: 19, dc: 25 }, rules);
        expect(hit.degree).toBe(3);
        expect(hit.applied?.label).toBe('Keen');
        expect(localizeSourceName(hit.applied!.label, 'it')).toBe('Affilata');
        expect(resolveDegree({ total: 22, natural: 19, dc: 25 }, rules).degree).toBe(1);
        // un 18 che colpisce resta un successo
        expect(resolveDegree({ total: 29, natural: 18, dc: 25 }, rules).degree).toBe(2);
    });

    it('arma specifica con Affilata incorporata (Mirrorblade, `system.runes.property`): soglia 19 dalle rune della voce', () => {
        const w = weapon('Mirrorblade');
        expect(w.baseRunes?.propertyRunes ?? (w.baseRunes as { property?: string[] } | undefined)?.property).toContain('keen');
        // le rune incorporate stanno sulla voce dell'inventario (baseRunes.ts): qui la voce le porta già
        expect(view(w, { potencyRune: 2, strikingRune: 'striking', propertyRunes: ['keen'] }).critOnNatural).toBe(19);
    });

    it('una bomba non porta rune: la Affilata salvata non ha effetto', () => {
        expect(view(weapon("Alchemist's Fire (Moderate)"), { propertyRunes: ['keen'] }).critOnNatural).toBeUndefined();
    });
});
