# Riserva di Focalizzazione, archetipo Strega, qi di Student of Perfection

## Esito
Fatto, branch `claude/fix-focalizzazione-archetipi` (nato da `claude/fix-riserva-strega`, con `origin/lavoro/migliorie-6` unito prima della PR).

1. **Riserva di Convocatore, Druido, Bardo**: un punto per ogni incantesimo di focalizzazione (Player Core p. 298), al massimo 3.
2. **Archetipo Strega**: i talenti da strega ottenuti danno il maleficio, il punto di Riserva e (le Lezioni) l'incantesimo del famiglio.
3. **Monaco + Student of Perfection**: gli incantesimi della dedizione sono occulti qualunque sia la scelta del Monaco.
4. **In più, stessa regola (non nell'incarico): Riserva del Monaco.** Qi Spells preso due volte, o con Advanced/Master/Grandmaster Qi Spells, dava 1 punto solo. Commit a parte (`55f8c296b`), si può togliere da solo.

## File e comportamento
- `focusCalculator.ts`: rami Convocatore (`getSummonerLinkSpellIds`, i trucchetti non contano) e Druido (ordine + Order Magic); Lingering Composition del Bardo maestro non è più saltata; punti qi per incantesimo (`getQiFocusPoints`), anche nel ramo Magus/Negromante.
- `archetypeSpellFeats.ts`: Untamed Form aggiunge un punto; malefici dell'archetipo Strega; segno `studentOfPerfection` sulla voce concessa dalla dedizione e su Perfect Ki.
- `summonerSpells.ts`, `EidolonOptions.tsx`: **bug preesistente**: lo slug era `eidolons-wrath` invece di `eidolon's-wrath`, quindi Eidolon's Wrath non dava né l'incantesimo né la scelta del tipo di danno.
- `witchSpells.ts`, `spellSources.ts`, `recalcSpells.ts`, `types/character.ts`: fonte dei malefici (Intelligenza, tradizione del patrono) e `grantedSpells` sulla voce di archetipo (incantesimo del famiglio, ricostruito a ogni ricalcolo; quelli aggiunti a mano restano).
- `featurePlanChoices.ts`: la scelta della tradizione qi sta sotto il primo talento qi **proprio**, non sotto quello della dedizione.
- Test e fixture: `focusPoolCount.test.ts` e `witchArchetypeHexes.test.ts` (nuovi), `monkQiTradition.test.ts`; schede QA `FL7`, `FL8`, `FL9`.
- `docs/MAPPA-APP.md`: due righe aggiornate.

## Regole (manuale)
- Player Core p. 298: la Riserva ha tanti punti quanti gli incantesimi di focalizzazione, massimo 3.
- Secrets of Magic, Evocatore: Extend Boost, Unfetter Eidolon, Lifelink Surge, Eidolon's Wrath «Increase the number of Focus Points in your focus pool by 1»; i trucchetti di legame non costano.
- Player Core, Druido: Untamed Form «You gain the untamed form order spell», anche per l'ordine Selvaggio che ha già Untamed Shift. Bardo maestro: «You learn the lingering composition focus spell».
- Player Core, Witch Dedication: «aside from the tradition, you don't gain any other effects the patron would usually grant» (niente Hex Spells né trucchetto del patrono). Basic Lesson: «You gain its associated hex, and your familiar learns the associated spell».
- Lost Omens World Guide, Student of Perfection: «Your ki spells from Student of Perfection are occult spells».
- Player Core 2, riquadro Qi Spells: «The maximum Focus Points your focus pool can hold is equal to the number of focus spells you have».

## Test cambiati (fissavano la regola vecchia)
- `focusCalculator.test.ts`: Bardo maestro 1 → 2, con Soothing Ballad 2 → 3.
- `secondaryClassGrantedFeats.test.ts`, `secondaryClassSpecialization.test.ts`: la musa del Maestro aggiunge un punto (prima «non conta due volte»).
- `__reference__/specs/bard.ts`: Riserva attesa 2 a tutti i livelli.
- Schede QA `GC2`, `O3S1`, `Q16` (Druido con Untamed Form), `Q12`, `QFA-14` (Bardo con Lingering Composition): 1 → 2; controllato che hanno due incantesimi di focalizzazione non trucchetto.
- `featLevelReaders.audit.test.ts`: conteggi dei lettori aggiornati (`getOwnQiSpellFeats` serve anche alla riga del piano).

## Comandi eseguiti (con risultato)
- Sul ramo con la base unita: file di test dell'area (grep sui nomi toccati) più `importCycles`, `moduleInitOrder`, `featLevelReaders`, `__reference__`, `qaFixtures`: 182 file, 7084 passati, 33 saltati.
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`: 2601 passati, 30 saltati.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (`tsc -b` 0 errori, eslint 0 su 18 file, 15 file di test cambiati verdi). Il controllo d'area non prova nulla: `--allow` è l'elenco dei file cambiati.
- test:guardie (con gli audit, dopo il via del coordinatore e dopo aver unito `f210d11c2`): **tutto verde in 510 s**. Corsa principale 89 file, 4886 passati, 30 saltati; audit 12 file, 160 passati; isolati 3 file, 14 passati. `check:delegato` e i test dell'area sono di prima di questa unione.

## Checklist
1. Test rosso prima del fix: sì per le correzioni (sotto); no per le prove di guardia sul grado e su slug/`_id`.
2. Stringhe in entrambe le lingue: n.a. (nessun testo nuovo nell'interfaccia).
3. Nomi inglesi nell'interfaccia italiana: nessuno visto sulle schede FL7-FL9.
4. Slug e `_id`: sì, test per i talenti Strega e per `grantedBy` della dedizione; Ira dell'Eidolon riconosce entrambi (`hasEvolutionFeat` normalizza l'id; i test usano l'`_id`, il browser lo slug).
5. Livello: sì (talento sopra il livello per Convocatore, Strega, qi; gradi al 9° e 17°).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.; `grantedSpells` segna solo ciò che il passo aggiunge.
8. Desktop e mobile: sì, FL7-FL9 a 1440 e 375.
9. Doppia applicazione: sì; Qi Spells è escluso dal conteggio per talento, per non contarlo due volte.
10. Report coerente col codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: le quattro prese qi seguono la stessa frase di Player Core 2.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: Riserva, linguetta Focalizzazione, intestazioni, piano, scelta dell'Ira; **stampa non guardata**.
16. Collisioni e doppioni: fonte `focus-feat:Student of Perfection` separata da quella qi del non Monaco; incantesimo del famiglio senza doppioni.

## Test visti rossi prima del fix
- `focusPoolCount.test.ts` › Convocatore, Druido, Bardo (15 su 20), «Eidolon's Wrath è fra gli incantesimi di focalizzazione»; «Monaco: un punto per ogni incantesimo qi» (4).
- `witchArchetypeHexes.test.ts` › 7 su 11 (gli altri provano che senza talenti non arriva nulla).
- `monkQiTradition.test.ts` › «solo quello della dedizione…», «poi un Incantesimi del Qi del Monaco…», «Monaco come seconda classe…».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Fatto da me a 1440 e 375, IT ed EN (server poi fermato, `pf2e-characters` salvato prima e ripristinato). `FL7`-`FL9` visti **prima** di unire la base (49 commit, nessun file in comune); `O3S1` e `QFA-14` dopo.
- `O3S1-druido-forma-L12`: Focalizzazione: Mutamento Selvaggio e Forma Selvaggia, 2 punti.
- `QFA-14-bardo-spenti-L10`: Focalizzazione: 2 punti, Controesibizione e Composizione Persistente.
- `FL7-guerriero-strega-L6`: Incantesimi → Archetipo Strega: Legame Spirituale al 1° rango; Focalizzazione: Impulso Vitale, 1 punto, «(Divino)», Int.
- `FL8-monaco-perfezione-L5`: Focalizzazione: Impeto di Qi e Sconvolgimento Interiore, 2 punti, due intestazioni (Occulto, Divino). Nel piano la scelta «Tradizione» è sotto il talento di 4°; scegliendo Occulto resta una sola intestazione.
- `FL9-convocatore-L6`: Focalizzazione: 3 punti, Potenziare Eidolon (trucchetto), Ondata Evolutiva, Prolungare il Potenziamento, Ira dell'Eidolon; in Compagni → Aggiungi → Eidolon, la riga «Ira dell'Eidolon: tipo di danno».

## Non verificato
- Stampa, Riposo e vista GM con le Riserve nuove; CI; suite completa e audit.
- La Dedizione dell'Allievo si può mettere solo da fixture o da codice (vedi sotto): non l'ho scelta dalla finestra.

## Limiti e cose trovate, non corrette (decide il coordinatore)
- **Dedizione dell'Allievo non selezionabile dalla finestra dei talenti** (prerequisito misto): già segnalata in `fix-riposo-tomo-it.md`.
- Con due tradizioni la linguetta mostra due intestazioni ma non dice quale incantesimo segue quale (disegno esistente).
- L'incantesimo del famiglio dell'archetipo Strega ha la «×»: tolto, torna al ricalcolo successivo.
- Archetipo Evocatore (Basic Synergy → Extend Boost e simili): probabilmente nessun incantesimo di legame al non Evocatore (da verificare). Archetipo Druido con Order Magic via Advanced Wilding: nessun incantesimo.
- Magus e Negromante: i talenti di focalizzazione contati per nome (non i qi) non entrano nella loro Riserva.
- Un Qi Spells senza incantesimo scelto conta ancora 1 punto.
- **Preesistente, visto sul Bardo:** `splitFocusSpells` (`spellListData.ts`) e `printSpellPage.ts` mettono fra i trucchetti ogni incantesimo con tratto «composition», anche Controesibizione che è un incantesimo di focalizzazione (non ho verificato se «Lancia» spende il punto).

## Advisor
Tre consultazioni: correggere anche la Riserva del Monaco e provare i gradi al 9° e 17°; poi `gameDataModuleScan` (passato, 2 su 2), strada `_id` dell'Ira, Druido e Bardo nel browser.

## Candidato hook
Modificare `src/` con un server di anteprima aperto in un worktree → avviso «ferma e riavvia il server» (lezione già in `docs/lezioni/dev-server-browser.md`; ripetuto qui: il browser serviva il codice di prima della correzione).
