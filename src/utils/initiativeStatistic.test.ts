/**
 * Bonus all'iniziativa legati a una statistica.
 * Senza altre condizioni valgono da soli ogni volta che si tira con quella statistica (nessuna spunta): Harmlessly Cute e Ant Kholo «+1 circumstance bonus
 * to initiative checks when you roll Deception for initiative», Escaped from Time «You can always choose to roll Occultism for initiative; when you do so,
 * you gain a +2 circumstance bonus». Con una condizione restano una spunta, limitata alle loro abilità: Operatic Adventurer «+3 circumstance bonus to
 * initiative rolls if you roll Acrobatics, Intimidation, or Performance for initiative» (su un palco, in un'arena o al centro di una folla).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getBackgrounds, getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers, modifierAppliesToRoll } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck, getInitiativeReadiness, getInitiativeSkills } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';
import { formatSelectors } from './selectorLabel';

const none = calculateConditionPenalties([]);
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as unknown as Character);
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' } as CharacterFeat);
const kholo = (heritage: string) => ({ ancestryId: ancestries.find(a => a.name === 'Kholo')!.id, heritageId: getHeritages().find(h => h.name === heritage)!.id });
const fromTime = () => ({ backgroundId: getBackgrounds().find(b => b.name === 'Escaped from Time')!.id });

const skillsOf = (c: Character) => calculateSkills(c, none, getArmorPenalties(0, null));
const check = (c: Character, stat: string) => getInitiativeCheck(c, getPerceptionMod(c, none), skillsOf(c), stat);
/** La statistica da sola, senza i bonus di iniziativa */
const base = (c: Character, stat: string) => (stat === 'perception' ? getPerceptionMod(c, none) : skillsOf(c).find(s => s.id.toLowerCase() === stat || s.name.toLowerCase() === stat)!.modifier);
/** Quanto l'iniziativa tirata con quella statistica supera la statistica, con le spunte nominate accese: la strada di useInitiativeRoll */
const bonus = (c: Character, stat: string, ticked?: string) => {
    clearArmedModifiers();
    listOptionalRollModifiers(c).filter(m => m.name === ticked).forEach(m => setArmedModifier(m, true));
    const { modifier, selectors, existingBonuses } = check(c, stat);
    return applyArmedModifiers(selectors, modifier, existingBonuses).modifier - base(c, stat);
};
/** Le spunte sul tiro d'iniziativa di quella fonte */
const ticks = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.name === name && m.selectors.some(s => s.startsWith('initiative')));

afterEach(() => clearArmedModifiers());

describe('bonus sempre validi con la loro statistica: automatici', () => {
    it.each([['Proximity Alert', 1], ['Elven Instincts', 5], ['Ambush Awareness', 5], ['Eye of Ozem', 4]] as const)('%s: +2 alla Percezione senza spunte, niente con Furtività (slug e _id)', (name, level) => {
        for (const featId of [feat(name).id, feat(name).rawId!]) {
            // Eye of Ozem è un talento d'archetipo: vale solo con la sua Dedizione
            const dedication = name === 'Eye of Ozem' ? [entry('lastwall-sentry-dedication', 2)] : [];
            const c = build({ feats: [...dedication, entry(featId, level)] });
            expect([bonus(c, 'perception'), bonus(c, 'stealth'), ticks(c, name)], featId).toEqual([2, 0, []]);
        }
    });

    it('il bonus automatico segue il livello del talento: sotto non conta, risalendo torna', () => {
        const feats = [entry(feat('Elven Instincts').id, 5)];
        expect([4, 5].map(level => bonus(build({ level, feats }), 'perception'))).toEqual([0, 2]);
    });

    it('Harmlessly Cute: +1 solo con Inganno, senza spunte (slug e _id)', () => {
        for (const featId of [feat('Harmlessly Cute').id, feat('Harmlessly Cute').rawId!]) {
            const c = build({ feats: [entry(featId, 1)] });
            expect([bonus(c, 'deception'), bonus(c, 'perception'), bonus(c, 'stealth'), ticks(c, 'Harmlessly Cute')], featId).toEqual([1, 0, 0, []]);
        }
    });

    it('Ant Kholo: +1 solo con Inganno, senza spunte; un\'altra eredità kholo non lo ha', () => {
        const ant = build(kholo('Ant Kholo'));
        expect([bonus(ant, 'deception'), bonus(ant, 'perception'), bonus(ant, 'stealth'), ticks(ant, 'Ant Kholo')]).toEqual([1, 0, 0, []]);
        expect(bonus(build(kholo('Great Kholo')), 'deception')).toBe(0);
    });

    // «+1 circumstance bonus to Deception checks to Lie when specifically claiming innocence»: un tiro d'iniziativa non è un Mentire, e lì c'è già il +1 automatico
    it('Ant Kholo: la spunta sul Mentire resta sul tiro di Inganno e non compare sul tiro d\'iniziativa con Inganno', () => {
        const ant = build(kholo('Ant Kholo'));
        const lie = listOptionalRollModifiers(ant).filter(m => m.name === 'Ant Kholo' && m.conditions.includes('action:lie'));
        expect(lie).toHaveLength(1);
        expect(modifierAppliesToRoll(lie[0], ['skill-deception'])).toBe(true);
        expect(modifierAppliesToRoll(lie[0], check(ant, 'deception').selectors)).toBe(false);
        // Spuntata: il tiro d'iniziativa non la nomina e non la consuma
        const roll = check(ant, 'deception');
        clearArmedModifiers();
        setArmedModifier(lie[0], true);
        expect(applyArmedModifiers(roll.selectors, roll.modifier, roll.existingBonuses)).toMatchObject({ modifier: roll.modifier, labelSuffix: '' });
        expect(getArmedModifiers().map(m => m.id)).toEqual([lie[0].id]);
        clearArmedModifiers();
    });

    it('Kanchil: +1 solo con Inganno, senza spunte; la spunta sul Mentire per scampare a un pericolo resta sulla prova', () => {
        const kanchil = build({ ancestryId: ancestries.find(a => a.name === 'Sprite')!.id, heritageId: getHeritages().find(h => h.name === 'Kanchil')!.id });
        expect([bonus(kanchil, 'deception'), bonus(kanchil, 'perception'), bonus(kanchil, 'stealth'), ticks(kanchil, 'Kanchil')]).toEqual([1, 0, 0, []]);
        const lie = listOptionalRollModifiers(kanchil).filter(m => m.name === 'Kanchil');
        expect(lie.map(m => [m.bonus, m.selectors, m.conditions])).toEqual([[1, ['skill-deception'], ['action:lie', 'action:sense-motive', 'to-avoid-danger']]]);
        expect(modifierAppliesToRoll(lie[0], ['skill-deception'])).toBe(true);
        expect(modifierAppliesToRoll(lie[0], check(kanchil, 'deception').selectors)).toBe(false);
    });

    it('Escaped from Time: +2 solo con Occultismo, senza spunte', () => {
        const c = build(fromTime());
        expect([bonus(c, 'occultism'), bonus(c, 'perception'), bonus(c, 'stealth'), ticks(c, 'Escaped from Time')]).toEqual([2, 0, 0, []]);
    });

    it('Escaped from Time: Occultismo si può sempre scegliere per l\'iniziativa, senza conferme (testi in EN e IT)', () => {
        const c = build(fromTime());
        expect(getInitiativeSkills(c)).toContainEqual({ id: 'occultism', source: 'initiative.source.escapedFromTime' });
        expect(getInitiativeReadiness(c, 'occultism').canRoll).toBe(true);
        expect(getInitiativeSkills(build()).some(o => o.id === 'occultism')).toBe(false);
        for (const dict of [en, itDict]) expect((dict as Record<string, string>)['initiative.source.escapedFromTime']).toBeTruthy();
    });

    it('sotto il livello del talento il bonus non c\'è, risalendo torna', () => {
        const low = build({ level: 4, feats: [entry(feat('Elven Instincts').id, 5)] });
        expect(bonus(low, 'perception')).toBe(0);
        expect(bonus(build({ level: 5, feats: low.feats }), 'perception')).toBe(2);
    });

    it('due bonus di circostanza all\'iniziativa non si sommano (Incredible Initiative)', () => {
        const c = build({ feats: [entry(feat('Proximity Alert').id, 1), entry(feat('Incredible Initiative').id, 3)] });
        expect([bonus(c, 'perception'), bonus(c, 'stealth')]).toEqual([2, 2]);
    });

    // Le fonti di oggi sono tutte di circostanza: la regola di un talento viene cambiata per la durata del test
    it.each([
        ['status', 'status'],
        ['item', 'item'],
        [undefined, 'penalty'], // senza tipo: il «penalty» dei buff, che si somma a tutto
    ] as const)('il buff automatico ha il tipo della regola (%s): si somma al bonus di circostanza', (ruleType, buffType) => {
        const rule = feat('Proximity Alert').rules!.find(r => r.selector === 'initiative') as { type?: string };
        const written = rule.type;
        try {
            rule.type = ruleType;
            const c = build({ feats: [entry(feat('Proximity Alert').id, 1), entry(feat('Incredible Initiative').id, 3)] });
            expect(c.buffs.filter(b => b.selector === 'initiative-perception').map(b => b.type)).toEqual([buffType]);
            expect([bonus(c, 'perception'), bonus(c, 'stealth')]).toEqual([4, 2]);
        } finally {
            rule.type = written;
        }
    });

    it('il ricalcolo ripetuto non raddoppia né lascia il bonus dopo aver tolto il talento', () => {
        const c = recalculateCharacter(recalculateCharacter(build({ feats: [entry(feat('Proximity Alert').id, 1)] })));
        expect(bonus(c, 'perception')).toBe(2);
        expect(bonus(recalculateCharacter({ ...c, feats: [] }), 'perception')).toBe(0);
    });
});

// Tirare l'iniziativa non è un'azione (Mentire, Fintare, Cercare...): la spunta di un bonus legato a un'azione non la tocca, salvo che il testo nomini l'iniziativa
describe('spunte legate a un\'azione', () => {
    const held = (name: string): EquippedItem => {
        const item = getGear().find(g => g.name === name)!;
        return { id: item.id, instanceId: `i-${item.id}`, name: item.name, bulk: 0, quantity: 1, worn: true, invested: true, wielded: { hands: 1 } } as unknown as EquippedItem;
    };
    /** Le spunte di quella fonte e se ciascuna vale per il tiro d'iniziativa / per la prova di quella statistica */
    const reach = (c: Character, name: string, stat: string) => listOptionalRollModifiers(c).filter(m => m.name === name)
        .map(m => [modifierAppliesToRoll(m, check(c, stat).selectors), modifierAppliesToRoll(m, [stat === 'perception' ? 'perception' : `skill-${stat}`])]);

    it.each([
        ['Razmiri Mask', 'deception'], // «Deception checks to Lie or Feint»
        ["Liar's Lexicon", 'deception'], // «Deception checks to Lie»
        ['Umbral Wings', 'perception'], // «+1 item bonus to Seek creatures»
    ])('%s: fuori dal tiro d\'iniziativa, sulla prova resta', (name, stat) => {
        const c = build({ equipment: [held(name)], initiativeContext: 'duel' }); // il duello apre l'iniziativa con Inganno
        const found = reach(c, name, stat);
        expect(found.length, name).toBeGreaterThan(0);
        for (const [initiative, checkRoll] of found) expect([initiative, checkRoll], name).toEqual([false, true]);
    });

    it('anche le spunte scritte a mano, con l\'azione detta a parole (Maestro Cacciatore di Mostri: Ricordare Conoscenze)', () => {
        const c = build({ classId: getClassIdByName('Ranger')!, feats: [entry(feat('Master Monster Hunter').id, 10)], initiativeContext: 'gm' });
        expect(reach(c, 'Master Monster Hunter', 'nature')).toEqual([[false, true]]);
    });

    it('Copertura: «Stealth checks to Hide, Sneak, or Avoid Notice» — Evitare di Farsi Notare è il tiro d\'iniziativa con Furtività, la spunta resta', () => {
        const def = getEffectByName('Cover')!;
        const c = build({ activeEffects: [createActiveEffect(def, 'inst-cover', { choices: { cover: 'cover-standard' } })] });
        const onInitiative = listOptionalRollModifiers(c).filter(m => m.selectors.includes('initiative'));
        expect(onInitiative).toHaveLength(1);
        expect(modifierAppliesToRoll(onInitiative[0], check(c, 'stealth').selectors)).toBe(true);
    });

    it.each([
        ['feat', "Medium's Awareness", 'perception'], // «to Seek and when using Perception for your initiative roll»
        ['item', 'Whispering Veil', 'perception'], // «Perception checks for initiative and to Seek, Search, or Sense Motive»
    ])('il testo nomina l\'iniziativa (%s %s): la spunta resta sul tiro d\'iniziativa', (kind, name, stat) => {
        const c = build(kind === 'feat' ? { feats: [entry(feat(name).id, 6)] } : { equipment: [held(name)] });
        const found = reach(c, name, stat);
        expect(found.length, name).toBeGreaterThan(0);
        for (const [initiative] of found) expect(initiative, name).toBe(true);
    });
});

describe('bonus con una condizione: spunta, limitata alle sue abilità', () => {
    const opera = () => build({ feats: [entry('acrobat-dedication', 2), entry(feat('Operatic Adventurer').id, 12)] });

    it('Operatic Adventurer: +3 spuntato con Acrobazia, Intimidazione o Esibizione, mai con altro', () => {
        const c = opera();
        for (const stat of ['acrobatics', 'intimidation', 'performance']) {
            expect([bonus(c, stat), bonus(c, stat, 'Operatic Adventurer')], stat).toEqual([0, 3]);
        }
        for (const stat of ['perception', 'stealth', 'deception', 'occultism']) expect(bonus(c, stat, 'Operatic Adventurer'), stat).toBe(0);
    });

    it('la spunta mostra le abilità nella riga, e come condizione solo il luogo', () => {
        const [tick] = ticks(opera(), 'Operatic Adventurer');
        expect(tick.conditions).toEqual(['terrain:arena', 'terrain:stage', 'terrain:crowd']);
        expect(tick.conditionsJoin).toBe('or');
        const label = (dict: object) => formatSelectors(tick.selectors, { t: k => (dict as Record<string, string>)[k] ?? k, skillName: s => (s === 'performance' ? 'Esibizione' : undefined) });
        expect(label(itDict)).toContain('Iniziativa (Esibizione)');
        expect(label(en)).toContain('Initiative (');
        expect(label(itDict)).not.toContain('Initiative');
    });
});
