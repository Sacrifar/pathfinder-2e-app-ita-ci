import { describe, expect, it, vi } from 'vitest';
import * as forms from '../data/battleForms';
import { ancestries, getArmor } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { activateBattleForm } from './battleFormState';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms, type BattleFormSelection } from '../data/battleForms';
import { computeBattleFormView } from './battleFormView';
import { HANDWRAPS_ID } from './fistStrike';

const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';
const PEST_FORM = 'ydsLEGjY89Akc4oZ';
const DRAGON_FORM = '1pC1qjvCuAKzjYo8';

/**
 * Mago di livello 5 (valori scritti a mano): Dex 20 (+5) e Unarmed addestrato (2 + 5 livello) dànno un Pugno a +12;
 * Forza 16 (+3) e Atletica esperta (4 + 5 livello) dànno Atletica 12; Acrobazia non addestrata = Dex +5.
 */
function wizard(overrides: Partial<Character> = {}): Character {
    return {
        ...createEmptyCharacter(),
        level: 5,
        abilityScores: { str: 16, dex: 20, con: 10, int: 18, wis: 10, cha: 10 },
        weaponProficiencies: [{ category: 'unarmed', proficiency: 'trained' }],
        skills: [{ name: 'athletics', ability: 'str', proficiency: 'expert' }],
        hitPoints: { current: 30, max: 30, temporary: 0 },
        ...overrides,
    } as Character;
}

const bear = (rank: number, source: BattleFormSelection['source'] = 'spell'): BattleFormSelection => ({ formId: ANIMAL_BEAR, rank, source });

describe('Hindering in forma da battaglia', () => {
    const armor = () => getArmor().find(a => a.name === 'Lamellar Breastplate')!.id;
    it('sottrae solo i 5 piedi del tratto alla Velocità dell’orso, indipendente dalla testata', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 5,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, equippedArmor: armor() });
        expect(ch.speed.land).toBe(15);
        const active = recalculateCharacter(activateBattleForm(ch, bear(2)));
        expect(active.speed.land).toBe(20);
        expect(computeBattleFormView(active, bear(2))!.speeds).toEqual({ land: 25 });
        expect(computeBattleFormView({ ...active, equippedArmor: undefined }, bear(2))!.speeds).toEqual({ land: 30 });
    });

    it('riduce tutte le Velocità presenti una sola volta e si ferma a 5', () => {
        const ch = wizard({ equippedArmor: armor() });
        const dragon: BattleFormSelection = { formId: DRAGON_FORM, rank: 6, choices: { dragonForm: 'magma' }, source: 'spell' };
        expect.soft(computeBattleFormView(ch, dragon)!.speeds).toEqual({ land: 35, fly: 95, burrow: 15 });
        const snake = getBattleForms().find(f => f.name === 'Animal Form (Snake)')!;
        const selection: BattleFormSelection = { formId: snake.id, rank: 2, source: 'spell' };
        expect.soft(computeBattleFormView(ch, selection)!.speeds).toEqual({ land: 15, swim: 15, climb: 15 });
        const slow = { ...forms.getBattleFormAtRank(snake, 2), speeds: { land: 5, swim: 10 } };
        const spy = vi.spyOn(forms, 'getBattleFormAtRank').mockReturnValue(slow);
        try {
            expect(computeBattleFormView(ch, selection)!.speeds).toEqual({ land: 5, swim: 5 });
            expect(slow.speeds).toEqual({ land: 5, swim: 10 });
        } finally { spy.mockRestore(); }
    });
});

describe('computeBattleFormView: Animal Form (Bear) rango 2, Mago livello 5', () => {
    it('Pietrificato sostituisce la CA della forma', () => {
        const pg = wizard({ conditions: [{ id: 'petrified', value: 0 }] });
        expect(computeBattleFormView(pg, bear(2))!.ac).toMatchObject({ total: 9, optional: [] });
    });

    it('CA 16 + livello = 21, 5 PF temporanei concessi, Velocità 30, taglia media', () => {
        const view = computeBattleFormView(wizard(), bear(2))!;
        expect(view.ac).toMatchObject({ formula: '16 + @actor.level', base: 21, bonus: 0, total: 21 });
        expect(view.tempHp).toEqual({ granted: 5, current: 0 });
        expect(view.speeds).toEqual({ land: 30 });
        expect(view.size).toBe('medium');
        expect(view.needsSpace).toBe(false);
        expect(view.traits).toEqual(['animal']);
    });

    it('il proprio Pugno (+12) batte la forma (+9): attacco +12; con Untamed Form +14 (status +2 solo se vale il proprio)', () => {
        const spell = computeBattleFormView(wizard(), bear(2))!;
        const jaws = spell.strikes.find(s => s.slug === 'jaws')!;
        expect(jaws).toMatchObject({ formBonus: 9, ownBonus: 12, usesOwn: true, untamedBonus: 0, attack: 12 });
        expect(jaws.damage).toMatchObject({ dice: 2, die: 'd8', damageType: 'piercing', modifier: 1, formula: '2d8+1' });

        const untamed = computeBattleFormView(wizard(), bear(2, 'untamed-form'))!;
        expect(untamed.strikes.find(s => s.slug === 'jaws')).toMatchObject({ usesOwn: true, untamedBonus: 2, attack: 14 });
    });

    it('con un proprio bonus più basso (+7) vale la forma (+9) e Untamed non aggiunge nulla', () => {
        const weak = wizard({ abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } });
        const view = computeBattleFormView(weak, bear(2, 'untamed-form'))!;
        const claw = view.strikes.find(s => s.slug === 'claw')!;
        expect(claw).toMatchObject({ formBonus: 9, ownBonus: 7, usesOwn: false, untamedBonus: 0, attack: 9 });
        expect(claw.traits).toEqual(['unarmed', 'agile']);
    });

    it('a parità vale la forma (Foundry: form >= proprio)', () => {
        // Dex 18 (+4) + 7 = 11 contro la forma 9: serve parità, quindi Dex 14 (+2) + 7 = 9
        const equal = wizard({ abilityScores: { str: 10, dex: 14, con: 10, int: 18, wis: 10, cha: 10 } });
        const claw = computeBattleFormView(equal, bear(2, 'untamed-form'))!.strikes.find(s => s.slug === 'claw')!;
        expect(claw).toMatchObject({ formBonus: 9, ownBonus: 9, usesOwn: false, untamedBonus: 0, attack: 9 });
    });

    it('Atletica: la propria (12) batte la forma (9); Acrobazia/Furtività non sono nella forma e non compaiono', () => {
        const view = computeBattleFormView(wizard(), bear(2))!;
        expect(view.skills).toHaveLength(1);
        expect(view.skills[0]).toMatchObject({ id: 'athletics', formMod: 9, ownMod: 12, usesOwn: true, total: 12 });
    });

    it('i PF temporanei concessi mostrano quelli attuali del personaggio', () => {
        const view = computeBattleFormView(wizard({ hitPoints: { current: 30, max: 30, temporary: 8 } } as Partial<Character>), bear(2))!;
        expect(view.tempHp).toEqual({ granted: 5, current: 8 });
    });

    it('alla CA della forma contano la penalità di Spaventato 1 (-1), un bonus di status (+1) e non un bonus di oggetto', () => {
        const frightened = wizard({ conditions: [{ id: 'frightened', value: 1 }] });
        expect(computeBattleFormView(frightened, bear(2))!.ac).toMatchObject({ bonus: -1, total: 20 });
        const blessed = wizard({ buffs: [{ id: 'b', name: 'Bonus', bonus: 1, type: 'status', selector: 'ac' }] });
        expect(computeBattleFormView(blessed, bear(2))!.ac).toMatchObject({ bonus: 1, total: 22 });
        // un bonus di oggetto (armatura magica, anello) NON conta nella forma
        const item = wizard({ buffs: [{ id: 'i', name: 'Anello', bonus: 2, type: 'item', selector: 'ac' }] });
        expect(computeBattleFormView(item, bear(2))!.ac).toMatchObject({ bonus: 0, total: 21 });
    });

    it('rango 4: taglia Grande; un PG medio non ha bisogno di spazio extra segnalato solo se la taglia cresce', () => {
        const view = computeBattleFormView(wizard(), bear(4))!;
        expect(view.size).toBe('large');
        expect(view.needsSpace).toBe(true);
        expect(view.strikes.find(s => s.slug === 'jaws')).toMatchObject({ formBonus: 16, attack: 16, usesOwn: false });
    });

    it('avvisi: niente incantesimi, niente mani, oggetti assorbiti; Cineticista: impulsi bloccati', () => {
        const view = computeBattleFormView(wizard(), bear(2))!;
        expect(view.flags).toMatchObject({ canCast: false, hasHands: false, itemsAbsorbed: true, impulsesBlocked: false });
    });

    it('una forma sconosciuta non dà vista', () => {
        expect(computeBattleFormView(wizard(), { formId: 'nonEsiste', rank: 2, source: 'spell' })).toBeUndefined();
    });
});

describe('computeBattleFormView: Pest Form (Atletica -4 che vale sempre)', () => {
    const pest: BattleFormSelection = { formId: PEST_FORM, rank: 1, source: 'spell' };

    it('Atletica -4 anche se il personaggio ha 12; Acrobazia 10 batte il proprio +5', () => {
        const view = computeBattleFormView(wizard(), pest)!;
        const athletics = view.skills.find(s => s.id === 'athletics')!;
        expect(athletics).toMatchObject({ formMod: -4, ownMod: 12, usesOwn: false, total: -4 });
        const acrobatics = view.skills.find(s => s.id === 'acrobatics')!;
        expect(acrobatics).toMatchObject({ formMod: 10, ownMod: 5, usesOwn: false, total: 10 });
        expect(view.size).toBe('tiny');
        expect(view.ac).toMatchObject({ base: 20, total: 20 });
        expect(view.weaknesses).toEqual([{ type: 'physical', value: 5 }]);
        expect(view.tempHp).toBeUndefined();
        expect(view.strikes).toEqual([]); // Pest Form non ha Strike nei dati
    });
});

describe('computeBattleFormView: Dragon Form con scelta', () => {
    it('resistenza del tipo scelto, mani, 10 PF temporanei a rango 6 (7 = scaglione 6)', () => {
        const view = computeBattleFormView(wizard(), { formId: DRAGON_FORM, rank: 7, choices: { dragonForm: 'cinder' }, source: 'spell' })!;
        expect(view.resistances).toEqual([{ type: 'fire', value: 10 }]);
        expect(view.flags.hasHands).toBe(true);
        expect(view.tempHp?.granted).toBe(10);
        expect(view.ac).toMatchObject({ formula: '18 + @actor.level', base: 23 });
    });
});

describe('computeBattleFormView: Pugno del personaggio con le Handwraps of Mighty Blows', () => {
    // Druido di livello 5: Dex 18 (+4) + addestrato (2 + 5) = +11 senza rune; con le handwraps +1 investite +12
    const druid = (invested: boolean): Character => wizard({
        abilityScores: { str: 10, dex: 18, con: 10, int: 10, wis: 18, cha: 10 },
        equipment: [{ id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', bulk: 0.1, invested, runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: [] } }],
    } as unknown as Partial<Character>);

    it('con le handwraps +1 investite il proprio attacco col pugno è +12 (la forma ha +9)', () => {
        const jaws = computeBattleFormView(druid(true), bear(2))!.strikes.find(s => s.slug === 'jaws')!;
        expect(jaws).toMatchObject({ formBonus: 9, ownBonus: 12, usesOwn: true, attack: 12 });
    });

    it('le handwraps non investite non danno il +1: +11', () => {
        expect(computeBattleFormView(druid(false), bear(2))!.strikes.find(s => s.slug === 'jaws')).toMatchObject({ ownBonus: 11, attack: 11 });
    });
});

describe('computeBattleFormView: colpo scelto con un predicato (Spirit Guide Form)', () => {
    it('con l\'opzione artiglio la vista mostra solo l\'artiglio, con fauci solo le fauci', () => {
        const view = (pick: string) => computeBattleFormView(wizard({ level: 14 }), { formId: 'KanP6trNwPOggb7P', rank: 14, choices: { spiritGuideForm: pick }, source: 'feat' })!;
        expect(view('claw').strikes.map(s => s.slug)).toEqual(['claw']);
        expect(view('jaws').strikes.map(s => s.slug)).toEqual(['jaws']);
    });
});

describe('computeBattleFormView: dadi di danno extra della forma (L7)', () => {
    const formId = (name: string) => getBattleForms().find(f => f.name === name)!.id;
    const strike = (name: string, rank: number, slug: string, choices?: Record<string, string>) =>
        computeBattleFormView(wizard(), { formId: formId(name), rank, ...(choices ? { choices } : {}), source: 'spell' })!.strikes.find(s => s.slug === slug)!;

    it('Animal Form (Snake) rango 4: le zanne tirano il danno base più 1d6 veleno, col tipo giusto', () => {
        const fangs = strike('Animal Form (Snake)', 4, 'fangs');
        expect(fangs.extras).toEqual([expect.objectContaining({ kind: 'always', formula: '1d6', damageType: 'poison' })]);
        // base = dado e bonus della forma, totale = base + dado extra sempre attivo
        expect(fangs.damage.totalFormula).toBe(`${fangs.damage.formula}+1d6`);
        expect(fangs.damage.formula).not.toContain('1d6+1d6');
    });

    it('Animal Form (Snake) rango 5: 2d6; gli altri colpi della forma restano senza extra', () => {
        expect(strike('Animal Form (Snake)', 5, 'fangs').extras[0].formula).toBe('2d6');
        const view = computeBattleFormView(wizard(), { formId: formId('Animal Form (Snake)'), rank: 5, source: 'spell' })!;
        for (const s of view.strikes.filter(x => x.slug !== 'fangs')) {
            expect(s.extras).toEqual([]);
            expect(s.damage.totalFormula).toBe(s.damage.formula);
        }
    });

    it('forma senza DamageDice (Animal Form Bear): nessun extra, totale = base', () => {
        const jaws = computeBattleFormView(wizard(), bear(2))!.strikes.find(s => s.slug === 'jaws')!;
        expect(jaws.extras).toEqual([]);
        expect(jaws.damage.totalFormula).toBe(jaws.damage.formula);
    });

    it('veleno persistente (Insect Form Scorpion): voce separata, fuori dal totale', () => {
        const stinger = strike('Insect Form (Scorpion)', 3, 'stinger');
        expect(stinger.extras).toEqual([expect.objectContaining({ kind: 'persistent', formula: '1d4', damageType: 'poison' })]);
        expect(stinger.damage.totalFormula).toBe(stinger.damage.formula);
    });

    it('Dragon Form: 2d6 del tipo del soffio alle fauci (Cinder = fuoco, Bog = acido), nessun extra su artiglio e coda', () => {
        const view = (pick: string) => computeBattleFormView(wizard(), { formId: DRAGON_FORM, rank: 6, choices: { dragonForm: pick }, source: 'spell' })!;
        expect(view('cinder').strikes.find(s => s.slug === 'jaws')!.extras).toEqual([expect.objectContaining({ kind: 'always', formula: '2d6', damageType: 'fire' })]);
        expect(view('bog').strikes.find(s => s.slug === 'jaws')!.extras[0].damageType).toBe('acid');
        expect(view('cinder').strikes.find(s => s.slug === 'claw')!.extras).toEqual([]);
    });

    it('dado che dipende dal bersaglio (Babau, Impreparato): condizionale, fuori dal totale; quello sempre attivo (spirito) dentro', () => {
        const view = computeBattleFormView(wizard(), { formId: formId('Demon Form (Babau)'), rank: 6, source: 'spell' })!;
        const first = view.strikes[0];
        expect(first.extras.find(e => e.kind === 'conditional')).toMatchObject({ formula: '2d6', category: 'precision', target: ['target:condition:off-guard'] });
        expect(first.extras.find(e => e.kind === 'always')).toMatchObject({ formula: '1d6', damageType: 'spirit' });
        expect(first.damage.totalFormula).toBe(`${first.damage.formula}+1d6`);
    });

    it('solo critico (Triceratops, corno): voce "critical" fuori dal totale', () => {
        const horn = strike('Dinosaur Form (Triceratops)', 4, 'horn');
        expect(horn.extras).toEqual([expect.objectContaining({ kind: 'critical', formula: '1d6', damageType: 'bleed' })]);
        expect(horn.damage.totalFormula).toBe(horn.damage.formula);
    });

    it('il dado di una forma con più tipi (Daemon Form Piscodaemon: spirito a tutti, sanguinamento solo all\'artiglio)', () => {
        const view = computeBattleFormView(wizard(), { formId: formId('Daemon Form (Piscodaemon)'), rank: 6, source: 'spell' })!;
        const claw = view.strikes.find(s => s.slug === 'claw')!;
        expect(claw.extras.map(e => e.damageType).sort()).toEqual(['bleed', 'spirit']);
        const others = view.strikes.filter(s => s.slug !== 'claw' && s.slug !== 'tentacle');
        for (const s of others) expect(s.extras.map(e => e.damageType)).toEqual(['spirit']);
    });
});

describe('computeBattleFormView: resistenze che seguono la scelta (L7)', () => {
    const dragon = (choices: Record<string, string>, source: BattleFormSelection['source'] = 'spell') =>
        computeBattleFormView(wizard(), { formId: DRAGON_FORM, rank: 6, choices, source })!;

    it('due scelte diverse del drago danno resistenze diverse', () => {
        expect(dragon({ dragonForm: 'cinder', spellTradition: 'primal' }).resistances).toEqual([{ type: 'fire', value: 10 }, { type: 'physical', value: 5 }]);
        expect(dragon({ dragonForm: 'barrage', spellTradition: 'arcane' }).resistances).toEqual([{ type: 'force', value: 10 }, { type: 'spells', value: 5 }]);
    });

    it('nessuna scelta della tradizione: nessuna resistenza di tradizione inventata', () => {
        expect(dragon({ dragonForm: 'cinder' }).resistances).toEqual([{ type: 'fire', value: 10 }]);
        expect(dragon({ dragonForm: 'cinder', spellTradition: 'no-tradition' }).resistances).toEqual([{ type: 'fire', value: 10 }]);
    });

    it('Untamed Form: lo spirito del Druido è primordiale, la tradizione vale senza scelta (drago primordiale sì, arcano no)', () => {
        expect(dragon({ dragonForm: 'cinder' }, 'untamed-form').resistances).toContainEqual({ type: 'physical', value: 5 });
        expect(dragon({ dragonForm: 'barrage' }, 'untamed-form').resistances).toEqual([{ type: 'force', value: 10 }]);
    });
});

describe('computeBattleFormView: bonus di status/circostanza al danno della forma (Player Core 1, tratto Polymorph)', () => {
    // «Se assumi una forma di battaglia con un incantesimo di polimorfismo, le statistiche speciali possono essere modificate
    // solo da bonus di circostanza, bonus di status e penalità». Orso rango 2: ganasce 2d8+1.
    const jawsOf = (buffs: Character['buffs']) => computeBattleFormView(wizard({ buffs }), bear(2))!.strikes.find(s => s.slug === 'jaws')!;
    const buff = (id: string, bonus: number, type: string, selector = 'damage', extra: Record<string, unknown> = {}) => ({ id, name: id, bonus, type, selector, ...extra }) as unknown as Character['buffs'][number];

    it('senza buff il danno resta quello della forma (2d8+1)', () => {
        expect(jawsOf([]).damage).toMatchObject({ modifier: 1, formula: '2d8+1', totalFormula: '2d8+1' });
    });

    it('un bonus di status +2 al danno si aggiunge: 2d8+3', () => {
        expect(jawsOf([buff('s', 2, 'status')]).damage).toMatchObject({ modifier: 3, formula: '2d8+3' });
    });

    it('United Assault (circostanza +3, selettore strike-damage) si aggiunge: 2d8+4; un incantesimo (spell-damage) non conta', () => {
        expect(jawsOf([buff('u', 3, 'circumstance', 'strike-damage')]).damage).toMatchObject({ modifier: 4, formula: '2d8+4' });
        expect(jawsOf([buff('sp', 3, 'status', 'spell-damage')]).damage.modifier).toBe(1);
    });

    it('stesso tipo: conta solo il più alto (status +1 e +2 = +2); tipi diversi si sommano (status +2 e circostanza +3 = +5)', () => {
        expect(jawsOf([buff('a', 1, 'status'), buff('b', 2, 'status')]).damage.modifier).toBe(3);
        expect(jawsOf([buff('a', 2, 'status'), buff('b', 3, 'circumstance')]).damage.modifier).toBe(6);
    });

    it('un bonus di oggetto o senza tipo non si applica alla forma (solo status e circostanza)', () => {
        expect(jawsOf([buff('i', 2, 'item')]).damage.modifier).toBe(1);
        expect(jawsOf([buff('p', 2, 'penalty')]).damage.modifier).toBe(1);
    });

    it('una penalità (qualunque tipo) si applica; due penalità dello stesso tipo contano la peggiore', () => {
        expect(jawsOf([buff('n', -1, 'status')]).damage).toMatchObject({ modifier: 0, formula: '2d8' });
        expect(jawsOf([buff('n1', -1, 'status'), buff('n2', -2, 'status')]).damage.modifier).toBe(-1);
    });

    it('un buff condizionale è solo un modificatore opzionale: non entra nel danno', () => {
        expect(jawsOf([buff('c', 2, 'circumstance', 'damage', { condition: 'contro i non morti' })]).damage.modifier).toBe(1);
    });

    // Player Core 1, Bonuses: un bonus e una penalità dello stesso tipo si applicano entrambi (bonus più alto + penalità peggiore)
    it('Indebolito 2 (penalità di status -2 al danno basato sulla Forza) abbassa il danno della forma: 2d8-1', () => {
        const enfeebled = computeBattleFormView(wizard({ conditions: [{ id: 'enfeebled', value: 2 }] }), bear(2))!;
        expect(enfeebled.strikes.find(s => s.slug === 'jaws')!.damage).toMatchObject({ modifier: -1, formula: '2d8-1' });
    });

    it('Indebolito 2 + bonus di status +2: bonus e penalità si applicano entrambi (+2 -2): 2d8+1', () => {
        const both = computeBattleFormView(wizard({ conditions: [{ id: 'enfeebled', value: 2 }], buffs: [buff('s', 2, 'status')] }), bear(2))!;
        expect(both.strikes.find(s => s.slug === 'jaws')!.damage.modifier).toBe(1);
    });

    it('Indebolito 2 + penalità di status -1 da buff: conta la peggiore (-2), non la somma', () => {
        const worse = computeBattleFormView(wizard({ conditions: [{ id: 'enfeebled', value: 2 }], buffs: [buff('n', -1, 'status')] }), bear(2))!;
        expect(worse.strikes.find(s => s.slug === 'jaws')!.damage.modifier).toBe(-1);
    });

    // Indebolito è una penalità di status alle prove e ai danni BASATI SULLA FORZA: mischia, lanciati e propulsivi; non un attacco a distanza puro
    describe('Indebolito solo sugli attacchi basati sulla Forza', () => {
        const defOf = (re: RegExp) => getBattleForms().find(f => re.test(f.name))!;
        const strikesOf = (def: ReturnType<typeof defOf>, conditions: Character['conditions'] = [], buffs: Character['buffs'] = []) =>
            computeBattleFormView(wizard({ conditions, buffs }), { formId: def.id, rank: def.rank, source: 'spell' })!.strikes;
        const enfeebled2: Character['conditions'] = [{ id: 'enfeebled', value: 2 }];

        it('Element Embodied (Fuoco): il fire-mote a distanza non ha Indebolito (3d8+15), il tendril in mischia sì (-2)', () => {
            const def = defOf(/^Element Embodied.*Fire/);
            const base = strikesOf(def);
            const weak = strikesOf(def, enfeebled2);
            const of = (list: typeof base, slug: string) => list.find(s => s.slug === slug)!;
            expect(of(weak, 'fire-mote').damage.modifier).toBe(of(base, 'fire-mote').damage.modifier);
            // Impossible Magic p. 134: Scintilla 3d8, bonus ai danni +15
            expect(of(weak, 'fire-mote').damage.formula).toBe('3d8+15');
            expect(of(weak, 'tendril').damage.modifier).toBe(of(base, 'tendril').damage.modifier - 2);
        });

        it('l\'attacco a distanza non prende Indebolito neppure nel tiro per colpire; la mischia sì (con attacco proprio non più alto)', () => {
            const def = defOf(/^Element Embodied.*Fire/);
            const base = strikesOf(def);
            const weak = strikesOf(def, enfeebled2);
            expect(weak.find(s => s.slug === 'fire-mote')!.formBonus).toBe(base.find(s => s.slug === 'fire-mote')!.formBonus);
        });

        it('un attacco senza dadi (Insect Form, ragno: ragnatela) non diventa un danno di solo modificatore', () => {
            const def = defOf(/^Insect Form.*Spider/);
            const noDice = strikesOf(def).filter(s => !s.damage.dice);
            expect(noDice.length).toBeGreaterThan(0);
            for (const [i, s] of strikesOf(def, enfeebled2, [buff('s', 3, 'status')]).filter(x => !x.damage.dice).entries()) {
                expect(s.damage.formula).toBe(noDice[i].damage.formula);
                expect(s.damage.modifier).toBe(noDice[i].damage.modifier);
            }
        });
    });

    it('il bonus vale per ogni attacco della forma e finisce nella formula del tiro (totalFormula)', () => {
        const withBuff = computeBattleFormView(wizard({ buffs: [buff('s', 2, 'status')] }), bear(2))!;
        const base = computeBattleFormView(wizard(), bear(2))!;
        for (const s of withBuff.strikes) {
            expect(s.damage.modifier).toBe(base.strikes.find(b => b.slug === s.slug)!.damage.modifier + 2);
            expect(s.damage.totalFormula.startsWith(s.damage.formula)).toBe(true);
        }
    });
});
