import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { buildCheckRollDegree, checkRollOutcome, staticCheckDegreeRules } from './checkRollDegree';
import { criticalNaturalOf, generalPanelModifiers, getWeaponDegreeStatics, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { setSituationToggle } from './situationalToggles';
import { degreeName, resolveDegree } from './degreeOfSuccess';
import { evaluateWeaponPredicate } from './weaponPredicateFilter';
import type { OptionalRollModifier } from './situationalEffects';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (className: string, level: number, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')?.id ?? ancestries[0].id, feats } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
/** Degree ticks offered by the weapon card of `weaponName` */
const ticksOf = (c: Character, weaponName: string, key = 'w1'): OptionalRollModifier[] =>
    getWeaponOptionalModifiers(c, weapon(weaponName), undefined, undefined, key).filter(m => m.degreeRule);
/** The way handleWeaponAttackRoll builds the outcome: ticks armed for this weapon, then the rules of the roll */
const rollOf = (c: Character, key: string, ranged: boolean) => {
    const selector = ranged ? 'ranged-attack' : 'attack';
    const used = applyArmedModifiers(selector, 0, [], key).used;
    return buildCheckRollDegree(used, 'ac', staticCheckDegreeRules(c, selector));
};
const finalShot = () => recalculateCharacter(setSituationToggle(build('Gunslinger', 18, [feat('Final Shot', 18)]), 'final-shot', true));

afterEach(() => clearArmedModifiers());

describe('esito degli attacchi con la CA digitata (L-K16-3b-3)', () => {
    it('Final Shot: la spunta di grado sta sulla pistola e non sulla spada', () => {
        const c = finalShot();
        expect(ticksOf(c, 'Flintlock Pistol').map(m => m.name)).toEqual(['Final Shot']);
        expect(ticksOf(c, 'Longsword')).toEqual([]);
        // il tick è armabile solo dalla scheda dell'arma e tira con il selettore dell'attacco a distanza
        expect(ticksOf(c, 'Flintlock Pistol')[0].selectors).toEqual(['strike-attack']);
    });

    it('Final Shot armato: totale = CA → «successo critico (Final Shot)»; non armato → successo; CA non raggiunta resta fallimento', () => {
        const c = finalShot();
        setArmedModifier(ticksOf(c, 'Flintlock Pistol', 'p')[0], true);
        const out = checkRollOutcome({ total: 25, d20: 11 }, rollOf(c, 'p', true), 25)!;
        expect(out).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(out.applied?.label).toBe('Final Shot');
        expect(degreeName(out.degree, 'it')).toBe('successo critico');
        // senza spunta
        expect(checkRollOutcome({ total: 25, d20: 11 }, rollOf(c, 'p', true), 25)).toMatchObject({ degree: 2, applied: null });
        // il tick è stato consumato dal tiro precedente: ripristinalo e prova un fallimento (la regola non lo tocca)
        setArmedModifier(ticksOf(c, 'Flintlock Pistol', 'p')[0], true);
        expect(checkRollOutcome({ total: 24, d20: 11 }, rollOf(c, 'p', true), 25)).toMatchObject({ degree: 1, applied: null });
    });

    it('senza CA digitata nessun esito', () => {
        expect(checkRollOutcome({ total: 25, d20: 11 }, buildCheckRollDegree([], 'ac'), null)).toBeNull();
        expect(checkRollOutcome({ total: 25, d20: 11 }, buildCheckRollDegree([], 'ac'), NaN)).toBeNull();
    });

    it('col MAP l\'esito usa il totale col MAP: la soglia del successo critico è CA + 10 sul totale già ridotto', () => {
        // totale 30 contro CA 20 = critico; con MAP −10 il totale è 20 = successo
        expect(checkRollOutcome({ total: 30, d20: 15 }, buildCheckRollDegree([], 'ac'), 20)).toMatchObject({ degree: 3 });
        expect(checkRollOutcome({ total: 20, d20: 15 }, buildCheckRollDegree([], 'ac'), 20)).toMatchObject({ degree: 2 });
        // 20 naturale migliora, 1 naturale peggiora (prima delle regole)
        expect(checkRollOutcome({ total: 19, d20: 20 }, buildCheckRollDegree([], 'ac'), 20)).toMatchObject({ degree: 2 });
        expect(checkRollOutcome({ total: 20, d20: 1 }, buildCheckRollDegree([], 'ac'), 20)).toMatchObject({ degree: 1 });
    });

    it('Savage Critical: regola statica dell\'arma (nessuna spunta), solo su un\'arma con competenza leggendaria; vale solo col 19 naturale', () => {
        const f = build('Fighter', 18, [feat('Savage Critical', 18)]);
        const sit = collectSituationalEffects(f);
        // niente promemoria testuale in più nel pannello situazionale, né spunta di grado nei modificatori opzionali
        expect(sit.unresolved.map(e => e.source.name)).not.toContain('Savage Critical');
        expect(sit.rollModifiers.map(e => e.source.name)).not.toContain('Savage Critical');
        expect(listOptionalRollModifiers(f).filter(m => /Savage Critical/.test(m.name))).toEqual([]);
        expect(getWeaponOptionalModifiers(f, weapon('Longsword'), undefined, undefined, 'w1').filter(m => /Savage Critical/.test(m.name))).toEqual([]);
        // il Guerriero L18 non è leggendario con la spada (maestro): nessuna regola
        const longsword = (custom?: unknown) => getWeaponDegreeStatics(f, weapon('Longsword'), custom as never, false);
        expect(longsword()).toEqual([]);
        // con la competenza leggendaria la regola c'è, una sola, con la condizione sul d20
        const rules = longsword({ proficiencyOverride: 'legendary' });
        expect(rules).toEqual([{ label: 'Savage Critical', adjustments: { success: 'to-critical-success' }, when: { natural: 19 } }]);
        expect(criticalNaturalOf(rules)).toBe(19);
        // il tiro: 19 naturale e successo → «Successo critico (Savage Critical)»; 18 con lo stesso totale → successo; 19 e fallimento → fallimento
        const out = resolveDegree({ total: 21, natural: 19, dc: 20 }, rules);
        expect(out).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(out.applied?.label).toBe('Savage Critical');
        expect(resolveDegree({ total: 21, natural: 18, dc: 20 }, rules)).toMatchObject({ degree: 2, applied: null });
        expect(resolveDegree({ total: 15, natural: 19, dc: 20 }, rules)).toMatchObject({ degree: 1, applied: null });
        // senza d20 noto la regola non vale
        expect(resolveDegree({ total: 21, dc: 20 }, rules)).toMatchObject({ degree: 2 });
    });

    it('Savage Critical con un\'arma leggendaria: 19 che colpisce → critico; con l\'arma a maestro → successo (stesso 19)', () => {
        const f = build('Fighter', 18, [feat('Savage Critical', 18)]);
        const master = getWeaponDegreeStatics(f, weapon('Longsword'), undefined, false);
        const legendary = getWeaponDegreeStatics(f, weapon('Longsword'), { proficiencyOverride: 'legendary' } as never, false);
        expect(checkRollOutcome({ total: 22, d20: 19 }, buildCheckRollDegree([], 'ac', master), 20)).toMatchObject({ degree: 2 });
        expect(checkRollOutcome({ total: 22, d20: 19 }, buildCheckRollDegree([], 'ac', legendary), 20)).toMatchObject({ degree: 3 });
    });

    it('Piercing Critical: solo su un\'arma da fuoco o balestra leggendaria, mai su una spada', () => {
        const g = build('Gunslinger', 18, [feat('Piercing Critical', 18)]);
        const legendary = { proficiencyOverride: 'legendary' } as never;
        expect(getWeaponDegreeStatics(g, weapon('Flintlock Pistol'), legendary, true).map(r => r.label)).toEqual(['Piercing Critical']);
        expect(getWeaponDegreeStatics(g, weapon('Longsword'), legendary, false)).toEqual([]);
        expect(getWeaponOptionalModifiers(g, weapon('Flintlock Pistol'), undefined, legendary, 'w1').filter(m => m.degreeRule && /Piercing/.test(m.name))).toEqual([]);
    });

    it('nessuna spunta di grado d\'attacco nel pannello situazionale generale: restano sulla scheda arma', () => {
        const c = finalShot();
        // la scheda della pistola ha la spunta, il pannello generale (generalPanelModifiers) no
        expect(ticksOf(c, 'Flintlock Pistol').map(m => m.name)).toEqual(['Final Shot']);
        expect(listOptionalRollModifiers(c).some(m => m.degreeRule && m.selectors.includes('strike-attack'))).toBe(true);
        expect(generalPanelModifiers(listOptionalRollModifiers(c)).filter(m => m.degreeRule && m.selectors.some(s => ['attack', 'strike-attack', 'ranged-attack'].includes(s)))).toEqual([]);
        // le spunte di grado di abilità e tiri salvezza restano nel pannello generale
        const sure = recalculateCharacter({ ...build('Fighter', 5, [feat('Sure Feet', 1)]) } as Character);
        expect(generalPanelModifiers(listOptionalRollModifiers(sure)).some(m => m.degreeRule)).toBe(true);
    });

    it('Desperate Swing acceso: un attacco che sarebbe critico → «successo (Desperate Swing)»; spento → critico; su un attacco di incantesimo nessuna regola', () => {
        const base = build('Fighter', 5);
        const on = recalculateCharacter({ ...base, activeEffects: [createActiveEffect(getEffectByName('Desperate Swing')!, 'e1')] } as Character);
        // totale 30 contro CA 20 = critico; la regola «critico → un grado peggiore» lo porta a successo
        const out = checkRollOutcome({ total: 30, d20: 15 }, buildCheckRollDegree([], 'ac', staticCheckDegreeRules(on, 'attack')), 20)!;
        expect(out).toMatchObject({ unadjusted: 3, degree: 2 });
        expect(out.applied?.label).toBe('Desperate Swing');
        expect(degreeName(out.degree, 'it')).toBe('successo');
        // vale anche per un attacco a distanza (selettore ranged-attack)
        expect(staticCheckDegreeRules(on, 'ranged-attack')).toHaveLength(1);
        // un successo semplice o un fallimento non cambiano
        expect(checkRollOutcome({ total: 22, d20: 15 }, buildCheckRollDegree([], 'ac', staticCheckDegreeRules(on, 'attack')), 20)).toMatchObject({ degree: 2, applied: null });
        // spento: nessuna regola
        expect(staticCheckDegreeRules(base, 'attack')).toEqual([]);
        expect(checkRollOutcome({ total: 30, d20: 15 }, buildCheckRollDegree([], 'ac', staticCheckDegreeRules(base, 'attack')), 20)).toMatchObject({ degree: 3 });
        // incantesimi e impulsi non sono attacchi con arma
        expect(staticCheckDegreeRules(on, 'spell-attack')).toEqual([]);
        expect(staticCheckDegreeRules(on, 'impulse-attack')).toEqual([]);
        // niente spunta né promemoria in più (la regola è applicata dal tiro)
        const sit = collectSituationalEffects(on);
        expect(sit.staticDegree).toHaveLength(1);
        expect(sit.unresolved.map(e => e.source.name)).not.toContain('Desperate Swing');
    });

    it('il filtro arma valuta item:proficiency:rank:N e item:group:firearm', () => {
        const w = { name: 'Flintlock Pistol', group: 'firearm', traits: [], range: 40, proficiencyRank: 4 };
        expect(evaluateWeaponPredicate(['item:proficiency:rank:4', 'item:group:firearm'], w)).toBe('pass');
        expect(evaluateWeaponPredicate('item:proficiency:rank:3', w)).toBe('fail');
        expect(evaluateWeaponPredicate('item:group:sword', w)).toBe('fail');
        expect(evaluateWeaponPredicate('item:proficiency:rank:4', { ...w, proficiencyRank: undefined })).toBe('unknown');
    });
});
