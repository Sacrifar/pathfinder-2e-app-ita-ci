# Fix dei fuori lista bassi del QA n261 sui testi (punti 3, 6, 7, 8)

## Esito
Fatto. Branch `claude/fix-qa-n261-testi` da `origin/lavoro/migliorie-6` (4fa1808b1), PR in bozza.
Nel secondo giro sono entrati nella stessa PR i difetti trovati fuori lotto. `test:guardie` verde; unito `lavoro/migliorie-6` (39fb982bd) senza conflitti, poi `tsc -b` e `check:delegato` verdi.

## File e comportamento
- **Punto 6 (Precisione Finale).** La causa non era nel JSON: il testo appiattito del loader (`descriptionIt`, quello mostrato nella finestra) non traduceva i link `@UUID` ai privilegi di classe senza etichetta; il visualizzatore ricco sì. Corretto in `src/data/pf2e-loader.ts` (`cleanUuidReferences`): vale per tutti i testi italiani con quei link, non solo per questo talento. Il nome usato è quello già in uso, «Colpo Preciso».
  - `src/data/classFeatureNamesIt.ts`: aggiunti `Advanced Alchemy` = «Alchimia Avanzata» e `Mastermind` = «Mente Criminale» (nomi già in uso altrove nell'app), gli unici due link senza nome italiano.
  - Stessa famiglia: «colpo di precisione» → «colpo preciso» (Finalizzatore Preciso, Lama Volante, azione Finalizzatore Base); in Finalizzatore Preciso c'era anche «Confident Finisher» scritto in inglese.
- **Punto 7 (Brio).** «Brio» → «panache» (minuscolo, come nel resto delle frasi) in Dopo di Te, Pareggiare le Sorti (`5HDBvVbfoaXljbch`) e `5lGNRo5QarJHrkaA` (Patronize the Arts). Gli altri «brio» (Brio Continuo, Brio Acuto, descrizioni della classe) traducono *flair* / *verve*, non Panache: lasciati.
- **Punto 3 (Comandante).** Panoramica riscritta sulla description di `classes/commander.json`. Nella stessa finestra: «Squadmate» → «compagni di squadra» (termine già in uso, `it.ts`, titolo e nota del Compagno); «Velocità di nuotare» → «Velocità di nuoto» nella tattica Addestramento Navale.
- **Punto 8 (capienza).** Un'abbreviazione italiana dell'Ingombro nell'app non esiste: il resto dell'inventario scrive numeri nudi sotto l'etichetta «Ingombro» (più «L»). **Scelta fatta:** in italiano «3/4» senza lettera, con suggerimento «Ingombro» al passaggio del mouse; inglese invariato («3/4B»). Chiave `gear.containerCapacity` in `en.ts`/`it.ts`.

Frasi delle description implementate: *"You gain the @UUID[…Precise Strike] class feature"*; *"You gain panache."* (After You); *"deploying commands to rout even the most desperate conflicts"* (Commander).

Altri lettori controllati: `descriptionIt` appiattito (talenti, azioni, oggetti, incantesimi) e visualizzatore ricco (`parseUUIDAnnotation`, già corretto); capienza solo in `GearPanel` (desktop e mobile usano lo stesso pannello: non verificato nel browser).

## Comandi eseguiti (con risultato)
- 55 file di test dell'area (talenti, Spadaccino, Comandante, zaino, loader, testi italiani), `maxForks=2`: 1222 test verdi.
- Dopo l'aggiunta dei due nomi: 24 file (nomi dei privilegi, loader), 1206 verdi, 1 saltato (preesistente).
- `npx eslint` sui file toccati: 0 errori (3 avvisi `any` preesistenti in `pf2e-loader.ts`).
- 10 file di test con `descriptionIt` e almeno uno dei privilegi linkati: 230 verdi.
- `src/utils/qaN261Testi.test.ts` aggiunto all'elenco di `scripts/test-guardie.mjs` (la scansione dei link vale su tutta la base).
- Secondo giro: 26/26 in `qaN261Testi.test.ts` (compresi i controlli sui testi veri: guarigione e le quattro frasi delle ricette 8-10); 85 file dell'area, 2666 test verdi.
- `test:guardie`: tutto verde in 468 s (prima dell'unione; non rilanciate dopo, come indicato dal coordinatore: unione pulita e nessun CSS di questo lotto).
- Dopo l'unione di 39fb982bd: `tsc -b` 0 errori; `check:delegato -- --base 39fb982bd` VERDE (39 file, eslint 0, 12 file di test verdi, fixture QA verdi). Chiede un'occhiata all'aspetto di un file a 1440 e 375 (nel browser, ricetta 5).

## Secondo giro: decisioni dell'utente e difetti fuori lotto (2026-12-08)
- **Plant Banner = «Pianta Stendardo»**: nome (`feats.it.json`), Stendardo Glorioso (descrizione), `allyBuffCatalog.ts` (due portate), `classFeatureDescriptionsIt/commander.ts`.
- **Exacting Strike = «Colpo Esigente»**: nome in `feats.it.json`. Nessun altro testo italiano parlava di quel talento (in inglese lo nomina solo il suo file); le frasi con «colpo preciso» riguardano Precise Strike o un colpo generico.
- **«Velocità di nuoto»**: tutte le occorrenze di «di nuotare», comprese «velocità di Nuotare» e i testi delle creature.
- **«privilegio di classe»**: tutte le occorrenze nei testi mostrati, con l'accordo al maschile rivisto frase per frase; anche l'etichetta `browse.classFeatures`. Restano di proposito `innateSpellStats.ts` (commento: «caratteristica di classe» = l'attributo) e un commento delle spec di riferimento.
- **Guarigione** (`italianPlainDamage`, usata dal testo appiattito e dal ricco): davanti a «Punti Ferita», «PF», «punti di guarigione» restano solo i dadi («recupera 10d6 Punti Ferita»); altrove «10d6 di guarigione» («aumenta a 7d8 di guarigione se…»). Le annotazioni con etichetta non cambiano; l'inglese non cambia.
- **Reposition = «Riposizionare»**: il nome dell'azione era «Riposizionarsi», da lì venivano le frasi sbagliate. Corretto il nome e tutte le frasi che lo nominano (talenti, oggetti, creature, scheda GM, `monsterRowsIt.ts`). Restano i due «riposizionarsi» veri (il sergente kholo e l'ufficiale: la creatura sposta sé stessa). Aspettativa esistente cambiata in `monsterRowsIt.test.ts`.
- Glossario: righe nuove in «6.8». **Su «privilegio di classe»:** il glossario non aveva una riga per *class feature*; usava già «privilegio/privilegi» nel testo, e la riga «Capacità di classe» riguarda un'altra voce. La riga è stata aggiunta ora.
- Conteggi: «Velocità di nuoto» erano circa 47 occorrenze in 11 file (nel primo giro ne avevo segnalate 37).
- Testi inglesi delle creature non toccati: 13 valori `"en"` nelle righe cambiate di `src/data/i18n`, identici prima e dopo.

## Terzo giro: revisione della #606 (2 basse, corrette)
- **B1:** `actions.it.json` (`orjJjLdm4XNAcFi8`): «Se possiedi già **il privilegio** Attacco Furtivo». Il test cerca ora «caratteristica» davanti a ogni nome di `classFeatureNamesIt` o a un link a un privilegio.
- **B2:** nuova funzione `italianHealing` (parser, usata da testo appiattito e ricco), nell'ordine: Punti Ferita / PF / punti di guarigione **dopo** → solo i dadi; «guarigione» dopo → «X di guarigione»; «recuperi/ripristini X» → «X Punti Ferita»; Punti Ferita, PF, guarigione o cura **prima nella stessa frase** → solo i dadi; altrimenti «X di guarigione». `replaceFoundryAnnotation` passa anche tutto il testo precedente (gli 80 caratteri di prima non bastavano al terzo dado di una stessa frase).
- Sui testi veri «X di guarigione» resta solo nei colpi di vita («riceve 1d4 di guarigione»); un test lo controlla.
- **Aspettativa cambiata** (secondo giro, ora richiesta diversa dalla revisione): «La guarigione aumenta a 7d8 di guarigione» → «La guarigione aumenta a 7d8».
- Rossi prima del fix, 8: quattro frasi di guarigione, i tre oggetti veri, la scansione di «caratteristica».
- Comandi: 34/34 in `qaN261Testi.test.ts`; 107 file dell'area, 2667 test verdi (2 saltati); `check:delegato -- --base 39fb982bd` VERDE (`tsc -b` 0 errori).
- `test:guardie`: tutto verde in 591 s.
- **Controllato nel browser** (italiano, 1024 px, server locale): Lama Strappacuore «recuperi 2d8 Punti Ferita;»; Il Sopravvissuto «… Punti Ferita recuperati aumenta a 5d8+20 se sei … 7d8+28 …»; La Levatrice «La quantità di guarigione concessa aumenta a 7d8+28 se sei …»; azione Marchiare per la Morte «Se possiedi già il privilegio Attacco Furtivo»; Rivitalizzazione Sanguigna «recupera 10d6 Punti Ferita»; Coordinare le Manovre «tentare di Riposizionare quel bersaglio come reazione». Nessun errore in console.

## Checklist
1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: sì (`gear.containerCapacity` in en e it).
3. Nomi inglesi nell'interfaccia italiana: sì per i punti del brief.
4. Slug e `_id`: n.a. (nessun rilevatore).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì (solo visualizzazione).
8. Desktop e mobile: da ricontrollare nel browser.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a. (solo testi; fonte = description del JSON).
12. Advisor: sì.
13. Estensione ad altri oggetti: la correzione dei link vale per tutti i privilegi linkati senza etichetta; un test controlla che ognuno abbia un nome italiano.
14. Test di tutta l'area: sì (sopra).
15. Tutte le strade dello stesso dato: sì (testo appiattito e testo ricco).
16. Collisioni e doppioni: risolta («Colpo Preciso» resta solo a Precise Strike, con test).

## Test visti rossi prima del fix
- `src/utils/qaN261Testi.test.ts` › Precisione Finale nomina il privilegio «Colpo Preciso»; i due talenti sul «colpo preciso»; i tre su panache; «ogni privilegio di classe linkato senza etichetta…» (rosso con Advanced Alchemy e Mastermind).
- `src/components/desktop/CommanderModalIt.qaN261.dom.test.tsx` › Panoramica e Stendardo in italiano (rosso rimettendo i sorgenti vecchi).
- `src/components/desktop/ArmorCarriedBulk.qaN260.dom.test.tsx` › nello zaino conta 3 per capienza… (rosso sui sorgenti vecchi). **Aspettativa esistente cambiata:** era «3/4B» in italiano, ora «3/4» (richiesta dal punto 8).
- `src/utils/qaN261Testi.test.ts` (secondo giro), 14 rossi prima dei fix: i tre nomi, «nessun altro talento si chiama Colpo Preciso», i sei casi di guarigione, le quattro scansioni (Stendardo Vegetale, Velocità di nuotare, caratteristica di classe, Riposizionarsi).

## Misure CSS
nessun CSS toccato

## Da ricontrollare nel browser
Tutte in italiano.
1. Fixture `Q60-guerriero-spadaccino-estro-L12`: finestra dell'archetipo Spadaccino → Talenti → «Precisione Finale». Atteso: «Ottieni il privilegio di classe Colpo Preciso»; nessun «Precise Strike».
2. Fixture `Q60-guerriero-spadaccino-estro-L12`: finestra dell'archetipo Spadaccino → Talenti → «Dopo di Te». Atteso: «Ottieni panache.»; nessun «Brio».
3. `/browse/feats`, cerca «Finalizzatore Preciso». Atteso: l'azione in italiano (nessun «Confident Finisher») e «l'intero danno del tuo colpo preciso».
4. Fixture `Q21a-comandante-L5`: finestra del Comandante → Panoramica. Atteso: il testo comincia con «Affronti la battaglia sapendo che tattica e strategia contano quanto la forza bruta o il numero.». Linguetta Stendardo: riquadro «Compagni di squadra (0 / 6)». A 1440 e 375.
5. Fixture `E-cineta-weapon-infusion-L5`: Equipaggiamento, riga dello Zaino. Atteso: «2; 7 L/4» (senza «B»), suggerimento «Ingombro»; in inglese «2; 7 L/4B». A 1440 e 375.
6. Fixture `Q21a-comandante-L5`: finestra del Comandante → Stendardo, in fondo «Talenti Relativi allo Stendardo». Atteso: «inclusi Pianta Stendardo, …»; nessun «Stendardo Vegetale».
7. `/browse/feats`, cerca «Colpo Esigente». Atteso: un talento (Exacting Strike); cercando «Colpo Preciso» quel talento non compare.
8. `/browse/actions`, cerca «Rivitalizzazione Sanguigna». Atteso: «recupera 10d6 Punti Ferita». «Carica della Valchiria»: «Ripristini 80 Punti Ferita».
9. `/browse/actions`, cerca «Coordinare le Manovre». Atteso: «può tentare di Riposizionare quel bersaglio come reazione».
10. `/browse/actions`, cerca «Addestramento Navale». Atteso: «una Velocità di nuoto di 6 m».

## Decisioni richieste
Nessuna.

## Non verificato
- Nel browser: solo le voci elencate nel terzo giro; le ricette 1-7 e 10 no.
- Guarigione senza Punti Ferita dopo («10d6 di guarigione»): provata con testi di prova, non letta talento per talento. Davanti ai Punti Ferita invece il test passa su tutti i testi veri di talenti, azioni, incantesimi ed equipaggiamento.
- Le formule dei tiri (`DamageFormula`) continuano a scrivere «2 guarigione»: è l'etichetta del tipo in una formula, non una frase, e non è stata cambiata.

## Advisor
3 consultazioni. La prima: il test di Precisione Finale era verde senza fix (leggeva il JSON e non il testo appiattito); confini dei punti 7 e 8. La seconda: test sugli altri nomi di privilegio, scansione nelle guardie, ricette precise. La terza (secondo giro): accordi rimasti al femminile (nessuno), guarigione sui testi veri, chiavi inglesi, vecchie forme fuori da `src/data` (solo due commenti lasciati), frasi delle ricette verificate.

## Lezione nuova / Candidato hook
- Candidato hook: `cd <cartella> && cmd` ha spostato la cartella di lavoro per le chiamate dopo → percorsi assoluti o subshell (lezione già scritta, errore ripetuto).
