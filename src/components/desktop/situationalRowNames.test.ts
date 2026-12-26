import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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
import { en as english } from '../../i18n/en';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createActiveEffect } from '../../utils/effectInstances';
import { getRequiredDedications } from '../../utils/dedicationRequirements';
import { equipShieldFromInventory } from '../../utils/defenseEquip';
import { itemKey } from '../../utils/equipmentInstance';
import { foundrySlug } from '../../utils/foundrySlug';
import { getOriginChoices } from '../../utils/originGrants';
import { collectSituationalEffects, groupsForPanel } from '../../utils/situationalEffects';
import { positivePredicateAtoms, setSituationToggle } from '../../utils/situationalToggles';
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

// Guardia delle durate: opzioni parametrizzate e scritture dirette delle finestre.
// I valori composti si prendono dai cataloghi e dai setter, mai dalla tabella delle durate.
function otherSwitches() {
    const atoms = new Map<string, string>();
    function scan(dir: string) {
        for (const file of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, file.name);
            if (file.isDirectory()) {
                if (!['pf2e', '__fixtures__', 'certificazione', 'audit', 'generated'].includes(file.name)) scan(path);
            } else if (/\.tsx?$/.test(file.name) && !file.name.includes('.test.')) {
                const code = readFileSync(path, 'utf8');
                for (const match of code.matchAll(/(?:\bconst \w+_TOGGLE\s*=|\bsetSituationToggle\([^,]+,|\bactiveToggles:\s*[^;\n]*?\[(?:\.\.\.\w+,)?)\s*['"]([\w:-]+)['"]/g)) {
                    atoms.set(match[1], path);
                }
            }
        }
    }
    scan('src');
    const c = createEmptyCharacter();
    // L'impennaggio genera una chiave diversa per ogni arma a distanza posseduta.
    for (const w of getWeapons().filter(hasRangeIncrement)) {
        const equipment = [
            { id: FEATHERLIGHT_FLETCHING_ID, name: 'Featherlight Fletching', bulk: 0 },
            { id: w.id, name: w.name, bulk: 0 },
        ] as EquippedItem[];
        const effects = collectSituationalEffects({ ...c, equipment });
        for (const { toggle } of groupsForPanel(effects.groups)) atoms.set(toggle, `impennaggio su ${w.name}`);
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
    const switches = otherSwitches();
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
        const known = [...PENDING, ...SAME_BY_CHOICE];
        expect(inEnglish.filter(atom => !known.includes(atom)).map(atom => `${atom} | ${rowName(atom, 'it')} | ${rows.get(atom)}`)).toEqual([]);
        expect(known.filter(atom => !inEnglish.includes(atom))).toEqual([]);
        // la guardia vede davvero le righe: se non ne trovasse più, i controlli qui sopra sarebbero vuoti
        expect(sheetCount).toBeGreaterThan(5000);
        expect(rows.size).toBeGreaterThan(400);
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
