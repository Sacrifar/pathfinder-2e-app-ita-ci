# Distintivi ordinari e Colpo Mistico

## Esito

Corretti entrambi i difetti su `claude/codex-z2u`, senza commit, push o PR.

## File e comportamento

- Player Core p. 99, Signature Spells. Il distintivo copre anche i gradi inferiori fino al minimo. Dal JSON «If you've learned a signature spell at a higher rank than its minimum, you can also cast all its lower-rank versions without learning those separately.»
- `spellHeightening` distingue il grado scelto dalle versioni apprese e dai lanci gratuiti. `mainSpellRepertoire`, `SpellsPanel` e `SpellRow` contano e rimuovono solo le scelte reali. `signatureSpellRules` verifica il posto anche senza la base. Il prestito del libro resta al minimo, il distintivo del giorno segue la stessa regola degli altri.
- Player Core 2 p. 198, Eldritch Shot. Dal JSON «You Cast a Spell that takes 1 or 2 actions to cast and requires a spell attack roll.» `eldritchShotStrike` usa il repertorio effettivo e `isSignatureSpell` attraverso `spontaneousSpellRanks`. Mostra ogni grado con slot libero una sola volta per fonte. Il danno parte dalla formula originale.
- Altri lettori controllati: stampa, `summonSources` e `restrictedSlotSpells` (corretti anche sotto il grado appreso), `sheetTabs.hasSummonSpell` (già filtra per grado), `battleFormTab` (include le versioni tramite `allCharacterSpellIds`, offre già i gradi inferiori), Dedizione separata invariata.
- **Fuori misura**. `magusSpellstrikeStrike` legge soltanto trucchetti e preparazioni del blocco principale. Il Colpo Magico ignora tutta la Dedizione separata. Per supportarla servono la fonte nelle due selezioni salvate e nelle chiavi, la CD della voce e la spesa dei suoi slot.

## Comandi eseguiti

- Vitest senza cache, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo giro con un errore in Heal/Harm (dati parziali senza tratti). Ora si controllano gli slot speciali solo se il massimo ordinario non basta. Ripetuti tutti i 50 file in 101,98 s, 4.302 prove verdi e 32 saltate nelle fixture QA.
- `tsc -b` mirato (configurazione `tsconfig.z2u.json` nello scratchpad, dieci file e dipendenze) ed ESLint sui dieci file verdi.
- `git diff --check` verde. `check:delegato --no-tsc --base 7ef6fa70b --allow <12 percorsi>` con `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2` rosso per i due gruppi Vitest (fixture e 34 file vicini), log troncato. Verdi area, residui, stili, report, chiavi, dati e lint. Riprodotto con cache su `spellHeightening.test.ts`: 17/17 verdi, poi `EPERM` scrivendo `node_modules/.vite/vitest/results.json`. Richiesta di autorizzazione per ripetere il controllo fuori sandbox fallita. Tutti i file coperti nel giro senza cache.
- test:guardie: non eseguito, il brief limita ai controlli mirati senza PR.

## Test visti rossi prima del fix

- `CharacterSheetPage.cambioClasse.dom.test.tsx` › Evoca Non Morto al 2° (mancava il 1°), sola versione di Lenire al 2° (nessuna riga), Colpo Mistico dello Stregone con Evoluzione Arcana (mancava il 3°).
- `esotericPolymathRank.test.ts` › stampa, Evoca e slot ristretto (selettore e versione), Freccia Acida al Colpo, Stregone e Bardo senza Dedizione da Bardo.

## Checklist

1. Rosso prima del fix sì, otto prove.
2. Stringhe EN/IT n.a., nessun testo nuovo.
3. Nomi sì, scheda in italiano.
4. Slug e id n.a., nessun rilevatore nuovo.
5. Livello sì, 8 → 4 → 8.
6. Situazionali n.a., invariati.
7. Inventario n.a., gradi derivati in lettura.
8. Desktop e mobile condividono il pannello, provato il DOM desktop.
9. Doppia applicazione esclusa nella prova con grado scelto e versione coincidenti.
10. Report verificato sul diff.
11. Manuale e JSON sì, riferimenti sopra.
12. Giro di critica sì, cambio classe e ritorno, ricarica, spunta rimossa, slot esauriti e selezione invalidata.
13. Estensioni ad altri talenti n.a., stesse fonti di distintivi.
14. Test dell'area sì, inclusi i file vicini.
15. Lettori verificati come sopra, limite del Magus documentato.
16. Doppioni sì, una riga per grado e una scelta per fonte, incantesimo e grado.

## Da ricontrollare nel browser / Non verificato

Nessun browser, suite completa, build, audit, banco o CI. I flussi sulla scheda usano happy-dom. Nessun CSS modificato.

## Decisioni richieste

Nessuna. Candidato strumento: confronto automatico tra gradi in stampa e menu dei Colpi dopo la spesa degli slot.
