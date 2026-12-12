/** Casi noti dell'audit featSlugConstants. Vedi featSlugConstants.audit.test.ts e docs/report/sf2-audit-costanti.md. */

/**
 * Per caso (chiave `file::NOME::letterale`): numero ESATTO di occorrenze del letterale nella costante + motivo. Scendendo (corretto) o salendo
 * (caso nuovo) il test diventa rosso. I casi che featSlugUnknown vede gia' (stesso file e stesso letterale: GUARDS_FURY_IDS, HIEROPHANT_IDS,
 * CONFLUX_FEATS) restano nel suo KNOWN e qui non si ripetono.
 */
export const KNOWN_CONSTANT_SLUG_GAPS: Record<string, { count: number; reason: string }> = {
    'utils/strikeTraitToggles.ts::STRIKE_TRAIT_TOGGLES::bolt-of-war': {
        count: 1,
        reason: 'VOLUTO (lotto I1): «bolt-of-war» e\' l\'attivazione della Jistkan War Crossbow (un oggetto), non un talento: la voce ha `itemToggle: true` e `isStrikeTraitToggleOn` non cerca il talento.',
    },
    'utils/strikeTraitToggles.ts::STRIKE_TRAIT_TOGGLES::solar-flame': {
        count: 1,
        reason: 'VOLUTO (fix QA giro I, riga 4): «solar-flame» e\' l\'attivazione «Sear the Sky» dell\'Iris of the Sky (un oggetto), non un talento: la voce ha `itemToggle: true` e `isStrikeTraitToggleOn` non cerca il talento.',
    },
    'utils/strikeTraitToggles.ts::STRIKE_TRAIT_TOGGLES::divine-retribution': {
        count: 1,
        reason: 'VOLUTO (audit degli scostamenti): «divine-retribution» e\' il dono di reliquia che Skysunder attiva (un oggetto), non un talento: la voce ha `itemToggle: true` e `isStrikeTraitToggleOn` non cerca il talento.',
    },
    ...Object.fromEntries(['piston-gauntlet', 'reactive-snap', 'drink-life', 'chop-down', 'alkenstar-criminal', 'retribution-axe'].map(slug => [`utils/strikeTraitToggles.ts::STRIKE_TRAIT_TOGGLES::${slug}`, {
        count: 1,
        reason: `VOLUTO (review of #210): «${slug}» e' l'attivazione di un'arma (un oggetto), non un talento: la voce ha \`itemToggle: true\` e \`isStrikeTraitToggleOn\` non cerca il talento.`,
    }])),
    'utils/oracleExtras.ts::FEAT_IDS::revelations-focus': {
        count: 1,
        reason: 'VOLUTO: forma storica «revelations-focus» (senza apostrofo) tenuta per le schede salvate prima, nella stessa riga dello slug vero «revelation\'s-focus» e dell\'_id (gia\' presenti).',
    },
};
