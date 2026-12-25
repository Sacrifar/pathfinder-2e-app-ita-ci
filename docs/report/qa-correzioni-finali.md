# QA correzioni finali (verifica di #287, #288 e #289)

Base: `origin/lavoro/migliorie-6` a 35f3ceacf. Branch `claude/qa-correzioni-finali`. Dati rigenerati (invariati), server 5181 e 5182 riavviati. IT. 1440 = emulazione 1024 di larghezza; 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

PG usati (localStorage GM, 5181, già seminati nel giro precedente): `qa0w-oracolo` (mistero Ceneri), `qa0w-strega`, `qa0w-esemplare`, `qa0w-animista`, `qa0w-barbaro`.

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1a | Oracolo, mistero Ceneri: opzione | OK | 1440 | Modale del mistero, voce Ceneri: «…Diventi addestrato in Occultismo. Hai la Maledizione delle Ceneri Striscianti.» Nessun inglese tra parentesi |
| 1b | Oracolo, mistero Morbo (Blight) | OK | 1440 | «…Diventi addestrato in Natura. Hai la Maledizione della Putrefazione Inevitabile.» |
| 1c | Modale, incantesimi di rivelazione | OK | 1440 e 375 | Tab Incantesimi: «Superiore (Liv. 12)» |
| 1d | Piano: nome della maledizione | non verificato | 1440 | Il piano mostra «MISTERO — SCELTA: Ceneri» e «MALEDIZIONE ORACOLARE»; il nome «…delle Ceneri Striscianti» compare solo nel modale del mistero. A 375 il modale del mistero non l'ho riaperto |
| 2a | Strega, modale: «incantesimi di focalizzazione» | OK | 1440 e 375 | Tab Malefici: «Malefici (incantesimi di focalizzazione)»; «Scegli l'incantesimo di focalizzazione concesso da Incantesimi Maleficio.»; nessun «di concentrazione» |
| 2b | Strega: «maleficio»/«famiglio», niente «hex»/«familiare» | OK con 1 residuo | 1440 e 375 | «Il tuo famiglio ha un punto sul corpo che sembra un portafortuna…» (Famiglio della Fortuna Bilanciata); nessun «hex». Residuo: titolo «Abilità del Familiare» nella Panoramica (vedi anomalia 1) |
| 2c | Lezioni | OK | 1440 e 375 | «Ottieni il maleficio Velo dei Sogni e il tuo famiglio impara Sonno.»; «…Impulso Vitale e il tuo famiglio impara Legame Spirituale.»; «…Ago della Vendetta e il tuo famiglio impara Dolore Fantasma.» |
| 3a | Esemplare: talento «Ikon Aggiuntivo» | OK | 1440 e 375 | Tab Talenti: «Ikon Aggiuntivo» |
| 3b | Ikon «Cicatrice del Sopravvissuto» | OK | 1440 e 375 | «…Ottieni i benefici del talento Tenace e un bonus di stato +1 ai tiri salvezza su Tempra.» |
| 4a | Animista: apparizioni salvate, bozza cambiata senza salvare | OK | 1440 e 375 | Salvate Artefice nel Caveau e Custode di Boschi e Giardini; deselezionato Custode e scelto Eco dei Momenti Perduti senza salvare: la Panoramica mostra «Apparizioni Legate» con Artefice nel Caveau, Custode di Boschi e Giardini e «Hai modifiche non salvate (2 apparizioni scelte): nella scheda Apparizioni premi «Salva» per legarle. Chiudendo senza salvare la bozza viene scartata.» (a 375 con 3 scelte: «…(3 apparizioni scelte)…») |
| 4b | Animista: bozza fatta, niente salvato | OK nella sostanza | 1440 | Avviso: «Hai modifiche non salvate (2 apparizioni scelte)…», sotto «Nessuna apparizione legata. Vai alla scheda Apparizioni per selezionare le tue apparizioni.». La frase «non ancora legate» alla lettera non c'è: il significato è reso dall'avviso (vedi anomalia 2) |
| 5 | Tomo Radiante in Sfoglia | OK | 1440 e 375 | «Fallimento La creatura è Accecata fino all'inizio del tuo prossimo turno.»; «Fallimento Critico La creatura è Accecata fino all'inizio del tuo prossimo turno e Abbagliata per 1…» |
| 6a | Colpo Reattivo, Blocco con lo Scudo | OK | 1440 e 375 | Sfoglia → Talenti: «Colpo Reattivo (Reactive Strike), LIV. 6», «Blocco con lo Scudo (Shield Block), LIV. 1» |
| 6b | Specializzazione nelle Armi Maggiore | OK a 1440, non verificato a 375 | 1440 | Piano del Barbaro: «SPECIALIZZAZIONE NELLE ARMI MAGGIORE (BARBARO)». A 375 il piano non espone i privilegi senza aprirlo |
| 7a | Caricamento a freddo: Background | OK | 1440 | Cache e service worker svuotati, nuova scheda direttamente su `/browse/backgrounds`: al primo render «Vendicatore di Abadar», «Carrettiere Abile», «Predicatore di Absalom Street», «Rampollo Accademico» (nome IT, poi originale); nessun nome inglese in prima posizione |
| 7b | Scheda con background | OK | 1440 | `/sheet/qa0w-oracolo` caricata a freddo: «BACKGROUND \| Accolito» al primo render |
| 7c | Talenti | OK | 1440 | Cache svuotata, `/browse/feats`: «A Corto di Personale», «A Me!», «A Te Stesso» già in italiano al primo render |
| 7d | Oggetti | OK | 1440 | Cache svuotata, `/browse/equipment`: «Abbagliatore Solare», «Abbattiuomo», «Abbigliamento (Del Deserto)» già in italiano al primo render |

Nessun overflow orizzontale (scrollWidth 1024 e 375).

## Anomalie fuori lista (una riga l'una, non indagate)
1. Modale della Strega, tab Panoramica: il titolo «Abilità del Familiare» usa ancora «Familiare» invece di «Famiglio».
2. Animista, Panoramica con bozza non salvata e niente di salvato: oltre all'avviso resta la riga «Nessuna apparizione legata. Vai alla scheda Apparizioni per selezionare le tue apparizioni.», che a una bozza fatta suona contraddittoria.
3. Oracolo: nel piano il nome della maledizione («Maledizione delle Ceneri Striscianti») non compare mai, solo nel modale del mistero.

## Dati di prova (da cancellare)
Localstorage GM (5181): `qa0w-strega`, `qa0w-esemplare`, `qa0w-animista` (ora con Artefice nel Caveau e Custode di Boschi e Giardini legate), `qa0w-oracolo`, `qa0w-barbaro`, `qa0w-mago`, più quelli dei giri precedenti (`qa0k-*`…`qa0v-*`, il mostro «QA Goblin», tiri nella sessione E86D9732; giocatore 5182: `qa0k-mago`, `qa0u-bespell`).

## Non verificato
- Riga 1d (nome della maledizione nel piano) e 6b a 375. Nessun `check:delegato`, nessun test: solo QA nel browser.
