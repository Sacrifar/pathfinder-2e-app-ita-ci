# QA nel browser del giro H, secondo giro (correzioni #181 e #182)

Base: `origin/lavoro/migliorie-6` (c98b1efef). Branch `claude/qa-giro-h-2`. Dati rigenerati (`npm run generate:pf2e-data`) e Vite riavviato dopo il cambio di branch. Playwright 1.64.1 headless a **1440x900** e **375x812**, lingua IT, porta 5181. Fixture di `scripts/qa/fixtures/` modificate solo in memoria; nessun file del repo cambiato, nessun commit di codice. Login: GM «Fabio Gatti» nel browser del pannello dell'app, giocatore «Sacrifar» nel Chrome dell'utente; io non ho inserito credenziali.

## Rettifica sul primo giro
La riga 41 del primo giro («il riposo non azzera gli usi della bacchetta», media) **era un mio errore di test, non un difetto**: «Riposo lungo» nel dialogo è una scheda (tab), poi serve «Esegui Riposo Lungo (8 ore)». Il fix A l'aveva già indicato come non riproducibile. Qui è chiusa.

## Righe

| # | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|
| 1 | Bacchetta → «Lancia» (0/1) → Riposo → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)»: torna 1/1 | OK | OK (Riposo dalla tab Difesa) | OK | Q10 + Wand of Widening (3rd-Rank Spell), scelta Palla di Fuoco | – |
| 2 | Tipo di danno come icona con aria-label («tagliente») nella finestra dadi e nel registro GM | OK | n.p. (login solo su Chrome/pannello a larghezza desktop) | OK | Sessione GM 693306A1 (pannello) + giocatore in Chrome con «QA-H2 Magus giocatore», Cascata Arcana, due «Tiro del danno» sulla Spada Lunga: nel pannello dadi l'icona ha `aria-label` «tagliente» e «forza»; nel registro GM la riga «Tiro del danno: Spada Lunga ()» contiene due icone con `aria-label` «tagliente»; valore a parte «= 10 + 1 · 1d8 + 3 [7] + 1 forza» (e «= 11 + 1 …») | – |
| 3 | Titolo di Draining Strike | OK | OK | OK | Q08b L18 + Draining Strike, scelta 3, Pugnale: «Tiro del danno: 1d4 + 2 perforante (+3d6 spirituale)»; critico «(1d4+2)×2 perforante (+3d6 spirituale ×2)»; triplo «×3» | – |
| 4 | Intestazione negli Innati | OK | OK | OK | Incantesimi → Incantesimi innati con la bacchetta: «Concessi da oggetti» | – |
| 5 | Ricerca nel pannello Azioni | OK | OK | OK | Q01 + Golem Grafter Dedication, Iron Lung, Druid Dedication, Protective Spirit Mask → Azioni → «Esala», «Esalare», «veleno» trovano «Esalare Veleno»; «Interdizione» trova «Interdizione del Protettore»; «Exhale» ancora. Non provati i termini con accento esplicito | – |
| 6 | Nomi: Guanti a Pistone, Retribuzione Divina, Strumento in uso | OK | OK | OK | «+2d4 Guanti a Pistone (solo se: Guanti a Pistone)» (Piston Gauntlets in mano); «+1d4 Spaccacielo (solo se: Retribuzione Divina)» (Skysunder); pannello situazionale «Strumento in uso» (Folding Drums) | – |
| 7 | Mobile: «3 az.» di Harm resta dopo il cambio di tab | n.p. (era solo mobile) | OK | OK | Q13c + Overwhelming Harm → Incantesimi → Innati → «3 az.» (area 9 m; con la spunta 18 m) → Difesa → Incantesimi: resta; dopo reload resta | – |
| 8a | Amp Dancing Blade (H3, riga 14) | OK | OK | OK | Q21d + `psychicConsciousMind = the-distant-grasp` al 10°: modale Psichico → tab Amp → «Lama Danzante: i dadi del Colpo dell'arma passano da d6 a d10…»; al livello 8 non c'è | – |
| 8b | Frequenza di Unbelievable Luck e Ancillary Motes | n.p. | n.p. | n.p. | cliccando i due talenti compare ancora il picker dello slot (il PG costruito a mano non ha i talenti nello slot giusto); la frequenza è coperta da `featFrequencyMax.test.ts`, non dal browser | – |
| 8c | Disarm con Disarming Flair: tratto bravado | n.p. | n.p. | n.p. | l'azione «Disarm» di base non è tra le card del pannello Azioni; il tratto è coperto da `lottoH4Varie.test.ts` | – |
| 8d | Fiala versatile con Firework Technician | n.p. | n.p. | n.p. | richiede un Alchimista con la Dedizione; non allestito | – |
| 8e | Q10n (Folletto Minuscolo) e Q22h (Minotauro Grande) con Ingrandire | OK | OK | OK | Q10n: Pugno portata 0 m → Grande 3 m (danno +2), Enorme 4,5 m (+4), Maldestro; Q22h: Grande di natura, portata 1,5 m → 3 m con Ingrandire Grande (+2), Maldestro 1 | – |
| 8f | Potent Nectar (Ardande) | OK* | n.p. | OK* | Q01 con heritage Ardande, Caustic Nectar e Potent Nectar a L17: il Colpo «Nectar» ha «Danno persistente 1d4» **e** «Danno da schizzo 1d4»; la scelta «Splash/Persistent» non l'ho fatta da interfaccia, quindi non so se senza scelta debbano comparire entrambi | n.p. sulla scelta |
| 8g | Steelhoof | OK | OK | OK | Centauro (ancestry `pJkQlFTvpQ5GjZ5e`, retaggio Ironhoof): «Zoccolo» 1d6+7 senza il talento, 1d8+7 con Steelhoof | – |

## Righe con note basse del primo giro: ricontrollo
| Nota | Esito |
|---|---|
| Ricerca Azioni solo inglese | chiusa (riga 5) |
| Titolo di Draining Strike ambiguo | chiusa (riga 3) |
| «Piston Gauntlet» / «Divine Retribution» / «Playing Item» in inglese | chiusa (riga 6) |
| Parentesi vuote in «Tiro del danno: Spada Lunga ()» | **non era un difetto**: sono icone con aria-label; il testo dice davvero «()» ma l'icona c'è (riga 2) |
| «Concessi da oggetti investiti» per la bacchetta | chiusa (riga 4) |
| Su mobile «3 az.» si perde | chiusa (riga 7) |

## Osservazioni nuove (basse)
- Il Colpo «Nectar» (Ardande) ha il nome inglese nell'elenco delle armi in italiano (non ho verificato se esiste una traduzione).
- «Tiro del danno: Spada Lunga ()»: per chi legge solo il testo (lettori di schermo, copia del registro) restano le parentesi vuote; l'icona ha aria-label ma non c'è un testo alternativo nel testo copiabile.

## Trappole di QA
1. Il dialogo «Riposo e recupero» ha tab «Riposo breve» / «Riposo lungo» e poi un pulsante di esecuzione («Esegui Riposo Lungo (8 ore)»).
2. Il tab Amp dello Psichico è un `button` con icona; il modale Psichico cambia tab con la Mente Conscia scelta.
3. Su mobile il pannello situazionale e il Riposo stanno nella tab Difesa.

## PG e sessioni di prova
- Cloud (account «Sacrifar»): **«QA-H2 Magus giocatore»** (id `qa0hb001-0000-4000-8000-00000000b001`); da cancellare, e **«QA-H Magus giocatore»** del primo giro se ancora presente.
- Sessione GM **693306A1** (account «Fabio Gatti»): GM e giocatore disconnessi.
- I PG `qa0h…` di Playwright sono solo nel profilo `qa` dello scratchpad.

## Riepilogo
13 controlli: 10 OK, 1 OK con riserva (8f: la scelta Splash/Persistent non provata), 3 non provati (8b, 8c, 8d: coperti solo da test). Il KO del primo giro (riga 41) era un errore del mio test. Nessun difetto nuovo di gravità media o alta.
