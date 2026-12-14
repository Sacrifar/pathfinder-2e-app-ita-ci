import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getGrantedUnarmedStrikes } from './grantedUnarmedStrikes';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { listOptionalRollModifiers } from './situationalEffects';
import { collectRollAtoms, rollAtomsJoinOf } from './rollAtomTree';
import { formatRollAtoms } from './rollAtomLabel';
import { filterConditionsForWeapon, weaponAtomOutcome } from './weaponPredicateFilter';

/**
 * Lotto R6: «solo se: A, B» diceva come se servissero tutte e due anche quando basta una (un `or` del predicato).
 * Le condizioni di un `or` escono «A o B», quelle di un `and` «A e B»; `not`, `nor` e `nand` portano il «non» e il connettivo giusto.
 */
const feat = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat;
};
const build = (cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, ...extra } as unknown as Character);
const ctx = (language: 'en' | 'it') => ({ t: (k: string) => (language === 'it' ? itDict : en)[k as keyof typeof en] ?? k, language });
const keepAll = () => true;

describe('albero degli atomi del predicato', () => {
    const A = 'target:trait:construct';
    const B = 'target:trait:earth';
    const C = 'action:lie';
    it('or: alternative; and: tutte; una sola condizione: nessun connettivo', () => {
        expect(rollAtomsJoinOf({ or: [A, B] }, keepAll)).toBe('or');
        expect(rollAtomsJoinOf([A, C], keepAll)).toBe('and');
        expect(rollAtomsJoinOf({ and: [A, C] }, keepAll)).toBe('and');
        expect(rollAtomsJoinOf([A], keepAll)).toBeUndefined();
        expect(collectRollAtoms({ or: [A, B] })).toEqual([A, B]);
    });
    it('un or accanto a un atomo che non si mostra più (un interruttore, un atomo tolto) resta un or', () => {
        expect(rollAtomsJoinOf(['self:effect:rage', { or: [A, B] }], keepAll)).toBe('or');
        expect(rollAtomsJoinOf([C, { or: [A, B] }], a => a !== C)).toBe('or');
        // Un misto di and e or non si dice con un solo connettivo: resta l'albero, che l'etichetta scrive con le parentesi.
        // Prima tornava undefined (elenco con le virgole, che si legge «tutte»): decisione del coordinatore del lotto condizioni
        // (2026-12-13), «il testo deve rispettare la struttura logica».
        expect(rollAtomsJoinOf([C, { or: [A, B] }], keepAll)).toEqual({ op: 'and', children: [{ atom: C }, { op: 'or', children: [{ atom: A }, { atom: B }] }] });
    });
    it('not, nor e nand: gli atomi portano «not:» e il connettivo giusto (De Morgan)', () => {
        expect(collectRollAtoms({ not: A })).toEqual([`not:${A}`]);
        // né A né B: tutte e due non devono valere
        expect(collectRollAtoms({ nor: [A, B] })).toEqual([`not:${A}`, `not:${B}`]);
        expect(rollAtomsJoinOf({ nor: [A, B] }, keepAll)).toBe('and');
        expect(rollAtomsJoinOf({ not: { or: [A, B] } }, keepAll)).toBe('and');
        // non (A e B): basta che ne manchi una
        expect(rollAtomsJoinOf({ nand: [A, C] }, keepAll)).toBe('or');
        expect(collectRollAtoms({ nand: [A, C] })).toEqual([`not:${A}`, `not:${C}`]);
        expect(rollAtomsJoinOf({ not: [A, C] }, keepAll)).toBe('or');
        // doppia negazione
        expect(collectRollAtoms({ not: { not: A } })).toEqual([A]);
    });
});

describe('etichetta «solo se»: formatRollAtoms con il connettivo', () => {
    const atoms = ['target:trait:construct', 'target:trait:earth'];
    it('or: «A o B» in italiano, «A or B» in inglese', () => {
        const it = formatRollAtoms(atoms, ctx('it'), undefined, 'or');
        const eng = formatRollAtoms(atoms, ctx('en'), undefined, 'or');
        expect(it).toMatch(/ o /);
        expect(it).not.toContain(', ');
        expect(eng).toMatch(/ or /);
        expect(eng).not.toContain(', ');
    });
    it('and: «A e B» / «A and B»; senza connettivo l\'elenco resta quello di prima', () => {
        expect(formatRollAtoms(atoms, ctx('it'), undefined, 'and')).toMatch(/ e /);
        expect(formatRollAtoms(atoms, ctx('en'), undefined, 'and')).toMatch(/ and /);
        expect(formatRollAtoms(atoms, ctx('en'))).toContain(', ');
    });
    it('tre alternative: «A, B o C»; una sola: nessun connettivo', () => {
        const three = formatRollAtoms(['target:trait:construct', 'target:trait:earth', 'target:trait:fire'], ctx('it'), undefined, 'or');
        expect(three.split(', ')).toHaveLength(2);
        expect(three).toMatch(/ o /);
        expect(formatRollAtoms(['target:trait:earth'], ctx('it'), undefined, 'or')).not.toMatch(/ o /);
    });
});

/** Decisione del coordinatore (lotto condizioni, 2026-12-13): un misto di «e» e «o» si scrive con le parentesi, non come elenco con le virgole */
describe('condizioni miste «e/o»: la struttura si legge', () => {
    const lie = 'action:lie';
    const sense = 'action:sense-motive';
    const elf = 'target:trait:elf';
    const fire = 'target:trait:fire';
    const write = (atoms: string[], predicate: unknown, language: 'en' | 'it' = 'it') =>
        formatRollAtoms(atoms, ctx(language), undefined, rollAtomsJoinOf(predicate, keepAll));

    it('Kanchil: «(Mentire o Intuire le Intenzioni) e il pericolo» dalla spunta vera del retaggio', () => {
        const heritageId = getHeritages().find(h => h.name === 'Kanchil')!.id;
        const c = build('Fighter', 1, [], { heritageId });
        const mod = listOptionalRollModifiers(c).find(m => m.conditions.includes(lie))!;
        expect(mod, 'la spunta di Kanchil su Raggirare').toBeDefined();
        expect(formatRollAtoms(mod.conditions, ctx('it'), mod.source, mod.conditionsJoin)).toMatch(/^\([^()]+ o [^()]+\) e [^()]+$/);
        expect(formatRollAtoms(mod.conditions, ctx('en'), mod.source, mod.conditionsJoin)).toMatch(/^\([^()]+ or [^()]+\) and [^()]+$/);
    });
    it('un or di and: ogni gruppo ha le sue parentesi', () => {
        const predicate = { or: [{ and: [lie, elf] }, { and: [sense, fire] }] };
        expect(write([lie, elf, sense, fire], predicate)).toMatch(/^\([^()]+ e [^()]+\) o \([^()]+ e [^()]+\)$/);
    });
    it('una condizione che non si mostra più esce dall\'albero senza lasciare parentesi vuote o di troppo', () => {
        const predicate = [{ or: [lie, sense] }, fire];
        expect(write([lie, fire], predicate)).toMatch(/^[^(),]+ e [^(),]+$/);
        expect(write([lie, sense], predicate)).toMatch(/^[^(),]+ o [^(),]+$/);
        expect(write([lie], predicate)).not.toMatch(/[(),]| [oe] /);
    });
    it('una condizione fuori dall\'albero: elenco semplice come prima, nessuna struttura inventata', () => {
        const predicate = [{ or: [lie, sense] }, fire];
        const text = write([lie, sense, fire, elf], predicate);
        expect(text.split(', ')).toHaveLength(4);
        expect(text).not.toMatch(/[()]| [oe] /);
    });
});

describe('Stonebane: la spunta dice «costrutto o terra»', () => {
    const feats = [feat('Stone Brawler Dedication', 2), feat('Stonebane', 10)];
    const c = build('Fighter', 10, feats, { activeToggles: ['stance:stonestrike-stance'] });
    it('i dati: le due condizioni di bersaglio vengono da un or', () => {
        const s = getGrantedUnarmedStrikes(c).find(x => x.name === 'Stonestrike')!;
        const tick = getWeaponOptionalModifiers(c, s, undefined, undefined, 'st-1').find(m => m.dice === '1d6')!;
        expect(tick.conditions).toEqual(expect.arrayContaining(['target:trait:construct', 'target:trait:earth']));
        expect(tick.conditionsJoin).toBe('or');
        const text = formatRollAtoms(tick.conditions, ctx('it'), tick.source, tick.conditionsJoin);
        expect(text).toMatch(/ o /);
        expect(formatRollAtoms(tick.conditions, ctx('en'), tick.source, tick.conditionsJoin)).toMatch(/ or /);
    });
});

describe('un caso «and» reale dei dati: Voice of the Elements (+ a Fare colpo con un elementale)', () => {
    it('le due condizioni (azione e bersaglio) restano tutte e due richieste: «e»', () => {
        const c = build('Fighter', 2, [feat('Voice of the Elements', 1, { source: 'ancestry', slotType: 'ancestry' })]);
        const mod = listOptionalRollModifiers(c).find(m => /Voice of the Elements/.test(m.source));
        expect(mod, 'la spunta del talento').toBeDefined();
        expect(mod!.conditions.length).toBeGreaterThanOrEqual(2);
        expect(mod!.conditionsJoin).toBe('and');
        expect(formatRollAtoms(mod!.conditions, ctx('it'), mod!.source, mod!.conditionsJoin)).toMatch(/ e /);
        expect(formatRollAtoms(mod!.conditions, ctx('en'), mod!.source, mod!.conditionsJoin)).toMatch(/ and /);
    });
});

describe('un atomo «not:item:…» che l\'arma ha già deciso non resta nell\'etichetta (Point Blank Stance su un arco corto)', () => {
    it('weaponAtomOutcome nega l\'atomo dell\'oggetto: «not:item:trait:volley-30» su un arco senza raffica è vero', () => {
        const bow = { name: 'Shortbow', traits: ['propulsive'], category: 'martial', group: 'bow' } as unknown as Parameters<typeof weaponAtomOutcome>[1];
        expect(weaponAtomOutcome('item:trait:volley-30', bow)).toBe('fail');
        expect(weaponAtomOutcome('not:item:trait:volley-30', bow)).toBe('pass');
        expect(weaponAtomOutcome('not:item:trait:propulsive', bow)).toBe('fail');
        expect(weaponAtomOutcome('not:target:trait:undead', bow)).toBe('unknown');
    });
    it('Point Blank Stance (effetto della postura) su un arco corto: nessun atomo di raffica nelle condizioni, resta solo quello che l\'arma non decide', () => {
        // il predicato dei dati di «Stance: Point Blank Stance»: primo incremento di gittata e nessuna raffica
        const predicate = ['target:range-increment:1', { nor: ['item:trait:volley-20', 'item:trait:volley-30', 'item:trait:volley-50'] }];
        const conditions = collectRollAtoms(predicate);
        expect(conditions).toEqual(expect.arrayContaining(['not:item:trait:volley-20', 'not:item:trait:volley-30', 'not:item:trait:volley-50']));
        const shortbow = { name: 'Shortbow', slug: 'shortbow', traits: ['propulsive'], category: 'martial', group: 'bow' } as unknown as Parameters<typeof weaponAtomOutcome>[1];
        const kept = filterConditionsForWeapon({ conditions, weaponPredicate: predicate }, shortbow)!;
        expect(kept.conditions.filter(a => /volley/.test(a))).toEqual([]);
        expect(kept.conditions).toContain('target:range-increment:1');
        // con la raffica l'arma esclude la regola: nessuna spunta
        const volleyBow = { ...shortbow, traits: ['volley-30'] } as typeof shortbow;
        expect(filterConditionsForWeapon({ conditions, weaponPredicate: predicate }, volleyBow)).toBeNull();
    });
});

describe('le armi: un or delle regole della propria arma resta un or', () => {
    it('Hunter\'s Bow (l\'interruttore o nascosto / non individuato…): le condizioni che restano sono alternative', () => {
        const w = getWeapons().find(x => x.name === "Hunter's Bow");
        if (!w) return;
        const c = build('Fighter', 8, [], {
            equipment: [{ id: w.id, instanceId: 'hb', name: w.name, bulk: 1, quantity: 1, wielded: { hands: 2 as const } } as never],
        });
        const mods = getWeaponOptionalModifiers(c, w, undefined, undefined, 'hb-1').filter(m => m.conditions.length > 1);
        for (const m of mods) expect(m.conditionsJoin, m.id).toBe('or');
    });
});
