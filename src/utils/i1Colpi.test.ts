/**
 * Lotto I1: i Colpi rimasti dai report H5 e H7, letti sul risultato visto al tavolo (la riga del Colpo).
 * Kishin Rage: «You gain 40 temporary Hit Points, a fly Speed equal to your Speed, and your horns deal an additional 1d4 electricity damage».
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon } from './fistStrike';
import { setSituationToggle } from './situationalToggles';
import { getRangePenaltyRules, rangePenaltyFor } from './weaponRange';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import type { CharacterFeat } from '../types';

const effectOn = (name: string): ActiveEffect => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
};
const build = (ancestry: string, heritage: string | undefined, level: number, over: Partial<Character> = {}): Character => {
    const a = ancestries.find(x => x.name === ancestry);
    if (!a) throw new Error(`ancestry ${ancestry} not found`);
    const h = heritage ? getHeritages().find(x => x.name === heritage) : undefined;
    if (heritage && !h) throw new Error(`heritage ${heritage} not found`);
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: a.id, heritageId: h?.id, ...over } as Character);
};
const line = (c: Character, id: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
    expect(item).toBeDefined();
    return getStrikeLine(c, item, { language: 'en', t: k => k });
};

describe('Kishin Rage: i corni del Hungerseed fanno +1d4 elettricità con l\'effetto attivo', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const hungerseed = () => build('Human', 'Hungerseed', 17);
    it('senza l\'effetto la riga delle corna non ha elettricità; con l\'effetto sì', () => {
        const c = hungerseed();
        const horns = getRuleGrantedStrikes(c).find(w => w.id.endsWith('-horns'));
        expect(horns, 'il Colpo delle corna').toBeDefined();
        const ticks = (ch: Character) => getWeaponOptionalModifiers(ch, getRuleGrantedStrikes(ch).find(w => w.id === horns!.id)!, undefined, undefined, 'test:horns');
        const on = recalculateCharacter({ ...c, activeEffects: [effectOn('Kishin Rage')] } as Character);
        const dump = (ch: Character) => JSON.stringify([line(ch, horns!.id).damageText, ticks(ch).map(m => [m.name, m.dice, m.diceType, m.selectors])]);
        expect(dump(c)).not.toMatch(/electricity/);
        // «your horns deal an additional 1d4 electricity damage»: a ogni Colpo con le corna, da solo, come danno di altro tipo (nessuna spunta da confermare)
        expect(line(on, horns!.id).damageText, dump(on)).toMatch(/\+1d4 electricity/);
        expect(ticks(on).some(m => m.diceType === 'electricity' || m.dice === '1d4'), dump(on)).toBe(false);
        // le corna soltanto: il Pugno non ha il danno
        expect(line(on, 'fist').damageText).not.toMatch(/electricity/);
        expect(getWeaponOptionalModifiers(on, getFistWeapon(on), undefined, undefined, 'test:fist').some(m => m.diceType === 'electricity')).toBe(false);
        // spento l'effetto torna com'era
        expect(line(recalculateCharacter({ ...on, activeEffects: [] } as Character), horns!.id).damageText).not.toMatch(/electricity/);
    });
});
const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const strikeButtons = (c: Character, id: string) => {
    const w = getRuleGrantedStrikes(c).find(x => x.id === id)!;
    return persistentStrikeButtons(getWeaponOptionalModifiers(c, w, undefined, undefined, 'test:strike'));
};

describe('Bloodletting Fangs: sul critico delle zanne del dhampir, 1d4 sanguinamento persistente', () => {
    it('con il talento Fangs: il Colpo c\'e\' e il pulsante persistente e\' solo sul critico', () => {
        const withoutFeat = build('Human', 'Dhampir', 9, { feats: [featEntry('Fangs')] });
        const fangs = getRuleGrantedStrikes(withoutFeat).find(w => w.id.endsWith('-fangs'));
        expect(fangs, 'il Colpo delle zanne').toBeDefined();
        expect(strikeButtons(withoutFeat, fangs!.id)).toEqual([]);
        const c = build('Human', 'Dhampir', 9, { feats: [featEntry('Fangs'), featEntry('Bloodletting Fangs')] });
        expect(strikeButtons(c, fangs!.id)).toMatchObject([{ kind: 'criticalOnly', formula: '1d4', damageType: 'bleed' }]);
    });
});
describe('Werecreature: i Colpi della forma (Feeding Frenzy sulle fauci)', () => {
    const were = (form: 'humanoid' | 'hybrid' | 'animal', feats: CharacterFeat[]) => build('Human', undefined, 8, {
        feats, werecreatureArchetype: { selectedType: 'wereshark', currentForm: form, forcedTransformation: false } as never,
    });
    const dedication = () => ({ ...featEntry('Werecreature Dedication'), source: 'class', slotType: 'class' }) as CharacterFeat;
    const frenzy = () => ({ ...featEntry('Feeding Frenzy'), source: 'class', slotType: 'class' }) as CharacterFeat;
    it('forma umanoide: nessun Colpo del werecreature; ibrida: fauci 1d8 perforanti con il tratto presa', () => {
        expect(getRuleGrantedStrikes(were('humanoid', [dedication()])).some(w => w.id.endsWith('-jaws'))).toBe(false);
        const jaws = getRuleGrantedStrikes(were('hybrid', [dedication()])).find(w => w.id.endsWith('-jaws'));
        expect(jaws, 'il Colpo jaws').toBeDefined();
        expect([jaws!.damage, jaws!.damageType, jaws!.category, jaws!.group]).toEqual(['1d8', 'piercing', 'unarmed', 'brawling']);
        expect(jaws!.traits).toEqual(expect.arrayContaining(['grapple', 'unarmed']));
    });
    it('la dedica conta: senza (livello sotto quello del talento, o talento tolto) nessun Colpo, anche in forma ibrida; al livello del talento le fauci', () => {
        const c = were('hybrid', [dedication()]);
        expect(getRuleGrantedStrikes(c).some(w => w.id.endsWith('-jaws'))).toBe(true);
        expect(getRuleGrantedStrikes(recalculateCharacter({ ...c, level: 1 } as Character)).some(w => w.id.endsWith('-jaws'))).toBe(false);
        expect(getRuleGrantedStrikes(recalculateCharacter({ ...c, feats: [] } as Character)).some(w => w.id.endsWith('-jaws'))).toBe(false);
    });
    it('Feeding Frenzy: sul critico delle fauci 1d4 sanguinamento persistente; senza il talento niente', () => {
        const c = were('hybrid', [dedication(), frenzy()]);
        const jaws = getRuleGrantedStrikes(c).find(w => w.id.endsWith('-jaws'))!;
        expect(strikeButtons(c, jaws.id)).toMatchObject([{ kind: 'criticalOnly', formula: '1d4', damageType: 'bleed' }]);
        const plain = were('hybrid', [dedication()]);
        expect(strikeButtons(plain, getRuleGrantedStrikes(plain).find(w => w.id.endsWith('-jaws'))!.id)).toEqual([]);
    });
});
describe('Guerrilla Weaponry: la cerbottana passa da 1 a 1d4 e prende mortale d4', () => {
    // la Dedizione che il talento richiede c'è sempre: la differenza la fa solo Guerrilla Weaponry
    const dedication = () => ({ ...featEntry('Guerrilla Dedication'), source: 'class', slotType: 'class' }) as CharacterFeat;
    const blowgun = (feats: CharacterFeat[]) => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, feats: [dedication(), ...feats],
        equipment: [{ id: getWeapons().find(w => w.name === 'Blowgun')!.id, name: 'Blowgun', quantity: 1, bulk: 0.1, wielded: { hands: 1 } } as never],
    } as Character);
    const read = (c: Character) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
        return getStrikeLine(c, item, { language: 'en', t: k => k });
    };
    it('con la runa di colpo (striking): senza il talento la cerbottana resta senza dado (1), con il talento 2d4 (max(1 + striking, dadi dell\'arma))', () => {
        const striking = (feats: CharacterFeat[]) => {
            const c = blowgun(feats);
            return recalculateCharacter({ ...c, equipment: c.equipment.map(e => ({ ...e, runes: { strikingRune: 'striking' } })) } as Character);
        };
        expect(read(striking([])).damageText).toMatch(/^1(\+\d+)? piercing/);
        const feat = { ...featEntry('Guerrilla Weaponry'), source: 'class', slotType: 'class' } as CharacterFeat;
        expect(read(striking([feat])).damageText).toMatch(/^2d4(\+\d+)? piercing/);
    });
    it('senza il talento: 1 perforante, nessun mortale; con il talento: 1d4 e mortale d4', () => {
        const base = read(blowgun([]));
        expect(base.damageText).toMatch(/^1(\+\d+)? piercing/);
        expect(base.strikeTraits.some(t => /deadly/.test(t))).toBe(false);
        const feat = { ...featEntry('Guerrilla Weaponry'), source: 'class', slotType: 'class' } as CharacterFeat;
        const withFeat = read(blowgun([feat]));
        expect(withFeat.damageText).toMatch(/^1d4(\+\d+)? piercing/);
        expect(withFeat.strikeTraits).toContain('deadly-d4');
    });
});
describe('Iris of the Sky: con «Sear the Sky» acceso (solar-flame) tutto il danno del Colpo e\' di fuoco', () => {
    const iris = () => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Gunslinger')!, level: 12,
        equipment: [{ id: getWeapons().find(w => w.name === 'Iris of the Sky')!.id, name: 'Iris of the Sky', quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
    } as Character);
    const read = (c: Character) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!, { language: 'en', t: k => k });
    it('spento: perforante; acceso: fuoco', () => {
        const c = iris();
        expect(read(c).damageText).toMatch(/piercing/);
        expect(read(c).damageText).not.toMatch(/fire/);
        const on = recalculateCharacter(setSituationToggle(c, 'solar-flame', true));
        expect(read(on).damageText).toMatch(/fire/);
        expect(read(on).damageText).not.toMatch(/piercing/);
    });
});
describe('Bolt of War: con l\'interruttore acceso la balestra ha il tratto splash e non paga la gittata del 2° e 3° incremento', () => {
    const war = () => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 17,
        equipment: [{ id: getWeapons().find(w => w.name === 'Jistkan War Crossbow')!.id, name: 'Jistkan War Crossbow', quantity: 1, bulk: 2, wielded: { hands: 2 } } as never],
    } as Character);
    const item = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
    it('tratto splash solo con l\'interruttore acceso', () => {
        const c = war();
        expect(getStrikeLine(c, item(c), { language: 'en', t: k => k }).strikeTraits).not.toContain('splash');
        const on = recalculateCharacter(setSituationToggle(c, 'bolt-of-war', true));
        expect(getStrikeLine(on, item(on), { language: 'en', t: k => k }).strikeTraits).toContain('splash');
    });
    it('«for this Strike»: il Colpo che apre la finestra spegne l\'interruttore (tratto e gittata tornano normali); un altro Colpo non lo spende', () => {
        const c = war();
        const on = recalculateCharacter(setSituationToggle(c, 'bolt-of-war', true));
        const w = (item(on) as unknown as { weaponData: Parameters<typeof spendSingleUseStrikeToggles>[1] }).weaponData;
        const spent = spendSingleUseStrikeToggles(on, w);
        expect(spent).not.toBeNull();
        expect(getStrikeLine(spent!, item(spent!), { language: 'en', t: k => k }).strikeTraits).not.toContain('splash');
        expect(getRangePenaltyRules(spent!, w as never).ignoreUpTo).toBe(0);
        expect(spendSingleUseStrikeToggles(on, getFistWeapon(on) as never)).toBeNull();
        expect(spendSingleUseStrikeToggles(c, w)).toBeNull();
    });
    it('gittata: spento il 2° e il 3° incremento costano (-2, -4); acceso nulla fino al 3°, il 4° costa ancora', () => {
        const c = war();
        const on = recalculateCharacter(setSituationToggle(c, 'bolt-of-war', true));
        const rule = (ch: Character) => getRangePenaltyRules(ch, (item(ch) as unknown as { weaponData: Parameters<typeof getRangePenaltyRules>[1] }).weaponData);
        expect([2, 3, 4].map(n => rangePenaltyFor(n, rule(c)))).toEqual([-2, -4, -6]);
        expect([2, 3, 4].map(n => rangePenaltyFor(n, rule(on)))).toEqual([0, 0, -6]);
    });
});
describe('Breaker Surki: cuneo scavatore (evoluzione scelta con Grand Metamorphosis)', () => {
    const surki = (withEvolution: boolean) => build('Surki', 'Breaker Surki', 9, {
        feats: [{ ...featEntry('Grand Metamorphosis'), choiceMap: withEvolution ? { evolution: 'digging-wedge' } : {} } as CharacterFeat],
    });
    const claw = (c: Character) => getRuleGrantedStrikes(c).find(w => w.id.endsWith('-claw'))!;
    it('con l\'evoluzione e la spunta accesa: artiglio 1d6, magico, razing, versatile F, non piu\' agile; spenta: 1d4 agile', () => {
        const c = surki(true);
        expect(claw(c)).toMatchObject({ damage: '1d4' });
        expect(claw(c).traits).toContain('agile');
        const on = recalculateCharacter(setSituationToggle(c, 'digging-wedge-active', true));
        const w = claw(on);
        expect(w.damage).toBe('1d6');
        expect(w.traits).toEqual(expect.arrayContaining(['magical', 'razing', 'versatile-force']));
        expect(w.traits).not.toContain('agile');
    });
    it('senza l\'evoluzione la spunta non esiste e l\'artiglio non cambia', () => {
        const on = recalculateCharacter(setSituationToggle(surki(false), 'digging-wedge-active', true));
        expect(claw(on)).toMatchObject({ damage: '1d4' });
        expect(claw(on).traits).toContain('agile');
    });
});
void getFeats;
