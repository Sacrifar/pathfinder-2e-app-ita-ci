# QA 28 B · Scheda, telefono, sessione e stampa

## Esito

Correzioni locali sul ramo `claude/codex-qa28-b`, senza commit, push o PR. Registro B1131–B1171. La chiusura involontaria col gesto resta un caso intermittente, vedi punto 2. Nessun intervento sui file del gruppo comportamento o sui dati.

## File e comportamento

- `src/styles/desktop.css`, `components.css` e `mobile-character-sheet.css` governano testata, riti, dadi, bersagli, azioni, finestre e barra dei pacchetti. `mobile-item-browsers.css` regola il dettaglio del catalogo. Il vincolo sui gesti riguarda le superfici verticali, non i filtri di grado che scorrono di lato. Il gestore Indietro è invariato.
- `SpellRow.tsx` separa il nome dalle icone. `spells/SpellDuration.tsx` mostra la durata localizzata già usata nella cella e la espone in `title` e `aria-label`.
- Altri lettori controllati: `InnateSpellsTab.tsx` e `StaffSection.tsx` usano la stessa cella. Nei riti la colonna indica il tempo di lancio. Le etichette delle carte su telefono restano in `data-label`.
- `ArmorOptionsModal.tsx`, `ShieldOptionsModal.tsx` e `CharacterChoiceModal.tsx` rendono distinguibili le opzioni chiuse. Valori e prezzi sono invariati. `CraftingPanel.tsx` e `VariantRulesPanel.tsx` identificano gli elementi da non comprimere. `skill-increase.css`, `plan-choice-modal.css`, `custom-pet-editor.css` e `print-sheet.css` correggono gli spazi locali.
- `GMSessionPage.tsx`, `GMMonsterEditor.tsx`, `SheetInitiativePanel.tsx`, `SessionQueue.tsx` e `useLogoutConfirm.tsx` espongono classi per i comandi già presenti. Stili in `gm-session.css`, `gm-monsters.css`, `gm-cheat-sheet.css`, `sheet-initiative.css` e nei CSS comuni. Nessun cambio a salvataggio, turni o invio delle quote.

## Misure CSS

Letto docs/CSS-MAPPA.md prima delle modifiche. I selettori comuni restano nei fogli della scheda e dei componenti, le eccezioni locali nei fogli indicati sopra. Aggiornata la mappa per nomi e gesti.

Chromium Playwright su localhost porta 5196. Fotografie e log in `scratchpad/qa-codex/fix28/`. Prefissi `pre` e `base` per il prima, `post`, `final` e `runeok` per il dopo. Per ripetere una prova sulla base, Vite ha letto i sorgenti di HEAD in memoria, senza cambiare checkout. Suffissi a/b per 1440×900 IT/EN, c/d per 375×812 IT/EN con touch. Dimensioni arrotondate in px da getBoundingClientRect, intervalli di testo e scrollWidth. Dati IT salvo indicazione. «=» indica che non cambia. Per i casi solo telefono o solo desktop è indicata anche l'altra vista.

| Punto e prova | 1440 prima → dopo | 375 prima → dopo |
|---|---|---|
| 1 · buio, Sensi e Lingue | IT fine Sensi x849 → 725, Lingue 0 → 80, FOR x829. EN 831 → 719, Lingue 0 → 80, STR x823. «Solo di notte» intero, 211 in 250, anche con il solo Fiuto di B1061 | Testata distinta larga 375 = |
| 2 · swipe, Condizioni ed Effetti | Mouse e tastiera invariati | Dettaglio 351×137 =, touch-action da auto a pan-y pinch-zoom. Tre trascinamenti verso destra per finestra e lingua, 0 chiusure su 12 prima e 0 su 12 dopo. Il QA aveva sia 12 su 12 sia 0 su 24. Scorrimento verticale +113 in entrambe, Indietro chiude una finestra per volta. Filtri di grado EN da scrollLeft 0 a 206 in 351 su 572 |
| 3 · tiro, d4–d20 e soglia | Dadi 119×41 =, CA 72×29 = | Sei dadi 100×41 → 100×44, CA 72×29 → 72×44. CD su Tempra 72×44, stesso input di RollOutcome |
| 3 · gittata e Colpo Arcano | 217×45 e 832×36 = | Gittata 217×45 = in questa prova, 43 nel QA su un altro PG. Minimo 44. Colpo Arcano 277×40 → 277×44 |
| 3 · spell, ladro, dedica | Riepilogo 540×18, azioni 636×28 e link Regole 49×21 invariati | Testo originale 317×18 → 317×44, azioni 313×28–38 → 313×44, Regole 73×36 → 73×44. Nessuna decisione a favore dei 36 |
| 3 · gm, editor | Browser contenuti 170×18 =, PNG 248×22 = | Link IT su due frammenti alti in totale 38 → 170×44. Etichetta PNG 137×43 → 137×65, spunta 8×13 → 13×13 |
| 4 · tiro, cancella tutti | 796×26 → 796×47 | 355×47 = |
| 5 · long, nomi | Colonna 220 =. Tre testi da 253, 225 e 222. Prima taglio netto, ora ellissi sul testo, icone separate | Carte, il primo nome entra in 277 senza ellissi |
| 5 · spell, Colpo Sicuro | Durata IT 138 in 100, EN 134 in 100. Da nessun titolo a titolo e nome accessibile col valore intero | 161×31, stessi attributi e testo localizzato |
| 6 · sospeso, pagina 1 | MOD · PROF · ITEM · ARMOR 120 → 101 in 106, IT 108 → 92 | Stessa pagina di stampa larga 794, stessi risultati |
| 7 · rune, grade | Potenziamento 285 =, da nome prima del bonus a +1…+4 in testa. Resiliente 285 → 471 e Rinforzante 315 → 471 | Campi circa 313 =. Verificate le 14 opzioni IT, da 20 a 204 di testo distintivo. +4, Mitico e Suprema visibili a tendina chiusa. Prezzo e statistiche in coda possono ancora risultare troncati |
| 8 · craft, prof | Completa 75×26 =. Senza addestramento 115×56 → 130×41 | Completa 75×26 = nel mio giro. Il QA aveva «Complet / a», ora la parola non può andare a capo. Grado 130×41 = |
| 9 · psi | Campo 491×49 =, attributo spostato in testa | 346×49 =. «Fantasticheria Vagante (Attributo chiave…» → «CAR · Fantasticheria Vagante», etichetta sopra il campo |
| 10 · pack | Barra 858×48 =. Margine destro del compagno 0 → 16 | Fondo della barra da y744 a 812. Salva compagno da 0 a 16 dal bordo come negli altri editor |
| 11 · gm, editor, dedica EN | Encounters 112×32, Remove extra 103×44, Dedications 149×36 invariati | Larghezze 77 → 96, 59 → 103 e 65 → 74, testi da 76, 91 e 64 |
| 11b · join | Pagina 1440 = | Pagina IT 487 → 375, EN 498 → 375 (510 nel QA). Cambio ruolo IT 436×44 → 281×56 |
| 11b · init | Pannello largo 300, scrollWidth 305 → 298 per 298 interni, anche in conferma | Titolo alto 56 → 19, Round 39 → 23. Sovrapposizione di 29 → 0 fra Svuota e Minimizza, anche in conferma. Totale 17 da 9×48 a 17×24 |
| 11b · gm, codice | Campo 220×42 =, segnaposto IT 242 → 143 in 194 utili | 267×44 =, IT 242 → 143 ed EN 127 in 241. Solo segnaposto ridotto, codice invariato |
| 11b · sale, retry | Vendi da 40×39 a 72×39, 16 per lato. Riprova 54×39 → 86×39 | Quote e destinatario da 40 a 44 di altezza. Riprova 62×44 → 78×44 |
| 11b · coin, logout | Uscita 27×32 → 44×44. Avviso EN 44×44 dopo, prima non catturato a questa larghezza | Monete IT 16×21 → 44×44 (16×19 nel QA). Uscita 25×32 → 44×44 |
| 12 · riti, prima verifica | Finestra 1000×720 trasparente → fondo #1a1a1a. Gradi 46×350 → 406×32, lista con dettaglio 16 → 491, altezza 219 → 535 | Browser distinto 375×812 = |
| 13 · soffio | 13×13 = | 5×13 → 13×13 in etichetta 329×72, tocco verificato |
| 14 · fuoco e spell | Contorno di 2 su #1a1a1a da 1,74 a 6,29 di contrasto. Titolo su #0f172a da 1,78 a 6,45 | Stessi fondi e colori. Il bordo da 3 delle schede di classe era già chiaro. Cambia il rosso scuro #8b0000 in #f87171 per il contorno ordinario e il titolo |
| 15 · scelta, notes | Domare 75×38 → 482×38. Stato mobile assente | Domare 75×44 → 359×44, voce a tutta larghezza. Privilegi da x11 a x23 nel riquadro largo 355 |
| 16 · lore, avviso | Campo da x664 a contatto con l'etichetta a 8 sotto, larghezza 217 → 491. Avviso finisce a y43, titolo y395 = | Campo da 2 a 7 sotto, larghezza 217 → 346. Avviso fino a y43, titolo IT y12 → 80, EN y15 → 83. Lo spazio si libera alla scomparsa dell'avviso |
| 17 · catalog, sale | Comandi nel flusso 417×37 =, tendina su riga ampia | Fondo azioni y802 → 812, nessuna fessura sul testo. Vendita IT 248 → 355, EN 277 → 355. Visibili sia «Aggiungi» sia «Nessun oggetto…» dopo aver aggiunto l’unico oggetto |
| 17 · sospeso, pagina 2 | Robustezza e motivazione 333 → 311 in 328, EN 311 → 290. Quattro pagine alte 1119 senza eccedenze | Stessa stampa, riga alta 11 = |
| 18 · sensi | Oggetti QA 63 → 83 su 83 richiesti, Lingue 38 → 80. Per l'elenco di 431 restano i puntini con testo completo al passaggio | Testata distinta larga 375 = |
| 19 · regole | Chiudi 89×39 = | IT 74 → 89, EN 79 → 82, altezza 44 =. Nessuna lettera mancante nello scatto iniziale, mancavano 15 di spazio interno a destra in IT |

## Da ricontrollare nel browser

- In entrambe le lingue, aprire O3S3 chierico L13 → Riti → primo rito, H guerriero L16 → testata e QFA-01 con Fiuto condizionale e il nome «Cavaliere della Grande Torre di Mezzanotte». Scendere e risalire di livello. Su DCP10 provare sul lupo Spaventato ed Effetti con dita e Indietro, poi la striscia dei gradi nei riti.
- Q19b → arco corto → tiro e soglia, poi aumento abilità. Q29 → azioni di Inganno, classe con Tab fino a Chiudi e Regole varianti. Q22g → Azioni → Inspira, Espira! O3S3 guerriero → Difesa → rune. O3S3 alchimista → progetti e catalogo.
- Q12 con i tre nomi lunghi del QA Bardo D2 e Captivator Dedication → primo trucchetto. LV4 → Colpo Sicuro, effetti, livello 5 e subito classe, poi stampa con Robustezza da un background assente. QFA-10 → Stato. Q21d → quarta mente. N259 → seconda Sapienza del Comandante. QLV-16 → talento di classe di livello 20.
- Menu → pacchetto → nuovo compagno e nuovo talento. Con sessione finta aprire /join, pannello GM → Sessione, ricerca ed editor mostri → attacco con danno extra. Con Q29 provare iniziativa, conferma senza svuotare e totale 17 accanto a un nome lungo. Con O3S3 alchimista aprire Vendita, aggiungere un oggetto e scegliere la cassa comune. Controllare anche dono di monete e conferma di uscita.

## Test visti rossi prima del fix

Prima delle modifiche 4 rossi e 8 verdi in 22,72 s. In `src/styles/qa28.css.test.ts` sono falliti «il browser dei riti ha un fondo e dispone i gradi in riga», «il pulsante di cancellazione non si comprime nella colonna dei dadi» e «sul telefono tiri rapidi, gittata e soglia del tiro hanno 44 px». In `SpellRow.focusRank.test.tsx` è fallito «QA 28: nome separato dalle icone e durata completa anche nel suggerimento e nel nome accessibile». Per il resto prove Playwright perché jsdom non calcola ingombri, scorrimento e stampa.

## Comandi eseguiti

- `node <scratchpad>/qa-codex/fix28/run.mjs` dal worktree con Vite locale aperto e chiuso dallo script. Prove sul DOM e con eventi touch di Chromium, senza login. Il modulo `scripts/qa/sessione-finta.mjs` è stato esteso in memoria per simulare l'arrivo delle monete.
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e limite di 330 s. Primo giro di 197,95 s su stili, componenti, pagine, stampa e registro. Passati 960 test in 81 file, un file di Vendita non caricato per la dipendenza mancante `fast-check`. Il download temporaneo è stato bloccato. Ripetizione con `fix28/fc.mjs`, API Vitest e alias in sola lettura a `../doppio-1-codex/node_modules/fast-check` della versione 5.0.1 prevista dal lockfile. In 95,88 s verdi i 37 test di `GearSellSection.divisa.dom.test.tsx` e i 181 test nei 36 file di `src/styles/`. In totale 997 test distinti verdi in 82 file.
- `check:delegato --no-tsc --allow …` sui 31 file, limite 330 s, verde. Avviato con Node e un adattatore nello scratchpad per applicare ai sottocomandi Vitest i due vincoli del brief. ESLint verde sui 16 file TS/TSX, fixture e 23 file vicini verdi. Avvisi su tre righe con stile inline preesistente e sul selettore comune dei gesti, che resta nel foglio delle finestre perché riguarda anche gli altri pannelli.
- `tsc --project fix28/tsconfig.json` sui 16 file con le dichiarazioni del progetto. Con lib ES2020 dieci errori nelle dipendenze su replaceAll, Object.hasOwn e secondo argomento di Error, nessuno nei file modificati. Ripetuto con `--lib es2022,dom,dom.iterable`, zero errori. Nessun cambio al tsconfig del repo.
- `git diff --check` verde. Vitest, Playwright, tsc e check eseguiti in sequenza.
- test:guardie: non eseguito il giro generale pre-PR. In questo incarico solo test pertinenti e guardie CSS, niente suite completa, build, audit o tsc -b locali.

## Checklist

1. Sì, osservati i quattro test rossi.
2. Sì, testi IT e EN esistenti.
3. Sì, controllate le opzioni in italiano.
4. N.a., nessun rilevatore di ID.
5. N.a. per soglie, saliscendi provato per la testata.
6. N.a., pannello situazionale invariato.
7. N.a., nessuna scrittura di valori derivati.
8. Sì, entrambe le larghezze e lingue.
9. N.a., nessuna applicazione di effetti.
10. Sì, misure e limiti distinti dalle segnalazioni iniziali.
11. N.a., nessuna regola di gioco.
12. Sì, riesaminati anche conferma, nome corto, stato inattivo e falsi positivi. Il primo tentativo sulla runa Resiliente usava una colonna flex e trasformava i 170 px di larghezza dell’etichetta in altezza. Passaggio a una griglia e nuova verifica nelle quattro combinazioni. Riga desktop da 215 a 65 px.
13. N.a., nessuna estensione di regole.
14. Test mirati dei componenti e dei CSS, dettagli sopra.
15. Sì, durata, nome, carte e colonne verificati anche nei lettori comuni.
16. Sì, nessun cambio a chiavi React, identificatori persistenti o traduzioni.

## Non verificato

Dispositivi fisici, Safari, lettori di schermo e stampa su carta. Controllati gli attributi nel DOM e il layout di stampa Chromium. Nessuna sessione reale. Il caso intermittente va riprovato sul dispositivo che lo manifesta. Una nota di inattività con un nome molto più lungo di Robustezza potrebbe ancora eccedere la singola riga di stampa.

## Decisioni richieste

Nessuna.

## Candidato strumento

Aggiungere al kit una prova con gesto touch su dettaglio, lista e filtri orizzontali, registrando insieme popstate, scrollTop e scrollLeft.
