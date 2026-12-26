/** Prova fissa dello scanner dell'audit regole di gittata: regole finte per ogni famiglia, classificazione, righe vecchie e stati scritti male. */
import { describe, expect, it } from 'vitest';
import {
    classifyRangeFindings, collectRangeFindings, handledFile, inEffectLibrary, rangeFamiliesOf, statusKind, stripComments,
    type RangeRuleEntry, type RangeRuleSource,
} from './rangeRulesLib';

describe('rangeFamiliesOf: ogni forma che tocca la gittata e\' riconosciuta', () => {
    it.each([
        [{ key: 'AdjustStrike', property: 'range-increment', mode: 'upgrade', value: 30 }, ['AdjustStrike:range-increment']],
        [{ key: 'ItemAlteration', property: 'range-increment', mode: 'add', value: 20 }, ['ItemAlteration:range-increment']],
        [{ key: 'RollOption', option: 'ignore-range-penalty:2', predicate: ['triangulate'] }, ['RollOption:ignore-range-penalty']],
        [{ key: 'AdjustModifier', selector: 'strike-attack-roll', slug: 'range-penalty', predicate: ['item:group:bow'] }, ['selector:range-penalty']],
        [{ key: 'FlatModifier', selector: 'ranged-strike-damage', predicate: ['target:range-increment:1'] }, ['predicate:target:range-increment']],
        [{ key: 'ChoiceSet', filter: ['item:range-increment'] }, ['predicate:item:range-increment']],
        [{ key: 'Strike', range: { increment: 20 }, damage: {} }, ['Strike:range-increment']],
        [{ key: 'Strike', range: { increment: null, max: 20 } }, ['Strike:range-max']],
        [{ key: 'Strike', range: { max: 30 } }, ['Strike:range-max']],
        [{ key: 'ItemAlteration', property: 'description', value: [{ text: 'PF2E.RangeIncrease' }] }, ['label:RangeIncrease']],
        [{ key: 'ActiveEffectLike', mode: 'override', path: 'flags.pf2e.kineticist.elementalBlast.infusion', value: { range: { increment: 100 }, traits: { ranged: ['volley-30'] } } }, ['ActiveEffectLike:range']],
        [{ key: 'BattleForm', overrides: { strikes: { claw: { damage: {}, range: null }, spit: { damage: {}, range: { increment: 30 } } } } }, ['BattleForm:strike-range']],
        [{ key: 'BattleForm', brackets: [{ start: 1, end: 4, override: { strikes: { web: { range: { max: 20 } } } } }] }, ['BattleForm:strike-range']],
    ])('%j → %j', (rule, expected) => {
        expect(rangeFamiliesOf(rule).sort()).toEqual([...expected].sort());
    });

    it('una forma non prevista con «range-increment» (o rangeIncrement) cade nella famiglia other:', () => {
        expect(rangeFamiliesOf({ key: 'Futuro', rangeIncrement: 10 })).toEqual(['other:range-increment']);
        expect(rangeFamiliesOf({ key: 'Futuro', mode: 'range_increment' })).toEqual(['other:range-increment']);
    });

    it('una regola puo\' stare in piu\' famiglie (Triangulate: ignora la penalita\' E ne cambia la scala)', () => {
        expect(rangeFamiliesOf({ key: 'RollOption', option: 'ignore-range-penalty:2', predicate: ['target:range-increment:1'] }).sort())
            .toEqual(['RollOption:ignore-range-penalty', 'predicate:target:range-increment']);
    });

    it('non sono gittata: «ranged» in genere, reach, volley, Strike senza range, incantesimi', () => {
        for (const rule of [
            { key: 'FlatModifier', selector: 'ranged-attack-roll', predicate: ['item:ranged'] },
            { key: 'DamageDice', selector: 'ranged-strike-damage' },
            { key: 'AdjustStrike', property: 'traits', value: 'reach' },
            { key: 'Strike', range: null, damage: {} },
            { key: 'Strike', damage: {} },
            { key: 'BattleForm', overrides: { strikes: { claw: { damage: {}, range: null }, bite: { damage: {} } }, senses: { darkvision: { range: 60 } } } },
            { key: 'ActiveEffectLike', path: 'flags.x', value: { speed: 30 } },
            { key: 'RollOption', option: 'item:trait:volley-20' },
            'una stringa', null, 42,
        ]) expect(rangeFamiliesOf(rule)).toEqual([]);
    });
});

describe('collectRangeFindings / classifyRangeFindings', () => {
    const sources: RangeRuleSource[] = [
        { dir: 'feats', name: 'Far Finto', rules: [{ key: 'AdjustStrike', property: 'range-increment', value: 2 }, { key: 'AdjustStrike', property: 'range-increment', value: 3 }] },
        { dir: 'feat-effects', name: 'Effect: Finto (A)', rules: [{ key: 'RollOption', option: 'ignore-range-penalty:2' }] },
        { dir: 'feats', name: 'Senza gittata', rules: [{ key: 'FlatModifier', selector: 'damage' }] },
    ];
    const findings = collectRangeFindings(sources);

    it('una riga per (famiglia, sorgente), con il numero di regole; le sorgenti senza gittata non compaiono', () => {
        expect(findings.map(f => [f.key, f.rules])).toEqual([
            ['AdjustStrike:range-increment|feats:Far Finto', 2],
            ['RollOption:ignore-range-penalty|feat-effects:Effect: Finto (A)', 1],
        ]);
    });

    const ok: RangeRuleEntry[] = [
        { family: 'AdjustStrike:range-increment', source: 'feats:Far Finto', status: 'gestita da src/utils/weaponRange.ts', evidence: ['far'] },
        { family: '*', source: /^feat-effects:Effect: Finto \(/, status: 'eccezione: effetto che non e\' nella libreria degli effetti' },
    ];

    it('tutto classificato → verde (nessuna regola scoperta, nessuna riga vecchia, nessuno stato scritto male)', () => {
        const r = classifyRangeFindings(findings, ok);
        expect(r.unclassified).toEqual([]);
        expect(r.stale).toEqual([]);
        expect(r.invalid).toEqual([]);
        expect(r.byStatus).toEqual({ handled: 1, exception: 1, queued: 0 });
    });

    it('una regola finta non classificata → rosso (e\' l\'elenco `unclassified` a farlo)', () => {
        const withNew = collectRangeFindings([...sources, { dir: 'feats', name: 'Nuovo Talento', rules: [{ key: 'AdjustStrike', property: 'range-increment', value: 10 }] }]);
        const r = classifyRangeFindings(withNew, ok);
        expect(r.unclassified.map(f => f.key)).toEqual(['AdjustStrike:range-increment|feats:Nuovo Talento']);
    });

    it('la famiglia conta: la stessa sorgente con una famiglia nuova resta non classificata', () => {
        const more = collectRangeFindings([...sources, { dir: 'feats', name: 'Far Finto', rules: [{ key: 'RollOption', option: 'ignore-range-penalty:5' }] }]);
        const r = classifyRangeFindings(more, ok);
        expect(r.unclassified.map(f => f.key)).toEqual(['RollOption:ignore-range-penalty|feats:Far Finto']);
    });

    it('una riga che non copre piu\' nulla (regola sparita dai dati) e\' vecchia', () => {
        const gone = classifyRangeFindings([], ok);
        expect(gone.stale).toHaveLength(2);
    });

    it('uno stato scritto male e\' segnalato; i tre modi validi sono riconosciuti', () => {
        const bad: RangeRuleEntry[] = [{ family: '*', source: 'feats:Far Finto', status: 'boh' }];
        expect(classifyRangeFindings(findings, bad).invalid).toHaveLength(1);
        expect(statusKind('gestita da src/utils/weaponRange.ts')).toBe('handled');
        expect(handledFile('gestita da src/utils/weaponRange.ts (nota)')).toBe('src/utils/weaponRange.ts');
        expect(statusKind('eccezione: non e\' un caso della scheda')).toBe('exception');
        expect(statusKind('in coda (sf2-gittata-seguiti): bombe a 30 ft')).toBe('queued');
        for (const s of ['gestita da weaponRange.ts', 'eccezione: x', 'eccezione:', 'in coda: qualcosa di lungo', 'in coda (altro): qualcosa di lungo', '']) expect(statusKind(s), s).toBe('invalid');
    });

    it('una riga DOPPIA (stessa famiglia e sorgente, o una che ne copre un\'altra) e\' «shadowed»: non vince mai; la prima no', () => {
        const first: RangeRuleEntry = { family: 'AdjustStrike:range-increment', source: 'feats:Far Finto', status: 'eccezione: prima riga, vince su tutte' };
        const second: RangeRuleEntry = { family: 'AdjustStrike:range-increment', source: 'feats:Far Finto', status: 'eccezione: seconda riga, mai usata perche\' la prima copre gia\' tutto' };
        const wide: RangeRuleEntry = { family: '*', source: /^feat-effects:/, status: 'eccezione: copre gia\' tutto il resto, anche le righe dopo' };
        const narrow: RangeRuleEntry = { family: 'RollOption:ignore-range-penalty', source: 'feat-effects:Effect: Finto (A)', status: 'eccezione: oscurata dalla riga larga che la precede' };
        const r = classifyRangeFindings(findings, [first, second, wide, narrow]);
        expect(r.shadowed).toEqual([second, narrow]);
        expect(r.stale).toEqual([]);
        expect(classifyRangeFindings(findings, [first, wide]).shadowed).toEqual([]);
    });

    it('la rete delle forme non previste: range-increment, rangeIncrement, range_increment e range.increment', () => {
        for (const rule of [{ key: 'X', rangeIncrement: 10 }, { key: 'X', mode: 'range_increment' }, { key: 'X', path: 'system.range.increment' }, { key: 'X', note: 'Range-Increment' }]) {
            expect(rangeFamiliesOf(rule), JSON.stringify(rule)).toEqual(['other:range-increment']);
        }
    });

    it('una forma da battaglia con la gittata numerica anche come stringa o come numero semplice e\' vista; senza numero no', () => {
        const form = (range: unknown) => rangeFamiliesOf({ key: 'BattleForm', overrides: { strikes: { spit: { damage: {}, range } } } });
        expect(form({ increment: '30' })).toEqual(['BattleForm:strike-range']);
        expect(form({ max: 20 })).toEqual(['BattleForm:strike-range']);
        expect(form(30)).toEqual(['BattleForm:strike-range']);
        expect(form('30')).toEqual(['BattleForm:strike-range']);
        for (const none of [null, {}, { increment: null }, { increment: '' }, { max: 'x' }]) expect(form(none), JSON.stringify(none)).toEqual([]);
    });

    it('stripComments: toglie i commenti veri e lascia stringhe con // e /* (URL, a//b, glob)', () => {
        const text = [
            "const url = 'https://example.com/x';",
            "const a = 'a//b';",
            "const glob = '../**/*.json'; // commento vero con shootist",
            "/* blocco con bomb-launcher */ const b = `t//${1}`;",
            'const c = 1; /* due */ /* tre */',
        ].join('\n');
        const code = stripComments(text);
        expect(code).toContain("'https://example.com/x'");
        expect(code).toContain("'a//b'");
        expect(code).toContain("'../**/*.json'");
        expect(code).toContain('const b =');
        expect(code).not.toMatch(/shootist|bomb-launcher|commento vero|\bdue\b|\btre\b/);
    });

    it('inEffectLibrary: per percorso O per _id; nessuno dei due → fuori', () => {
        const library = { paths: new Set(['feat-effects/effect-a.json']), ids: new Set(['ID_A']) };
        expect(inEffectLibrary(library, 'feat-effects/effect-a.json', undefined)).toBe(true);
        expect(inEffectLibrary(library, 'altro/percorso.json', 'ID_A')).toBe(true);
        expect(inEffectLibrary(library, 'altro/percorso.json', 'ID_B')).toBe(false);
        expect(inEffectLibrary(library)).toBe(false);
    });
});
