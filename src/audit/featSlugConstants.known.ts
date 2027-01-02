/** Casi noti dell'audit featSlugConstants. Vedi featSlugConstants.audit.test.ts e docs/report/sf2-audit-costanti.md. */

/**
 * Per caso (chiave `file::NOME::letterale`): numero ESATTO di occorrenze del letterale nella costante + motivo. Scendendo (corretto) o salendo
 * (caso nuovo) il test diventa rosso. I casi che featSlugUnknown vede gia' (stesso file e stesso letterale: GUARDS_FURY_IDS, HIEROPHANT_IDS,
 * CONFLUX_FEATS) restano nel suo KNOWN e qui non si ripetono.
 */
export const KNOWN_CONSTANT_SLUG_GAPS: Record<string, { count: number; reason: string }> = {
    ...Object.fromEntries(['fam-erudite', 'fam-luminous', 'fam-medic', 'fam-radiant'].map(id => [`utils/familiarAbilitySlots.ts::DIVINE_EMISSARY_ABILITIES::${id}`, {
        count: 1,
        reason: 'Divine Emissary offre capacità di famiglio. getFamiliarCatalog costruisce questi id dai file di pf2e/familiar-abilities.',
    }])),
    ...Object.fromEntries(['stance1', 'stance2'].map(flag => [`utils/fuseStance.ts::STANCE_FLAGS::${flag}`, {
        count: 1,
        reason: 'Chiave della risposta in choiceMap di Fuse Stance. Lo slug della posizione è il valore della risposta.',
    }])),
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
    // coppie [stirpe, tradizione]: il conteggio e' quante volte il letterale compare nella tabella
    ...Object.fromEntries(Object.entries({
        aberrant: 1, aesir: 1, angelic: 1, demonic: 1, diabolic: 1, draconic: 1, elemental: 1, fey: 1, genie: 1, hag: 1, harrow: 1,
        imperial: 1, nymph: 1, phoenix: 1, psychopomp: 1, shadow: 1, undead: 1, wyrmblessed: 1, arcane: 3, divine: 7, occult: 4, primal: 4,
    }).map(([literal, count]) => [`utils/dedicationSpellcasting.ts::BLOODLINE_TRADITIONS::${literal}`, {
        count,
        reason: 'FALSO POSITIVO: chiavi di stirpe e tradizioni magiche, non talenti; la tabella sembra un elenco di id perche\' il suo `.find` e\' seguito dalla ricerca della Dedizione per `featId`.',
    }])),
    'utils/oracleExtras.ts::FEAT_IDS::revelations-focus': {
        count: 1,
        reason: 'VOLUTO: forma storica «revelations-focus» (senza apostrofo) tenuta per le schede salvate prima, nella stessa riga dello slug vero «revelation\'s-focus» e dell\'_id (gia\' presenti).',
    },
};
