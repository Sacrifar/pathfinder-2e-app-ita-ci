/**
 * Elenchi dell'audit «campi delle regole che nessuno legge» (ruleFields.audit.test.ts). Motivo: «eccezione: …» (non cambia ciò che la
 * scheda calcola o mostra) oppure «da verificare (alta|media|bassa): …» (può cambiare un numero o una riga: da controllare, non ancora un
 * difetto provato). La gravità è una stima sul campo, non un controllo caso per caso.
 */

import type { ReadProof } from './ruleFieldsLib';

// Nessuna riga «da verificare (media)» o «(alta)» resta: le righe che il triage 3D ha trovato innocue sono «eccezione: …» (docs/report/3d-eccezioni.md);
// restano «da verificare (bassa)» solo le righe il cui «nessun effetto» poggia su un controllo non ancora fatto (scritto nella riga)
const bassa = (why: string) => `da verificare (bassa): ${why}`;

const EPHEMERAL = 'eccezione: nessun lettore generico del tipo `EphemeralEffect` (effetto sul bersaglio di un tiro o su chi attacca, non sulla scheda): il fuori guardia è una spunta sul tiro (`strikeActionTicks.ts`) e K16 registra le forme con motivo';
const FOUNDRY_PHASE = 'eccezione: fase di calcolo di Foundry (`beforeDerived`, `afterDerived`, `beforeRoll`): l’app ordina i passi nel ricalcolo e nessun numero ne dipende';
const TOKEN_LIGHT = 'eccezione: accende solo la luce e l’icona del segnalino di Foundry (`TokenLight` / `TokenEffectIcon`): l’app non ha segnalini e nessun campo della scheda cambia';

const proof = (file: string, code: string, why: string): ReadProof[] => [{ file: `src/${file}`, code, why }];

/** `sheetCarry` lo aggiunge l'app alle regole degli oggetti: lo si legge prima di guardare il tipo */
const SHEET_CARRY = proof('utils/ruleValues.ts', '(rule as { sheetCarry?: unknown }).sheetCarry === \'carried\'', 'campo aggiunto dall’app, letto da `gearRulesWhereItIs` per le regole di ogni tipo');

/**
 * `<Tipo>.<campo>` letto davvero, ma che il testo da solo non lega al tipo (filtro lontano o in un altro file, variabile con un altro
 * nome, campo aggiunto dall'app): la prova è la riga di codice, letta a mano, e vale finché sta nel file. Una prova che non serve più va tolta.
 */
export const READ_PROOFS: Readonly<Record<string, readonly ReadProof[]>> = {
    'ActorTraits.add': proof('utils/actorTraits.ts', 'for (const t of traitList(rule.add, selections)) traits.add(t);', '`resolveActorTraits` riceve le sole regole ActorTraits (activeRules, championFeatEffects)'),
    'ActorTraits.remove': proof('utils/actorTraits.ts', 'removed.push(...traitList(rule.remove, selections));', 'come `add`'),
    'AdjustModifier.sheetCarry': SHEET_CARRY,
    'AdjustStrike.predicate': proof('utils/grantedStrikeAlterations.ts', 'resolveAugmentationAtoms(rule.predicate, ar.selections) : rule.predicate;', '`strikeRuleProperties` lavora sulle regole AdjustStrike (`strikePropertyKind` scarta le altre)'),
    'Aura.effects': proof('utils/auraSelfEffects.ts', 'Array.isArray(aura.effects) ? aura.effects : []', '`deriveAuraSelfRules`: la regola Aura si chiama `aura`'),
    'Aura.level': proof('utils/auraSelfEffects.ts', 'const declared = aura.level;', '`auraEffectLevel`: la regola Aura si chiama `aura`'),
    'Aura.predicate': proof('utils/auraSelfEffects.ts', 'flat(sanitize(aura.predicate))', '`deriveAuraSelfRules`'),
    'Aura.sheetCarry': SHEET_CARRY,
    'BaseSpeed.force': proof('utils/recalcMovementSenses.ts', 'else if (ar.rule.force === true) forced = Math.max(forced ?? 0, v);', '`recalculateSpeed`: il filtro `BaseSpeed` sta in un ciclo precedente (la riga di B739)'),
    'FlatModifier.removeAfterRoll': proof('utils/recalcEffects.ts', 'if (rule.key !== \'FlatModifier\' || !rule.removeAfterRoll) return false;', '`isSingleRollRule`: il filtro è in forma negata, il testo non lo lega al tipo; decide buff (esclusi) e spunte con spegnimento'),
    'FlatModifier.sheetCarry': SHEET_CARRY,
    'GrantItem.sheetCarry': SHEET_CARRY,
    'Immunity.sheetCarry': SHEET_CARRY,
    'Resistance.sheetCarry': SHEET_CARRY,
};

/**
 * `<Tipo>.<campo>` che un lettore legge per UN USO SOLO: la coppia sta in `UNREAD_FIELDS` (col numero di casi, così un caso nuovo è
 * rosso) e il suo file non vale come prova. La riga deve stare nel file: se sparisce, rileggi la coppia.
 */
export const PARTIAL_READERS: Readonly<Record<string, ReadProof>> = {
    'GrantItem.allowDuplicate': { file: 'src/utils/featChoiceParsing.ts', code: '...(rule.allowDuplicate === false ? { allowDuplicate: false } : {}),', why: 'solo le concessioni lette dai talenti (`parseGrantedItems`)' },
    'GrantItem.onDeleteActions': { file: 'src/data/pf2e-loader.ts', code: 'const onDelete = rule.onDeleteActions as { granter?: string } | undefined;', why: 'solo le condizioni concesse da una condizione (`transformCondition`)' },
    'ItemAlteration.priority': { file: 'src/utils/persistentRecovery.ts', code: 'const pa = (a.ar.rule.priority as number | undefined)', why: 'solo l’ordine delle alterazioni del recupero dai persistenti' },
    'RollOption.alwaysActive': { file: 'src/utils/itemRuleChoices.ts', code: 'r.alwaysActive !== true', why: 'solo per la scelta di partenza di un oggetto' },
    'RollOption.domain': { file: 'src/utils/effectInstances.ts', code: '(rule.domain === undefined || rule.domain === \'all\')', why: 'solo per riconoscere un’opzione semplice' },
};

const partly = (key: string) => `letto in parte da ${PARTIAL_READERS[key].file.replace(/^.*\//, '')}, ${PARTIAL_READERS[key].why}`;

/** Campi di sola presentazione o amministrazione di Foundry, per qualunque tipo di regola (nome del campo -> motivo) */
export const PRESENTATION_FIELDS: Readonly<Record<string, string>> = {
    adjustName: 'se Foundry aggiunge la scelta al nome dell’oggetto: l’app compone i suoi nomi',
    hideIfDisabled: 'Foundry nasconde la riga quando la regola è spenta',
    img: 'icona di Foundry',
    inMemoryOnly: 'Foundry non salva la copia concessa: l’app ricalcola da zero',
    mergeable: 'Foundry unisce in uno gli interruttori uguali',
    placement: 'dove la scheda di Foundry mette l’interruttore',
    prompt: 'testo della finestra di scelta di Foundry',
    reevaluateOnUpdate: 'Foundry rivaluta la concessione a ogni modifica: l’app ricalcola da zero',
    relabel: 'nome nuovo del modificatore nell’interfaccia di Foundry',
    track: 'contabilità di Foundry dei gradi concessi',
};

/** `<Tipo>.<campo>` non letto in regole che i lettori generici leggono -> motivo */
export const UNREAD_FIELDS: Readonly<Record<string, string>> = {
    'ActiveEffectLike.phase': FOUNDRY_PHASE,
    'AdjustDegreeOfSuccess.outcome': 'eccezione: una sola regola (Discarded Fleshwarp), dove `outcome: [success]` ripete ciò che `adjustment` dice già (solo il successo cambia); il `when.outcome` dell’app nasce dal predicato',
    'AdjustModifier.requiresEquipped': 'eccezione: le regole (bussole, wayfinder, Nomad’s Shawl, Pathfinder’s Mentor) tolgono la penalità «senza bussola» (-2 oggetto, description di Compass), che la scheda non genera mai: non c’è niente da togliere (`adjustModifierRules.ts`)',
    'AdjustModifier.requiresInvested': 'eccezione: il nome non esiste nello schema di Foundry (`requiresInvestment`, `rule-element/base.ts`): il campo non cambia niente (Power Suit, Subterfuge Suit)',
    'AdjustDegreeOfSuccess.type': 'eccezione: genere di prova (`skill`, `save`): il `selector` della regola dice già il tiro e l’app decide da quello',
    'AdjustModifier.damageType': 'eccezione: gestito da codice dedicato, nessun lettore generico: i quattro istinti ed Elemental Evolution in `barbarianRage.ts` (`getRageDamageType`), il fuoco di Sovraccarico (Innovazione Arma) in `classFeatureStrikes.ts` dietro la riga del pannello; Aquatic Combat ha `suppress`, il tipo non cambia nessun numero',
    'AdjustStrike.itemType': 'eccezione: una sola fonte (Shield Augmentation, `weapon`), già coperta dal codice dello scudo designato',
    'AdjustStrike.selectors': 'eccezione: una sola fonte (One with the Spirits: i tiri per colpire e i danni dei Colpi); la runa si aggiunge a ogni Colpo, che è quello che i due selettori dicono',
    'AdjustStrike.priority': 'eccezione: ordine di applicazione: due regole (Sanctified Soul, che l’app applica nel suo ordine; Drop of Convergent Waters, che la scheda dice con una nota del Colpo)',
    // Raggio dell'aura: le portate delle offerte agli alleati sono scritte a mano e non sono state confrontate con questi raggi (134 regole)
    'Aura.radius': bassa('raggio dell’aura: nessun lettore del tipo lo mostra o lo usa; le portate delle offerte agli alleati sono scritte a mano e non confrontate con questi raggi'),
    'Aura.traits': 'eccezione: tratti dell’aura (emozione, mentale, uditivo, visivo): chi ne è immune lo decide il tavolo, nessun numero della scheda li legge',
    'ChoiceSet.actorFlag': 'eccezione: copia la scelta come flag sull’attore: cercati i flag di 11 fonti, nessuna regola li legge per quella via; l’app usa la scelta salvata',
    'ChoiceSet.allowNoSelection': 'eccezione: scelta facoltativa (Bloodline Mutation, Core Cannon): scelta non fatta = nessun effetto, lo stesso risultato dell’app',
    // Trascinamento in Foundry: non è stato confrontato con le opzioni dei selettori dell'app
    'ChoiceSet.allowedDrops': bassa('che cosa si può trascinare nella scelta in Foundry: l’app ha selettori propri e nessun trascinamento; le loro opzioni non sono state confrontate con questi filtri'),
    'ChoiceSet.priority': 'eccezione: ordine delle domande di Foundry (1, 30, 50, 90, 95: Versatile Mutation, Gildedsoul, Thorn Triad): l’app ha il suo ordine, nessun numero della scheda ne dipende',
    'ChoiceSet.requiresEquipped': 'eccezione: scelta del drago sulle scaglie (Dragon Breath / Throat Scale): nessun numero della scheda ne dipende',
    'CraftingAbility.batchSizes': 'eccezione: pezzi per lotto (Munitions Crafter: 4 per dose di polvere): gli slot dell’app non lo modellano, il conto si fa dal testo',
    'CraftingAbility.craftableItems': 'eccezione: filtro degli oggetti fabbricabili (trappole, talismani): l’app non impone limiti, `craftingSlots.ts` conta solo trappole, congegni ed erbe',
    'CraftingAbility.isPrepared': 'eccezione: preparati ogni giorno (Snarecrafter, Snare Specialist / Genius): le trappole preparate hanno codice proprio, stesso risultato',
    'CraftingAbility.label': 'eccezione: titolo del riquadro di fabbricazione di Foundry: l’app ha i suoi titoli',
    'CraftingAbility.maxItemLevel': 'eccezione: livello massimo fabbricabile (metà del livello): l’app non lo impone, il limite è scritto nel talento',
    'CraftingAbility.predicate': 'eccezione: Lethargy Poisoner (grado 3 di Artigianato): l’app non modella le dosi di quel talento, quindi il predicato non ha effetto',
    'CraftingAbility.priority': 'eccezione: ordine delle capacità di fabbricazione (60): ordine proprio dell’app, nessun numero della scheda ne dipende',
    'CreatureSize.resizeEquipment': 'eccezione: con la taglia cambia l’equipaggiamento (Dire Growth, Jotun’s Heart): l’app non cambia né limiti né Ingombro con la taglia, quindi non si sbilancia',
    'DamageAlteration.priority': 'eccezione: Energized Spark (tipo del danno spirituale degli Esemplari) e Ceremony of Sun’s Gift (dadi di Sunlight Healing) alterano valori diversi: la priorità non decide nessun numero',
    'DamageAlteration.requiresEquipped': 'eccezione: cambia il tiro scritto nella description dell’oggetto (Pact of the Herald and Host, Chimera Flail, Four-Ways Dogslicer), non un numero della scheda',
    'DamageDice.toggleable': 'eccezione: i dadi di Clobber e Demolish Defenses stanno dietro un interruttore: l’app usa la RollOption dello stesso talento (provato: un dado in più, e +2 con bersaglio provocato)',
    'DamageDice.tags': 'eccezione: etichetta (`exemplar`) con cui altre regole sceglierebbero questi dadi: nessuna regola cerca quell’etichetta nei dadi',
    'EphemeralEffect.affects': EPHEMERAL,
    'EphemeralEffect.alterations': EPHEMERAL,
    'EphemeralEffect.predicate': EPHEMERAL,
    'EphemeralEffect.selectors': EPHEMERAL,
    'EphemeralEffect.uuid': EPHEMERAL,
    'FastHealing.details': 'eccezione: stringa vuota (Effect: Repair Module): niente da mostrare',
    'FlatModifier.ability': 'eccezione: caratteristica da cui prende il modificatore: tutte e 7 le fonti hanno codice scritto a mano (`recalcAbilitiesSkills.ts`, `investigatorDeviseStratagem.ts`, `kineticistBlast.ts`, `pf2e-math.ts`, `recalcDefenses.ts`, `situationalEffects.ts`)',
    'FlatModifier.ac': 'eccezione: nome interno (`shield-paragon-ac`) presente in un solo effetto d’aura: l’app usa il `selector`',
    'FlatModifier.fromEquipment': 'eccezione: `false` = il bonus non conta come bonus da oggetto per chi lo cerca in Foundry; l’app decide la sovrapposizione dal tipo di bonus (Scales of the Dragon, Animal Skin)',
    'FlatModifier.requireInvestment': 'eccezione: il nome non esiste nello schema di Foundry (`requiresInvestment`); Thunder Helm e Containment Contraption hanno il tratto `invested` e l’app chiede l’investitura',
    // La scheda differisce in un caso: il liuto «si fonde» con chi lo suona e la penalità vale anche con un altro strumento; se si toglie «in uso» sparisce (si può aggiungere a `GEAR_CARRY_RULES`)
    'FlatModifier.requiresEquipped': bassa('`false` = il modificatore vale anche non indossato; l’app conta gli oggetti segnati in uso, che è la sua convenzione (Marvelous Medicines, Spurned Lute, Vile / Whispering Remnant, Lumber Lord’s Axe); residuo: la penalità del liuto sparisce se si toglie «in uso»'),
    'FlatModifier.tags': 'eccezione: etichette con cui altre regole di Foundry scelgono questo modificatore: `bonus:tag:` è letto da `adjustModifierRules.ts` (Marchiato dalla Maledizione); Baluardo Possente ha lo stesso tipo di bonus e vale il più alto (non provato)',
    // Controllato per gruppi di destinazione (azioni, talenti, oggetti, condizioni, privilegi), non fonte per fonte; non verificati i privilegi uno per uno, il cumulo di due fonti di condizioni, Read the Land → Commune
    'GrantItem.allowDuplicate': bassa(`\`false\` = non concedere se il personaggio ha già l’elemento; ${partly('GrantItem.allowDuplicate')}: lì un talento ripetibile già posseduto arriva di nuovo salvo \`false\`. Le altre destinazioni evitano già i doppioni (N19), controllato per gruppi di destinazione e non fonte per fonte; non verificati i privilegi di classe uno per uno, il cumulo di due fonti di condizioni e Read the Land → Commune`),
    // Il caso in più dello Zerk (stadio 2) è letto: `grantee: 'detach'` da `isLastingConditionGrant` (utils/reminderConditions.ts), la condizione viene scritta e resta (zerkEffects.test.ts)
    'GrantItem.onDeleteActions': `eccezione: ${partly('GrantItem.onDeleteActions')}; negli effetti si legge solo \`grantee: 'detach'\` (Zerk, stadio 2: la condizione resta, reminderConditions.ts); per talenti e privilegi il caso non esiste, l’app ricalcola da zero`,
    'GrantItem.priority': 'eccezione: ordine di applicazione (99): una sola regola (Gildedsoul), l’app usa il suo ordine',
    // La scheda differisce in un caso: Shadowpiercer portato ma non segnato in uso (artefatto mitico, la description dice «carrying or wielding») non dà le condizioni
    'GrantItem.requiresEquipped': bassa('Shadowpiercer in uso dà già Risucchiato e Indebolito; residuo: chi lo porta senza segnarlo in uso (la description dice «carrying or wielding») non li vede'),
    'Immunity.definition': 'eccezione: immunità personalizzata (Angelic Opera Cloak, danni da caduta): l’etichetta «FallDamage» basta a dare il testo (`customLabelText` / `definitionText`; il ramo delle immunità non passa `definition` a `ruleTypes`); la riga non è provata a schermo',
    'ItemAlteration.definition': 'eccezione: quali armi altera (Agile Shield Grip: umbone o punte): codice dedicato in `agileShieldGrip.ts`',
    'ItemAlteration.label': 'eccezione: titolo della riga di descrizione aggiunta (Blood Magic, Mindshift, Unstable): solo presentazione',
    'ItemAlteration.phase': FOUNDRY_PHASE,
    // Letta in parte (recupero dai persistenti); per gli altri esempi visti aggiunge tratti o allarga aree, ma le 155 regole non sono state controllate una per una
    'ItemAlteration.priority': bassa(`${partly('ItemAlteration.priority')}: altrove l’app usa il suo ordine; le 155 regole non sono state controllate una per una`),
    'ItemAlteration.requiresEquipped': 'eccezione: scaglie del drago (Dragon Breath / Throat Scale): etichette (`other-tags`) dell’oggetto, nessun numero della scheda',
    'ItemAlteration.selector': 'eccezione: il proprio oggetto (Irezoko Tattoo, `{item|_id}`): codice sul proprio oggetto, equivalente',
    'MartialProficiency.label': 'eccezione: nome della competenza personalizzata: l’app usa `definition`',
    'MartialProficiency.priority': 'eccezione: ordine (50 e 15: Advanced Shooter): le due regole hanno condizioni diverse (classe / dedica) e il grado lo calcola l’app',
    'Resistance.override': 'eccezione: The Devil Inside sostituisce la resistenza al fuoco dell’incantesimo; le resistenze non si sommano e la più alta vince, quindi la sostituzione dà lo stesso risultato (al 12° «fuoco 6» e «fuoco 16»)',
    'Resistance.priority': 'eccezione: ordine (110): una sola regola (The Devil Inside); la sostituzione è l’`override`, riga `Resistance.override`',
    // Controllata per gruppi (109 regole), non fonte per fonte: non verificati i 43 privilegi di classe, le interfacce di scelta delle singole fonti e che la scelta mancante sia visibile al giocatore
    'RollOption.alwaysActive': bassa(`${partly('RollOption.alwaysActive')}; «sempre vera» conta solo per chi legge l’opzione nuda (Godling Dedication e Cry Havoc!), il resto è il valore di partenza della scelta (per gli oggetti con un valore iniziale scritto, The Brass Dwarf e Rowan Rifle, lo legge \`itemRuleChoices.ts\`); controllata per gruppi, non fonte per fonte`),
    // Il contatore non è stato provato su Sea Gremlin, Fully Flighted e sulla seconda scelta tattica di Tactical Excellence
    'RollOption.count': bassa('contatore dell’opzione in Foundry (`:1`, `:2`): codice a mano per Versatile Mutation e Tactical Excellence; non provato per Sea Gremlin, Fully Flighted e la seconda scelta tattica'),
    // Controllata per gruppi (57 regole): non controllati uno per uno i moduli dedicati che offrono un interruttore proprio (finisher, posture, ampliamenti)
    'RollOption.disabledValue': bassa('vale solo quando `disabledIf` blocca l’interruttore (finisher senza panache, posture non attive, ampliamenti psichici senza l’amp); per i privilegi di classe l’opzione segue `disabledIf`; non controllati uno per uno i moduli dedicati che offrono un interruttore proprio'),
    // Controllata per gruppi (194 regole): lo script confronta famiglie di tiri scritte per il triage; senza regole né selettori (Aura, Note, catene di RollOption) non è stato confrontato
    'RollOption.domain': bassa(`${partly('RollOption.domain')}; nessuna regola dello stesso oggetto usa l’opzione fuori dal suo dominio (script del triage, per famiglie di tiri; non le regole senza selettore); i nomi condivisi fra oggetti (\`playing\`) sono un solo interruttore`),
    'RollOption.phase': FOUNDRY_PHASE,
    'RollOption.priority': 'eccezione: ordine delle spunte di Foundry (51, 40, 49, 99…): solo ordine, l’app ha il suo e nessun numero della scheda ne dipende',
    'RollOption.requiresEquipped': 'eccezione: Religious Symbol e Pilgrim’s Token (il pareggio d’iniziativa guarda l’inventario per nome, `initiativeTiebreak.ts`), Flawless Celestial Shawl (nessuna regola legge la sua opzione); la spunta di Head Gem è quella accesa di partenza da `fix-3d-a`',
    'Strike.acuity': 'eccezione: campo estraneo a un Colpo (Fleshgem, Combat): dato spurio, ignorato',
    'Strike.options': 'eccezione: opzione del Colpo (Spine Stabber, `shisk-quills`) letta da Piercing Quills: il danno è provato dall’audit (`STRIKE_SLUG_DICE_PROVEN`)',
    // Il divieto di due fortune resta al tavolo: non provato se l'app lascia combinarle
    'SubstituteRoll.effectType': bassa('tipo dell’effetto della sostituzione (`fortune`, Chronoskimmer Dedication): non letto; non provato se l’app lascia combinare due fortune'),
    'SubstituteRoll.label': 'eccezione: nome della sostituzione (Assurance, Stabilize): solo testo',
    'SubstituteRoll.required': 'eccezione: sostituzione già scelta quando il predicato regge: Chronoskimmer Dedication con la scelta «stabilizza» dà 10, senza scelta si tira normale; Dark Archive è una scelta al tiro di iniziativa',
    'SubstituteRoll.selectors': 'eccezione: Fortune’s Coin (anche di platino): in Foundry il campo si chiama `selector`; è una reazione dopo un tiro fallito, il valore lo sostituisce il giocatore a mano',
    'SubstituteRoll.slug': 'eccezione: identificativo interno (`assurance`, `fortunes-coin`): non serve all’app',
};

/**
 * Coppie che il testo non può dimostrare (campi dal nome comune: `value`, `label`, `slug`, `selector`, nominati da un lettore del tipo).
 * Cricchetto sull'elenco, nei due versi; senza numero di casi: non sono difetti noti, e il numero cambierebbe a ogni regola aggiunta.
 */
export const UNPROVABLE_FIELDS: readonly string[] = [
    'ActiveEffectLike.value', 'AdjustDegreeOfSuccess.selector', 'AdjustModifier.selector', 'AdjustModifier.slug', 'AdjustModifier.value',
    'AdjustStrike.selector', 'AdjustStrike.value', 'Aura.slug', 'BaseSpeed.selector', 'BaseSpeed.slug', 'BaseSpeed.value', 'ChoiceSet.label',
    'ChoiceSet.slug', 'CraftingAbility.slug', 'CreatureSize.value', 'DamageAlteration.slug', 'DamageAlteration.value', 'DamageDice.label',
    'DamageDice.selector', 'DamageDice.slug', 'DexterityModifierCap.value', 'FastHealing.value', 'FlatModifier.label', 'FlatModifier.selector',
    'FlatModifier.slug', 'FlatModifier.value', 'Immunity.label', 'ItemAlteration.value', 'MartialProficiency.slug', 'MartialProficiency.value',
    'MultipleAttackPenalty.label', 'MultipleAttackPenalty.selector', 'MultipleAttackPenalty.value', 'Resistance.label', 'Resistance.value',
    'RollOption.label', 'RollOption.value', 'RollTwice.selector', 'Sense.selector', 'Sense.value', 'Strike.label', 'Strike.slug',
    'SubstituteRoll.selector', 'SubstituteRoll.value', 'TempHP.value', 'Weakness.label', 'Weakness.value',
];

/** Fonti (`categoria/nome`) con una Velocità `force`, che SOSTITUISCE quella del personaggio -> perché è giusto (letta la description) */
export const FORCED_SPEED_SOURCES: Readonly<Record<string, string>> = {
    'feats/Animal Fleetness': '«the Speeds granted by that shape increases by 10 feet»: la Velocità della forma, sostituita anche questa',
    'feats/Werecreature Dedication': 'le forme hanno la loro Velocità (Howl of the Wild, tabella «Werecreature Types»; lo squalo in forma animale la perde)',
};

const OWN_RAGE = 'eccezione: l’ira si gestisce con la sua casella (`RageToggle`, `instinctEmpowered`); il testo dice «While raging, you can increase»: è una scelta, non un acceso di partenza';
const SPELLSHAPE = 'eccezione: il plasmaggio si arma prima del lancio dalla barra «Plasmaggio» dell’app, non parte acceso';

/** Spunte `value: true` che l'app tiene spente (`categoria/nome|opzione`) -> motivo */
export const DEFAULT_ON_KNOWN: Readonly<Record<string, string>> = {
    'auraEffects/Effect: Glorious Banner|glorious-banner': 'eccezione: il -2 a Volontà tocca chi subisce lo stendardo altrui (i nemici): non tocca la scheda del giocatore, e l’effetto non è nella libreria',
    'battleForms/Spell Effect: Monstrosity Form|shrouded': 'eccezione: accende un’aura senza effetti (solo raggio e tratti) della forma fenice',
    'classfeature/Dragon Instinct|draconic-rage': OWN_RAGE,
    'classfeature/Spirit Instinct|spirit-rage': `${OWN_RAGE}; con la casella vale anche Tocco Fantasma`,
    'effects/Spell Effect: Bit of Luck|bit-of-luck': 'eccezione: l’errata toglie la condizione: l’effetto acceso basta (spunta «tira due volte» sul tiro salvezza)',
    'equipment/Ghost Scarf|ghost-scarf-light': `${TOKEN_LIGHT}; il +1 alla Percezione contro le infestazioni è un’altra regola, offerta sul tiro`,
    'equipment/Golden Blade of Mzali|lit-golden-blade': `${TOKEN_LIGHT}; la riga «used-elemental-form» è un’altra spunta`,
    'equipment/Life-Saver Mail (Greater)|lit-life-saver-mail': TOKEN_LIGHT,
    'equipment/Life-Saver Mail|lit-life-saver-mail': TOKEN_LIGHT,
    'equipment/Mechanical Torch|lit-mechanical-torch': `${TOKEN_LIGHT} (anche la forma, cono o emanazione)`,
    'equipment/Monarch|lit-monarch': TOKEN_LIGHT,
    'equipment/Serithtial|lit-serithtial': `${TOKEN_LIGHT}; la resistenza al vuoto è condizionata al nemico, non a questa spunta`,
    'equipment/Splithead Bow|splithead-bow-healing': 'eccezione: la guarigione rapida vale solo in combattimento e si ferma dopo le attivazioni: spenta è giusto',
    'equipment/Wand of Chromatic Burst (4th-rank)|chromatic-burst': 'eccezione: il tipo del tiro si decide quando si usa lo scoppio (con Armatura Cromatica attiva): scelta nel dettaglio dell’oggetto',
    'equipment/Wand of Chromatic Burst (7th-rank)|chromatic-burst': 'eccezione: il tipo del tiro si decide quando si usa lo scoppio (con Armatura Cromatica attiva): scelta nel dettaglio dell’oggetto',
    'feats/Elemental Evolution|evolution-damage': 'eccezione: il tipo si sceglie a ogni ira, nel modale del Barbaro (`activeRage.elementalEvolution`, `barbarianRage.ts`)',
    'feats/Forcible Energy|spellshape': `${SPELLSHAPE}; promemoria del Mago`,
    'feats/Halo|halo-active': TOKEN_LIGHT,
    'feats/Interrogate|interrogate': 'eccezione: il +2 vale solo contro la stessa religione o chi la finge: acceso sarebbe sempre sommato',
    'feats/Jotun\'s Heart|jotuns-heart-reach': 'eccezione: la spunta della posa accende anche questa: portata 3 m senza posa, 4,5 m con la posa (`strikeReach.ts`)',
    'feats/Proteankin|proteankinResistance': 'eccezione: il testo chiede di tirare a caso ogni giorno: nessun valore giusto da preimpostare (la scelta del giorno è offerta, vuota di partenza)',
    'feats/Seneschal Spell|spellshape': `${SPELLSHAPE}; una volta all’ora`,
    'feats/Spiritual Secret|spellshape': SPELLSHAPE,
    'feats/Triangulate|triangulate': 'eccezione: serve che tu e l’osservatore vediate il bersaglio: è una spunta sul tiro a distanza (`weaponOptionalModifiers.ts`)',
    'feats/Wings of Bone and Sinew|wings-of-bone-and-sinew': 'eccezione: serve un’azione che distrugge un servitore e dura 1 minuto (illimitata dal 16°): spenta è giusto',
    'heritages/Ancient Scale Azarketi|phosphorescent-spots': `${TOKEN_LIGHT}; la scurovisione è un’altra regola`,
};

/**
 * Il numero di casi di ogni riga dei quattro elenchi qui sopra, confrontato con `!==`: un caso nuovo con la stessa forma di una riga nota
 * è rosso, uno in meno chiede di aggiornare il numero.
 */
export const KNOWN_CASES: Readonly<Record<string, number>> = {
    // campi di sola presentazione: regole di ogni tipo in cui il campo non è letto
    // hideIfDisabled e Aura.radius: +1 ciascuno con Curse Maelstrom State nella libreria (raggio nella nota della carta)
    // inMemoryOnly: +1 con One with the Spirits (la concessione di Occultato)
    // relabel: -3 e -3, le AdjustModifier di Scales of the Dragon e di Scaly Hide tolte in errata
    // hideIfDisabled, placement e AdjustDegreeOfSuccess.type: +2 ciascuno coi gradi alti dei mutageni in libreria (Sereno e Colosso, Superiore e Maggiore)
    // fix-mutageni-libreria: phase +4 (Braccio Flessibile), onDeleteActions +4 (Peso Morto), EphemeralEffect +3 (Preda),
    // inMemoryOnly +2 (Idra, Pallestesico), adjustName +1 (la scelta della Preda)
    // adjustName -5 (e ChoiceSet.priority -1): le cinque scelte del grado di Dandy (due), Linguista, Mantide Rossa e Animal Actor tolte in errata
    // Earth's Mantle ChoiceSet, Skyward Slash icon and Six Pillars damage option (raw effect data).
    adjustName: 480, hideIfDisabled: 131, img: 200, inMemoryOnly: 60, mergeable: 293, placement: 216, prompt: 1, reevaluateOnUpdate: 58, relabel: 15, track: 5,
    // campi non letti
    'ActiveEffectLike.phase': 46, 'AdjustDegreeOfSuccess.outcome': 1, 'AdjustModifier.requiresEquipped': 20, 'AdjustModifier.requiresInvested': 2,
    'GrantItem.onDeleteActions': 20,'ItemAlteration.priority': 155, 'RollOption.domain': 196,'AdjustDegreeOfSuccess.type': 79,'Immunity.definition': 1, 'AdjustModifier.damageType': 7,'AdjustStrike.itemType': 1, 'AdjustStrike.priority': 2, 'AdjustStrike.selectors': 1,'Aura.radius': 134, 'Aura.traits': 43,
    'DamageDice.toggleable': 3, 'ItemAlteration.definition': 1, 'ItemAlteration.label': 72, 'ItemAlteration.selector': 1,
    'Resistance.override': 1, 'Resistance.priority': 2,'ChoiceSet.actorFlag': 19,
    'ChoiceSet.allowNoSelection': 2, 'ChoiceSet.allowedDrops': 15, 'ChoiceSet.priority': 10,'ChoiceSet.requiresEquipped': 2, 'CraftingAbility.batchSizes': 1,
    'CraftingAbility.craftableItems': 23, 'CraftingAbility.isPrepared': 3, 'CraftingAbility.label': 10, 'CraftingAbility.maxItemLevel': 3,
    'CraftingAbility.predicate': 1, 'CraftingAbility.priority': 7, 'CreatureSize.resizeEquipment': 10, 'DamageAlteration.priority': 2,
    'DamageAlteration.requiresEquipped': 5, 'DamageDice.tags': 5, 'EphemeralEffect.affects': 16,'EphemeralEffect.alterations': 5,
    'EphemeralEffect.predicate': 30, 'EphemeralEffect.selectors': 34, 'EphemeralEffect.uuid': 34,'FastHealing.details': 1, 'FlatModifier.ability': 7,
    'FlatModifier.ac': 1, 'FlatModifier.fromEquipment': 3, 'FlatModifier.requireInvestment': 3, 'FlatModifier.requiresEquipped': 8, 'FlatModifier.tags': 12,
    'GrantItem.allowDuplicate': 201, 'GrantItem.priority': 1, 'GrantItem.requiresEquipped': 2, 'ItemAlteration.phase': 1,
    'ItemAlteration.requiresEquipped': 2, 'MartialProficiency.label': 104, 'MartialProficiency.priority': 5,
    'RollOption.alwaysActive': 109, 'RollOption.count': 8, 'RollOption.disabledValue': 57, 'RollOption.phase': 21,
    'RollOption.priority': 69, 'RollOption.requiresEquipped': 5, 'Strike.acuity': 1, 'Strike.options': 1,
    'SubstituteRoll.effectType': 3, 'SubstituteRoll.label': 4, 'SubstituteRoll.required': 5, 'SubstituteRoll.selectors': 2, 'SubstituteRoll.slug': 4,
    // Velocità forzate: regole per fonte
    'feats/Animal Fleetness': 3, 'feats/Werecreature Dedication': 5,
    // spunte spente: regole per fonte e opzione
    'auraEffects/Effect: Glorious Banner|glorious-banner': 1, 'battleForms/Spell Effect: Monstrosity Form|shrouded': 1,
    'classfeature/Dragon Instinct|draconic-rage': 1,
    'classfeature/Spirit Instinct|spirit-rage': 1, 'effects/Spell Effect: Bit of Luck|bit-of-luck': 1, 'equipment/Ghost Scarf|ghost-scarf-light': 1,
    'equipment/Golden Blade of Mzali|lit-golden-blade': 1, 'equipment/Life-Saver Mail (Greater)|lit-life-saver-mail': 1,
    'equipment/Life-Saver Mail|lit-life-saver-mail': 1, 'equipment/Mechanical Torch|lit-mechanical-torch': 1, 'equipment/Monarch|lit-monarch': 1,
    'equipment/Serithtial|lit-serithtial': 1, 'equipment/Splithead Bow|splithead-bow-healing': 1,
    'equipment/Wand of Chromatic Burst (4th-rank)|chromatic-burst': 1,
    'equipment/Wand of Chromatic Burst (7th-rank)|chromatic-burst': 1,
    'feats/Elemental Evolution|evolution-damage': 1, 'feats/Forcible Energy|spellshape': 1,
    'feats/Halo|halo-active': 1, 'feats/Interrogate|interrogate': 1, 'feats/Jotun\'s Heart|jotuns-heart-reach': 1, 'feats/Proteankin|proteankinResistance': 1,
    'feats/Seneschal Spell|spellshape': 1, 'feats/Spiritual Secret|spellshape': 1, 'feats/Triangulate|triangulate': 1,
    'feats/Wings of Bone and Sinew|wings-of-bone-and-sinew': 1,
    'heritages/Ancient Scale Azarketi|phosphorescent-spots': 1,
};
