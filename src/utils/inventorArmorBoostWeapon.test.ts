import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { getArmorBoostWeaponEntry, getArmorBoostWeaponOptions, getBoostedMeleeStrikeEntries } from './inventorWeapon';

/* QA E1-8: il Potenziamento Offensivo dell'innovazione d'armatura vale «to your melee Strikes with one weapon you choose during
 * daily preparations». La scheda abbinava la scelta (il nome salvato sulla voce) al nome di catalogo del Colpo: con un nome composto,
 * vecchio o scelto a mano il +1d6 non c'era. La scelta è la VOCE dello zaino (instanceId); i nomi salvati prima si risolvono. */

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const entry = (instanceId: string, name = 'Longsword', extra: object = {}): EquippedItem =>
    ({ id: sword().id, instanceId, name, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, ...extra }) as unknown as EquippedItem;
const runed = (instanceId: string, name = '+1 Colpitore Spada Lunga') => entry(instanceId, name, { runes: { potencyRune: 1, strikingRune: 'striking' } });

const inventor = (equipment: EquippedItem[], armorBoostWeapon: string | undefined, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 10,
        classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
        inventorWeaponChoices: { offensiveBoost: 'fire', ...(armorBoostWeapon ? { armorBoostWeapon } : {}) },
        equipment, ...extra,
    } as Character);

const strikeOf = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!;
    expect(item, `Colpo della voce ${instanceId}`).toBeDefined();
    return item;
};
/** I danni della carta (in italiano) e quelli che la finestra tira */
const damageOf = (c: Character, instanceId: string) => {
    const item = strikeOf(c, instanceId);
    return {
        card: getStrikeLine(c, item, { language: 'it', t: k => k }).damageText,
        roll: buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '').view,
    };
};
const boosted = (c: Character, instanceId: string) => {
    const { card, roll } = damageOf(c, instanceId);
    const onCard = /1d6[^+]*fuoco/i.test(card);
    // la Spada Lunga tira d8: il d6 è solo quello del potenziamento
    expect(/1d6/.test(roll.damage), `carta «${card}», tiro «${roll.damage}»`).toBe(onCard);
    return onCard;
};

describe('Potenziamento Offensivo: la scelta è la voce dello zaino', () => {
    it('arma con rune e nome composto, scelta per voce: +1d6 sulla sua carta e nel tiro', () => {
        const c = inventor([runed('a')], 'a');
        expect(boosted(c, 'a')).toBe(true);
        expect(getBoostedMeleeStrikeEntries(c)).toEqual({ unarmed: true, weapons: [expect.objectContaining({ instanceId: 'a' })] });
    });

    it('arma con un nome scelto a mano: +1d6', () => {
        const c = inventor([entry('a', 'Zanna', { customization: { customName: 'Zanna' } })], 'a');
        expect(boosted(c, 'a')).toBe(true);
    });

    it('due copie della stessa arma: solo quella scelta', () => {
        const c = inventor([entry('a'), runed('b')], 'b');
        expect(boosted(c, 'b')).toBe(true);
        expect(boosted(c, 'a')).toBe(false);
        expect(getBoostedMeleeStrikeEntries(c).weapons.map(w => w.instanceId)).toEqual(['b']);
    });

    it('una runa aggiunta dopo la scelta (cambia il nome salvato): resta scelta', () => {
        const before = inventor([entry('a')], 'Longsword');
        expect(before.inventorWeaponChoices?.armorBoostWeapon).toBe('a');
        const after = recalculateCharacter({ ...before, equipment: [runed('a')] });
        expect(after.inventorWeaponChoices?.armorBoostWeapon).toBe('a');
        expect(boosted(after, 'a')).toBe(true);
    });

    it('Potenziamento Persistente (16°): la spunta sta solo sul Colpo della voce scelta', () => {
        const persistent = getFeats().find(f => f.name === 'Persistent Boost')!;
        const c = inventor([entry('a'), runed('b')], 'b', { level: 16, feats: [{ featId: persistent.rawId || persistent.id, level: 16, source: 'class' }] });
        const ticks = (id: string) => damageOf(c, id).roll.optionalModifiers!.map(m => m.id).filter(m => m.endsWith('|inventor:persistent-boost'));
        expect(ticks('b')).toHaveLength(1);
        expect(ticks('a')).toEqual([]);
    });

    it('la voce scelta tolta dallo zaino: la scelta resta salvata, non potenzia niente e la riga non la elenca', () => {
        const chosen = inventor([entry('a'), entry('b')], 'a');
        const without = recalculateCharacter({ ...chosen, equipment: chosen.equipment.filter(e => e.instanceId !== 'a') });
        expect(without.inventorWeaponChoices?.armorBoostWeapon).toBe('a');
        expect(boosted(without, 'b')).toBe(false);
        expect(getBoostedMeleeStrikeEntries(without).weapons).toEqual([]);
    });
});

describe('Potenziamento Offensivo: schede salvate col nome', () => {
    const migrated = (equipment: EquippedItem[], saved: string) => inventor(equipment, saved).inventorWeaponChoices?.armorBoostWeapon;

    it('il nome salvato sulla voce', () => {
        expect(migrated([entry('a'), runed('b', '+2 Colpitore Maggiore Spada Lunga')], '+2 Colpitore Maggiore Spada Lunga')).toBe('b');
    });

    it('il nome di catalogo, in inglese o in italiano, di una voce che ha un altro nome salvato', () => {
        expect(migrated([runed('a')], 'Longsword')).toBe('a');
        expect(migrated([runed('a')], sword().nameIt!)).toBe('a');
        expect(boosted(inventor([runed('a')], 'Longsword'), 'a')).toBe(true);
    });

    it('il nome italiano che il catalogo aveva allora (Fioretto, oggi Stocco)', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        expect(rapier.nameIt).not.toBe('Fioretto');
        expect(migrated([entry('b'), entry('a', 'Rapier', { id: rapier.id })], 'Fioretto')).toBe('a');
    });

    it('più voci possibili: prima quella impugnata, poi il nome salvato esatto, poi l’ordine nello zaino', () => {
        // la scheda di prima potenziava il Colpo, quindi l'arma in mano: una copia riposta col nome esatto non glielo toglie
        expect(migrated([entry('a', 'Longsword', { wielded: undefined }), runed('b')], 'Longsword')).toBe('b');
        expect(migrated([runed('a'), entry('b')], 'Longsword')).toBe('b');
        expect(migrated([entry('a', 'Longsword', { wielded: undefined }), entry('b')], 'Longsword')).toBe('b');
        expect(migrated([entry('a'), entry('b')], 'Longsword')).toBe('a');
    });

    it('un’arma a distanza o un oggetto che non è un’arma non prendono il posto della scelta', () => {
        const bow = getWeapons().find(w => w.name === 'Longbow')!;
        const ranged = { id: bow.id, instanceId: 'r', name: 'Longbow', bulk: 2, invested: false, worn: false, wielded: { hands: 2 } } as unknown as EquippedItem;
        expect(migrated([ranged], 'Longbow')).toBe('Longbow');
    });

    it('la tendina offre le armi da mischia in mano, più quella scelta anche se riposta', () => {
        const c = inventor([entry('a'), runed('b'), entry('s', 'Longsword', { wielded: undefined })], 's');
        expect(getArmorBoostWeaponOptions(c).map(e => e.instanceId)).toEqual(['a', 'b', 's']);
        expect(getArmorBoostWeaponOptions(inventor([entry('a'), entry('s', 'Longsword', { wielded: undefined })], undefined)).map(e => e.instanceId)).toEqual(['a']);
    });

    it('nessuna voce con quel nome: la scelta resta com’è (non si cancella), senza potenziamento e fuori dalla riga', () => {
        const c = inventor([entry('a')], 'Spada del nonno');
        expect(c.inventorWeaponChoices?.armorBoostWeapon).toBe('Spada del nonno');
        expect(boosted(c, 'a')).toBe(false);
        expect(getBoostedMeleeStrikeEntries(c).weapons).toEqual([]);
    });

    it('la migrazione non si ripete: un secondo ricalcolo non cambia la scelta', () => {
        const once = inventor([entry('a'), entry('b')], 'Longsword');
        const swapped = recalculateCharacter({ ...once, equipment: [once.equipment[1], once.equipment[0]] });
        expect(swapped.inventorWeaponChoices?.armorBoostWeapon).toBe('a');
    });

    it('anche prima del ricalcolo il lettore trova la voce dal nome salvato', () => {
        const raw = { ...inventor([runed('a')], undefined), inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'Longsword' } } as Character;
        expect(getArmorBoostWeaponEntry(raw)?.instanceId).toBe('a');
    });
});
