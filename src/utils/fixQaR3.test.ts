import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

/**
 * QA di R3 (qa-lotto-r3.md, anomalia 1): «Alchimista con Artokus's Fire: nel Colpo della bomba ci sono solo i tre pulsanti del persistente, nessun pulsante per il danno diretto 1d8».
 * Causa: NON è una regressione di #254. La carta del Colpo (WeaponsPanel) non ha un pulsante di danno per nessun Colpo: ha il tasto d'attacco, che apre la finestra dei dadi con attacco e danno;
 * il «DANNI: 1d8» è il testo del danno. Il persistente di Artokus's Fire è un tiro a parte (PersistentStrikeButtons) e non entra nel totale. Regola (Player Core 2, Alchemist's fire): «deals the
 * listed fire damage, persistent fire damage, and splash damage» e Artokus's Fire aggiunge 1d4 persistente fuoco «in addition»: il danno diretto 1d8 resta e il persistente è separato.
 */
const weapon = () => getWeapons().find(w => w.name === "Alchemist's Fire (Lesser)")!;
const bomb = (): EquippedItem => ({ id: weapon().id, instanceId: 'bomb-1', name: weapon().name, bulk: 0, quantity: 1, wielded: { hands: 1 as const } } as unknown as EquippedItem);
const artokus = (): CharacterFeat => {
    const f = getFeats().find(x => x.name === "Artokus's Fire")!;
    return { featId: f.rawId || f.id, level: 6, source: 'class', slotType: 'class' } as CharacterFeat;
};
const alchemist = (withFeat: boolean): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 6, feats: withFeat ? [artokus()] : [], equipment: [bomb()],
} as unknown as Character);
const line = (c: Character) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'bomb-1')!;
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
};

describe('Fuoco dell\'Alchimista con Artokus\'s Fire: il danno diretto resta e il persistente è un tiro a parte', () => {
    it('il danno del Colpo (1d8) è lo stesso con e senza il talento', () => {
        const without = line(alchemist(false)).damageText;
        const withFeat = line(alchemist(true)).damageText;
        expect(withFeat).toBe(without);
        expect(withFeat).toMatch(/1d8/);
    });
    it('il talento aggiunge UNA sola voce, il tiro persistente della bomba con il 1d4 («1d4+1»), senza toccare il totale', () => {
        const base = getWeaponOptionalModifiers(alchemist(false), weapon(), undefined, undefined, 'bomb-1');
        const mods = getWeaponOptionalModifiers(alchemist(true), weapon(), undefined, undefined, 'bomb-1');
        expect(mods).toHaveLength(base.length + 1);
        const added = mods.find(m => m.id.endsWith('alchemist:artokuss-fire'))!;
        expect(added.bonus).toBe(0);
        expect(added.dice).toBeUndefined();
        expect(added.persistentRoll).toMatchObject({ base: '1d4+1', damageType: 'fire' });
    });
});
