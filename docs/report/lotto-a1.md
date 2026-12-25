# Lotto A1 (A1/B465, A3, A4)

**Esito**: tre correzioni fatte, test mirati verdi.

## A1 / B465: 1 e 20 naturali senza CD
- Nuovo campo opzionale `DiceRoll.outcomeDegree` (0-3): scritto da `setRollOutcomeDegree` (`useDiceRoller.tsx`) quando si conosce il grado contro la CD/CA, tolto quando il campo si svuota e quando i dadi 3D atterrano (`rollFrom3DResults.ts`). Viaggia nel tiro pubblicato (spread in `sessionRollPayload`); `firestore.rules` non restringe le chiavi di `rolls`. Il controllo «niente cambia» della riga 390 ora considera anche il grado, così il caso 1 naturale + fallimento critico viene comunque ripubblicato.
- `rollBanner.ts`: `byDie` e `naturalWithoutDegree(roll)` (20/1 di un d20 singolo senza grado).
- Finestra dadi: senza grado «NATURALE 1!/20!» senza sottotitolo «critico». **Cambio dichiarato**: anche il 20 senza CD non dice più «SUCCESSO CRITICO» (simmetria richiesta).
- Registro (`SessionPanel.tsx`): pillola neutra «1 naturale»/«20 naturale» (chiavi `gm.sessionNat1/Nat20` in en e it, classi esistenti: nessun CSS). Con `outcomeDegree` resta «Fallimento/Successo critico». Iniziativa e tiri già salvati diventano neutri da soli.
- Lasciati com'erano (da segnalare): 19 con Keen Flair/Savage Critical senza CA, colore del totale (`crit-failure`) sul 1 naturale, `gm.rollFumbleMark` del GM.
- Test: `rollBanner.test.ts`, nuovo `GlobalDiceDisplay.naturaleSenzaCD.dom.test.tsx`, `SessionPanelRolls.test.tsx`. Nessun test esistente è stato modificato.
- Limite: la pillola del registro vede il grado solo se la finestra dadi lo ha calcolato (tiri con `degreeRoll`/`saveRoll`); i tiri liberi senza CD restano neutri.

## A3
`situationalEffects.ts`: `getActiveRules(['DamageDice'])` e `(['FlatModifier'])` dentro i cicli ora calcolati una volta (lazy). Verificato con confronto vecchio/nuovo di `collectSituationalEffects` su tutte le classi ai livelli 1, 8, 15 (JSON identico; test temporaneo poi rimosso) + `situationalEffects.test.ts` verde.

## A4
`MobileCharacterSheet.tsx`: `getSaveDegreeAdjustments` e `getOptionalRollModifiers(…,'ac')` in `useMemo([character])`.

## Aggiunta: Focus Point / Focus Pool (richiesta del coordinatore, 2026-11-20)
- «Punto/Punti Focalizzazione» e «Riserva di Focalizzazione» (maiuscole come gli altri termini) in `src/i18n/it.ts` (≈35 voci: anche «Punti concentrazione» del riposo e della strega, «punti focus» del riposo lungo), `classFeatureDescriptionsIt/*` (animist, bard, champion, druid, magus, necromancer, oracle, psychic, sorcerer, summoner, _comuni), `classSpecializationDescriptionsIt.ts`, `classResourceTemplates.ts`, `translations.ts` (testo psichico), `ClericModal`, `PsychicArchetypeModal`, `SummonerModal`, `foundryFormulaText.ts`, `animistApparitions.ts`, `icons/names.ts`.
- Refocus: lasciato «Ricalibrare»/«Rifocalizzare» come nei dati (`actions.it.json` non toccato).
- `docs/GLOSSARIO-IT.md` righe 52 e 141 aggiornate. Regola `punto-focalizzazione` in `glossario-vietati.json` (array `terms`, `scope: it.ts`) + test in `glossarioVietati.test.ts`. Test aggiornati: `PrintPage4.test.tsx`, `monsterDisplay.test.ts`.
- **NON fatto, da delegare**: i contenuti `src/data/i18n/*.it.json` (feats ≈210 occorrenze «Punti Focus»/«riserva di focus», equipment ≈45, actions ≈11, spells ≈8, equipment-combat 3): sono migliaia di caratteri in stringhe lunghe, serve un lotto a parte; per questo la regola è limitata a `it.ts` (con `scope: all` la whitelist avrebbe centinaia di voci). Restano anche «incantesimo focus»/«incantesimi di concentrazione» (non Focus Point), commenti di codice, file `__reference__`/`__fixtures__` e test con testo vecchio non verificato dal glossario.

## Note aggiuntive
- A1: `banner.d20` ora segue la regola dei flag (primo gruppo d20 con un solo dado), quindi anche `1d20+1d4` mostra il titolo «NATURALE 1!» (e con CD il titolo naturale); ogni tiro con CD viene scritto due volte in sessione (prima neutro, poi con il grado). Il caso «dadi 3D che atterrano con la CA già digitata» non è verificato. Esteso solo `SessionPanelRolls.test.tsx` (test nuovi, nessuno vecchio modificato) per A1; per il Focus aggiornati `PrintPage4.test.tsx` e `monsterDisplay.test.ts`.
- A3: i personaggi nudi delle classi non coprono tutti i tre rami (Twitchy, Lethal Finisher, Blessed Sentinel): coperti solo dai test esistenti di `situationalEffects` (verdi), non dal confronto vecchio/nuovo.
- Focus: maiuscole messe ovunque (anche a metà frase) per coerenza con «Punto Focalizzazione» deciso dall'utente; regola estesa a «punti di focus», «pool focus». Nomi di Refocus ancora diversi in `it.ts`: «Ricalibra», «Ricentrarsi», «Rifocalizzare/Rifocalizzazione» (nei dati: «Ricalibrare»).

## Comandi eseguiti
- Test mirati (rollBanner, naturaleSenzaCD, SessionPanelRolls, GlobalDiceDisplay.*, i18n, situationalEffects, focus*, class/audit citati): verdi.
- `npm run check:delegato -- --base 3c659f2f6 --allow … --audit`: VERDE (tsc 0 errori, eslint 0, audit 435 verdi). Primo giro con `--base main` rosso solo per base vecchia (1491 file «fuori area») e un errore tsc nel mio test (corretto).
- Dopo il verde ho solo cambiato OracleModal (2 stringhe) e la regex della regola; rilanciati i test di glossario/focus (25 file, verdi), non rilanciato `check:delegato`.

## Secondo giro (su richiesta del coordinatore): JSON dei contenuti
- `actions`, `equipment`, `equipment-combat`, `feats`, `spells` (`src/data/i18n/*.it.json`): «Punto/Punti Focus» → «Punto/Punti Focalizzazione», «riserva (di) focus/Focus» → «Riserva di Focalizzazione» (~270 sostituzioni, JSON ancora valido, controllo a campione delle frasi: «una Riserva di Focalizzazione di 1 Punto Focalizzazione»). La regola `punto-focalizzazione` ora vale per tutti i file. Refocus non toccato. Test: 91 file / 1481 test verdi (i18n, data, focus, chierico, druido, fonti incantesimi).

## Terzo giro (revisione A1)
- «nel tuo Riserva di Focalizzazione» → «nella tua …» (2 voci in `feats.it.json`); nessun altro articolo maschile rimasto davanti a «Riserva di Focalizzazione».
- `wizardBond.ts:111` «Punto Focalizzazione»; nessun'altra stringa visibile rimasta (solo commenti).
- Soglia allargata (19 con Keen Flair / Savage Critical) senza CA/CD: neutra come il 20 («19 NATURALE!» nella finestra, «Natural 19»/«19 naturale» nel registro; chiavi `ui.naturalN`, `gm.sessionNatN` al posto di `gm.sessionNat20`). `naturalWithoutDegree` ora restituisce il dado per qualunque d20 con flag critico. Test unitario, DOM finestra e DOM registro.
- Regola `punto-focalizzazione`: ora anche «riserva (di) focus»; test aggiunti.

## Decisioni richieste
- Unificare i nomi di Refocus nell'UI italiana.

## Lezione nuova
- test-tipi-lint: `FakeRoot.text()` ignora l'argomento (testo di tutto l'albero): un test che lo usa per un nodo passa a vuoto; usare una funzione sul nodo.
- test-tipi-lint: `glossario-vietati.json` ha due elenchi, `terms` (parole) e `chars` (caratteri); le regole di termini vanno in `terms`.

## Da ricontrollare nel browser
Tirare un d20 senza CD (finestra dadi e registro sessione: «NATURALE 1/20» senza «critico»), poi digitare una CD e vedere «critico» con il grado; schede riposo/strega/chierico in italiano con «Punti Focalizzazione».
