/**
 * Audit (cricchetto): chi può leggere i talenti con `getActiveFeats(...)`, che NON filtra per livello.
 *
 * Perche': il builder tiene nell'elenco anche i talenti sopra il livello attuale (AGENTS.md, «Builder-mode invariant»): la voce resta, ma
 * non deve dare nessun effetto. `getActiveFeats` toglie solo gli archetipi inattivi (Archetipo Gratuito spento); il livello e' a carico
 * di chi legge. Chi RILEVA un talento per dargli un effetto passa da `getEffectiveFeats` (featSlotUsage.ts) o da
 * `characterHasEffectiveFeatId` (featIdMatch.ts): e' il caso di `hasTrickMagicItem` (docs/report/casi-mai-coperti.md) e dei 23 rilevatori
 * corretti in docs/report/rilevatori-livello.md (`featLevelDetectors.test.ts` li prova uno a uno).
 *
 * Cosa controlla (per FILE, come `rawFeatsReads.audit.test.ts`):
 * 1. ogni file che chiama `getActiveFeats(` sta in READERS con il numero esatto di chiamate e il PERCHE' e' lecito: o filtra il livello nella
 *    stessa funzione (`livello-inline`), o e' un elenco/contatore/piano/avviso che deve vedere anche le voci pianificate, o delega a chi
 *    filtra. Un file nuovo, o una chiamata in piu', rende rosso il test: chi aggiunge un rilevatore sceglie `getEffectiveFeats` o scrive qui
 *    la ragione (dopo aver letto il report). Una riga con meno chiamate di quante dichiara (file migrato, riga da togliere) e' rossa anch'essa:
 *    l'elenco non invecchia.
 * 2. `characterHasFeatId` (possesso SENZA livello) non si usa fuori da featIdMatch.ts: i rilevatori usano `characterHasEffectiveFeatId`.
 *    Il filtro di una voce presa a mano per un elenco si scrive con `getActiveFeats` (e finisce in READERS).
 * 3. Il cricchetto non si aggira: gli import si leggono (`characterHasFeatId as x` e `getActiveFeats as x` sono rossi) e `getActiveFeats` si
 *    conta anche senza parentesi (`.map(getActiveFeats)`, `const f = getActiveFeats`). `scanSource` e' pura e provata con sorgenti finti.
 *
 * Come si legge una riga: `'percorso': n` = n chiamate, tutte `livello-inline`; `'percorso': [n, tipo, motivo]` per le altre.
 * Sono esclusi i test, i dati grezzi (data/pf2e, module, scripts, util), `src/audit` e `utils/__fixtures__` (scaffolding di prova).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = join(process.cwd(), 'src');

const SKIP_PREFIXES = ['data/pf2e', 'data/module', 'data/scripts', 'data/util', 'audit/', 'utils/__fixtures__'];

/** File che DEFINISCONO i due helper: non sono lettori */
const DEFINITIONS = new Set(['utils/featSlotUsage.ts', 'utils/featIdMatch.ts']);

type Kind =
    | 'livello-inline' // filtra `level` della voce contro il livello del PG nella stessa funzione
    | 'elenco' // elenco o contatore per livello: deve vedere anche le voci pianificate
    | 'piano' // prerequisiti, opzioni di scelta, avvisi: valutati sullo slot, non un effetto
    | 'callee' // passa le voci a chi filtra il livello
    | 'derivato' // genera voci concesse: niente filtro, o la voce apparirebbe e sparirebbe cambiando livello (B723)
    | 'equivalente' // il controllo di livello c'e' gia' per costruzione
    | 'misto' // piu' chiamate di tipo diverso: il motivo le distingue
    | 'aperto'; // decisione da prendere (docs/report/rilevatori-livello.md)

type Entry = number | [count: number, kind: Kind, reason: string];

const READERS: Record<string, Entry> = {
    // --- Modali e pannelli ---
    'components/desktop/DruidModal.tsx': [3, 'elenco', 'schede dei talenti d\'ordine nel modale: mostra anche le voci pianificate'],
    'components/desktop/GuardianModal.tsx': [1, 'elenco', 'elenco dei talenti del Guardiano per livello; le posture usano gia\' getEffectiveFeats (riga sopra)'],
    'components/desktop/ImpulsePanel.tsx': [2, 'callee', 'passa le voci a hasSafeElementsFeat / getBlastFeatAccess, che filtrano il livello (kineticistBlast.ts)'],
    'components/desktop/KineticistModal.tsx': 1,
    'components/desktop/MyAllyOffersSection.tsx': 1,
    'components/desktop/NecromancerModal.tsx': 1,
    'components/desktop/RunesmithModal.tsx': [1, 'elenco', 'scheda talenti del modale (Fabbro delle Rune): elenco con anche le voci pianificate'],
    'components/desktop/SummonModifiersPanel.tsx': [1, 'callee', 'getAvailableSummonModifiers filtra il livello in summonModifiers.hasFeat'],
    'components/desktop/SummonPickerModal.tsx': [1, 'callee', 'getExtraSummonSources filtra il livello (hasFearsomeFamiliar)'],
    'components/desktop/summonPickerLogic.ts': [1, 'callee', 'le fonti da oggetto ricalcolate come in SummonPickerModal: il livello dei talenti (Ingannare) lo filtra getEffectiveFeats'],
    // --- Dati ---
    'data/classGrantedSpells.ts': [1, 'equivalente', 'le Muse del Bardo sono talenti del 1° livello (privilegio di classe): non c\'e\' livello sotto cui valgano meno'],
    'data/devotionSpellSources.ts': 4,
    // --- Utilita' ---
    'utils/activeRules.ts': 2,
    'utils/agileShieldGrip.ts': 1,
    'utils/alchemicalCraftingFormulas.ts': [1, 'piano', 'opzioni di formule: «keep higher-level choices available in builder mode» (scritto nel modulo)'],
    'utils/alchemicalFamiliar.ts': 1,
    'utils/alchemistBombs.ts': 1,
    'utils/allyOfferChoices.ts': 1,
    'utils/championAuraAllies.ts': 1,
    'utils/ancestryBackgroundEffects.ts': 1,
    'utils/archetypeChoiceOptions.ts': [1, 'piano', 'alimenta i selettori dei domini dell\'Oracolo (opzioni del piano); la focalizzazione dei domini passa da archetypeSpellFeats, che filtra'],
    'utils/archetypeDedication.ts': [6, 'piano', 'tracciamento e ordine delle Dedizioni su tutti i livelli (regole di scelta del piano)'],
    'utils/archetypeDomainFeats.ts': 1,
    'utils/archetypeSpellFeats.ts': [7,'misto', 'getOwnQiSpellFeats serve anche alla riga del piano (talenti qi pianificati sopra il livello): withQiTraditionInUse, che ne deriva numeri, filtra il livello; le altre filtrano'],
    'utils/aristocraticArms.ts': 1,
    'utils/auraDefaultOn.ts': 1,
    'utils/barbarianFeatEffects.ts': 1,
    'utils/barbarianFuryFeat.ts': 1,
    'utils/barbarianRage.ts': 3,
    'utils/bardComposition.ts': 1,
    'utils/bardFeatEffects.ts': 1,
    'utils/beastLord.ts': 4,
    'utils/bloodlineSkills.ts': 1,
    'utils/championFeatEffects.ts': 3,
    'utils/championSimpleFeats.ts': [3, 'elenco', 'elenco e contatori dei talenti del Campione per livello: vedono anche le voci pianificate'],
    'utils/classFeatEntries.ts': 1,
    'utils/classSpellExtras.ts': [2, 'misto', 'riga 73 filtra il livello; riga 304 (Maker of Miracles, talento di 20° dietro `level >= 20`) e\' equivalente'],
    'utils/clericDivineFont.ts': 3,
    'utils/clericDomainSystem.ts': 2,
    'utils/clericReminders.ts': 1,
    'utils/clericSyncretism.ts': 1,
    'utils/clericWeapon.ts': 1,
    'utils/commanderTactics.ts': [2, 'misto', 'countFeat filtra il livello (inline); dedicationFolioGrowsAt decide le righe «Tattiche» del piano, che valgono anche per i livelli pianificati'],
    'utils/craftingSlots.ts': 1,
    'utils/customEffects.ts': 1,
    'utils/customPack.ts': [1, 'piano', 'avviso dei requisiti di un talento del Pacchetto Personale (non un effetto)'],
    'utils/dedicationSpellcasting.ts': [2, 'misto', 'riga 166 filtra il livello; choiceStrings (152) legge solo le Dedizioni gia\' passate dal filtro di getDedicationSpellcastingList'],
    'utils/deepLore.ts': 1,
    'utils/dinamoModular.ts': 1,
    'utils/dragonDisciple.ts': 7,
    'utils/druidGaps.ts': 1,
    'utils/druidOrderSystem.ts': 3,
    'utils/druidSimpleFeats.ts': [2, 'elenco', 'elenchi e contatori d\'ordine e di classe: devono vedere anche le voci pianificate (scritto nel modulo)'],
    'utils/dwarfEnergyEmanation.ts': 1,
    'utils/effectInstances.ts': [1, 'piano', 'livello minimo a cui l\'effetto e\' disponibile (Math.max col livello della voce): calcolo del piano'],
    'utils/effectSuggestions.ts': 2,
    'utils/eldritchShotStrike.ts': 1,
    'utils/elementalWrath.ts': 2,
    'utils/exemplarIkons.ts': 1,
    'utils/exemplarImmanence.ts': 2,
    'utils/exemplarSimpleFeats.ts': 1,
    'utils/exemplarSpark.ts': 3,
    'utils/facelessTrickster.ts': 1,
    'utils/featChoiceOptions.ts': [3, 'misto', 'righe 230 e 684 filtrano il livello; riga 101 valuta i predicati delle opzioni di scelta (piano, anche per slot sopra il livello attuale)'],
    'utils/featDailyPicks.ts': [6, 'misto', 'righe 194 e 204 filtrano il livello; featRule* e isFeatOwnOptionAtom sono chiamati solo per regole gia\' attive (filtrate da activeRules)'],
    'utils/featFrequency.ts': [1, 'elenco', 'nota di frequenza di un talento mostrato (anche pianificato)'],
    'utils/featGrantedActions.ts': [3, 'misto', 'riga 41 filtra il livello; getGrantedActionRows (155-156) produce le righe del piano per livello (levelSections)'],
    'utils/featPlanChoices.ts': [4, 'misto', 'riquadri del Piano, anche per talenti sopra il livello: decide se chiedere la tradizione di Speaker\'s Defense (l\'effetto lo da\' il lettore degli innati, che filtra il livello); la risposta su drago o peccato del talento seguito si legge fino al livello dello slot; per i Potenziamenti dell\'Automa il livello dello slot del talento potenziato e le scelte valide contano anche i talenti pianificati (gli effetti li da\' la scheda, con getEffectiveFeats)'],
    'utils/featPredicates.ts': [1, 'aperto', 'processRollOptions serve anche alle scelte del piano (featChoiceOptions) con la scheda reale: filtrare per livello rompe i predicati degli slot sopra il livello attuale; decisione aperta nel report'],
    'utils/featProficiencies.ts': 1,
    'utils/featSkillEffects.ts': 3,
    'utils/featSkillGrantWalk.ts': [4, 'misto', 'patrono, mistero e scelta propria filtrano il livello; il contesto legge solo le concessioni (grantedBy) di un talento, gia\' allineate alla voce che concede'],
    'utils/fighterCombatFlexibility.ts': 1,
    'utils/fighterSimpleFeats.ts': [3, 'elenco', 'elenco e contatori dei talenti del Guerriero per livello: vedono anche le voci pianificate'],
    'utils/fistStrike.ts': 2,
    'utils/focusCalculator.ts': 1,
    'utils/ghostArchetype.ts': 3,
    'utils/grantedCritSpec.ts': [1, 'callee', 'legge la scelta di una regola di talento gia\' attiva (filtrata da activeRules)'],
    'utils/grantedUnarmedStrikes.ts': 1,
    'utils/impulsePanelState.ts': 1,
    'utils/initiativeSkill.ts': 1,
    'utils/initiativeSubstitution.ts': 1,
    'utils/initiativeTiebreak.ts': 1,
    'utils/inventorActionDamage.ts': 1,
    'utils/investigatorSimpleFeats.ts': [1, 'elenco', 'elenco dei talenti di classe dell\'Investigatore (slot della sua classe): vede anche le voci pianificate'],
    'utils/kineticistBlast.ts': 2,
    'utils/kineticistDedicationElements.ts': 1,
    'utils/magicalKnowledge.ts': 1,
    'utils/magusSimpleFeats.ts': [1, 'elenco', 'contatore dei talenti del Magus per il riepilogo per livello'],
    'utils/magusSpellcasting.ts': 1,
    'utils/mindSmithWeapon.ts': 1,
    'utils/monkFlurry.ts': 1,
    'utils/monkStrikeAlterations.ts': 1,
    'utils/multifariousMuse.ts': [1, 'elenco', 'contatore del builder («presa 3 volte»): una copia pianificata consuma comunque una delle tre prese (scritto nel modulo)'],
    'utils/necromancerSimpleFeats.ts': 1,
    'utils/necromancerThralls.ts': 1,
    'utils/oracleChoices.ts': 1,
    'utils/oracleExtras.ts': 1,
    'utils/oracleMysteryFeat.ts': [1, 'derivato', 'genera il talento concesso dal mistero: niente filtro di livello, o la voce apparirebbe e sparirebbe cambiando livello (scritto nel modulo, B723)'],
    'utils/oracleSimpleFeats.ts': [3, 'elenco', 'elenchi e contatori dei talenti dell\'Oracolo (modale e piano)'],
    'utils/preparedSlots.ts': 1,
    'utils/prereqValidator.ts': [13, 'piano', 'prerequisiti: valutati sulla vista al livello dello slot (characterAtLevel) o come avvisi; hasVersatilePerformance (effetto) e\' gia\' passato a getEffectiveFeats'],
    'utils/qiSpellDamageTypes.ts': 1,
    'utils/rangerSimpleFeats.ts': [2, 'elenco', 'elenco e contatore dei talenti del Ranger per livello'],
    'utils/recalcAbilitiesSkills.ts': 1,
    'utils/recalcDefenses.ts': 1,
    'utils/recalcMovementSenses.ts': 3,
    'utils/runesmithFamiliar.ts': 1,
    'utils/sorcererBloodMagicEffects.ts': 1,
    'utils/sorcererBloodlineSpells.ts': 1,
    'utils/sorcererCrossblood.ts': 1,
    'utils/sorcererEvolutions.ts': 3,
    'utils/spellDamageMaterial.ts': 1,
    'utils/spellSources.ts': 1,
    'utils/spellcastingRankRules.ts': 1,
    'utils/strikeMap.ts': 1,
    'utils/strikeReach.ts': 1,
    'utils/strikeTraitToggles.ts': 1,
    'utils/summonModifiers.ts': 1,
    'utils/summonSources.ts': 1,
    'utils/summonerDedication.ts': 1,
    'utils/summonerEidolon.ts': [1, 'elenco', 'contatore delle evoluzioni mostrato nel modale dell\'Evocatore'],
    'utils/thaumaturgeSimpleFeats.ts': [1, 'elenco', 'elenco dei talenti di classe del Taumaturgo (slot della sua classe): vede anche le voci pianificate'],
    'utils/treatWounds.ts': 1,
    'utils/unmetFeatPrereqs.ts': [1, 'piano', 'avviso delle Dedizioni senza prerequisito (non un effetto)'],
    'utils/vishkanyaVenom.ts': 1,
    'utils/weaponFamiliarity.ts': 1,
    'utils/witchSpells.ts': 3,
    'utils/wizardBond.ts': 1,
    'utils/wizardSimpleFeats.ts': [2, 'elenco', 'elenco e contatore dei talenti di classe del Mago (slot della sua classe), anche per livello: vedono anche le voci pianificate'],
    'utils/wizardSpellshape.ts': 2,
    'utils/wizardThesisTools.ts': [1, 'derivato', 'genera il talento Familiar concesso dalla tesi: niente filtro di livello (scritto nel modulo)'],
};

const countOf = (entry: Entry): number => (typeof entry === 'number' ? entry : entry[0]);

/** Il codice di una riga senza il commento di coda; vuota per le righe di commento di blocco (`*`, `/*`) */
function codeOf(line: string): string {
    if (/^\s*(\/?\*)/.test(line)) return '';
    return line.replace(/\/\/.*$/, '');
}

interface SourceScan {
    /** occorrenze di `getActiveFeats` nel codice (chiamate E riferimenti senza parentesi, import esclusi) */
    active: number;
    /** `characterHasFeatId` presente nel codice o in un import (anche rinominato: `import { characterHasFeatId as x }`) */
    hasFeatId: boolean;
    /** `getActiveFeats as x` in un import: il nome nuovo non si vede piu' */
    aliased: boolean;
}

/**
 * Scansione di UN sorgente (pura: i test la provano con sorgenti finti). Gli import si leggono, non si saltano: un import rinominato
 * (`characterHasFeatId as hasActiveFeat`, `getActiveFeats as x`) farebbe sparire le chiamate dal conteggio per nome.
 */
export function scanSource(text: string): SourceScan {
    const code = text.split(/\r?\n/).map(codeOf).join('\n');
    // \r?\n: alcuni file del repo hanno le fine riga CRLF (con `\r` il `.*$` del commento di coda non arriva a fine riga)
    const importRe = /^\s*import\b[^;]*?\bfrom\s*['"][^'"]+['"]/gm;
    const imports = code.match(importRe) ?? [];
    const body = code.replace(importRe, '');
    const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;
    return {
        active: count(/\bgetActiveFeats\b/g, body),
        hasFeatId: /\bcharacterHasFeatId\b/.test(body) || imports.some(i => /\bcharacterHasFeatId\b/.test(i)),
        aliased: imports.some(i => /\bgetActiveFeats\s+as\b/.test(i)),
    };
}

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const rel = relative(SRC_ROOT, full).split(sep).join('/');
        if (SKIP_PREFIXES.some(p => rel === p || rel.startsWith(p.endsWith('/') ? p : `${p}/`))) continue;
        if (statSync(full).isDirectory()) sourceFiles(full, out);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !DEFINITIONS.has(rel)) out.push(full);
    }
    return out;
}

function scan(): { active: Record<string, number>; hasFeatId: string[]; aliased: string[] } {
    const active: Record<string, number> = {};
    const hasFeatId: string[] = [];
    const aliased: string[] = [];
    for (const file of sourceFiles(SRC_ROOT)) {
        const rel = relative(SRC_ROOT, file).split(sep).join('/');
        const found = scanSource(readFileSync(file, 'utf8'));
        if (found.active > 0) active[rel] = found.active;
        if (found.hasFeatId) hasFeatId.push(rel);
        if (found.aliased) aliased.push(rel);
    }
    return { active, hasFeatId, aliased };
}

describe('scanSource: i modi di aggirare il cricchetto (sorgenti finti)', () => {
    it('import rinominato di characterHasFeatId (anche su piu\' righe) e chiamata col nome nuovo', () => {
        expect(scanSource("import { characterHasFeatId as hasActiveFeat } from './featIdMatch';\nconst x = hasActiveFeat(c, 'a');").hasFeatId).toBe(true);
        expect(scanSource("import {\n    featIdMatches,\n    characterHasFeatId as hasActiveFeat,\n} from './featIdMatch';\n").hasFeatId).toBe(true);
        expect(scanSource("import { characterHasEffectiveFeatId as hasActiveFeat } from './featIdMatch';\nhasActiveFeat(c, 'a');").hasFeatId).toBe(false);
    });

    it('getActiveFeats rinominato in un import', () => {
        expect(scanSource("import { getActiveFeats as feats } from './featSlotUsage';\nfeats(c);").aliased).toBe(true);
        expect(scanSource("import {\n    getActiveFeats as feats,\n} from './featSlotUsage';").aliased).toBe(true);
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';").aliased).toBe(false);
    });

    it('getActiveFeats passato o salvato senza parentesi conta come lettura; l\'import e i commenti no', () => {
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';\nconst list = chars.map(getActiveFeats);").active).toBe(1);
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';\nconst read = getActiveFeats;\nread(c);").active).toBe(1);
        expect(scanSource("import {\n    getActiveFeats,\n} from './featSlotUsage';\n// getActiveFeats(c) nel commento\n/**\n * getActiveFeats(c)\n */\nconst a = getActiveFeats(c) && getActiveFeats(d);").active).toBe(2);
        expect(scanSource("import { getEffectiveFeats } from './featSlotUsage';\nconst a = getEffectiveFeats(c);").active).toBe(0);
    });

    it('fine riga CRLF: il commento di coda non nasconde la riga dopo', () => {
        expect(scanSource("const a = 1; // nota\r\nconst b = getActiveFeats(c);\r\n").active).toBe(1);
    });
});

describe('lettori di talento senza filtro di livello (getActiveFeats)', () => {
    const { active, hasFeatId, aliased } = scan();

    it('getActiveFeats non si importa con un altro nome (il nome nuovo non si vedrebbe piu\')', () => {
        expect(aliased).toEqual([]);
    });

    it('ogni file che chiama getActiveFeats e\' in READERS con il numero esatto di chiamate', () => {
        const fresh = Object.keys(active).filter(f => !(f in READERS))
            .map(f => `${f} (${active[f]} chiamate): usa getEffectiveFeats se rilevi un talento per dargli un effetto; altrimenti scrivi la ragione in READERS`);
        const wrong = Object.keys(active).filter(f => f in READERS && active[f] !== countOf(READERS[f]))
            .map(f => `${f}: ${active[f]} chiamate, in READERS ne risultano ${countOf(READERS[f])}: la chiamata nuova filtra il livello o e' un elenco? Aggiorna la riga solo dopo averlo deciso`);
        expect([...fresh, ...wrong]).toEqual([]);
    });

    it('nessuna riga di READERS e\' vecchia (file migrato o sparito)', () => {
        const stale = Object.keys(READERS).filter(f => !(f in active)).map(f => `${f}: nessuna chiamata a getActiveFeats, togli la riga`);
        expect(stale).toEqual([]);
    });

    it('ogni motivo e\' scritto e il tipo «aperto» e\' uno solo, dichiarato', () => {
        const noReason = Object.entries(READERS).filter(([, e]) => typeof e !== 'number' && e[2].trim().length < 15).map(([f]) => f);
        expect(noReason).toEqual([]);
        const open = Object.entries(READERS).filter(([, e]) => typeof e !== 'number' && e[1] === 'aperto').map(([f]) => f);
        expect(open).toEqual(['utils/featPredicates.ts']);
    });

    it('characterHasFeatId (possesso senza livello) non si usa fuori da featIdMatch.ts: i rilevatori usano characterHasEffectiveFeatId', () => {
        expect(hasFeatId).toEqual([]);
    });
});
