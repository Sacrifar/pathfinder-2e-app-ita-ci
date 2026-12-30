// Inventario della copertura: quali dati, regole, schermate e bug del registro hanno oggi un controllo automatico.
//
//   node scripts/audit/inventario-copertura.mjs            scrive docs/audit/INVENTARIO-COPERTURA.md
//   node scripts/audit/inventario-copertura.mjs --stampa   solo il riepilogo, non scrive
//
// Sola lettura (a parte il file di uscita), nessuna rete. Serve `npm run generate:pf2e-data` (legge il blob generato).
// Uscita deterministica: niente date, righe ordinate, fine riga LF.
// Tutto ciò che è un giudizio (zone, quali controlli sono «della stessa specie» di una classe di bug, getter di una categoria)
// sta nelle mappe qui sotto: lo script fallisce se una mappa nomina un file che non c'è, e `build().problems` elenca ciò che
// non è mappato (categoria nuova, tipo di regola non classificato, area o classe del registro fuori legenda).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGO } from '../qa/lingua-layout-schermate.mjs';

const ROOT = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const OUT = 'docs/audit/INVENTARIO-COPERTURA.md';
const abs = rel => join(ROOT, rel);
const read = rel => readFileSync(abs(rel), 'utf8').replace(/\r\n/g, '\n');
const readJson = rel => JSON.parse(read(rel));
/** I moduli generati sono `… JSON.parse("<stringa>");`: si leggono come testo (sotto Vite l'`import()` di un percorso con spazi non va) */
function readGenerated(rel) {
    const text = readFileSync(abs(rel), 'utf8');
    return JSON.parse(JSON.parse(text.slice(text.indexOf('JSON.parse(') + 'JSON.parse('.length, text.lastIndexOf(');'))));
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const uniq = list => [...new Set(list)].sort(cmp);
const short = f => f.replace(/^src\//, '').replace(/\.(audit\.)?test\.tsx?$/, (m, a) => (a ? '.audit' : ''));

function walk(rel, filter, out = []) {
    for (const e of readdirSync(abs(rel), { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const child = `${rel}/${e.name}`;
        if (e.isDirectory()) { if (child !== 'src/data/pf2e' && child !== 'src/data/generated') walk(child, filter, out); }
        else if (filter(child)) out.push(child);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Mappe dichiarate (i giudizi dell'inventario)
// ---------------------------------------------------------------------------

/** Categoria del blob o cartella di dati -> funzioni con cui un test la percorre tutta */
const CATEGORY_GETTERS = {
    equipment: ['getGear', 'getWeapons', 'getArmor', 'getShields'], actions: ['getActions'], spells: ['getSpells'], feats: ['getFeats'],
    conditions: ['getConditions'], ancestries: ['getAncestries', 'ancestries'], heritages: ['getHeritages', 'heritages'], classes: ['getClasses', 'classes'],
    backgrounds: ['getBackgrounds', 'backgrounds'], 'class-features': ['loadClassFeatures', 'getClassFeatureFiles'], deities: ['getDeities'],
    effects: ['getEffectLibrary'], battleForms: ['getBattleForms', 'getBattleFormEffects'], auraEffects: ['getAuraEffects'],
    'ancestry-features': ['getAncestryFeatures'], 'creature-index': ['creatureIndex', 'CREATURE_INDEX', 'loadCreatureIndex'],
    'familiar-abilities': ['getFamiliarCatalog', 'getFamiliarAbilities'], criticaldeck: ['getDeckCard'],
};

/** Nome della categoria in `ruleCoverage.json` -> `sources` */
const RULE_SOURCE_NAME = { 'class-features': 'classfeature', 'ancestry-features': 'ancestryfeatures' };

/** Test che percorrono una famiglia intera di file di traduzioni (letto nei test: cartelle, glob o librerie, non il nome del file) */
const I18N_SCANS = [
    { file: 'src/i18n/glossarioVietati.test.ts', covers: /\.it\.json$/ },
    { file: 'src/i18n/tipoDannoIncollatoIt.test.ts', covers: /\.it\.json$|^creatures-/ },
    { file: 'src/i18n/distanzeInMetriIt.test.ts', covers: /^(actions|backgrounds|conditions|equipment|equipment-combat|feats|spells)\.it\.json$/ },
    { file: 'src/data/i18n/nomiDuplicati.test.ts', covers: /^(actions|backgrounds|conditions|equipment|equipment-combat|feats|spells)\.it\.json$/ },
];

/** Controlli «di una specie»: quali bug del registro (classe, area, parole nella riga) potrebbero vedere. `strength`: diretto = guarda
 *  proprio quel tipo di difetto su tutta la base; parziale = solo una parte (ambito scritto). `since` = [data del primo, data dell'ultimo] dei file del
 *  controllo, dal commit che li ha creati (`git log --diff-filter=A --follow --format=%as -- <file>`, letto una volta). */
const CONTROLS = [
    { id: 'testi-it', name: 'scansioni dei testi italiani (parità, glossario, inglese, nomi duplicati, unità, markup)', strength: 'parziale', classes: ['traduzione'], since: ['2026-11-09', '2026-11-24'],
        scope: 'dizionario, JSON delle traduzioni e letterali nel codice; non ciò che si compone a schermo',
        files: ['src/i18n/i18nParity.test.ts', 'src/i18n/glossarioVietati.test.ts', 'src/i18n/scansioneIt.test.ts', 'src/i18n/itDictionaryEnglishScan.test.ts', 'src/data/i18n/nomiDuplicati.test.ts', 'src/utils/localizedEntityTextScan.test.ts', 'src/utils/jsxEnglishCallsScan.test.ts', 'src/utils/italianLiteralPropsScan.test.ts', 'src/utils/descriptionResidualMarkupScan.test.ts'] },
    { id: 'righe-pannello-it', name: 'nomi italiani delle righe del pannello situazionale', strength: 'diretto', classes: ['traduzione'], areas: ['buff', 'talenti', 'traduzioni'], match: /pannello|situazional|interruttore|spunta/i, since: ['2026-11-26', '2026-11-27'],
        scope: 'solo le righe con interruttore', files: ['src/components/desktop/situationalRowNames.test.ts', 'src/components/desktop/backgroundToggleNames.test.tsx'] },
    { id: 'k16', name: 'K16 copertura delle regole Foundry', strength: 'parziale', classes: ['regola-sbagliata', 'calcolato-non-mostrato', 'interazione-sistemi'], match: /FlatModifier|RollOption|Strike|DamageDice|ChoiceSet|GrantItem|ItemAlteration|regol[ae] Foundry|rule element/i, since: ['2026-11-16', '2026-11-16'],
        scope: 'vede una regola che nessuno legge; non una regola letta male', files: ['src/audit/ruleCoverage.audit.test.ts'] },
    { id: 'scelte-testo', name: 'scelte nel testo senza ChoiceSet', strength: 'parziale', classes: ['testo-non-regole'], match: /scelta|scegli|choose/i, since: ['2026-11-13', '2026-11-13'],
        scope: 'solo le scelte; durata, frequenza e condizioni scritte nel testo no', files: ['src/audit/textchoices.audit.test.ts'] },
    { id: 'prerequisiti', name: 'prerequisiti dei talenti (ratchet)', strength: 'diretto', classes: ['prerequisiti'], since: ['2026-11-13', '2026-11-13'],
        scope: 'prerequisiti di testo non riconosciuti', files: ['src/audit/prerequisites.audit.test.ts'] },
    { id: 'spunte', name: 'spunte e sotto-opzioni nel pannello', strength: 'parziale', classes: ['suboptions-ui'], since: ['2026-11-13', '2026-11-18'],
        scope: 'che la spunta o la scelta esista, non che ogni opzione cambi qualcosa', files: ['src/utils/situationalToggleCoverage.audit.test.ts', 'src/audit/suboptions.audit.test.ts'] },
    { id: 'id-slug', name: 'integrità di id e slug scritti a mano', strength: 'diretto', classes: ['id-slug'], since: ['2026-11-06', '2026-11-19'],
        scope: 'costanti, rilevatori e registri di talenti', files: ['src/audit/featSlugOnly.audit.test.ts', 'src/audit/featSlugUnknown.audit.test.ts', 'src/audit/featSlugConstants.audit.test.ts', 'src/audit/featSlugClassFeature.audit.test.ts', 'src/audit/classIdText.audit.test.ts', 'src/utils/featIdDetectors.test.ts', 'src/data/innateSpellSourcesOrphans.test.ts'] },
    { id: 'livello', name: 'livello dei talenti (rilevatori, concessi, su e giù)', strength: 'parziale', classes: ['livello-builder'], since: ['2026-11-14', '2026-11-24'],
        scope: 'rilevatori has*, talenti concessi e personaggi di riferimento; non le opzioni offerte sotto livello (K12)', files: ['src/audit/featLevelGate.audit.test.ts', 'src/utils/grantedFeatLevels.audit.test.ts', 'src/utils/__reference__/levelRoundTrip.test.ts'] },
    { id: 'stato', name: 'stato salvato: ricalcolo ripetuto, andata e ritorno, scritture', strength: 'parziale', classes: ['stato-persistenza'], since: ['2026-11-13', '2026-11-19'],
        scope: 'campi coperti dalla fixture e scritture su storage; non il cloud', files: ['src/utils/stateRoundTrip.test.ts', 'src/utils/recalcIdempotent.test.ts', 'src/utils/storageWritesScan.test.ts'] },
    { id: 'formule', name: 'corpus delle formule e personaggi di riferimento', strength: 'parziale', classes: ['formula', 'dato-a-mano'], since: ['2026-11-13', '2026-11-14'],
        scope: 'formule dei dati e numeri dei personaggi di riferimento; le tabelle a mano solo dove toccano quei numeri', files: ['src/audit/formulas.audit.test.ts', 'src/utils/__reference__/referenceCharacters.test.ts', 'src/data/gameRuleValidator.ratchet.test.ts'] },
    { id: 'condizioni', name: 'fedeltà del loader sulle condizioni', strength: 'parziale', classes: ['regola-sbagliata', 'formula', 'calcolato-non-mostrato'], areas: ['condizioni'], since: ['2026-11-13', '2026-11-13'],
        scope: 'condizioni caricate contro Foundry', files: ['src/audit/loader.fidelity.audit.test.ts'] },
    { id: 'build', name: 'cicli di import, avvio, smoke della build', strength: 'diretto', classes: ['build-tooling'], since: ['2026-11-13', '2026-11-22'],
        scope: 'cicli, chiusura di avvio; la build vera solo con smoke:build (a mano)', files: ['src/utils/importCycles.test.ts', 'src/gameDataModuleScan.test.ts', 'src/startupClosure.test.ts', 'scripts/smoke-build.mjs'] },
    { id: 'layout', name: 'layout a 1440 e 375 (Playwright)', strength: 'parziale', classes: ['layout'], since: ['2026-11-13', '2026-11-13'],
        scope: 'a mano: le schermate di layout-schermate.mjs e il catalogo di qa:lingua-layout', files: ['scripts/qa/layout.mjs', 'scripts/qa/lingua-layout.mjs'] },
    { id: 'parita-stampa', name: 'parità stampa/pannello degli incantesimi', strength: 'parziale', classes: ['calcolato-non-mostrato'], areas: ['incantesimi'], since: ['2026-11-16', '2026-11-16'],
        scope: 'un solo caso di parità (K9 non esiste come controllo generale)', files: ['src/utils/printSpellsPanelParity.test.ts'] },
];

/** Zone di rischio: righe del registro (aree, classi o parole in Sintomo/Causa), categorie di dati, tabelle a mano (per nome) e schermate (per nome) */
const ZONES = [
    { id: 'background-eredita', name: 'Background, eredità, stirpi', words: /background|eredit[aà]|retaggi|stirpe|ascendenz|heritage|ancestry/i, data: ['heritages', 'backgrounds', 'ancestries', 'ancestry-features'], tables: /heritage|background|ancestr|origin/i, screens: /Heritage|Background|Ancestry|Origin/ },
    { id: 'compagni-forme', name: 'Compagni, famigli, eidolon, forme di battaglia', areas: ['compagni'], words: /famigli|compagn|eidolon|forma di battaglia|forme di battaglia|battle ?form|forma selvatica|wild ?shape|mutaforma|werecreature|animale da guerra/i, data: ['battleForms', 'familiar-abilities'], tables: /pet|companion|eidolon|familiar|battleForm|summon|mount/i, screens: /Pet|Companion|Eidolon|Familiar|BattleForm|Summon|WildShape|Werecreature/ },
    { id: 'gm', name: 'Lato GM (bestiario, editor, difese, sessione)', areas: ['gm-sessione'], words: /\bGM\b|bestiari|mostr[oi]|incontr|creatur[ae] (del|dell)/i, data: ['creature-index'], tables: /^gm|monster|creature|bestiary|encounter/i, screens: /^GM|Monster|Encounter|Bestiary/ },
    { id: 'testo-italiano', name: 'Testo italiano a schermo', areas: ['traduzioni'], classes: ['traduzione'], i18n: true, screensWithoutIt: true },
    { id: 'incantesimi', name: 'Incantesimi', areas: ['incantesimi'], data: ['spells'], tables: /spell|innate|devotion|focus|ritual/i, screens: /Spell/ },
    { id: 'equipaggiamento', name: 'Equipaggiamento e oggetti', areas: ['equipaggiamento'], data: ['equipment'], tables: /weapon|armor|rune|material|gear|equipment|shield|item|ammo/i, screens: /Gear|Equipment|Armor|Rune|Item|Shop|Inventory/ },
    { id: 'armi-danni-dadi', name: 'Armi, danni, dadi, impulsi', areas: ['armi-danni', 'dadi', 'impulsi'], screens: /Weapon|Dice|Impulse|Strike/ },
    { id: 'difese-condizioni-buff', name: 'Difese, condizioni, buff ed effetti', areas: ['difese', 'condizioni', 'buff'], data: ['conditions', 'effects', 'auraEffects'], tables: /condition|buff|effect|defense|resist/i, screens: /Defense|Condition|Buff|Effect|Situational|HP/ },
    { id: 'talenti', name: 'Talenti e archetipi', areas: ['talenti'], data: ['feats'], tables: /feat|archetype|dedication/i, screens: /Feat|Dedication|Archetype/ },
    { id: 'privilegi-classi', name: 'Privilegi e sistemi di classe', areas: ['privilegi'], data: ['classes', 'class-features'], tables: /class|barbarian|champion|cleric|wizard|sorcerer|monk|rogue|ranger|witch|oracle|magus|psychic|kineticist|summoner|animist|exemplar|commander|guardian|gunslinger|inventor|alchemist|swashbuckler|thaumaturge|investigator|druid|bard|fighter|necromancer|runesmith/i, screens: /(Alchemist|Animist|Barbarian|Bard|Champion|Cleric|Commander|Druid|Exemplar|Fighter|Guardian|Gunslinger|Inventor|Investigator|Kineticist|Magus|Monk|Necromancer|Oracle|Psychic|Ranger|Rogue|Runesmith|Sorcerer|Summoner|Swashbuckler|Thaumaturge|Witch|Wizard)(?!.*Archetype)/ },
    { id: 'builder-ricalcolo', name: 'Builder, livelli, ricalcolo, abilità', areas: ['builder-livelli', 'ricalcolo', 'abilità'], data: ['deities', 'actions'], tables: /level|boost|skill|prereq|progression|deit|language/i, screens: /Level|Builder|Ability|Skill|Planner|Choice|Action/ },
    { id: 'persistenza', name: 'Salvataggio, importazione, cloud', areas: ['persistenza'], screens: /Import|Export|Share|CharacterList|Sync|Auth|Login/ },
    { id: 'layout', name: 'Layout desktop e mobile', areas: ['layout-desktop', 'layout-mobile'], screensWithoutLayout: true },
    // `build-tooling` è una classe: 9 righe del registro la usano anche come area (vedi le incongruenze)
    { id: 'dati-tooling', name: 'Dati e strumenti', areas: ['dati', 'build-tooling'] },
];

/** Schermata del QA di layout/lingua (`nome` in layout-schermate.mjs e lingua.mjs) -> componente */
const QA_SCREEN_COMPONENT = {
    home: 'HomePage', personaggi: 'CharacterListPage', difesa: 'DefensePanel', attacchi: 'WeaponsPanel', incantesimi: 'SpellsPanel', talenti: 'FeatsPanel',
    equipaggiamento: 'GearPanel', 'selettore-talenti': 'FeatBrowser', riposo: 'RestModal', 'browse-equip': 'BrowsePage', impulsi: 'ImpulsePanel', 'impulsi-tiri-a-parte': 'ImpulsePanel',
    'modale-evocatore': 'SummonerModal', 'modale-necromante': 'NecromancerModal', 'modale-cineticista': 'KineticistModal', 'modale-strega': 'WitchModal',
};

// ---------------------------------------------------------------------------
// Lettura comune
// ---------------------------------------------------------------------------

function loadGuards() {
    // Il file lancia le guardie quando lo si importa: gli elenchi si leggono dal testo
    const text = read('scripts/test-guardie.mjs');
    const list = name => {
        const body = new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\n\\];`).exec(text)?.[1] ?? '';
        return [...body.matchAll(/'(src\/[^']+)'/g)].map(m => m[1]);
    };
    return new Set([...list('GUARDIE_MAIN'), ...list('GUARDIE_AUDIT'), ...list('GUARDIE_ISOLATED')]);
}

const isBankTest = file => /\.cert\.test\.tsx?$/.test(file);

/** Il banco gira separatamente. Le guardie ordinarie includono anche il controllo del piano. */
export function runTag(file, guards = loadGuards()) {
    if (isBankTest(file)) return 'banco';
    if (guards.has(file)) return 'guardia';
    if (file.startsWith('src/audit/')) return 'audit:effects';
    return file.startsWith('scripts/') ? 'a mano' : 'suite';
}

/** Audit divisi in più file: i controlli stanno in un modulo comune, che si legge come parte del test che ne porta il nome */
const SPLIT_SUITES = { 'src/audit/k16Occorrenze.audit.test.ts': 'src/audit/k16OccorrenzeSuite.ts' };

export function isInventoryTest(file) {
    return /\.test\.tsx?$/.test(file) && !isBankTest(file);
}

function loadTests() {
    return walk('src', isInventoryTest).sort(cmp).map(file => ({ file, text: read(file) + (SPLIT_SUITES[file] ? read(SPLIT_SUITES[file]) : '') }));
}

/** Il test percorre tutta la categoria: getter seguito da filter/map/forEach..., in un for-of, nello spread, o la cartella letta per intero */
function scansWholeCategory(text, category) {
    for (const g of CATEGORY_GETTERS[category] ?? []) {
        const call = /^[a-z]+$|^[a-z][A-Za-z]*s$/.test(g) && !g.startsWith('get') && !g.startsWith('load') ? g : `${g}\\(\\)`;
        if (new RegExp(`(?:\\.\\.\\.|\\bof\\s+)${call}(?![.\\w(])|\\b${call}\\)?\\s*(?:as [^)]*\\))?\\.(?:filter|map|forEach|flatMap|reduce|every|some)\\(`).test(text)) return true;
        if (call.endsWith('\\(\\)') && new RegExp(`(?:const|let)\\s+\\w+\\s*=\\s*${call}\\s*;`).test(text)) return true;
    }
    const folder = new RegExp(`pf2e['"\`/, ]+${category}(?![-\\w])`);
    if (/readdirSync|import\.meta\.glob/.test(text) && folder.test(text)) return true;
    return new RegExp(`data(?:\\.${category.replace(/-.*/, '')}\\b(?![-])|\\[['"]${category}['"]\\])`).test(text) && /Object\.(values|entries|keys)/.test(text);
}

// ---------------------------------------------------------------------------
// (a) Categorie di dati
// ---------------------------------------------------------------------------

async function tableA(tests, guards, problems) {
    const generator = read('scripts/generate-pf2e-data.mjs');
    const listed = [...(/const categories = \[([\s\S]*?)\n\];/.exec(generator)?.[1] ?? '').matchAll(/\['([\w-]+)'/g)].map(m => m[1]);
    const extra = uniq([...generator.matchAll(/^\s*data\.(\w+)\s*=/gm)].map(m => m[1]));
    const data = readGenerated('src/data/generated/pf2e-data.generated.js');
    for (const c of Object.keys(data)) if (!listed.includes(c) && !extra.includes(c)) problems.push(`categoria del blob non trovata nel generatore: ${c}`);
    const categories = {};
    for (const [name, mods] of Object.entries(data)) {
        categories[name] = Object.values(mods).map(m => m.default ?? m);
    }
    // Fuori dal blob
    categories['ancestry-features'] = walk0('src/data/pf2e/ancestry-features').map(f => readJson(f));
    const rows = [];
    const row = (kind, name, count, controlFiles, note = '') => {
        const by = tag => controlFiles.filter(f => runTag(f, guards) === tag).map(short);
        rows.push({ kind, name, count, guards: by('guardia'), audits: by('audit:effects'), suite: by('suite'), note });
    };
    for (const name of Object.keys(categories).sort(cmp)) {
        if (!CATEGORY_GETTERS[name]) problems.push(`categoria di dati senza getter in CATEGORY_GETTERS: ${name}`);
        const count = name === 'deities' ? categories[name].flat().length : categories[name].length;
        row('pf2e', name, count, tests.filter(t => scansWholeCategory(t.text, name)).map(t => t.file));
    }
    if (existsSync(abs('src/data/generated/creature-index.generated.js'))) {
        const index = readGenerated('src/data/generated/creature-index.generated.js');
        const creatures = Object.values(index).find(v => Array.isArray(v) && Array.isArray(v[0]))?.length ?? 0;
        if (!creatures) problems.push('indice delle creature: nessuna riga letta');
        row('pf2e', 'creature-index', creatures, tests.filter(t => /creature-index\.generated|loadCreatureIndex|creatureIndex/.test(t.text)).map(t => t.file), '«controllo» = test che usa l\'indice (non per forza tutte le creature)');
    } else problems.push('manca src/data/generated/creature-index.generated.js (npm run generate:pf2e-data)');
    for (const dir of readdirSync(abs('src/data/custom-items')).sort(cmp)) {
        const files = walk0(`src/data/custom-items/${dir}`);
        row('custom-items', `custom-items/${dir}`, files.length, tests.filter(t => /custom-items/.test(t.text)).map(t => t.file), 'unite al blob nella stessa categoria');
    }
    const i18nFiles = [...walk0('src/data/i18n'), ...walk0('src/data/i18n/deities', true)].filter(f => f.endsWith('.json') && !f.includes('whitelist'));
    for (const file of uniq(i18nFiles)) {
        const base = file.replace(/^src\/data\/i18n\//, '');
        const key = base.split('/')[0].replace(/\.json$/, '').replace(/\.it$/, '');
        const json = readJson(file);
        const size = v => (v && typeof v === 'object' ? Object.keys(v).length : 0);
        const count = Math.max(size(json.names), size(json.descriptions), ...(json.names || json.descriptions ? [0] : [size(json)]), ...Object.values(json).map(size));
        // il test nomina il file, oppure è una scansione di famiglia dichiarata (I18N_SCANS)
        const named = new RegExp(`(?:^|[^\\w-])${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.it)?\\.json|i18n/${key}/`);
        const families = I18N_SCANS.filter(s => s.covers.test(base)).map(s => s.file);
        row('i18n', base, count, uniq([...families, ...tests.filter(t => named.test(t.text)).map(t => t.file)]), 'voci della sezione più grande');
    }
    // tutte le cartelle di traduzioni delle creature (testi per insieme, descrizioni): una cartella nuova compare da sola
    for (const dir of readdirSync(abs('src/data/i18n'), { withFileTypes: true }).filter(e => e.isDirectory() && /^creatures-(?:[a-z]+-texts|descriptions)$/.test(e.name)).map(e => e.name).sort(cmp)) {
        const files = walk0(`src/data/i18n/${dir}`, true);
        if (files.length === 0) { problems.push(`cartella di traduzioni vuota o assente: ${dir}`); continue; }
        const families = I18N_SCANS.filter(s => s.covers.test(dir)).map(s => s.file);
        row('i18n', `${dir}/`, files.length, uniq([...families, ...tests.filter(t => t.text.includes(dir)).map(t => t.file)]), '«voci» = file');
    }
    // Dati letti fuori dal blob: un `import.meta.glob` su una cartella pf2e nuova deve diventare una riga qui sopra
    for (const file of walk('src', f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !/^src\/(audit|data\/(module|scripts|util))\//.test(f))) {
        for (const m of read(file).matchAll(/import\.meta\.glob(?:<[^(]*>)?\(\s*(\[[^\]]*\]|'[^']*'|"[^"]*"|`[^`]*`)/g)) {
            for (const folder of m[1].matchAll(/pf2e\/([\w-]+)/g)) if (!categories[folder[1]]) problems.push(`${file}: import.meta.glob sulla cartella pf2e/${folder[1]}, che non è una riga della tabella (a)`);
        }
    }
    const tableFiles = walk0('src/data').filter(f => f.endsWith('.ts') && !/\.test\.ts$|\.d\.ts$/.test(f));
    for (const file of tableFiles.sort(cmp)) {
        const base = file.replace(/^src\/data\//, '').replace(/\.ts$/, '');
        if (base === 'index') continue;
        const source = read(file);
        const names = [...source.matchAll(/^export\s+(?:async\s+)?(?:const|function|let|class)\s+(\w+)/gm)].map(m => m[1]);
        if (names.length === 0) continue;
        // il test importa il file, oppure uno dei suoi export (anche dal barrel `src/data`)
        const importsIt = new RegExp(`(?:from\\s+|import\\(\\s*)['"](?:\\.{1,2}/)+(?:data/)?${base}['"]`);
        const own = tests.filter(t => (importsIt.test(t.text) && (t.file.startsWith('src/data/') || /data\//.test(t.text)))
            || [...t.text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"](?:\.{1,2}\/)+(?:data|data\/index|index)?['"]/g)].some(m => m[1].split(',').some(n => names.includes(n.trim().split(/\s+as\s+/)[0])))).map(t => t.file);
        row('tabella a mano', base, names.length, own, `${source.split('\n').length} righe; «voci» = export; controllo = test che la importa (non garantisce la tabella intera)`);
    }
    return { rows, categories };
}

/** File (non ricorsivo) o, per le cartelle di dati annidate, ricorsivo */
function walk0(rel, recursive) {
    if (!existsSync(abs(rel))) return [];
    const deep = recursive ?? (rel.includes('ancestry-features') || rel.includes('custom-items'));
    return readdirSync(abs(rel), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (deep ? walk0(`${rel}/${e.name}`, true) : [])
        : e.name === '_folders.json' ? [] : [`${rel}/${e.name}`]);
}

// ---------------------------------------------------------------------------
// (b) Regole per categoria
// ---------------------------------------------------------------------------

function tableB(categories, tests, problems) {
    const coverage = readJson('src/audit/ruleCoverage.json');
    const detectorsBody = /export const RULE_DETECTORS[^{]*\{([\s\S]*?)\n\};/.exec(read('src/audit/ruleCoverage.ts'))?.[1] ?? '';
    const detectors = new Set([...detectorsBody.matchAll(/^ {4}(\w+)\s*[:(,]/gm)].map(m => m[1]));
    if (detectors.size === 0) problems.push('RULE_DETECTORS non letto da ruleCoverage.ts');
    const featureKeys = new Set();
    for (const file of walk('src', f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.startsWith('src/audit/'))) {
        for (const m of read(file).matchAll(/get(?:Applied)?ClassFeatureRules\([^()\n]*?\[([^\]]*)\]/g)) for (const k of m[1].matchAll(/'(\w+)'/g)) featureKeys.add(k[1]);
    }
    const audits = tests.filter(t => (t.file.startsWith('src/audit/') || /\.audit\.test\./.test(t.file)) && !t.file.includes('ruleCoverage'));
    const rows = [];
    for (const category of Object.keys(categories).sort(cmp)) {
        const counts = {};
        for (const item of categories[category]) for (const rule of item?.system?.rules ?? []) if (typeof rule?.key === 'string') counts[rule.key] = (counts[rule.key] ?? 0) + 1;
        const source = RULE_SOURCE_NAME[category] ?? category;
        const reader = coverage.sources[source] ?? 'read';
        for (const key of Object.keys(counts).sort(cmp)) {
            const type = coverage.types[key];
            if (!type) problems.push(`tipo di regola non classificato in ruleCoverage.json: ${key} (${category})`);
            const status = type?.status ?? 'non classificata';
            const defensive = ['Resistance', 'Weakness', 'Immunity', 'FastHealing'].includes(key);
            const notRead = reader === 'not-read' || (reader === 'partial-defensive' && !defensive);
            let engine;
            let check;
            // activeRules.ts legge anche le `Strike` (e le `other-tags` che le accompagnano) dei privilegi di stirpe CONCESSI. K16 le conta lette
            // da quando ruleCoverage.ts ha `isPartiallyReadRule` (#343): la frase segue il codice, qualunque PR si unisca prima
            if (category === 'ancestry-features' && (key === 'Strike' || key === 'ItemAlteration') && /ancestryStrikeFeaturesOf/.test(read('src/utils/activeRules.ts'))) {
                const countedByK16 = /function isPartiallyReadRule/.test(read('src/audit/ruleCoverage.ts'));
                const how = key === 'Strike' ? 'letta da activeRules per i privilegi di stirpe concessi' : 'in parte: activeRules legge le `other-tags` dei privilegi concessi con una Strike';
                engine = `${how}; ${countedByK16 ? 'K16 la conta letta' : 'K16 la conta ancora non letta (si corregge in #343)'}`;
                check = countedByK16 ? 'solo il tipo' : 'nessuna';
            }
            else if (notRead) { engine = 'categoria non letta dai lettori generici'; check = 'nessuna'; }
            else if (reader === 'dedicated') { engine = category === 'class-features' ? `lettore dedicato${featureKeys.has(key) ? ' (chiave chiesta a getClassFeatureRules)' : ''}` : 'lettore dedicato'; check = 'nessuna'; }
            else if (status === 'handled') { engine = 'gestita'; check = 'solo il tipo'; }
            else if (status === 'partial') { engine = 'parziale'; check = detectors.has(key) ? 'ogni occorrenza' : 'solo il tipo'; }
            else if (status === 'ignored') { engine = 'ignorata di proposito'; check = 'ignorata (motivo scritto)'; }
            else { engine = status === 'unhandled' ? 'non gestita (buco dichiarato)' : status; check = 'nessuna'; }
            const named = audits.filter(t => new RegExp(`['"\`]${key}['"\`]`).test(t.text)).map(t => short(t.file));
            rows.push({ category, key, count: counts[key], engine, check, where: (type?.where ?? []).slice(0, 2), otherAudits: named });
        }
    }
    return { rows, featureKeys: uniq([...featureKeys]) };
}

// ---------------------------------------------------------------------------
// (c) Schermate
// ---------------------------------------------------------------------------

function qaScreens() {
    const layout = read('scripts/qa/layout-schermate.mjs');
    const base = [...(/const SCHERMATE_BASE = \[([\s\S]*?)\n\];/.exec(layout)?.[1] ?? '').matchAll(/nome:\s*'([\w-]+)'/g)].map(m => m[1]);
    const classKeys = [
        ...[...(/const CLASSI_MODALE = \{([\s\S]*?)\};/.exec(layout)?.[1] ?? '').matchAll(/(\w+):/g)].map(m => m[1]),
        ...[...(/const CLASSI_EXTRA = \[([\s\S]*?)\];/.exec(layout)?.[1] ?? '').matchAll(/'(\w+)'/g)].map(m => m[1]),
    ];
    const cap = s => s[0].toUpperCase() + s.slice(1);
    const lingua = read('scripts/qa/lingua.mjs');
    const linguaNames = uniq([...lingua.matchAll(/nome:\s*'([\w-]+)'|'(modale-[\w-]+)'/g)].map(m => m[1] ?? m[2]));
    const component = name => QA_SCREEN_COMPONENT[name];
    // Il catalogo di `npm run qa:lingua-layout` (controlla lingua e layout a 1440 e 375) dichiara per ogni schermata i componenti che monta
    const catalog = CATALOGO.flatMap(s => s.copre ?? []);
    return {
        layout: new Set([...base.map(component), ...classKeys.map(k => `${cap(k)}Modal`), ...catalog].filter(Boolean)),
        lingua: new Set([...linguaNames.map(component), ...catalog].filter(Boolean)),
        unmapped: base.filter(n => !QA_SCREEN_COMPONENT[n] && n !== 'dettaglio-oggetto'),
    };
}

function tableC(tests, guards, problems) {
    const screenFile = f => /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f)
        && (f.startsWith('src/pages/') || /(Modal|Panel|Tab|Page|View|Sheet|Browser|Layout|Header|Column|Sidebar|Tracker|Picker|Dialog|Dashboard|Editor)\.tsx$/.test(f) || /\/GM[A-Z]\w*\.tsx$/.test(f));
    const screens = [...walk('src/pages', screenFile), ...walk('src/components', screenFile)].sort(cmp);
    const qa = qaScreens();
    for (const name of qa.unmapped) problems.push(`schermata del QA di layout senza componente in QA_SCREEN_COMPONENT: ${name}`);
    const parsed = tests.map(t => {
        const specs = [...t.text.matchAll(/(?:from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)].map(m => relative(ROOT, resolve(ROOT, dirname(t.file), m[1])).replace(/\\/g, '/'));
        const named = [...t.text.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"](\.{1,2}\/[^'"]+)['"]/g)]
            .filter(m => /(?:^|\/)(?:desktop|common|mobile|print|browse|pages)$/.test(m[2].replace(/\/index$/, '')))
            .flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]));
        const renders = /createRoot|renderToStaticMarkup|renderToString|mountFake|\brender\(/.test(t.text);
        // la lingua spesso è scelta con una variabile (`lang.value = 'it'`): basta la stringa 'it' in un test che usa il contesto della lingua, o il dizionario italiano
        const italian = /i18n\/it['"]/.test(t.text) || (/['"]it['"]/.test(t.text) && /useLanguage|LanguageProvider|pf2e-language|language/.test(t.text));
        // la regola stretta: l'italiano è impostato nello stesso punto (serve a dire quanti «sì» poggiano solo su quella larga)
        const strictItalian = /language:\s*['"]it['"]|getItem[^\n]{0,90}['"]it['"]|i18n\/it['"]|pf2e-language['"][^\n]{0,50}['"]it['"]|setItem\([^\n]{0,60}['"]it['"]|(?:lang|language|value)\s*=\s*['"]it['"]/.test(t.text);
        const css = /\.css['"`]/.test(t.text) && /readFileSync|\?raw/.test(t.text);
        return { file: t.file, text: t.text, specs: new Set(specs), named: new Set(named), renders, italian, strictItalian, css };
    });
    const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return screens.map(file => {
        const name = file.split('/').pop().replace(/\.tsx$/, '');
        const stem = file.replace(/\.tsx$/, '');
        const importing = parsed.filter(t => t.specs.has(stem) || t.named.has(name));
        const it = importing.filter(t => t.renders && t.italian).map(t => t.file);
        const css = parsed.filter(t => t.css && new RegExp(`${kebab(name)}(?:-modal|-panel)?\\.css`).test(t.text)).map(t => t.file);
        const gm = /\/GM[A-Z]|\/gm[A-Z-]|^src\/pages\/GM/.test(file) || /^GM/.test(name);
        return {
            file, name, side: gm ? 'GM' : 'giocatore',
            italian: it, looseOnly: !importing.some(t => t.renders && t.strictItalian), otherTests: importing.map(t => t.file).filter(f => !it.includes(f)),
            guardIt: it.filter(f => guards.has(f)), css, qaLayout: qa.layout.has(name), qaLingua: qa.lingua.has(name),
        };
    });
}

// ---------------------------------------------------------------------------
// (d) Registro dei bug
// ---------------------------------------------------------------------------

/** `problems` = lo script non sa leggere qualcosa; `notes` = il registro non rispetta la sua legenda (le righe contano lo stesso) */
function parseRegistry(problems, notes) {
    const text = read('docs/BUG-REGISTRO.md');
    const legend = name => {
        const line = new RegExp(`\\*\\*${name}\\*\\*[^\\n]*`).exec(text)?.[0] ?? '';
        return new Set([...line.matchAll(/`([^`]+)`/g)].map(m => m[1]));
    };
    const areas = legend('Area');
    const classLines = text.split('\n').filter(l => /^- \*\*Classe\*\*|classi:/i.test(l)).join(' ');
    const classes = new Set([...classLines.matchAll(/`([a-z][a-z-]+)`/g)].map(m => m[1]));
    const section = text.slice(text.indexOf('\n## Registro'), text.indexOf('\n## Esclusi'));
    const lines = section.split('\n').filter(l => /^\| B\d+/.test(l));
    const bugs = [];
    for (const line of lines) {
        const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim().replace(/\\\|/g, '|'));
        if (cells.length !== 10) { problems.push(`riga del registro con ${cells.length} colonne invece di 10: ${cells[0]}`); continue; }
        const [id, date, source, area, symptom, cause, fix, audit, cls] = cells;
        if (!areas.has(area)) notes.push(`${id}: area fuori legenda «${area}»`);
        if (!classes.has(cls)) notes.push(`${id}: classe fuori legenda «${cls}»`);
        bugs.push({ id, date, source, area, symptom, cause, fix, audit, cls });
    }
    if (bugs.length !== lines.length) problems.push(`righe del registro lette ${bugs.length} su ${lines.length}`);
    return bugs;
}

function tableD(bugs, tests, guards) {
    const mentions = new Map();
    for (const t of tests) for (const id of new Set(t.text.match(/\bB\d{3}\b/g) ?? [])) mentions.set(id, [...(mentions.get(id) ?? []), t.file]);
    return bugs.map(b => {
        const row = `${b.symptom} ${b.cause}`;
        const found = CONTROLS.filter(c => c.classes.includes(b.cls) && (!c.areas || c.areas.includes(b.area)) && (!c.match || c.match.test(row)));
        const level = found.some(c => c.strength === 'diretto') ? 'diretto' : found.length ? 'parziale' : 'nessuno';
        const auto = found.some(c => c.files.some(f => ['guardia'].includes(runTag(f, guards))));
        const proven = b.source === 'audit' || b.source === 'test';
        // trovato a mano DOPO che un controllo di quella specie esisteva: il controllo c'era e non l'ha visto. Limite alto: bastava il primo
        // file del controllo; limite basso (`holeAll`): c'erano già tutti i suoi file
        const hole = !proven && found.some(c => b.date > c.since[0]);
        const holeAll = !proven && found.some(c => b.date > c.since[1]);
        return { ...b, controls: found.map(c => c.id), level, inGuards: auto, proven, hole, holeAll, pinned: (mentions.get(b.id) ?? []).length > 0 };
    });
}

// ---------------------------------------------------------------------------
// Zone
// ---------------------------------------------------------------------------

function zoneTable({ a, b, c, d }) {
    const inZone = (z, bug) => (z.areas?.includes(bug.area)) || (z.classes?.includes(bug.cls)) || (z.words?.test(`${bug.symptom} ${bug.cause}`));
    const assigned = new Set();
    const rows = ZONES.map(z => {
        const bugs = d.filter(bug => inZone(z, bug));
        bugs.forEach(bug => assigned.add(bug.id));
        const dataRows = a.rows.filter(r => (r.kind === 'pf2e' && z.data?.includes(r.name)) || (r.kind === 'custom-items' && z.data?.includes(r.name.split('/')[1])) || (r.kind === 'tabella a mano' && z.tables?.test(r.name)) || (r.kind === 'i18n' && z.i18n));
        const dataOpen = dataRows.filter(r => r.guards.length + r.audits.length + r.suite.length === 0);
        const dataSuiteOnly = dataRows.filter(r => r.guards.length + r.audits.length === 0 && r.suite.length > 0);
        const rules = b.rows.filter(r => z.data?.includes(r.category));
        const rulesOpen = rules.filter(r => r.check === 'nessuna' || r.check === 'solo il tipo');
        const screens = c.filter(s => (z.screens?.test(s.name)) || z.screensWithoutIt || z.screensWithoutLayout);
        const screensOpen = screens.filter(s => (z.screensWithoutLayout ? !s.qaLayout && s.css.length === 0 : s.italian.length === 0 && !s.qaLingua));
        const bugsOpen = bugs.filter(bug => bug.level === 'nessuno');
        const open = dataOpen.length + rulesOpen.length + screensOpen.length;
        return {
            id: z.id, name: z.name, bugs: bugs.length, noControl: bugsOpen.length, noControlNoTest: bugsOpen.filter(bug => !bug.pinned).length, noGuard: bugs.filter(bug => !bug.inGuards).length,
            holes: bugs.filter(bug => bug.hole).length, holesAll: bugs.filter(bug => bug.holeAll).length,
            dataOpen: dataOpen.length, dataSuiteOnly: dataSuiteOnly.length, dataTotal: dataRows.length, rulesOpen: rulesOpen.length, rulesTotal: rules.length,
            rulesOccurrences: rulesOpen.reduce((n, r) => n + r.count, 0), screensOpen: screensOpen.length, screensTotal: screens.length, open, risk: bugs.length * open,
            examples: [...dataOpen.map(r => r.name), ...screensOpen.map(s => s.name)].slice(0, 8),
            bugList: bugs,
        };
    });
    const none = d.filter(bug => !assigned.has(bug.id));
    return { rows: rows.sort((x, y) => y.risk - x.risk || y.bugs - x.bugs || cmp(x.id, y.id)), unassigned: none.map(bug => bug.id) };
}

// ---------------------------------------------------------------------------
// Controlli K della seconda analisi
// ---------------------------------------------------------------------------

const K_STATUS = [
    ['K9', 'parità: lo stesso numero calcolato in due posti', 'non esiste come controllo generale', ['src/utils/printSpellsPanelParity.test.ts', 'src/utils/statBlock.test.ts', 'src/utils/specificWeaponCardName.test.ts', 'src/utils/armedTickSync.test.ts'], 'ci sono casi singoli (per esempio stampa e pannello degli incantesimi, blocco statistiche e scheda), non una tabella dichiarata di coppie «valore mostrato» e «valore usato» per CD, attacco, impulsi, scudo, titolo dei dadi'],
    ['K10', 'matrice modificatori × tipi di tiro', 'non esiste', [], 'nessun file di test per righe = tipi di tiro e colonne = fonti di modificatore'],
    ['K12', 'livello su opzioni e scelte', 'parziale', ['src/audit/featLevelGate.audit.test.ts', 'src/utils/grantedFeatLevels.audit.test.ts'], 'copre i rilevatori has* e i talenti concessi; non «l\'opzione o la scelta compare solo dal livello che la concede». `sweep.audit` è solo un rapporto: non diventa mai rosso per un rilievo'],
    ['K14', 'percorsi E2E con Playwright', 'parziale', ['scripts/qa/certificazione.mjs', 'scripts/qa/flussi.mjs'], 'Il giro del banco si avvia a mano. Chromium verifica la costruzione desktop in inglese, i 20 salvataggi e la riapertura di Ladro e Bardo. La costruzione mobile e la sincronizzazione cloud restano fuori dal giro. `qa:flussi` prova separatamente altri percorsi, tra cui riposo e tracker GM con sessione simulata.'],
];

// ---------------------------------------------------------------------------
// Proposte di audit (giudizio, non costruite). `bugs` = voci del registro dello stesso difetto che il controllo cercherebbe: una stima
// letta sul sintomo, non una prova. Costo in lotti (una sessione delegata).
// ---------------------------------------------------------------------------

const PROPOSALS = [
    { id: 'P1', zones: 'privilegi-classi, background-eredita, compagni-forme', name: 'Campi delle regole che nessuno legge',
        what: 'per ogni tipo di regola, i campi presenti nei dati (`force`, `value` di partenza, `priority`, `mode`, `predicate`…) confrontati con quelli che il codice del lettore nomina; un campo non letto va registrato con il motivo (ratchet)',
        data: 'tutte le categorie della tabella (b)', bugs: ['B739'], cost: '1', note: 'è il difetto trovato nella revisione di #333 (`force`, e le sedie accese di partenza nei dati): K16 guarda il tipo, non i campi' },
    { id: 'P2', zones: 'privilegi-classi, background-eredita, compagni-forme', name: 'K16 per occorrenza dove oggi non guarda',
        what: 'per ogni regola di privilegi di classe, privilegi di stirpe e forme di battaglia: personaggio che ha la fonte al livello giusto, ricalcolo, e la regola deve cambiare qualcosa (numero, riga, Colpo) o stare in un elenco col motivo',
        data: 'class-features, ancestry-features, battleForms (le righe «nessuna» della tabella b)', bugs: ['B303', 'B288'], cost: '2-3', note: 'le `Strike` dei privilegi di stirpe concessi sono lette dall\'app: farle contare lette a K16 (voce `ancestryfeatures`) è nel lotto di P1 (#343), per tipo e non per forma' },
    { id: 'P3', zones: 'testo-italiano, gm', name: 'Tutte le schermate montate in italiano',
        what: 'ogni schermata della tabella (c) senza test in italiano si monta con le fixture; testo visibile, `title`, `aria-label` e segnaposto passano le regole di `scripts/qa/lingua-regole.mjs` più i nomi dei dati rimasti inglesi; ratchet',
        data: 'schermate «niente» in tabella (c), fixture di `scripts/qa/fixtures`', bugs: ['B718', 'B721', 'B733', 'B714'], cost: '2', note: 'le guardie di oggi leggono dizionari e sorgenti, non ciò che si compone a schermo' },
    { id: 'P4', zones: 'layout, gm', name: 'QA di lingua e layout lanciato davvero, e più largo',
        what: 'un comando locale unico (lingua + layout a 1440 e 375) da lanciare prima di ogni deploy finché Actions è ferma; aggiungere le schermate mancanti, a partire dal lato GM (nessuna nell\'elenco) con la sessione finta già usata in `docs/gm-dashboard/layout/harness`',
        data: '`layout-schermate.mjs` e schermate senza controllo di layout in tabella (c)', bugs: ['B565', 'B566', 'B685', 'B700'], cost: '1 (comando) + 1 (schermate GM)', note: 'il comando da solo non costa codice nuovo se non il lanciatore' },
    { id: 'P5', zones: 'difese-condizioni-buff, armi-danni-dadi, incantesimi',name: 'K10: modificatori × tipi di tiro',
        what: 'tabella di verità: righe = tipi di tiro, colonne = fonti di modificatore; ogni cella «applicato» o «non applicabile», calcolata col percorso vero di ciascun componente',
        data: 'funzioni dei tiri (armi, incantesimi, impulsi, abilità, TS, Percezione, CA, cura)', bugs: ['B243', 'B729', 'B734'], cost: '3-4', note: 'richiede di estrarre funzioni pure dai pannelli che ricalcolano per conto proprio' },
    { id: 'P6', zones: 'armi-danni-dadi, difese-condizioni-buff, builder-ricalcolo, incantesimi', name: 'K9: stesso numero mostrato e usato (compresi attacco e CD degli incantesimi)',
        what: 'coppie dichiarate «valore mostrato» ↔ «valore usato o esportato»: carta e tiro, intestazione e finestra, stampa e blocco statistiche e scheda, Velocità e CA nelle viste desktop e mobile',
        data: 'fixture di `scripts/qa/fixtures`, componenti montati', bugs: ['B737', 'B735', 'B302', 'B586'], cost: '3', note: 'il primo lotto utile è carta ↔ tiro ↔ stampa delle armi' },
    { id: 'P7', zones: 'background-eredita', name: 'Sweep di background ed eredità',
        what: 'ognuno applicato a un personaggio: ogni regola e ogni scelta produce un effetto visibile o una riga col nome italiano (estende `backgroundToggleNames`)',
        data: 'backgrounds, heritages, ancestries (le righe «solo il tipo» della tabella b)', bugs: ['B288', 'B019'], cost: '1', note: 'K16 su queste categorie sa solo che il tipo è gestito' },
    { id: 'P8', zones: 'talenti, builder-ricalcolo, persistenza', name: 'K14: pochi flussi interi automatici',
        what: '3-4 percorsi (crea e sali di livello; importa ed esporta; riposo e slot; tracker GM) con attese su avvisi, focus e titoli',
        data: 'app in sviluppo, fixture', bugs: ['B694', 'B704', 'B473', 'B680'], cost: '4', note: 'resa bassa per costo: da fare dopo P1-P6' },
    { id: 'P9', zones: 'equipaggiamento', name: 'Oggetti specifici e flussi dell\'inventario',
        what: 'ogni arma, armatura e scudo specifico del catalogo, posseduto e in uso: rune incorporate e aumento apice si vedono nei numeri o la voce sta in un elenco col motivo; più l\'invariante di «Compra», «Regala» e «salva opzioni» sulle tre specie: le monete calano se e solo se l\'oggetto entra o cambia, e il comando dice quello che fa',
        data: 'getWeapons / getArmor / getShields (voci specifiche), pannelli di armi e difesa e le loro finestre delle opzioni', bugs: ['B164', 'B493', 'B731', 'B681'], cost: '2', note: 'i flussi vanno provati sulle tre specie: B731 era anche in Difesa' },
    { id: 'P10', zones: 'dati-tooling', name: 'Controlli incrociati su dati, testi ed elenchi a mano',
        what: 'tre ratchet: nessuna description caricata conserva markup (`{…}`, `@…[`, `@Embed`); gli elenchi scritti a mano che ripetono i dati (talenti di un archetipo) coincidono con ciò che i dati o le description dicono; ogni ripiego del loader per un valore mancante o sconosciuto è contato, così un caso nuovo si vede',
        data: 'tutte le categorie dopo il loader, elenchi di `src/data/*.ts`', bugs: ['B255', 'B221', 'B069'], cost: '1-2', note: 'non cercherebbe i difetti di avvio e di gestione degli errori (B567, B569, B575)' },
];

/** Le zone fra le prime `n` per rischio che nessuna proposta nomina. Si scrivono nel file e non fanno rosso: la classifica cambia da sola
 *  quando un'altra PR aggiunge righe al registro dei bug */
export function zonesWithoutProposal(rows, n = 8) {
    return rows.slice(0, n).filter(z => !PROPOSALS.some(p => p.zones.split(', ').includes(z.id))).map(z => z.id);
}

// ---------------------------------------------------------------------------
// Uscita
// ---------------------------------------------------------------------------

const cell = v => String(v).replace(/\|/g, '\\|');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n');
const some = (list, n = 3) => (list.length === 0 ? '—' : list.length <= n ? list.join(', ') : `${list.slice(0, n).join(', ')} +${list.length - n}`);
const countBy = (list, key) => list.reduce((o, x) => ({ ...o, [key(x)]: (o[key(x)] ?? 0) + 1 }), {});

export function controlTable() {
    return table(['K', 'Definizione', 'Esiste oggi?', 'File', 'Nota'], K_STATUS.map(k => [k[0], k[1], k[2], k[3].map(short).join(', ') || '—', k[4]]));
}

export async function build() {
    const problems = [];
    const guards = loadGuards();
    for (const f of guards) if (!existsSync(abs(f))) problems.push(`guardia elencata ma assente: ${f}`);
    for (const c of CONTROLS) for (const f of c.files) if (!existsSync(abs(f))) problems.push(`CONTROLS.${c.id} nomina un file che non c'è: ${f}`);
    for (const k of K_STATUS) for (const f of k[3]) if (!existsSync(abs(f))) problems.push(`K_STATUS.${k[0]} nomina un file che non c'è: ${f}`);
    for (const s of I18N_SCANS) if (!existsSync(abs(s.file))) problems.push(`I18N_SCANS nomina un file che non c'è: ${s.file}`);
    const tests = loadTests();
    const a = await tableA(tests, guards, problems);
    const b = tableB(a.categories, tests, problems);
    const c = tableC(tests, guards, problems);
    const notes = [];
    const d = tableD(parseRegistry(problems, notes), tests, guards);
    const zones = zoneTable({ a, b, c, d });
    const unproposed = zonesWithoutProposal(zones.rows);

    const md = [];
    md.push('# Inventario della copertura', '',
        'File **generato** da `node scripts/audit/inventario-copertura.mjs` (non modificarlo a mano). Fonti: generatore dei dati e blob generato, `ruleCoverage.json`, elenco di `test-guardie.mjs`, i `*.test.ts(x)` di `src` esclusi i `*.cert.test.ts(x)` del banco, script di `scripts/qa`, `docs/BUG-REGISTRO.md`.', '',
        '**Come gira un controllo:** `guardia` = in `test:guardie` (prima di ogni PR) · `audit:effects` = solo lanciando tutti gli audit · `suite` = solo con la suite completa · `a mano` = script da lanciare. La CI parte solo a mano. Il flusso notturno è programmato, ma al momento dell\'analisi GitHub Actions non ne avviava i job: da controllare prima di contarci.', '',
        '**Limiti dell\'euristica** (valgono per tutte le tabelle): «controllato» vuol dire che esiste un controllo di quel genere, non che sia corretto o completo.', '');

    // Il banco ha un proprio workflow e un piano per classe. Non entra nei conteggi per zona.
    md.push(
        "## Banco di certificazione",
        "",
        "Il [giro del banco](../COMANDI.md#giro-intero-del-banco-nella-ci-pubblica) usa il piano di Ladro e Bardo con seme 1, oggi 57 PG più 8 di origini diverse, dal 1° al 20° livello. La guardia `banco/piano.test.ts` verifica inventario e piano. Il workflow [Giro banco](../../.github/workflows/giro-banco.yml) verifica le otto righe di [strati](../../src/certificazione/strati) e la ripetizione in Chromium. Il perimetro è quello dei copioni e delle [eccezioni dichiarate](../../src/certificazione/eccezioni.json). Il verde richiede ogni PG una volta per riga e nessuno scarto residuo.",
        "",
        "| Riga | Che cosa verifica |",
        "|---|---|",
        "| `numeri` | Valori ricalcolati e stampati rispetto alle tabelle e alle formule attese, anche dopo aumenti e concessioni. |",
        "| `situazioni` | Condizioni, spunte e modificatori offerti sui tiri, con i relativi effetti sui valori. |",
        "| `scelte` | Posti, prerequisiti, opzioni offerte, concessioni, risposte effettive e varianti tra parti diverse. |",
        "| `proprieta` | Discesa e risalita di livello, salti, ordine, rimozione e ripresa, copie, esportazione e importazione. |",
        "| `scheda` | Nomi e numeri della scheda e della stampa in italiano e inglese. |",
        "| `comandi` | Scheda montata, piano, classe, selettori e dettagli in entrambe le lingue a 1440 e 375 px. |",
        "| `pannelli` | Linguette e comandi di armi, fabbricazione, magia, compagni e azioni di abilità nelle stesse quattro viste. |",
        "| `salvataggio` | Formato, migrazione, ricalcolo e riapertura di ogni archivio, copioni e copertura dei tipi di gesto. |",
        "| `browser` | [Chromium](../../scripts/qa/certificazione.mjs) ripete i gesti sulla build di produzione in inglese a 1440 × 900. Confronta i 20 salvataggi reali e la riapertura con il test. |",
        "",
        "Il browser copre il percorso desktop di costruzione. Per il layout mobile, gli altri flussi e la sessione GM restano i controlli QA dedicati. Il banco è descritto a parte e non entra nel calcolo del rischio delle tabelle seguenti.",
        "",
    );

    // Zone per rischio
    md.push('## Zone per rischio', '',
        'Rischio = bug storici della zona × **righe senza controllo** (una riga = una categoria o tabella di dati senza alcun test, una coppia categoria×tipo di regola senza verifica per occorrenza, una schermata senza test in italiano né QA di lingua; per la zona layout, senza QA di layout né test sul CSS). Si contano righe e non voci, altrimenti poche categorie enormi decidono tutto. Le zone si sovrappongono (un bug può stare in più zone). «Bug senza controllo» = nessun controllo di quella specie oggi (tabella d); «né test che nomina il bug» = fra quelli, anche nessun test ne cita l\'identificativo (nemmeno una regressione fissata);«buco» = trovato a mano dopo che un controllo di quella specie esisteva.', '',
        table(['#', 'Zona', 'Bug', 'senza controllo', 'senza controllo né test che nomina il bug', 'senza controllo prima di una PR','buchi (da–a)', 'Dati scoperti (solo suite)', 'Regole×categoria senza verifica (occorrenze)', 'Schermate scoperte', 'Righe scoperte', 'Rischio'],
            zones.rows.map((z, i) => [i + 1, z.name, z.bugs, z.noControl, z.noControlNoTest, z.noGuard,`${z.holesAll}–${z.holes}`,`${z.dataOpen}/${z.dataTotal} (${z.dataSuiteOnly})`, `${z.rulesOpen}/${z.rulesTotal} (${z.rulesOccurrences})`, `${z.screensOpen}/${z.screensTotal}`, z.open, z.risk])), '',
        `Bug in nessuna zona: ${zones.unassigned.length ? zones.unassigned.join(', ') : 'nessuno'}.`, '',
        'Esempi di ciò che è scoperto nelle prime zone:', '', ...zones.rows.slice(0, 8).map(z => `- **${z.name}:** ${z.examples.length ? z.examples.join(', ') : 'nessun dato o schermata scoperti (il rischio viene dalle regole)'}`), '');

    // La formula del rischio azzera le zone senza righe di dati o schermate scoperte: la seconda classifica guarda i bug stessi
    md.push('### Seconda classifica: bug senza alcun controllo di quella specie', '',
        'Serve per le zone dove il rischio sopra è basso o zero solo perché non hanno righe da contare (salvataggio, danni e dadi).', '',
        table(['#', 'Zona', 'Bug senza controllo', 'senza controllo prima di una PR', 'su bug', 'buchi (da–a)'],
            [...zones.rows].sort((x, y) => y.noControl - x.noControl || y.holes - x.holes || cmp(x.id, y.id)).map((z, i) => [i + 1, z.name, z.noControl, z.noGuard, z.bugs, `${z.holesAll}–${z.holes}`])), '');

    const known = new Map(d.map(bug => [bug.id, bug]));
    for (const p of PROPOSALS) for (const id of p.bugs) if (!known.has(id)) problems.push(`${p.id} cita un bug che non è nel registro: ${id}`);
    md.push('## Proposte di audit (non costruite)', '',
        'Giudizio scritto nello script (`PROPOSALS`). «Bug dello stesso difetto» è una stima letta sul sintomo del registro, non una prova che il controllo li avrebbe visti. Costo in lotti (una sessione delegata).', '',
        table(['Id', 'Zone', 'Cosa controlla', 'Su quali dati', 'Bug dello stesso difetto', 'Lotti', 'Nota'],
            PROPOSALS.map(p => [p.id, p.zones, `**${p.name}:** ${p.what}`, p.data, p.bugs.map(id => `${id} (${known.get(id)?.area ?? '?'})`).join(', '), p.cost, p.note])), '',
        ...(unproposed.length ? [`**Zone fra le prime 8 per rischio senza una proposta:** ${unproposed.join(', ')}.`, ''] : []));

    md.push('## Controlli K9, K10, K12, K14 (`ANALISI-BUCHI-AUDIT-2.md`)', '', controlTable(), '');

    // (a)
    md.push('## (a) Categorie di dati', '',
        'Per le categorie pf2e «controlla» = il test percorre **tutta** la categoria (getter seguito da `filter`/`map`/`forEach`…, ciclo, spread, assegnazione intera, o la cartella letta per intero): un test che cerca una voce sola non conta. Per le tabelle a mano e i JSON italiani è più debole (il test che li importa o li nomina).', '',
        table(['Tipo', 'Categoria', 'Voci', 'Guardie', 'Audit (audit:effects)', 'Solo suite', 'Esito'],
            a.rows.map(r => [r.kind, r.name, r.count, some(r.guards, 3), some(r.audits, 3), r.suite.length ? `${r.suite.length} file` : '—', r.guards.length ? 'guardia' : r.audits.length ? 'audit' : r.suite.length ? 'solo suite' : '**niente**'])), '',
        `Riepilogo: ${Object.entries(countBy(a.rows, r => (r.guards.length ? 'con guardia' : r.audits.length ? 'solo audit' : r.suite.length ? 'solo suite' : 'niente'))).sort().map(([k, v]) => `${k} ${v}`).join(' · ')}.`, '');

    // (b)
    const checkSum = b.rows.reduce((o, r) => { const x = o[r.category] ??= {}; x[r.check] = (x[r.check] ?? 0) + r.count; return o; }, {});
    const checks = ['ogni occorrenza', 'solo il tipo', 'nessuna', 'ignorata (motivo scritto)'];
    md.push('## (b) Regole Foundry per categoria', '',
        'Conteggi dal blob e da `ancestry-features` **senza** errata e regole aggiunte dall\'app (K16 conta le regole come le carica il loader: i numeri possono differire). «Verifica K16»: `ogni occorrenza` = tipo parziale con rilevatore in una categoria letta; `solo il tipo` = K16 sa solo che il tipo è gestito, nessuna prova per questa categoria; `nessuna` = lettore dedicato, categoria non letta o tipo non gestito.', '',
        '**Compagni ed eidolon non hanno regole Foundry in questa tabella:** i loro dati sono scritti a mano (`src/data/pets.ts`, `src/data/eidolonTemplates.ts` e le tabelle nei moduli `src/utils/*Companion*`, `*eidolon*`; la tabella (a) elenca solo quelle di `src/data`). Le abilità del famiglio vengono invece dai dati Foundry (`familiar-abilities`), lette da codice dedicato (`src/utils/familiarEffects.ts`).', '',
        '### Riepilogo (occorrenze)', '',
        table(['Categoria', ...checks, 'Totale'], Object.keys(checkSum).sort(cmp).map(cat => [cat, ...checks.map(k => checkSum[cat][k] ?? 0), Object.values(checkSum[cat]).reduce((n, v) => n + v, 0)])), '',
        `Chiavi chieste esplicitamente a \`getClassFeatureRules\` per i privilegi di classe: ${b.featureKeys.join(', ') || '—'}.`, '',
        '### Dettaglio', '', table(['Categoria', 'Regola', 'N', 'Il motore', 'Verifica K16', 'Altri audit che la nominano'], b.rows.map(r => [r.category, r.key, r.count, r.engine, r.check, some(r.otherAudits, 2)])), '');

    // (c)
    const itState = s => (s.italian.length ? 'sì' : s.qaLingua ? 'solo QA lingua' : 'niente');
    md.push('## (c) Pagine, finestre e pannelli', '',
        'Elenco: `src/pages` e i componenti con nome `*Modal/Panel/Tab/Page/View/Sheet/Browser/Layout/Header/Column/Sidebar/Tracker/Picker/Dialog/Dashboard/Editor` o `GM*`. «Test in italiano» = un test importa il componente, lo renderizza, contiene `\'it\'` e usa il contesto della lingua (o il dizionario `it`); non prova che il test guardi tutti i testi, e per ' + c.filter(s => s.italian.length && s.looseOnly).length + ' dei «sì» l\'italiano non è impostato in modo riconoscibile (può essere solo un tipo `\'en\' | \'it\'`). Un componente montato solo **dentro** un altro non risulta. «Layout»: un test con happy-dom non misura il layout; contano il QA a mano (`scripts/qa/layout.mjs` e `npm run qa:lingua-layout`, 1440 e 375) e i test che leggono il CSS del componente. «QA lingua» e «QA a mano» contano anche i componenti dichiarati in `CATALOGO[].copre` di `qa:lingua-layout`: è un elenco scritto a mano (la prova automatica dice che la schermata si è aperta, non che ogni componente sia a schermo).', '',
        table(['Lato', 'Totale', 'con test in italiano', 'solo QA lingua', 'senza niente sull\'italiano', 'nel QA di layout', 'senza alcun controllo di layout'],
            ['giocatore', 'GM'].map(side => { const l = c.filter(s => s.side === side); return [side, l.length, l.filter(s => itState(s) === 'sì').length, l.filter(s => itState(s) === 'solo QA lingua').length, l.filter(s => itState(s) === 'niente').length, l.filter(s => s.qaLayout).length, l.filter(s => !s.qaLayout && !s.css.length).length]; })), '',
        table(['Lato', 'Componente', 'Test in italiano', 'Altri test che lo importano', 'Lingua (DOM, a mano)', 'Layout 1440/375'],
            c.map(s => [s.side, s.file.replace(/^src\//, ''), s.italian.length ? some(s.italian.map(short), 2) : '**niente**', s.otherTests.length ? `${s.otherTests.length} file` : '—', s.qaLingua ? 'sì' : '—', s.qaLayout ? 'QA a mano' : s.css.length ? `CSS: ${some(s.css.map(short), 1)}` : '**niente**'])), '');

    // (d)
    const summary = (key, title) => table([title, 'Bug', 'controllo diretto', 'solo parziale', 'nessuno', 'nessuno che gira prima di una PR', 'trovati a mano con il controllo già presente (da–a)'],
        uniq(d.map(x => x[key])).map(v => { const l = d.filter(x => x[key] === v); return [v, l.length, l.filter(x => x.level === 'diretto').length, l.filter(x => x.level === 'parziale').length, l.filter(x => x.level === 'nessuno').length, l.filter(x => !x.inGuards).length, `${l.filter(x => x.holeAll).length}–${l.filter(x => x.hole).length}`]; }));
    md.push('## (d) Registro dei bug', '',
        `${d.length} bug. **${d.filter(x => !x.inGuards).length} non hanno nessun controllo della loro specie che giri prima di una PR** (\`test:guardie\`); ${d.filter(x => x.level === 'nessuno').length} non ne hanno nessuno, in nessun modo. La colonna «Controllo di oggi» dice che **esiste un controllo di quella specie** (per classe, area e, dove scritto, parole della riga): **non** che avrebbe visto quel bug. «Calibrazione» dal registro stesso: ${d.filter(x => x.proven).length} sono stati trovati da un audit o da un test; fra ${d.filter(x => x.holeAll).length} e ${d.filter(x => x.hole).length} sono stati trovati a mano (qa, utente, revisione) quando un controllo di quella specie esisteva già (limite basso: c'erano tutti i suoi file; alto: ce n'era almeno il primo; confronto per data, non per versione). «Test che nomina il bug» = un test cita l\'identificativo (regressione fissata, non un controllo della specie).`, '',
        '### Controlli della mappa', '', table(['Id', 'Cosa', 'Forza', 'Classi', 'Gira', 'Dal', 'Ambito'], CONTROLS.map(x => [x.id, x.name, x.strength, x.classes.join(', ') + (x.areas ? ` (aree: ${x.areas.join(', ')})` : ''), uniq(x.files.map(f => runTag(f, guards))).join(', '), x.since, x.scope])), '',
        ...(notes.length ? ['### Incongruenze del registro', '', `${notes.length} righe usano valori fuori dalla legenda (contano lo stesso): ${notes.join('; ')}.`, ''] : []),
        '### Per area', '', summary('area', 'Area'), '', '### Per classe', '', summary('cls', 'Classe'), '',
        '### Voce per voce', '', table(['Bug', 'Area', 'Classe', 'Fonte', 'Audit (al tempo)', 'Controllo di oggi (specie)', 'Livello', 'Gira prima di una PR', 'Test che nomina il bug'], d.map(x => [x.id, x.area, x.cls, x.source, x.audit, x.controls.join(', ') || '**nessuno**', x.level, x.inGuards ? 'sì' : '**no**', x.pinned ? 'sì' : '—'])), '');

    return { md: md.join('\n') + '\n', problems: uniq(problems), zones: zones.rows, looseItalian: c.filter(s => s.italian.length && s.looseOnly).length,
        counts: { data: a.rows.length, rules: b.rows.length, screens: c.length, bugs: d.length, noControl: d.filter(x => x.level === 'nessuno').length, noGuard: d.filter(x => !x.inGuards).length, holesAll: d.filter(x => x.holeAll).length, holes: d.filter(x => x.hole).length } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const result = await build();
    if (!process.argv.includes('--stampa')) writeFileSync(abs(OUT), result.md, 'utf8');
    console.log(JSON.stringify(result.counts));
    for (const z of result.zones) console.log(`${String(z.risk).padStart(7)}  bug ${String(z.bugs).padStart(3)}  scoperte ${String(z.open).padStart(4)} (dati ${z.dataOpen}, regole ${z.rulesOpen}, schermate ${z.screensOpen})  senza controllo ${z.noControl}  ${z.id}`);
    if (result.problems.length) { console.log(`PROBLEMI (${result.problems.length}):\n  ${result.problems.slice(0, 40).join('\n  ')}`); process.exitCode = 1; }
}
