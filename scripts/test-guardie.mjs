// `npm run test:guardie`: i test «di guardia», cioè quelli che controllano l'intera base di codice (scansioni, ratchet,
// cicli di import, parità IT/EN, glossario, nomi duplicati, fixture QA, copertura) e non una singola funzione.
// I delegati non lanciano la suite completa, quindi questi rossi emergevano solo dopo l'unione: lanciali prima di aprire la PR.
// Tre corse una dopo l'altra (mai in parallelo, limite risorse del PC), sempre con maxForks=2:
//   1. config principale  (vitest.config.ts)          : GUARDIE_MAIN
//   2. config audit       (vitest.audit.config.ts)    : GUARDIE_AUDIT (ratchet con file *.known.ts / baseline)
//   3. config isolata     (vitest.isolated.config.ts) : GUARDIE_ISOLATED (solo scansioni brevi)
// `npm run test:guardie` rigenera prima i dati di gioco (`pretest:guardie` = generate:pf2e-data, come `pretest`: vitest da solo non lo fa).
// Uso: npm run test:guardie             tutte e tre
//      npm run test:guardie -- --skip-audit   salta la corsa audit (la più lenta)
// Quando aggiungi una nuova scansione/ratchet di tutta la base, aggiungila agli elenchi qui sotto: l'elenco sta solo in questo script.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
const vitestBin = resolve(root, 'node_modules', 'vitest', 'vitest.mjs');

export const GUARDIE_MAIN = [
  // parità e qualità delle traduzioni
  'src/i18n/i18nParity.test.ts',
  'src/i18n/glossarioVietati.test.ts',
  'src/i18n/glossarioControbilanciare.test.ts',
  'src/i18n/formeTestiIt.test.ts',
  // azioni collegate senza etichetta dopo «Quando», «Ogni volta che»…: a schermo l'infinito (QA n246, «Quando Destreggiarsi»)
  'src/i18n/collegamentiAzioniConiugati.test.ts',
  // preposizioni articolate maiuscole a metà dei nomi italiani (QA n245, «Furia Alle Strette»)
  'src/i18n/preposizioniNomiIt.test.ts',
  'src/i18n/scansioneIt.test.ts',
  'src/i18n/distanzeInMetriIt.test.ts',
  'src/i18n/tipoDannoIncollatoIt.test.ts',
  'src/i18n/scansioneArticoliIt.test.ts',
  'src/i18n/itDictionaryEnglishScan.test.ts',
  'src/data/i18n/nomiDuplicati.test.ts',
  // stesso privilegio o talento, un solo nome italiano in tutte le tabelle («Riflessi Evasivi» / «Riflessi Elusivi», ~0,1 s)
  'src/data/nomiPrivilegiTalentiParita.test.ts',
  // nomi di incantesimo citati nei testi italiani (etichette dei link comprese) uguali alla mappa
  'src/data/nomiIncantesimiNelleDescrizioni.test.ts',
  'src/data/weaponMaterialNames.test.ts',
  'src/data/runeGradeNamesIt.test.ts',
  'src/data/i18n/descrizioniInglesiConNomeIt.test.ts',
  'src/data/i18n/loadSites.test.ts',
  'src/data/heritageDescriptionsIt.test.ts',
  'src/utils/foundryChoiceLabelGuard.test.ts',
  'src/utils/rollAtomEnglish.test.ts',
  'src/utils/originChoiceVariants.test.ts',
  'src/components/desktop/backgroundToggleNames.test.tsx',
  // tutte le righe con interruttore del pannello, una scheda per fonte (~45 s)
  'src/components/desktop/situationalRowNames.test.ts',
  // Le difese delle reazioni restano spente anche dopo la scelta del tipo.
  'src/utils/kineticistFeats.test.ts',
  'src/utils/backgroundPickedSkills.test.ts',
  'src/utils/originPresetChoices.test.ts',
  'src/components/desktop/backgroundSourceNames.test.tsx',
  'src/components/desktop/rollAtomChoiceNames.test.tsx',
  'src/utils/backgroundLoreNames.test.ts',
  'src/utils/backgroundRepeatableFeats.test.ts',
  'src/utils/repeatableChoiceCopies.test.ts',
  // dadi, tipi, bonus e danni aggiuntivi di ogni Colpo delle forme di battaglia contro il testo dell'incantesimo (~1 s)
  'src/utils/battleFormDanniTesto.test.ts',
  // ogni talento che cita una forma del catalogo apre la linguetta Forma, è negli innati o è escluso col motivo (lista chiusa, ~1 s)
  'src/utils/battleFormFeatCoverage.test.ts',
  // ogni oggetto che nomina una forma di battaglia la dà nella linguetta Forma oppure è escluso col motivo (~5 s)
  'src/data/spellGrantingItemsForms.census.test.ts',
  // ogni oggetto che lancia un incantesimo è registrato, escluso col motivo o nell'elenco da fare che può solo calare (~1 s)
  'src/data/itemSpells.census.test.ts',
  // modificatori delle armi impugnate su tutto il catalogo (~1 s)
  'src/utils/weaponFlatModifiers.test.ts',
  // cricchetto sulle note delle armi non ancora mostrate (~1 s)
  'src/utils/weaponNotes.test.ts',
  'src/data/monsterAbilityGlossary.test.ts',
  'src/data/necromanteTerminology.it.test.ts',
  'src/utils/descriptionRawFormulaScan.test.ts',
  'src/utils/featLoreScan.test.ts',
  'src/utils/descriptionResidualMarkupScan.test.ts',
  // CD, «base» e spazi dei tiri salvezza in tutte le descrizioni, testo semplice e vista ricca (QA n240, ~2 s)
  'src/utils/descriptionSaveTextScan.test.ts',
  // flat check = «prova semplice» in tutti i testi, niente «tiro puro» né articoli al maschile (QA n240 FL13, ~13 s)
  'src/i18n/flatCheckTermScan.test.ts',
  // drained = «Risucchiato» in tutti i testi, etichette dei link comprese (QA n241 FL4, manuali italiani 2026-12-22, ~15 s)
  'src/i18n/drainedTermScan.test.ts',
  // enfeebled = «Indebolito», mai «Infiacchito» / «Debilitato N» né quelle etichette sui link; nessun nome di condizione attaccato al grado («Indebolito1») (QA n241, revisione #491, manuali italiani 2026-12-22; ~15 s)
  'src/i18n/enfeebledTermScan.test.ts',
  // condizioni accordate col soggetto femminile o plurale, cricchetto con baseline dei falsi positivi (QA n241 KO #9, ~1 s)
  'src/i18n/condizioniAccordateScan.test.ts',
  // testi delle creature: Esibizione / Intimidazione / «Sapienza (X)» (lotto uniformazioni-notte, ~2 s)
  'src/i18n/creatureSkillNamesItScan.test.ts',
  'src/utils/monsterTextItScan.test.ts',
  // tratti di allineamento delle creature mai mostrati: le viste passano dal filtro di monsterDisplay (QA n241 FL5, FL11)
  'src/utils/creatureAlignmentTraits.guard.test.ts',
  'src/utils/spellDamageLocalizeScan.test.ts',
  // incantesimi e impulsi di sola cura di tutto il dato dicono «Guarigione» (QA n264)
  'src/utils/spellHealingLabel.test.ts',
  // i tiri letti dal testo di tutti gli incantesimi risolvono @item.rank (fix tiri di guarigione)
  'src/utils/spellDescriptionRank.test.ts',
  'src/utils/seguiti3ItalianResidue.test.ts',
  'src/utils/spiritDamageTypeIt.test.ts',
  // scansioni del codice e dell'architettura
  'src/utils/importCycles.test.ts',
  'src/utils/localizedEntityTextScan.test.ts',
  'src/utils/jsxEnglishCallsScan.test.ts',
  'src/utils/italianLiteralPropsScan.test.ts',
  'src/utils/traitLabel.test.ts',
  'src/data/magusItalianNames.test.ts',
  'src/utils/storageWritesScan.test.ts',
  // la formula del modificatore di caratteristica sta solo in abilityModifier.ts (~0,4 s)
  'src/utils/abilityModifier.scan.test.ts',
  'src/utils/proficiencyBonus.scan.test.ts',
  // boundApparitions (per posizione, con posti vuoti e parcheggiati) si legge solo nel modulo dell'Animista
  'src/utils/animistBoundReadsScan.test.ts',
  'src/utils/testResetModulesScan.test.ts',
  'src/utils/rawFeatsReads.audit.test.ts',
  'src/utils/featLevelReaders.audit.test.ts',
  'src/utils/grantedFeatLevels.audit.test.ts',
  'src/utils/archetypeFixtureScan.test.ts',
  'src/data/effectLibraryChecklist.test.ts',
  'src/utils/printSpellsPanelParity.test.ts',
  'src/styles/printCss.test.ts',
  // soglie di larghezza senza buchi per i viewport frazionari: max-width (N − 0,02)px sotto una min-width N (~1 s)
  'src/styles/soglieMedia.test.ts',
  // .section-title e classi sorelle solo dentro il contenitore della finestra (QA n260, ~1 s)
  'src/components/desktop/classiCondiviseModali.test.ts',
  'src/hooks/useEscapeToClose.dom.test.tsx',
  // bersagli di tocco su tablet e «Chiudi» di tutte le finestre di classe (~1 s)
  'src/styles/tabletTouch.css.test.ts',
  // ogni var() senza ripiego punta a una variabile CSS definita (~1 s)
  'src/styles/variabiliCss.test.ts',
  // contrasto delle coppie testo/fondo dichiarate nei fogli di stile, con elenco dei noti che può solo accorciarsi (~1 s)
  'src/styles/contrastoCss.test.ts',
  'src/icons/registry.test.ts',
  // copertura, orfani, ratchet e fixture
  'src/utils/qaFixtures.test.ts',
  'src/utils/situationalToggleCoverage.audit.test.ts',
  'src/utils/situationalToggles.orphans.test.ts',
  'src/utils/rollOptionToggleName.coverage.test.ts',
  'src/data/impulseEffectCoverage.test.ts',
  'src/data/innateSpellSourcesOrphans.test.ts',
  'src/data/innateSpellConditions.test.ts',
  'src/data/gameRuleValidator.ratchet.test.ts',
  'src/utils/__reference__/ratchet.test.ts',
  'src/utils/__reference__/referenceCharacters.test.ts',
  'src/utils/__reference__/levelRoundTrip.test.ts',
  // rilievi della revisione di #164: rilevatori di talenti su tutto il catalogo e chiusura statica dell'avvio (legge i sorgenti)
  'src/utils/featIdDetectors.test.ts',
  'src/startupClosure.test.ts',
  // banco di certificazione: inventario e piano di Ladro e Bardo, solo dati (un talento di classe nuovo senza posto si vede qui, ~15 s)
  'src/certificazione/banco/piano.test.ts',
  // banco dati: tutto il catalogo contro i JSON grezzi, nomi e testi italiani (~8 s) e danni degli incantesimi a ogni rango (~1 s)
  'src/certificazione/dati/testi.test.ts',
  'src/certificazione/dati/danni.test.ts',
  // e: danni scritti solo nel testo (~1 s), collegamenti che si risolvono (~8 s), etichette e descrizioni col glossario (~12 s)
  'src/certificazione/dati/danniTesto.test.ts',
  'src/certificazione/dati/collegamenti.test.ts',
  'src/certificazione/dati/etichette.test.ts',
  // cicli tra chunk di produzione (pagina bianca «Cannot access before initialization», 2026-12-09): il ciclo vero lo ferma `vite build`
  // (plugin chunkCycleGuard); qui la guardia statica: classProgressions.ts resta foglia e la regola del chunk resta in vite.config.ts
  'src/utils/chunkCycles.test.ts',
  // ricalcolo idempotente su tutte le fixture e su una scheda per classe (~20 s): un passo che legge dati di un passo successivo si vede solo qui
  'src/utils/recalcIdempotent.test.ts',
  // scansione di tutti i testi italiani di incantesimi e talenti (B603, ~1 s)
  'src/data/i18n/unitaCubicheIt.test.ts',
  // un solo nome italiano per Healing Potion e per Bound in Death, in tutti i testi (~1 s)
  'src/data/i18n/nomiPozioneLegato.test.ts',
  // privilegi di classe linkati senza etichetta: ognuno ha un nome italiano, in tutti i testi (QA n261, ~1 s)
  'src/utils/qaN261Testi.test.ts',
  // testi italiani delle creature: mai «Punti Ferita di guarigione» (~0,3 s)
  'src/data/i18n/guarigioneCreature.test.ts',
];

// Ratchet e copertura in src/audit (config vitest.audit.config.ts, include solo *.audit.test.ts di src/audit).
export const GUARDIE_AUDIT = [
  'src/audit/ruleCoverage.audit.test.ts',
  'src/audit/loader.fidelity.audit.test.ts',
  'src/audit/featSlugOnly.audit.test.ts',
  'src/audit/featSlugUnknown.audit.test.ts',
  'src/audit/featSlugConstants.audit.test.ts',
  'src/audit/featSlugClassFeature.audit.test.ts',
  'src/audit/classIdText.audit.test.ts',
  'src/audit/rangeRules.audit.test.ts',
  'src/audit/featLevelGate.audit.test.ts',
  // ogni *.known.ts, *-noti.json e *.baseline.json è nel registro di obsidian:esporta o nelle esclusioni motivate (statica)
  'src/audit/elenchiNoti.audit.test.ts',
  // regole dello scanner del testo italiano a schermo sulle stringhe dei bug storici
  'src/audit/testoItLib.audit.test.ts',
  // il giro a schermo del testo italiano, nel solo campione (inglese a schermo, componenti nuovi non montati): +127 s sulla corsa audit
  // (61 → 188 s, misura del 2026-12-11, fix-materiali-it). Aggiunto dopo due rossi portati da PR che nessun delegato aveva visto
  'src/audit/testoIt.audit.test.ts',
  // ogni elenco di tipi di danno scritto nel codice, contro i tipi del Remaster (legge i sorgenti, ~13 s)
  'src/audit/tipiDanno.audit.test.ts',
  // campi delle regole dei dati che nessuno legge, contro le liste note (ruleFields.known.ts, ~30 s)
  'src/audit/ruleFields.audit.test.ts',
];

// Isolati ma brevi: scansione dei moduli del caricamento iniziale (vedi AGENTS.md, gameDataModuleScan).
export const GUARDIE_ISOLATED = [
  'src/gameDataModuleScan.test.ts',
  // lotti dei testi delle creature: nessun pack fuori tabella, file nel sotto-lotto giusto, sotto-lotti chiusi a 0 (scandisce il bestiario, ~45 s)
  'src/utils/creatureTextLots.test.ts',
  // righe composte delle creature della tranche 1 in italiano, cricchetto a lista chiusa (creature N4, ~20 s).
  // Esclusa dalla config principale (252c5e7e1, memoria): nell'elenco principale non girava affatto (84 file annunciati, 83 eseguiti).
  'src/utils/monsterRowsItScan.test.ts',
];

const forks = ['--poolOptions.forks.minForks=1', '--poolOptions.forks.maxForks=2'];
const skipAudit = process.argv.includes('--skip-audit');

const runs = [
  { label: 'principale', cfg: [], files: GUARDIE_MAIN },
  ...(skipAudit ? [] : [{ label: 'audit', cfg: ['--config', 'vitest.audit.config.ts'], files: GUARDIE_AUDIT }]),
  { label: 'isolati', cfg: ['--config', 'vitest.isolated.config.ts'], files: GUARDIE_ISOLATED },
];

// Un file elencato e poi rinominato/cancellato farebbe passare la corsa in silenzio (vitest ignora i filtri senza corrispondenza).
const missing = runs.flatMap(r => r.files).filter(f => !existsSync(resolve(root, f)));
if (missing.length) {
  console.error(`test:guardie — file elencati in scripts/test-guardie.mjs ma assenti:\n  ${missing.join('\n  ')}`);
  process.exit(2);
}

// Un file della corsa principale che vitest.config.ts esclude (elencato per nome in `exclude`) non gira affatto, sempre in silenzio:
// va nella corsa isolata. Successo con monsterRowsItScan (84 file annunciati, 83 eseguiti).
const mainConfig = readFileSync(resolve(root, 'vitest.config.ts'), 'utf8');
const excludedMain = GUARDIE_MAIN.filter(f => mainConfig.includes(`'${f}'`));
if (excludedMain.length) {
  console.error(`test:guardie — file della corsa principale esclusi da vitest.config.ts (spostali in GUARDIE_ISOLATED):\n  ${excludedMain.join('\n  ')}`);
  process.exit(2);
}

const t0 = Date.now();
const failed = [];
for (const r of runs) {
  const t = Date.now();
  console.log(`\n=== test:guardie — corsa ${r.label} (${r.files.length} file) ===`);
  const res = spawnSync(process.execPath, [vitestBin, 'run', ...r.cfg, ...forks, ...r.files], { cwd: root, stdio: 'inherit' });
  const sec = Math.round((Date.now() - t) / 1000);
  console.log(`=== corsa ${r.label}: ${res.status === 0 ? 'verde' : 'ROSSA (exit ' + res.status + ')'} in ${sec} s ===`);
  if (res.status !== 0) failed.push(r.label);
}
console.log(`\ntest:guardie — ${failed.length ? 'ROSSO: ' + failed.join(', ') : 'tutto verde'} in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
