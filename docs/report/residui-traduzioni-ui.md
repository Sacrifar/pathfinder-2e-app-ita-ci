# Residui di traduzione dell'interfaccia italiana

## Esito
Parziale per scelta: 2 dei 3 punti erano già chiusi sulla base, il terzo (nome inglese nel dettaglio del danno) è corretto. Branch `claude/residui-traduzioni-ui-a53b64`.

1. **Righe del pannello situazionale in inglese**: già chiuso. In `situationalRowNames.test.ts` `PENDING` è `[]` (lotto 2H, commit 499f9f53e); il test a cricchetto fallisce se compare una riga nuova uguale in IT e EN. La riga di HANDOFF («55 righe… elenco d'attesa») è obsoleta: va tolta dal coordinatore.
2. **Funzioni di classe col nome inglese nel dettaglio del danno**: corretto. `damageBreakdown.ts` usava `labelIt: exemplarFlatNameIt(f.name) ?? f.name`; ora ripiega su `localizeSourceName(f.name, 'it')` (tabella delle funzioni di classe, talenti, azioni, oggetti, effetti). «Precise Strike» → «Colpo Preciso» (nome già in `classFeatureNamesIt.ts`), «Slinger's Precision» → «Precisione del Pistolero». Altre voci del dettaglio (Furia, Danno Base, rune, bonus) avevano già il nome italiano; le voci di dado passano già da `localizeSourceName`.
3. **«sovralimentazione»**: già a posto. grep case-sensitive su `src` (esclusi i JSON pf2e): nessuna «Sovralimentazione» maiuscola nel testo; il test `fixQaO3G2Testi` lo impone.

## File e comportamento
- `src/utils/damageBreakdown.ts`: fallback italiano del nome della funzione di classe.
- `src/utils/damageBreakdown.test.ts`: test nuovo (Schermidore L1 con Panache, Rapier: `labelIt` = «Colpo Preciso», `label` resta «Precise Strike»).

## Comandi eseguiti
- `npx vitest run damageBreakdown.test.ts exemplarImmanence.sourceIt.test.ts classFeatureStrikes.test.ts --maxForks=2`: 58/58 verdi.
- `npx eslint` sui due file: pulito.
- `test:guardie: esito` tutto verde in 623 s.

## Checklist
1. Test rosso prima del fix: sì (vedi sotto). 2. Stringhe IT/EN: sì, nessuna stringa nuova (nome già in tabella). 3. Nomi inglesi: sì, è il fix. 4. Slug/_id: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati salvati: n.a. 8. Desktop/mobile: la carta del danno usa lo stesso `labelIt`; da guardare nel browser. 9. Doppia applicazione: n.a. 10. Report fedele: sì. 11. Regola dal manuale: n.a. (solo traduzione). 12. Advisor: n.a. (cambio di una riga). 13–16: n.a.; lettori seguiti: `labelIt` è letto solo da `damageBreakdown` (dettaglio danno) e dalle carte; `exemplarFlatNameIt` ha la precedenza e non cambia.

## Test visti rossi prima del fix
`src/utils/damageBreakdown.test.ts › nomi delle funzioni di classe nel dettaglio del danno › Colpo Preciso…`: «expected 'Precise Strike' to be 'Colpo Preciso'».

## Da ricontrollare nel browser
- Scheda Schermidore L1 (build/fixture con Schermidore), arma Stocco, spunta Panache acceso, in italiano: aprire il dettaglio del danno del Colpo; atteso la voce «Colpo Preciso» (+2) e non «Precise Strike», a 1440 e 375 px.

## Non verificato
- Non cercati a mano tutti i nomi che possono entrare in `parts.classFeatures` (talenti con regole di danno): quelli senza voce nelle tabelle restano inglesi; sono un caso di traduzione mancante, non di codice. Nessun CSS toccato.
- Punto 1: non rilanciata la guardia dei nomi di riga (non toccata, verde sulla base).
