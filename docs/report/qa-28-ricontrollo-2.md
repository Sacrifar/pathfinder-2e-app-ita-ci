# QA 28, ricontrollo nel browser, blocco 2: aspetto e telefono

- Commit provato: `b10e98d32037d48dd8484a0077f01f0faaaa5012` (`claude/unione-qa28`), ramo del report `claude/ricontrollo-28-2`.
- App locale, Vite sulla porta 5193, senza login. Le viste di sessione usano la sessione finta del repo (`scripts/qa/sessione-finta.mjs`).
- Chromium completo 156 (`channel: 'chromium'`), uno solo. 1440×900 e 375×812 (telefono simulato, tocchi veri), italiano e inglese.
- Ricette: [qa-28-ricette.md](qa-28-ricette.md). Correzioni: [gruppo A](difetti-qa28-a-codex.md), [gruppo B](difetti-qa28-b-codex.md).

**Esito: le 19 righe DIF del primo giro sono OK a schermo. Nessuna DIF grave o media.** Restano un residuo basso tra i fuori lista (R2) e tre rilievi nuovi o preesistenti (R1, R3, R4). Il colore del contorno di fuoco non è stato valutato, come da brief.

## Righe DIF del primo giro

| Riga | Combinazioni | Esito | Cosa ho visto |
|---|---|---|---|
| B1 | 1440 e 375, IT ed EN | OK, con R1 | Casella della pergamena a 375: 333×44 (era alta 40). Guarire, Benedizione, Palla di Fuoco e Colpo Sicuro senza «Rimuovi», Lentezza con. Solo Benedizione mostra «Incantesimo distintivo» |
| B4 | 1440 e 375, IT ed EN | OK | «Testo originale (inglese)» a 375: 317×44 (era alto 18). Pugno +7, 1d4 → +8, 1d4+1. Raduno: CA 17 → 18, Tempra +8, Riflessi e Volontà +10, Fisico 1, Coraggio si spegne |
| B5 | 1440 IT, 375 EN | OK | Pulsanti del tiro rapido a 375: 100×44 (erano alti 41). +8 → +9 e 1d4+1 con la spunta, +9 fisso con l'effetto |
| B12 | 1440 IT, 375 IT | OK | A 1440 la riga resta unica e i nomi lunghi finiscono coi puntini. A 375 e in stampa sono interi. CD 44, attacco +34. Il suggerimento col nome intero c'è nel codice (`SpellRow.tsx:277`), non l'ho fatto comparire |
| B13 | 1440 IT, 1440 EN | OK | Pagina 1: «MOD · PROF · ITEM · ARMOR» sta dentro il riquadro Skills, 106 px (IT uguale). Quattro pagine 794×1119, nessun taglio né eccedenza. CD 20, +10 |
| L1 | 1440 e 375, IT ed EN | OK | 9 → 10 → 15 → 10 → 15: 2/4/4/4/4 voci, massimo 1/1/2/1/2. Tiro rapido a 375 alto 44 |
| L3 | 1440 e 375, IT ed EN | OK | +13/+9/+5, 1d6+4, furtivo 2d6, critico (1d6+2d6+4)×2. Campo CA a 375: 72×44 (era alto 29) |
| L13 | 1440 e 375, IT ed EN | OK | Quattro etichette, tutte alte almeno 44 px; la quarta si legge per intero. Katana con la sola voce breve |
| P14 | 1440 e 375, IT ed EN | OK | «SENZA ADDESTRAMENTO» non si spezza più. Artigianato sparisce togliendo Intelligenza, «Grado massimo al livello 7: Maestro» |
| P16 | 1440 IT, 375 IT; tendina in tutte e quattro | OK | La tendina legge «CAR · Fantasticheria Vagante» per intero, 219 px in 309. L'aumento segue l'attributo scelto e torna |
| P27 | 1440 IT, 375 IT | OK | «Senza addestramento → Addestrato» senza parole spezzate, Inganno addestrato +11 |
| P28 | 1440 IT, 375 IT; collegamento anche in EN | OK | I tre testi sono giusti. «Regole» 76×44, «Rules» 65×44 a 375 |
| S6 | 1440 e 375, IT ed EN | OK | «Completa» intera a 375. Materiali 2 mo, monete 13 → annullato 15 → pagato 11, Torcia raccolta |
| S15 | 1440 e 375, IT ed EN | OK | La runa di potenziamento comincia da «+3 (Liv. 18…». Nelle Resilienti e Rinforzanti il grado si legge sempre. A 375 le voci più lunghe perdono ancora livello e prezzo coi puntini, mai il grado. In EN il +4 mitico è «+4 · Mythic…» |
| S18 | 1440 e 375, IT ed EN | OK | A 1440 «Situazionale: Fiuto (preciso) (solo di notte)» intero, 225 px, Lingue visibile, niente sovrapposizioni. A 375 intero in Profilo · Note |
| S19 | 1440 IT, 375 IT | OK | Pugno +16 → +18, Arco +18. A 375 nessun bersaglio sotto 44 |
| S20 | 1440 IT, 375 IT | OK | Con Intelligenza si accende solo «Danno», ½ 3d6 fuoco; con Destrezza tutto spento. A 375 come sopra |
| S21 | 1440 IT, 375 IT | OK | 1d4 fuoco +1d6 spirituale in riga e in stampa; tolto l'extra i pulsanti si spengono. A 375 come sopra |
| T10 | 375 IT, 375 EN | OK | «+ Condizione» con Spaventato e «+ Effetto»: sei gesti ciascuna, nei due versi e a tre altezze. La finestra resta, nessun ritorno indietro. La X la chiude |

## Gesto verso destra

| Prova | Esito | Cosa ho visto |
|---|---|---|
| 29 classi a 375 IT, più PG con dediche, Mannaro e Fantasma | OK | Da 4 a 9 gesti per finestra, in ogni linguetta. Per il Bardo la finestra è il menu «Meccaniche di classe». Nessuna finestra chiusa, nessun `popstate` |
| Alchimista, Campione, Monaco a 820×1180 | OK | Idem |
| Scorrimento verticale | OK | Il contenuto segue il dito dove c'è da scorrere. Due falsi allarmi del mio script (Animista, tablet) smentiti a mano: scorreva il riquadro interno |
| Strisce orizzontali | OK | Le linguette dell'Alchimista scorrono nei due versi; tirando ancora a destra dall'inizio la finestra resta. I gradi dei riti arrivano fino in fondo (0 → 221), provati solo in quel verso |
| Righello dei PF, 375 IT ed EN | OK | 6644 → 6864 → 6644, finestra aperta |
| Menu laterale e conferma di uscita a 375 | OK | Restano aperti |

**Quanto vale la prova.** Ho ripetuto il gesto con la correzione neutralizzata: la finestra si chiude, quindi il gesto di Chromium funziona davvero. Il controllo è scattato in 11 finestre a 375 e in tutte e tre a 820. Nelle altre a 375 non è scattato nei punti provati: lì il «resta aperta» è vero ma dimostra meno.

## Testata da 1280 a 1920

`H-guerriero-oggetti-con-modalita-L16`, nome «Cavaliere della Grande Torre di Mezzanotte», IT ed EN. Sette larghezze: nessuna sovrapposizione, nessuno scorrimento, Lingue e attributi sempre interi.

| Larghezza | Nome IT / EN (px) | Sensi (px) |
|---|---|---|
| 1280 | 214 / 209, puntini | 250, puntini |
| 1301 | 89 / 83, puntini | 250, puntini |
| 1366 | 141 / 137, puntini | 250, puntini |
| 1440 | 202 / 197, puntini | 250, puntini |
| 1600 | 273 / 268, puntini | 310, puntini |
| 1700 | 305 / 300, puntini | 360, puntini |
| 1920 | 333, intero | 467 IT / 398 EN, interi |

## Fuori lista del primo giro

| Voce | Combinazioni | Esito | Cosa ho visto |
|---|---|---|---|
| Browser dei riti | tutte | OK | A 1440 fondo pieno e gradi in riga; a 375 gradi 44×44 |
| Avviso «Livello N: scelte da fare» | 375 | OK | La finestra scende sotto l'avviso, il titolo resta visibile |
| Impersonare e righe di Inganno | tutte | OK | Nome intero su una riga, distintivo sotto a 375 |
| /join | tutte | OK | Nessuna eccedenza |
| Iniziativa | tutte | OK | «Round 23» accanto al titolo, Svuota e Minimizza separati, conferma leggibile. A 375 nomi lunghi a capo col totale intero |
| Monete ricevute | 1440 IT ed EN, 375 IT ed EN | OK, con R3 | X 44×44 |
| Uscita dall'account | tutte | OK | X 44×44 |
| Editor mostri | tutte | OK | Casella PNG con l'etichetta, «Rimuovi extra» dentro il riquadro |
| Eliminazione del mostro | 1440 e 375 IT | OK | «Eliminare «Orco»? Non si può annullare.» |
| Codice GM e Promemoria | tutte | OK | Segnaposto 143 / 127 px, intero. Collegamento alto 44 a 375 |
| Stampa | 1440 IT ed EN | OK | Quattro pagine. «Robustezza» sospesa con la motivazione intera |
| Catalogo | tutte | OK | A 375 la barra Compra / Aggiungi gratis arriva al fondo, sotto non scorre niente |
| Vendita, quote e Riprova | tutte | **Residuo R2** | Pulsanti a posto, tutti alti 44 a 375. Resta tagliato un testo in italiano |
| Pacchetto personalizzato | tutte | OK | La barra arriva al fondo, non copre campi. «Il nome è obbligatorio» sta nella barra |
| Soffio del Draghetto | tutte | OK | Casella 13×13 in una riga di 329×72 a 375; toccandola si accende e il danno è 4d4 |
| Lancia per Colpo Sicuro della musa | tutte | OK | Il pulsante c'è. La durata coi puntini ha il testo intero nel suggerimento |
| Note dei tiri salvezza | 375 IT ed EN | OK | Il testo comincia a x 23, non tocca più il bordo |
| Sapienza del Comandante | tutte | OK | 8 px tra etichetta e campo |
| Elenco personaggi | 1440 IT ed EN | OK | «1 personaggio salvato», «1 saved character» |
| Lignaggio | 1440 e 375 IT | OK | «Sangue di Drago» |
| Titolo dei dadi | 1440 IT, 375 EN | OK | Uguale alla carta, rune comprese |
| Due scudi uguali | 1440 IT; in 375 EN solo la tendina | OK | «Scudo da imbracciare» elenca le due copie coi PF; scegliendo la seconda imbraccia quella da 7 PF |
| Linguette dei talenti e Regole varianti | 375 IT ed EN | OK | «Dedications» intera (78 px). Chiudi alto 44 |

## Rilievi, per gravità

### R1 (medio-bassa, preesistente): descrizioni che escono dalla carta nella Preparazione giornaliera

375 IT ed EN. `Q12-bardo-composizioni-L20` → Magia → Preparazione giornaliera (finestra del libro, riga B1). Dopo i puntini della terza riga il testo continua e finisce sopra la carta seguente. A 1440 si vede la metà superiore della quarta riga. Era già così negli screenshot del primo giro, dove non era stato segnalato.

Causa probabile: `src/styles/mobile-character-sheet.css:382` mette `max-height: none; overflow: visible` su ogni `.spell-description` nelle finestre e annulla l'`overflow: hidden` che serve al taglio a tre righe di `src/styles/esoteric-polymath.css:209`.

### R2 (bassa, residuo): testo tagliato in Vendita a 375 IT

`O3S3-alchimista-bomba-progetti-L5` → Altro → Equipaggiamento → Vendita → aggiungi l'unico oggetto. La tendina vuota mostra «Nessun oggetto con un Prezzo da vende» e la fine è tagliata senza puntini. Il testo misura 322 px. Prima si leggeva «Nessun oggetto con un Pr», quindi è migliorato. «Aggiungi un oggetto da vendere...» e l'inglese entrano. Basta un testo più corto per `gear.sell.noneSellable` in `src/i18n/it.ts`.

### R3 (bassa, da confermare): l'avviso delle monete può sparire prima di essere letto

- 375 IT: l'avviso è comparso mentre la scheda diceva ancora «Caricamento…». Gli 8 secondi partono subito, quindi su un telefono lento può chiudersi prima che la scheda si veda.
- 1440 EN: una volta è sparito dopo 0,2 secondi. Le monete sono arrivate comunque (15 → 17 mo e 5 ma).
- Ipotesi dalla lettura di `src/components/desktop/SessionQueue.tsx`: ogni evento `pf2e-session` crea un nuovo oggetto `active` e l'effetto dei doni riparte con `setGiftNotices([])`. Visto solo con la sessione finta: può dipendere da quella.

### R4 (bassa): nome corto appena sopra i 1300 px

Con sensi e nome lunghi, a 1301 il nome scende a 89 px IT e 83 px EN («Cavalier…»), mentre a 1280 ne ha 214 e 209. Il report di correzione dichiarava 126 e 121. Il suggerimento col nome intero c'è.

## Altre note, non indagate

- A 375 il browser aperto da Rituali si intitola «Browser incantesimi» / «Spell Browser»; a 1440 «Browser riti».
- A 375, Creazione: il titolo «Progetti di creazione» e «+ Nuovo progetto» sono a filo del bordo del pannello.
- Tavolo GM a 375: nella riga con una condizione la barra dei PF è larga 48 px e «PF non impostati» si riduce a «PF PF».
- A 820, finestra del Monaco, Posizioni: le carte sono bianche e grigie dentro una finestra scura.
- Strumenti: la sessione finta non restituisce `rejectedIds` e la console segna «Cloud background sync error» (`AuthContext.tsx:122`). È l'unico errore di console visto, solo in quelle viste.

## Non verificato

- Telefono vero e gesto di sistema: solo Chromium con tocchi simulati.
- P28: il testo inglese dei tre talenti.
- S15: l'elenco aperto della tendina, disegnato dal sistema.
- Mouse a 1440 per il gesto, e i tablet 768, 1024 e 1180: il brief chiedeva 375 e 820.
- Monete e uscita con una sessione vera.
