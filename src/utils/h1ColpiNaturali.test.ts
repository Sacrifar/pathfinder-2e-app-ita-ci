/**
 * Lotto H1 (L1 del triage 251): il danno di un Colpo che un talento scrive sul selettore `<strike>-damage` (artigli, zanne, aculei, baccello, fuoco volpino, Pugno, pugnale spettrale):
 * persistente sul critico, dadi del critico, a pulsante o a spunta SUL SOLO Colpo che quel selettore nomina, mai nel totale del danno.
 * Player Core, «Persistent Damage»: si subisce a fine turno, non si somma al danno del Colpo. Le fonti provate qui sono quelle che il rilevatore K16 conta come lette (STRIKE_SLUG_DICE_PROVEN).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers, generalPanelModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from './situationalEffects';
import { formatSelector } from './selectorLabel';

const featEntry = (name: string, bySlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: bySlug ? f.id : f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const weaponEntry = (name: string): EquippedItem => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return { id: w.id, name, bulk: 1, wielded: { hands: 1 } } as EquippedItem;
};
const build = (anc: string, heritage: string | undefined, level: number, feats: CharacterFeat[], equipment: EquippedItem[] = []): Character => {
    const a = ancestries.find(x => x.name === anc);
    if (!a) throw new Error(`ancestry ${anc} not found`);
    const h = heritage ? getHeritages().find(x => x.name === heritage) : undefined;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: a.id, heritageId: h?.id, feats, equipment } as Character);
};
/** The ticks and persistent pieces of ONE Strike, as the weapon card and its dice window list them */
const strikeMods = (c: Character, strikeId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === strikeId);
    expect(item, `Strike ${strikeId}`).toBeDefined();
    const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
    return { mods: getWeaponOptionalModifiers(c, wd, undefined, undefined, `k-${strikeId}`), line: getStrikeLine(c, item!, { language: 'en', t: k => k }) };
};
const buttons = (c: Character, strikeId: string) => persistentStrikeButtons(strikeMods(c, strikeId).mods);

describe('L1: persistente sul critico dei Colpi naturali, a pulsante e fuori dal totale', () => {
    it('Accursed Touch (Mummy): 2d6 persistente void sul critico del Pugno, 3d6 al 14°, 4d6 al 20°; solo il critico, non il Pugno senza il talento', () => {
        const feats = [featEntry('Mummy Dedication'), featEntry('Accursed Touch')];
        const at = (level: number) => buttons(build('Human', undefined, level, feats), 'fist');
        expect(at(10)).toHaveLength(1);
        expect(at(10)[0]).toMatchObject({ kind: 'criticalOnly', formula: '2d6', damageType: 'void' });
        expect(at(14)[0].formula).toBe('3d6');
        expect(at(20)[0].formula).toBe('4d6');
        // un solo pulsante «solo su colpo critico»: nessun pulsante base o ×2 (e' gia' l'effetto del critico, non si raddoppia)
        expect(at(10).map(b => b.kind)).toEqual(['criticalOnly']);
        expect(buttons(build('Human', undefined, 10, [featEntry('Mummy Dedication')]), 'fist')).toEqual([]);
    });
    it('livello: sotto il livello del talento nessun pulsante, tornando su ricompare (slug o _id)', () => {
        const feats = [featEntry('Mummy Dedication'), featEntry('Accursed Touch', true)];
        expect(buttons(build('Human', undefined, 7, feats), 'fist')).toEqual([]);
        expect(buttons(build('Human', undefined, 8, feats), 'fist')).toHaveLength(1);
        expect(buttons(build('Human', undefined, 8, [featEntry('Mummy Dedication'), featEntry('Accursed Touch')]), 'fist')).toHaveLength(1);
    });
    it('non entra nel totale del danno: la riga del Pugno resta senza il persistente', () => {
        const c = build('Human', undefined, 10, [featEntry('Mummy Dedication'), featEntry('Accursed Touch')]);
        const withTouch = strikeMods(c, 'fist').line.damageBreakdown.total;
        const without = strikeMods(build('Human', undefined, 10, [featEntry('Mummy Dedication')]), 'fist').line.damageBreakdown.total;
        expect(withTouch).toBe(without);
    });
    it('Channel Rot: lo stesso persistente su ogni arma da mischia impugnata, non sul Pugno', () => {
        const feats = [featEntry('Mummy Dedication'), featEntry('Accursed Touch'), featEntry('Channel Rot')];
        const c = build('Human', undefined, 12, feats, [weaponEntry('Longsword')]);
        const sword = getWeapons().find(w => w.name === 'Longsword')!.id;
        expect(buttons(c, sword)).toHaveLength(1);
        expect(buttons(c, sword)[0]).toMatchObject({ kind: 'criticalOnly', formula: '2d6', damageType: 'void' });
        // il Pugno ha solo il persistente di Accursed Touch (il suo), non anche quello di Channel Rot: un solo pulsante
        expect(buttons(c, 'fist')).toHaveLength(1);
        // senza Channel Rot la spada non ha niente
        expect(buttons(build('Human', undefined, 12, feats.slice(0, 2), [weaponEntry('Longsword')]), sword)).toEqual([]);
    });
    it('Accursed Claws (changeling, 1d4 mentale) e Aggravating Scratch (catfolk, 1d4 veleno): sugli artigli, non sul Pugno', () => {
        const hag = build('Human', 'Hag-Born Changeling', 9, [featEntry('Hag Claws'), featEntry('Accursed Claws')]);
        expect(buttons(hag, 'granted-hag-claws-claw')[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4', damageType: 'mental' });
        expect(buttons(hag, 'fist')).toEqual([]);
        const cat = build('Catfolk', 'Clawed Catfolk', 9, [featEntry('Aggravating Scratch')]);
        expect(buttons(cat, 'granted-clawed-catfolk-claw')[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4', damageType: 'poison' });
        expect(buttons(cat, 'fist')).toEqual([]);
    });
    it('Thorned Seedpod (leshy, 1d4 perforante) e Fox Arson (kitsune, 1d4): sul baccello e sul fuoco volpino', () => {
        const leshy = build('Leshy', undefined, 9, [featEntry('Seedpod'), featEntry('Thorned Seedpod')]);
        expect(buttons(leshy, 'granted-seedpod-seedpod')[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4', damageType: 'piercing' });
        // Foxfire senza un'eredità che decida: il tipo di danno va scelto, e senza scelta il Colpo non c'è
        const kitsune = build('Kitsune', undefined, 9, [{ ...featEntry('Foxfire'), choices: ['fire'] }, featEntry('Fox Arson')]);
        expect(buttons(kitsune, 'granted-foxfire-foxfire')[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4' });
    });
    it('Vicious Fangs (vampiro): il sanguinamento sul critico delle zanne e\' PERSISTENTE (la description), 1d6, 2d6 al 14°, 3d6 al 20°', () => {
        const feats = [featEntry('Vampire Dedication'), featEntry('Vicious Fangs')];
        const at = (level: number) => buttons(build('Human', undefined, level, feats), 'granted-vampire-dedication-fangs');
        expect(at(8)[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d6', damageType: 'bleed' });
        expect(at(14)[0].formula).toBe('2d6');
        expect(at(20)[0].formula).toBe('3d6');
    });
    it('Spectral Dagger e Soul Bleed (pugnale spettrale): 1d6 spirituale sul critico a spunta, 1d6 persistente spirituale a pulsante, solo sul Pugnale Spettrale', () => {
        const c = build('Human', undefined, 6, [featEntry('Spectral Dagger'), featEntry('Soul Bleed')], [weaponEntry('Spectral Dagger')]);
        const dagger = getWeapons().find(w => w.name === 'Spectral Dagger')!.id;
        expect(buttons(c, dagger)[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d6', damageType: 'spirit' });
        expect(strikeMods(c, dagger).mods.find(m => m.source === 'Spectral Dagger')).toMatchObject({ dice: '1d6', critical: true, diceType: 'spirit' });
        expect(buttons(c, 'fist')).toEqual([]);
        expect(strikeMods(c, 'fist').mods.some(m => m.source === 'Spectral Dagger')).toBe(false);
    });
    // Mwangi Expanse, Piercing Quills: «1d4 persistent bleed damage on a critical hit» (la description Foundry omette «persistent», ma il sanguinamento lo e' sempre: Player Core, glossario)
    it('Piercing Quills (shisk): 1d4 sanguinamento persistente SOLO sul critico, a pulsante del Colpo degli aculei, mai nella lista generale', () => {
        const c = build('Shisk', undefined, 9, [featEntry('Spine Stabber'), featEntry('Piercing Quills')]);
        expect(buttons(c, 'granted-spine-stabber-quills')).toHaveLength(1);
        expect(buttons(c, 'granted-spine-stabber-quills')[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4', damageType: 'bleed' });
        // nessun dado di sanguinamento nel tiro del danno
        expect(strikeMods(c, 'granted-spine-stabber-quills').mods.some(m => m.diceType === 'bleed')).toBe(false);
        // il pannello situazionale generale non offre una spunta che vale per un solo Colpo
        expect(generalPanelModifiers(listOptionalRollModifiers(c)).some(m => m.source === 'Piercing Quills')).toBe(false);
        // e il Pugno non ha il persistente
        expect(buttons(c, 'fist')).toEqual([]);
    });
    it('il pannello situazionale non ha righe inerti per i dadi di un solo Colpo (Piercing Quills, Spectral Dagger, Soul Bleed, Accursed Touch)', () => {
        const rowsOf = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).flatMap(g => g.effects).map(e => e.source.name);
        const quills = build('Shisk', undefined, 9, [featEntry('Spine Stabber'), featEntry('Piercing Quills')]);
        expect(rowsOf(quills)).not.toContain('Piercing Quills');
        const dagger = build('Human', undefined, 6, [featEntry('Spectral Dagger'), featEntry('Soul Bleed')], [weaponEntry('Spectral Dagger')]);
        expect(rowsOf(dagger).filter(n => n === 'Spectral Dagger' || n === 'Soul Bleed')).toEqual([]);
        const mummy = build('Human', undefined, 10, [featEntry('Mummy Dedication'), featEntry('Accursed Touch')]);
        expect(rowsOf(mummy)).not.toContain('Accursed Touch');
    });
    it('l\'etichetta del selettore di un Colpo non mostra «slug» grezzo (IT e EN)', () => {
        const ctx = { t: (k: string) => (k === 'situational.selector.weaponNamedDamage' ? 'Danno di {name}' : k) };
        expect(formatSelector('slug-fangs-damage', ctx)).toBe('Danno di Fangs');
        expect(formatSelector('slug-spectral-dagger-damage', ctx)).toBe('Danno di Spectral Dagger');
    });
});
