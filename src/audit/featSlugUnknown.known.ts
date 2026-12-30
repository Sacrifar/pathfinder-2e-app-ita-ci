/** Casi noti dell'audit featSlugUnknown. Vedi featSlugUnknown.audit.test.ts e docs/report/sf2-audit-slug-ignoti.md. */

/** Forma storica (senza apostrofo/punteggiatura o camelCase) tenuta per compatibilita' con voci salvate da versioni vecchie; lo slug vero e' gia' accettato nello stesso punto. */
const LEGACY = (trueSlug: string): string => `VOLUTO: forma storica accettata per compatibilita', accanto allo slug vero del loader ${trueSlug} (gia' presente nello stesso confronto).`;

/** Per caso: chiave `file::ambito::letterale` → motivo (caso voluto o spiegato singolarmente). */
export const KNOWN_UNKNOWN_SLUG_GAPS: Record<string, string> = {
    'utils/monkSimpleFeats.ts::hasPathToPerfection::path-to-perfection': 'VOLUTO: Path to Perfection e\' un privilegio di classe del Monaco (class-features/path-to-perfection.json, 7°), non un talento; il rilevatore non ha chiamanti vivi e lo usa classSimpleFeats.activeFeats.a.test per la regola attivo/inattivo. Gli altri rilevatori del Monaco con slug inesistenti sono stati rimossi (sf2-monk-slug-remaster).',
    'utils/animistSimpleFeats.ts::hasSpiritFamiliar::spirit-familiar': 'VOLUTO: forma storica senza suffisso («spirit-familiar», non e\' uno slug dei dati: i veri sono spirit-familiar-animist e spirit-familiar-witch), accettata e coperta da animistSimpleFeats.slug.test, nella stessa funzione dello slug vero (risolto dall\'_id); la Strega tiene la stessa forma (witchSimpleFeats.isSpiritFamiliarFeat). Da confermare col coordinatore (sf2-animist-id).',
    'components/desktop/ChampionModal.tsx::ChampionModal::champion': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'champion\'), non un talento.',
    'components/desktop/CommanderModal.tsx::CommanderModal::commander': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'commander\'), non un talento.',
    'utils/druidAnimalCompanion.ts::hasDruidAnimalCompanionFeat::druid': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'druid\'), non un talento.',
    'utils/prereqValidator.ts::parseAndCheckPrereq::druid': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'druid\'), non un talento.',
    'utils/prereqValidator.ts::parseAndCheckPrereq::ranger': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'ranger\'), non un talento.',
    'utils/rangerAnimalCompanion.ts::hasRangerAnimalCompanionFeat::ranger': 'VOLUTO: argomento di classe di hasCompanionFeat(character, \'ranger\'), non un talento.',
    'utils/druidSimpleFeats.ts::hasWildEmpathy::wild-empathy': 'VOLUTO: Wild Empathy e\' un privilegio del Druido, nei dati non esiste come talento (nessun id da riconoscere).',
    'utils/druidSimpleFeats.ts::hasHierophantsPower::hierophants-power': 'VOLUTO: forma senza apostrofo tenuta per le voci vecchie accanto a «hierophant\'s-power» (slug del loader, che risolve anche l\'_id).',
    'utils/barbarianRage.ts::GUARDS_FURY_IDS::guards-fury': LEGACY('«guard\'s-fury»'),
    'utils/classSpellExtras.ts::getCharacterFontSpells::versatileFont': LEGACY('«versatile-font»'),
    'utils/clericDivineFont.ts::hasVersatileFont::versatileFont': LEGACY('«versatile-font»'),
    'utils/clericDomainSystem.ts::hasDomainFocus::domainFocus': LEGACY('«domain-focus»'),
    'utils/fighterCombatFlexibility.ts::findUltimateFlexibilityEntry::ultimateFlexibility': LEGACY('«ultimate-flexibility»'),
    'utils/fighterWeaponSpecialization.ts::getAdvancedWeaponGroups::advancedWeaponTraining': LEGACY('«advanced-weapon-training»'),
    'utils/fighterWeaponSpecialization.ts::getAdvancedWeaponTrainingGroup::advancedWeaponTraining': LEGACY('«advanced-weapon-training»'),
    'utils/fighterWeaponSpecialization.ts::hasAdvancedWeaponTraining::advancedWeaponTraining': LEGACY('«advanced-weapon-training»'),
    'utils/fighterSimpleFeats.ts::hasReactiveStance::reactive-stance': 'VOLUTO: Reactive Stance non e\' un talento Remaster (assente dai dati e da Player Core; la descrizione che portava e\' Tactical Reflexes). Nessun chiamante; tenuto fino alla decisione di toglierlo (docs/report/sf2-slug-fighter.md).',
    'utils/investigatorSimpleFeats.ts::hasWhodunnit::whodunnit': LEGACY('«whodunnit?»'),
    'utils/magusSimpleFeats.ts::hasConjurersCountermeasure::cascade-countermeasure': LEGACY('«conjurer\'s-countermeasure» (e l\'_id hJlLmjW0NNeV1Ous)'),
    'utils/magusSimpleFeats.ts::magusFeatIds::cascade-countermeasure': LEGACY('«conjurer\'s-countermeasure» (e l\'_id hJlLmjW0NNeV1Ous)'),
    'utils/magusSpellcasting.ts::CONFLUX_FEATS::cascade-countermeasure': 'VOLUTO: slug storico (vecchio nome di Conjurer\'s Countermeasure) per le voci salvate prima del cambio di nome; la riga ha anche lo slug vero «conjurer\'s-countermeasure» e l\'_id.',
};

/**
 * Per file: numero di casi ancora da correggere + motivo. Il conteggio deve essere ESATTO: scendendo (corretto) o salendo (caso nuovo)
 * il test diventa rosso. Quando un file e' pulito togli la riga. Elenco dei casi: audit-out/featSlugUnknown.json dopo `npm run audit:effects`.
 * Vuoto dal 2026-11-19 (sf2-slug-ignoti-residui): ogni caso rimasto sta in KNOWN_UNKNOWN_SLUG_GAPS con il suo motivo.
 */
export const KNOWN_UNKNOWN_SLUG_FILE_DEBT: Record<string, { count: number; reason: string }> = {};
