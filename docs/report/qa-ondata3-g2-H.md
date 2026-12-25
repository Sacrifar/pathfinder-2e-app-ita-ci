# QA ondata 3, gruppo 2-H: bastoni, bacchette, pergamene, Trick Magic Item (senza login)

- Sessione: QA H, coordinatore `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Branch `claude/qa-o3-h-2896d3`, base `origin/lavoro/migliorie-6` a `7c1d698b2` (reset autorizzato, `npm install`, `npm run generate:pf2e-data`).
- Dev server Vite sulla porta **5246** (`vite --port 5246 --strictPort`), Chromium di Playwright 1.64.1 (`~/.pf2e-qa`), headless; lingua italiana salvo la riga «Inglese».
- Larghezze: **1440×900** e **375×812** (mobile, touch). Ogni riga provata a tutte e due, salvo dove scritto.
- Fixture: `scripts/qa/fixtures/Q21-mago-bastone-del-fuoco-L5`, `Q22-stregone-bastone-del-fuoco-L5`, `Q23-mago-ingannare-oggetto-magico-L5`, `Q24-ladro-ingannare-oggetto-magico-L5`, `BP1-mago-bacchette-lista-L5`, `BP2-mago-pergamene-L5`, `BP3-ladro-ingannare-oggetti-L5`, `BP4-guerriero-senza-talento-L5`. Apertura con la regola unica di `ricette-qa-ondata3.md` punto 2: `seed()` (sostituendo i PG presenti, quindi ogni ricetta parte da «scheda appena aperta da file») + `/sheet/<id>`, nessun giro −/+.
- Stato creato solo dalla UI (select «Cariche extra», «Prepara», «Annulla», «Lancia», «Ingannare» con l'esito, «Fine turno», «Riposo» → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)», campo «Cariche (preparato da un altro)»). Nessuna scrittura nei dati salvati dopo l'apertura.
- Dadi: non fissabili; confronto su formula, CD, bonus ed etichette.
- Script e output: scratchpad della sessione (`qa/s*.mjs`, `qa/out/`, `qa/shots/`), fuori dal repo. Gli screenshot citati sono copiati in `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d\qa-o3-h-shots\` (nel testo: `shots/<nome>.png`).
- Esiti: **OK**, **DIF** (atteso diverso, con testo esatto), **NP** (non provato, col motivo), «ricetta errata».

## Ricette di `docs/report/fix-bastoni.md`

### B1 — Q21, stato iniziale
- Esito: **OK** a 1440 e a 375.
- Passi: apertura Q21 → linguetta «Incantesimi» → sottoscheda «Incantesimi innati» → gruppo «Bastoni».
- Riferimento: testi e numeri della ricetta 1 (con la nota di aggiornamento (a): campo «Cariche (preparato da un altro)» nella striscia).
- Osservato (uguale a 1440 e 375): titolo «Bastoni»; striscia «Bastone del Fuoco (Superiore) | Cariche non preparato · Cariche (preparato da un altro) [0] | Attacco incantesimo +11 | CD incantesimo 21»; select «Cariche extra» con «nessuna» e «spendi un incantesimo preparato di rango 3: +3»; «Prepara» attivo; sei righe: Accensione (gratis, 4d4, 9 m), Soffiare Fuoco (1 carica, 2d6, cono di 4,5 m), Soffiare Fuoco (2) (2 cariche, 4d6), Fiamma Fluttuante (2 cariche, 3d6, quadrato di 1,5 m, 9 m), Fiamma Fluttuante (3) (3 cariche, 4d6), Palla di Fuoco (3 cariche, 6d6, esplosione di 6 m, 150 m); tutti i «Lancia» spenti. A 375 le righe sono schede (Durata / Gittata / Danni / Area / Cariche) e la striscia va a capo; documento `scrollWidth` 375 = `innerWidth`.
- **Prima misura** (striscia `.staff-spells .stat-breakdown`, senza esito): 1440 → **932×86**, `scrollWidth` = `clientWidth` = 932 (era 932×61 prima del campo nuovo); 375 → **351×228**, `scrollWidth` = `clientWidth` = 351 (la ricetta scrive «335 px di larghezza», misura vecchia: annotata, non giudicata).
- Nota cosmetica (fuori atteso, non giudicata): a 375 dopo il campo numerico resta un separatore «|» isolato a fine riga (shots/s1-q21-375.png).
- Screenshot: shots/s1-q21-1440.png, shots/s1-q21-375.png.

### B2 — Q21, preparazione con slot extra
- Esito: **OK** a 1440 e a 375.
- Passi: select «Cariche extra» → «spendi un incantesimo preparato di rango 3: +3» → «Prepara»; sottoscheda «Mago» prima e dopo.
- Riferimento: contatori della sottoscheda «Mago» della fixture (rango 3 «2/2» prima).
- Osservato: prima «Rango incantesimo 1 3/3», «Rango incantesimo 2 3/3», «Rango incantesimo 3 2/2»; dopo: striscia «Cariche 6/6», compare «Annulla» (unico pulsante della striscia), sei «Lancia» attivi; «Rango incantesimo 3 **1/2**», ranghi 1 e 2 «3/3».

### B3 — Q21, lancio
- Esito: **OK** a 1440 e a 375.
- Passi: (stato di B2) «Lancia» su «Palla di Fuoco».
- Osservato: «Cariche 3/6»; finestra dei dadi «PALLA DI FUOCO», «CD incantesimo 21», pulsante «Danno» con title «Tiro del danno: 6d6 fuoco». Chiusa con «Chiudi».

### B4 — Q21, trucchetto e svuotamento
- Esito: **OK** a 1440 e a 375.
- Passi: (stato di B3) «Lancia» su «Accensione» (si apre la finestra dei dadi, chiusa), poi «Lancia» su «Fiamma Fluttuante (3)».
- Osservato: dopo Accensione «Cariche 3/6»; dopo Fiamma Fluttuante (3) «Cariche 0/6»; Soffiare Fuoco, Soffiare Fuoco (2), Fiamma Fluttuante, Fiamma Fluttuante (3), Palla di Fuoco con «· cariche insufficienti» accanto al nome e «Lancia» spento; «Accensione» con «Lancia» attivo.

### B5 — Q21, annulla e riposo
- Esito: **OK** a 1440; **OK** a 375 con nota sulla ricetta (posizione del pulsante).
- Passi: (stato di B4) «Annulla» → sottoscheda «Mago» → select «nessuna» → «Prepara» → «Riposo» → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)» → Incantesimi → Innati.
- Osservato: dopo «Annulla» «Cariche non preparato» e «Rango incantesimo 3 **2/2**»; «Prepara» senza extra → «Cariche 3/3»; dopo il riposo lungo «Cariche non preparato» con «Prepara» e select di nuovo presenti.
- Nota sulla ricetta: «Riposo (in alto a destra)» vale a 1440; a 375 il pulsante «Riposo» non è nell'intestazione e si apre dalla linguetta «Difesa» (come già scritto nel QA-PLAYBOOK, «Scatti prima/dopo»). Stesso comando, stesso esito.

### B6 — Q22, spontaneo
- Esito: **OK** a 1440 e a 375.
- Passi: apertura Q22 → Incantesimi → Innati; sottoscheda «Stregone»; «Prepara»; «1 carica + slot 3» su «Palla di Fuoco»; sottoscheda «Stregone».
- Riferimento: righe della ricetta 1 e contatori della sottoscheda «Stregone» della fixture («Rango incantesimo 3 3/3» prima).
- Osservato: niente select «Cariche extra» (solo «Prepara»); secondo pulsante «1 carica + slot 1» su Soffiare Fuoco, «1 carica + slot 2» su Soffiare Fuoco (2) e Fiamma Fluttuante, «1 carica + slot 3» su Fiamma Fluttuante (3) e Palla di Fuoco, nessuno su Accensione; stesse sei righe e numeri di B1. «Prepara» → «Cariche 3/3»; «1 carica + slot 3» su Palla di Fuoco → **«Cariche 2/3»**, finestra dei dadi «PALLA DI FUOCO» con «CD incantesimo 21» e «Tiro del danno: 6d6 fuoco»; «Stregone»: «Rango incantesimo 3» da **3/3 a 2/3** (ranghi 1 e 2 «4/4»); «Lancia» di Palla di Fuoco e Fiamma Fluttuante (3) spenti con «cariche insufficienti» (il loro «1 carica + slot 3» resta attivo). Stato salvato letto dopo (sola lettura): `staff {prepared: true, spent: 1}`, slot 3° `{max: 3, used: 1}`.
- **Prima misura** della striscia (senza select): 1440 → **932×40**; 375 → **351×164**; `scrollWidth` = `clientWidth` in entrambe.

### B7 — Inglese (Q21)
- Esito: **OK** a 1440 e a 375.
- Passi: apertura Q21 → Home `/` → pulsante col globo in fondo («Italiano» → «English») → «Personaggi» → scheda → Spells → «Innate Spells»; poi «Prepare».
- Osservato: sottoschede «Wizard / Focus Spells / Rituals / Innate Spells»; titolo «Staves»; striscia «Staff of Fire (Greater) | Charges not prepared · Charges (prepared by someone else) | Spell Attack +11 | Spell DC 21 · Extra charges [none / spend a prepared rank 3 spell: +3] · Prepare»; righe «Ignition free», «Breathe Fire 1 charge», «Breathe Fire (2) 2 charges», «Floating Flame 2 charges», «Floating Flame (3) 3 charges», «Fireball 3 charges», pulsanti «Cast»; dopo «Prepare»: «Charges 3/3», «Undo», «Cast» attivi.
- Nota: il cambio di lingua non è immediato in dev (il dizionario inglese arriva dopo alcuni secondi): il pulsante resta «Italiano» per un po'. Non è un difetto della ricetta.

### B8 — Trick Magic Item, Mago Q23
- Esito: **OK** a 1440 e a 375 sul comportamento; **ricetta errata** in due punti (sotto).
- Passi: apertura Q23 → Innati → «Bastoni»; «Prepara»; «Ingannare» → «Successo» → «Lancia» → «Fine turno»; «Ingannare» → «Fallimento» → «Fine turno»; «Ingannare» → «Fallimento critico»; «Riposo» → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)»; «Prepara».
- Osservato (uguale a 1440 e 375):
  - prima di «Prepara»: «Dolore Fantasma · non è nella tua lista di incantesimi», solo «Lancia» spento;
  - «Prepara» → «Cariche 3/3»; riga «Dolore Fantasma · Ingannare un Oggetto Magico: Occultismo +11 contro CD 19», «Lancia» spento, «Ingannare» attivo;
  - «Ingannare» → finestra dei dadi «Ingannare un Oggetto Magico: Dolore Fantasma», D20 **+11** (totale casuale); sulla riga «Successo», «Fallimento», «Fallimento critico»;
  - «Successo» → «Lancia» attivo, sulla riga «· Attacco incantesimo +9 · CD incantesimo 19», «Fine turno» nella striscia; «Lancia» → «Cariche 2/3», finestra «DOLORE FANTASMA» con «CD incantesimo 19», «Tiro del danno: 2d4 mentale», «Danno persistente (solo su fallimento): 1d4 mentale persistente»;
  - «Fine turno» → di nuovo «Ingannare»;
  - «Fallimento» → «Ingannare un Oggetto Magico fallito: non di nuovo in questo turno», nessun pulsante sulla riga; «Fine turno» → «Ingannare» di nuovo;
  - «Fallimento critico» → «Ingannare un Oggetto Magico, fallimento critico: non fino alla prossima preparazione giornaliera», nessun pulsante;
  - riposo lungo → «Cariche non preparato», riga di nuovo «non è nella tua lista di incantesimi»; «Prepara» → riga di nuovo con «Ingannare» (blocco azzerato).
- Ricetta errata 1: «la finestra dei dadi «DOLORE FANTASMA» con attacco **+9**». Dolore Fantasma è a tiro salvezza: la finestra ha solo «CD incantesimo 19», senza tiro d'attacco. L'attacco +9 si legge sulla riga («Attacco incantesimo +9 · CD incantesimo 19»).
- Ricetta errata 2: «Fallimento critico … «Fine turno» non lo toglie». Dopo il fallimento critico il pulsante «Fine turno» **non c'è** (né nella striscia né sulla riga), quindi il passo non si può fare. Il blocco resta fino al riposo, come voluto, e coincide con bacchette e pergamene ricetta 4 («nessun «Fine turno»»).
- Screenshot: shots/s5-ingannare-1440.png, shots/s5-lancia-1440.png (e -375).

### B9 — Trick Magic Item, Ladro Q24
- Esito: **DIF a 1440** (gravità **alta**); **OK a 375**.
- Passi: apertura Q24 → linguetta «Incantesimi» → Innati → «Bastoni».
- Riferimento: testo della ricetta 9 con l'aggiornamento (b).
- Osservato a 1440: la linguetta **«Incantesimi» non esiste**. Le linguette sono «Armi, Difesa, Equipaggiamento, Risorse, Rituali, Dettagli, Talenti, Azioni, Note». La linguetta «Rituali» contiene solo «Rituali · + Sfoglia riti · Nessun rito conosciuto.», senza sottoschede e senza il gruppo «Bastoni» (shots/rituali-Q24--1440.png). Il gruppo «Bastoni» non si raggiunge da nessuna parte, quindi un non incantatore non vede il bastone a 1440 (shots/tabs-Q24--1440.png). Atteso: linguetta «Incantesimi» → «Incantesimi innati» → «Bastoni».
- Osservato a 375: la linguetta «Incantesimi» c'è (il telefono la mostra anche per la sola linguetta dei rituali, `MobileCharacterSheet.tsx:92`). Striscia «Bastone del Mentalista · Cariche non preparato · Cariche (preparato da un altro) [0] · Prepara» con «Prepara» spento. Sotto: «Non hai slot incantesimi: da un bastone lancia solo chi può prepararlo (un incantesimo del bastone nella propria lista e uno slot). Ingannare un Oggetto Magico sostituisce la lista e il limite di rango, non la preparazione. Se il bastone l'ha preparato un altro, scrivi le sue cariche in «Cariche (preparato da un altro)».» Stordimento, Legame Mentale e Dolore Fantasma hanno «Lancia» spento e nessun «Ingannare». Documento 375 = 375.
- **Prima misura** della striscia a 375: **351×100**, `scrollWidth` = `clientWidth`.
- File sospetto (verificato con grep): `src/utils/spellcastingInitializer.ts:493` `characterHasAnySpells` (classe incantatrice o `spellcasting` con innati, focus, noti, rituali, slot: **nessun controllo** di bastoni, bacchette o pergamene nell'inventario), usato da `src/components/desktop/DesktopCharacterLayout.tsx:633` per la linguetta «Incantesimi». I test DOM (`StaffSection.dom.test.tsx`, `ItemSpellAccess.dom.test.tsx`) montano il pannello direttamente e non lo vedono.

## Ricette di `docs/report/fix-bacchette-pergamene.md`

### W1 — BP1, lista della bacchetta
- Esito: **OK** a 1440 e a 375.
- Passi: apertura BP1 → Incantesimi → Innati → «Concessi da oggetti»; «Lancia» su Sbarramento di Forza.
- Osservato: due righe. «Sbarramento di Forza · Bacchetta Magica (Incantesimo di 1° Rango)» con `1/1` e «Lancia» attivo. «Dolore Fantasma · Bacchetta Magica (Incantesimo di 1° Rango) · non è nella tua lista di incantesimi» con `1/1`, solo «Lancia» spento, senza «Ingannare» né «Sovraccarica». Dopo «Lancia»: `0/1`, finestra dei dadi «SBARRAMENTO DI FORZA» («CD incantesimo 21», «Tiro del danno: 1d4+1 forza»), «Sovraccarica» solo su quella riga. A 375 le righe sono schede di 351 px, il motivo si legge sotto il nome senza toccare la riga (shots/s7-bp1-375.png), documento 375 = 375; a 1440 righe di 932 px senza overflow.
- **Prima misura** delle righe di bacchetta: 1440 → larghezza **932**, `scrollWidth` = `clientWidth` 932; 375 → **351**, `scrollWidth` = `clientWidth` 349.

### W2 — BP2, pergamene
- Esito: **OK** a 1440 e a 375.
- Passi: apertura BP2; «Lancia e consuma» su Sbarramento di Forza due volte (la finestra dei dadi si apre e la chiudo).
- Osservato: «Sbarramento di Forza · Pergamena di Incantesimo di 1° rango» `2/2` con «Lancia e consuma» attivo; «Dolore Fantasma · … · non è nella tua lista di incantesimi» `1/1` con «Lancia e consuma» spento. Primo lancio → `1/1`; secondo → la riga sparisce; «Dolore Fantasma» resta, spenta. Documento senza overflow a 1440 e a 375.

### W3 — BP3, Trick Magic Item su bacchetta
- Esito: **NP a 1440 (bloccata da DIF-1)**: la linguetta «Incantesimi» non c'è per il Ladro BP3 (linguette «Armi, Difesa, Equipaggiamento, Risorse, Rituali, Dettagli, Talenti, Azioni, Note», shots/tabs-BP3--1440.png), quindi il passo non si può fare. **OK a 375**.
- Passi (375): apertura BP3 → Incantesimi → Innati; «Ingannare» su Sbarramento di Forza → «Successo» → «Lancia» → «Fine turno».
- Osservato (375): testata generica «CD INCANTESIMO CD 17 · ATTACCO INCANTESIMO +7» con la riga «Car +0 | Comp +2 | Liv. +5 | Oggetto +0»; sotto «Concessi da oggetti» nessuna striscia d'incantatore. Riga «Sbarramento di Forza · Bacchetta Magica (Incantesimo di 1° Rango) · Ingannare un Oggetto Magico: Arcano +11 contro CD 18», «Lancia» spento, «Ingannare». «Ingannare» → finestra dei dadi «Ingannare un Oggetto Magico: Sbarramento di Forza», D20 **+11**; sulla riga «Successo / Fallimento / Fallimento critico» (documento 375 = 375). «Successo» → «Lancia» attivo, «· Attacco incantesimo +9 · CD incantesimo 19», «Fine turno» sulla riga. «Lancia» → `0/1`, finestra «SBARRAMENTO DI FORZA» con «CD incantesimo 19», «1d4+1 forza»; sulla riga compare anche «Sovraccarica» (la ricetta non lo cita, coerente con W1). «Fine turno» → «Ingannare» di nuovo, «Lancia» spento.
- **Prima misura** delle righe con i tre pulsanti di esito (375): bacchetta e pergamena **351** di larghezza, `scrollWidth` = `clientWidth` 349; documento 375 = 375.
- Screenshot: shots/s8-r3-esiti-375.png.

### W4 — BP3, fallimento e fallimento critico
- Esito: **NP a 1440 (bloccata da DIF-1)**; **OK a 375**.
- Passi (375, scheda appena aperta): bacchetta «Ingannare» → «Fallimento» → «Fine turno»; pergamena «Ingannare» → «Fallimento critico»; «Riposo» (a 375 dalla linguetta «Difesa», vedi B5) → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)».
- Osservato: bacchetta «· Ingannare un Oggetto Magico fallito: non di nuovo in questo turno», niente «Ingannare», «Fine turno» sulla riga → «Ingannare» di nuovo. Pergamena «Soffiare Fuoco · Pergamena di Incantesimo di 1° rango · Ingannare un Oggetto Magico: Arcano +11 contro CD 15»; dopo il fallimento critico «· Ingannare un Oggetto Magico, fallimento critico: non fino alla prossima preparazione giornaliera», «Lancia e consuma» spento, né «Ingannare» né «Fine turno» sulla riga; dopo il riposo lungo «Ingannare» di nuovo.

### W5 — BP3, pergamena con la prova riuscita
- Esito: **NP a 1440 (bloccata da DIF-1)**; **OK a 375**.
- Passi (375, scheda appena aperta): pergamena «Ingannare» → «Successo» → «Lancia e consuma».
- Osservato: dopo «Successo» «· Attacco incantesimo +9 · CD incantesimo 19», «Lancia e consuma» attivo, «Fine turno». Dopo il lancio la riga sparisce; finestra «SOFFIARE FUOCO» con «CD incantesimo 19» e «Tiro del danno: 2d6 fuoco».

### W6 — BP3, bastone preparato da un altro
- Esito: **NP a 1440 (bloccata da DIF-1)**; **OK a 375**.
- Passi (375): scheda appena aperta → «Bastoni» → «Ingannare» su Palla di Fuoco → «Successo» → «Lancia» → «Lancia» su Accensione → «Fine turno» → campo «5» (con le cariche a `0/3`). Variante su un'altra scheda appena aperta: «Ingannare» → «Successo» su Soffiare Fuoco → campo «5» → campo «0».
- Osservato:
  - striscia «Bastone del Fuoco (Superiore) · Cariche (preparato da un altro) [3] 3/3 · Prepara», con «Prepara» spento;
  - ogni riga ha «Ingannare un Oggetto Magico: Arcano +11 contro CD 24» e «Lancia» spento, Palla di Fuoco compresa;
  - dopo «Successo» tutte e sei le righe hanno «Attacco incantesimo +9 · CD incantesimo 19», «Lancia» attivo e nessun «Ingannare»; «Fine turno» nella striscia;
  - «Lancia» su Palla di Fuoco → `0/3`, finestra «PALLA DI FUOCO», «CD incantesimo 19», «6d6 fuoco»;
  - Accensione con «Lancia» attivo; dopo il lancio resta `0/3`; Soffiare Fuoco e gli altri «cariche insufficienti», «Lancia» spento;
  - «Fine turno» → «Ingannare» su ogni riga.
  - Campo «5» a `0/3` (3 cariche spese) → `5/5`: cambiare il numero azzera le cariche spese.
  - Variante: il successo su Soffiare Fuoco accende anche Palla di Fuoco e Accensione. Campo «5» → `5/5`. Campo «0» → «Cariche non preparato · Cariche (preparato da un altro) [0]».
- **Prima misura** della striscia (a 375): **351×127** con le cariche di un altro; **351×146** con il campo a 0 e «Fine turno»; `scrollWidth` = `clientWidth`; documento 375 = 375. A 1440: non misurabile (DIF).

### W7 — BP4, senza il talento
- Esito: **NP a 1440 (bloccata da DIF-1)**: il Guerriero BP4 non ha la linguetta «Incantesimi» (shots/tabs-BP4--1440.png). **OK a 375**.
- Osservato (375): «Sbarramento di Forza · Bacchetta Magica (Incantesimo di 1° Rango) · non hai una lista di incantesimi» con «Lancia» spento; «Soffiare Fuoco · Pergamena di Incantesimo di 1° rango · non hai una lista di incantesimi» con «Lancia e consuma» spento; nessun «Ingannare». Striscia «Bastone del Fuoco (Superiore) · Cariche (preparato da un altro) [3] 3/3 · Prepara» spento; sotto «Il bastone è preparato da un altro: un bastone ha un solo preparatore al giorno, non puoi prepararlo anche tu.» (non citato nella ricetta, non contrario). Tutte e sei le righe hanno «· preparato da un altro: senza Ingannare un Oggetto Magico (e un'abilità addestrata) non puoi usarlo» e «Lancia» spento. Prima misura della striscia: 351×127.

### W8 — Inglese
- Esito: BP1 **OK** a 1440 e a 375; BP3 **OK a 375**, **NP a 1440 (bloccata da DIF-1)**.
- Passi: come B7 (pulsante col globo in Home, «Personaggi», scheda).
- Osservato: BP1 «Force Barrage · Magic Wand (1st-Rank Spell)» con «Cast» attivo; «Phantom Pain · Magic Wand (1st-Rank Spell) · **not on your spell list**» con «Cast» spento. BP3 (375): striscia «Staff of Fire (Greater) · **Charges (prepared by someone else)** 3/3 · Prepare»; riga della bacchetta «Force Barrage · Magic Wand (1st-Rank Spell) · **Trick Magic Item: Arcana +11 vs DC 18**», «Cast» spento, pulsante «Trick it»; pergamena «Breathe Fire · Scroll of 1st-rank Spell · Trick Magic Item: Arcana +11 vs DC 15», «Cast and consume».

## Sintesi

| Riga | 1440 | 375 |
|---|---|---|
| B1 Q21 stato iniziale | OK | OK |
| B2 Q21 preparazione con extra | OK | OK |
| B3 Q21 lancio | OK | OK |
| B4 Q21 trucchetto e svuotamento | OK | OK |
| B5 Q21 annulla e riposo | OK | OK (Riposo dalla linguetta Difesa) |
| B6 Q22 spontaneo | OK | OK |
| B7 Inglese Q21 | OK | OK |
| B8 Trick, Mago Q23 | OK + ricetta errata (2 punti) | OK + ricetta errata (2 punti) |
| B9 Trick, Ladro Q24 | **DIF** (manca la linguetta «Incantesimi») | OK |
| W1 BP1 | OK | OK |
| W2 BP2 | OK | OK |
| W3 BP3 bacchetta | NP (bloccata da DIF-1) | OK |
| W4 BP3 fallimenti | NP (bloccata da DIF-1) | OK |
| W5 BP3 pergamena | NP (bloccata da DIF-1) | OK |
| W6 BP3 bastone di un altro | NP (bloccata da DIF-1) | OK |
| W7 BP4 senza talento | NP (bloccata da DIF-1) | OK |
| W8 Inglese BP1 / BP3 | OK / NP (bloccata da DIF-1) | OK / OK |

Conti: 17 righe. A 375 sono tutte OK (B8 con 2 punti di ricetta errata). A 1440: 10 OK (B8 con ricetta errata), 1 DIF (B9) e 6 NP bloccate dalla stessa DIF (W3-W7 e la parte BP3 di W8).

Una sola DIF. **DIF-1 (alta):** a 1440 un personaggio non incantatore (Ladro Q24 e BP3, Guerriero BP4) non ha la linguetta «Incantesimi». Bastoni, bacchette e pergamene non si raggiungono, quindi Trick Magic Item non si usa da desktop: era proprio il caso principale del lavoro. A 375 la linguetta c'è (il telefono la mostra per i rituali). Sospetto (grep): `src/utils/spellcastingInitializer.ts:493` `characterHasAnySpells` ignora gli oggetti dell'inventario che danno incantesimi; lo legge `src/components/desktop/DesktopCharacterLayout.tsx:633`.

Prime misure della striscia del bastone (`.staff-spells .stat-breakdown`, L×A, `scrollWidth` = `clientWidth` ovunque):

| Caso | 1440 | 375 |
|---|---|---|
| Q21 non preparato (select + campo) | 932×86 | 351×228 |
| Q22 non preparato (campo, senza select) | 932×40 | 351×164 |
| Q24 Ladro (campo, Prepara spento) | n.d. (DIF) | 351×100 |
| BP3 / BP4 cariche di un altro 3/3 | n.d. (DIF) | 351×127 |
| BP3 campo a 0 con «Fine turno» | n.d. (DIF) | 351×146 |

## Anomalie fuori lista (non indagate)
- BP3 variante W6: con il campo «Cariche (preparato da un altro)» riportato a 0 **dopo un successo**, nella striscia resta «Fine turno» e le righe hanno «Lancia» spento **senza motivo scritto** accanto al nome (prima c'era la prova). Gravità stimata: bassa.
- Q21 a 375: separatore «|» isolato dopo il campo numerico della striscia (cosmetica).

## Non verificato
- Le righe di BP3 e BP4 a 1440 (W3-W7, W8 su BP3): il gruppo non si raggiunge (DIF-1), quindi a 1440 non c'è prova di layout né di comportamento. Vanno rifatte a 1440 dopo la correzione.
- I risultati dei dadi (non fissabili): confrontati solo formula, bonus, CD ed etichette.
- Console: nessun `error` / `pageerror` in tutte le corse (solo avvisi `[proficiency]` del validatore di sviluppo e il meta `apple-mobile-web-app-capable`).

## Lezioni e candidati
- Candidato strumento: i test DOM di bastoni, bacchette e pergamene (`StaffSection.dom.test.tsx`, `ItemSpellAccess.dom.test.tsx`) montano il pannello direttamente, quindi nessuno controlla che a desktop la linguetta «Incantesimi» esista per un non incantatore che ha nell'inventario un bastone, una bacchetta o una pergamena. Controllo proposto: un test su `characterHasAnySpells` con le fixture Q24, BP3 e BP4, oppure un test di `CharacterTabs` / `DesktopCharacterLayout` con un Ladro che ha una bacchetta.
- Candidato strumento: desktop e telefono decidono la linguetta «Incantesimi» con due condizioni diverse (`DesktopCharacterLayout.tsx:633` contro `MobileCharacterSheet.tsx:92`, che aggiunge i rituali). Un test che le confronti su tutte le fixture QA avrebbe visto la differenza.
- Lezione nuova: `docs/lezioni/qa-browser-5.md` — cambio di lingua dalla Home con Playwright: `.language-toggle-btn`, e in dev si aspetta il testo «English» (arriva dopo alcuni secondi). (Il Riposo dalla linguetta Difesa a 375 è già scritto nel QA-PLAYBOOK.)

## Chiusura
- Dev server sulla 5246 fermato a fine lavoro; Chromium chiuso da `done()` a ogni script.
