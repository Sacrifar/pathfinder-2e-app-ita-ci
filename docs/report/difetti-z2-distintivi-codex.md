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

## Dedizioni preparate nel blocco principale (claude/codex-z2p)

- `repertoireSpellRanks` restituisce una sola scelta al grado salvato per le Dedizioni preparate. Solo gli spontanei aggiungono versioni e distintivi. Player Core p. 215, i benefici base danno gli slot di 1°, 2° e 3° e riservano il distintivo a chi ha un repertorio. I quattro talenti riportano «You gain the Basic Spellcasting Feat benefits.»
- Altri lettori controllati: `SpellRow` (rimozione), `printSpells`, `sheetTabs`, `summonSources`, `restrictedSlotSpells`, `signatureSpellRules` ed `eldritchShotStrike`. Evoca e Colpo Mistico usano il grado scelto finché lo slot è libero.
- Otto prove rosse prima del fix in `CharacterSheetPage.cambioClasse.dom.test.tsx`, poi verdi. FL7 e Benedizione tornano a 1/1. Chierico, Druido, Mago e Strega mantengono il 2° grado tra Stregone e Guerriero, 8 → 3 → 8, ricarica, lancio, ritorno e rimozione. Verificati anche distintivi salvati, Freccia Acida al 3° e i controlli già verdi di Bardo e Stregone su Guerriero.
- Giro di critica sulla pagina 4 e sul selettore Evoca. Una nona prova rossa con la prima correzione ha fatto preservare le preparazioni esplicite delle vecchie schede anche in presenza di trucchetti noti.
- Vitest senza cache, massimo 2 fork, 36 file in 124,17 s, 4.216 prove verdi e 32 saltate nelle fixture QA. Verdi `tsc -b` mirato (scratchpad `tsconfig.z2p.json`), ESLint sui sette file e `git diff --check`. Scheda in happy-dom, stampa con `buildPrintPage4`. Niente browser, suite completa, audit, banco, test:guardie o PR come da brief.
- `check:delegato --no-tsc --base c2229339d` con i nove percorsi e massimo 2 fork, rosso sui due gruppi Vitest (fixture e sei file vicini), verdi gli altri controlli. Log troncato. Riprodotto con cache su `spellHeightening.test.ts`, 19/19 verdi poi `EPERM` su `node_modules/.vite/vitest/results.json`. Richiesta di autorizzazione fallita. Entrambi i gruppi sono inclusi nel giro verde senza cache.
- Colpo Mistico, Mago e Stregone. `getEffectiveRepertoire` esclude le concessioni dei soli oggetti prima di aggiungere le altre fonti. `addBrowserSpellTo` conserva Snowball imparato anche dopo la rimozione dell’Attenuatore (Rage of Elements p. 224, «The gate attenuator casts a 1st-rank spell»).
- Altri lettori controllati: il filtro corregge anche `restrictedSlotSpells`, stampa e conteggio dei posti. `spendEldritchShot` rivalida la selezione e lascia libero lo slot. Quattro prove rosse e poi verdi in `eldritchShotStrike.test.ts`. Vitest senza cache, 24 file, 4.054 verdi e 32 saltate. Verdi TypeScript mirato ed ESLint.

## Concessioni condivise con gli oggetti (sopra be2a369ab)

- `prepareSpellGrants` toglie le vecchie concessioni degli oggetti. `addItemSpells` le ricalcola dopo classe, Dedizioni e talenti. La pietra concede Presagio «as a divine innate spell once per day», mentre The Infinite Eye lo concede al 2° grado. Lo Stregone mantiene anche i doni dei talenti dopo il secondo calcolo degli slot. Il Magus traccia le sole aggiunte dello studio («Add any studious spell you gain to your spellbook if you don't know it already»). Le formule preesistenti senza indicazione della fonte restano nel libro.
- Altri lettori controllati: repertorio, posti, stampa, Colpo Mistico, slot ristretti, Evoca e libri delle Dedizioni. `signatureSpellRules` usa il repertorio della scheda. Snowball del solo oggetto lascia libero il posto di Fear, la scelta salvata torna attiva se appresa (Player Core p. 99, «For each spell rank you have access to, choose one spell of that rank»).
- Rossi prima del fix in `recalcSpells.items.test.ts` (coppie, Evoluzione Arcana e, nel giro di critica, cambio di studio del Magus), `signatureSpellRules.test.ts` (Bardo e Stregone) e `esotericPolymath.test.ts` (R4 aggiornato al requisito del brief, pietra unica fonte al 17° e Profonda Sapienza attiva al 18°).
- Tabella dai dati con 40 coppie al 10° e altre 12 al 20°, incluse le varianti di lignaggio. Provati i due ordini, la salita dal 1°, discesa e risalita, ricarica e rimozione di ciascuna fonte. Aggiunti due controlli di conservazione dopo il fix, Presagio in stampa al 5° con vecchio salvataggio e Translocate imparato a mano.
- Vitest senza cache, massimo 2 fork. Su 63 file, sei differenze nelle tre fixture del Magus. Evitato il campo vuoto al 5° e aggiornati i due id concessi in `SC3-magus-scintillante-L7.json`. Ripetuti 18 file, 3.828 verdi e 32 saltati nelle fixture QA. Verdi anche i 45 file restanti al primo giro. TypeScript mirato (`tsconfig.z2-items.json` nello scratchpad), ESLint e `git diff --check` verdi. Saltato `check:delegato` perché imposta 3 fork e usa la cache. Niente test:guardie, suite completa, banco, browser o PR.
