import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getConditions } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, degreeRollSelector, listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { buildCheckRollDegree, checkRollOutcome, staticCheckDegreeRules } from './checkRollDegree';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { degreeName } from './degreeOfSuccess';
import { setSituationToggle } from './situationalToggles';

const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' }; // not 'ancestry': the fixtures pair feats with the wrong ancestry and B499 now ignores invalid ancestry feats
};
const build = (className: string, level: number, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ancestryId: ancestries.find(a => a.name === 'Halfling')?.id ?? ancestries[0].id, feats } as Character);

afterEach(() => clearArmedModifiers());

/** Arms the degree tick of `name` for that roll selector (Sure Feet has one tick per skill: Balance on Acrobatics, Climb on Athletics) */
const arm = (c: Character, name: string, selector = 'skill-athletics') => {
    const tick = listOptionalRollModifiers(c).find(m => m.name === name && m.degreeRule && m.selectors.includes(selector));
    expect(tick, `tick ${name} ${selector}`).toBeDefined();
    setArmedModifier(tick!, true);
    return tick!;
};

/** Character with library effects switched on */
const withEffects = (names: string[], className = 'Fighter', level = 5): Character =>
    recalculateCharacter({ ...build(className, level), activeEffects: names.map((n, i) => createActiveEffect(getEffectByName(n)!, `e${i}`, { rank: 3 })) } as Character);
const rollOf = (c: Character, selector: string) => buildCheckRollDegree(applyArmedModifiers(selector, 0, c.buffs).used, 'dc', staticCheckDegreeRules(c, selector));

describe('regole di grado senza predicato di un effetto acceso (L-K16-3b-2)', () => {
    it('Silvertongue Mutagen (Lesser) acceso: Diplomazia, totale = CD−10 (fallimento critico) → «fallimento» senza spunte; spento → «fallimento critico»', () => {
        const on = withEffects(['Silvertongue Mutagen (Lesser)']);
        const out = checkRollOutcome({ total: 10, d20: 4 }, rollOf(on, 'skill-diplomacy'), 20)!;
        expect(out).toMatchObject({ unadjusted: 0, degree: 1 });
        expect(out.applied?.label).toBe('Silvertongue Mutagen (Lesser)');
        expect(degreeName(out.degree, 'it')).toBe('fallimento');
        // spento: nessuna regola
        const off = withEffects([]);
        expect(checkRollOutcome({ total: 10, d20: 4 }, rollOf(off, 'skill-diplomacy'), 20)).toMatchObject({ degree: 0, applied: null });
        // il fallimento semplice non cambia, e un'abilità fuori dalle quattro sociali (Atletica) non è toccata
        expect(checkRollOutcome({ total: 15, d20: 8 }, rollOf(on, 'skill-diplomacy'), 20)).toMatchObject({ degree: 1, applied: null });
        expect(checkRollOutcome({ total: 10, d20: 4 }, rollOf(on, 'skill-athletics'), 20)).toMatchObject({ degree: 0, applied: null });
    });

    it('Silvertongue: la penalità a Società e il bonus a Diplomazia restano nei totali, e la regola «Ricordare Conoscenze» è una spunta (una sola, nessun doppione)', () => {
        const on = withEffects(['Silvertongue Mutagen (Lesser)']);
        const mods = on.buffs!.filter(b => b.source?.startsWith('effect:'));
        expect(mods.find(b => b.selector === 'skill-diplomacy')?.bonus).toBe(1);
        expect(mods.find(b => b.selector === 'skill-society')?.bonus).toBe(-2);
        const ticks = listOptionalRollModifiers(on).filter(m => m.name === 'Silvertongue Mutagen (Lesser)' && m.degreeRule);
        expect(ticks).toHaveLength(1);
        expect(ticks[0]).toMatchObject({ selectors: ['skill-*'], conditions: ['action:recall-knowledge'], degreeRule: { failure: 'one-degree-worse' } });
        // le quattro regole sociali sono applicate dal tiro, non elencate come spunte né come promemoria
        const sit = collectSituationalEffects(on);
        expect(sit.staticDegree).toHaveLength(4);
        expect(sit.unresolved).toEqual([]);
    });

    it('Orchestral Brooch: su Esibizione un successo diventa critico, su Diplomazia no', () => {
        const c = withEffects(['Orchestral Brooch']);
        expect(checkRollOutcome({ total: 20, d20: 12 }, rollOf(c, 'skill-performance'), 20)).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(checkRollOutcome({ total: 20, d20: 12 }, rollOf(c, 'skill-diplomacy'), 20)).toMatchObject({ degree: 2, applied: null });
        expect(checkRollOutcome({ total: 20, d20: 12 }, rollOf(withEffects([]), 'skill-performance'), 20)).toMatchObject({ degree: 2, applied: null });
    });

    it('Discord Fulu: un fallimento di Diplomazia diventa fallimento critico', () => {
        const c = withEffects(['Discord Fulu']);
        expect(checkRollOutcome({ total: 15, d20: 8 }, rollOf(c, 'skill-diplomacy'), 20)).toMatchObject({ unadjusted: 1, degree: 0 });
    });

    it('nessuna regola applicata da sola senza effetto acceso, e Skinstitch Salve (con predicato) resta una spunta di Medicina', () => {
        expect(collectSituationalEffects(withEffects([])).staticDegree).toEqual([]);
        const salve = withEffects(['Skinstitch Salve']);
        expect(collectSituationalEffects(salve).staticDegree).toEqual([]);
        expect(listOptionalRollModifiers(salve).some(m => m.name === 'Skinstitch Salve' && m.degreeRule && m.selectors.includes('skill-medicine'))).toBe(true);
    });
});

describe('esito di una prova di abilità / Percezione (L-K16-3b-1)', () => {
    it('mappa dei selettori: salvezze, Percezione, abilità, Lore; attacchi e altro no', () => {
        expect(degreeRollSelector('athletics')).toBe('skill-athletics');
        expect(degreeRollSelector('skill-check')).toBe('skill-*');
        expect(degreeRollSelector('perception')).toBe('perception');
        expect(degreeRollSelector('lore-skill-check')).toBe('lore-skill-check');
        expect(degreeRollSelector('legal-lore')).toBe('skill-legal-lore');
        expect(degreeRollSelector('will')).toBe('will');
        expect(degreeRollSelector('saving-throw')).toBe('all-saves');
        // Gli attacchi con arma hanno l'esito con la CA (L-K16-3b-3); incantesimi e impulsi no
        expect(degreeRollSelector('attack')).toBe('attack');
        expect(degreeRollSelector('strike-attack-roll')).toBe('strike-attack');
        expect(degreeRollSelector('ranged-attack-roll')).toBe('ranged-attack');
        // `all` / `check` = ogni prova con CD digitata (L-K16-3b-5): salvezze, Percezione, abilità (non gli attacchi)
        expect(degreeRollSelector('all')).toBe('check');
        expect(degreeRollSelector('check')).toBe('check');
        for (const s of ['spell-attack', 'impulse-attack-roll', 'initiative', 'pd-recovery-check', undefined]) expect(degreeRollSelector(s)).toBeNull();
    });

    it('Sure Feet: una spunta per abilità (Salire su Atletica, Equilibrio su Acrobazia), ognuna solo sulla propria; con la spunta 18 contro CD 18 è «Successo critico (Sure Feet)»', () => {
        const c = build('Fighter', 1, [feat('Sure Feet')]);
        const ticks = listOptionalRollModifiers(c).filter(m => m.name === 'Sure Feet' && m.degreeRule);
        expect(ticks.map(t => t.selectors[0]).sort()).toEqual(['skill-acrobatics', 'skill-athletics']);
        const tick = ticks.find(m => m.selectors[0] === 'skill-athletics')!;
        expect(tick.degreeRule).toEqual({ success: 'one-degree-better' });
        expect(tick.excludeSelectors).toEqual(['initiative']);
        expect(tick.conditions).toEqual(['action:climb']);
        arm(c, 'Sure Feet');
        // la spunta di Salire non è del tiro di Acrobazia: non lo consuma
        expect(applyArmedModifiers('skill-acrobatics', 5, c.buffs).used).toEqual([]);
        expect(applyArmedModifiers('skill-society', 5, c.buffs).used).toEqual([]);
        const armed = applyArmedModifiers('skill-athletics', 5, c.buffs);
        expect(armed.used.map(m => m.name)).toEqual(['Sure Feet']);
        expect(armed.labelSuffix).toContain('Sure Feet: ');
        const degreeRoll = buildCheckRollDegree(armed.used);
        expect(degreeRoll.dcLabel).toBe('dc');
        // d20 13 + 5 = 18 contro CD 18: successo -> critico
        const out = checkRollOutcome({ total: 18, d20: 13 }, degreeRoll, 18)!;
        expect(out.unadjusted).toBe(2);
        expect(out.degree).toBe(3);
        expect(out.applied?.label).toBe('Sure Feet');
        expect(degreeName(out.degree, 'it')).toBe('successo critico');
    });

    it('senza la spunta armata resta «Successo»; senza CD nessun esito', () => {
        const c = build('Fighter', 1, [feat('Sure Feet')]);
        const armed = applyArmedModifiers('skill-athletics', 5, c.buffs);
        expect(armed.used).toEqual([]);
        const degreeRoll = buildCheckRollDegree(armed.used);
        expect(checkRollOutcome({ total: 18, d20: 13 }, degreeRoll, 18)).toMatchObject({ degree: 2, applied: null });
        expect(checkRollOutcome({ total: 18, d20: 13 }, degreeRoll, null)).toBeNull();
    });

    it('con la spunta, totale = CD − 1 è «Fallimento»: la regola non tocca il fallimento', () => {
        const c = build('Fighter', 1, [feat('Sure Feet')]);
        arm(c, 'Sure Feet');
        const degreeRoll = buildCheckRollDegree(applyArmedModifiers('skill-athletics', 5, c.buffs).used);
        const out = checkRollOutcome({ total: 17, d20: 12 }, degreeRoll, 18)!;
        expect(out.degree).toBe(1);
        expect(out.applied).toBeNull();
    });

    it('Just the Facts (skill-check): la spunta compare su ogni abilità', () => {
        const c = build('Investigator', 1, [feat('Just the Facts')]);
        const tick = listOptionalRollModifiers(c).find(m => m.name === 'Just the Facts' && m.degreeRule);
        expect(tick).toBeDefined();
        expect(tick!.selectors).toEqual(['skill-*']);
        for (const sel of ['skill-athletics', 'skill-acrobatics', 'skill-society', 'skill-sailing-lore']) {
            clearArmedModifiers();
            setArmedModifier(tick!, true);
            expect(applyArmedModifiers(sel, 0, [], undefined, undefined, false).used.map(m => m.name), sel).toEqual(['Just the Facts']);
        }
        // non su Percezione né sui tiri salvezza
        expect(applyArmedModifiers('perception', 0, [], undefined, undefined, false).used).toEqual([]);
        expect(applyArmedModifiers('will', 0, [], undefined, undefined, false).used).toEqual([]);
    });

    it('iniziativa tirata con Atletica: nessuna spunta di grado consumata', () => {
        const c = build('Fighter', 1, [feat('Sure Feet')]);
        arm(c, 'Sure Feet');
        // selettori di un'iniziativa con Atletica: initiative + skill-athletics
        const armed = applyArmedModifiers(['initiative', 'skill-athletics'], 3, c.buffs);
        expect(armed.used).toEqual([]);
        // la spunta resta armata per il tiro di Atletica vero
        expect(applyArmedModifiers('skill-athletics', 3, c.buffs).used.map(m => m.name)).toEqual(['Sure Feet']);
    });

    describe('Ageless Patience (condizione sul tiro: 1 naturale, delta ≥ −9; L-K16-3b-4)', () => {
        const on = () => setSituationToggle(build('Fighter', 5, [feat('Ageless Patience', 5)]), 'ageless-patience', true);

        it('mai una spunta di grado (non migliora un tiro qualsiasi) e con l\'interruttore spento nessuna regola statica', () => {
            const c = build('Fighter', 5, [feat('Ageless Patience', 5)]);
            expect(listOptionalRollModifiers(c).filter(m => m.name === 'Ageless Patience' && m.degreeRule)).toEqual([]);
            expect(listOptionalRollModifiers(on()).filter(m => m.name === 'Ageless Patience' && m.degreeRule)).toEqual([]);
            expect(staticCheckDegreeRules(c, 'perception')).toEqual([]);
            expect(staticCheckDegreeRules(c, 'skill-stealth')).toEqual([]);
        });

        it('interruttore acceso: la regola è statica su Percezione e su ogni abilità, con la condizione sul tiro e senza «Solo se» sul d20', () => {
            const c = on();
            for (const sel of ['perception', 'skill-stealth', 'skill-athletics']) {
                expect(staticCheckDegreeRules(c, sel), sel).toEqual([{ label: 'Ageless Patience', adjustments: { all: 'one-degree-better' }, when: { natural: 1, deltaGte: -9 } }]);
            }
            expect(staticCheckDegreeRules(c, 'fortitude')).toEqual([]);
        });

        it('il gruppo del pannello mostra il +2 e le 2 righe di grado sia acceso (applicate) sia spento (non applicate al tiro)', () => {
            for (const [label, c] of [['acceso', on()], ['spento', build('Fighter', 5, [feat('Ageless Patience', 5)])]] as const) {
                const group = collectSituationalEffects(c).groups.find(g => g.toggle === 'ageless-patience')!;
                expect(group.on, label).toBe(label === 'acceso');
                expect(group.effects.filter(e => e.kind === 'modifier'), label).toHaveLength(1);
                const degree = group.effects.filter(e => e.kind === 'degree');
                expect(degree, label).toHaveLength(2);
                expect(degree.every(e => e.degreeWhen?.natural === 1 && e.degreeWhen?.deltaGte === -9), label).toBe(true);
                expect(degree.every(e => !!e.autoApplied), label).toBe(label === 'acceso');
            }
            // il tiro applica la regola solo con l'interruttore acceso
            expect(staticCheckDegreeRules(on(), 'perception')).toHaveLength(1);
            expect(staticCheckDegreeRules(build('Fighter', 5, [feat('Ageless Patience', 5)]), 'perception')).toEqual([]);
        });

        it('d20 = 1, totale = CD−3 → fallimento (non fallimento critico); regola applicata', () => {
            const c = on();
            const out = checkRollOutcome({ total: 17, d20: 1 }, rollOf(c, 'skill-stealth'), 20)!;
            expect(out).toMatchObject({ unadjusted: 0, degree: 1 });
            expect(out.applied?.label).toBe('Ageless Patience');
        });

        it('d20 = 1, totale = CD+2 → successo (non declassato a fallimento)', () => {
            const c = on();
            expect(checkRollOutcome({ total: 22, d20: 1 }, rollOf(c, 'perception'), 20)).toMatchObject({ unadjusted: 1, degree: 2 });
        });

        it('d20 = 1, totale = CD−12 → fallimento critico, regola non applicata', () => {
            const c = on();
            expect(checkRollOutcome({ total: 8, d20: 1 }, rollOf(c, 'skill-stealth'), 20)).toMatchObject({ degree: 0, applied: null });
            // il limite: delta −9 è dentro (fallimento), −10 è fuori (fallimento critico)
            expect(checkRollOutcome({ total: 11, d20: 1 }, rollOf(c, 'skill-stealth'), 20)).toMatchObject({ degree: 1 });
            expect(checkRollOutcome({ total: 10, d20: 1 }, rollOf(c, 'skill-stealth'), 20)).toMatchObject({ degree: 0, applied: null });
        });

        it('senza 1 naturale non fa nulla; interruttore spento il 1 naturale resta un declassamento', () => {
            const c = on();
            expect(checkRollOutcome({ total: 17, d20: 2 }, rollOf(c, 'perception'), 20)).toMatchObject({ degree: 1, applied: null });
            expect(checkRollOutcome({ total: 22, d20: 1 }, rollOf(build('Fighter', 5, [feat('Ageless Patience', 5)]), 'perception'), 20)).toMatchObject({ degree: 1, applied: null });
        });
    });

    it('Sneak Adept: una sola spunta su Furtività; armata, un fallimento diventa «Successo» (il fallimento critico resta)', () => {
        const c = build('Rogue', 10, [{ ...feat('Sneak Adept', 10), source: 'class' }]);
        const ticks = listOptionalRollModifiers(c).filter(m => m.source === 'Sneak Adept' && m.selectors.includes('skill-stealth'));
        expect(ticks).toHaveLength(1);
        expect(ticks[0].degreeRule).toEqual({ failure: 'to-success' });
        arm(c, 'Sneak Adept', 'skill-stealth');
        const degreeRoll = buildCheckRollDegree(applyArmedModifiers('skill-stealth', 8, c.buffs).used);
        expect(degreeName(checkRollOutcome({ total: 17, d20: 9 }, degreeRoll, 18)!.degree, 'it')).toBe('successo');
        expect(checkRollOutcome({ total: 7, d20: 9 }, degreeRoll, 18)!.degree).toBe(0);
    });

    it('le regole di abilità non sono più «promemoria» nel pannello situazionale', () => {
        const c = build('Fighter', 1, [feat('Sure Feet')]);
        const { unresolved } = collectSituationalEffects(c);
        expect(unresolved.some(e => e.source.name === 'Sure Feet' && e.kind === 'degree')).toBe(false);
    });
});

describe('residui delle regole di grado (L-K16-3b-5)', () => {
    const deaf = (): Character => ({ ...build('Fighter', 5), conditions: [{ id: getConditions().find(c => c.name === 'Deafened')!.id }] });

    it('Assordato: spunta «qualsiasi esito → fallimento critico» sulle prove di Percezione uditive; senza spunta nessun effetto', () => {
        const c = deaf();
        const tick = listOptionalRollModifiers(c).find(m => m.id === 'condition:deafened:auditory-degree')!;
        expect(tick).toMatchObject({ selectors: ['perception'], conditions: ['deafened:hearing-only'], degreeRule: { all: 'to-critical-failure' } });
        // senza spunta: un successo resta un successo
        expect(checkRollOutcome({ total: 25, d20: 12 }, rollOf(c, 'perception'), 20)).toMatchObject({ degree: 2, applied: null });
        // con la spunta: successo → fallimento critico «(Deafened)»; anche un critico
        setArmedModifier(tick, true);
        const out = checkRollOutcome({ total: 25, d20: 12 }, rollOf(c, 'perception'), 20)!;
        expect(out).toMatchObject({ unadjusted: 2, degree: 0 });
        expect(out.applied?.label).toBe('Deafened');
        // la spunta è consumata dal tiro: riarmata, anche un critico diventa fallimento critico
        setArmedModifier(tick, true);
        expect(checkRollOutcome({ total: 40, d20: 12 }, rollOf(c, 'perception'), 20)).toMatchObject({ unadjusted: 3, degree: 0 });
    });

    it('Assordato: la spunta di grado non vale per le abilità né per l\'iniziativa; senza la condizione non c\'è', () => {
        const c = deaf();
        const tick = listOptionalRollModifiers(c).find(m => m.id === 'condition:deafened:auditory-degree')!;
        setArmedModifier(tick, true);
        expect(applyArmedModifiers('skill-stealth', 0, c.buffs).used.some(m => m.degreeRule)).toBe(false);
        expect(applyArmedModifiers(['initiative', 'perception'], 0, c.buffs).used.some(m => m.degreeRule)).toBe(false);
        expect(listOptionalRollModifiers(build('Fighter', 5)).some(m => m.id === 'condition:deafened:auditory-degree')).toBe(false);
    });

    it('Warren Navigator (selettore «all»): una spunta su ogni prova con CD (abilità, Percezione, salvezza), non sugli attacchi; armata, un esito → un grado migliore', () => {
        const c = build('Fighter', 1, [feat('Warren Navigator')]);
        const tick = listOptionalRollModifiers(c).find(m => m.name === 'Warren Navigator' && m.degreeRule)!;
        expect(tick.selectors).toEqual(['check']);
        expect(tick.degreeRule).toEqual({ all: 'one-degree-better' });
        // la spunta non porta atomi sul d20; le condizioni sono quelle da confermare (Sense Direction / Quandary)
        expect(tick.conditions.every(a => !a.startsWith('check:'))).toBe(true);
        for (const sel of ['skill-survival', 'perception', 'will']) {
            setArmedModifier(tick, true);   // il tiro consuma la spunta
            expect(applyArmedModifiers(sel, 0, c.buffs).used.some(m => m.id === tick.id), sel).toBe(true);
        }
        setArmedModifier(tick, true);
        // Sopravvivenza: totale = CD−1 (fallimento) → successo
        const out = checkRollOutcome({ total: 17, d20: 9 }, rollOf(c, 'skill-survival'), 18)!;
        expect(out).toMatchObject({ unadjusted: 1, degree: 2 });
        expect(out.applied?.label).toBe('Warren Navigator');
        // un attacco con arma non la riceve
        expect(applyArmedModifiers('attack', 0, c.buffs).used.some(m => m.id === tick.id)).toBe(false);
    });

    it('Rope Runner (check:statistic dentro or/and): Equilibrio solo su Acrobazia e Salire solo su Atletica, mai l\'altra abilità', () => {
        const c = setSituationToggle(build('Fighter', 4, [feat('Pirate Dedication', 2), feat('Rope Runner', 4)]), 'rope-runner', true);
        const ticks = listOptionalRollModifiers(c).filter(m => m.name === 'Rope Runner' && m.degreeRule);
        expect(ticks.map(t => t.selectors[0]).sort()).toEqual(['skill-acrobatics', 'skill-athletics']);
        const athletics = ticks.find(t => t.selectors[0] === 'skill-athletics')!;
        const acrobatics = ticks.find(t => t.selectors[0] === 'skill-acrobatics')!;
        expect(athletics.degreeRule).toEqual({ success: 'one-degree-better' });
        expect(athletics.conditions).toEqual(['action:climb']);
        expect(acrobatics.conditions).toEqual(['action:balance']);
        expect(ticks.every(t => t.conditions.every(a => !a.startsWith('check:')))).toBe(true);
        // il tick di Atletica non e' del tiro di Acrobazia, ne' di una terza abilita'
        setArmedModifier(athletics, true);
        expect(applyArmedModifiers('skill-acrobatics', 5, c.buffs).used).toEqual([]);
        expect(applyArmedModifiers('skill-society', 5, c.buffs).used).toEqual([]);
        const armed = applyArmedModifiers('skill-athletics', 5, c.buffs);
        expect(armed.used.map(m => m.name)).toEqual(['Rope Runner']);
        // d20 13 + 5 = 18 contro CD 18: successo -> critico
        const out = checkRollOutcome({ total: 18, d20: 13 }, buildCheckRollDegree(armed.used), 18)!;
        expect(out).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(out.applied?.label).toBe('Rope Runner');
        // Player Core 2: il critico su Scalare / Equilibrio e' generale (solo velocita' di scalata e «fuori guardia» sono legati alle corde): la spunta c'e' anche con l'interruttore spento
        const off = build('Fighter', 4, [feat('Pirate Dedication', 2), feat('Rope Runner', 4)]);
        const offTicks = listOptionalRollModifiers(off).filter(m => m.name === 'Rope Runner' && m.degreeRule);
        expect(offTicks.map(t => t.selectors[0]).sort()).toEqual(['skill-acrobatics', 'skill-athletics']);
        expect(offTicks.find(t => t.selectors[0] === 'skill-athletics')!.conditions).toEqual(['action:climb']);
    });
});
