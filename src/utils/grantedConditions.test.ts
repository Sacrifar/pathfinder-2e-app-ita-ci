import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getGear, getWeapons, getArmor, getShields, getFeats } from '../data/pf2e-loader';
import { getEffectiveConditions, calculateConditionPenalties, getDCPenaltyParts } from './conditionModifiers';
import { getMaxHpBeforeDrained } from './recalcDefenses';
import { getSourcedConditionLines } from './sourcedConditionLines';
import { getItemGrantedConditions } from './grantedConditions';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';

const item = (name: string) => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()].find(g => g.name === name)!;
const own = (name: string, over: Record<string, unknown> = {}) => ({ id: item(name).id, name, bulk: 0, worn: true, invested: true, wielded: { hands: 1 }, ...over });
const base = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 8, ...over } as Character);
const featOf = (slug: string, raw: boolean, level: number) => { const f = getFeats().find(x => x.id === slug)!; expect(f, slug).toBeDefined(); return { featId: raw ? (f.rawId || f.id) : f.id, level }; };
const eq = (...names: string[]) => names.map(n => own(n)) as unknown as Character['equipment'];

describe('condizioni concesse da GrantItem (lotto F3)', () => {
    it('Axe of the Dwarven Lords impugnata da chi non è un nano: Stupefied 4, con la fonte; senza l\'ascia nessuna', () => {
        expect(item('Axe of the Dwarven Lords')).toBeDefined();
        const c = base({ equipment: eq('Axe of the Dwarven Lords') });
        expect(getItemGrantedConditions(c)).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'stupefied', value: 4, source: 'Axe of the Dwarven Lords' })]));
        expect(getItemGrantedConditions(base())).toEqual([]);
        // oggetto rimosso dall'inventario: la condizione sparisce
        expect(getEffectiveConditions(base({ equipment: [] })).find(x => x.id === 'stupefied')).toBeUndefined();
    });

    it('entra nelle condizioni effettive con la fonte, mai sotto il valore messo a mano, e non riscrive quelle salvate', () => {
        const withAxe = base({ equipment: eq('Axe of the Dwarven Lords') });
        const e = getEffectiveConditions(withAxe).find(x => x.id === 'stupefied');
        expect(e).toMatchObject({ value: 4, source: 'Axe of the Dwarven Lords' });
        const manual = base({ equipment: eq('Axe of the Dwarven Lords'), conditions: [{ id: 'stupefied', value: 5 }] as Character['conditions'] });
        expect(getEffectiveConditions(manual).find(x => x.id === 'stupefied')?.value).toBe(5);
        expect(manual.conditions).toEqual([{ id: 'stupefied', value: 5 }]);
    });

    it('cambia i numeri: Stupefied 4 dell\'Ascia diventa penalità di stato 4 alla CD degli incantesimi', () => {
        const pen = calculateConditionPenalties(getEffectiveConditions(base({ equipment: eq('Axe of the Dwarven Lords') })));
        expect(getDCPenaltyParts('int', pen)).toEqual({ status: -4, other: 0 });
        expect(getDCPenaltyParts('str', pen)).toEqual({ status: 0, other: 0 });
        expect(getDCPenaltyParts('int', calculateConditionPenalties(getEffectiveConditions(base())))).toEqual({ status: 0, other: 0 });
    });

    it('«PF massimi base» del foglio mobile: conta anche il Risucchiato derivato (Chalice di un Campione unholy), una volta sola', () => {
        const unholy = getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === 'unholy')!;
        const champ = (equipment: Character['equipment']) => recalculateCharacter(base({ classId: getClassIdByName('Champion'), deityId: unholy.id, level: 6, equipment }));
        const without = champ([]);
        const drained = champ(eq('Chalice of Justice'));
        expect(drained.hitPoints.max).toBe(without.hitPoints.max - 12);
        // il campo mostra il massimo prima del Risucchiato (come senza l'oggetto), non il valore gia' ridotto
        expect(getMaxHpBeforeDrained(drained)).toBe(without.hitPoints.max);
        expect(getMaxHpBeforeDrained(without)).toBe(without.hitPoints.max);
        // salvato come override e ricalcolato: il Risucchiato si toglie una sola volta
        const edited = recalculateCharacter({ ...drained, hitPoints: { ...drained.hitPoints, maxOverride: getMaxHpBeforeDrained(drained) } } as Character);
        expect(edited.hitPoints.max).toBe(drained.hitPoints.max);
    });

    it('le righe «da fonte» non ripetono una condizione salvata con la sua fonte (Risucchiato del Furiasangue)', () => {
        const stored = base({ conditions: [{ id: 'drained', value: 1, source: 'bloodrager' }] as unknown as Character['conditions'] });
        expect(getSourcedConditionLines(stored, (k: string) => k === 'condition.grantedBy' ? '{name} ({source})' : k, 'en')).toEqual([]);
        const withAxe = base({ equipment: eq('Axe of the Dwarven Lords') });
        expect(getSourcedConditionLines(withAxe, (k: string) => k === 'condition.grantedBy' ? '{name} ({source})' : k, 'en').map(l => l.text)).toEqual(['Stupefied 4 (Axe of the Dwarven Lords)']);
    });

    it('Chalice of Justice: Drained 2 solo a chi è unholy (Campione di una divinità holy: nulla)', () => {
        const items = eq('Chalice of Justice');
        const deityWith = (what: 'holy' | 'unholy') => getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === what)!;
        const champion = (what: 'holy' | 'unholy') => base({ classId: getClassIdByName('Champion'), deityId: deityWith(what).id, equipment: items });
        expect(getItemGrantedConditions(champion('holy'))).toEqual([]);
        expect(getItemGrantedConditions(champion('unholy'))).toEqual([expect.objectContaining({ id: 'drained', value: 2, source: 'Chalice of Justice' })]);
    });

    it('Giant Catch Pole (Clumsy 1 mentre lo si impugna, nessun predicato): con l\'oggetto sì, tolto no', () => {
        expect(getItemGrantedConditions(base({ equipment: eq('Giant Catch Pole') }))).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Giant Catch Pole' })]);
        expect(getItemGrantedConditions(base({ equipment: [] }))).toEqual([]);
    });

    it('Scion Transformation (Clumsy 1 permanente), slug e _id; sotto il livello del talento non vale e al ritorno sì', () => {
        for (const raw of [false, true]) {
            const c = base({ level: 17, feats: [featOf('scion-transformation', raw, 17)] } as unknown as Partial<Character>);
            expect(getItemGrantedConditions(c), `raw=${raw}`).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Scion Transformation' })]);
        }
        const feats = [featOf('scion-transformation', false, 17)];
        expect(getItemGrantedConditions(base({ level: 16, feats } as unknown as Partial<Character>))).toEqual([]);
        expect(getItemGrantedConditions(base({ level: 17, feats } as unknown as Partial<Character>))).toHaveLength(1);
    });

    it('Ceremony of Growth: Clumsy 1 solo con l\'interruttore acceso, spento nulla', () => {
        const c = base({ level: 13, feats: [featOf('ceremony-of-growth', false, 13)] } as unknown as Partial<Character>);
        expect(getItemGrantedConditions(c)).toEqual([]);
        const on = setSituationToggle(c, 'ceremony-of-growth', true);
        expect(getItemGrantedConditions(on)).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Ceremony of Growth' })]);
        expect(getItemGrantedConditions(setSituationToggle(on, 'ceremony-of-growth', false))).toEqual([]);
    });

    it('Dire Growth (Werecreature): Clumsy 1 solo con la forma ingrandita accesa', () => {
        const werewolf = recalculateCharacter(withArchetypeFeats({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Barbarian')!.id, level: 6, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            werecreatureArchetype: { selectedType: 'werewolf', currentForm: 'humanoid', forcedTransformation: false, silverWeakness: 3,
                feats: { hasDedication: true, hasBeastkinResilience: false, hasRapidHybridization: false, hasWingsOfTheMoon: false, hasDireGrowth: true, hasFeralSenses: false, hasUndyingBeast: false } },
        } as Character, [{ feat: 'Werecreature Dedication', level: 2 }, { feat: 'Dire Growth', level: 6 }]));
        expect(getItemGrantedConditions(werewolf)).toEqual([]);
        const on = setSituationToggle(werewolf, 'dire-growth', true);
        expect(getItemGrantedConditions(on)).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Dire Growth' })]);
        expect(getItemGrantedConditions(setSituationToggle(on, 'dire-growth', false))).toEqual([]);
    });

    it('Enlarged Chassis (Automa): Clumsy 1 finché non si sceglie il potenziamento che lo toglie', () => {
        const c = base({ level: 13, feats: [featOf('enlarged-chassis', false, 13)] } as unknown as Partial<Character>);
        expect(getItemGrantedConditions(c)).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Enlarged Chassis' })]);
    });

    it('Diverse Mystery (Oracolo): Clumsy / Enfeebled con la rivelazione scelta, usata e Cursebound', () => {
        const feats = [{ ...featOf('diverse-mystery', false, 4), choices: ['ancestral-touch'], choiceMap: { diverseMystery: 'ancestral-touch' } }];
        const c = base({ level: 4, feats, conditions: [{ id: 'cursebound', value: 1 }] } as unknown as Partial<Character>);
        const off = getItemGrantedConditions(c);
        const on = getItemGrantedConditions(setSituationToggle(c, 'used-diverse-mystery', true));
        expect(off).toEqual([]);
        expect(on).toEqual([expect.objectContaining({ id: 'clumsy', value: 1, source: 'Diverse Mystery' })]);
        // senza Cursebound la regola non vale; spenta la spunta nemmeno
        expect(getItemGrantedConditions(setSituationToggle({ ...c, conditions: [] } as Character, 'used-diverse-mystery', true))).toEqual([]);
        expect(getItemGrantedConditions(setSituationToggle(setSituationToggle(c, 'used-diverse-mystery', true), 'used-diverse-mystery', false))).toEqual([]);
    });

    it('Quickened permanente e Invisible restano promemoria: nessuna condizione derivata', () => {
        for (const slug of ['perfect-readiness', 'eternal-composition', 'weapon-supremacy']) {
            expect(getItemGrantedConditions(base({ level: 20, feats: [featOf(slug, false, 20)] } as unknown as Partial<Character>)), slug).toEqual([]);
        }
    });

    it('Giant Catch Pole «while wielding it»: solo se è in uso (worn), non se è nello zaino', () => {
        // nello zaino (worn: false) anche se risulta investito: la pertica non e' in mano
        const stowed = [{ ...own('Giant Catch Pole'), worn: false, invested: true, wielded: undefined }] as unknown as Character['equipment'];
        expect(getItemGrantedConditions(base({ equipment: stowed }))).toEqual([]);
        expect(getItemGrantedConditions(base({ equipment: [{ ...own('Giant Catch Pole'), worn: false, invested: false }] as unknown as Character['equipment'] }))).toEqual([]);
        expect(getItemGrantedConditions(base({ equipment: eq('Giant Catch Pole') }))).toHaveLength(1);
    });

    it('Axe of the Dwarven Lords: ramo orco = Drained 4 ed Enfeebled 4 (più Stupefied 4 perché non è un nano); un nano nessuna', () => {
        const orc = ancestries.find(a => a.name === 'Orc' || a.name === 'Half-Orc');
        const dwarf = ancestries.find(a => a.name === 'Dwarf')!;
        expect(orc).toBeDefined();
        const got = getItemGrantedConditions(base({ ancestryId: orc!.id, equipment: eq('Axe of the Dwarven Lords') }));
        expect(got.map(c => [c.id, c.value]).sort()).toEqual([['drained', 4], ['enfeebled', 4], ['stupefied', 4]]);
        expect(getItemGrantedConditions(base({ ancestryId: dwarf.id, equipment: eq('Axe of the Dwarven Lords') }))).toEqual([]);
    });

    it('i PF massimi scendono di 2 × livello con Chalice of Justice da unholy (Risucchiato 2 dalla fonte), non da holy', () => {
        const deityWith = (what: 'holy' | 'unholy') => getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === what)!;
        const champ = (what: 'holy' | 'unholy', equipment: Character['equipment']) => recalculateCharacter(base({ classId: getClassIdByName('Champion'), deityId: deityWith(what).id, level: 6, equipment }));
        const without = champ('unholy', []);
        const unholy = champ('unholy', eq('Chalice of Justice'));
        expect(without.hitPoints.max - unholy.hitPoints.max).toBe(2 * 6);
        expect(champ('holy', eq('Chalice of Justice')).hitPoints.max).toBe(champ('holy', []).hitPoints.max);
    });

    it('fatti self:condition:*: una condizione derivata è vista dai predicati della scheda', () => {
        const c = base({ equipment: eq('Axe of the Dwarven Lords') });
        expect(evaluateSheetPredicate(['self:condition:stupefied'], buildSheetFacts(c))).toBe('pass');
        expect(evaluateSheetPredicate(['self:condition:stupefied'], buildSheetFacts(base()))).toBe('fail');
    });

    it('Leaden Steps (effetto della libreria, ricevuto): acceso dà Encumbered con la fonte e la Velocità scende di 10; spento no', () => {
        const def = getEffectByName('Leaden Steps')!;
        expect(def, 'Leaden Steps nella libreria').toBeDefined();
        const eff = createActiveEffect(def, 'inst-leaden', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const off = recalculateCharacter(base({ ancestryId: human } as Partial<Character>));
        const on = recalculateCharacter(base({ ancestryId: human, activeEffects: [eff] } as Partial<Character>));
        expect(getEffectiveConditions(on).find(c => c.id === 'encumbered')).toMatchObject({ source: 'Leaden Steps' });
        expect(off.speed.land - on.speed.land).toBe(10);
    });

    it('Unburdened Iron: Encumbered toglie 5 piedi invece di 10', () => {
        const def = getEffectByName('Leaden Steps')!;
        const eff = createActiveEffect(def, 'inst-leaden', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const plain = recalculateCharacter(base({ ancestryId: human, activeEffects: [eff] } as Partial<Character>));
        const iron = recalculateCharacter(base({ ancestryId: human, activeEffects: [eff], feats: [featOf('unburdened-iron', false, 1)] } as unknown as Partial<Character>));
        expect(iron.speed.land - plain.speed.land).toBe(5);
    });

    const caster = (classId: string | undefined, tradition: string, extra: Record<string, unknown> = {}) => ({ classId, spellcasting: { tradition, spellcastingType: 'prepared', spellSlots: {}, ...extra } } as unknown as Partial<Character>);

    it('atomo self:caster:tradition:<tradizione>: voce principale della classe, dediche, innati; un non lanciatore nessuna', () => {
        const at = (c: Character, t: string) => evaluateSheetPredicate([`self:caster:tradition:${t}`], buildSheetFacts(c));
        const wizard = base(caster(getClassIdByName('Wizard'), 'arcane'));
        expect(at(wizard, 'arcane')).toBe('pass');
        expect(at(wizard, 'divine')).toBe('fail');
        // la voce di base di una classe che non lancia (Guerriero) non e' una tradizione di lancio
        expect(at(base(caster(getClassIdByName('Fighter'), 'arcane')), 'arcane')).toBe('fail');
        // dedica di lanciatore su una classe che non lancia: la voce porta `archetypeCasting`
        expect(at(base(caster(getClassIdByName('Fighter'), 'divine', { archetypeCasting: 'Cleric' })), 'divine')).toBe('pass');
        // seconda voce di una dedica su una classe che lancia (Mago con Chierico) e incantesimo innato con una tradizione propria
        const twoEntries = base(caster(getClassIdByName('Wizard'), 'arcane', { archetypeEntry: { archetype: 'Cleric', archetypeSlug: 'cleric', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained' } }));
        expect(at(twoEntries, 'divine')).toBe('pass');
        expect(at(twoEntries, 'arcane')).toBe('pass');
        const innate = base(caster(getClassIdByName('Fighter'), 'arcane', { innateSpells: [{ spellId: 'x', tradition: 'primal', source: 'Heritage', sourceType: 'heritage', maxUses: 1 }] }));
        expect(at(innate, 'primal')).toBe('pass');
        expect(at(base(), 'arcane')).toBe('fail');
    });

    it('atomo deity:primary:<slug>', () => {
        const zon = getDeities().find(d => d.name === 'Zon-Kuthon')!;
        const other = getDeities().find(d => d.name !== 'Zon-Kuthon')!;
        expect(zon).toBeDefined();
        const at = (c: Character) => evaluateSheetPredicate(['deity:primary:zon-kuthon'], buildSheetFacts(c));
        expect(at(base({ deityId: zon.id }))).toBe('pass');
        expect(at(base({ deityId: other.id }))).toBe('fail');
        expect(at(base())).toBe('fail');
    });

    it('Robe of the Archmagi (e Greater): Stupefied 2 a chi non lancia con la tradizione arcana, niente a un incantatore arcano', () => {
        for (const name of ['Robe of the Archmagi', 'Robe of the Archmagi (Greater)']) {
            // la veste e' un'armatura (vestiti): sta nello slot dell'armatura indossata
            const worn = { equipment: eq(name), equippedArmor: item(name).id } as Partial<Character>;
            expect(getItemGrantedConditions(base({ ...worn })), `${name} senza lancio`).toEqual([expect.objectContaining({ id: 'stupefied', value: 2, source: name })]);
            expect(getItemGrantedConditions(base({ ...caster(getClassIdByName('Cleric'), 'divine'), ...worn })), `${name} chierico`).toEqual([expect.objectContaining({ id: 'stupefied', value: 2 })]);
            expect(getItemGrantedConditions(base({ ...caster(getClassIdByName('Wizard'), 'arcane'), ...worn })), `${name} mago`).toEqual([]);
        }
    });

    it('Unburdened Iron: la penalità alla Velocità di un effetto (Clinging Ice, -5 / -10) cala di 5; con Ingombrato si riduce solo la più grande', () => {
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const ice = getEffectByName('Clinging Ice')!;
        expect(ice, 'Clinging Ice nella libreria').toBeDefined();
        const iceOn = (choice: string) => createActiveEffect(ice, 'inst-ice', { rank: defaultEffectRank(ice), choices: { ...defaultEffectChoices(ice), clingingIce: choice } });
        const speedOf = (extra: Partial<Character>) => recalculateCharacter(base({ ancestryId: human, ...extra } as Partial<Character>)).speed.land;
        const iron = [featOf('unburdened-iron', false, 1)];
        const plain5 = speedOf({ activeEffects: [iceOn('-5')] });
        const plain10 = speedOf({ activeEffects: [iceOn('-10')] });
        expect(plain10).toBeLessThan(plain5);
        expect(speedOf({ activeEffects: [iceOn('-5')], feats: iron } as unknown as Partial<Character>) - plain5).toBe(5);
        expect(speedOf({ activeEffects: [iceOn('-10')], feats: iron } as unknown as Partial<Character>) - plain10).toBe(5);
        // una sola penalità ridotta: con Ingombrato (-10) e Clinging Ice -5 si riduce Ingombrato (la più grande), non entrambe
        const leaden = createActiveEffect(getEffectByName('Leaden Steps')!, 'inst-leaden', { rank: 1, choices: defaultEffectChoices(getEffectByName('Leaden Steps')!) });
        const both = speedOf({ activeEffects: [iceOn('-5'), leaden] });
        expect(speedOf({ activeEffects: [iceOn('-5'), leaden], feats: iron } as unknown as Partial<Character>) - both).toBe(5);
    });

    it('Shadowpiercer: Drained 4 ed Enfeebled 4 solo a chi ha Zon-Kuthon come divinita\'', () => {
        const zon = getDeities().find(d => d.name === 'Zon-Kuthon')!;
        const other = getDeities().find(d => d.name !== 'Zon-Kuthon')!;
        const equipment = eq('Shadowpiercer');
        expect(getItemGrantedConditions(base({ deityId: zon.id, equipment })).map(c => [c.id, c.value]).sort()).toEqual([['drained', 4], ['enfeebled', 4]]);
        expect(getItemGrantedConditions(base({ deityId: other.id, equipment }))).toEqual([]);
        expect(getItemGrantedConditions(base({ equipment }))).toEqual([]);
    });
});
