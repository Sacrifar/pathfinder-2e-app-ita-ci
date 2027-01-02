/**
 * Audit: ogni talento PG con una RollOption `toggleable` deve avere un posto nel pannello situazionale.
 *
 * Per ogni talento di getFeats() con una regola `RollOption` `toggleable` (booleana: `toggleable: true`) il test costruisce un
 * personaggio di livello 20 con quel solo talento, piu' la Dedizione che un talento d'archetipo richiede (la classe e l'ascendenza si deducono dai tratti del talento, altrimenti Guerriero)
 * e controlla che la sua opzione compaia nel pannello (SituationalEffectsPanel):
 *   - come GRUPPO di `collectSituationalEffects` (`group.toggle === option`: la spunta che accende gli effetti), oppure
 *   - come SCELTA giornaliera/del momento (`listFeatDailyPicks`: opzioni con `suboptions`).
 * Non corregge nulla: l'elenco dei mancanti sta in KNOWN_MISSING, una riga per `talento|opzione`, col motivo.
 *   - `da implementare (alta|media|bassa): …`: buco vero. Gravita' stimata dalle regole che stanno sotto l'opzione e non vengono
 *     offerte: alta = numeri (DamageDice, FlatModifier, Resistance, velocita', sensi, taglia), media = altre regole che cambiano lo stato
 *     (ItemAlteration escluso: bassa), bassa = promemoria, scelte al lancio, opzione non letta da nessuna regola.
 *   - `eccezione: …`: gestito altrove (il talento o l'opzione compaiono in codice fuori dal pannello: modali di classe, barre di
 *     spellshape, colpi, ecc.; il file e' indicativo) oppure toggle condizionato (`disabledIf` o predicato sulla regola RollOption: la
 *     spunta esiste solo con uno stato che il test non simula, quindi il test non puo' dire se il pannello la mostrera').
 * `toggleable: 'totm'` (bersaglio del momento) e' escluso per decisione dell'utente: gli effetti che dipendono dal bersaglio restano
 * descrittivi o spunta sul tiro, mai un gruppo.
 *
 * Esito:
 *   - un talento nuovo (o una regola nuova) con una spunta senza posto nel pannello e fuori da KNOWN_MISSING rende rosso il test:
 *     o si aggiunge il gruppo (di norma una regola con predicato sull'opzione in collectSituationalEffects) o si registra qui il motivo;
 *   - una riga di KNOWN_MISSING che il pannello ora copre rende rosso il test: va tolta (cosi' l'elenco non invecchia).
 * Limite noto: i talenti con RollOption condizionata non sono verificabili qui (vedi sopra); le sorgenti che non sono talenti
 * (patrimoni, privilegi di classe, effetti, oggetti) non sono coperte.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { ancestries, classes, getArmor } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getRequiredDedications } from './dedicationRequirements';
import { collectSituationalEffects, listOptionalRollModifiers, type SituationalEffects } from './situationalEffects';
import { listFeatDailyPicks } from './featDailyPicks';
import { classifyAtom, positivePredicateAtoms, setSituationToggle } from './situationalToggles';

interface RollOptionRule { key?: string; toggleable?: unknown; option?: unknown; predicate?: unknown; disabledIf?: unknown; suboptions?: unknown }
type Collect = (character: Character) => Pick<SituationalEffects, 'groups'>;

export interface ToggleCoverageRow {
    /** `<slug del talento>|<option>` */
    key: string;
    name: string;
    level: number;
    /** copre il pannello: un gruppo con quell'opzione o una scelta del talento */
    inPanel: boolean;
    /** la spunta esiste solo con uno stato che il test non sa riprodurre (`disabledIf` o predicato su armatura, talenti, tratti…) */
    conditional: boolean;
    /** tipo di condizione non riprodotta, se `conditional` */
    conditionKind?: 'disabledIf' | 'predicato';
    /** gli stati del pannello accesi (ira, stance, forma…) per far esistere la spunta */
    simulated: string[];
    /** chiavi delle altre regole del talento (DamageDice, FlatModifier…): servono alla gravita' stimata */
    ruleKeys: string[];
    /** un'altra regola del talento nomina l'opzione (altrimenti l'opzione e' letta, se mai, da codice) */
    referenced: boolean;
}

/** Le opzioni `toggleable: true` di un talento (le `totm` sono escluse: vedi sopra). */
function toggleableOptions(rules: unknown): RollOptionRule[] {
    if (!Array.isArray(rules)) return [];
    return (rules as RollOptionRule[]).filter(r => r?.key === 'RollOption' && r.toggleable === true && typeof r.option === 'string');
}

/**
 * Gli stati del pannello che servono perche' la spunta esista: i toggle nominati dal predicato della RollOption (Guard's Fury: `self:effect:rage`)
 * e quelli di cui `disabledIf` chiede la presenza (`{ not: 'self:effect:tiger-stance' }`). `complete` = si riproducono tutti; altrimenti
 * resta una condizione che il test non sa creare (armatura, un altro talento, un tratto): la spunta e' «condizionata».
 */
function requiredStates(rule: RollOptionRule): { atoms: string[]; complete: boolean; kind?: 'disabledIf' | 'predicato' } {
    const atoms: string[] = [];
    let kind: 'disabledIf' | 'predicato' | undefined;
    const simulable = (a: string) => classifyAtom(a) === 'toggle' || classifyAtom(a) === 'condition';
    // predicato: solo stringhe e `and` (un `or`/`not` non nomina uno stato solo)
    if (rule.predicate !== undefined) {
        const pure = (p: unknown): boolean => typeof p === 'string' || (Array.isArray(p) && p.every(pure)) || (!!p && typeof p === 'object' && Array.isArray((p as { and?: unknown }).and) && pure((p as { and: unknown[] }).and));
        const list = positivePredicateAtoms(rule.predicate);
        if (pure(rule.predicate) && list.every(simulable)) atoms.push(...list); else kind = 'predicato';
    }
    // disabledIf: la RollOption e' spenta se uno dei predicati e' vero; `{ not: X }` = serve X, `{ nor: [A, B] }` = serve uno dei due
    if (Array.isArray(rule.disabledIf)) {
        for (const d of rule.disabledIf as unknown[]) {
            const need = d && typeof d === 'object' ? (d as { not?: unknown; nor?: unknown }) : undefined;
            if (typeof need?.not === 'string' && simulable(need.not)) atoms.push(need.not);
            else if (Array.isArray(need?.nor) && typeof need.nor[0] === 'string' && simulable(need.nor[0])) atoms.push(need.nor[0]);
            else if (typeof d !== 'string') kind ??= 'disabledIf';
        }
    }
    return { atoms: [...new Set(atoms)], complete: kind === undefined, kind };
}

/** Il personaggio di prova di un talento: livello 20, classe/ascendenza dai tratti del talento, il talento al suo livello, gli stati richiesti accesi. */
function characterWithFeat(feat: ReturnType<typeof getFeats>[number], states: string[] = []): Character {
    const traits = (feat.traits ?? []).map(String);
    const cls = classes.find(c => traits.includes(c.name.toLowerCase())) ?? classes.find(c => c.name === 'Fighter')!;
    const ancestry = ancestries.find(a => traits.includes(a.name.toLowerCase()));
    const level = Math.max(1, Math.min(20, Number(feat.level) || 1));
    // Talenti con un ikon da scegliere: senza ikon le righe sotto l'interruttore non ci sono (featRuleAwaitsPick), quindi se ne sceglie uno di prova
    const boxes = ((feat.rules ?? []) as Array<{ key?: string; choices?: unknown }>).filter(r => r?.key === 'ChoiceSet');
    const ikonPicks = boxes.some(r => r.choices === 'flags.system.exemplar.ikons') ? boxes.map(r => (r.choices === 'flags.system.exemplar.ikons' ? 'test-ikon' : '')) : undefined;
    // Un talento d'archetipo senza la Dedizione che richiede non ha effetto: la sua Dedizione sta nella scheda, al suo livello
    const required = traits.includes('archetype') && !feat.name.endsWith(' Dedication') ? getRequiredDedications(feat)[0] : undefined;
    const dedication = required ? getFeats().find(f => f.name === required) : undefined;
    // B2037: la ricarica compare solo con una balestra impugnata.
    const bow = feat.id === 'crossbow-crack-shot' ? getWeapons().find(w => w.name === 'Crossbow') : undefined;
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: cls.id, level: 20, ancestryId: ancestry?.id,
        // Clobber (Battlecry! p. 49) richiede un'armatura media o pesante per poter sferrare il Colpo.
        ...(feat.id === 'clobber' ? { equippedArmor: getArmor().find(a => a.name === 'Breastplate')!.id } : {}),
        ...(bow ? { equipment: [{ id: bow.id, name: bow.name, bulk: bow.bulk, wielded: { hands: 2 } }] } : {}),
        feats: [...(dedication ? [{ featId: dedication.rawId || dedication.id, level: dedication.level, source: 'class' }] : []), { featId: feat.rawId || feat.id, level, source: 'class', ...(ikonPicks ? { choices: ikonPicks } : {}) }],
        // Mutaforma: le forme esistono solo col tipo scelto nel suo slot (senza tipo il pannello non offre niente, vedi WerecreatureNoType.test.tsx)
        ...(feat.id === 'werecreature-dedication' ? { werecreatureArchetype: { selectedType: 'werewolf', currentForm: 'humanoid' } } : {}),
    } as unknown as Character);
    // Come dal pannello: ogni stato richiesto si accende (setSituationToggle), poi il ricalcolo riconcilia (come fa la scheda)
    return states.length ? recalculateCharacter(states.reduce((c, atom) => setSituationToggle(c, atom, true), base)) : base;
}

/** Un'opzione con sotto-opzioni sta nel pannello anche con le spunte delle sue voci (`change-shape:animal`), una per voce: cosi' le mostra il pannello. */
function hasSuboptionTick(rule: RollOptionRule, groups: Set<string>): boolean {
    return Array.isArray(rule.suboptions) && (rule.suboptions as Array<{ value?: unknown }>).some(s => typeof s?.value === 'string' && groups.has(`${rule.option as string}:${s.value}`));
}

/** Tutte le coppie talento/opzione con regola `toggleable: true` e se il pannello le copre. `collect` si puo' sostituire (prova di rosso). */
export function auditFeatToggles(collect: Collect = collectSituationalEffects): ToggleCoverageRow[] {
    const rows: ToggleCoverageRow[] = [];
    for (const feat of getFeats()) {
        const options = toggleableOptions(feat.rules);
        if (options.length === 0) continue;
        const ruleKeys = [...new Set(((feat.rules ?? []) as RollOptionRule[]).map(r => String(r?.key)).filter(k => k !== 'RollOption'))];
        const cache = new Map<string, { groups: Set<string>; picked: boolean }>();
        for (const rule of options) {
            const option = rule.option as string;
            const { atoms, complete, kind } = requiredStates(rule);
            const cacheKey = atoms.join('+');
            let seen = cache.get(cacheKey);
            if (!seen) {
                const character = characterWithFeat(feat, atoms);
                seen = { groups: new Set(collect(character).groups.map(g => g.toggle)), picked: listFeatDailyPicks(character).some(p => p.featId === (feat.rawId || feat.id)) };
                cache.set(cacheKey, seen);
            }
            const others = JSON.stringify((feat.rules as unknown[]).filter(r => r !== rule));
            rows.push({
                key: `${feat.id}|${option}`, name: feat.name, level: Number(feat.level) || 1, inPanel: seen.groups.has(option) || hasSuboptionTick(rule, seen.groups) || seen.picked,
                conditional: !complete, conditionKind: kind, simulated: atoms, ruleKeys, referenced: others.includes(`"${option}`),
            });
        }
    }
    return rows;
}

/** Con `TOGGLE_AUDIT_OUT=<file>` il test scrive le righe (JSON): serve a rigenerare l'elenco, non fa parte dell'esito. */
const DUMP = process.env.TOGGLE_AUDIT_OUT;

const REASON = /^(da implementare \((alta|media|bassa)\): .+|eccezione: .+)$/;

/** Spunte di talenti PG senza posto nel pannello: una riga per `talento|opzione`, con il motivo (vedi la testata del file). */
const KNOWN_MISSING: Record<string, string> = {
    'aegis-for-the-innocent|aegis-for-the-innocent-halve-aura': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'aerial-piledriver|aerial-piledriver': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta sul Colpo a mani nude, dipende dal bersaglio afferrato/trattenuto',
    'agile-hand|agile-hand-penalty': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto; la penalita\' e\' la spunta sul tiro di Furto (vedi agile-hand|spell-trickster, agileHand.test.ts)',
    'agile-hand|spell-trickster': 'eccezione: gestito altrove (src/utils/situationalEffects.ts): il -2 a Furto per Scassinare/Disattivare e\' una spunta sul tiro di Furto (la spunta stessa la conferma, qualunque sia la modifica scelta; Agile Hand sta anche nel selettore «Normale / Modifica» di Telekinetic Hand, src/utils/spellModifications.ts, per «una sola modifica alla volta»)',
    'analyze-magic|spell-shift': 'eccezione: testo: variante di un\'azione concessa (Shift Spell), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'animate-net|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo; il tiro per colpire aggiunto è nella finestra (spellHasAttackRoll, lotto 3a)',
    'armor-break|armor-break': 'eccezione: gestito altrove (src/utils/guardianSimpleFeats.ts)',
    'armored-resistance|armored-resistance': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'artokus\'s-fire|artokuss-fire': 'eccezione: gestito altrove (src/utils/bombOwnDamage.ts, getBombOwnModifiers): tiro «Danno persistente» della carta del Fuoco dell\'Alchimista con il 1d4 del talento (accanto a quello base della bomba), non un gruppo del pannello situazionale (lotto R3b)',
    'ascended-celestial-dedication|ascended-celestial-nimbus': 'eccezione: non riguarda la scheda del PG (alone di luce del token e Aura con effetto sugli alleati)',
    'ascended-celestial-dedication|ascended-celestial-will': 'eccezione: gestito altrove (src/utils/situationalEffects.ts, RollTwice): spunta «tira due volte, migliore» sul tiro salvezza sulla Volontà, armata nell\'elenco «prossimo tiro» del pannello situazionale, con il promemoria «una volta all\'ora»; nessun interruttore a parte (la spunta è l\'attivazione, consumata dal tiro)',
    'assassinate|assassinate': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'assisting-shot|assisting-shot': 'eccezione: gestito altrove (src/utils/fighterSimpleFeats.ts)',
    'barrier-shield|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'beacon-mark|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'become-as-spirit|terrain:natural': 'eccezione: gestito altrove (src/data/necromancerData.ts)',
    'bizarre-transformation|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'blazing-talon-surge|blazing-talon-surge': 'da implementare (alta): regole DamageDice sotto l\'opzione ma nessun gruppo (predicato sul tiro, definition o selettore non letto)',
    'bleeding-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerStrike.ts): spunta sul danno del Colpo da finalizzatore, esclusiva con gli altri finalizzatori (Perfect, Retreating, Revitalizing, Confident sotto il 19°)',
    'bloodline-conduit|spellshape': 'eccezione: gestito altrove (src/utils/sorcererEvolutions.ts)',
    'bond-conservation|spellshape': 'eccezione: gestito altrove (src/utils/wizardBond.ts)',
    'burning-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto fuoco aggiunto è nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4); il persistente = rango resta nel testo',
    'call-and-response|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'cast-down|spellshape': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'celestial-rebirth|celestial-rebirth-healing': 'da implementare (alta): regole Immunity sotto l\'opzione ma nessun gruppo (predicato sul tiro, definition o selettore non letto)',
    'channeling-block|channeling-block': 'da implementare (bassa): solo ItemAlteration: promemoria/descrittivo',
    'choking-smoke|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo; i dadi della DamageAlteration sono applicati da resolveSpellDamage (rango 6+, lotto 3a)',
    'cleansing-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'compliant-gold|compliant-gold-extra-reach': 'eccezione: gestito altrove (src/utils/exemplarSpark.ts)',
    'conceal-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto inavvertibile aggiunto è nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'conduit-of-void-and-vitality|conduit-of-void-and-vitality': 'eccezione: gestito altrove (src/utils/oracleSimpleFeats.ts)',
    'confounding-image|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'contagious-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'courageous-advance|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'courageous-assault|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'courageous-onslaught|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'crane-flutter|crane-flutter': 'eccezione: gestito altrove (src/utils/monkSimpleFeats.ts, src/utils/monkStances.ts)',
    'cringe|cringe': 'eccezione: effetto sul tiro dell\'avversario (EphemeralEffect `affects: origin`: penalita\' al danno del suo Colpo), non sulla scheda del PG',
    'cruelty|cruelty': 'eccezione: gestito altrove (src/utils/championSimpleFeats.ts)',
    'cryptic-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'crystal-luminescence|crystal-luminescence': 'eccezione: non riguarda la scheda del PG (solo luce del token, raggio nei flag)',
    'culvert\'s-collapse|culverts-collapse': 'da implementare (alta): regole DamageDice sotto l\'opzione ma nessun gruppo (predicato sul tiro, definition o selettore non letto)',
    'current-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'cutthroat-grapple|cutthroat-grapple': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): promemoria sul Colpo in mischia (sanguinamento persistente, -4 alla fuga)',
    'darklands-light|darklands-light': 'eccezione: non riguarda la scheda del PG (solo luce del token)',
    'advantageous-assault|advantageous-assault': 'eccezione: gestito altrove (src/utils/fighterStrikeModifiers.ts): spunta del Colpo coi dadi e le mani di quell\'arma; la riga del pannello era un doppione (difetti 4g1b)',
    'dual-handed-assault|dual-handed-assault': 'eccezione: gestito altrove (src/utils/fighterStrikeModifiers.ts): UNA spunta del Colpo (dado + bonus) consumata dal tiro del danno; niente interruttore generale (lotto F1)',
    'dazing-blow|dazing-blow':'eccezione: gestito altrove (src/utils/fighterSimpleFeats.ts, src/utils/fighterStrikeModifiers.ts)',
    'deadly-aim|deadly-aim': 'eccezione: gestito altrove (src/utils/strikeOutcomeTicks.ts, ownStrikeTickFeats.ts): spunta «Mira Mortale» sulle card delle armi a distanza (−2 al tiro per colpire, +4/+6/+8 al danno, spesa dopo il Colpo); nessun interruttore nel pannello',
    'debilitating-bomb|debilitating-bomb': 'eccezione: gestito altrove (src/utils/alchemistSimpleFeats.ts)',
    'deep-freeze|unstable-state': 'eccezione: gestito altrove (src/utils/inventorSimpleFeats.ts)',
    'deep-roots|imposes-controlled': 'eccezione: gestito altrove (src/utils/psychicSimpleFeats.ts)',
    'defensive-coordination|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'defensive-recovery|spellshape': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'deflecting-jewel|deflecting-jewel': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'directed-poison|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'directional-bombs|directional-bombs': 'eccezione: gestito altrove (src/utils/alchemistSimpleFeats.ts)',
    'disk-rider|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo (alias floating-disk -> Carryall)',
    'dismantle-spell|spell-shift': 'eccezione: testo: variante di un\'azione concessa (Shift Spell), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'distracting-explosion|unstable-state': 'eccezione: gestito altrove (src/utils/inventorSimpleFeats.ts)',
    'diverse-mystery|used-diverse-mystery': 'eccezione: gestito altrove (src/utils/oracleChoices.ts, src/utils/oracleSimpleFeats.ts)',
    'divine-castigation|divine-castigation': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Castigazione Divina» su Harm e Heal, solo con tratto sacro/sacrilego; il ramo danno diventa spirituale',
    'divine-infusion|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'divine-rebuttal|divine-rebuttal': 'eccezione: il beneficio (+2/+3 al TS) e\' degli alleati; sul PG resta solo il tratto sacro/sacrilego sull\'arma preferita (AdjustStrike), senza numero sul suo tiro',
    'dousing-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto acqua aggiunto è nel titolo e nel dettaglio, e dà il colore ai dadi solo se l\'incantesimo non ha già un tratto elementale (spellshapeEffects.ts, lotto 4)',
    'dragon-roar|dragon-roar': 'eccezione: gestito altrove (src/utils/monkStrikeAlterations.ts: spunta sul tiro +4 circostanza, il bersaglio spaventato lo sa il giocatore)',
    'drenching-mist|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'brutal-finish|brutal-finish': 'eccezione: gestito altrove (src/utils/fighterStrikeModifiers.ts, src/utils/strikeOutcomeNotes.ts): spunta sulla card dell\'arma, il gruppo del pannello era un doppione inerte (QA 01-21)',
    'dual-finisher|dual-finisher-second': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'dual-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerPanache.ts, src/utils/swashbucklerSimpleFeats.ts)',
    'duo-dragon-kick|unstable-state': 'eccezione: gestito altrove (src/utils/inventorSimpleFeats.ts)',
    'ebb-and-flow|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'echoing-channel|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'echoing-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'elegant-buckler|elegant-buckler': 'eccezione: gestito altrove (src/utils/sheetStats.ts, src/utils/swashbucklerSimpleFeats.ts)',
    'elemental-substitution|spell-shift': 'eccezione: testo: variante di un\'azione concessa (Shift Spell), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'enchanting-shot|enchanting-shot': 'eccezione: gestito altrove (src/utils/eldritchArcherFeats.ts)',
    'energy-ablation|spellshape': 'eccezione: gestito altrove (src/components/desktop/SpellsPanel.tsx, src/types/character.ts)',
    'energy-fusion|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'eternal-blessing|eternal-blessing-active': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'execution|execution': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): promemoria sul Colpo in mischia contro il bersaglio condannato (nessuno stato «condannato» sulla scheda)',
    'exorcist-dedication|spirit-dwelling': 'eccezione: non riguarda la scheda del PG (luce e icona del token, oggetto concesso)',
    'expand-aura|expand-aura': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'explosive-arrival|spellshape': 'eccezione: gestito altrove (src/utils/wizardSpellshape.ts, src/components/desktop/SpellsPanel.tsx): barra del Mago; il tipo di danno dell\'esplosione è un select della barra mentre è armato (non più una scelta giornaliera) e compare nel promemoria al lancio',
    'explosive-arrival|arrival-damage': 'eccezione: gestito altrove (src/utils/wizardSpellshape.ts, src/components/desktop/SpellsPanel.tsx): select del tipo di danno della barra del Mago mentre è armato',
    'exploitive-bomb|exploitive-bomb': 'eccezione: gestito altrove (src/utils/alchemistSimpleFeats.ts)',
    'explosion-of-power|blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): scelta dell\'effetto di Blood Magic nel modale dello Stregone (uno alla volta), danno 1d6 per rango come promemoria (dipende dai bersagli)',
    'explosion-of-power|second-blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): secondo effetto di Blood Magic con Blood Sovereignty / Blood Ascendancy, scelto nel modale dello Stregone (toggle `second-blood-magic:<effetto>`)',
    'familiar\'s-resolve|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'forceful-push|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo; il tiro per colpire aggiunto è nella finestra (spellHasAttackRoll, lotto 3a)',
    'flesh-wound|flesh-wound': 'eccezione: gestito altrove (src/utils/gunslingerStrikeModifiers.ts, ownStrikeTickFeats.ts): Ferita Superficiale sul tiro di danno a distanza, solo su fallimento ordinario (gunslingerStrikes.test.ts T7)',
    'forcible-energy|spellshape': 'eccezione: gestito altrove (src/components/desktop/SpellsPanel.tsx, src/types/character.ts)',
    'form-control|spellshape': 'eccezione: gestito altrove (src/utils/druidSimpleFeats.ts, src/utils/druidWildShape.ts)',
    'game-hunter-dedication|hunted-prey-game-hunter': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'garland-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'ghoul-dedication|ghoul-satiated': 'eccezione: stato letto dalle regole degli altri talenti dell\'archetipo (Glutton for Flesh ecc.): il gruppo «Ghoul satiated» compare nel pannello quando serve',
    'glutton-for-flesh|ghoul-fully-satiated': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'goring-charge|goring-charge': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): promemoria sul Colpo di Corna del Minotauro (distanza dichiarata dal giocatore)',
    'grasping-spirits-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; frequenza 1 ogni 10 minuti contata (spellshapeUses, ripristino a mano, lotto 3b)',
    'great-bear|great-bear': 'eccezione: cambia solo la descrizione dell\'azione Forma da Vendicatore Ursino (testo), nessun numero sulla scheda',
    'growth-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto legno e l\'area ampliata (esplosione +5, cono +10, linea +15: dal testo) sono sulla riga e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'gruesome-strike|gruesome-strike': 'eccezione: gestito altrove (src/utils/championSimpleFeats.ts, src/utils/classFeatureChoices.ts)',
    'guardian-lion-roar|unstable-state': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'gusting-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'halo|halo-active': 'eccezione: non riguarda la scheda del PG (solo luce e icona del token)',
    'halyard-strike|halyard-strike': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'harmonize|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'heal-mount|heal-mount': 'eccezione: pulsante «Guarigione (cavalcatura)» nel tiro di Imposizione delle Mani (buildSpellRollData)',
    'healing-transformation|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'heraldic-proclamation|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; frequenza 1/giorno contata (spellshapeUses, azzerata dal riposo lungo, lotto 3b)',
    'heroic-recovery|spellshape': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'homing-beacon|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'hybrid-shape|change-shape': 'da implementare (bassa): opzione non letta da nessuna regola del talento, nessun codice la usa',
    'hypnotic-gaze|hypnotic-gaze': 'eccezione: cambia solo la descrizione di Fascino Ipnotico (cono di 9 m), nessun numero sulla scheda',
    'illimitable-finisher|finisher:illimitable': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'impaling-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'in-the-horde\'s-grip|in-the-hordes-grip': 'eccezione: nota sul danno in linea di Assalto in Massa (azione dell\'orda necromantica), nessun numero sulla scheda del PG',
    'in-tune|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'inertial-barrier|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'infuse-void|spellshape': 'eccezione: gestito altrove (src/data/necromancerData.ts)',
    'inhale,-exhale!|inhale-exhale': 'eccezione: gestito altrove (src/utils/dragonetBreath.ts, DragonetBreathCard nel pannello Azioni): spunta legata al tiro del Soffio, +1 dado (Homing, House, Tidepool) e +1,5 m, spenta dopo il tiro',
    'intensify-investiture|intensify-investiture': 'eccezione: gestito altrove (src/utils/thaumaturgeSimpleFeats.ts)',
    'interweave-dispel|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'intimidating-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'into-the-future|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'iron-repercussions|iron-repercussions': 'eccezione: gestito altrove (src/utils/championSimpleFeats.ts)',
    'jotun\'s-heart|jotuns-heart-reach': 'eccezione: gestito altrove (src/utils/strikeReach.ts, etichetta «Portata» sulla carta di ogni Colpo in mischia): la taglia Enorme e i PF in piu\' sono applicati da CreatureSize / FlatModifier, la spunta alza di 1,5 m la portata di armi e pugno (lotto D8)',
    'just-one-more-thing|just-one-more-thing': 'eccezione: gestito altrove (src/utils/investigatorPursueALead.ts, src/utils/investigatorSimpleFeats.ts)',
    'kaleidoscopic-entreaty|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'knowledge-of-shapes|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio», tratto cursebound (spellshapeEffects.ts)',
    'larcenous-hand|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'legendary-monster|legendary-monster': 'da implementare (bassa): opzione non letta da nessuna regola del talento, nessun codice la usa',
    'ley-line-conduit|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'lingering-flames|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo; i dadi della DamageAlteration e il persistente (scritto a mano) sono applicati da resolveSpellDamage (lotto 3a)',
    'loose-cannon|loose-cannon': 'eccezione: gestito altrove (src/utils/strikeOutcomeTicks.ts, ownStrikeTickFeats.ts): spunta «Cannone Impazzito» sulle card delle armi da fuoco (bonus pari ai dadi dell\'arma e note di fallimento); nessun interruttore nel pannello',
    'lunge|lunge': 'eccezione: gestito altrove (src/utils/fighterSimpleFeats.ts, src/utils/fighterStrikeModifiers.ts)',
    'marked-for-rebuke|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'martyr|spellshape': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'commander-dedication|commanders-banner': 'eccezione: la riga dipende dal folio: c\'è solo con una tattica che chiede l\'aura, che il personaggio del test non ha (CommanderArchetype.test.tsx, fix3dDefaultOn.test.ts)',
    'megaton-strike|unstable-state': 'eccezione: gestito altrove (src/utils/classFeatureStrikes.ts, inventorWeapon.ts): il dado instabile è la spunta «Megaton Strike, unstable function» sulla card dell\'arma innovata; la riga «aumenta di 1» del pannello sarebbe un doppione (situationalEffects.ts, DICE_ALTERATION_HANDLED_ELSEWHERE)',
    'megaton-strike|megaton-strike': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'melodious-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio», tratto inavvertibile (spellshapeEffects.ts)',
    'mental-balm|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'mobile-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'myriad-forms|change-shape': 'da implementare (bassa): opzione non letta da nessuna regola del talento, nessun codice la usa',
    'mystery-conduit|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio», tratto cursebound (spellshapeEffects.ts)',
    'negate-damage|unstable-state': 'eccezione: gestito altrove (src/utils/inventorSimpleFeats.ts)',
    'nonlethal-spell|spellshape': 'eccezione: gestito altrove (src/utils/wizardSimpleFeats.ts)',
    'obscured-terrain|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'observational-analysis|observational-analysis-upgrade': 'eccezione: gestito altrove (src/utils/commanderSimpleFeats.ts)',
    'opportune-opening|opportune-opening': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta sul tiro per colpire del Colpo in mischia (bersaglio Impreparato)',
    'ostentatious-arrival|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; consumato dal summon/incarnate a 3 azioni o da Manifestare l\'Eidolon, che lasciano il chip col tipo e un promemoria con i dadi presi dalla description (1d4 per rango, 1d4 ogni 2 livelli; buildArrivalReminder in wizardSpellshape.ts, lo stesso helper di Arrivo Esplosivo)',
    'ostentatious-arrival|arrival-damage': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): select del tipo di danno della barra «Plasmaggio» mentre è armato; il tipo scelto arriva al chip e al promemoria al consumo (armedSpellshapeDamage → damageType del promemoria)',
    'overburdening-spell|spellshape': 'eccezione: gestito altrove (src/data/necromancerData.ts)',
    'overwhelming-blow|overwhelming-blow': 'eccezione: gestito altrove (src/utils/fighterSimpleFeats.ts, src/utils/fighterStrikeModifiers.ts)',
    'overwhelming-breath|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'overwhelming-energy|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'palatine-strike|palatine-strike': 'eccezione: gestito altrove (src/utils/investigatorDeviseStratagem.ts, dadi di precisione aumentati sul Colpo Strategico dopo Ricordare Conoscenze con Occultismo o Religione)',
    'perfect-finisher|finisher': 'eccezione: gestito altrove (la spunta «tira due volte» sta sulla carta delle armi da finalizzatore: src/utils/swashbucklerStrike.ts, lotto E2)',
    'piercing-doom|piercing-doom': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'portentous-spell|spellshape': 'eccezione: gestito altrove (src/utils/oracleSimpleFeats.ts)',
    'propelling-sorcery|blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): scelta dell\'effetto di Blood Magic nel modale dello Stregone (uno alla volta), Passo o spostamento di 1,5 m come promemoria',
    'propelling-sorcery|second-blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): secondo effetto di Blood Magic con Blood Sovereignty / Blood Ascendancy, scelto nel modale dello Stregone (toggle `second-blood-magic:<effetto>`)',
    'psi-development|amp-spell': 'eccezione: gestito altrove (src/utils/psychicArchetype.ts)',
    'purifying-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'quickened-casting|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; frequenza 1/giorno contata (spellshapeUses, azzerata dal riposo lungo, lotto 3b)',
    'protective-sheath|protective-sheath': 'eccezione: gestito altrove (src/utils/situationalEffects.ts, featAdjustModifiers.ts): la spunta alza lo slug parry-bonus dell\'effetto Parata e il gruppo compare solo con l\'effetto acceso (senza non attiverebbe nulla)',
    'raise-haft|raise-haft': 'eccezione: gestito altrove (src/components/desktop/GuardianModal.tsx, src/utils/guardianSimpleFeats.ts)',
    'raise-symbol|shield-religious-symbol': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'reach-of-the-dead|spellshape': 'eccezione: gestito altrove (src/utils/necromancerSimpleFeats.ts)',
    'reach-spell|spellshape': 'eccezione: gestito altrove (src/utils/sorcererSimpleFeats.ts)',
    'redirect-spell|spell-shift': 'eccezione: testo: variante di un\'azione concessa (Shift Spell), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'reflect-harm|blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): scelta dell\'effetto di Blood Magic nel modale dello Stregone (uno alla volta), attacco di riflesso come promemoria (dipende dal danno subito)',
    'reflect-harm|second-blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): secondo effetto di Blood Magic con Blood Sovereignty / Blood Ascendancy, scelto nel modale dello Stregone (toggle `second-blood-magic:<effetto>`)',
    'release-me!|release-me': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'remediate|spellshape': 'eccezione: gestito altrove (src/utils/clericReminders.ts)',
    'remove-presence|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'retreating-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'reverberating-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto sonoro aggiunto è nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4); il 1d8 sonoro extra e Assordato restano nel testo',
    'revitalizing-finisher|finisher': 'eccezione: gestito altrove (src/components/desktop/SwashbucklerModal.tsx, src/utils/swashbucklerSimpleFeats.ts)',
    'rockslide-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto terra aggiunto è nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'safeguard-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'scattered-fire|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'scintillating-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'security|security': 'eccezione: gestito altrove (src/utils/championSimpleFeats.ts)',
    'seneschal-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; frequenza 1/ora contata (spellshapeUses, ripristino a mano, lotto 3b)',
    'shared-sight|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'shatter-space|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'sheltering-slab|sheltering-slab': 'eccezione: la scheda non modella l\'accerchiamento ne\' lo stato Impreparato che ne deriva (flanking.offGuardable)',
    'shining-arms|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'sinbladed-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'siphoning-touch|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'skeletal-extension|spellshape': 'eccezione: gestito altrove (src/data/necromancerData.ts)',
    'skilled-climber|climbing-cavern-wall-or-tree': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'slay|slay': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): promemoria sul Colpo, dipende dal bersaglio Condannato',
    'smoke-bomb|smoke-bomb': 'eccezione: gestito altrove (src/utils/alchemistSimpleFeats.ts)',
    'smoldering-explosion|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'snowdrift-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'soul-warden-dedication|undead-nearby': 'eccezione: non riguarda la scheda del PG (solo luce del token del simbolo di Pharasma)',
    'sow-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'speak-for-the-gravelands|attunement-shift': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'spell-shroud|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'spellshifter-dedication|spell-shift': 'eccezione: testo: variante di un\'azione concessa (Shift Spell), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'spinebreaker|spinebreaker': 'eccezione: gestito altrove (src/utils/wrestlerGrappleTicks.ts): promemoria sul tiro di Atletica per Afferrare (effetti sul bersaglio)',
    'spirits\'-interference|spirits-interference': 'eccezione: effetto sul tiro dell\'attaccante a distanza (EphemeralEffect `affects: origin`: prova piatta CD 5), non sulla scheda del PG',
    'spiritual-expansion-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; l\'area ampliata (come Widen Spell) è sulla riga e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'spiritual-secret|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; frequenza 1/ora contata (spellshapeUses, ripristino a mano, lotto 3b); il danno diventa di tipo spirit per una Strega e i tratti sanctified e spirit sono nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'split-hex|spellshape': 'eccezione: gestito altrove (src/utils/witchSimpleFeats.ts)',
    'split-shot|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'staggering-fire|staggering-fire': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): promemoria sul Colpo a distanza con arco o balestra',
    'stalwart-chant|stalwart-chant': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'stasian-smash|stasian-smash': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta sul solo Colpo della dinamo Sterling (+1d12/2d12 elettricita\' sul bersaglio; schizzi 1d4/2d4, danno a se\', due attacchi e tempo operativo come promemoria)',
    'steal-vitality|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'strain-mind|strain-mind': 'eccezione: gestito altrove (src/components/desktop/PsychicAmpPanel.tsx, src/types/character.ts)',
    'stumbling-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'stunning-blows|stunning-blows': 'eccezione: gestito altrove (src/utils/monkFlurry.ts, src/utils/monkKiPool.ts)',
    'stunning-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerPanache.ts, src/utils/swashbucklerSimpleFeats.ts)',
    'submission-hold|submission-hold': 'eccezione: gestito altrove (src/utils/wrestlerGrappleTicks.ts): promemoria sul tiro di Atletica per Afferrare (effetti sul bersaglio)',
    'summon-ensemble|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'surging-might|spellshape': 'eccezione: gestito altrove (src/utils/oracleSimpleFeats.ts)',
    'surrounding-flames|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'sword-and-pistol|sword-and-pistol-reach': 'eccezione: gestito altrove (src/utils/gunslingerSimpleFeats.ts, src/utils/gunslingerWay.ts)',
    'sympathetic-strike|sympathetic-strike': 'eccezione: gestito altrove (src/utils/witchSimpleFeats.ts)',
    'synergistic-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'target-of-psychic-ire|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'targeting-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'tempest-gaze|storming-gaze': 'eccezione: testo: variante dell\'incantesimo concesso dall\'eredità (Storming Gaze), non un plasmaggio né una modifica di un incantesimo; la descrizione sta sul talento',
    'terraforming-trickery|blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): scelta dell\'effetto di Blood Magic nel modale dello Stregone (uno alla volta), terreno difficile come promemoria (dipende dal terreno)',
    'terraforming-trickery|second-blood-magic': 'eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx): secondo effetto di Blood Magic con Blood Sovereignty / Blood Ascendancy, scelto nel modale dello Stregone (toggle `second-blood-magic:<effetto>`)',
    'the-bigger-they-are|the-bigger-they-are': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'thunderclap-spell|spellshape': 'eccezione: gestito altrove (src/utils/druidGaps.ts, src/utils/druidSimpleFeats.ts)',
    'tiger-slash|tiger-slash': 'eccezione: gestito altrove (src/utils/monkStrikeAlterations.ts: spunte sul Colpo di artiglio di tigre, dadi extra e Str al sanguinamento sul critico)',
    'toppling-tentacles|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): il selettore «Normale / Modifica» dà a Slither il tiro per colpire e 3d6 contundenti, già presenti su Black Tentacles. L’1d6 a fine turno resta solo nel testo',
    'tracing-sigil|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'triangulate|triangulate': 'eccezione: gestito altrove (src/utils/weaponRange.ts, GlobalDiceDisplay.tsx): spunta sul tiro d\'attacco a distanza con balestra o arma da fuoco («tu e l\'osservatore vedete il bersaglio» e\' una condizione sul bersaglio) che porta la scala di gittata di Triangulate nella scelta dell\'incremento',
    'triple-shot|triple-shot': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'tumble-behind-rogue|tumble-behind': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta sul tiro per colpire (bersaglio Impreparato)',
    'tumble-behind-swashbuckler|tumble-behind': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta +2 sul tiro per colpire (bersaglio Impreparato, lotto E2)',
    'twin-stars|twin-stars': 'eccezione: gestito altrove (src/components/desktop/ExemplarModal.tsx, src/utils/exemplarSpark.ts)',
    'twirling-throw|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'unbalancing-finisher|finisher': 'eccezione: gestito altrove (src/utils/swashbucklerSimpleFeats.ts)',
    'undersea-privateer-dedication|undersea-privateer': 'eccezione: gestito altrove (src/utils/underseaPrivateer.ts): spunta «specializzazione critica» sulla riga dell\'arma in cui sei esperto (WeaponsPanel, accanto a Ranger e Bardo)',
    'uneasy-rest|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'unleash-yaoguai-might|unleash-yaoguai-might': 'eccezione: cambia solo la descrizione di Cambiare Forma (Ingrandire e effetto per retaggio), nessun numero sulla scheda',
    'unlimited-potential|spellshape': 'eccezione: gestito altrove (src/utils/psychicSimpleFeats.ts)',
    'unsheathing-the-sword-light|unsheathing-the-sword-light': 'eccezione: gestito altrove (src/utils/magusFeatEffects.ts, src/utils/magusSimpleFeats.ts)',
    'unusual-composition|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'vampiric-spell|spellshape': 'eccezione: gestito altrove (src/data/necromancerData.ts)',
    'vexing-tempest|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'vicious-swing|vicious-swing': 'eccezione: gestito altrove (src/utils/fighterStrikeModifiers.ts): spunta del Colpo in mischia, dadi verificati in h5SpunteColpo.test.ts',
    'vigorous-anthem|spellshape': 'eccezione: gestito altrove (src/utils/bardSimpleFeats.ts)',
    'volatile-grease|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'warp-space|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'we-are-one|we-are-one': 'eccezione: gestito altrove (src/utils/strikeActionTicks.ts): spunta sul tiro per colpire (bersaglio Impreparato)',
    'weapon-infusion|weapon-infusion:melee': 'eccezione: gestito altrove (src/utils/kineticistBlast.ts)',
    'weapon-infusion|weapon-infusion:ranged': 'eccezione: gestito altrove (src/utils/kineticistBlast.ts)',
    'weight-of-guilt|weight-of-guilt': 'eccezione: gestito altrove (src/utils/championSimpleFeats.ts)',
    'what-could-have-been|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»',
    'whispering-steps|alternate-amp': 'eccezione: toggle condizionato (disabledIf): il test non riproduce lo stato richiesto, verifica a mano',
    'widen-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; l\'area ampliata (+1,5 m a esplosione/cono/linea, senza durata) è sulla riga e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'wild-lights|spell-trickster': 'eccezione: gestito altrove (src/utils/spellModifications.ts, src/components/desktop/SpellModificationSelect.tsx): selettore «Normale / Modifica» dell\'incantesimo',
    'wild-witch\'s-armaments|wild-witchs-armaments:nails': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
    'wind-tossed-spell|spellshape': 'eccezione: gestito altrove (src/utils/spellshapeBar.ts, src/components/desktop/SpellsPanel.tsx): barra «Plasmaggio»; il tratto aria aggiunto è nel titolo e nel dettaglio (spellshapeEffects.ts, lotto 4)',
    'xidao-sea-mine-drop|unstable-state': 'eccezione: gestito altrove (src/utils/inventorSimpleFeats.ts)',
    'you-don\'t-smell-right|seek-disguise': 'eccezione: toggle condizionato (predicato): il test non riproduce lo stato richiesto, verifica a mano',
};

describe('audit: spunte dei talenti nel pannello situazionale', () => {
    const rows = auditFeatToggles();
    const missing = rows.filter(r => !r.inPanel);
    if (DUMP) writeFileSync(DUMP, JSON.stringify(rows, null, 1));

    it('il campione e\' sensato: centinaia di spunte, la maggior parte coperta', () => {
        expect(rows.length).toBeGreaterThan(400);
        expect(rows.filter(r => r.inPanel).length).toBeGreaterThan(200);
    });

    it('ogni spunta senza posto nel pannello e\' registrata in KNOWN_MISSING (talento nuovo senza gruppo = rosso)', () => {
        const unknown = missing.filter(r => !(r.key in KNOWN_MISSING)).map(r => `${r.key} (${r.name})`);
        expect(unknown, `Spunte senza gruppo nel pannello e senza riga in KNOWN_MISSING: aggiungi il gruppo o registra il motivo.\n${unknown.join('\n')}`).toEqual([]);
    });

    it('KNOWN_MISSING non ha righe vecchie: una spunta ora coperta (o un talento sparito) va tolta dall\'elenco', () => {
        const stillMissing = new Set(missing.map(r => r.key));
        const stale = Object.keys(KNOWN_MISSING).filter(k => !stillMissing.has(k));
        expect(stale, `Righe di KNOWN_MISSING non piu' vere (tolte dall'elenco):\n${stale.join('\n')}`).toEqual([]);
    });

    it('ogni riga di KNOWN_MISSING ha un motivo nel formato «da implementare (gravita): …» o «eccezione: …»', () => {
        const bad = Object.entries(KNOWN_MISSING).filter(([, reason]) => !REASON.test(reason)).map(([k]) => k);
        expect(bad).toEqual([]);
    });

    it('le eccezioni «condizionato» valgono solo per talenti la cui regola ha davvero disabledIf o un predicato', () => {
        const wrong = missing.filter(r => KNOWN_MISSING[r.key]?.includes('toggle condizionato') && !r.conditional).map(r => r.key);
        expect(wrong).toEqual([]);
    });
});

// Lo slug del talento tiene l'apostrofo (`guard's-fury`); il gruppo e' costruito a mano in collectSituationalEffects (GUARDS_FURY_TOGGLE)
const GUARDS_FURY_KEY = "guard's-fury|guards-fury-adjacent";

describe('audit: spunte dei talenti, prova che il test vede un gruppo mancante', () => {
    it('Guard\'s Fury (barbaro): `guards-fury-adjacent` e\' un gruppo del pannello', () => {
        const row = auditFeatToggles().find(r => r.key === GUARDS_FURY_KEY);
        expect(row, 'il talento ha una RollOption toggleable').toBeDefined();
        // la RollOption richiede l'ira (`self:effect:rage`): il test la accende, come il pannello
        expect(row!.simulated).toEqual(['self:effect:rage']);
        expect(row!.inPanel).toBe(true);
    });

    it('senza il gruppo di Guard\'s Fury il test lo segnala come mancante (e non e\' in KNOWN_MISSING: sarebbe rosso)', () => {
        const withoutGuardsFury: Collect = c => ({ groups: collectSituationalEffects(c).groups.filter(g => g.toggle !== 'guards-fury-adjacent') });
        const row = auditFeatToggles(withoutGuardsFury).find(r => r.key === GUARDS_FURY_KEY);
        expect(row?.inPanel).toBe(false);
        expect(GUARDS_FURY_KEY in KNOWN_MISSING).toBe(false);
    });

    // Il Mutaforma non ha il menù della forma: le sue due sotto-opzioni sono due spunte (QA E1-8)
    it('le spunte delle sotto-opzioni contano; tolte quelle della forma, il Mutaforma risulta mancante', () => {
        const shapeRow = (collect?: Collect) => auditFeatToggles(collect).find(r => r.key === 'werecreature-dedication|change-shape');
        expect(shapeRow()?.inPanel).toBe(true);
        const withoutShapes: Collect = c => ({ groups: collectSituationalEffects(c).groups.filter(g => !g.toggle.startsWith('change-shape:')) });
        expect(shapeRow(withoutShapes)?.inPanel).toBe(false);
    });

    it('un\'opzione `totm` (bersaglio del momento) non e\' tra le spunte controllate', () => {
        const keys = new Set(auditFeatToggles().map(r => r.key));
        expect(keys.has('trap-finder|origin:trait:trap')).toBe(false);
    });
});

// SF2-QA1-B (KO-05): una voce «gestito altrove» ha la spunta in un altro modulo (sul tiro, nel modale). Se il pannello mostra comunque una riga
// di modificatore la cui UNICA condizione e' quell'opzione (senza gruppo non si puo' accendere), la riga e' inerte e doppia: non deve esserci.
describe('audit: voci «gestito altrove» senza riga inerte nel pannello', () => {
    const inertRows = (): string[] => {
        const found: string[] = [];
        for (const feat of getFeats()) {
            for (const rule of toggleableOptions(feat.rules)) {
                const option = rule.option as string;
                const key = `${feat.id}|${option}`;
                if (!KNOWN_MISSING[key]?.includes('gestito altrove')) continue;
                const { atoms, complete } = requiredStates(rule);
                if (!complete) continue;
                const character = characterWithFeat(feat, atoms);
                for (const m of listOptionalRollModifiers(character)) {
                    // A modifier of the AC is armed from the ticks next to the AC (SurvivalHeader: Crane Flutter +3), so it is not inert
                    if (m.selectors.includes('ac')) continue;
                    if (m.source === feat.name && m.conditions.length > 0 && m.conditions.every(c => c === option)) found.push(`${key}: ${m.id}`);
                }
            }
        }
        return found;
    };

    it('Ruggito del Drago: nessuna riga «+4 Circostanza – Danni» nel pannello (la spunta e\' sul Colpo «Coda del Drago»)', () => {
        const dragonRoar = getFeats().find(f => f.id === 'dragon-roar')!;
        const character = characterWithFeat(dragonRoar, ['self:effect:dragon-stance']);
        expect(listOptionalRollModifiers(character).filter(m => m.source === dragonRoar.name)).toEqual([]);
    });

    it('nessuna voce «gestito altrove» lascia una riga inerte', () => {
        expect(inertRows()).toEqual([]);
    });
});
