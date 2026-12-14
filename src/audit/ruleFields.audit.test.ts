// Audit «campi delle regole che nessuno legge» (P1 dell'inventario di copertura, bug B739 e B740). Gira solo con `npm run audit:effects`
// (non sta in `test:guardie`: troppo lento per le guardie). Un campo nuovo nei dati, o un lettore che smette di leggerne uno, va letto oppure registrato in
// ruleFields.known.ts col motivo; una voce che non serve più va tolta (cricchetto). Il riepilogo per categoria va in $AUDIT_OUT/rule-fields.json.
import { describe, it, expect, vi, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { data } from '../data/generated/pf2e-data.generated.js';
import { getAncestryFeatures, getFeats, getHeritages, getAncestries, getBackgrounds, getClasses, getGear, getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { getAuraDefaultOnToggles } from '../utils/auraDefaultOn';
import { camelFlag } from '../utils/itemRuleChoices';
import { getActiveRules } from '../utils/activeRules';
import { getCharacterActions } from '../utils/characterActions';
import { pickedActionDamageType } from '../utils/featInlineDamage';
import { getCryHavoc } from '../utils/cryHavoc';
import { loadClassFeatures } from '../data/classFeatures';
import { getTactics } from '../data/tactics';
import { createEmptyCharacter, type Character } from '../types';
import { getItemDefaultOnToggles } from '../utils/itemToggleStats';
import { collectRuleOccurrences, isPartiallyReadRule, itemsWithStrike, type CoverageItem, type RuleClassification, type RuleOccurrence } from './ruleCoverage';
import coverageJson from './ruleCoverage.json';
import {
    changedCases, countCases, defaultOnNotApplied, defaultOnToggleOccurrences, forcedSpeedSources, proofHolds, ratchet, readCandidates, scanRuleFields,
    unprovableKeys, unreadKeys, whereFiles, type DefaultOnToggle, type FieldPair, type SourceFile,
} from './ruleFieldsLib';
import { DEFAULT_ON_KNOWN, FORCED_SPEED_SOURCES, KNOWN_CASES, PARTIAL_READERS, PRESENTATION_FIELDS, READ_PROOFS, UNPROVABLE_FIELDS, UNREAD_FIELDS } from './ruleFields.known';

const CLASSIFICATION = coverageJson as unknown as RuleClassification;
const OUT = process.env.AUDIT_OUT ?? path.resolve('audit-out');

/** Le regole come le vede l'app (errata e regole aggiunte comprese): la stessa raccolta dell'audit K16 */
function loadRuleItems(): CoverageItem[] {
    const items: CoverageItem[] = [];
    type Loaded = { id: string; name: string; level?: number; rules?: unknown };
    const loaded: Array<[string, Loaded[]]> = [
        ['feats', getFeats() as unknown as Loaded[]], ['heritages', getHeritages() as unknown as Loaded[]],
        ['ancestries', getAncestries() as unknown as Loaded[]], ['backgrounds', getBackgrounds() as unknown as Loaded[]],
        ['equipment', [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as unknown as Loaded[]],
    ];
    for (const [category, list] of loaded) for (const x of list) items.push({ category, name: x.name, id: x.id, level: x.level, rules: x.rules });
    const fromLoader = new Set(loaded.map(([c]) => c));
    for (const [category, mods] of Object.entries(data as Record<string, Record<string, { default?: unknown }>>)) {
        if (!mods || typeof mods !== 'object' || fromLoader.has(category) || category === 'class-features' || category === 'deities') continue;
        for (const m of Object.values(mods)) {
            const raw = (m.default ?? m) as { _id?: string; name?: string; system?: { level?: { value?: number }; rules?: unknown } };
            items.push({ category, name: raw.name ?? '?', id: raw._id, level: raw.system?.level?.value, rules: raw.system?.rules });
        }
    }
    const seen = new Set<string>();
    for (const f of loadClassFeatures().values()) {
        if (seen.has(f.id)) continue;
        seen.add(f.id);
        items.push({ category: 'classfeature', name: f.name, id: f.id, level: f.level, rules: f.rules });
    }
    for (const f of getAncestryFeatures()) items.push({ category: 'ancestryfeatures', name: f.name, level: f.level, rules: f.rules });
    return items;
}

/** I sorgenti dell'app che possono leggere una regola (niente test, audit, dati Foundry, file generati e dizionari) */
function loadSources(dir = 'src', out: SourceFile[] = []): SourceFile[] {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const child = `${dir}/${e.name}`;
        if (e.isDirectory()) { if (!/^src\/(audit|data\/(pf2e|generated|module|scripts|util|i18n)|i18n)$/.test(child)) loadSources(child, out); }
        else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$|\.d\.ts$/.test(e.name)) out.push({ file: child, text: fs.readFileSync(child, 'utf8') });
    }
    return out;
}

/** I valori di partenza fuori dalle spunte degli oggetti (lotto 3D-fix), provati su una scheda che porta la fonte */
function startsOnOutsideItems(toggle: DefaultOnToggle): boolean {
    const base = { ...createEmptyCharacter(), level: 20 } as Character;
    // aure continue (auraDefaultOn.ts): la classe o il talento che le dà
    const feat = getFeats().find(f => f.name === toggle.item);
    const cls = getClasses().find(c => `${c.name}'s Aura` === toggle.item || `${c.name}'s Banner` === toggle.item);
    if (toggle.category === 'classfeature' && cls) return getAuraDefaultOnToggles({ ...base, classId: cls.id }, 'off:').includes(toggle.option);
    if (toggle.category === 'feats' && feat) {
        const owned = { ...base, feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'bonus' }] } as Character;
        if (getAuraDefaultOnToggles(owned, 'off:').includes(toggle.option)) return true;
        // Versatile Mutation: la scelta fatta arriva al tiro di Spit Ambient Magic (featInlineDamage.ts)
        if (toggle.option === 'versatile-mutation-damage') {
            const picked = { ...owned, feats: [{ ...owned.feats[0], level: 8, choiceMap: { versatileMutationDamage: 'slashing' } }] } as Character;
            return pickedActionDamageType(picked, 'Spit Ambient Magic') === 'slashing';
        }
    }
    // Cry Havoc!: il Comandante ha la riga dell'azione (sotto cui sta la carta) e il numero di partecipanti parte dalla sotto-opzione dei dati
    if (toggle.source !== 'actions/Cry Havoc!|cry-havoc') return false;
    const havoc = getTactics().find(x => x.name === 'Cry Havoc!')!.id; // only a prepared tactic is listed among the actions
    const commander = { ...base, classId: getClasses().find(c => c.name === 'Commander')!.id, tactics: { known: [havoc], prepared: [havoc] } } as Character;
    const start = occurrences.find(o => o.key === 'RollOption' && o.item === toggle.item && o.rule.option === toggle.option)?.rule.selection;
    return getCharacterActions(commander, 'en').some(a => a.name === toggle.item) && String(getCryHavoc(commander).squadmates) === start;
}

/** Per gli oggetti l'app accende di partenza ciò che `getItemDefaultOnToggles` restituisce con l'oggetto addosso, o la scelta di partenza (`selection`) */
function itemIsOnByDefault(toggle: DefaultOnToggle, defaultOn: (c: Character) => Set<string>): boolean {
    if (toggle.category !== 'equipment') return startsOnOutsideItems(toggle);
    // la scelta di partenza di un oggetto: letta dalle regole attive di una scheda che lo porta, senza scelte salvate
    const carried = [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].find(x => x.name === toggle.item);
    if (carried) {
        const holder = { ...createEmptyCharacter(), level: 20, equipment: [{ id: carried.id, instanceId: 'x', name: toggle.item, bulk: 0, quantity: 1, invested: true, worn: true, wielded: { hands: 1 } }] } as unknown as Character;
        if (getActiveRules(holder).some(r => r.source.name === toggle.item && (r.selections as Record<string, unknown> | undefined)?.[camelFlag(toggle.option)] !== undefined)) return true;
    }
    const entry = (id: string, extra: object) => ({ id, instanceId: 'x', name: toggle.item, bulk: 0, quantity: 1, invested: true, worn: true, ...extra });
    const gear = getGear().find(g => g.name === toggle.item);
    const weapon = getWeapons().find(w => w.name === toggle.item);
    const armor = getArmor().find(a => a.name === toggle.item);
    const shield = getShields().find(s => s.name === toggle.item);
    const sheets: Array<Partial<Character>> = [
        ...(gear ? [{ equipment: [entry(gear.id, {})] }] : []),
        ...(weapon ? [{ equipment: [entry(weapon.id, { wielded: { hands: 1 } })] }] : []),
        ...(armor ? [{ equipment: [entry(armor.id, {})], equippedArmor: armor.id }] : []),
        ...(shield ? [{ equipment: [entry(shield.id, { wielded: { hands: 1 } })], equippedShield: shield.id }] : []),
    ] as Array<Partial<Character>>;
    return sheets.some(extra => defaultOn({ ...createEmptyCharacter(), level: 20, ...extra } as Character).has(toggle.option));
}

const notApplied = () => defaultOnNotApplied(defaultOnToggleOccurrences(occurrences), t => itemIsOnByDefault(t, getItemDefaultOnToggles));
const cases = () => countCases(pairs, PRESENTATION_FIELDS, occurrences, notApplied());

const show = (p: FieldPair) => `${p.type}.${p.field} ×${p.count} (${Object.entries(p.categories).map(([c, n]) => `${c} ${n}`).join(', ')})`;

let occurrences: RuleOccurrence[];
let sources: SourceFile[];
let pairs: FieldPair[];
let partiallyRead: (o: RuleOccurrence) => boolean;
/** Lo scanner come lo usa il controllo vero, su occorrenze o sorgenti anche alterati */
const scan = (occ: readonly RuleOccurrence[], src: readonly SourceFile[] = sources) => scanRuleFields(occ, src, CLASSIFICATION, partiallyRead, READ_PROOFS, PARTIAL_READERS);
beforeAll(() => {
    for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation(() => {});
    occurrences = collectRuleOccurrences(loadRuleItems());
    sources = loadSources();
    const withStrike = itemsWithStrike(occurrences);
    partiallyRead = o => isPartiallyReadRule(o, withStrike);
    pairs = scan(occurrences);
    vi.restoreAllMocks();
}, 180_000);

describe('campi delle regole che nessuno legge (dati reali)', () => {
    it('il campione è sensato', () => {
        expect(occurrences.length).toBeGreaterThan(12_000);
        expect(pairs.length).toBeGreaterThan(250);
        expect(pairs.filter(p => p.status === 'letto').length).toBeGreaterThan(80);
        const summary = {
            pairs: pairs.length,
            byScope: Object.fromEntries(['letta', 'solo lettore dedicato', 'tipo non gestito', 'categoria non letta'].map(s => [s, pairs.filter(p => p.scope === s).length])),
            byStatusRead: Object.fromEntries(['letto', 'non dimostrabile', 'non letto'].map(s => [s, pairs.filter(p => p.scope === 'letta' && p.status === s).length])),
            unread: pairs.filter(p => p.scope === 'letta' && p.status === 'non letto'),
            outsideRatchet: pairs.filter(p => p.scope !== 'letta' && p.status === 'non letto'),
            // il convertitore dei dati conta come lettore: qui le coppie la cui unica prova è lui (limite da guardare a mano)
            provenOnlyByLoader: pairs.filter(p => p.scope === 'letta' && p.readers.length > 0 && p.readers.every(f => f.endsWith('/pf2e-loader.ts'))).map(show),
            forcedSpeedSources: forcedSpeedSources(occurrences),
            defaultOnNotApplied: notApplied(),
            cases: cases(),
            // per rileggere a mano: ogni coppia «letto» con i file che la provano (e la riga), e per le non lette dove il nome compare comunque
            read: pairs.filter(p => p.scope === 'letta' && p.status === 'letto')
                .map(p => ({ pair: `${p.type}.${p.field}`, provingFiles: p.readers.length, typeReaders: p.typeReaders, fewestShared: Math.min(...p.evidence.map(e => e.shared)), evidence: p.evidence.map(e => `${e.file}:${e.line} (${e.how}; contesto di ${e.shared} tipi) ${e.text}`) })),
            candidates: Object.fromEntries(pairs.filter(p => p.scope === 'letta' && p.status === 'non letto' && !(p.field in PRESENTATION_FIELDS))
                .map(p => [`${p.type}.${p.field}`, readCandidates(p.field, sources, new Set(Object.keys(CLASSIFICATION.types)))])),
            unprovable: unprovableKeys(pairs),
        };
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, 'rule-fields.json'), JSON.stringify(summary, null, 1));
        console.log(`[campi regole] coppie ${summary.pairs}; ${JSON.stringify(summary.byScope)}; nel cricchetto: ${JSON.stringify(summary.byStatusRead)}`);
    });

    it('ogni campo non letto è registrato in UNREAD_FIELDS col motivo (e nessuna voce è vecchia)', () => {
        const { unregistered, stale } = ratchet(unreadKeys(pairs, PRESENTATION_FIELDS), UNREAD_FIELDS);
        expect(unregistered.map(k => show(pairs.find(p => `${p.type}.${p.field}` === k)!)), 'campi nei dati che nessun lettore del tipo nomina: leggili o registrali in ruleFields.known.ts').toEqual([]);
        expect(stale, 'voci di UNREAD_FIELDS ora lette (o sparite dai dati): toglile').toEqual([]);
    });

    it('le coppie «non dimostrabile» sono quelle elencate: una nuova è rossa, una sparita va tolta', () => {
        const { unregistered, stale } = ratchet(unprovableKeys(pairs), Object.fromEntries(UNPROVABLE_FIELDS.map(k => [k, ''])));
        expect(unregistered, 'campi dal nome comune non ancora in UNPROVABLE_FIELDS: guarda il lettore e aggiungili').toEqual([]);
        expect(stale, 'voci di UNPROVABLE_FIELDS ora in un altro stato (o sparite): toglile').toEqual([]);
    });

    it('ogni prova dichiarata regge (il codice sta nel file) e serve ancora', () => {
        const broken = Object.entries(READ_PROOFS).flatMap(([key, proofs]) => proofs.filter(p => !proofHolds(p, sources)).map(p => `${key}: manca in ${p.file} «${p.code}»`));
        expect(broken, 'il lettore è cambiato: controlla che legga ancora il campo').toEqual([]);
        // una riga gemella terrebbe in piedi la prova anche quando sparisce quella giusta
        const twins = Object.entries(READ_PROOFS).flatMap(([key, proofs]) => proofs.filter(p => sources.find(s => s.file === p.file)!.text.split(p.code).length > 2).map(p => `${key}: più volte in ${p.file} «${p.code}»`));
        expect(twins, 'allunga il codice della prova finché compare una volta sola').toEqual([]);
        const without = new Map(scanRuleFields(occurrences, sources, CLASSIFICATION, partiallyRead).map(p => [`${p.type}.${p.field}`, p.status]));
        expect(Object.keys(READ_PROOFS).filter(k => without.get(k) !== 'non letto'), 'prove di coppie già dimostrate dal testo, o sparite dai dati: toglile').toEqual([]);
        for (const [key, proofs] of Object.entries(READ_PROOFS)) for (const p of proofs) expect(p.why.length, key).toBeGreaterThan(5);
    });

    it('ogni lettore parziale ha la coppia fra i non letti, col file nel motivo, e la sua riga sta ancora (una sola volta) nel file', () => {
        for (const [key, partial] of Object.entries(PARTIAL_READERS)) {
            expect(UNREAD_FIELDS[key], key).toContain(partial.file.replace(/^.*\//, ''));
            expect(sources.find(s => s.file === partial.file)?.text.split(partial.code).length, `${key}: «${partial.code}» in ${partial.file}`).toBe(2);
            expect(READ_PROOFS[key], `${key}: o prova o lettore parziale`).toBeUndefined();
        }
    });

    it('ogni tipo gestito o parziale presente in una categoria letta ha `where`: senza, sarebbe lettore ogni file che lo nomina', () => {
        const missing = [...new Set(pairs.filter(p => p.scope === 'letta').map(p => p.type))]
            .filter(type => ['handled', 'partial'].includes(CLASSIFICATION.types[type]?.status ?? '') && !(CLASSIFICATION.types[type] as { where?: string[] }).where?.length);
        expect(missing, 'scrivi in `where` di ruleCoverage.json i file che gestiscono il tipo').toEqual([]);
    });

    it('ogni file scritto in `where` di ruleCoverage.json esiste: sono i soli lettori di quel tipo', () => {
        const have = new Set(sources.map(s => s.file));
        const missing = Object.entries(CLASSIFICATION.types).flatMap(([type, c]) => whereFiles((c as { where?: string[] }).where ?? [])
            .filter(f => !have.has(f) && !f.startsWith('src/audit/')).map(f => `${type}: ${f}`));
        expect(missing).toEqual([]);
    });

    it('ogni campo di sola presentazione elencato serve ancora', () => {
        const unreadFields = new Set(pairs.filter(p => p.scope === 'letta' && p.status === 'non letto').map(p => p.field));
        expect(Object.keys(PRESENTATION_FIELDS).filter(f => !unreadFields.has(f))).toEqual([]);
    });

    it('ogni motivo è scritto: «eccezione: …» oppure «da verificare (alta|media|bassa): …»', () => {
        for (const [key, why] of Object.entries({ ...UNREAD_FIELDS, ...DEFAULT_ON_KNOWN })) expect(why, key).toMatch(/^(eccezione: .{10,}|da verificare \((alta|media|bassa)\): .{10,})$/);
    });

    it('ogni riga nota ha il suo numero di casi, e il numero è quello: un caso nuovo con la stessa forma è rosso', () => {
        const rows = [UNREAD_FIELDS, PRESENTATION_FIELDS, FORCED_SPEED_SOURCES, DEFAULT_ON_KNOWN].flatMap(list => Object.keys(list));
        expect(Object.keys(KNOWN_CASES).sort(), 'ogni riga degli elenchi ha il suo numero di casi, e viceversa').toEqual([...rows].sort());
        expect(changedCases(cases(), KNOWN_CASES), 'casi cambiati: di più = difetto nuovo sotto una riga nota; di meno = aggiorna KNOWN_CASES').toEqual([]);
    });

    it('le Velocità forzate (`force`: sostituiscono quella del personaggio) sono solo quelle dichiarate', () => {
        expect(forcedSpeedSources(occurrences)).toEqual(Object.keys(FORCED_SPEED_SOURCES).sort());
    });

    it('le spunte con `value: true` sono accese di partenza, o registrate col motivo', () => {
        const toggles = defaultOnToggleOccurrences(occurrences);
        expect(toggles.length).toBeGreaterThan(20);
        const { unregistered, stale } = ratchet(defaultOnNotApplied(toggles, t => itemIsOnByDefault(t, getItemDefaultOnToggles)), DEFAULT_ON_KNOWN);
        expect(unregistered, 'spunte che i dati vogliono accese e l\'app tiene spente: accendile o registrale').toEqual([]);
        expect(stale, 'voci di DEFAULT_ON_KNOWN ora accese (o sparite): toglile').toEqual([]);
    });
});

describe('campi delle regole: un caso in più sotto una riga nota è rosso', () => {
    /** Una regola in più, uguale a una già contata (stessa forma, quindi nessuna riga nuova) */
    const oneMore = (pick: (o: RuleOccurrence) => boolean): string[] => {
        const model = occurrences.find(pick)!;
        const more = [...occurrences, { ...model, index: 999 }];
        const grown = scan(more);
        return changedCases(countCases(grown, PRESENTATION_FIELDS, more, notApplied()), KNOWN_CASES);
    };
    const readRow = (key: string) => (o: RuleOccurrence) => {
        const [type, field] = [key.slice(0, key.indexOf('.')), key.slice(key.indexOf('.') + 1)];
        return o.key === type && field in o.rule && (CLASSIFICATION.sources[o.category] ?? 'read') === 'read';
    };

    it('campo non letto: una regola in più', () => {
        const key = Object.keys(UNREAD_FIELDS)[0];
        expect(oneMore(readRow(key)).some(line => line.startsWith(`${key}: ${KNOWN_CASES[key] + 1} casi`))).toBe(true);
    });

    it.each(Object.keys(PARTIAL_READERS))('coppia letta per un uso solo: una regola in più con %s', key => {
        expect(oneMore(readRow(key)).some(line => line.startsWith(`${key}: ${KNOWN_CASES[key] + 1} casi`))).toBe(true);
    });

    it('campo di sola presentazione: una regola in più', () => {
        const field = Object.keys(PRESENTATION_FIELDS)[0];
        const pair = pairs.find(p => p.field === field && p.scope === 'letta' && p.status === 'non letto')!;
        expect(oneMore(readRow(`${pair.type}.${field}`)).some(line => line.startsWith(`${field}: ${KNOWN_CASES[field] + 1} casi`))).toBe(true);
    });

    it('Velocità forzata: una regola in più nella stessa fonte dichiarata (nessuna fonte nuova)', () => {
        const source = Object.keys(FORCED_SPEED_SOURCES)[0];
        const found = oneMore(o => o.key === 'BaseSpeed' && o.rule.force === true && `${o.category}/${o.item}` === source);
        expect(found.some(line => line.startsWith(`${source}: ${KNOWN_CASES[source] + 1} casi`))).toBe(true);
    });

    it('spunta accesa nei dati e spenta nell\'app: una regola in più', () => {
        const source = Object.keys(DEFAULT_ON_KNOWN)[0];
        const found = oneMore(o => o.key === 'RollOption' && `${o.category}/${o.item}|${String(o.rule.option)}` === source && o.rule.value === true);
        expect(found.some(line => line.startsWith(`${source}: ${KNOWN_CASES[source] + 1} casi`))).toBe(true);
    });
});

/* Prova che l'audit vede i bug storici. Non rimette indietro il codice dell'app: gli passa il lettore, le regole o la funzione com'erano prima. */
describe('campi delle regole: B739 e B740 reintrodotti risultano rossi', () => {
    it('B739: il calcolo delle Velocità non legge più `force`', () => {
        const without = sources.map(s => (s.file === 'src/utils/recalcMovementSenses.ts' ? { ...s, text: s.text.replace(/\.force\b/g, '.altro') } : s));
        expect(without.some((s, i) => s.text !== sources[i].text), 'il lettore nomina `force`').toBe(true);
        expect(unreadKeys(pairs, PRESENTATION_FIELDS), 'coi sorgenti veri `force` è letto').not.toContain('BaseSpeed.force');
        const found = unreadKeys(scan(occurrences, without), PRESENTATION_FIELDS);
        expect(ratchet(found, UNREAD_FIELDS).unregistered).toContain('BaseSpeed.force');
    });

    // `recalcMovementSenses.ts` è fra i lettori di FlatModifier e legge `ar.rule.force` solo per BaseSpeed: una FlatModifier con `force`
    // non la legge nessuno
    it('B739 su FlatModifier: un campo letto solo per un altro tipo, nello stesso file, non conta', () => {
        const fake: RuleOccurrence = { category: 'feats', item: 'Prova', id: 'prova', key: 'FlatModifier', index: 0, rule: { key: 'FlatModifier', selector: 'speed', force: true } };
        const found = unreadKeys(scan([...occurrences, fake]), PRESENTATION_FIELDS);
        expect(found).toContain('FlatModifier.force');
    });

    const CHAIRS = ['Land-delver\'s Chair', 'Supramarine Chair'];

    it('B740: le due sedie tornano con `force` (senza l\'errata)', () => {
        const raw = Object.values((data as Record<string, Record<string, { default?: unknown }>>).equipment)
            .map(m => (m.default ?? m) as { name: string; system: { rules: unknown } }).filter(x => CHAIRS.includes(x.name));
        expect(raw).toHaveLength(2);
        const unfixed = [...occurrences.filter(o => !(o.category === 'equipment' && CHAIRS.includes(o.item))),
            ...collectRuleOccurrences(raw.map(x => ({ category: 'equipment', name: x.name, rules: x.system.rules })))];
        expect(forcedSpeedSources(unfixed).filter(s => !(s in FORCED_SPEED_SOURCES))).toEqual(CHAIRS.map(c => `equipment/${c}`).sort());
    });

    it('B740: la spunta delle sedie non più accesa di partenza', () => {
        // la funzione com'era prima: solo le spunte che cambiano i numeri dell'oggetto
        const withoutChairs = (c: Character) => new Set([...getItemDefaultOnToggles(c)].filter(atom => atom !== 'in-the-chair'));
        const found = defaultOnNotApplied(defaultOnToggleOccurrences(occurrences), t => itemIsOnByDefault(t, withoutChairs));
        expect(ratchet(found, DEFAULT_ON_KNOWN).unregistered).toEqual(CHAIRS.map(c => `equipment/${c}|in-the-chair`).sort());
    });
});
