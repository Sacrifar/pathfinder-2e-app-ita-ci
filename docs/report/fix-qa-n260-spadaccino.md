# Fix QA n260: Spadaccino (fuori lista bassi 4 e 5)

## Esito
Fatto. Branch `claude/fix-qa-n260-spadaccino` da `lavoro/migliorie-6` (47cba788d).

## File e comportamento
- `src/utils/swashbucklerArchetype.ts`: nuova `getArchetypeFeatList`: i talenti dell'archetipo presi, in ordine di livello, poi i talenti concessi da Estro di Base / Estro Avanzato (`grantedBy`, slug o `_id`). Un talento condiviso preso come talento di classe (es. Colpo Reattivo) non compare. `getArchetypeSummary().feats` usa la stessa lista.
- `src/components/desktop/SwashbucklerArchetypeModal.tsx`: linguette Talenti e Panoramica e contatori da quella lista. Ora ci sono Estro di Base, Estro Avanzato (una riga per ogni volta), Precisione Finale (mancava anche lei) e i talenti ottenuti. Dedizione, Risposta e Velocità tengono il riassunto di prima; le altre schede mostrano il testo del talento con `RichDescription`.
- `src/components/desktop/SwashbucklerModal.tsx`: «Non hai Panache» (inglese invariato: «No Panache»).
- `src/components/desktop/qaN260Spadaccino.dom.test.tsx`: 6 test nuovi.
- Fixture nuova `Q60-guerriero-spadaccino-estro-L12` (specifica in `qaFixturesF.ts`, `no: 190`), generata con le concessioni dell'app.

## Regola
Player Core 2, p. 182 (archetipo Spadaccino): Dedizione 2, Basic Flair 4, Finishing Precision 4, Advanced Flair 6, Swashbuckler's Riposte 6, Swashbuckler's Speed 8, Evasiveness 12. Coincide con i livelli dei JSON.
- Basic Flair: «You gain a 1st- or 2nd-level swashbuckler feat of your choice.»
- Advanced Flair: «You gain one swashbuckler feat. […] You can select this feat more than once.»
- Nomi italiani già in `feats.it.json`: Estro di Base, Estro Avanzato, Precisione Finale. Nessun termine nuovo.

Scelta: i talenti ottenuti contano nel totale della linguetta e mostrano il proprio livello (es. «Uno per Tutti», Livello 1), come le altre schede che mostrano il livello del talento.

Maiuscole (revisione #603, M1; `GLOSSARIO-IT.md:167`, maiuscola da frase): oltre a «Non hai Panache», corretti i 21 titoli della tabella del revisore nelle due finestre, con le sue proposte («Il tuo stile», «Dettagli dello stile», «Stato del Panache», «Talenti dell'archetipo», «Usa un Finalizzatore (perdi il Panache)»…). Restano maiuscoli i nomi propri e di contenuto. Test: «titoli delle due finestre con la maiuscola da frase» (2 test, visti rossi prima). Lo stesso Title Case è nelle altre finestre di classe e d'archetipo: giro separato.

## Comandi eseguiti
- `npx vitest run src/components/desktop/qaN260Spadaccino.dom.test.tsx` (maxForks=2): 5 rossi prima del fix, verdi dopo.
- 67 file di test che nominano Spadaccino, Estro, Precisione Finale o Elusività (esclusi `src/audit`): 4791 verdi, 31 saltati (prima della correzione del filtro sui talenti ottenuti).
- Dopo la correzione del filtro: 6 file dell'area (test nuovo compreso), 57 verdi; `qaFixtures.test.ts -t "Q60|Q40"`, 22 verdi.
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b`, eslint, fixture QA).
- `test:guardie` (dopo tutte le correzioni, base già allineata a `origin/lavoro/migliorie-6`): verde in 479 s (75 + 12 + 2 file; 4558 test verdi, 30 saltati).
- `npx tsc -b` sullo stato finale: pulito.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì (nessun testo nuovo; testi dei talenti dai dati).
3. Nomi inglesi nell'interfaccia italiana: sì, nomi italiani nei test; il test controlla che non ci siano `@UUID` o HTML grezzo.
4. Slug e `_id`: sì, provati entrambi.
5. Livello: sì, provato sotto e sopra la soglia.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, la finestra è la stessa; righe nel browser qui sotto.
9. Doppia applicazione: n.a. (solo elenco).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (67 file).
15. Tutte le strade dello stesso dato: sì, lettori di `getArchetypeSummary().feats`: solo la finestra (Panoramica).
16. Collisioni e doppioni: sì, voce salvata due volte (slug e `_id`) = una riga; chiavi React con indice.

Altri lettori controllati: `getArchetypeSummary` (solo la finestra e i test di Panache/Elusività).

## Test visti rossi prima del fix
- `qaN260Spadaccino.dom.test.tsx` › «elenca Estro di Base, Estro Avanzato, Precisione Finale … e i talenti ottenuti, col loro livello»
- `…` › «lo stesso con i _id di Foundry»
- `…` › «sopra il livello non compaiono; Estro Avanzato preso due volte fa due righe»
- `…` › «la Panoramica elenca gli stessi talenti»
- `…` › «“Non hai Panache”, senza maiuscole in più nella linguetta»
- Il test su Q60 è nato dopo il fix (copre la forma salvata dall'app e il talento condiviso): non è stato visto rosso.

## Da ricontrollare nel browser
- `Q60-guerriero-spadaccino-estro-L12`, 1440 e 375, finestra Archetipo Spadaccino → Talenti: «(9)», nell'ordine Dedizione dello Spadaccino 2, Estro di Base 4, Precisione Finale 4, Estro Avanzato 6, Risposta dello Spadaccino 6, Velocità dello Spadaccino 8, Elusività 12, Dopo di Te 2, Scatto Infame 4; testi in italiano, senza codici; niente «Colpo Reattivo». Linguetta Panoramica: gli stessi 9 nomi.
- `QLV-10-spadaccino-L1`, finestra dello Spadaccino → Panache, senza Panache: «Non hai Panache».

## Non verificato
- Nel browser: nulla (aspetto delle schede nuove con testo lungo compreso).

## Aggiunta del coordinatore: Finisher = «Finalizzatore»
- `SwashbucklerModal.tsx`, Panoramica: «Danno del Finalizzatore» (era «Danno Finale»).
- `swashbucklerPanache.ts`, effetto esemplare del Ballerino di Battaglia: «subito dopo il finalizzatore» (era «il finale»).
- `classFeatureDescriptionsIt/swashbuckler.ts`, Finalizzatore Sicuro: «un elegante finalizzatore» (era «attacco finale»; «You gain an elegant finishing attack»).
- `feats.it.json`, Finalizzatore Combinato: «un potente finalizzatore. I Colpi dei tuoi finalizzatori» («powerful finishing blow. Your finishers' Strikes»).
- `feats.it.json`, Finalizzatore Sanguinante: «i danni di precisione che il tuo colpo preciso infligge con un finalizzatore» («your precise strike finisher damage»).
- `equipment.it.json`, tre gradi di Rending Gauntlets: «Attivazione—Finalizzatore Dilaniante» («Activate—Shredding Finisher»).

Come li ho cercati: tutti i «finale/finali» nei testi italiani di interfaccia e utils, più le descrizioni di `*.it.json` il cui testo inglese contiene «finisher». Non sono Finisher e restano: «Colpo Finale» (Final Shot, Final Strike), «Finale Sfavillante», «Dottrina Finale» e simili.

«Precisione Finale» (Finishing Precision) resta com'è: Finishing non è Finisher e i nomi approvati non cambiano senza l'utente (decisione del coordinatore).

Test: 2 nuovi in `qaN260Spadaccino.dom.test.tsx` (visti rossi: «Panoramica dello Spadaccino…» e «descrizioni: Finalizzatore Combinato…»); 24 file collegati, 428 verdi; eslint pulito. `tsc -b` rilanciato al mio turno: pulito.

Da ricontrollare nel browser: `QLV-10-spadaccino-L1`, finestra dello Spadaccino → Panoramica: riga «Danno del Finalizzatore: 2d6 precisione».

## Advisor
1 consultazione prima del push: il filtro per tratto «swashbuckler» elencava anche i talenti condivisi (ora solo quelli concessi da Estro); aggiunti la fixture Q60, il test sull'ordine completo e il controllo dei testi italiani.
