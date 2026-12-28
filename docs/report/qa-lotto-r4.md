# QA lotto R4 (verifica di #264 e #265)

Base: `origin/lavoro/migliorie-6` a 7f0f7122e. Branch `claude/qa-lotto-r4`. Server 5181 e 5182 riavviati dopo il checkout (erano fermi), dati rigenerati (invariati). IT. 1440 = emulazione 1024 di larghezza; 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

PG seminati nel localStorage del GM (5181), base Q22a/Q10o/Cbis/Q05: `qa0r-pietra` (L10, Stone Brawler Dedication + Stonebane, Spada Lunga impugnata, postura `stance:stonestrike-stance` attiva), `qa0r-godling` (L16, Godling Dedication + Gird Champion con scelta «longsword», Spada Lunga e Pugnale), `qa0r-mago-gird` e `qa0r-mago-senza` (Mago L16, addestrato solo nelle armi semplici, con e senza Gird Champion), `qa0r-goblin` (Goblin con Dokkaebi Fire), `qa0r-monaco` (Monaco L14 con la Posizione della Tigre attiva).

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1a | Colpo di pietra con la postura | OK | 1440 e 375 | Tab Armi: «Pugno · +17/+13/+9 · 1d4+5», «Colpo di Pietra · Vigorosa · Magico · Senz'armi · +17/+12/+7 · DANNI 1d8+5», «Fauci», «Spada Lunga · Versatile P · +17/+12/+7 · 1d8+5». Il Colpo di pietra c'è, in più della spada e del Pugno |
| 1b | Stonebane come spunta | OK | 1440 e 375 | Sul Colpo di Pietra: «Modificatori opzionali per un tiro · +1d6 Flagello di Pietra (solo se: Tratto bersaglio: Costrutto, Tratto bersaglio: Terra)», accanto a «+1 Vigorosa (2° attacco)» e «+2 Vigorosa (3° attacco)». Non è nel totale 1d8+5. L'icona del tipo di danno del Colpo non l'ho letta (contundente atteso) |
| 2a | Gird Champion: +1d6 sull'arma scelta | OK | 1440 e 375 | Spada Lunga: «+25/+20/+15 · DANNI 1d8+9 +1d6» con icone «tagliente» e «spirituale»; «Specializzazione critica: Abilitato» |
| 2b | Un'altra arma senza +1d6 | OK | 1440 e 375 | Pugnale: «+25/+21/+17 · DANNI 1d4+9», solo icona «perforante» |
| 2c | Bonus d'attacco, Mago addestrato solo nelle semplici | OK | 1440 e 375 | Spada Lunga senza Gird Champion: «+0/-5/-10 · 1d8»; con Gird Champion: «+20/+15/+10 · 1d8+2 +1d6» (competenza trattata come semplice) |
| 3 | Dokkaebi Fire: Ignition | OK | 1440 e 375 | Incantesimi innati: riga «Accensione · 9 m · 2d4 · ∞ · Lancia», icona «mentale». Dettaglio: tratti «Attacco, Trucchetto, Concentrazione, Illusione, Mentale, Manipolare» (nessun Fuoco), «DANNI 2d4 mentale», «DANNO PERSISTENTE 1d4 mentale persistente (solo su colpo critico)» |
| 4 | Testo dello schizzo (bomba) | non verificabile in UI | – | Il testo «al bersaglio con un colpo o con un fallimento…» nasce da `mergeSplashRolls`, che serve solo alle armi con regola propria di schizzo: nei dati l'unica è la Balestra delle Maree, la cui riga dice solo «Danno da schizzo (solo su colpo critico) 1d4» (tooltip «1d4 contundente»). Le bombe (Fuoco dell'Alchimista, Fiala di Acido) hanno il pulsante «Danno da schizzo 1 acido» dell'oggetto, senza quel testo; il tiro cliccato mostra «Danno da schizzo: …» senza descrizione. Il testo nuovo non l'ho trovato su nessuna carta |
| 5 | Monaco in postura | OK | 1440 e 375 | Con `stance:tiger-stance` solo «Artiglio della Tigre · +25/+21/+17 · 1d8» (nessun Pugno, Fauci o altra arma) |

Nessun overflow orizzontale in nessuna prova (scrollWidth 1024 e 375).

## Anomalie fuori lista (una riga l'una, non indagate)
1. Le carte delle bombe hanno solo i pulsanti di schizzo dell'oggetto: il testo sul fallimento dello schizzo (#264) non è raggiungibile da lì, solo da un'arma con regola di schizzo non critica (nessuna nei dati).
2. Spada Lunga del Mago con Gird Champion mostra «+20/+15/+10 · 1d8+2 +1d6»: il danno aggiunge +2 (forza 10 non spiega il +2; non confrontato).
3. Il nome della spunta di Stonebane è «Flagello di Pietra» (traduzione di Stonebane); non confrontato con il glossario.

## Dati di prova (da cancellare)
Nuovi (localStorage GM, 5181): `qa0r-pietra`, `qa0r-godling`, `qa0r-mago-gird`, `qa0r-mago-senza`, `qa0r-goblin`, `qa0r-monaco`; `qa0q-nonalch` ha in più una Balestra delle Maree e due tiri di prova. Restano quelli dei giri K, L, L-2, L3, L4, R1, R2, R3, bombe (`qa0k-*`, `qa0l-*`, `qa0m-*`, `qa0n-*`, `qa0o-*`, `qa0p-*`, `qa0q-*`, il mostro «QA Goblin», tiri nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Riga 4 (vedi sopra). Tiro dei dadi dei danni con i dadi 3D. Lato giocatore (5182) non usato.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
