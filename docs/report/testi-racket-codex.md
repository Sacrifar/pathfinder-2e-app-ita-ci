# Testi dei racket, debilitazioni e Colpo Maestro

## Esito

Completato sul ramo `claude/codex-furfante`, modifiche locali senza commit. Verificati i sei racket, le quindici scelte di Colpo Debilitante e Colpo Maestro. Confronto delle descrizioni complete di privilegi, azioni e talenti Foundry con i manuali locali. Riferimenti aggiuntivi sotto dove la stampa differisce o manca.

## File e comportamento

`src/utils/rogueRacketData.ts` alimenta sia la panoramica sia il dettaglio di `RogueModal`. In `src/i18n/en.ts` e `it.ts` sono allineati i promemoria della stessa finestra. Le citazioni brevi sono estratti delle description JSON, senza i collegamenti Foundry.

| Testo | Esito e fonte |
|---|---|
| Furfante, Fintare | B1073. Player Core pp. 166 e 239. «against your melee attacks until the end of your next turn», al critico «against all melee attacks until the end of your next turn». Passo gratuito «immediately after the Feint» anche se fallisce, con arma da mischia agile o accurata. |
| Fintare ordinario | Invariato. Entro portata, Inganno contro CD di Percezione. Successo per il prossimo attacco in mischia del PG entro il turno corrente, critico per i suoi attacchi in mischia fino a fine turno successivo. Al fallimento critico è il PG a esporsi agli attacchi in mischia del bersaglio fino a quella scadenza. Player Core p. 239. |
| Stratega | Corretto. «successfully identify a creature» con Ricordare Conoscenze. Fino a inizio turno successivo, al critico «against your attacks for 1 minute», inclusi quelli a distanza. Player Core p. 166. |
| Picchiatore | Corretto. Player Core pp. 166 e 168. Limiti inclusivi d8 semplice e d6 marziale/avanzata per l'estensione del Furtivo, «Apply any abilities that alter the damage die size first». Specializzazione sul critico «if the target is off-guard to you». Armatura media addestrata al 1°, «expert proficiency in medium armor» al 13° e «master proficiency in medium armor» al 19°, come la leggera. |
| Ladro | Corretto. «you can add your Dexterity modifier» al posto di Forza, solo in mischia con arma o attacco senz'armi accurato. Player Core p. 167 e [racket su AoN](https://2e.aonprd.com/Rackets.aspx). La scheda usa il risultato migliore. |
| Truffatore Mistico | Corretto. «you must meet its other prerequisites». Solo il livello della Dedizione è dispensato. Imbroglione Magico dal 2°. [Advanced Player’s Guide p. 134 su AoN](https://2e.aonprd.com/Rackets.aspx?ID=4), TXT assente. |
| Vendicatore | Corretto. War of Immortals p. 58. Furtività inclusa, competenza dell'arma da «a class feature», Dedizione «as your 2nd-level class feat». Il TXT omette «to your prey» per il Furtivo con l'arma preferita. Prevalgono [AoN](https://2e.aonprd.com/Rackets.aspx?ID=10) e JSON. La spunta mostra preda e Impreparato per le armi ammesse solo dal racket. La specializzazione critica richiede Impreparato anche senza preda. |
| Preda del Vendicatore | Corretto. Player Core pp. 154–155. Anche «tracking the prey during exploration». Bonus e gittata riguardano quella preda. Alla sostituzione «the prior creature loses the designation», altrimenti fino ai preparativi successivi. |

### Debilitazioni e Colpo Maestro

| Testo | Esito e fonte |
|---|---|
| Colpo Debilitante, 9° | Integrato. «Your Strike hits an off-guard creature and deals damage». Azione gratuita, sostituisce le precedenti, di norma «until the end of your next turn». Player Core pp. 167–168. |
| Doppia Debilitazione, 15° | Integrato. Due contemporanee, «removing one removes both» sul bersaglio. Le caselle della scheda scelgono le opzioni da offrire, non rimuovono condizioni del nemico. Player Core p. 168. |
| Indebolito 1 | Conforme, base, Player Core p. 168. |
| Velocità | Conforme, base, penalità di status a tutte le Velocità, 10 piedi o 3 m. Player Core p. 168. |
| Sbigottito 1 | Conforme, Eldritch Debilitations 10°, JSON e [riscontro SRD](https://pf2.d20pfsrd.com/feat/eldritch-debilitations/). TXT Advanced Player’s Guide assente. |
| Divieto di Passo | Conforme, Eldritch Debilitations 10°, medesime fonti. |
| Spaventato 1 | Conforme, Heartless Debilitations 10°, Lost Omens High Seas pp. 64–65. |
| Debolezza a sanguinamento e veleno | Conforme, 5 a entrambi, Heartless Debilitations 10°, High Seas pp. 64–65. |
| Divieto di reazioni | Conforme, Tactical Debilitations 10°, Player Core p. 175. |
| Divieto di fiancheggiare o contribuire | Conforme, un'unica voce con Tactical o Methodical Debilitations 10°, Player Core p. 175. |
| Copertura | Corretto, Methodical Debilitations 10°. Niente bonus di circostanza alla CA da scudo alzato o copertura lieve/standard, «+2 circumstance bonus to AC only from greater cover or Taking Cover». Player Core p. 175. |
| Maldestro 1 | Conforme, Vicious Debilitations 10°, Player Core p. 175. |
| Debolezza fisica | Conforme, 5 a un tipo a scelta tra contundente, perforante e tagliente. Vicious Debilitations 10°, Player Core p. 175. |
| Impreparato | Conforme, Precise Debilitations 10°, Player Core p. 175. |
| Danno di precisione | Corretto, Precise Debilitations 10°, Player Core p. 175. «The target takes an additional 2d6 precision damage from your attacks». Solo sugli attacchi successivi contro il bersaglio già debilitato. La regola Foundry richiede `target:mark:precise-debilitations`. Eliminata la seconda spunta generica. |
| Sanguinamento | Conforme, Bloody Debilitation 12°. Il JSON dice 3d6 da sanguinamento. [AoN](https://2e.aonprd.com/Feats.aspx?ID=4967) e Player Core p. 175 confermano il persistente. Tiro separato senza raddoppio. |
| Debilitazione Critica | Integrato, 12°, Player Core p. 175. Solo su colpo critico. Tempra contro CD di classe, Incapacitazione. «Critical Success The target is unaffected», poi Rallentato 1, Rallentato 2, Paralizzato, fino a fine turno successivo. |
| Enduring Debilitation | Nessuna voce autonoma da aggiungere. Eccezione alla durata, 20°, una volta al minuto per 1 minuto. JSON di Broken Promises, TXT non reperito. |
| Colpo Maestro | Corretto, 19°, Player Core pp. 168–169 e 414–415. Stesso innesco di Colpo Debilitante, una sola risposta. Tempra contro CD di classe, Incapacitazione. Nessun effetto, «Enfeebled 2 until the end of your next turn», Paralizzato per 4 round, oppure al fallimento critico scelta tra la stessa paralisi, «Unconscious for 2 hours, or killed». Dopo il TS «temporarily immune to your Master Strike for 1 day». |

Altri lettori controllati: `ClassModalHost`, `RogueModal`, `classFeatureDescriptionsIt/rogue.ts`, `rogueRacket`, `rogueChoices`, `rogueEldritchTrickster`, `rogueAvenger`, `pf2e-math`, `rogueSneakAttack`, `rogueDebilitations`, `classProficiency`, `situationalEffects`, `weaponOptionalModifiers`, `OptionalModifierTicks` e `optionalRollStore`. I flag Fintare e Ricordare Conoscenze attivano solo le note. Le due funzioni di durata in `rogueRacket.ts` non hanno chiamanti. Nessuno stato del nemico salvato nella scheda.

## Comandi eseguiti

Vitest con `run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con `timeout`.

- Primo giro verde sul Ladro, 18 file e 142 prove in 50,29 s.
- `src/i18n/`, `src/data/i18n/`, `importCycles`, `bugRegistryAreas` e `qaFixtures` con la configurazione principale, 52 file, 4.139 verdi e 32 saltate nelle fixture in 214,52 s. I 9 controlli di `importCycles` sono verdi.
- Dopo il fix dell'etichetta del tiro, Ladro, spunte, lettori e test trovati per nome, slug o ID, inclusi `situationalEffects`, `weaponOptionalModifiers`, `importCycles` e `bugRegistryAreas`. 70 file, 2.515 verdi e una saltata in `classFeatureDescriptionsIt.test.ts` in 167,20 s. Verdi tutte le 26 prove in `RogueModal.scelte.dom.test.tsx`, comprese le 20 nuove.
- `--config vitest.isolated.config.ts src/data/i18n/index.test.ts`, unico file di queste due cartelle escluso dalla configurazione principale. Due verdi in 14,42 s.
- Totale senza contare due volte i file rilanciati, 121 file, 6.645 prove superate e 33 saltate.
- `timeout 150s node node_modules/eslint/bin/eslint.js --no-cache` sui sette file TS/TSX del diff e `timeout 240s node node_modules/typescript/bin/tsc --project …/scratchpad/tsconfig-furfante-codex.json --pretty false` sugli stessi file con dichiarazioni del progetto, senza emissione. Entrambi verdi. `git diff --check` pulito.
- `test:guardie` non eseguito (0 s). Nessuna PR prevista. Per la verifica preliminare dei processi, Windows ha negato l'accesso a `Get-CimInstance` e la richiesta di autorizzazione non è andata a buon fine. `Get-Process` mostra altri processi Node senza identificarne i comandi. Controlli mirati eseguiti separatamente anche al posto di `check:delegato`, che imposta tre fork, usa la cache e avvia il controllo dei tipi completo.

## Test visti rossi prima del fix

`src/components/desktop/RogueModal.scelte.dom.test.tsx` › Regole nella finestra del Ladro (it ed en). Rossi i sei casi «in panoramica e nel dettaglio», «Colpo Debilitante, copertura e gradi del TS della debilitazione critica», «Colpo Maestro dal 19°, quattro esiti e immunità dopo il TS», «una sola spunta da 2d6 contro chi ha già subito la debilitazione precisa». Poi rosso anche «il Vendicatore richiede la preda solo per il Furtivo con un’arma altrimenti esclusa». Prima esecuzione 18 rosse, seconda mirata 4 rosse, comprese le due ripetute con gli ID delle spunte. Il controllo aggiunto al tiro ha poi mostrato in entrambe le lingue «+2d6 Debilitating Strike: +2d6 precision damage from your subsequent attacks».

## Checklist

1. **Test rosso prima del fix** — Sì, vedi sopra.
2. **Stringhe in entrambe le lingue** — Sì, finestra e spunte rese nel DOM in IT ed EN.
3. **Nomi inglesi nell'interfaccia italiana** — Sì, verificati Fintare, condizioni, azioni, nome della spunta e unità in metri.
4. **Slug e ID** — Sì, `rogueDebilitationsTable.test.ts` confronta entrambe le forme per gli otto talenti. Nessun rilevatore nuovo.
5. **Livello** — Sì, soglie 9, 10, 12, 15, 19, comprese le scelte salvate scendendo e risalendo.
6. **Righe inerti** — Sì, eliminato il doppione generico di Debilitazioni Precise in `situationalEffects.ts`. Nessun nuovo interruttore.
7. **Inventario** — N.a., nessun dato salvato.
8. **Desktop e mobile** — Stessi componenti. Nessuna verifica visiva nei due formati.
9. **Doppia applicazione** — Sì, confronto delle spunte di `getWeaponOptionalModifiers` a scelta accesa e spenta, quindi verifica dei dadi usati da `applyArmedModifiers`.
10. **Report e codice** — Sì, mappa aggiornata in §2.9 e registro B1073–B1081.
11. **Manuale** — Sì dove disponibile, con eccezioni documentate e riferimenti per testo.
12. **Giro di critica** — Sì, passaggio da panoramica a dettaglio, cambio di livello a finestra aperta, confronto stocco e scimitarra, esclusione dei dadi senza scelta. Il controllo del tiro ha trovato e fatto correggere il doppio importo nell'etichetta e l'inglese residuo.
13. **Estensioni** — Sì, controlli per singola voce nella tabella. Nessuna estensione ad altre classi.
14. **Test dell'area** — Ricerca di nomi, slug, ID e lettori nei test. Nessuna aspettativa precedente cambiata.
15. **Lettori** — Sì, elencati sopra. Il selettore in `classSpecializations.ts` usa riassunti propri. Fintare vi riportava già la durata e il critico corretti.
16. **Collisioni** — Sì, una sola spunta di precisione, nessuna nuova chiave UI o di salvataggio.

## Da ricontrollare nel browser

Controlli visivi facoltativi a 1440 e 375 px in italiano e inglese. I testi e i cambi di linguetta sono coperti nel DOM.

- `scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json` → Creazione → livello 1 → Racket → Furfante → conferma → finestra Canaglia → Panoramica e Racket. In entrambe «contro tutti gli attacchi in mischia fino alla fine del tuo prossimo turno» al critico. In inglese «against all melee attacks until the end of your next turn».
- `scripts/qa/fixtures/css1/CSS1-ladro-debilitazioni-L10.json` → Canaglia → Attacco Furtivo. Controllare che sia leggibile fino a «Solo +2 da copertura maggiore o Andare in Copertura» e «Only +2 from greater cover or Take Cover».
- `scripts/qa/fixtures/bb1/BB1-ladro-concessi-L20.json` → Canaglia → Attacco Furtivo → Colpo Maestro. Leggere fino a «immune al tuo Colpo Maestro per 1 giorno» e «immune to your Master Strike for 1 day».

## Non verificato

Nessun browser, app pubblicata, suite completa, build, audit, banco o CI. Nessuna modifica in `src/data/pf2e` o `src/certificazione`. Non disponibili i TXT di Advanced Player’s Guide e Broken Promises. I salvataggi contro gli effetti e la durata sul bersaglio restano affidati al tavolo.

## Decisioni richieste

Nessuna. Conservata la dicitura «Colpo Maestro» della finestra. Il nome «Colpo Magistrale» nel catalogo è una differenza terminologica fuori dal controllo delle regole.

## Candidato strumento

Confrontare le spunte effettive prima e dopo ogni scelta della finestra di classe. Una stessa fonte di dadi esposta da due identificatori diversi può sfuggire ai controlli sul singolo modulo.
