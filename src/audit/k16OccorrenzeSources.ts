/**
 * Le occorrenze delle regole e il PERSONAGGIO che possiede la fonte, solo per le strade dell'app (ascendenza, talento che concede, classe e livello,
 * scelta di classe). Una fonte che nessuna strada da' non si inventa: resta senza possessore ed e' un gruppo a se'.
 */
import { ancestries } from '../data';
import { getInventorModificationOptions, loadClassFeatures, modSlug, type ClassFeature } from '../data/classFeatures';
import { getAncestryFeatures, getArmor, getClasses, getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import type { Character } from '../types/character';
import { getReachedClassFeatures, foundrySlug } from '../utils/activeRules';
import { applyClassSpecializationSelection } from '../utils/characterSelections';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { EPITHET_LEVELS, EXEMPLAR_EPITHETS, getActiveEpithets } from '../utils/exemplarEpithets';
import { EXEMPLAR_IKONS, getActiveIkon, getSelectedIkons } from '../utils/exemplarIkons';
import { specializationGrantTag } from '../utils/specializationGrantedFeats';
import { shiftImmanence } from '../utils/exemplarSpark';
import { getFeaturePlanChoices } from '../utils/featurePlanChoices';
import { buildReference } from '../utils/__reference__/buildReference';
import type { ReferenceSpec } from '../utils/__reference__/referenceSpec';
import { withProbeWeapons, type AuditedRule } from './k16OccorrenzeLib';

const specModules = import.meta.glob('../utils/__reference__/specs/*.ts', { eager: true }) as Record<string, { default: ReferenceSpec }>;

/** Un PG-tipo per classe (il primo in ordine di file: rogue.ts prima di rogue-ruffian.ts) */
export function referenceSpecs(): Map<string, ReferenceSpec> {
    const out = new Map<string, ReferenceSpec>();
    for (const file of Object.keys(specModules).sort((a, b) => a.length - b.length || a.localeCompare(b))) {
        const spec = specModules[file].default;
        if (!out.has(spec.className)) out.set(spec.className, spec);
    }
    return out;
}

const cache = new Map<string, string>();
function reference(spec: ReferenceSpec, level: number): Character {
    const key = `${spec.id}:${level}`;
    let json = cache.get(key);
    if (!json) { json = JSON.stringify(buildReference(spec, level)); cache.set(key, json); }
    return JSON.parse(json) as Character;
}

export interface Owner {
    /** Come il personaggio possiede la fonte, per il rapporto */
    path: string;
    build: (level: number) => Character;
    /**
     * Falso per una scelta di classe che la strada generica dei privilegi (getReachedClassFeatures) non raggiunge: il personaggio ce l'ha, ma a
     * leggere le sue regole puo' essere solo codice dedicato (l'ablazione puo' essere cieca: conta il valore atteso)
     */
    reached: boolean;
    /**
     * La controprova, per i possessori nati da una scelta o da un talento: lo stesso PG SENZA. `key` identifica il PG (per la cache). Se il valore
     * atteso c'e' anche li', non dimostra niente sulla regola. I PG-tipo e le stirpi non ne hanno una
     */
    without?: { key: string; build: (level: number) => Character };
}

export interface Occurrence {
    category: 'ancestry-features' | 'class-features';
    /** Solo per i privilegi di classe: serve a controllare che il PG «senza» non possieda piu' la fonte */
    featureId?: string;
    source: string;
    sourceLevel: number;
    index: number;
    rule: AuditedRule;
    owner?: Owner;
}

// Il ricalcolo lo fa lo scatto (una volta sola per scatto)
const withExtra = (spec: ReferenceSpec, extra: Partial<Character>) => (level: number): Character =>
    withProbeWeapons({ ...reference(spec, level), ...extra });

/** La scelta di classe fatta come la fa l'app: applyClassSpecializationSelection mette anche i talenti (e le giunzioni) che la scelta concede */
const withChoice = (spec: ReferenceSpec, optionId: string) => (level: number): Character => {
    const key = `${spec.id}:${optionId}:${level}`;
    let json = cache.get(key);
    if (!json) { json = JSON.stringify(applyClassSpecializationSelection(reference(spec, level), optionId)); cache.set(key, json); }
    return withProbeWeapons(JSON.parse(json) as Character);
};

/**
 * Un personaggio con una scelta salvata in un campo proprio della classe, impostata come fa l'app. `owns` la rilegge con una funzione dell'app: se
 * fallisce l'audit si ferma (senno' un «niente» potrebbe essere solo un costruttore che non ha funzionato). `minLevel`: sotto quel livello la scelta
 * non esiste
 */
const withField = (spec: ReferenceSpec, key: string, minLevel: number, choose: (c: Character) => Character, owns: (c: Character) => boolean) => (level: number): Character => {
    const at = Math.max(level, minLevel);
    const cacheKey = `${spec.id}:${key}:${at}`;
    let json = cache.get(cacheKey);
    if (!json) {
        const chosen = choose(reference(spec, at));
        if (!owns(chosen)) throw new Error(`Scelta non posseduta: ${key} al livello ${at}`);
        json = JSON.stringify(chosen);
        cache.set(cacheKey, json);
    }
    return withProbeWeapons(JSON.parse(json) as Character);
};

/**
 * Il PG-tipo senza scelta di classe: via il campo e i talenti che la scelta ha concesso (l'etichetta e' quella di applyClassSpecializationSelection),
 * sia quelli della scelta del PG-tipo sia quelli dell'opzione provata
 */
const withoutChoice = (spec: ReferenceSpec, optionId: string): NonNullable<Owner['without']> => ({
    key: `${spec.id}:senza-scelta:${optionId}`,
    build: level => {
        const plain = reference(spec, level);
        const tags = new Set([plain.classSpecializationId, optionId].flat().filter((id): id is string => !!id).map(specializationGrantTag));
        return withProbeWeapons({ ...plain, classSpecializationId: undefined, feats: (plain.feats ?? []).filter(f => !tags.has(String(f.grantedBy))) });
    },
});

/** Il PG-tipo con alcuni campi propri tolti */
const withoutFields = (spec: ReferenceSpec, key: string, clear: (c: Character) => Character): NonNullable<Owner['without']> => ({
    key: `${spec.id}:senza:${key}`,
    build: level => withProbeWeapons(clear(reference(spec, level))),
});

const labels = { t: (key: string) => key, getName: (entity: { name: string }) => entity.name, language: 'en' as const };

/** Sceglie un valore in una casella del piano, con il setter della casella stessa */
function pickPlanBox(character: Character, id: string, value: string): Character {
    const box = getFeaturePlanChoices(character, labels).find(b => b.id === id);
    if (!box) throw new Error(`Casella del piano assente: ${id}`);
    return box.select(character, value);
}

/**
 * Le scelte che i privilegi di classe tengono in campi propri: ikon ed epiteti dell'Esemplare (caselle del piano; la scintilla con shiftImmanence,
 * come il modale), Blessed Swiftness del Campione (campo scritto dal modale: non ha una funzione). `reached` falso per ikon ed epiteti:
 * getReachedClassFeatures non li legge, quindi le loro regole puo' leggerle solo codice dedicato
 */
function fieldOwners(owners: Map<string, Owner>, specs: Map<string, ReferenceSpec>): void {
    const features = new Map(classFeatureList().map(f => [foundrySlug(f.name), f]));
    const add = (name: string, owner: Owner) => {
        const feature = features.get(foundrySlug(name));
        if (feature && !owners.has(feature.id)) owners.set(feature.id, owner);
    };
    const exemplar = specs.get('Exemplar');
    if (exemplar) {
        const without = withoutFields(exemplar, 'ikon-ed-epiteti', c => ({ ...c, exemplarIkons: undefined, exemplarEpithets: undefined }));
        for (const ikon of EXEMPLAR_IKONS) {
            add(ikon.name, {
                path: `Esemplare (ikon ${ikon.name})`, reached: false, without,
                build: withField(exemplar, `ikon:${ikon.id}`, 1,
                    c => shiftImmanence(pickPlanBox({ ...c, exemplarIkons: undefined }, 'exemplar-ikon-0', ikon.id), ikon.id),
                    c => getSelectedIkons(c).some(i => i.id === ikon.id) && getActiveIkon(c)?.id === ikon.id),
            });
        }
        for (const epithet of EXEMPLAR_EPITHETS) {
            add(epithet.name, {
                path: `Esemplare (epiteto ${epithet.name})`, reached: false, without,
                build: withField(exemplar, `epiteto:${epithet.id}`, EPITHET_LEVELS[epithet.tier],
                    c => pickPlanBox({ ...c, exemplarEpithets: undefined }, `exemplar-epithet-${epithet.tier}`, epithet.id),
                    c => getActiveEpithets(c).some(e => e.id === epithet.id)),
            });
        }
    }
    const champion = specs.get('Champion');
    if (champion) {
        add('Blessed Swiftness', {
            path: 'Campione (benedizione Blessed Swiftness)', reached: true,
            without: withoutFields(champion, 'benedizione', c => ({ ...c, championData: { ...c.championData, blessingSelections: undefined } as Character['championData'] })),
            build: withField(champion, 'benedizione:blessed-swiftness', 3,
                c => recalculateCharacter({ ...c, championData: { ...c.championData, blessingSelections: ['blessed-swiftness'] } as Character['championData'] }),
                c => getReachedClassFeatures(c).some(f => f.slug === 'blessed-swiftness')),
        });
    }
}

/** Le chiavi che l'app prende da TUTTA la cartella della stirpe (utils/activeRules, ANCESTRY_FEATURE_RULE_KEYS) */
const DEFENSIVE = new Set(['Resistance', 'Weakness', 'Immunity', 'FastHealing']);

/**
 * Il personaggio che ha il privilegio, per le strade dell'app: la stirpe che lo elenca (`featureNames`), la cartella della stirpe per le sole
 * difese, o il talento che lo concede. Un file che nessuna di queste da' (un Coboldo non ha le fauci di un privilegio che nessuna stirpe elenca)
 * resta senza possessore
 */
function ancestryOwner(feature: ReturnType<typeof getAncestryFeatures>[number]): Owner | undefined {
    const fighter = referenceSpecs().get('Fighter')!;
    const slug = foundrySlug(feature.name);
    const lists = (a: unknown) => (a as { featureNames?: string[] }).featureNames?.some(n => feature.name === n || feature.name.startsWith(`${n} (`));
    const byList = ancestries.find(a => foundrySlug(a.name) === feature.ancestrySlug && lists(a));
    const byDefence = (feature.rules ?? []).some(r => DEFENSIVE.has(String(r?.key))) ? ancestries.find(a => foundrySlug(a.name) === feature.ancestrySlug) : undefined;
    const ancestry = byList ?? byDefence;
    if (ancestry) return { path: `ascendenza ${ancestry.name}`, reached: true, build: withExtra(fighter, { ancestryId: ancestry.id }) };
    const feat = getFeats().find(f => (f.rules ?? []).some(r => r?.key === 'GrantItem' && typeof r.uuid === 'string'
        && foundrySlug(r.uuid.replace(/^Compendium\.pf2e\.ancestryfeatures\.Item\./, '')) === slug && r.uuid.includes('.ancestryfeatures.')));
    if (!feat) return undefined;
    const withFeats = (base: Character, added: Array<typeof feat>): Character => ({
        ...base, feats: [...(base.feats ?? []), ...added.map(f => ({ featId: f.rawId || f.id, level: Math.min(base.level, f.level), source: 'class', slotType: 'class' }))] as Character['feats'],
    });
    // Un talento d'archetipo vale solo con la Dedizione dei suoi prerequisiti; la controprova tiene la Dedizione e toglie il solo talento
    const dedications = getFeats().filter(f => / Dedication$/.test(f.name) && feat.prerequisites.includes(f.name));
    return {
        path: `talento ${feat.name}`,
        reached: true,
        without: withoutFields(fighter, ['talento', ...dedications.map(f => f.id)].join(':'), c => withFeats(c, dedications)),
        build: level => withProbeWeapons(withFeats(reference(fighter, level), [...dedications, feat])),
    };
}

export function ancestryOccurrences(): Occurrence[] {
    return [...getAncestryFeatures()]
        .sort((a, b) => `${a.ancestrySlug}/${a.name}`.localeCompare(`${b.ancestrySlug}/${b.name}`))
        .flatMap(feature => {
            const rules = (feature.rules ?? []) as AuditedRule[];
            if (rules.length === 0) return [];
            const owner = ancestryOwner(feature);
            return rules.map((rule, index) => ({ category: 'ancestry-features' as const, source: `${feature.ancestrySlug}/${feature.name}`, sourceLevel: Math.max(1, feature.level), index, rule, owner }));
        });
}

/** Una strada di classe dell'app: il PG-tipo di una classe, con le sue scelte oppure con una scelta di classe provata */
export interface ClassRoute {
    className: string;
    option: { id?: string; name: string };
    build: (level: number) => Character;
    without?: Owner['without'];
    /** Basta per sapere QUALI privilegi raggiunge la strada (costa poco); il PG che si prova passa da `build`, cioe' dalla funzione dell'app */
    probe: () => Character;
}

/** Tutte le strade di classe: per ogni classe il PG-tipo, poi ogni scelta di classe */
export function classRoutes(): ClassRoute[] {
    const specs = referenceSpecs();
    return [...getClasses()].sort((a, b) => a.name.localeCompare(b.name)).flatMap(cls => {
        const spec = specs.get(cls.name);
        if (!spec) return [];
        const options: Array<{ id?: string; name: string }> = [{ name: 'scelte del PG-tipo' }];
        for (const type of getSpecializationsForClass(cls.id) as unknown as Array<{ options?: Array<{ id: string; name: string }> }>) options.push(...(type.options ?? []));
        return options.map(option => ({
            className: cls.name,
            option,
            build: option.id ? withChoice(spec, option.id) : withExtra(spec, {}),
            without: option.id ? withoutChoice(spec, option.id) : undefined,
            probe: (): Character => ({ ...reference(spec, 20), ...(option.id ? { classSpecializationId: option.id } : {}) }),
        }));
    });
}

/**
 * Una modifica dell'Inventore ha effetto solo con la sua innovazione, la sua tuta e il suo prerequisito (`getActiveInventorModifications`):
 * che cosa mettere nella scheda perche' conti. Chi non e' nelle liste delle modifiche si prova senza innovazione.
 */
function modificationSetup(name: string, prerequisite?: string): { base: Partial<Character>; needed: Array<{ name: string; level: number }>; level?: number } {
    const kind = (['weapon', 'armor', 'construct'] as const).find(k => getInventorModificationOptions(k, 15).some(o => o.name === name));
    const options = kind ? getInventorModificationOptions(kind, 15) : [];
    const option = options.find(o => o.name === name);
    // Le due «… Resistance» vogliono una di certe modifiche: lo dice il predicato della lista, non il testo
    const predicated: Record<string, string> = { 'Enhanced Resistance': 'harmonic-oscillator', 'Incredible Resistance': 'dense-plating' };
    const needed: Array<{ name: string; level: number }> = [];
    for (let o = option; o;) {
        const slug: string | undefined = (o === option ? prerequisite : undefined) ?? o.requires?.[0] ?? predicated[o.name];
        o = options.find(p => modSlug(p.name) === slug);
        if (o) needed.unshift({ name: o.name, level: o.level });
    }
    const inventorClass = getClasses().find(c => c.name === 'Inventor')!;
    const innovation = kind && getSpecializationsForClass(inventorClass.id).flatMap(t => t.options).find(o => o.name.toLowerCase() === `${kind} innovation`)?.id;
    const powerSuit = option?.suit === 'power' ? getArmor().find(a => a.name === 'Power Suit')?.id : undefined;
    return { base: { classSpecializationId: innovation, ...(powerSuit ? { equippedArmor: powerSuit } : {}) }, needed, level: option?.level };
}

/** La scheda dell'Inventore con la modifica (innovazione, tuta, prerequisito) e la controprova senza; `undefined` se non la raggiunge */
function modificationOwner(spec: ReferenceSpec, feature: ClassFeature, prerequisite?: string): Owner | undefined {
    const { base, needed, level } = modificationSetup(feature.name, prerequisite);
    const extra: Partial<Character> = { ...base, inventorModifications: [...needed, { name: feature.name, level: level ?? Math.max(1, feature.level ?? 1) }] as Character['inventorModifications'] };
    if (!getReachedClassFeatures({ ...reference(spec, 20), ...extra }).some(r => r.id === feature.id)) return undefined;
    // Il confronto e' con la stessa scheda (innovazione, tuta, prerequisiti) senza la modifica. Il prerequisito sta in percorso e chiave (cache)
    const tag = prerequisite ? `${feature.id}:${prerequisite}` : feature.id;
    const without = { key: `${spec.id}:senza:modifica:${tag}`, build: withExtra(spec, { ...base, inventorModifications: needed }) };
    return { path: `Inventor (modifica ${feature.name}${prerequisite ? `, con ${prerequisite}` : ''})`, reached: true, build: withExtra(spec, extra), without };
}

/** Per ogni privilegio di classe, la prima strada dell'app che lo fa raggiungere: classe e livello, poi ogni scelta di classe */
function classOwners(): Map<string, Owner> {
    const owners = new Map<string, Owner>();
    const chosen = new Map<string, Owner>();
    const byClass: Array<{ classSlug: string; words: string[]; owner: Owner }> = [];
    const specs = referenceSpecs();
    for (const { className, option, build, without, probe } of classRoutes()) {
        for (const reached of getReachedClassFeatures(probe())) {
            if (!owners.has(reached.id)) owners.set(reached.id, { path: `${className} (${option.name})`, reached: true, build, without });
        }
        if (option.id) {
            const key = option.name.toLowerCase();
            const owner: Owner = { path: `${className} (scelta ${option.name})`, reached: false, build, without };
            for (const k of [option.id, key]) if (!chosen.has(k)) chosen.set(k, owner);
            byClass.push({ classSlug: className.toLowerCase(), words: wordsOf(option.name), owner });
        }
    }
    // Scelte di classe che la strada generica non raggiunge: possedute scegliendole (per _id, per nome, o per classe e nome dentro il nome del
    // privilegio: «Bloodline: Aberrant» e' la scelta «Aberrant» dello Stregone)
    for (const feature of classFeatureList()) {
        if (owners.has(feature.id)) continue;
        const words = wordsOf(feature.name);
        const owner = chosen.get(feature.id) ?? chosen.get(feature.name.toLowerCase())
            ?? byClass.filter(c => (feature.traits ?? []).includes(c.classSlug) && c.words.length > 0 && c.words.every(w => words.includes(w)))
                .sort((a, b) => b.words.length - a.words.length)[0]?.owner;
        if (owner) owners.set(feature.id, owner);
    }
    // Modifiche dell'Inventore: l'app le salva in `character.inventorModifications` e getChosenClassFeatures le legge da li'
    const inventor = specs.get('Inventor');
    for (const feature of inventor ? classFeatureList() : []) {
        if (owners.has(feature.id) || !(feature.traits ?? []).includes('inventor')) continue;
        const owner = modificationOwner(inventor!, feature);
        if (owner) owners.set(feature.id, owner);
    }
    // Il talento Inventore di «Peerless Inventor» lo mette la scelta dell'innovazione: il PG-tipo ha la scelta gia' scritta, quindi la si rifa'
    // con la funzione dell'app
    const peerless = classFeatureList().find(f => f.name === 'Peerless Inventor');
    const innovation = inventor ? reference(inventor, 20).classSpecializationId : undefined;
    if (!inventor || !peerless || typeof innovation !== 'string') throw new Error('PG-tipo dell\'Inventore senza innovazione');
    owners.set(peerless.id, { path: 'Inventor (innovazione del PG-tipo, applicata)', reached: true, build: withChoice(inventor, innovation), without: withoutChoice(inventor, innovation) });
    fieldOwners(owners, specs);
    // The usual probe holds five extra weapons at once. Empowerment requires
    // the reference character's longsword alone, with the amulet in the other hand.
    const thaumaturge = specs.get('Thaumaturge');
    const empowerment = classFeatureList().find(f => f.name === "Implement's Empowerment");
    if (thaumaturge && empowerment) owners.set(empowerment.id, {
        path: 'Thaumaturge (spada e amuleto)', reached: true,
        build: level => ({ ...reference(thaumaturge, level), activeToggles: ['implement-held'] }),
    });
    return owners;
}

const wordsOf = (name: string) => name.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w && !['the', 'of'].includes(w));

export function classFeatureList(): ClassFeature[] {
    const byId = new Map<string, ClassFeature>();
    for (const feature of loadClassFeatures().values()) byId.set(feature.id, feature);
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

export function classOccurrences(): Occurrence[] {
    const owners = classOwners();
    const inventor = referenceSpecs().get('Inventor');
    // Enhanced Resistance: ogni regola vale per la sua modifica di resistenza, e la scheda deve avere proprio quella
    const ownerOf = (feature: ClassFeature, rule: AuditedRule) => {
        const chosen = /enhanced-resistance:([a-z-]+)/.exec(JSON.stringify((rule as { predicate?: unknown }).predicate ?? []))?.[1];
        return (chosen && inventor ? modificationOwner(inventor, feature, chosen) : undefined) ?? owners.get(feature.id);
    };
    return classFeatureList().flatMap(feature => ((feature.rules ?? []) as unknown as AuditedRule[]).map((rule, index) => ({
        category: 'class-features' as const, featureId: feature.id, source: feature.name, sourceLevel: Math.max(1, feature.level ?? 1), index, rule, owner: ownerOf(feature, rule),
    })));
}
