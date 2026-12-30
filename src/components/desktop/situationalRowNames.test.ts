import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { ALLY_BUFF_CATALOG, allyRulesEffectId } from '../../data/allyBuffCatalog';
import { getEffectById } from '../../data/effectLibrary';
import { INNATE_CONDITIONS } from '../../data/innateSpellConditions';
import { GRAVE_SPELL_TOGGLES } from '../../utils/graveSpellEffects';
import { IMPULSE_STANCE_TOGGLE_ATOMS } from '../../utils/impulseStanceEffects';
import { FOURBERIE_STANCE, STANCE_STRIKES } from '../../utils/grantedUnarmedStrikes';
import { STRIKE_TRAIT_TOGGLES } from '../../utils/strikeTraitToggles';
import { ANIMAL_FEATURE_TOGGLES } from '../../utils/rangerFeatEffects';
import { FEATHERLIGHT_FLETCHING_ID, FEATHERLIGHT_FLETCHING_PREFIX } from '../../utils/rangeToggles';
import { hasRangeIncrement } from '../../utils/weaponRange';
import { MUTAGEN_TIERS, PHYSICAL_MUTAGEN_TOGGLES, setMutagenTier } from '../../utils/alchemistPhysicalMutagens';
import { DYNAMO_CONFIGS, setDynamoConfig } from '../../utils/dinamoModular';
import { BLOOD_MAGIC_FEAT_SLUGS, setBloodMagicChoice, setSecondBloodMagicChoice } from '../../utils/sorcererBloodMagicEffects';
import { makeCustomId, resetCustomPackCache, upsertCustomDefinition } from '../../utils/customPack';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { ancestries, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getAncestries, getArmor, getBackgrounds, getFeats, getGear, getHeritages, getShields, getWeapons, type LoadedFeat } from '../../data/pf2e-loader';
import { parseFeatChoices } from '../../utils/featChoiceParsing';
import { getChoiceOptions } from '../../utils/featChoiceOptions';
import { getEffectLibrary, type EffectDef } from '../../data/effectLibrary';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../../data/classSpecializations';
import { it as italian } from '../../i18n/it';
import { getContentNameIt } from '../../data/translations';
import { en as english } from '../../i18n/en';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createActiveEffect } from '../../utils/effectInstances';
import { getRequiredDedications } from '../../utils/dedicationRequirements';
import { equipShieldFromInventory } from '../../utils/defenseEquip';
import { itemKey } from '../../utils/equipmentInstance';
import { foundrySlug } from '../../utils/foundrySlug';
import { getOriginChoices } from '../../utils/originGrants';
import { collectSituationalEffects, groupsForPanel } from '../../utils/situationalEffects';
import { getDerivedToggles, positivePredicateAtoms, setSituationToggle } from '../../utils/situationalToggles';
import { situationalDuration } from '../../utils/situationalDuration';
import { getRollOptionPicks } from '../../utils/featDailyPicks';
import { equipAndInvestArmor } from './InvestToggleLogic';
import { situationalRowName, titleCase } from './situationalRowName';
import { resolveAtomEntityName } from '../../hooks/useRollAtomFormatter';
import { formatRollAtom, formatRollAtoms } from '../../utils/rollAtomLabel';
import { collectRollConditions } from '../../utils/rollAtomConditions.testhelper';
import { rollOptionToggleName, weaponSwitchActivationName } from '../../utils/rollOptionToggleName';

/*
 * Guardia sui nomi di tutte le righe con interruttore del pannello situazionale. Una scheda di prova per ogni fonte che può portarne
 * una (talenti, oggetti, armi, armature, scudi, effetti della libreria, retaggi, stirpi, background, classi con le specializzazioni);
 * le spunte trovate si accendono, per vedere quelle che compaiono solo dopo. Una riga con lo stesso testo in italiano e in inglese è
 * un nome rimasto in inglese. Non copre le condizioni dei modificatori, le scelte del giorno, né un nome inglese solo in parte.
 */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const translate = (dictionary: unknown) => (key: string) => (dictionary as Record<string, string>)[key] || key;
const rowName = (atom: string, language: 'it' | 'en') => situationalRowName(atom, language, translate(language === 'it' ? italian : english));

/** Il titolo italiano di una riga è inglese se è il nome inglese, lo slug messo in maiuscole o l'etichetta di Foundry: il ripiego di un nome mancante */
const isEnglish = (atom: string) => [rowName(atom, 'en'), titleCase(atom.split(':').pop()!), rollOptionToggleName(atom, 'en')].includes(rowName(atom, 'it'));

/** Nome italiano uguale all'inglese per scelta: «Panache» ha la sua voce nel dizionario, il talento Suplex in italiano si chiama «Suplex» */
const SAME_BY_CHOICE = ['self:effect:panache', 'suplex'];

/**
 * Righe con lo stesso testo nelle due lingue, in attesa di un nome approvato (elenco con le fonti nel report del fix QA E1-4).
 * Alcune parole potrebbero restare così, e qualche riga mostra solo un numero. Una riga nuova in inglese, o una risolta e lasciata
 * qui, rende rosso il test.
 */
const PENDING: string[] = [];

/** Opzioni provate per ogni scelta di un talento, come per gli effetti: il tempo in più sta dentro la variabilità delle corse */
const FEAT_OPTIONS = 12;

type Sheet = [string, () => Character];

/** Una scheda per ogni fonte con regole che possono portare una riga */
function sheets(): Sheet[] {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const fighter = classes.find(c => c.name === 'Fighter')!.id;
    const base = (extra: Partial<Character>) => ({ ...createEmptyCharacter(), level: 20, ancestryId: human, classId: fighter, ...extra }) as Character;
    const canMakeRows = (rules: unknown) => Array.isArray(rules) && (rules as Array<{ predicate?: unknown; key?: string }>).some(r => r.predicate !== undefined || r.key === 'RollOption');
    const withRules = <T,>(list: T[]) => list.filter(entry => canMakeRows((entry as { rules?: unknown }).rules));
    const plain = (item: { id: string; name: string }) => ({ id: item.id, instanceId: 'x', name: item.name, bulk: 0 }) as EquippedItem;
    const used = (item: { id: string; name: string }) => ({ ...plain(item), worn: true, invested: true, wielded: { hands: 1 } }) as EquippedItem;

    // Un talento si prova senza scelte e poi una volta per ciascuna delle prime FEAT_OPTIONS opzioni di ogni sua scelta; le altre
    // scelte stanno sulla loro prima opzione, per le righe che ne chiedono due. Le opzioni oltre il limite e le altre combinazioni
    // non si provano, e nemmeno le scelte che sulla scheda di prova non offrono niente, perché chiedono armi possedute, gradi di
    // competenza, divinità o altro: Assurance, Aristocratic Arms, Bloodline Mutation, Greater e Lesser Augmentation, Mortal Herald
    // Dedication, Mortal Possibility, Psi Development, Signature Weapon, Skill Mastery, Tactical Excellence, Verdant Weapon
    const archetypes = new Map<LoadedFeat, LoadedFeat[]>();
    const featSheets = (feat: LoadedFeat): Sheet[] => {
        const traits = (feat.traits ?? []).map(String);
        const level = Math.max(1, Math.min(20, Number(feat.level) || 1));
        // Un talento d'archetipo senza la Dedizione che richiede non ha effetto: la sua scheda non porterebbe nessuna riga
        const [required] = traits.includes('archetype') && !/ dedication$/i.test(feat.name) ? getRequiredDedications(feat) : [];
        const dedication = required && getFeats().find(f => f.name === required);
        if (dedication) {
            if (!archetypes.has(dedication)) archetypes.set(dedication, []);
            archetypes.get(dedication)!.push(feat);
        }
        const withFeat = (picks?: string[], choiceMap?: Record<string, string>) => base({
            classId: classes.find(c => traits.includes(c.name.toLowerCase()))?.id ?? fighter,
            ancestryId: ancestries.find(a => traits.includes(a.name.toLowerCase()))?.id ?? human,
            feats: [...(dedication ? [{ featId: dedication.rawId || dedication.id, level: dedication.level, source: 'class' as const }] : []), {
                featId: feat.rawId || feat.id, level, source: 'class',
                ...(choiceMap ? { choiceMap } : {}),
                ...(picks ? { choices: picks, choiceMap: Object.fromEntries(parsed.map((c, i) => [`${feat.id}_${c.flag}_${i}`, picks[i]])) } : {}),
            }],
        });
        const parsed = parseFeatChoices(feat);
        // le opzioni scritte nei dati, anche quelle con una condizione; per le altre scelte, quelle che offre l'app
        const options = parsed.map(choice => (choice.options?.map(o => o.value) ?? getChoiceOptions(choice, withFeat(), {}, level)).slice(0, FEAT_OPTIONS));
        const first = options.map(list => list[0] ?? '');
        const picked = options.flatMap((list, i) => list.map(value => first.map((other, j) => (j === i ? value : other))));
        const distinct = [...new Map(picked.map(picks => [picks.join('|'), picks])).values()];
        return [
            [`talento ${feat.name}`, () => withFeat()],
            ...getRollOptionPicks(feat.rules, level).flatMap(({ flag, options }) => options.map((value): Sheet =>
                [`talento ${feat.name} [${flag}]`, () => withFeat(undefined, { [flag]: value })])),
            ...distinct.map((picks): Sheet => [`talento ${feat.name} [${picks.join(', ')}]`, () => withFeat(picks)]),
        ];
    };
    const feats: Sheet[] = withRules(getFeats()).flatMap(featSheets);
    // Un talento può offrire l'opzione e un altro usarla (Glutton for Flesh e Grave Strength).
    const combined: Sheet[] = [];
    for (const [dedication, group] of archetypes) {
        for (const provider of group) {
            const options = new Set(provider.rules?.filter(r => r.key === 'RollOption' && r.toggleable).map(r => r.option));
            if (!options.size) continue;
            for (const reader of group) {
                if (reader === provider || !reader.rules?.some(r => positivePredicateAtoms(r.predicate).some(a => options.has(a)))) continue;
                combined.push([`${provider.name} + ${reader.name}`, () => base({
                    feats: [dedication, provider, reader].map(f => ({ featId: f.rawId || f.id, level: f.level, source: 'class' })),
                })]);
            }
        }
    }
    const items: Sheet[] = withRules([...getGear(), ...getWeapons()]).map(item => [`oggetto ${item.name}`, () => base({ equipment: [used(item)] })]);
    const armors: Sheet[] = withRules(getArmor()).map(armor => [`armatura ${armor.name}`, () => {
        const character = base({ equipment: [plain(armor)] });
        return equipAndInvestArmor(character, armor, itemKey(character.equipment[0])).character;
    }]);
    const shields: Sheet[] = withRules(getShields()).map(shield => [`scudo ${shield.name}`, () => {
        const character = base({ equipment: [plain(shield)] });
        return equipShieldFromInventory(character, shield, itemKey(character.equipment[0]));
    }]);
    // un effetto con scelte si prova una volta per ogni opzione (le prime dodici di ciascuna scelta)
    const picksOf = (def: EffectDef) => {
        const picks = def.choices.flatMap(choice => choice.options.slice(0, 12).map(option => ({ [choice.flag]: option.value })));
        return picks.length ? picks : [undefined];
    };
    const effects: Sheet[] = withRules(getEffectLibrary()).flatMap(def => picksOf(def)
        .map((choices): Sheet => [`effetto ${def.name}`, () => base({ activeEffects: [createActiveEffect(def, 'e', { choices })] })]));
    // retaggi e background: tutte le combinazioni delle loro scelte, anche non fatte
    const originPicks = (kind: 'heritage' | 'background', id: string) => getOriginChoices(kind, id)
        .reduce<Array<Record<string, string>>>((sets, c) => sets.flatMap(s => [s, ...c.options.map(o => ({ ...s, [c.flag]: o.value }))]), [{}]);
    const heritages: Sheet[] = withRules(getHeritages()).flatMap(heritage => originPicks('heritage', heritage.id)
        .map((heritageChoices): Sheet => [`retaggio ${heritage.name}`, () =>
            base({ ancestryId: ancestries.find(a => foundrySlug(a.name) === heritage.ancestrySlug)?.id ?? human, heritageId: heritage.id, heritageChoices })]));
    const origins: Sheet[] = getAncestries().map(ancestry => [`stirpe ${ancestry.name}`, () => base({ ancestryId: ancestry.id })]);
    const backgrounds: Sheet[] = withRules(getBackgrounds()).flatMap(background => originPicks('background', background.id)
        .map((backgroundChoices): Sheet => [`background ${background.name}`, () => base({ classId: '', backgroundId: background.id, backgroundChoices })]));
    const classSheets: Sheet[] = classes.flatMap(cls => [undefined, ...(CLASS_SPECIALIZATIONS_BY_NAME[cls.name] ?? []).flatMap(t => t.options.map(o => o.id))]
        .map((specialization): Sheet => [`classe ${cls.name} ${specialization ?? ''}`, () => base({ classId: cls.id, ...(specialization ? { classSpecializationId: specialization } : {}) })]));
    const allies = ALLY_BUFF_CATALOG.flatMap(entry => {
        const def = getEffectById(entry.source.type === 'library' ? entry.source.effectId : allyRulesEffectId(entry.key))!;
        const fromAlly = { uid: 'other', name: entry.name, key: entry.key };
        return picksOf(def).map((choices): Sheet => [`alleato ${entry.key}`, () => base({
            activeEffects: [{ ...createActiveEffect(def, 'e', { choices, rank: entry.maxRank }), fromAlly }],
        })]);
    });
    return [...feats, ...combined, ...items, ...armors, ...shields, ...effects, ...allies, ...heritages, ...origins, ...backgrounds, ...classSheets];
}

// Follow only values that can reach a switch. A predicate, a map key or the
// arguments of an unrelated call (including the first argument of the setter) aren't switches.
// A variable counts with everything assigned, pushed or added to it, and a parameter with what
// each caller passes. Not followed: destructuring, object fields and callbacks passed as props.
function writtenAtoms(code: string): Set<string> {
    return new Set(atomsOfFiles(new Map([['example.tsx', code]])).keys());
}

/** The atoms, each with the file that names it. The files in `others` are read only if they call a function whose parameter reaches a switch. */
function atomsOfFiles(files: Map<string, string>, others = new Map<string, string>()): Map<string, string> {
    const atoms = new Map<string, string>();
    /** Per scope, the value a name starts with (none for `let x;`) or the parameter it is. */
    const bindings = new Map<ts.Node, Map<string, { value?: ts.Expression; param?: [ts.SignatureDeclaration, number] }>>();
    /** What a variable receives after its declaration, by name. */
    const received = new Map<string, { target: ts.Identifier; value: ts.Expression }[]>();
    const calls = new Map<string, ts.CallExpression[]>();
    /** `file name`: the functions each file declares. */
    const declared = new Set<string>();
    const writes: ts.Expression[] = [];
    // Predicates of feats, weapons and rolls only. If used in a write, check them anyway.
    const predicates = new Set(['KEEN_FOLLOWER_ATOM', 'DIE_FACES_ATOM', 'FIRST_INCREMENT_ATOM']);
    const activeList = (node: ts.Node) => ts.isPropertyAccessExpression(node) && node.name.text === 'activeToggles';
    const isFunction = (node: ts.Node): node is ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction =>
        ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node);
    const listOf = <K, V>(map: Map<K, V[]>, key: K) => { if (!map.has(key)) map.set(key, []); return map.get(key)!; };
    const bind = (scope: ts.Node, name: string, binding: { value?: ts.Expression; param?: [ts.SignatureDeclaration, number] }) => {
        if (!bindings.has(scope)) bindings.set(scope, new Map());
        bindings.get(scope)!.set(name, binding);
    };
    /** The name a function is called by, and the statement that would export it. */
    function nameOf(fn: ts.Node): { name: string; statement: ts.Node } | undefined {
        if (ts.isFunctionDeclaration(fn)) return fn.name && { name: fn.name.text, statement: fn };
        let holder = fn.parent;
        // useCallback(fn, deps)
        if (ts.isCallExpression(holder) && holder.arguments[0] === fn && /(^|\.)useCallback$/.test(holder.expression.getText())) holder = holder.parent;
        return ts.isVariableDeclaration(holder) && ts.isIdentifier(holder.name) ? { name: holder.name.text, statement: holder.parent.parent } : undefined;
    }
    const isExported = (statement: ts.Node) => ts.canHaveModifiers(statement)
        && !!ts.getModifiers(statement)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
    function visit(node: ts.Node) {
        if (isFunction(node)) {
            node.parameters.forEach((p, i) => { if (ts.isIdentifier(p.name)) bind(node, p.name.text, { value: p.initializer, param: [node, i] }); });
            const named = nameOf(node);
            if (named) declared.add(`${node.getSourceFile().fileName} ${named.name}`);
        }
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && ts.isVariableDeclarationList(node.parent)) {
            const holder = node.parent.parent;
            // `for (const atom of list)`: the loop is the scope, and the values are those of the list
            if (ts.isVariableStatement(holder)) bind(holder.parent, node.name.text, { value: node.initializer });
            else bind(holder, node.name.text, { value: ts.isForOfStatement(holder) ? holder.expression : node.initializer });
        }
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(node.left)) {
            listOf(received, node.left.text).push({ target: node.left, value: node.right });
        }
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) listOf(calls, node.expression.text).push(node);
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression)
            && ['push', 'unshift', 'add'].includes(node.expression.name.text)) {
            const target = node.expression.expression;
            for (const value of node.arguments) listOf(received, target.text).push({ target, value });
        }
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer
            && ts.isVariableDeclarationList(node.parent) && (node.parent.flags & ts.NodeFlags.Const)) {
            const name = node.name.text;
            if ((name.endsWith('_TOGGLE') || name.endsWith('_ATOM')) && !predicates.has(name)) writes.push(node.initializer);
            // Maps exported for use by a different file. The exemplar's reverse index
            // contains ikon names as values, and SITUATION_ATOMS contains roll predicates.
            if ((name.endsWith('_TOGGLES') || name.endsWith('_ATOMS'))
                && name !== 'EXEMPLAR_IKON_ACTION_TOGGLES' && name !== 'SITUATION_ATOMS') {
                let map = node.initializer;
                while (ts.isAsExpression(map) || ts.isSatisfiesExpression(map)) map = map.expression;
                if (ts.isObjectLiteralExpression(map) || ts.isNewExpression(map)) writes.push(map);
            }
        }
        if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
            && node.name.text === 'activeToggles') writes.push(node.initializer);
        if (ts.isShorthandPropertyAssignment(node) && node.name.text === 'activeToggles') writes.push(node.name);
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && activeList(node.left)) writes.push(node.right);
        if (ts.isCallExpression(node)) {
            const fn = node.expression;
            const name = ts.isIdentifier(fn) ? fn.text : ts.isPropertyAccessExpression(fn) ? fn.name.text : undefined;
            if (name === 'setSituationToggle' && node.arguments[1]) writes.push(node.arguments[1]);
            if (ts.isPropertyAccessExpression(fn) && activeList(fn.expression) && name === 'push') writes.push(...node.arguments);
        }
        ts.forEachChild(node, visit);
    }
    function resolve(id: ts.Identifier) {
        for (let scope: ts.Node | undefined = id.parent; scope; scope = scope.parent) {
            const binding = bindings.get(scope)?.get(id.text);
            if (binding) return binding;
        }
        return undefined;
    }
    const seen = new Set<ts.Expression>();
    /** Exported functions called by other files too. */
    const wanted = new Set<string>();
    const hits = new Map<ts.SignatureDeclaration, Set<number>>();
    function collectParameter(fn: ts.SignatureDeclaration, index: number) {
        // ['x', 'y'].reduce((c, atom) => …), list.forEach(atom => …)
        const call = fn.parent;
        if (ts.isCallExpression(call) && call.arguments[0] === (fn as ts.Node) && ts.isPropertyAccessExpression(call.expression)) {
            if (index === (call.expression.name.text === 'reduce' ? 1 : 0)) collect(call.expression.expression);
            return;
        }
        if (!hits.has(fn)) hits.set(fn, new Set());
        hits.get(fn)!.add(index);
    }
    function collectCallers(fn: ts.SignatureDeclaration, index: number) {
        const named = nameOf(fn);
        if (!named) return;
        const home = fn.getSourceFile().fileName;
        const exported = isExported(named.statement);
        if (exported) wanted.add(named.name);
        for (const call of calls.get(named.name) ?? []) {
            const file = call.getSourceFile().fileName;
            if (file !== home && (!exported || declared.has(`${file} ${named.name}`))) continue;
            if (call.arguments[index]) collect(call.arguments[index]);
        }
    }
    function collect(expr: ts.Expression): void {
        if (seen.has(expr)) return;
        seen.add(expr);
        if (ts.isStringLiteralLike(expr)) {
            if (expr.text && !expr.text.endsWith(':')) atoms.set(expr.text, expr.getSourceFile().fileName);
        } else if (ts.isIdentifier(expr)) {
            const binding = resolve(expr);
            if (!binding) return;
            if (binding.value) collect(binding.value);
            for (const { target, value } of received.get(expr.text) ?? []) if (resolve(target) === binding) collect(value);
            if (binding.param) collectParameter(...binding.param);
        } else if (ts.isConditionalExpression(expr)) {
            collect(expr.whenTrue);
            collect(expr.whenFalse);
        } else if (ts.isArrayLiteralExpression(expr)) {
            expr.elements.forEach(collect);
        } else if (ts.isObjectLiteralExpression(expr)) {
            for (const prop of expr.properties) {
                if (ts.isPropertyAssignment(prop)) collect(prop.initializer);
                if (ts.isShorthandPropertyAssignment(prop)) collect(prop.name);
                if (ts.isSpreadAssignment(prop)) collect(prop.expression);
            }
        } else if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr)
            || ts.isNonNullExpression(expr) || ts.isSpreadElement(expr) || ts.isElementAccessExpression(expr)
            || ts.isTypeAssertionExpression(expr)) {
            collect(expr.expression);
        } else if (ts.isBinaryExpression(expr) && (expr.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
            || expr.operatorToken.kind === ts.SyntaxKind.BarBarToken)) {
            collect(expr.left);
            collect(expr.right);
        } else if (ts.isCallExpression(expr) && ts.isPropertyAccessExpression(expr.expression)) {
            const method = expr.expression.name.text;
            if (['Object.values', 'Array.from'].includes(expr.expression.getText()) && expr.arguments[0]) collect(expr.arguments[0]);
            if (['get', 'concat', 'filter', 'slice'].includes(method)) collect(expr.expression.expression);
            if (method === 'concat') expr.arguments.forEach(collect);
        } else if (ts.isNewExpression(expr) && ts.isIdentifier(expr.expression) && expr.expression.text === 'Set') {
            if (expr.arguments?.[0]) collect(expr.arguments[0]);
        } else if (ts.isNewExpression(expr) && ts.isIdentifier(expr.expression) && expr.expression.text === 'Map') {
            const entries = expr.arguments?.[0];
            if (entries && ts.isArrayLiteralExpression(entries)) {
                for (const pair of entries.elements) if (ts.isArrayLiteralExpression(pair) && pair.elements[1]) collect(pair.elements[1]);
            }
        }
    }
    const unread = new Map(others);
    const read = (file: string, code: string) => visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true));
    files.forEach((code, file) => read(file, code));
    // A caller can pass its own parameter on: go on until nothing new turns up
    for (let before = -1; before !== seen.size + unread.size;) {
        before = seen.size + unread.size;
        writes.forEach(collect);
        for (const [fn, indexes] of hits) for (const index of indexes) collectCallers(fn, index);
        for (const [file, code] of unread) {
            if (![...wanted].some(name => code.includes(`${name}(`))) continue;
            unread.delete(file);
            read(file, code);
        }
    }
    return atoms;
}

it.each<[string, string[]]>([
    ['const X_TOGGLE = "x";', ['x']],
    ["const X_ATOM = 'x';", ['x']],
    ["export const X_TOGGLE: string = 'x' as const;", ['x']],
    ["setSituationToggle(c, 'x', true)", ['x']],
    ["setSituationToggle(f(a, b), 'x', true)", ['x']],
    ["const c = { activeToggles: ['x'] }", ['x']],
    ["const c = { activeToggles: on ? [...rest, 'x'] : rest }", ['x']],
    ["const c = { activeToggles:\n [\n  'x', 'y'\n ] }", ['x', 'y']],
    ["const c = { activeToggles: [...(c.activeToggles ?? []), 'x'] }", ['x']],
    ["setSituationToggle(c, on ? 'x' : 'y', true)", ['x', 'y']],
    ["const values: Record<string, string> = { first: 'x', second: 'y' }; setSituationToggle(c, values[k], true)", ['x', 'y']],
])('scritture delle spunte in %s', (code, expected) => {
    expect([...writtenAtoms(code)]).toEqual(expected);
});

it.each<[string, string[]]>([
    ["let on = rest; if (a) on = [...on, 'x']; const c = { activeToggles: on }", ['x']],
    ["let atom = 'x'; if (a) { atom = 'y'; } setSituationToggle(c, atom, true)", ['x', 'y']],
    ["let atom: string; atom = 'x'; setSituationToggle(c, atom, true); function other() { let atom = 'no'; atom = 'nor'; }", ['x']],
    ["const c = { activeToggles: rest.concat('x', ['y']) }", ['x', 'y']],
    ["const c = { activeToggles: [...new Set([...rest, 'x'])] }", ['x']],
    ["const c = { activeToggles: Array.from(new Set(rest.concat('x'))) }", ['x']],
    ["const on = new Set(c.activeToggles); on.delete('no'); on.add('x'); const d = { activeToggles: [...on] }", ['x']],
    ["const on = [...rest]; on.push('x', 'y'); const c = { activeToggles: on.filter(t => t !== 'no') }", ['x', 'y']],
    ["function put(c, atom) { return setSituationToggle(c, atom, true); } put(f('no'), 'x')", ['x']],
    ["const put = (atom, on = true) => ({ activeToggles: on ? [...rest, atom] : rest }); put('x'); put(a ? 'y' : 'z')", ['x', 'y', 'z']],
    ["['x', 'y'].reduce((c, atom) => setSituationToggle(c, atom, true), character)", ['x', 'y']],
    ["for (const atom of ['x', 'y']) c = setSituationToggle(c, atom, true)", ['x', 'y']],
])('scritture che passano da una variabile, da un insieme o da un parametro: %s', (code, expected) => {
    expect([...writtenAtoms(code)]).toEqual(expected);
});

it('segue il parametro di una funzione esportata anche nei file che la chiamano, non in chi ne ha una sua con lo stesso nome', () => {
    const files = new Map([
        ['put.ts', "export function put(c, atom) { return setSituationToggle(c, atom, true); }"],
        ['caller.ts', "import { put } from './put'; put(c, 'x');"],
        ['namesake.ts', "function put(c, atom) { log(atom); } put(c, 'no');"],
    ]);
    expect([...atomsOfFiles(files)]).toEqual([['x', 'caller.ts']]);
});

it('legge anche le mappe esportate e le Map locali, senza confondere chiavi, commenti e valori', () => {
    const code = `
        // const OLD_TOGGLE = 'old'
        export const NEW_TOGGLES = { small: 'x', big: 'y' } as const;
        const states = new Map([['first', 'a'], ['second', 'b']]);
        setSituationToggle(f('ignored', 'too'), states.get(key)!, true);
    `;
    expect([...writtenAtoms(code)]).toEqual(['x', 'y', 'a', 'b']);
});

// Guardia delle durate: opzioni parametrizzate e scritture dirette delle finestre.
// I valori composti si prendono dai cataloghi e dai setter, mai dalla tabella delle durate.
function otherSwitches(rows: Map<string, string>) {
    const writers = new Map<string, string>();
    const others = new Map<string, string>();
    function scan(dir: string) {
        for (const file of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, file.name);
            if (file.isDirectory()) {
                if (!['pf2e', '__fixtures__', 'certificazione', 'audit', 'generated'].includes(file.name)) scan(path);
            } else if (/\.tsx?$/.test(file.name) && !file.name.includes('.test.')) {
                const code = readFileSync(path, 'utf8');
                (['activeToggles', 'setSituationToggle', '_ATOM', '_TOGGLE'].some(key => code.includes(key)) ? writers : others).set(path, code);
            }
        }
    }
    scan('src');
    const atoms = atomsOfFiles(writers, others);
    const c = createEmptyCharacter();
    // The shield is derived from gear. Only two outcomes of Overdrive have
    // panel rows, but saved sheets can also carry the failure option.
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const raised = { ...c, equippedShield: shield.id, shieldState: { raised: true, currentHp: 20 } };
    for (const atom of getDerivedToggles(raised)) if (atom.startsWith('self:effect:')) atoms.set(atom, shield.name);
    for (const result of ['success', 'critical-success', 'failure']) {
        const pg = setSituationToggle(c, 'self:effect:overdrive-' + result, true);
        for (const atom of pg.activeToggles ?? []) atoms.set(atom, 'Overdrive');
    }
    // L'impennaggio genera una chiave diversa per ogni arma a distanza posseduta.
    for (const w of getWeapons().filter(hasRangeIncrement)) {
        const equipment = [
            { id: FEATHERLIGHT_FLETCHING_ID, name: 'Featherlight Fletching', bulk: 0 },
            { id: w.id, name: w.name, bulk: 0 },
        ] as EquippedItem[];
        const effects = collectSituationalEffects({ ...c, equipment });
        for (const { toggle } of groupsForPanel(effects.groups)) rows.set(toggle, `impennaggio su ${w.name}`);
    }
    const picks = [
        ...MUTAGEN_TIERS.map(t => setMutagenTier(c, t.tier)),
        ...DYNAMO_CONFIGS.map(d => setDynamoConfig(c, d.id)),
        ...[...BLOOD_MAGIC_FEAT_SLUGS, ...CLASS_SPECIALIZATIONS_BY_NAME.Sorcerer.flatMap(s => s.options.map(o => o.id))]
            .flatMap(key => [setBloodMagicChoice(c, key), setSecondBloodMagicChoice(c, key)]),
    ];
    for (const atom of [
        ...picks.flatMap(pg => pg.activeToggles ?? []),
        ...Object.values(INNATE_CONDITIONS).flat().map(i => i.stateToggle),
        ...Object.values(GRAVE_SPELL_TOGGLES), ...Object.values(IMPULSE_STANCE_TOGGLE_ATOMS),
        ...Object.values(PHYSICAL_MUTAGEN_TOGGLES), ...Object.values(ANIMAL_FEATURE_TOGGLES),
        FOURBERIE_STANCE, ...STANCE_STRIKES.map(s => s.toggle),
        ...STRIKE_TRAIT_TOGGLES.flatMap(t => [t.slug, ...(t.setsOnSpend ?? [])]),
    ]) if (atom) atoms.set(atom, 'catalogo');
    return atoms;
}

/** Le righe di una scheda; le spunte trovate si accendono per due giri */
function rowsOfSheet(build: () => Character, stored = new Set<string>()): Set<string> {
    let character = recalculateCharacter(build());
    const seen = new Set<string>();
    for (let round = 0; round < 3; round++) {
        const effects = collectSituationalEffects(character);
        for (const e of effects.unresolved) if (e.manualKey) stored.add(e.manualKey);
        const fresh = groupsForPanel(effects.groups).map(g => g.toggle).filter(atom => !seen.has(atom));
        if (fresh.length === 0) break;
        fresh.forEach(atom => seen.add(atom));
        for (const atom of fresh) {
            for (const value of setSituationToggle(character, atom, false).activeToggles ?? []) stored.add(value);
            character = setSituationToggle(character, atom, true);
            for (const value of character.activeToggles ?? []) stored.add(value);
        }
        if (round < 2) character = recalculateCharacter(character);
    }
    return seen;
}

/** Gli atomi di tutte le righe, ciascuno con una fonte che lo porta */
function everyRow() {
    const rows = new Map<string, string>();
    const switches = otherSwitches(rows);
    const failures: string[] = [];
    const all = sheets();
    for (const [source, build] of all) {
        try {
            const stored = new Set<string>();
            rowsOfSheet(build, stored).forEach(atom => { if (!rows.has(atom)) rows.set(atom, source); });
            for (const atom of stored) if (!switches.has(atom)) switches.set(atom, source);
        } catch (error) {
            failures.push(`${source}: ${String(error).slice(0, 160)}`);
        }
    }
    return { rows, switches, failures, sheetCount: all.length };
}

// La passata su tutte le schede è lunga: le due verifiche sulle righe la fanno una volta sola
let found: ReturnType<typeof everyRow> | undefined;
const allRows = () => (found ??= everyRow());

/** La condizione «solo se» dell'atomo di una riga, scritta come nell'app */
const atomContext = () => {
    const t = translate(italian);
    return { t, language: 'it' as const, entityName: (kind: Parameters<typeof resolveAtomEntityName>[0], slug: string) => resolveAtomEntityName(kind, slug, 'it', t) };
};

describe('nomi delle righe con interruttore del pannello situazionale', () => {
    it('legge anche lo scudo alzato e il fallimento di Overdrive', () => {
        const { switches } = allRows();
        expect([...switches.keys()]).toEqual(expect.arrayContaining(['self:effect:raise-a-shield', 'self:effect:overdrive-failure']));
    }, 600000);

    it('il titolo dell’impennaggio coincide con il nome dell’arma in entrambe le lingue', () => {
        const { rows } = allRows();
        const wrong: string[] = [];
        for (const weapon of getWeapons().filter(hasRangeIncrement)) {
            const atom = FEATHERLIGHT_FLETCHING_PREFIX + foundrySlug(weapon.name);
            const itName = getContentNameIt('equipment', weapon.name);
            if (!rows.has(atom) || rowName(atom, 'it') !== itName || rowName(atom, 'en') !== weapon.name) wrong.push(weapon.name);
        }
        expect(wrong).toEqual([]);
    }, 600000);

    it('ogni spunta ha una durata dichiarata', () => {
        const { rows, switches, failures } = allRows();
        expect(failures).toEqual([]);
        expect(rows.size).toBeGreaterThan(400);
        expect([...rows.keys()]).toEqual(expect.arrayContaining(['consume-power', 'withstand-the-storm', 'dodging-roll', 'deflecting-wave']));
        const atoms = new Map([...switches, ...rows]);
        expect([...atoms].filter(([atom]) => !situationalDuration(atom))).toEqual([]);
        expect(atoms.has('ghoul-fully-satiated')).toBe(true);
        expect([...atoms.keys()].some(atom => atom.startsWith(FEATHERLIGHT_FLETCHING_PREFIX))).toBe(true);
    }, 600000);

    it('ogni riga che è anche una condizione «solo se» si chiama così anche lì', () => {
        const { atoms } = collectRollConditions();
        // Un interruttore che nessuna regola di un'altra voce mostra come condizione non ha un secondo nome da allineare
        const shown = (atom: string) => [...(atoms.get(atom) ?? [])].some(source => formatRollAtoms([atom], atomContext(), source || undefined));
        const rows = [...allRows().rows.keys()].filter(shown);
        // Stesso nome in una frase diversa: la riga «Nelle Terre dei Sogni», la condizione «Terreno: Terre dei Sogni»
        const otherWording = ['terrain:dreamlands'];
        // Le maiuscole non contano («sulla sedia» / «Sedia»). Di un interruttore «oggetto – attivazione» la condizione prende apposta solo l'attivazione
        const different = rows
            .map(atom => [atom, formatRollAtom(atom, atomContext())] as const)
            .filter(([atom, text]) => !text.toLowerCase().endsWith(rowName(atom, 'it').toLowerCase()) && text !== weaponSwitchActivationName(atom, 'it'))
            .filter(([atom]) => !otherWording.includes(atom))
            .map(([atom, text]) => `${atom} | riga: ${rowName(atom, 'it')} | condizione: ${text}`);
        expect(different).toEqual([]);
        expect(rows).toEqual(expect.arrayContaining(['has-sarangay-head-gem', 'terrain:moonlight']));
    }, 600000);

    it('ogni riga ha un nome italiano, oppure è tra quelle in attesa', () => {
        const { rows, failures, sheetCount } = allRows();
        // una scheda che non si costruisce nasconderebbe le sue righe
        expect(failures).toEqual([]);
        const inEnglish = [...rows.keys()].filter(atom => isEnglish(atom));
        // Nomi come «Bola» sono identici per scelta esplicita nel dizionario dell'equipaggiamento.
        const sameWeapons = getWeapons().filter(hasRangeIncrement)
            .filter(w => getContentNameIt('equipment', w.name) === w.name)
            .map(w => FEATHERLIGHT_FLETCHING_PREFIX + foundrySlug(w.name));
        const known = [...PENDING, ...SAME_BY_CHOICE, ...sameWeapons];
        expect(inEnglish.filter(atom => !known.includes(atom)).map(atom => `${atom} | ${rowName(atom, 'it')} | ${rows.get(atom)}`)).toEqual([]);
        expect(known.filter(atom => !inEnglish.includes(atom))).toEqual([]);
        // la guardia vede davvero le righe: se non ne trovasse più, i controlli qui sopra sarebbero vuoti
        expect(sheetCount).toBeGreaterThan(5000);
        expect(rows.size - getWeapons().filter(hasRangeIncrement).length).toBeGreaterThan(400);
        expect([...rows.keys()]).toEqual(expect.arrayContaining(['terrain:moonlight', 'terrain:dreamlands', 'make-a-wish', 'near-the-ocean']));
    }, 600000);

    // Se le scelte non arrivassero alle regole, le schede con una scelta ripeterebbero quella senza: qui la scelta toglie una riga
    it('le schede dei talenti applicano davvero la scelta (Animal Swiftness)', () => {
        const swiftness = new Map(sheets().filter(([label]) => label.startsWith('talento Animal Swiftness')));
        const rowsFor = (label: string) => [...rowsOfSheet(swiftness.get(label)!)];
        // il talento del Beastkin vale nella sua forma ibrida naturale (lotto 1K), non in quella del Mutaforma
        expect(rowsFor('talento Animal Swiftness [fly]')).toContain('change-shape:natural-hybrid');
        expect(rowsFor('talento Animal Swiftness [land]')).not.toContain('change-shape:natural-hybrid');
    });

    it('un talento personalizzato aggiunto dopo la prima lettura dà il suo nome alla riga', () => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
        resetCustomPackCache();
        try {
            expect(rowName('mia-prova-di-riga', 'it')).toBe('Mia Prova Di Riga');
            upsertCustomDefinition('feats', {
                id: makeCustomId('Mia prova di riga'), name: 'Mia prova di riga', description: 'Fa una cosa.', traits: [], effects: [],
                actionType: 'passive', level: 1, timesTakable: 1, requirements: [],
            });
            expect(rowName('mia-prova-di-riga', 'it')).toBe('Mia prova di riga');
        } finally {
            vi.unstubAllGlobals();
            resetCustomPackCache();
        }
    });

    // Nomi approvati dall'utente il 2026-11-26. «terrain:ocean» e «terrain:full-moon» oggi non compaiono come righe (il primo è la
    // condizione del Violin of the Waves, il secondo sta in un effetto fuori dalla libreria): il nome c'è per quando compariranno.
    it.each([
        ['terrain:moonlight', 'Chiaro di luna'], ['terrain:full-moon', 'Luna piena'], ['terrain:ocean', "Vicino all'oceano"],
        ['terrain:dreamlands', 'Nelle Terre dei Sogni'], ['terrain:forest', 'Foresta'],
    ])('l’interruttore %s si chiama «%s»', (atom, name) => {
        expect(rowName(atom, 'it')).toBe(name);
        expect(rowName(atom, 'en')).not.toBe(name);
    });
});
