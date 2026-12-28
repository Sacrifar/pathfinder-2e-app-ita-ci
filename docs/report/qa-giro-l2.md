# QA giro L-2 (verifica dei fix di #237, con login)

Base: `origin/lavoro/migliorie-6` a a4163dbe8 (contiene #237). Branch `claude/qa-giro-l2`. Porte 5181 (GM) e 5182 (giocatore), Vite del worktree, dati rigenerati. 1440 (pannello a 1024 di larghezza reale) e 375, lingua IT. Solo report: nessun fix al codice. Pannello del browser nascosto: tutto letto dal DOM, pochi screenshot. PG seminati da `scripts/qa/fixtures/` con `id` `qa0m-*` (Cinetista Q08, Esemplare Q20, Inventore Q17b, copia del Magus con Scintilla Volatile); l'Animista `qa0l-animista` con l'apparizione «Pastore dei Venti Erranti» aggiunta a mano nel salvataggio.

## Tabella

| # | Riga | Esito | Larghezza | Osservato |
|---|---|---|---|---|
| 1a | Magus, tab Armi: «Colpo Magico Devastante… 1,5 m» | OK | 1440 e 375 | «Colpo Magico Devastante: Emanazione di 1,5 m attorno al bersaglio (escluso): 4»; nessun «Spellstrike» né «ft» |
| 1b | Magus, tab Azioni: «Doppio Colpo Magico», niente inglese | OK | 1440 e 375 | «DOPPIO COLPO MAGICO» e «Doppio Colpo Magico» (nessun «Double Spellstrike»). Resta «Reloading Cascade» (anomalia 1) |
| 1c | Scintilla Volatile «concussiva» | OK | 1440 | Studio Ibrido: «…con un'arma da fuoco concussiva il danno dell'incantesimo usa la resistenza più bassa…» |
| 1d | «Cascata di Ricarica» | OK nel modale, no nelle Azioni | 1440 | Modale: «Ottieni Cascata di Ricarica». Tab Azioni: la voce si chiama ancora «Reloading Cascade» (anomalia 1) |
| 2a | Sfoglia: arma da fuoco con Concussiva e Contraccolpo | OK | 1440 e 375 | Archibugio: «Concussiva / Fatale d12 / Contraccolpo» |
| 2b | Arma con Mira fatale | OK | 1440 e 375 | Grilletto d'Alicorno: «Concussiva / Mira fatale d12 / Magico» |
| 2c | Arma con Sgambetto a distanza | OK | 1440 e 375 | Aklys: «Sgambetto a distanza / Vincolata / Da lancio 20 / Sgambetto» |
| 2d | Armi dell'Inventore: Vincolata / Ostacolante / Lacerante | OK | 1440 e 375 | Aklys «Vincolata», Spetum da Cattura «Ostacolante», Macuahuitl «Lacerante» (+ «Colpo di ritorno») |
| 2e | Nessun tratto in inglese sulle 5 carte | OK | 1440 e 375 | Tutti italiani; nessun overflow orizzontale (scrollWidth 375) |
| 3a | «Manipolare» su un'attivazione | OK | 1440 | Grilletto d'Alicorno: «Attivazione—Raggio Lucente 2 (manipolare)» |
| 3b | «Manipolare» e «Polimorfismo» su incantesimi | OK | 1440 e 375 | Forma di Parassita: «Concentrazione / Manipolare / Polimorfismo»; Forma della Foresta Oscura: «Polimorfismo»; Mutageno Applereed (Inferiore): «Polimorfismo» |
| 3c | Impulso del Cinetista con «Traboccante» | OK | 1440 | Grandine di Schegge e Mani della Marea (talenti di classe, Sfoglia): «Impulso / Cineticista / Traboccante / Primordiale» |
| 3d | Condizione «Sovraccarico» e Overdrive dell'Inventore invariati | OK | 1440 | Elenco condizioni con «Sovraccarico»; situazionali dell'Inventore con «Sovraccarico (successo critico) / (successo)» (Overdrive) e «Sovralimentazione», nessun «Traboccante» al posto loro |
| 4a | Cinetista: nomi delle giunzioni | OK | 1440 e 375 | «Giunzione impulso: Aria», «Aria: Giunzione aura», «Aria: Giunzione abilità», «Colpo critico»; nessun «Junction» |
| 4b | Animista: «Volontà dei Venti», «Esplosione d'Aria», «Tuono Fragoroso» | non verificabile | – | I dati dell'avatar (`animistApparitions.ts` righe 586-598) non sono mostrati da nessun componente: nel modale, con l'apparizione «Pastore dei Venti Erranti» legata, compare solo «Incantesimo del Vaso». Nulla da vedere a schermo |
| 4c | Esemplare: tratti delle icone in italiano | OK a 1440, non provato a 375 | 1440 | Tab Ikon del modale: «(1 azione, concentrazione, guarigione, vitalità)», «(2 azioni, concentrazione, emozione, mentale, visivo)», «(1 azione, aura, manipolare)», «(1 azione, mentale, spirito)»; nessun tratto inglese |
| 5a | Non regressione: scheda Magus con Colpi e incantesimi | OK | 1440 e 375 | Tab Armi/Attacco, Incantesimi, Talenti, Azioni senza errori, nessun overflow (scrollWidth 375) |
| 5b | Non regressione: Sfoglia talenti | OK con 1 residuo | 1440 e 375 | Talenti cercati e aperti; «Colpo Magico Devastante»: prerequisiti in inglese (anomalia 2) |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Scheda del Magus, tab Azioni: la voce si chiama ancora «Reloading Cascade» (classe `action-name`); la resa «Cascata di Ricarica» esiste nel modale, in `translations.ts` e `it.ts`, ma `actions.it.json` non ha la voce (stessa famiglia di «Double Spellstrike»). Sia a 1440 che a 375.
2. Sfoglia → Talenti, «Colpo Magico Devastante»: «Prerequisiti: inexorable iron hybrid study; Spellstrike» in inglese.
3. Sfoglia → Mutageno Applereed (Inferiore): tra i tratti compaiono «Elisir» e «Mutagen» (quest'ultimo in inglese).
4. Sfoglia → Grilletto d'Alicorno, attivazione: «6d6 fuoco danni da fuoco» (parola «danni» doppia; testo dal dato tradotto, non indagato). Stesso schema in «Mani della Marea»: «1d8 contundente danni».

## Dati lasciati nel cloud / localStorage (da cancellare)
Account GM («Fabio Gatti», 5181), personaggi di prova: `qa0m-magus`, `qa0m-q08`, `qa0m-q20`, `qa0m-q17`, `qa0m-q24` (nome «QA-M …»; `qa0m-q24` seminato e mai aperto), più `qa0l-magus`, `qa0l-ranger`, `qa0l-animista` (modificato: apparizione legata) e i `qa0k-*` dei giri precedenti. Il mostro «QA Goblin» e le righe di iniziativa/tiri nella sessione E86D9732 (il GM è ancora dentro). Account giocatore: `qa0k-mago`. Nessun personaggio reale modificato.

## Non verificato
- Avatar dell'Animista (non visualizzato dall'app); Esemplare a 375; Cinetista Acqua (`qa0m-q24`); Sfoglia Magus a 375 oltre ai talenti e alle cinque armi.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
