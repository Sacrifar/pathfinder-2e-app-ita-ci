# SF2 basse L-b: livello (rilievi bassi dei reviewer)

## Esito
Fatto, 3 punti, branch `lavoro/sf2-basse-lb` (base `lavoro/seguiti-finali-2`). Commit: punti 1-2 `e4f37f1d8`; punto 3 nel commit successivo (hash nel messaggio al coordinatore).

## File e comportamento
1. [levelSections.ts](../../src/components/desktop/levelSections.ts): `character.classId === 'Oyee5Ds9uwYLEkD0'` sostituito da `getClassIdByName('Commander')`. Nello stesso file non restano altri id di classe a mano (grep sui letterali di 16 caratteri: nessuno; Fighter/Monk/Psychic già usavano `getClassIdByName`). Prova: i test del Commander in `levelSections.test.ts` (conteggio tattiche, livello 1/7) restano verdi.
2. Riga tattiche del Comandante: il valore «N tactics» (inglese, uguale in italiano, e senza il totale) nasceva in `levelSections.ts` ed era condiviso da desktop e mobile; il mobile mostra `choice.value` quando c'è, quindi non arrivava mai al formato «preparate / totale». Ora il valore è `known/folio` (`getTacticsFolioSize`), cioè lo stesso testo che la barra desktop già mostrava a folio incompleto: sul desktop a folio pieno compariva «5 tactics», ora «5/5». Nessuna parola, quindi nessuna chiave i18n nuova. Prove (rosse prima): `DesktopCharacterLayout.level.dom.test.tsx` → mobile in italiano: nessun «tactics», una riga «0/5»; desktop: «Tattiche base 0/5» e «5/5» a folio pieno. `levelSections.test.ts`: l'aspettativa `'0 tactics'` ora è `'0/5'` (cambio voluto dal punto 2, non per ottenere verde).
3. [DesktopCharacterLayout.tsx](../../src/components/desktop/DesktopCharacterLayout.tsx): l'annuncio «Livello N: K scelte da fare» non parte più dentro `changeLevel` (dove usava il piano a schermo, magari in ritardo rispetto al personaggio, oppure con il piano nascosto costruiva tutto il piano sul personaggio VECCHIO). Ora `changeLevel` aggiorna il personaggio e segna il livello da annunciare; un `useEffect` lo annuncia quando il foglio contiene il personaggio del nuovo livello:
   - piano visibile (o mobile): aspetta che il piano abbia raggiunto quel personaggio (`planCharacter === character`) e riusa `buildSections`, cioè le stesse sezioni che conta il badge: nessuna ricostruzione per l'avviso, numero uguale al badge per costruzione;
   - piano nascosto: un solo `buildLevelSections` per clic, sul personaggio del nuovo livello (necessario: senza piano non c'è altra fonte), il numero è quello che il badge mostrerà.
   Decisione già presa rispettata: piano nascosto → «Livello N: K scelte da fare».
   Effetto collaterale voluto: l'avviso compare quando il piano è pronto (frazioni di secondo a piano visibile) invece che nel clic; con più clic rapidi si annuncia solo il livello finale.
   Prove (rosse prima): piano nascosto, `buildLevelSections` chiamato una volta sul personaggio di livello 2 (prima: livello 1) e numero dell'avviso = badge dopo «Mostra piano»; piano visibile: numero avviso = badge e nessuna ricostruzione dopo l'avviso; due «+» di fila: avviso finale = badge.
   Il test `DesktopCharacterLayout.level.dom.test.tsx` ora monta il layout con un contenitore che applica gli aggiornamenti come la pagina (`recalculateCharacter`), perché l'avviso segue il personaggio nuovo: le attese «5 − 1 = 4» sono diventate «6 − 1 = 5».

## Comandi eseguiti (con risultato)
- `npx vitest run` su `DesktopCharacterLayout.level.dom.test.tsx`, `levelSections.test.ts`, `ActionNotice.dom.test.tsx`, `src/components/mobile`: 5 file, 118 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito dopo aver aggiunto l'array di dipendenze all'effetto.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: ESITO VERDE (area, residui, i18n, tsc, eslint).

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda mobile, Comandante livello 1, tab Creazione: la riga «Tattiche base» mostra «0/5» (non «0 tactics»); con il folio pieno «5/5». 375 px.
- Desktop, piano visibile: premere «+» sul livello: l'avviso «Livello N: K scelte da fare» compare subito dopo e K è uguale al badge sopra il piano. Premere «+» due volte di fila: un solo avviso, del livello finale.
- Desktop, piano nascosto (pulsante «Nascondi piano»): «+» mostra «Livello N: K scelte da fare»; poi «Mostra piano»: il badge ha lo stesso K.

## Non verificato
Nessun browser aperto (non richiesto). Il ritardo dell'avviso con un personaggio grande (piano da calcolare a fette) non è misurato: va guardato a occhio nel QA.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: id di classe/talento scritti a mano (`'Oyee5Ds9uwYLEkD0'`) → un test/lint che cerchi nel codice sorgente letterali di 16 caratteri uguali a un `_id` Foundry di classe fuori dai file dati.
