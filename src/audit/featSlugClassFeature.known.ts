/** Casi noti dell'audit featSlugClassFeature. Vedi featSlugClassFeature.audit.test.ts e docs/report/sf2-audit-costanti.md. */

/** Per caso (chiave `file::ambito::letterale`): motivo (caso voluto o spiegato singolarmente). */
export const KNOWN_CLASS_FEATURE_AS_FEAT: Record<string, string> = {
    // lo stesso caso e' in featSlugUnknown.known.ts (KNOWN_UNKNOWN_SLUG_GAPS): qui e' classificato come privilegio
    'utils/monkSimpleFeats.ts::hasPathToPerfection::path-to-perfection': 'VOLUTO: Path to Perfection e\' un privilegio del Monaco (class-features/path-to-perfection.json, 7°), non un talento; il rilevatore non ha chiamanti vivi e lo usa classSimpleFeats.activeFeats.a.test per la regola attivo/inattivo (stesso motivo di featSlugUnknown.known.ts).',
};
