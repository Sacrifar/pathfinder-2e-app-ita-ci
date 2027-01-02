/**
 * Difetti ed eccezioni dell'audit sui tipi di danno (tipiDanno.audit.test.ts). Un «caso» è una voce scritta in un elenco, nella forma
 * `file#elenco|voce`; il conteggio è confrontato con `!==`, quindi una voce in più o in meno fa diventare rosso l'audit.
 */

export interface Difetto {
    id: string;
    gravita: 'alta' | 'media' | 'bassa';
    titolo: string;
    /** `file#elenco|voce` → quante volte la voce è scritta. */
    casi: Record<string, number>;
}

// L'elenco di resistenze e debolezze dell'editor degli effetti; il danno extra ha il suo (senza «tutti» e «fisico»).
const EFFETTI = 'src/components/desktop/CustomEffectEditor.tsx#DAMAGE_TYPES';
/** Eccezione voluta nelle tre tendine in cui si sceglie il tipo di un danno. */
const PRECISIONE = 'danno di precisione: si somma al tipo del Colpo, ma va tenuto distinto per le creature immuni (PC p. 409)';
const OGGETTI = 'src/components/desktop/CustomItemModal.tsx#DAMAGE_TYPES';
// La tendina «Aggiungi resistenza/immunità» (`id="resistance-type"`). La chiave porta dentro le opzioni: se cambiano, cambia la chiave, e
// vanno riscritte l'eccezione ed ELENCHI_RESISTENZE (l'audit diventa rosso finché non succede).
const RESISTENZE = 'src/components/desktop/DefensePanel.tsx#<select> ,Acid,All,Bleed,Bludgeoning,Cold,Electricity,Fire,Force,Mental,Physical,Piercing,Poison,Slashing,Sonic,Spirit,Vitality,Void';
const BUFF = 'src/utils/customBuff.ts#BUFF_RESISTANCE_TYPES';

/** Gli elenchi in cui si sceglie il tipo di una resistenza: a nessuno deve mancare un tipo del Remaster. */
export const ELENCHI_RESISTENZE: readonly string[] = [RESISTENZE, BUFF, OGGETTI, EFFETTI];

/**
 * Nessun difetto aperto (causa N35): TD-01, 02, 03, 06 e 07 sono corretti. La «precisione» che TD-02, TD-03 e TD-05 contavano è
 * un'eccezione voluta, come quella che era TD-04: vedi ECCEZIONI.
 */
export const DIFETTI: Difetto[] = [];

/** Quanti casi copre ogni riga. */
export const KNOWN_CASES: Record<string, number> = {};

/** Elenchi che contengono voci che non sono tipi di danno, e va bene così. `voci`: esattamente quelle ammesse, ciascuna scritta una volta. */
export const ECCEZIONI: Array<{ elenco: string; voci: string; motivo: string }> = [
    {
        elenco: 'src/utils/featChoiceOptions.ts#mutationOptions',
        voci: 'amphibious animal aquatic arcane astral beast construct divine dragon ethereal fungus giant holy occult ooze plant primal shadow unholy',
        motivo: 'Bloodline Mutation sceglie i tratti di creatura della linea di sangue. Il tipo di danno della resistenza ha una casella distinta.',
    },
    { elenco: RESISTENZE, voci: 'all physical', motivo: 'tendina «Aggiungi resistenza/immunità»: si può resistere a «tutti i danni» e ai danni «fisici», che sono categorie delle resistenze' },
    { elenco: BUFF, voci: 'all physical', motivo: 'tipi di una resistenza data da un buff: «tutti» e «fisici» sono categorie delle resistenze' },
    { elenco: EFFETTI, voci: 'all physical precision', motivo: 'tipi di una resistenza o debolezza di un effetto personalizzato: «tutti», «fisico» e «precisione» sono voci legittime (il danno extra ha un altro elenco)' },
    { elenco: 'src/utils/weaponCustomOptions.ts#EXTRA_DAMAGE_TYPES', voci: 'precision', motivo: PRECISIONE },
    { elenco: 'src/components/desktop/CustomEffectEditor.tsx#EXTRA_EFFECT_DAMAGE_TYPES', voci: 'precision', motivo: PRECISIONE },
    { elenco: 'src/components/desktop/GMMonsterEditor.tsx#DAMAGE_TYPE_OPTIONS', voci: 'precision', motivo: PRECISIONE },
    { elenco: OGGETTI, voci: 'physical precision', motivo: 'tipi di una resistenza o debolezza di un oggetto: in resistenze, debolezze e immunità «fisico» e «precisione» sono voci legittime' },
    { elenco: 'src/data/allyBuffCatalog.ts#ALLY_BUFF_CATALOG', voci: 'holy unholy', motivo: 'scelta della santificazione: si sceglie un tratto, non un tipo di danno' },
    { elenco: 'src/utils/exemplarEpithets.ts#EPITHET_ENERGIZED_OPTIONS', voci: 'wood', motivo: 'scelta del tratto della Scintilla Energizzata: «legno» è un tratto elementale' },
    { elenco: 'src/components/desktop/KineticistImpulseBrowser.tsx#KineticistImpulseBrowser', voci: 'aether air earth metal water wood', motivo: 'tratti degli elementi del Cineteico (componente oggi non montato)' },
    { elenco: 'src/components/desktop/spells/buildSpellRollData.ts#extractElementFromTraits', voci: 'air chaos earth metal water wood', motivo: 'lettura dei tratti di un incantesimo per il colore dei dadi: non offre scelte' },
    { elenco: 'src/utils/impulsePanelState.ts#ELEMENT_TRAITS', voci: 'aether air earth metal water wood', motivo: 'tratti degli elementi' },
    { elenco: 'src/utils/stanceStrikeData.ts#STANCE_STRIKES', voci: 'agile finesse nonlethal unarmed', motivo: 'tratti dei Colpi delle posture' },
    { elenco: 'src/utils/weaponPredicateFilter.ts#GRANTED_TRAITS', voci: 'abjuration arcane cantrip chaotic conjuration darkness divination divine enchantment evil evocation good holy illusion incapacitation incarnate lawful light magical necromancy negative occult positive precision primal rare spell transmutation uncommon unholy unique', motivo: 'tratti che un effetto può aggiungere a un\'arma, letti dalle condizioni delle regole' },
    { elenco: 'src/utils/mindSmithWeapon.ts#MIND_RUNE_ADVANCED', voci: 'corrosivegreater flaminggreater frostgreater holy shockgreater thunderinggreater unholy vitalizinggreater', motivo: 'nomi di rune di proprietà' },
    { elenco: 'src/utils/inventorConstruct.ts#calculateConstructStats', voci: 'death effects|disease|doomed|drained|fatigued|healing|nonlethal attacks|paralyzed|sickened|unconscious', motivo: 'immunità del costrutto: effetti e condizioni, oltre ai tipi' },
    { elenco: 'src/utils/necromancerThrallModel.ts#THRALL_IMMUNITIES', voci: 'death effects|disease', motivo: 'immunità del servo: effetti, oltre ai tipi' },
    { elenco: 'src/utils/damageBreakdown.ts#isConditionalDamage', voci: 'anarchic axiomatic chaotic evil good holy lawful unholy', motivo: 'riconosce i danni condizionati delle schede e dei dati di prima del Remaster: non offre scelte' },
    { elenco: 'src/utils/damageBreakdown.ts#hasElementalRunes', voci: 'negative positive', motivo: 'legge i tipi delle rune nei dati di prima del Remaster: non offre scelte' },
    { elenco: 'src/utils/rollFrom3DResults.ts#parseDiceFormula', voci: 'aether air chaos chaotic earth evil good healing holy lawful metal negative physical positive unholy water wood', motivo: 'legge le parole dentro una formula di tiro, comprese quelle vecchie: non offre scelte' },
    { elenco: 'src/utils/exemplarImmanence.ts#getExemplarCritThreshold', voci: 'p s', motivo: 'sigle di perforante e tagliente nei tratti versatili' },
    { elenco: 'src/utils/prereqValidator.ts#checkSpellcastingPrereq', voci: 'necromancy', motivo: 'parole cercate in un prerequisito' },
    {
        elenco: 'src/utils/preparedSlots.ts#modifiers',
        voci: 'ally animal blank broken cave corporeal dead destroyed domesticated dying extraplanar falling flat flying freestanding '
            + 'held human-size humanoid hunted immobile inanimate intelligent living magic metal mindless mounted non-hostile non-magical '
            + 'other petrified physical rope-like sentient siege similar sleeping sling solid specific stone touched triggering unattended '
            + 'unconscious undead unholy willing wooden your',
        motivo: 'Incantesimi Combinati usa queste parole per riconoscere i vincoli del bersaglio. Anche slashing, piercing e force qualificano il bersaglio e non offrono una scelta di danno.',
    },
    { elenco: 'src/icons/damageTypes.ts#chiavi di DAMAGE_TYPE_ICON', voci: 'precision', motivo: 'tabella delle icone: l\'icona del danno di precisione, non una scelta' },
    { elenco: 'src/data/damageTypes.ts#chiavi di OTHER_DAMAGE_TYPE_IT', voci: 'evil good holy negative nonlethal physical positive unholy', motivo: 'parole riconosciute nelle schede già salvate (tipo personalizzato e danni di prima del Remaster): non offre scelte' },
    { elenco: 'src/data/damageTypes.ts#valori di OTHER_DAMAGE_TYPE_IT', voci: 'evil good holy negative nonlethal physical positive unholy', motivo: 'le stesse parole in italiano, riconosciute nelle schede già salvate: non offre scelte' },
    { elenco: 'src/utils/monsterDisplay.ts#ALIGNMENT_TRAITS', voci: 'chaotic evil good lawful', motivo: 'tratti di allineamento delle creature Pre-Remaster da NON mostrare (QA n241 FL5, FL11): è il filtro che li toglie, non offre scelte' },
    { elenco: 'src/utils/monsterDisplay.ts#damageNames', voci: 'holy unholy', motivo: 'parole riconosciute dopo un danno fisso nei testi d\'attacco già scritti («1d8 perforante più 1 sacro»), per tirarlo con i dadi: il GM scrive testo libero, l\'archivio non le usa come tipo; non offre scelte' },
    { elenco: 'src/utils/spellDescriptionDamage.ts#rollOfTag', voci: 'healing persistent precision splash', motivo: 'categorie di un tag @Damage che non sono il tipo del danno, saltate per trovarlo: non offre scelte' },
    { elenco: 'src/utils/criticalDeck.ts#HIT_COLUMNS', voci: 'bombspell', motivo: 'colonne delle carte del mazzo dei colpi critici: «bomba o incantesimo» è una colonna della carta, non un tipo di danno; non offre scelte' },
];
