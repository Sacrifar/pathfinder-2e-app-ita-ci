/**
 * Lotto G0 · B1: la carta del Colpo (e la stampa) mostra gli stessi dadi che la finestra tira.
 * Prima la finestra (`buildWeaponStrikeViews`) aggiungeva i DamageDice sempre attivi delle regole (`getAppliedDamageDice`: Envenom Strike acceso) e i dadi dei
 * privilegi (`getClassFeatureStrikeDamage(...).dice`: Offensive Boost dell'Inventore) che la carta (`getStrikeLine` → `calculateDamageBreakdown`) non aveva.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { clearArmedModifiers } from './optionalRollStore';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { FIST_WEAPON_ID } from './fistStrike';

afterEach(() => clearArmedModifiers());

const featEntry = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' } as CharacterFeat;
};
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const fighterWithSword = (): Character => {
    const w = longsword();
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        feats: [featEntry('Envenom Strike', 9)],
        equipment: [{ id: w.id, instanceId: 'spada', name: w.name, quantity: 1, wielded: true, runes: {} } as unknown as EquippedItem],
    } as Character);
};
const inventorFist = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 9,
    classSpecializationId: getClassFeatureByName('Armor Innovation')!.id, inventorWeaponChoices: { offensiveBoost: 'fire' },
} as Character);

const cardOf = (c: Character, id: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
    expect(item, `Colpo ${id}`).toBeDefined();
    return { item, line: getStrikeLine(c, item, { language: 'en', t: k => k }) };
};
const windowOf = (c: Character, item: ReturnType<typeof cardOf>['item']) =>
    buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '').view.damage;
const diceTerms = (text: string) => (text.match(/\d+d\d+/g) ?? []).sort();

describe('lotto G0 · B1: carta e finestra tirano gli stessi dadi', () => {
    it('Envenom Strike acceso: la carta della spada lunga mostra i 2d6 veleno che la finestra tira', () => {
        const c = setSituationToggle(fighterWithSword(), 'envenom-strike', true);
        const { item, line } = cardOf(c, longsword().id);
        expect(line.damageText).toMatch(/2d6 poison/);
        expect(diceTerms(line.damageText)).toEqual(diceTerms(windowOf(c, item)));
    });
    it('Envenom Strike spento: nessun dado in più né sulla carta né nella finestra', () => {
        const c = fighterWithSword();
        const { item, line } = cardOf(c, longsword().id);
        expect(line.damageText).not.toMatch(/poison/);
        expect(diceTerms(line.damageText)).toEqual(diceTerms(windowOf(c, item)));
    });
    it('Offensive Boost all\'8° livello: ancora nessun dado in più (parte dal 9°)', () => {
        const c8 = { ...inventorFist(), level: 8 } as Character;
        const r = recalculateCharacter(c8);
        const { item, line } = cardOf(r, FIST_WEAPON_ID);
        expect(line.damageText).not.toMatch(/fire/);
        expect(diceTerms(line.damageText)).toEqual(diceTerms(windowOf(r, item)));
    });
    it('la riga del dettaglio ha il nome italiano della fonte (Offensive Boost → Potenziamento Offensivo)', () => {
        const c = inventorFist();
        const { line } = cardOf(c, FIST_WEAPON_ID);
        expect(line.damageBreakdown.runes.find(r => r.label === 'Offensive Boost')?.labelIt).toBe('Potenziamento Offensivo');
    });
    it('Offensive Boost dell\'Inventore (armatura, 9°): il Pugno mostra 1d6 fuoco sulla carta e nella finestra', () => {
        const c = inventorFist();
        const { item, line } = cardOf(c, FIST_WEAPON_ID);
        expect(line.damageText).toMatch(/1d6 fire/);
        expect(diceTerms(line.damageText)).toEqual(diceTerms(windowOf(c, item)));
    });
});
