# QA ondata 3, giro 2, gruppo G: ricette dei report dei fix, senza login

- Base: `lavoro/migliorie-6` a `7c1d698b2` (worktree `beautiful-bhaskara-252b2c`, `npm run generate:pf2e-data` dopo l'allineamento).
- Server: `npx vite --port 5245 --strictPort` (pagina normale, nessun login, nessuna sessione salvata).
- Browser: Playwright 1.64.1 (Chromium 1248, headless) con il kit `scripts/qa/lib.mjs`. Larghezze: 1440×900 e 375×812 con tocco.
- Fixture: aperte come dice la «Regola unica» di `ricette-qa-ondata3.md`, punto 2: `seed()` più `sheet()` (`openFixture(..., { relevel: false })`), senza il giro − / +. Ogni altro stato è stato creato dalla UI.
- Fonti delle righe: «Da ricontrollare nel browser» di `fix-qa-ondata3.md` (tutte tranne la riga 2, parte a due dispositivi), `fix-va6-vc5.md`, `fix-st2.md` e `fix-audit-o3.md`. In tutto sono 23 righe; il tetto è 20, quindi qui ci sono le prime 20. Le 3 rimaste sono elencate in fondo.
- Screenshot e log: nella cartella QA della sessione (scratchpad); i nomi dei file sono quelli citati nelle righe.

Legenda: OK = atteso uguale all'osservato. DIF = atteso diverso, con testo esatto. NP = non provato, con motivo. «Ricetta errata» = la ricetta è sbagliata, non l'app.

## fix-qa-ondata3.md

### 1. DIF-2, carta del dardo (`Q20b-surki-ostilli-L6`, italiano), 1440 e 375
- **Esito: DIF bassa sul sottopunto «formula» della finestra dei dadi; tutto il resto è OK.** C'è anche una nota sul nome nella ricetta.
- Passi: scheda → Azioni → carta sotto la riga; i tre tasti; clic sulla riga dell'azione; Effetti situazionali → «Scelte giornaliere» → menu → «Tagliente»; carta, tiro e dettaglio; livello da 6 a 10 (1440: 4 clic sul «+» della barra in alto, `title`/`aria-label` «Sali di livello»; 375: «Creazione» → «Aumenta: Livello» 4 volte); carta e tiro.
- Riferimento: quello della ricetta (fixture `Q20b`, CD 22).
- Osservato a **1440 e 375** (uguale):
  - carta: titolo «Sputare la Magia Ambientale», riga «2d6 Perforante · gittata 9 m · TS Riflessi base CD 22»: **OK**;
  - «Danno (TS fallito) (2d6)»: titolo della finestra «Sputare la Magia Ambientale — Danno (TS fallito)», due d6 sul tavolo (screenshot `r1-dadi-fail-1440.png`: 6 + 3 = totale 9). **DIF bassa:** la finestra non mostra formula né tipo di danno. Non c'è il testo «2d6», nessuna icona o `aria-label` di tipo «perforante» dentro `.dice-box-panel`; ci sono solo titolo, «Totale» e orario. L'atteso dice «formula 2d6 perforante».
  - «Fallimento critico (doppio) (2d6 ×2)»: finestra «… — Fallimento critico (doppio)», riga «(2d6) ×2 = 20» (un altro giro: «(2d6) ×2 = 14»): **OK**;
  - «Successo (dimezzato)»: dadi 5 + 2 = 7, «Totale 3» (`r1-dadi-half-1440.png`): **OK**, dimezzato per difetto;
  - dettaglio aperto dalla riga della linguetta Azioni (`.action-card .action-name`): «Frequenza una volta per round Effetto Il tuo ostilli lampeggia di rosso mentre rigurgita un dardo di magia contro un bersaglio entro 9 m. Questo dardo magico infligge 2d6 danni perforanti (Tiro Salvezza Riflessi base contro la più alta tra la tua CD di classe o la CD dell'incantesimo). Questi danni aumentano di 1d6 al 6° livello e ogni 4 livelli successivi.» più «Tratti: Concentrazione Magico»: **OK** (identico all'atteso, nessun «un quarto di»);
  - scelte giornaliere: a 1440 il riquadro «Effetti situazionali» è aperto di partenza (`aria-expanded=true`) e sta sopra le linguette (in alto a 156 px, le linguette a 434 px). A 375 sta nella linguetta «Difesa». Gruppo «Scelte giornaliere», menu «— nessuna —, Contundente, Perforante, Tagliente»: **OK**. **Ricetta errata (solo il nome):** la riga si chiama «Mutazione Versatile», non «Versatile Mutation». Nell'interfaccia italiana è giusto così.
  - dopo «Tagliente»: carta «2d6 Tagliente · gittata 9 m · TS Riflessi base CD 22», dettaglio «…infligge 2d6 danni taglienti (Tiro Salvezza Riflessi base…)»: **OK**. Il tipo «tagliente» del tiro non si può leggere nella finestra, per la stessa DIF di sopra.
  - livello 10: carta «3d6 Tagliente · gittata 9 m · TS Riflessi base CD 26», tasti «Danno (TS fallito) (3d6)» e «Fallimento critico (doppio) (3d6 ×2)», tiro fatto: **OK**.
- Screenshot: `r1-dadi-fail-1440.png`, `r1-dadi-crit-1440.png`, `r1-dadi-half-1440.png`, `r1-carta10-1440.png`, `r1-carta10-375.png`.
- File sospetto (DIF bassa): n.d.
- Gravità: bassa (la DIF della finestra dei dadi).
- **Fuori lista, collegata:** a 1440 la stessa azione compare anche nel piano dei livelli a sinistra (`.level-sidebar-new` → `.choice-card` «Sputare la Magia Ambientale», con l'icona dell'azione). Il clic lì apre un dettaglio con la formula a parole e senza tratti: «…Questo dardo magico infligge (1 + un quarto di (il tuo livello - 2) (arrotondato per difetto))d6 danni perforanti (tiro salvezza di Riflessi contro la più alta tra la tua CD di classe o la CD dell'incantesimo)…». Screenshot: `r1-dettaglio-1440.png` e `r1-riga-choice-1440.png`. È la strada del testo italiano senza `actionWithLevelDamage` (l'ipotesi non è verificata sul codice del piano dei livelli).

### 2. DIF-1, etichetta in finestra, parte dell'archivio (`/gm/monsters?tab=archive`, senza sessione), 1440
- **Esito: OK.**
- Passi: campo «Cerca» → «anguilla elettrica» → riga «Anguilla Elettrica» → nello statblock il primo tasto «+6» (`aria-label` «Tira colpire: 1° attacco +6») premuto due volte, per avere anche la cronologia. Poi la lingua: in home il pulsante «Italiano» la passa a inglese (nella pagina del GM non c'è un selettore). Di nuovo `/gm/monsters?tab=archive` → «electric eel» → stesso tasto («Roll attack: 1st attack +6») premuto due volte.
- Riferimento: quello della ricetta.
- Osservato: titolo della finestra «Anguilla Elettrica: Fauci - Tira colpire (1° attacco)» e riga di «Tiri recenti» uguale; in inglese titolo «Electric Eel: Jaws - Roll attack (1st attack)» e riga di «Recent rolls» uguale. Il nome «Fauci»/«Jaws» nel titolo conferma che il primo tasto è il Colpo «Fauci».
- Screenshot: `r2-finestra-it.png`, `r2-finestra-en.png`.
- La parte a due dispositivi (registro del giocatore) non è di questo QA: la fa il QA con login.

### 3. FL-3, avvisi della Difficoltà con il nome mostrato
- **Esito: NP.** Senza login il passo è impossibile.
- Passi: `/gm/monsters` → «Tavolo di Gioco & Combattimento». La pagina mostra «Avvia una sessione remota per connettere i tuoi giocatori…» e solo il pulsante «Accedi con Google». Non c'è «Crea sessione» (cercato per ruolo e nome: 0 elementi), quindi non si arriva al tracciato né alla striscia «Difficoltà».
- Screenshot: `r3-sessione-1440.png`.
- Da fare nel QA con login (5181).

### 4. FL-4, nomi italiani sulle righe delle bombe (`Q17a-alchimista-bombe-L12`, italiano), 1440
- **Esito: OK.** Nota **«ricetta errata» sul percorso**: le bombe non si aggiungono da «Inventario → aggiungi».
- Passi: Equipaggiamento → «+ Aggiungi equip.» → cerca «Alchimista» e «Fuoco»: nessun risultato (il browser dell'equipaggiamento non elenca le bombe). Percorso usato: Armi → «+ Aggiungi arma» → cerca «Fuoco» → «Fuoco dell'Alchimista (Inferiore)» → «Aggiungi gratis». Poi carta del Colpo, tasto dell'attacco, finestra dei dadi. Stessa cosa con «Fiala» → «Fiala di Acido (Inferiore)».
- Riferimento: quello della ricetta.
- Osservato, uguale sulla carta e nella finestra dei dadi:
  - «Danno persistente 1 - Fuoco dell'Alchimista (Inferiore): persistente», «Danno persistente critico (×2) (1) ×2 - Fuoco dell'Alchimista (Inferiore): persistente», «Danno persistente triplo (×3) (1) ×3 - Fuoco dell'Alchimista (Inferiore): persistente», «Danno da schizzo 1 - Fuoco dell'Alchimista (Inferiore): schizzo»;
  - per l'acido: «Danno persistente 1d6 - Fiala di Acido (Inferiore): persistente», con critico e triplo allo stesso modo, e «Danno da schizzo 1 - Fiala di Acido (Inferiore): schizzo»;
  - «Alchemist» e «Acid Flask» non compaiono in nessun punto: né nel testo della pagina né negli `aria-label`/`title`.
- Screenshot: `r4-carta-fuoco.png`, `r4-finestra-fuoco.png`, `r4-carta-acido.png`, `r4-finestra-acido.png`.

### 5. FL-5, Shade (Astral Plane) (`/gm/monsters?tab=archive`, italiano), 1440
- **Esito: OK.**
- Passi: cerca «shade» → «Shade (Astral Plane)» → sezione «Abilità e linguaggi» aperta col suo pulsante.
- Osservato:
  - «Abilità e bonus: Atletica +7, Conoscenza (Piano Astrale) +7»;
  - capacità «Incarnazione Planare - Piano Astrale (Gli Slegati) · Passiva», testo da «Tutti gli shade sono formati dalla natura del piano in cui si manifestano e la personificano…» fino a «…Capacità aggiuntiva Velocità di volo 6 m Mischia 1 pugno +7, Danno 1d8+2 contundente». Nessuna parola inglese nella capacità.
- Screenshot: `r5-shade-1440.png`.
- **Fuori lista:** (a) nello stesso statblock «Linguaggi: (any one spoken in life (such as common))» è in inglese; (b) nell'elenco restano inglesi «Shade (Astral Plane)», «(Creation's Forge)», «(Ethereal Plane)», «(Dead Vault)», «(Plane of Air)»… mentre «Shade (Elisio)», «(Cielo)», «(Ossario)», «(Oltretomba)» sono tradotti. Il report del fix dice che i nomi degli altri Shade non sono stati toccati.

### 6. FL-1, pulsanti degli editor del Pacchetto personalizzato, 375 (e 1440)
- **Esito: OK a 375.** A 1440 valori registrati, senza esito: la ricetta dice «come prima» senza un numero.
- Passi: Home → «Pacchetto personalizzato» → «+ Arma personalizzata», poi «+ Armatura personalizzata» e «+ Scudo personalizzato»; ogni volta scorrimento in fondo al modulo, misure con `getBoundingClientRect()`, poi «Annulla».
- Osservato a **375** (uguale nei tre editor): «Annulla» 78×44, «Salva» 63×44, «Aggiungi effetto» (`.cpm-add-effect`) 143×48. Il blocco effetti c'è in tutti e tre gli editor. `scrollWidth` = `clientWidth` = 375 per la pagina e 333 = 333 per il modale: nessuno sbordamento.
- A **1440**: «Annulla» 78×30, «Salva» 63×30, «Aggiungi effetto» 143×48; nessuno sbordamento (1440 = 1440).
- Screenshot: `r6-Arma-375.png`, `r6-Armatura-375.png`, `r6-Scudo-375.png`, più gli stessi a 1440.

### 7. FL-2, testata del GM a 375
- **Esito: NP.** Senza login il passo è impossibile.
- Motivo: la ricetta chiede una sessione attiva («come riga 2, passo (a)», cioè «Crea sessione»). Senza login, a 375 come a 1440, la pagina del GM ha solo «Accedi con Google» (vedi riga 3), quindi non si vedono la testata con il codice né i pulsanti di copia.
- Da fare nel QA con login.
- Controllato anche a 375: nella vista «Sessione» la pagina ha solo «Accedi con Google» (`r3-sessione-375.png`).

## fix-va6-vc5.md

### 8. R-VA6a, Mago, avviso non bloccante (`O3S4-mago-favore-L6`), 1440 e 375
- **Esito: OK.**
- Passi: 1440 → piano dei livelli, sezione «Livello 6», riga «Talento di classe» («Non selezionato»). 375 → «Creazione» → «Livello 6» → stessa riga. Poi «Cerca…» = «Favore», lettura della riga «Favore del Signifer dei Cavalieri Infernali», clic e lettura del dettaglio, infine «Annulla».
- Osservato (uguale alle due larghezze):
  - riga «Favore del Signifer dei Cavalieri Infernali Liv. 6 Classe», senza «Manca:» e senza la classe `prereq-unmet`;
  - dettaglio: «Prerequisiti: Dedizione del Cavaliere Infernale; aver superato la Prova dei Cavalieri Infernali; addestrato in Corazza dei Cavalieri Infernali; Hai un privilegio di classe da incantatore.» e sotto, in arancione con l'icona ⚠, «Non verificabile in automatico, controlla tu: aver superato la Prova dei Cavalieri Infernali»;
  - «Seleziona» attivo.
- Nota: l'avviso con l'icona sta nel **dettaglio**, non sulla riga dell'elenco. È l'unico punto in cui il codice lo disegna (`FeatBrowser.tsx:991-998`), quindi la ricetta va letta così.
- Screenshot: `va-O3S4-mago-favore-L-L6-Favore_del_S-1440-dettaglio.png`, più lo stesso a 375.

### 9. R-VA6b, Guerriero (`O3S4-guerriero-favore-L6`), 1440 e 375
- **Esito: OK.**
- Passi: gli stessi di R-VA6a.
- Osservato: riga «Favore del Signifer dei Cavalieri Infernali Liv. 6 Classe **Manca: Hai un privilegio di classe da incantatore.**» (classe `prereq-unmet`, `title` «Prerequisiti mancanti»); nel dettaglio «Prerequisiti mancanti: Hai un privilegio di classe da incantatore.»; «Seleziona» disabilitato.

### 10. R-VA6c, sblocco Trucchetto Adattato (`O3S4-mago-favore-L6`, contrasto `O3S4-guerriero-favore-L6`), 1440 e 375
- **Esito: OK.**
- Passi: «Livello 1» (375: «Creazione» → «Livello 1») → «Talento di stirpe» → cerca «Trucchetto» → riga e dettaglio → «Annulla». Lo stesso con il guerriero.
- Osservato:
  - **Mago**, alle due larghezze: riga «Trucchetto Adattato Liv. 1 Stirpe» senza «Manca:»; dettaglio «Prerequisiti: privilegio di classe da incantatore», nessun «Prerequisiti mancanti»; «Seleziona» attivo.
  - **Guerriero**, alle due larghezze: riga «Trucchetto Adattato Liv. 1 Stirpe **Manca: privilegio di classe da incantatore**», tutto minuscolo e senza punto, come dice la ricetta; dettaglio «Prerequisiti mancanti: privilegio di classe da incantatore»; «Seleziona» disabilitato.

### 11. R-VA6d, sblocco Colpi Stordenti (`Q25-monaco-dinamo-L10`), 1440 e 375
- **Esito: OK.**
- Passi: «Livello 4» (375: «Creazione» → «Livello 4») → «Talento di classe» → cerca «Colpi Stordenti».
- Osservato: riga «Colpi Stordenti Liv. 2 Classe» senza «Manca:»; dettaglio «Prerequisiti: Raffica di Colpi», nessun «Prerequisiti mancanti»; «Seleziona» attivo.
- **Fuori lista (testo):** nello stesso dettaglio il privilegio è chiamato in due modi. Nei prerequisiti è «Raffica di Colpi», nella descrizione «Il potere concentrato della tua **Pioggia di Colpi** minaccia…» e poi di nuovo «…della tua Raffica di Colpi».

### 12. R-VC5, Occhio Tagliente (`O3S4-mago-un-tiro-L5`, riferimento CA 21), 1440 e 375
- **Esito: OK.**
- Passi: 1440 → «+Bonus»; 375 → linguetta «Difesa» → «Aggiungi bonus personalizzato» (il pulsante sta in quella linguetta, la ricetta non lo dice). Poi linguetta «Effetti» → «Cerca effetti» = «Occhio» → «Occhio Tagliente» → menu «Scegli» → «CA» → «Attiva».
- Osservato:
  - menu «Scegli» con le opzioni esattamente «CA», «Tempra», «Riflessi», «Volontà» (valori interni `ac`, `fortitude`, `reflex`, `will`, mai il testo «ac»);
  - dopo «Attiva» il modale si chiude e la CA passa da **21 a 23**: in testata a 1440, nella linguetta «Difesa» (`.mobile-ac`) a 375;
  - inglese (1440): pulsante «IT» della barra in alto (`title` «Passa a Inglese») → «+Bonus» → «Effects» → «Cutting Eye» → opzioni «AC», «Fortitude», «Reflex», «Will»; la testata dice «23 AC».
- Screenshot: `vc5-menu-1440.png`, `vc5-dopo-1440.png`, `vc5-menu-375.png`, `vc5-dopo-375.png`, `vc5-menu-en.png`.

## fix-st2.md (passi 1-8, a 1440; il passo 10, cioè i 375, è tra le righe rimaste)

Il testo dei danni è letto dalla carta del Colpo, con l'icona del tipo sostituita dal suo `aria-label`/`title` (scritto qui tra graffe nel dato grezzo, sotto in chiaro).

### 13. ST2 passo 1, riga «Ricongiungersi in Volo» (`O3S2-esemplare-spunte-L12`)
- **Esito: OK.**
- Osservato in italiano: «Ricongiungersi in Volo» spenta, testo «I Colpi con l'arma dell'ikon prendono i dadi extra o la penalità di questa azione (Uccelli Accoppiati in Volo)».
- Inglese (pulsante «IT» della barra in alto): «Rejoin in Flight» off, «Strikes of the ikon's weapon take the extra dice or penalty of this action (Mated Birds in Paired Flight)».
- **Fuori lista:** nello stesso pannello, gruppo «Modificatori opzionali per un tiro», c'è la riga «+2 Stato – CA (exemplar-ikon-immanence; solo se: Against ranged attacks)». Nell'interfaccia italiana mostra lo slug grezzo e una condizione in inglese; in inglese è «+2 Status – AC (exemplar-ikon-immanence; only if: Against ranged attacks)».

### 14. ST2 passo 2, Giavellotto con «Ricongiungersi in Volo»
- **Esito: OK.**
- Osservato:
  - Giavellotto «1d8+5 perforante +2 spirituale»; acceso «1d8+5 perforante +2 spirituale +1d8 perforante»;
  - Spada Lunga sempre «1d8+9 tagliente +2 spirituale»;
  - spento: torna «1d8+5 perforante +2 spirituale».
- Screenshot: `st1-acceso-1440.png`.

### 15. ST2 passo 3, tre righe spente (`O3S2-esemplare-trascendenza-L18`)
- **Esito: OK.**
- Osservato: «Bruciare Fuori dal Tempo», «Fratturare le Montagne», «Il Cielo Porta una Fine», tutte spente (più «Allievo del Canone»). Nessuna riga «Colpo dello Spirito Fluente».

### 16. ST2 passo 4, «Fratturare le Montagne» sul Martello Leggero
- **Esito: OK.**
- Osservato: «1d6+5 contundente +8 spirituale»; acceso «1d6+5 contundente +14 spirituale +3d6 spirituale»; spento: torna «1d6+5 contundente +8 spirituale».
- Screenshot: `st2-frattura-1440.png`.

### 17. ST2 passo 5, «Bruciare Fuori dal Tempo» (l'altra spenta)
- **Esito: OK.**
- Osservato: «1d6+5 contundente +8 spirituale +3d8 spirituale +3d8 vuoto».
- Screenshot: `st2-bruciare-1440.png`.

### 18. ST2 passo 6, «Il Cielo Porta una Fine» sull'Arco Lungo
- **Esito: DIF bassa (testo della spunta).** Il danno è OK. Nota **«ricetta errata» sul percorso**.
- Percorso: il Martello Leggero non sta nell'inventario ma nella linguetta Armi, e la riga dell'Arco Lungo nell'inventario ha solo «−»/«+». Passi eseguiti:
  1. Armi → carta «Martello Leggero» → pulsante «Riponi» (il martello passa nell'inventario);
  2. Equipaggiamento → clic su «Arco Lungo» → dettaglio → «Impugna» (nessuna scelta di mani proposta);
  3. Armi.
- Osservato:
  - Arco Lungo «1d8 perforante +6 spirituale»; acceso «1d8+6 spirituale» (tutto spirituale, stesso dado); spento: torna «1d8 perforante +6 spirituale». **OK.**
  - Spunte del tiro per colpire, sulla carta e nella finestra dei dadi: acceso compare **«-2 Freccia Celeste delle Lame Infinite»**. L'atteso è «−2 al Colpo a distanza»: **DIF** (testo diverso; la penalità −2 c'è, l'etichetta usa il nome dell'ikon). Spento: nessuna spunta.
- Screenshot: `st2-cielo-acceso-1440.png`, `st2-finestra-arco-acceso.png`.
- File sospetto: n.d.

### 19. ST2 passo 7, riga «Colpo dello Spirito Fluente» (`O3S2-esemplare-lama-fluente-L12`)
- **Esito: OK.**
- Osservato: «Colpo dello Spirito Fluente» spenta più «Allievo del Canone»; nessuna riga di Oro Compiacente.

### 20. ST2 passo 8, «Colpo dello Spirito Fluente» sulla Spira d'Aspide
- **Esito: DIF bassa (testo della spunta).** I danni sono OK.
- Osservato:
  - Spira d'Aspide «1d6+5 tagliente +4 spirituale», Ascia da Battaglia «1d8+5 tagliente +2 spirituale»;
  - acceso: Spira «1d6+9 spirituale», Ascia invariata «1d8+5 tagliente +2 spirituale», Pugno invariato «1d4+5 contundente +2 spirituale». **OK.**
  - Spunte del tiro della Spira, sulla carta e nella finestra dei dadi: **«-2 Colpo dello Spirito Fluente»** (`<label class="optional-tick">`, nessun `title` né tooltip). L'atteso è «Colpo dello Spirito Fluente: secondo Colpo −2 (tutti i danni diventano spirituali)»: **DIF** (manca la spiegazione «secondo Colpo… tutti i danni diventano spirituali»).
- Screenshot: `st3-acceso-1440.png`, `st3-carta-spira.png`, `st3-finestra-spira.png`.
- Nota: la carta mostra già «Portata 4,5 m» per la Spira d'Aspide. È il passo 9, non coperto da questo QA.

## Righe rimaste fuori (tetto di 20)

1. `fix-st2.md` passo 9: portata sulle carte (Spira d'Aspide 4,5 m, Ascia e Pugno 1,5 m). Visto di passaggio alla riga 20, non verificato come ricetta.
2. `fix-st2.md` passo 10: le righe del pannello a 375.
3. `fix-audit-o3.md`, unica riga: il tasto «Lancia» del bastone nelle colonne 8-10 (`Q21-mago-bastone-del-fuoco-L5` contro `BP1-mago-bacchette-lista-L5`), a 1440 e 375.

## Riepilogo

| Riga | Esito |
|---|---|
| 1 DIF-2 carta del dardo | DIF bassa: la finestra dei dadi non mostra né formula né tipo (il resto è OK) |
| 2 DIF-1 archivio | OK |
| 3 FL-3 | NP (serve il login) |
| 4 FL-4 bombe | OK (percorso della ricetta errato) |
| 5 FL-5 Shade | OK |
| 6 FL-1 Pacchetto a 375 | OK (a 1440 solo valori registrati) |
| 7 FL-2 testata GM | NP (serve il login) |
| 8 R-VA6a | OK |
| 9 R-VA6b | OK |
| 10 R-VA6c | OK |
| 11 R-VA6d | OK |
| 12 R-VC5 | OK |
| 13-17 ST2 passi 1-5 | OK |
| 18 ST2 passo 6 | DIF bassa: testo della spunta (percorso della ricetta errato) |
| 19 ST2 passo 7 | OK |
| 20 ST2 passo 8 | DIF bassa: testo della spunta |

Totale: 15 OK, 3 DIF basse (righe 1, 18 e 20), 2 NP. Nelle righe con DIF il resto della ricetta è OK.

## Fuori lista (una riga ciascuno, non indagati)

- Piano dei livelli a 1440: il dettaglio di «Sputare la Magia Ambientale» aperto da lì mostra ancora la formula a parole «(1 + un quarto di (il tuo livello - 2) (arrotondato per difetto))d6» (riga 1).
- Shade (Astral Plane): «Linguaggi: (any one spoken in life (such as common))» in inglese; nell'elenco Shade nomi misti, alcuni tradotti e altri no (riga 5).
- Colpi Stordenti: lo stesso privilegio è chiamato «Raffica di Colpi» e «Pioggia di Colpi» nel dettaglio (riga 11).
- Esemplare: riga «+2 Stato – CA (exemplar-ikon-immanence; solo se: Against ranged attacks)» con slug e inglese nel pannello situazionale (riga 13).

## Non verificato

- Righe 3 e 7: servono il login e una sessione.
- Le 3 righe oltre il tetto (sopra).
- Riga 1: il tipo di danno nella finestra dei dadi; nella pagina non c'è un testo che lo dica.
- Le larghezze non indicate dalla ricetta (righe 2, 4, 5 e ST2) sono state fatte solo a 1440.

## Chiusura

Dev server 5245 fermato a fine lavoro. Chromium chiuso da `done()` a ogni script.
