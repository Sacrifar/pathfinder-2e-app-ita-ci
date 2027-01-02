import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getArmor, getFeats, getGear } from '../data/pf2e-loader';
import { equipArmorFromInventory } from './defenseEquip';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { createActiveEffect } from './effectInstances';
import { activateEffect } from './effectActivation';
import { getArmorSpecializationResistances } from './armorSpecialization';
import { isArmorSuppressedByForm } from './acSuppression';
import { getPerfectProtectionDC } from './guardianTechniques';
import { remainingStealthPenalty, armorCheckPenaltyForSkill } from './armorPenalties';
import { applyApexItem, getApexItemInfo } from './equipmentRules';
import { getActiveRules, buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { evaluateRuleNumber } from './ruleValues';

// Lotto A2: con Vapor Form / Body of Air l'armatura perde «all other effects and bonuses from armor» (Player Core, Vapor Form).
// Dati veri: Cinetista L14 (fixture Q08), Breastplate +1 resiliente +1 potenza, Forza 10 (penalità di prova -2, Velocità -5).

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const bodyOfAir = getFeats().find(f => f.name === 'Body of Air')!;

const wornAt = (runes: Record<string, unknown>, armorName = 'Breastplate'): Character => {
    const armor = getArmor().find(a => a.name === armorName)!;
    const entry = { id: armor.id, instanceId: 'bp', name: armor.name, bulk: 2, runes } as unknown as Character['equipment'][number];
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level: 14,
        feats: [{ featId: bodyOfAir.rawId ?? bodyOfAir.id, level: 14, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number]],
        equipment: [entry],
    } as Character);
    return recalculateCharacter(equipArmorFromInventory(base, armor, 'bp'));
};
const formOn = (c: Character): Character =>
    recalculateCharacter(activateEffect(c, createActiveEffect(getEffectByName('Body of Air')!, 'inst-boa', { rank: 14 })));
const armorOf = (name = 'Breastplate') => getArmor().find(a => a.name === name)!;

describe('Lotto A2: effetti dell\'armatura con la forma', () => {
    const base = wornAt({ potencyRune: 1, resilientRune: 1 });
    const on = formOn(base);

    it('la forma è riconosciuta solo da accesa', () => {
        expect(isArmorSuppressedByForm(base)).toBe(false);
        expect(isArmorSuppressedByForm(on)).toBe(true);
    });

    it('1. penalità di prova: spenta -2 (Forza 10), con la forma 0; spenta di nuovo torna -2', () => {
        const p = (c: Character) => getEffectiveArmorPenalties(c, armorOf());
        expect(p(base).checkPenalty).toBe(-2);
        expect(p(on).checkPenalty).toBe(0);
        expect(p(on).noisy).toBe(false);
        expect(p({ ...on, activeEffects: [] }).checkPenalty).toBe(-2);
    });

    it('2. penalità di Velocità: spenta -5 sulla Velocità a terra, con la forma 0', () => {
        expect(getEffectiveArmorPenalties(base, armorOf()).speedPenalty).toBe(-5);
        expect(getEffectiveArmorPenalties(on, armorOf()).speedPenalty).toBe(0);
        expect(Number(on.speed.land) - Number(base.speed.land)).toBe(5);
        expect(Number(formOn({ ...base, activeEffects: [] }).speed.land)).toBeGreaterThan(0);
    });

    it('3. runa resiliente: +1 ai tiri salvezza spenta, 0 con la forma (tutti e tre)', () => {
        const noRune = wornAt({ potencyRune: 1 });
        for (const s of ['fortitude', 'reflex', 'will'] as const) {
            expect(calculateSavingThrow(base, s) - calculateSavingThrow(noRune, s), s).toBe(1);
            expect(calculateSavingThrow(on, s) - calculateSavingThrow(formOn(noRune), s), `${s} con la forma`).toBe(0);
        }
    });

    it('4. specializzazione dell\'armatura: nessuna resistenza con la forma (se spenta ne dà)', () => {
        // Il Cinetista non ha «Armor Expertise» (spenta è vuota): qui un Guerriero L14 con Breastplate (gruppo piastre → tagliente), forma accesa via effetto
        const armor = armorOf();
        const entry = { id: armor.id, instanceId: 'bp', name: armor.name, bulk: 2, runes: { potencyRune: 1 } } as unknown as Character['equipment'][number];
        const fighter = recalculateCharacter(equipArmorFromInventory(recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, ancestryId: human, level: 14, equipment: [entry],
        } as Character), armor, 'bp'));
        const spec = (c: Character) => c.resistances.filter(r => r.id.startsWith('derived:classFeature:armor-specialization'));
        expect(getArmorSpecializationResistances(fighter)).toEqual([{ type: 'slashing', value: 2 }]);
        expect(spec(fighter)).toHaveLength(1);
        const fighterOn = formOn(fighter);
        expect(isArmorSuppressedByForm(fighterOn)).toBe(true);
        expect(getArmorSpecializationResistances(fighterOn)).toEqual([]);
        expect(spec(fighterOn)).toHaveLength(0);
        expect(spec(recalculateCharacter({ ...fighterOn, activeEffects: [] }))).toHaveLength(1);
        expect(getArmorSpecializationResistances(on)).toEqual([]);
    });

    it('5a. rune di proprietà: resistenza all\'acido della runa solo senza la forma', () => {
        const c = wornAt({ potencyRune: 1, resilientRune: 1, propertyRunes: ['acidResistant'] });
        const acid = (x: Character) => x.resistances.filter(r => r.type === 'acid' && r.id.includes('rune')).length;
        expect(acid(c)).toBe(1);
        expect(acid(formOn(c))).toBe(0);
        expect(acid(recalculateCharacter({ ...formOn(c), activeEffects: [] }))).toBe(1);
    });

    it('5a-bis. rune di proprietà senza resistenza (Scivolosa, Ombra, Fortification): nessun effetto con la forma, nessun cambio senza', () => {
        const runes = { potencyRune: 1, resilientRune: 1, propertyRunes: ['slick', 'shadow', 'fortification'] };
        const c = wornAt(runes);
        const plain = wornAt({ potencyRune: 1, resilientRune: 1 });
        const p = (x: Character) => getEffectiveArmorPenalties(x, armorOf());
        // spenta, sulle penalità cambia solo la Forza richiesta: +1 per la Fortification (dal testo della runa); con la forma sparisce anche quella
        expect(p(plain).strengthRequirement).toBe(3);
        expect(p(c)).toEqual({ ...p(plain), strengthRequirement: 4 });
        expect(p(formOn(c)).strengthRequirement).toBeNull();
        expect(c.resistances.map(r => r.id).sort()).toEqual(plain.resistances.map(r => r.id).sort());
        // con la forma: penalità a 0, nessuna resistenza di rune, nessuna runa letta dai privilegi del Guardiano
        const cOn = formOn(c);
        expect(p(cOn).checkPenalty).toBe(0);
        expect(cOn.resistances.some(r => r.id.startsWith('derived:rune:'))).toBe(false);
        // Guardiano con Perfect Protection (privilegio che resta con la forma): la Fortification della runa non conta più (DC 14, non 12)
        const armor = armorOf();
        const entry = { id: armor.id, instanceId: 'bp', name: armor.name, bulk: 2, runes } as unknown as Character['equipment'][number];
        const pp = { featId: 'perfect-protection', level: 14, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        const g = recalculateCharacter(equipArmorFromInventory(recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Guardian')!, ancestryId: human, level: 14, equipment: [entry], feats: [pp],
        } as Character), armor, 'bp'));
        expect(getPerfectProtectionDC(g)).toBe(12);
        expect(getPerfectProtectionDC(formOn(g))).toBe(14);
    });

    it('5b. regole dell\'oggetto armatura (Hero\'s Plate: resistenza mentale 5): solo senza la forma', () => {
        const c = wornAt({}, "Hero's Plate");
        const rulesOf = (x: Character) => getActiveRules(x, ['Resistance']).filter(r => r.source.kind === 'item' && r.source.slot === 'armor').length;
        expect(rulesOf(c)).toBeGreaterThan(0);
        expect(rulesOf(formOn(c))).toBe(0);
        expect(rulesOf(recalculateCharacter({ ...formOn(c), activeEffects: [] }))).toBeGreaterThan(0);
    });

    // Costruisce un PG (classe, livello, talenti per nome) con un'armatura per nome già indossata (e investita)
    // Un talento d'archetipo porta con sé la Dedizione che richiede (al 2°): senza non ha effetto
    const DEDICATION_OF: Record<string, string> = {
        'Armor Specialist': 'Sentinel Dedication', 'Unshaken in Iron': 'Stalwart Defender Dedication', 'Hellknight Preferment': 'Hellknight Dedication',
    };
    const mk = (className: string, level: number, featNames: string[], armorName: string, runes: Record<string, unknown> = {}): Character => {
        const armor = armorOf(armorName);
        const entry = { id: armor.id, instanceId: 'bp', name: armor.name, bulk: 2, runes, invested: true } as unknown as Character['equipment'][number];
        const taken = featNames.flatMap((n): [string, number][] => [...(DEDICATION_OF[n] ? [[DEDICATION_OF[n], 2] as [string, number]] : []), [n, level]]);
        const feats = taken.map(([n, featLevel]) => {
            const f = getFeats().find(x => x.name === n);
            if (!f) throw new Error(`feat ${n} missing`);
            return { featId: f.rawId ?? f.id, level: featLevel, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        });
        return recalculateCharacter(equipArmorFromInventory(recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName(className)!, ancestryId: human, level, equipment: [entry], feats,
        } as Character), armor, 'bp'));
    };
    const withScores = (c: Character, s: Partial<Record<'str' | 'dex' | 'con', number>>): Character =>
        ({ ...c, abilityScores: { ...c.abilityScores, ...s } }) as Character;

    it('1. Mighty Bulwark (Guardiano L8, Full Plate, Des +3): spenta Rif = comp + 4 (niente Des), con la forma comp + 3 (niente +4)', () => {
        const withFeat = mk('Guardian', 8, ['Mighty Bulwark'], 'Full Plate');
        const without = mk('Guardian', 8, [], 'Full Plate');
        const refl = (c: Character) => calculateSavingThrow(withScores(c, { dex: 16 }), 'reflex');
        expect(armorOf('Full Plate').traits.map(t => t.toLowerCase())).toContain('bulwark');
        expect(refl(withFeat) - refl(without)).toBe(1); // spenta: +4 al posto della Des +3
        const onFeat = formOn(withFeat);
        const onWithout = formOn(without);
        expect(refl(onFeat)).toBe(refl(onWithout)); // con la forma: Des +3 piena, nessun +4
        expect(onFeat.buffs?.some(b => b.selector === 'reflex' && b.bonus === 4)).toBe(false);
        expect(withFeat.buffs?.some(b => b.selector === 'reflex' && b.bonus === 4)).toBe(true);
        expect(recalculateCharacter({ ...onFeat, activeEffects: [] }).buffs?.some(b => b.selector === 'reflex' && b.bonus === 4)).toBe(true);
    });

    it('2. specializzazione da talenti (Armor Specialist, Unshaken in Iron): resistenza al taglio solo senza la forma', () => {
        const slash = (c: Character) => c.resistances.filter(r => r.type === 'slashing' && !r.id.startsWith('derived:classFeature:armor-specialization')).map(r => Number(r.value));
        // Armor Specialist (Sentinella, L6): Breastplate (media, gruppo piastre) → resistenza al taglio
        const sentinel = mk('Kineticist', 8, ['Armor Specialist'], 'Breastplate', { potencyRune: 1 });
        expect(slash(sentinel)).toEqual([2]); // 1 + potenza +1 (la formula @armor.system.runes.potency si risolve)
        expect(slash(mk('Kineticist', 8, ['Armor Specialist'], 'Breastplate', { potencyRune: 2 }))).toEqual([3]);
        expect(slash(mk('Kineticist', 8, ['Armor Specialist'], 'Breastplate', {}))).toEqual([1]);
        expect(slash(formOn(sentinel))).toEqual([]);
        expect(slash(recalculateCharacter({ ...formOn(sentinel), activeEffects: [] }))).toEqual(slash(sentinel));
        // Unshaken in Iron (Difensore Incrollabile, L8): richiede grado nell'armatura media
        const unshaken = mk('Guardian', 8, ['Unshaken in Iron'], 'Breastplate', { potencyRune: 1 });
        expect(slash(unshaken)).toEqual([2]);
        expect(slash(formOn(unshaken))).toEqual([]);
    });

    // Predicato semplice (Breastplate: armor:slug:hellknight-breastplate) e annidato (Plate: {or: [...]}, il ramo della scansione ricorsiva)
    it.each([
        ['Hellknight Breastplate', 3], // 2 + potenza +1
        ['Hellknight Plate', 4],       // 3 + potenza +1 (predicato {or: [plate, half-plate]})
    ])('1. Hellknight Preferment (%s +1): resistenza al taglio %i spenta e nessuna con la forma; il +1 Intimidazione («while wearing») resta', (armorName, expected) => {
        const fromFeat = (c: Character) => c.resistances.filter(r => r.type === 'slashing' && r.source?.name === 'Hellknight Preferment').map(r => Number(r.value));
        const intimidation = (c: Character) => (c.buffs ?? []).filter(b => b.selector === 'skill-intimidation' && b.bonus === 1).length;
        const hk = mk('Fighter', 8, ['Hellknight Preferment'], armorName, { potencyRune: 1 });
        expect(fromFeat(hk)).toEqual([expected]);
        expect(intimidation(hk)).toBe(1);
        const on = formOn(hk);
        expect(fromFeat(on)).toEqual([]);
        expect(intimidation(on)).toBe(1); // il bonus del talento resta
        const back = recalculateCharacter({ ...on, activeEffects: [] });
        expect(fromFeat(back)).toEqual([expected]);
        expect(intimidation(back)).toBe(1);
    });

    it('1b. Resistenza da Armatura del Guardiano (armor:category) resta con la forma', () => {
        const guardian = mk('Guardian', 8, [], 'Full Plate');
        const physical = (c: Character) => c.resistances.filter(r => r.type === 'physical').length;
        expect(physical(guardian)).toBeGreaterThan(0);
        expect(physical(formOn(guardian))).toBeGreaterThan(0);
    });

    it('2. @actor.wornArmor / @armor potenza (Disarming Intercept): 1 spenta, 0 con la forma, e con ABP il bonus di difesa', () => {
        const c = mk('Guardian', 8, [], 'Breastplate', { potencyRune: 1 });
        const val = (x: Character, f: string) => evaluateRuleNumber(f, x);
        expect(val(c, '@actor.wornArmor.system.runes.potency')).toBe(1);
        expect(val(c, '2 + @armor.system.runes.potency')).toBe(3);
        const on = formOn(c);
        expect(val(on, '@actor.wornArmor.system.runes.potency')).toBe(0);
        expect(val(on, '@armor.system.runes.potency')).toBe(0);
        expect(val({ ...c, equippedArmor: undefined } as Character, '@armor.system.runes.potency')).toBe(0);
        // ABP: le rune di potenza sono rimosse (GM Core; Foundry le azzera), quindi 0 anche con una runa sull'oggetto (il bonus di difesa è solo della CA)
        const abp = { ...mk('Guardian', 11, ['Disarming Intercept'], 'Breastplate', { potencyRune: 1 }), variantRules: { automaticBonusProgression: true } } as Character;
        expect(val(abp, '@actor.wornArmor.system.runes.potency')).toBe(0);
        expect(val(abp, '@armor.system.runes.potency')).toBe(0);
        expect(val(formOn(abp), '@actor.wornArmor.system.runes.potency')).toBe(0);
        const intercept = getActiveRules(abp, ['FlatModifier']).filter(r => r.source.name === 'Disarming Intercept')
            .map(r => evaluateRuleNumber(r.rule.value, abp, r.selections));
        expect(intercept).toEqual([0]);
    });

    it('2. Armor Specialist con ABP: resistenza 1 (senza potenza), anche con una runa sull\'oggetto', () => {
        const slash = (c: Character) => c.resistances.filter(r => r.type === 'slashing' && !r.id.startsWith('derived:classFeature:armor-specialization')).map(r => Number(r.value));
        const c = { ...mk('Kineticist', 8, ['Armor Specialist'], 'Breastplate', { potencyRune: 1 }), variantRules: { automaticBonusProgression: true } } as Character;
        expect(slash(recalculateCharacter(c))).toEqual([1]);
    });

    it('2. Disarming Intercept (regola del JSON, Guardiano L8, Breastplate +1): +1 di oggetto ad Atletica con la potenza, 0 con la forma', () => {
        const c = mk('Guardian', 8, ['Disarming Intercept'], 'Breastplate', { potencyRune: 1 });
        const bonus = (x: Character) => getActiveRules(x, ['FlatModifier'])
            .filter(r => r.source.name === 'Disarming Intercept')
            .map(r => evaluateRuleNumber(r.rule.value, x, r.selections));
        expect(bonus(c)).toEqual([1]);
        expect(bonus(formOn(c))).toEqual([0]);
        expect(bonus(recalculateCharacter({ ...formOn(c), activeEffects: [] }))).toEqual([1]);
    });

    it('4. rumoroso con la Furtività: Chain Mail (noisy) con Forza 16 ha ancora -2 a Furtività spenta; con la forma niente', () => {
        const armor = armorOf('Chain Mail');
        expect(armor.traits.map(t => t.toLowerCase())).toContain('noisy');
        const c = withScores(mk('Fighter', 8, [], 'Chain Mail'), { str: 16 });
        const p = getEffectiveArmorPenalties(c, armor);
        expect(p.noisy).toBe(true);
        expect(remainingStealthPenalty(p)).toBe(-2);
        expect(armorCheckPenaltyForSkill('dex', p, 'stealth')).toBe(-2);
        const pOn = getEffectiveArmorPenalties(withScores(formOn(c), { str: 16 }), armor);
        expect(pOn.noisy).toBe(false);
        expect(remainingStealthPenalty(pOn)).toBe(0);
        expect(armorCheckPenaltyForSkill('dex', pOn, 'stealth')).toBe(0);
        expect(pOn.baseCheckPenalty).toBe(0);
    });

    it('5. armatura apex (Breastplate of the Mountain, investita): +Cos solo senza la forma', () => {
        const c = mk('Fighter', 8, [], 'Breastplate of the Mountain');
        expect(getApexItemInfo(c.equippedArmor!)?.apex).toBe('con');
        const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
        expect(applyApexItem(scores, c).scores.con).toBe(18);
        expect(applyApexItem(scores, formOn(c)).scores.con).toBe(10);
        expect(applyApexItem(scores, recalculateCharacter({ ...formOn(c), activeEffects: [] })).scores.con).toBe(18);
    });

    it('5b. apice soppresso dalla forma: resta il primo investito, il secondo apice NON prende il suo posto', () => {
        const c = mk('Fighter', 8, [], 'Breastplate of the Mountain');
        const belt = getGear().find(g => g.name === 'Belt of Giant Strength')!;
        const withBelt = { ...c, equipment: [...c.equipment, { id: belt.id, name: belt.name, bulk: 0, worn: true, invested: true, investedAt: 5 }] } as Character;
        const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
        // L'armatura (senza investedAt: dati vecchi) è la prima: senza forma vale lei, con la forma nessun apice
        expect(applyApexItem(scores, withBelt).scores).toMatchObject({ con: 18, str: 10 });
        expect(applyApexItem(scores, formOn(withBelt)).scores).toMatchObject({ con: 10, str: 10 });
    });

    it('non-regressione: senza la forma i valori restano quelli dell\'armatura (nessun effetto attivo)', () => {
        const noEffect = { ...on, activeEffects: [] } as Character;
        const rebuilt = recalculateCharacter(noEffect);
        expect(getEffectiveArmorPenalties(rebuilt, armorOf())).toEqual(getEffectiveArmorPenalties(base, armorOf()));
        expect(rebuilt.speed).toEqual(base.speed);
        expect(rebuilt.resistances.map(r => r.id).sort()).toEqual(base.resistances.map(r => r.id).sort());
        for (const s of ['fortitude', 'reflex', 'will'] as const) expect(calculateSavingThrow(rebuilt, s)).toBe(calculateSavingThrow(base, s));
    });
});
