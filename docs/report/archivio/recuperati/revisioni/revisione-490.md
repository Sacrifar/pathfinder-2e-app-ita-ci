# Revisione #490 — tranche 2, lotti l01-l03 dei testi delle creature (claude/piano-tranche-2)

HEAD `b20c83a7f`, diff contro `origin/lavoro/migliorie-6`: 3 JSON nuovi (`creatures-tranche-texts/l01-l03.it.json`, 428 voci), il piano e il report. La revisione è in sola lettura (`git show`, `git grep`, node sui JSON estratti nello scratchpad).

**Campione di fedeltà: 62 voci.**
- Per lotto: l01 una voce ogni 7 (22), l02 una ogni 7 (20), l03 una ogni 6 (20).
- Ho anche letto per intero le voci dei dubbi (l01 #26, l03 #51-52) e le voci di Thunderbird.

Le regole del glossario le ho controllate su **tutte** le 428 voci con uno script di pattern. I pattern sono:
- «terreno difficile superiore», «tiro salvezza di», maiuscola dopo «Successo:/Fallimento:»;
- «prova piatta/secca», «tiro puro», «gelo», «Drenato», «Indebolito/Debilitato»;
- piedi o ft, «risucchio vitale», «focus»;
- ordine di «danni persistenti».

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1 — «terreno difficile superiore» invece di «maggiore» (2 voci)
- l03 #6 Volcanic Eruption (lerritan);
- l03 #97 Storm Aura (Thunderbird).

Il glossario (Creature T10-T12) dice greater difficult terrain = **terreno difficile maggiore**. I testi già in app lo scrivono 109 volte, e «superiore» 0.

**Proposta:** «terreno difficile maggiore» nelle due voci.

### B2 — «danni persistenti spirituali» invece di «danni spirituali persistenti» (1 voce)
l03 #39 Blade of Justice (planetar): «infligge al bersaglio 1d6 danni persistenti spirituali». La regola del glossario è «danni <tipo> persistenti» (solo il sanguinamento fa «da»). Nei testi in app la forma «danni spirituali persistenti» compare 20 volte, «persistenti spirituali» 0.

### B3 — Kobold: «mago draconico kobold» contro «coboldo» già in uso (nome proposto #9, 5 voci)
l01 #43 e #127-130 (Dragonscaled): «La resistenza di un mago draconico kobold…».
- Nell'app kobold è sempre **coboldo**:
  - `creatures-summon.json`: «Mago delle Caverne Coboldo», «Esploratore Coboldo», «Guerriero Coboldo»;
  - nei testi italiani già fatti: «coboldo» 13 volte, «kobold» 0.
- Il nome lo approva l'utente, ma la proposta va allineata prima di presentarla: «mago draconico coboldo».

## Coerenza dei 46 nomi proposti con i nomi già in app
I nomi da approvare non li giudico. Ho solo cercato incoerenze con `creatures-summon.json`, `creatureNames.ts`, `spells.it.json` e i testi già in app.
- **Coerenti:**
  - golem (resta «Golem», come la voce esistente);
  - megere («Megera X»), mefit («Mefit del Fuoco» → «mefit della polvere/del ghiaccio/della melma/del vapore»; Ooze = «Melma» come «Melma di Fogna»);
  - gelatine («Gelatina della Tomba» → «gelatina ocra»);
  - caligni («Danzatore Caligni» → «sterminatore caligni»), solifughe («Solifuga Gigante» → «solifuga scuotidune»), popolano («Fantasma Popolano»);
  - draghi colorati (Nero/Blu/Verde → «dracolisco nero/blu/verde»);
  - demone della superbia («Progenie della Superbia»);
  - arconti: la forma è già mista in app (Arconte Lanterna/Scudo, Arconte Cornuto/Legionario), quindi «arconte bastione» e «arconte stellare» vanno bene tutti e due.
- **Da notare, non è un rilievo:** «camminatore delle paludi» (Bog Strider). L'app rende Bog al singolare: «della Palude» nei qualificatori dei draghi, «Mummia di Palude». «Camminatore di Palude» sarebbe più vicino all'uso esistente; il plurale non è sbagliato. Lo decide l'utente.
- **Nomi di armi e incantesimi nei testi:** coincidono con l'app. Sono Mazzafrusto, Glaive, Spada Rhoka, Coltello Stellare, Tridente, Disintegrare, Riposo Pacifico, Migrazione, Cerchio di Protezione, Trasferire, Contingenza e Teletrasporto Interplanare. «Colpo Potente» per striking è il nome approvato.

## Dubbi del report
1. **Haste = «Velocità»** (l01 #26). È la resa di `spells.it.json` (`"Haste": "Velocità"`), quindi la voce è coerente. L'ambiguità con la statistica è del nome dell'incantesimo, non di questo lotto.
2. **sard / sardo** (l03 #51-56). Il veleno si chiama «Veleno di Sardo» perché il nome della capacità esiste già nella mappa dei nomi (`"Sard Venom": "Veleno di Sardo"`, preesistente). La creatura nei testi resta «sard». L'incoerenza tra «il sard» e «di Sardo» è vera ma viene da prima. Le strade sono due:
   - nome della creatura «sardo», cambiando le voci #51-56;
   - veleno «Veleno del Sard», cambiando la mappa dei nomi.

   La scelta è dell'utente.
3. **«Colpo di saetta» contro «Fulmine»** (l03, Thunderstrike). La voce è giusta: il Colpo *thunderbolt* in app si chiama «Saetta» (`creatures-summon.json`, tabella dei Colpi, test `creatureN2`). Il «Fulmine» di `lotto-2` è il nome di una capacità, non del Colpo. Fuori ambito: anche la capacità Thunderstrike si chiama «Saetta» (`lotto-1`), uguale al nome del Colpo. L'intestazione «Saetta» con il testo «… un Colpo di saetta …» si legge, ma è un doppio nome preesistente.

## Campione: fedeltà
Le 62 voci sono fedeli all'inglese: niente omissioni, numeri giusti, distanze in metri. Sono corretti anche:
- tiri salvezza «su …», minuscola dopo gli esiti, condizioni con la maiuscola e accordate (Spaventata, Rallentata, Prosciugata, Infiacchita);
- tratti (Incapacitazione, Polimorfismo), «bonus di circostanza/di stato di +N», «penalità per attacchi multipli»;
- nomi delle azioni («Fare Buona Impressione», «Ricordare Conoscenza», «Manovrare in Volo»), Arma a Soffio, Colpo Punitivo.

Il pre-Remaster («malvagio», «legale») è reso alla lettera, come dichiarato.

## Non verificato
- Le guardie (`creatureTextGuards` ecc.) e `test:guardie` non li ho lanciati: il report del delegato li dà verdi.
- Nessuna prova nel browser.
- Le 366 voci fuori dal campione le ho controllate solo con i pattern, non lette.
