# Evocatore Maestro: slot d'evocazione e menu dello slot sacrificato (QA n273)

## Esito
Fatto (M1 e B1) sul branch `claude/fix-evocatore-maestro`, base `lavoro/migliorie-6` (4d74a5749). **Da fare al turno del PC:** `test:guardie`, `check:delegato` (con `tsc -b`).

## Regola (verificata prima del fix, d'accordo col QA)
Impossible Magic:
- p. 66, «Heightening Spells»: per intensificare serve l'incantesimo nel repertorio al rango a cui lo si lancia;
- p. 68, «Signature Spells»: una distintiva per rango, intensificabile liberamente («Unlimited Signature Spells» è il privilegio legacy di Secrets of Magic);
- p. 81, Master Summoner: «from which you can cast only spells with the summon or incarnate trait» (nessuna esenzione dalle regole del repertorio);
- p. 85, Legendary Summoner: «you can use those slots to cast summon or incarnate spells heightened to 10th rank».

## File e comportamento
- `src/utils/restrictedSlotSpells.ts`: negli slot d'evocazione compaiono solo le evocazioni del repertorio conosciute a quel rango (rango base o versione imparata) o distintive. Lo slot di 10° di Legendary Summoner continua ad accettare ogni summon / incarnate del repertorio. Cambiano il gruppo «Evocatore Maestro» e «Evoca…».
- `src/components/desktop/SummonerModal.tsx`: il riquadro col menu «rango dello slot sacrificato» compare anche senza eidolon (nome, descrizione e tradizione restano solo con l'eidolon). `applyMasterSummoner` non legge l'eidolon: provato dal test.
- Test: `SpellsPanel.summonerSignature.dom.test.tsx` (4 nuovi), `SpellsPanel.restrictedRows.dom.test.tsx` (1 riscritto sulla regola: si aspettava due evocazioni di rango 1 non distintive in uno slot di 3°), `SummonerModal.slotEvocazione.dom.test.tsx` (nuovo, 3).
- `docs/MAPPA-APP.md`: riga degli slot ristretti.

Altri lettori controllati: `RestrictedSlots` e `summonSources` (passano da `getRestrictedSlotSpells`); righe del repertorio al rango (`getSpontaneousHeightenedSpells`, già giuste: firma o versione imparata); stampa (`printSpellPage`, solo etichette degli slot, nessun elenco di righe); Conscious Spell Specialization (stessa funzione, comportamento invariato).

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- vitest mirato (`maxForks=2`) su tutti i file di test che citano Master Summoner, `SummonerModal` o `restrictedSlotSpells`, più `summonSources*`, `printSpell*`, `qaFixtures`: 14 file, 2642 passati, 30 saltati; poi `summonerSignature` rilanciato con il test aggiunto: 20/20.
- `npx eslint` sui 5 file di codice toccati: pulito.
- test:guardie (turno del PC, dopo l'unione di `lavoro/migliorie-6` fino ad aec98d95b, con #650 e #653; commit 12d94178d): **tutto verde in 538 s** (principale 84 file, audit 12, isolati 2). Una prima corsa senza #650 e #653 (fino a c07063959) era verde in 562 s.
- check:delegato senza `--audit` (`--base origin/lavoro/migliorie-6`, checkout pulito): **VERDE** (13 file nell'area, `tsc -b` 0 errori, eslint 0 problemi su 11 file, fixture QA e 9 file di test verdi).

## Checklist
1. Test rosso prima del fix: sì (sotto).
2. Stringhe nelle due lingue: n.a., nessun testo nuovo.
3. Niente inglese nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, invariato (`resolve` dello slot e `isSignatureSpell`).
5. Livello: n.a. per la regola nuova; talento e slot restano governati da `applyMasterSummoner`.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, le righe sono derivate a ogni lettura.
8. Desktop e mobile: stessi componenti; da guardare nel browser a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, con l'eidolon il menu è uno solo (test).

## Test visti rossi prima del fix
- `SpellsPanel.summonerSignature` › «evocazione imparata al rango 1, non distintiva…»
- `SpellsPanel.summonerSignature` › «versione imparata al rango 4…» (rosso sul caso «imparata al rango 3 non basta»)
- `SpellsPanel.restrictedRows` › «Master Summoner: solo le evocazioni del repertorio distintive o imparate a quel rango…»
- `SummonerModal.slotEvocazione` › «senza eidolon il menu c'è…»

Verdi già prima (controlli positivi, non provano il fix): «evocazione distintiva…», «imparata al rango dello slot come rango base…» (aggiunto dopo il fix), i due casi del menu con eidolon e senza talento, i due test Legendary esistenti.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser (1440 e 375, italiano)
Fixture `EVF2-evocatore-maestro-L7` (nessun eidolon scelto, nessuna distintiva).
1. Linguetta Incantesimi, gruppo «Evocatore Maestro - Rango incantesimo 4»: **atteso** 2 icone slot e nessuna riga Evoca Animale. Dalla riga di Evoca Animale di rango 1, «Evoca…»: **atteso** solo il rango 1, il rango 4 non è tra le scelte.
2. Nel gruppo di rango 1, spunta «distintiva» (stella) su Evoca Animale: **atteso** la riga compare nel gruppo Evocatore Maestro; il suo «Evoca…» si apre al rango 4 con «214 creature», livello massimo 3.
3. Togli la spunta; sulla riga di rango 1 di Evoca Animale scegli dal menu delle versioni il rango 4: **atteso** la riga torna nel gruppo Evocatore Maestro.
4. Clic sulla classe «Evocatore» in intestazione, linguetta Panoramica: **atteso** riquadro col solo menu «Evocatore Maestro: rango dello slot sacrificato» (valore 4), senza titolo «Tuo Eidolon»; scegliendo «Nessuno» il gruppo Evocatore Maestro sparisce, riscegliendo 4 torna.

## Non verificato
- Browser e dev server (il brief non li chiede).
- Audit degli effetti, suite completa, build: non lanciati.

## Advisor
Due consultazioni: la prima ha chiesto di provare con un test che il menu non dipende dall'eidolon e di controllare gli altri lettori; la seconda di controllare i tipi dei test e completare il report.

## Decisioni richieste
Nessuna.

## Secondo giro (richiesta del coordinatore dopo la revisione): le due segnalazioni, corrette
- **Menu dello slot sacrificato**: «Nessuno» più i soli ranghi della tabella dell'Evocatore a quel livello (`getMasterSummonerRanks`: compreso il rango già sacrificato, e giusto anche con l'Evocatore come seconda classe). Un rango salvato che a quel livello non esiste resta salvato e selezionato, come voce spenta «9 (nessuno slot a questo livello)»; il calcolo lo ignorava già.
- **Gruppo d'evocazione**: al posto dell'elenco di tutte le evocazioni, «incantesimi con il tratto Convocazione o Incarnato» (i nomi dei tratti che l'app mostra sugli incantesimi), anche nella stampa. Senza righe, un promemoria: «Nessuna evocazione lanciabile: rendine una distintiva o imparane la versione di questo rango.» oppure, se nel repertorio non ci sono evocazioni di quel rango o inferiore, «Nel repertorio non hai evocazioni di questo rango o inferiore.»
- File in più: `summonerSpells.ts`, `restrictedSpellLabel.ts`, `printSpellPage.ts`, `spells/RestrictedSlots.tsx`, `i18n/en.ts` e `it.ts` (4 chiavi ciascuno). Nessun CSS.
- Test nuovi visti rossi prima del fix (8): `SummonerModal.slotEvocazione` › «offre solo i ranghi con slot…», «sceso di livello…», «Evocatore come seconda classe…»; `SpellsPanel.summonerSignature` › i 5 di «gruppo d'evocazione: ammessi in breve e promemoria…» (pannello IT/EN e stampa).
- Verifiche: vitest mirato (`maxForks=2`) 61 file, 3089 passati, 30 saltati; eslint pulito. `test:guardie` e `check:delegato` (con `tsc -b`): fatti al turno del PC.
- Checklist di questo giro: stringhe in entrambe le lingue sì; livello sotto e sopra la soglia sì; lettori della riga «possono contenere solo» (pannello e stampa) sì; desktop e mobile stessi componenti.

### Da ricontrollare nel browser (secondo giro, 1440 e 375, italiano)
`EVF2-evocatore-maestro-L7`:
5. Gruppo «Evocatore Maestro - Rango incantesimo 4» appena importata: **atteso** «Questi slot possono contenere solo: incantesimi con il tratto Convocazione o Incarnato», a capo il promemoria «Nessuna evocazione lanciabile: …», nessun elenco di evocazioni. Con Evoca Animale distintiva il promemoria sparisce.
6. Finestra Evocatore, Panoramica: **atteso** nel menu «Nessuno», 1, 2, 3, 4.
7. Stampa, pagina degli incantesimi: **atteso** la riga «Evocatore Maestro · Rango 4» con i tratti, su una riga, senza elenco.

La voce «nessuno slot a questo livello» non ha una ricetta con EVF2 (sotto il 6° il talento non vale e il menu sparisce): serve un Evocatore di 20° con rango 9 portato al 14°; è coperta dal test.

### Segnalazione fuori ambito
La descrizione italiana di Master Summoner chiama i tratti «evocazione (summon)» e «incarnazione (incarnate)», le etichette dei tratti nell'app dicono «Convocazione» e «Incarnato».
