/** Prova fissa dello scanner dell'audit «campi delle regole»: sorgenti e regole finte per le forme di lettura, i quattro ambiti e il conteggio dei casi. */
import { describe, expect, it } from 'vitest';
import { collectRuleOccurrences, isPartiallyReadRule, itemsWithStrike, type CoverageItem, type RuleClassification } from './ruleCoverage';
import {
    changedCases, countCases, defaultOnNotApplied, defaultOnToggleOccurrences, forcedSpeedSources, ratchet, readersOfType, readsField,
    scanRuleFields, unreadKeys, whereFiles, type SourceFile,
} from './ruleFieldsLib';

describe('readsField: le forme in cui il codice nomina un campo di una regola', () => {
    it.each([
        'if (rule.force === true) {}',
        'const x = rule?.force;',
        'const x = ar.rule.force;',
        'const x = r.force;',
        'const x = rule!.force;',
        'const x = rules[i].force;',
        'const x = effectRule.force;',
        'const x = (rule as SpeedRule).force;',
        "if ('force' in rule) {}",
        "const x = rule['force'];",
        'const { type, force } = rule;',
        'const { force } = ar.rule;',
    ])('%s', text => {
        expect(readsField(text, 'force')).toBe(true);
    });

    it.each([
        'const x = options.force;',
        'const x = foo(bar).force;',
        'const x = (map.get(id) ?? {}).force;',
        'rule.force();',
        'rule.forced = 1;',
        'const force = 3;',
        '{ force: true }',
    ])('non è una lettura del campo: %s', text => {
        expect(readsField(text, 'force')).toBe(false);
    });
});

const SOURCES: SourceFile[] = [
    { file: 'src/utils/speeds.ts', text: "if (rule.key === 'BaseSpeed') use(rule.selector, other.value);" },
    { file: 'src/data/errataSystem.ts', text: "if (rule.key === 'BaseSpeed') delete rule.force;" },
    { file: 'src/utils/other.ts', text: 'return rule.force;' },
];

const CLASSIFICATION = {
    types: { BaseSpeed: { status: 'handled' }, TokenLight: { status: 'ignored' } },
    sources: { actions: 'dedicated', macros: 'not-read' },
} as unknown as RuleClassification;

const occurrencesOf = (items: CoverageItem[]) => collectRuleOccurrences(items);
const speed = (extra: object) => ({ key: 'BaseSpeed', selector: 'fly', value: 20, ...extra });

describe('scanRuleFields', () => {
    const occurrences = occurrencesOf([
        { category: 'feats', name: 'Ali', rules: [speed({ force: true }), speed({ force: true }), speed({ img: 'x.webp' })] },
        { category: 'actions', name: 'Volo', rules: [speed({ priority: 1 })] },
        { category: 'macros', name: 'Macro', rules: [speed({ phase: 'late' })] },
        { category: 'feats', name: 'Luce', rules: [{ key: 'TokenLight', animation: 'torch' }] },
    ]);
    const pairs = scanRuleFields(occurrences, SOURCES, CLASSIFICATION, () => false);
    const pair = (key: string) => pairs.find(p => `${p.type}.${p.field}` === key)!;

    it('lettori del tipo: chi scrive il nome del tipo, non errataSystem', () => {
        expect(readersOfType('BaseSpeed', SOURCES).map(s => s.file)).toEqual(['src/utils/speeds.ts']);
    });

    it('un campo nominato solo da chi corregge i dati, o da chi non legge il tipo, resta non letto', () => {
        expect(pair('BaseSpeed.force')).toMatchObject({ status: 'non letto', scope: 'letta', count: 2, readers: [] });
    });

    it('un nome comune non prova niente: «non dimostrabile» se compare, «non letto» se no', () => {
        expect(pair('BaseSpeed.value').status).toBe('non dimostrabile');
        expect(pair('BaseSpeed.selector').status).toBe('non dimostrabile');
        expect(pair('BaseSpeed.priority').status).toBe('non letto');
    });

    it('fuori dal cricchetto: lettore dedicato, categoria non letta, tipo ignorato', () => {
        expect(pair('BaseSpeed.priority').scope).toBe('solo lettore dedicato');
        expect(pair('BaseSpeed.phase').scope).toBe('categoria non letta');
        expect(pair('TokenLight.animation').scope).toBe('tipo non gestito');
        expect(unreadKeys(pairs, { img: 'icona' })).toEqual(['BaseSpeed.force']);
    });

    it('con partial-defensive decide la funzione delle regole lette in parte', () => {
        const classification = { ...CLASSIFICATION, sources: { effects: 'partial-defensive' } } as unknown as RuleClassification;
        const found = occurrencesOf([{ category: 'effects', name: 'E', rules: [speed({ force: true })] }]);
        const scopeWith = (read: boolean) => scanRuleFields(found, SOURCES, classification, () => read).find(p => p.field === 'force')!.scope;
        expect([scopeWith(true), scopeWith(false)]).toEqual(['letta', 'categoria non letta']);
    });

    it('countCases: campo non letto per regole, presentazione per nome, Velocità forzate per fonte', () => {
        expect(countCases(pairs, { img: 'icona' }, occurrences, [])).toEqual({ 'BaseSpeed.force': 2, img: 1, 'feats/Ali': 2 });
        expect(forcedSpeedSources(occurrences)).toEqual(['feats/Ali']);
    });
});

describe('attribuzione di una lettura al tipo', () => {
    const TYPES = { types: { BaseSpeed: { status: 'handled' }, FlatModifier: { status: 'partial' }, GrantItem: { status: 'handled' }, ChoiceSet: { status: 'handled' } }, sources: {} } as unknown as RuleClassification;
    const found = (code: string, type: string, field: string, classification: RuleClassification = TYPES, proofs = {}) => {
        const occurrences = occurrencesOf([{ category: 'feats', name: 'X', rules: [{ key: type, [field]: true }] }]);
        return scanRuleFields(occurrences, [{ file: 'src/utils/r.ts', text: code }], classification, () => false, proofs).find(p => p.field === field)!;
    };

    // la forma di recalcMovementSenses.ts: il filtro per tipo sta in un ciclo, la lettura in un altro, la funzione nomina due tipi
    const TWO_LOOPS = `function speed(all) {
        const base = [];
        for (const ar of all) { if (ar.rule.key !== 'BaseSpeed') continue; base.push(ar); }
        for (const ar of all) { if (ar.rule.key !== 'FlatModifier') continue; use(ar.rule.selector); }
        for (const ar of base) { if (ar.rule.force === true) force(); }
    }`;

    it('in una funzione che nomina più tipi, lontano da tutti, la lettura non prova niente per nessuno', () => {
        expect([found(TWO_LOOPS, 'BaseSpeed', 'force').status, found(TWO_LOOPS, 'FlatModifier', 'force').status]).toEqual(['non letto', 'non letto']);
    });

    it('una prova dichiarata vale finché il suo codice sta nel file', () => {
        const proofs = { 'BaseSpeed.force': [{ file: 'src/utils/r.ts', code: 'ar.rule.force === true', why: 'x' }] };
        expect(found(TWO_LOOPS, 'BaseSpeed', 'force', TYPES, proofs).evidence).toMatchObject([{ how: 'prova dichiarata', line: 5 }]);
        expect(found(TWO_LOOPS.replace('ar.rule.force === true', 'false'), 'BaseSpeed', 'force', TYPES, proofs).status).toBe('non letto');
        expect(found(TWO_LOOPS, 'FlatModifier', 'force', TYPES, proofs).status).toBe('non letto');
    });

    it('il lettore dichiarato parziale non prova la coppia, anche se il testo la legherebbe al tipo', () => {
        const code = `if (rule.key === 'BaseSpeed') use(rule.force);`;
        const occurrences = occurrencesOf([{ category: 'feats', name: 'X', rules: [{ key: 'BaseSpeed', force: true }] }]);
        const scanWith = (partial: Record<string, { file: string; code: string; why: string }>) =>
            scanRuleFields(occurrences, [{ file: 'src/utils/r.ts', text: code }], TYPES, () => false, {}, partial).find(p => p.field === 'force')!.status;
        expect([scanWith({}), scanWith({ 'BaseSpeed.force': { file: 'src/utils/r.ts', code: 'use(rule.force)', why: 'x' } })]).toEqual(['letto', 'non letto']);
    });

    it('vale il contesto più vicino: un campo letto nel ramo di un tipo non conta per l\'altro (B739)', () => {
        const code = `function f(ar) { if (ar.rule.key === 'BaseSpeed') { use(ar.rule.force); } else if (ar.rule.key === 'FlatModifier') { use(ar.rule.other); } }`;
        expect([found(code, 'BaseSpeed', 'force').status, found(code, 'FlatModifier', 'force').status]).toEqual(['letto', 'non letto']);
    });

    it('il ramo di un `if` vale con la sua condizione, anche se dentro nomina un altro tipo', () => {
        const code = `function f(rules) { for (const rule of rules) { if (rule.key === 'GrantItem') { const cs = rules.find(r => r.key === 'ChoiceSet' && r.flag); use(rule.preselectChoices); } } }`;
        expect(found(code, 'GrantItem', 'preselectChoices').status).toBe('letto');
        expect(found(code, 'ChoiceSet', 'flag').status).toBe('letto');
    });

    it('nel `default` e nell\'`else` i tipi degli altri rami sono esclusi', () => {
        const sw = `function f(rule) { switch (rule.key) { case 'BaseSpeed': use(rule.force); break; default: use(rule.type); } }`;
        expect([found(sw, 'BaseSpeed', 'force').status, found(sw, 'BaseSpeed', 'type').status]).toEqual(['letto', 'non letto']);
        const orElse = `function f(rules) { for (const rule of rules) { if (rule.key === 'BaseSpeed') { go(); } else { use(rule.type); } } }`;
        expect(found(orElse, 'BaseSpeed', 'type').status).toBe('non letto');
    });

    it('un `case` vuoto che cade nel successivo vale quanto il successivo', () => {
        const sw = `function f(rule) { switch (rule.key) { case 'BaseSpeed': case 'FlatModifier': use(rule.force); break; case 'GrantItem': break; } }`;
        expect(['BaseSpeed', 'FlatModifier', 'GrantItem'].map(t => found(sw, t, 'force').status)).toEqual(['letto', 'letto', 'non letto']);
    });

    it('un tipo uscito prima con `continue` non riceve le righe dopo (il ciclo delle difese); una condizione composta non esclude', () => {
        const loop = `function f(rules) { for (const rule of rules) {
            if (rule.key === 'BaseSpeed' && rule.x) continue;
            if (rule.key === 'FlatModifier') { push(rule.label); continue; }
            use(rule.definition);
        } }`;
        expect([found(loop, 'BaseSpeed', 'definition').status, found(loop, 'FlatModifier', 'definition').status]).toEqual(['letto', 'non letto']);
        // l'uscita riconosce la `key` come il resto dello scanner: dentro String(...) o in una variabile presa da `.key`
        for (const written of [loop.replace("rule.key === 'FlatModifier'", "String(rule.key) === 'FlatModifier'"),
            loop.replace("if (rule.key === 'FlatModifier')", "const key = rule.key; if (key === 'FlatModifier')")]) {
            expect(found(written, 'FlatModifier', 'definition').status, written).toBe('non letto');
        }
    });

    it('funzione con un solo tipo: tutta la funzione; con la lettura in un aiutante senza nomi, contano i punti che lo chiamano', () => {
        expect(found(`function f(c) { const all = getActiveRules(c, ['BaseSpeed']); for (const ar of all) { go(); use(ar.rule.force); } }`, 'BaseSpeed', 'force').status).toBe('letto');
        // lo stesso con una funzione qualunque al posto del filtro: quella stringa non dice di che tipo è la regola
        expect(found(`function f(c) { const all = get(c, ['BaseSpeed']); for (const ar of all) { go(); use(ar.rule.force); } }`, 'BaseSpeed', 'force').status).toBe('non letto');
        const helper = `const one = (rule) => rule.force; function f(list) { return list.filter(r => r.key === 'BaseSpeed').map(one); }`;
        expect(found(helper, 'BaseSpeed', 'force').evidence).toMatchObject([{ how: 'chiamata della funzione' }]);
        expect(found(`const KEY = 'BaseSpeed'; function f(rule) { return rule.force; }`, 'BaseSpeed', 'force').status).toBe('non letto');
    });

    it('con `where` contano solo quei file; le voci hanno note e percorsi multipli', () => {
        expect(whereFiles(['utils/a.ts (nota)', 'utils/b.ts + utils/c.tsx (due)', 'data/d.ts'])).toEqual(['src/utils/a.ts', 'src/utils/b.ts', 'src/utils/c.tsx', 'src/data/d.ts']);
        const limited = { types: { BaseSpeed: { status: 'handled', where: ['utils/altrove.ts'] } }, sources: {} } as unknown as RuleClassification;
        expect(found(`if (rule.key === 'BaseSpeed') use(rule.force);`, 'BaseSpeed', 'force', limited).status).toBe('non letto');
    });

    it('un nome di tipo che non è confrontato con `.key` non decide il contesto: `name: \'Strike\'`, `kind === \'Note\'`', () => {
        const classification = { types: { Strike: { status: 'handled', where: ['utils/r.ts'] }, Note: { status: 'handled', where: ['utils/r.ts'] } }, sources: {} } as unknown as RuleClassification;
        const named = `function f(rules) { for (const rule of rules) { push({ name: 'Strike' }); use(rule.priority); } }`;
        expect(found(named, 'Strike', 'priority', classification).status).toBe('non letto');
        const kind = `function f(list) { for (const rule of list) { if (rule.kind === 'Note') use(rule.priority); } }`;
        expect(found(kind, 'Note', 'priority', classification).status).toBe('non letto');
        const built = `function f(rule) { const out = [{ rule: { key: 'Strike' } }]; const label = on ? 'Strike' : ''; use(rule.priority); }`;
        expect(found(built, 'Strike', 'priority', classification).status).toBe('non letto');
    });

    it.each([
        ['uguaglianza', `function f(ar) { if (ar.rule.key === 'BaseSpeed') use(ar.rule.force); }`],
        ['al contrario e con String()', `function f(rule) { if ('BaseSpeed' === String(rule?.key)) use(rule.force); }`],
        ['disuguaglianza con uscita', `function f(rules) { for (const rule of rules) { if (rule.key !== 'BaseSpeed') continue; use(rule.force); } }`],
        ['case di uno switch su .key', `function f(rule) { switch (rule.key) { case 'BaseSpeed': use(rule.force); } }`],
        ['elenco con includes', `function f(rule) { if (['BaseSpeed'].includes(rule.key)) use(rule.force); }`],
        ['Set con has', `function f(rule) { if (new Set(['BaseSpeed']).has(String(rule.key))) use(rule.force); }`],
        ['elenco in una costante usata sul .key', `function f(rule) { const KEYS = ['BaseSpeed']; if (KEYS.includes(rule.key)) { use(rule.force); } }`],
        ['getActiveRules', `function f(c) { for (const { rule } of getActiveRules(c, ['BaseSpeed'])) use(rule.force); }`],
        ['elenco in una costante passata a getAppliedClassFeatureRules', `function f(c) { const keys = ['BaseSpeed']; for (const { rule } of getAppliedClassFeatureRules(c, keys)) use(rule.force); }`],
        ['activeItemRules', `function f(c) { return activeItemRules(c, 'BaseSpeed').map(rule => rule.force); }`],
        ['variabile presa da .key', `function f(rule) { const key = (rule as R).key; if (key === 'BaseSpeed') use(rule.force); }`],
    ])('è un confronto con .key: %s', (_name, code) => {
        expect(found(code, 'BaseSpeed', 'force').status).toBe('letto');
    });

    // la forma di EFFECT_KEYS: la risalita del contesto si ferma sotto il file, quindi i nomi di una costante di modulo non arrivano dove
    // la si usa. È un rosso in più: la lettura vera va scritta in READ_PROOFS
    it('una costante di modulo non porta il tipo al punto in cui la si usa', () => {
        expect(found(`const KEYS = new Set(['BaseSpeed']); function f(rules) { for (const rule of rules) { if (!KEYS.has(String(rule.key))) continue; use(rule.force); } }`, 'BaseSpeed', 'force').status).toBe('non letto');
    });

    it('un elenco di nomi non usato sul .key non decide', () => {
        expect(found(`function f(rule) { const LABELS = ['BaseSpeed']; if (LABELS.includes(rule.name)) use(rule.force); }`, 'BaseSpeed', 'force').status).toBe('non letto');
    });

    it('`type` non è un nome comune: serve la forma stretta', () => {
        expect(found(`function f(x) { if (x.key === 'BaseSpeed') use(x.type); }`, 'BaseSpeed', 'type').status).toBe('non letto');
        expect(found(`function f(rule) { if (rule.key === 'BaseSpeed') use(rule.type); }`, 'BaseSpeed', 'type').status).toBe('letto');
    });
});

describe('isPartiallyReadRule (privilegi di stirpe)', () => {
    const tag = (item: string) => ({ category: 'ancestryfeatures', item, key: 'ItemAlteration', rule: { property: 'other-tags' } });

    it('le other-tags contano lette solo se la stessa voce ha una Strike', () => {
        const withStrike = itemsWithStrike([{ category: 'ancestryfeatures', item: 'Artigli', key: 'Strike' }]);
        expect([isPartiallyReadRule(tag('Artigli'), withStrike), isPartiallyReadRule(tag('Coda'), withStrike)]).toEqual([true, false]);
    });

    it('le difensive, le Strike e le Velocità sì, il resto no', () => {
        const rule = (key: string) => ({ category: 'ancestryfeatures', item: 'X', key, rule: {} });
        expect(['Resistance', 'Strike', 'BaseSpeed', 'FlatModifier', 'ItemAlteration'].map(k => isPartiallyReadRule(rule(k), new Set()))).toEqual([true, true, true, false, false]);
    });
});

describe('spunte accese di partenza', () => {
    const lamp = (extra: object) => ({ key: 'RollOption', option: 'lit', toggleable: true, value: true, ...extra });
    const occurrences = occurrencesOf([
        { category: 'equipment', name: 'Lampada', rules: [lamp({}), lamp({ predicate: ['x'] }), lamp({ option: 'off', value: false }), lamp({ option: 'fixed', toggleable: false })] },
    ]);

    it('solo RollOption attivabili con value: true, una voce per fonte e opzione, i casi sono le regole', () => {
        const toggles = defaultOnToggleOccurrences(occurrences);
        expect(toggles.map(t => t.source)).toEqual(['equipment/Lampada|lit']);
        const off = defaultOnNotApplied(toggles, () => false);
        expect(countCases([], {}, occurrences, off)).toEqual({ 'equipment/Lampada|lit': 2 });
        expect(defaultOnNotApplied(toggles, () => true)).toEqual([]);
    });
});

describe('cricchetto', () => {
    it('righe nuove e righe vecchie', () => {
        expect(ratchet(['b', 'a'], { a: '', c: '' })).toEqual({ unregistered: ['b'], stale: ['c'] });
    });

    it('i casi si confrontano con !==: di più, di meno, senza numero', () => {
        expect(changedCases({ a: 3, b: 1, c: 2 }, { a: 2, b: 2, c: 2, d: 1 }))
            .toEqual(['a: 3 casi, in KNOWN_CASES 2', 'b: 1 casi, in KNOWN_CASES 2', 'd: 0 casi, in KNOWN_CASES 1']);
        expect(changedCases({ e: 1 }, {})).toEqual(['e: 1 casi, in KNOWN_CASES nessun numero']);
    });
});
