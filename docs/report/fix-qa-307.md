# Fix del rilievo del ricontrollo QA di #307 (report `docs/report/qa-307.md`, PR #308)

Branch `claude/fix-qa-307` da `origin/lavoro/migliorie-6` (5a90a988e). PR #309.

## Rilievo: a 375 la barra PF toccata scappa da sotto il dito
Sul telefono il riquadro PF stava nel flusso: toccando la barra di una riga più in basso si chiudeva quello sopra e la riga toccata saliva di 110–147 px.

**Soluzione (decisa dal coordinatore): anche sotto 768 px il riquadro è sovrapposto**, come sul desktop. Non occupa spazio, quindi aprirlo, chiuderlo o passare a un altro non sposta nessuna riga. La prima soluzione di questo branch (compensare lo scorrimento, con un margine in cima alla pagina) è stata tolta: il margine cresceva a ogni passaggio. `SessionPanel.tsx` è tornato identico alla base.

- `gm-session.css`, blocco sotto 767 px: tolto `position: static`; riquadro largo `min(248px, 100vw − 44px)` sotto la barra della riga; l'elenco è un livello proprio (`position: relative; z-index: 1`): il riquadro copre le righe sotto e passa sotto la barra del turno quando si scorre. La regola sta qui, dove stava quella da battere, e vale anche per `/gm/session`.
- `gm-mobile.css`: tolta la regola di #307 che, con un chip di condizione, dava a PF e CA tutta la linea a riquadro aperto (non serve più).
- `src/utils/hpPopoverPlacement.ts` (solo sotto 768 px, prima del disegno e prima del focus): se sotto il riquadro finirebbe dietro la barra in basso (`.gm-mobile-bar` o `.mobile-nav`) si apre **sopra** la barra PF; se non c'è posto né sotto né sopra (finestra molto bassa) fa lo scorrimento minimo, immediato; se uscirebbe a destra si sposta a sinistra.
- `CombatantStatsEditor` (solo sotto 768 px): **un tocco fuori dal riquadro e dalla sua barra lo chiude**. È un `click` (scorrere l'elenco non lo chiude) in fase di cattura: toccando un'altra barra si chiude il primo e si apre il nuovo. **Il tocco arriva sempre a ciò che si è toccato** (revisione di #309): «Passa al successivo» chiude il riquadro e passa il turno; il nome o il vuoto di un'altra riga (sul telefono sono la freccetta stesa sulla riga) chiudono il riquadro **e aprono quella riga**; lo stesso da tastiera con Invio o Spazio sulla freccetta. In una versione intermedia del branch quel tocco era inghiottito. Un tocco non può «attraversare» il riquadro: dentro la sua area il bersaglio è il riquadro stesso. Esc, «Danno», «Cura» e «Imposta PF» chiudono come prima.
- Sul telefono il campo prende il fuoco con `preventScroll: true` (una variabile in meno per il salto in cima visto una volta). Sul desktop resta `false`: lì è il fuoco a portare in vista un riquadro finito sotto il fondo della colonna, e nessun altro lo sposta.
- Gli stili messi dal posizionamento si cancellano a ogni apertura **prima** di controllare la larghezza: un telefono ruotato (o la stessa scheda allargata) non porta sul desktop un riquadro aperto sopra o spostato. Se la finestra cambia **mentre** il riquadro è aperto, la posizione resta quella finché non si chiude e riapre.

**Limiti del riquadro sovrapposto**: mentre è aperto copre circa 106 px di righe (sopra o sotto): per toccare qualcosa lì sotto serve prima un tocco fuori. **Se la barra PF di un'altra riga B sta sotto il riquadro aperto di A, il tocco cade nel riquadro** (non apre B). La posizione si calcola all'apertura, non si ricalcola scorrendo. Un tocco fuori che apre i dettagli di una riga sposta le righe sotto di quella, come ogni apertura di riga.

## Misure sull'app vera
`/gm/monsters` sul dev server con la solita configurazione Vite temporanea, mai committata (utente finto e tavolo in memoria; nessun accesso, nessuna scrittura sul cloud). Mostri con e senza condizione alternati. Posizioni in px (`getBoundingClientRect`).

**375×812**, 15 casi: tutte le barre raggiungibili col dito in cima, a metà e in fondo alla pagina (clic da script). In **tutti**: barra toccata identica prima, aperta e richiusa; altezza e posizione di **tutte le righe invariate**; scorrimento invariato; nessun campo o pulsante del riquadro coperto; nessuno scorrimento orizzontale (375).

| posizione | barra toccata (prima = dopo) | riquadro (x 22–270 in tutti) |
|---|---|---|
| cima, Adept «Accecato» | 252,3 | sotto, y 292–398 |
| cima, Capitano senza condizioni | 345 | sotto, 385–491 |
| cima, Orco «Accecato» (in basso) | 692,8 | **sopra**, 583–689 (barra delle viste a 751) |
| metà, Capitano | 144,2 | sotto, 184–290 |
| metà, Orco | 492 | sotto, 532–638 |
| metà, Goblin G | 574,4 | sotto, 614–720 |
| fondo, Goblin E / Orco / Goblin G (ultimo mostro) | 200,1 / 292 / 374,4 | sotto |
| ultimo mostro portato in basso | 690 | **sopra**, 581–686 |

«Imposta PF» intero sulle sei righe provate per testo a 375 (89/89, `scrollWidth`/`clientWidth`).

**Da tenere d'occhio**: in una prima passata del giro, in un caso (Orco a metà) aprendo il riquadro la pagina è tornata in cima (201 → 0), con il riquadro rimasto sotto la barra delle viste. Ripetuto due volte il caso da solo e una volta l'intero giro registrando gli scorrimenti: non è successo. Il solo scorrimento chiesto dal codice va verso il basso, quindi non viene da lì (probabile scorrimento animato ancora in corso), ma non l'ho dimostrato. Sintomo da cercare nel QA: la pagina che salta in cima aprendo un riquadro.

**Dopo le due correzioni finali** (stessa scheda): a 375 il riquadro dell'Orco si apre sopra (`top: auto; bottom: calc(100% + 4px)`); allargata la finestra a 1440 senza ricaricare e riaperto lo stesso riquadro: sotto la barra, allineato a destra, 357×62, nessuno stile in linea. 
**Dopo la revisione di #309** (tocco passante), a 375: clic veri, barra dell'Adept → si apre; nome di «Goblin D» → il riquadro si chiude **e si aprono i dettagli del Goblin D** (`defaultPrevented` falso, scorrimento invariato al momento del clic). Con un riquadro aperto, **Invio vero** sulla freccetta del Capitano (`detail` 0) → il riquadro si chiude e la riga del Capitano si apre. Con il fuoco `preventScroll`, cinque aperture (in cima, a metà, in fondo, una sopra la barra): il fuoco è nel campo, scorrimento invariato, riquadro intero sopra la barra delle viste.

**Riquadro e barra del turno**: scorrendo con il riquadro aperto (y 92–198, barra del turno 44–144) nella zona comune c'è la barra del turno (`elementFromPoint`).

**Clic veri** (`isTrusted`): barra dell'Adept → si apre; barra del Goblin E → si chiude il primo e si apre il secondo; testo «Colonne del tracker» → si chiude. In tutti e tre le righe restano dove sono e lo scorrimento non cambia al momento del clic (lo strumento aveva scorso la pagina prima di cliccare).

**320×640**, 7 casi: righe e scorrimento fermi, riquadro x 22–270 dentro lo schermo, in due casi aperto sopra, nessun controllo coperto.

**`/gm/session` a 375**, 4 barre: righe e scorrimento fermi, riquadro x 52–300, «Imposta PF» 89/89, nessun controllo coperto, pagina 375. (Nei report precedenti ho scritto «`/gm`»: quella rotta non esiste, risponde 404.)

**Desktop invariato** (1440, 1024, 768; tre righe ciascuno): riquadro `absolute` 357×62, sotto la barra e allineato a destra della riga, nessuno stile in linea, righe e scorrimento fermi; il clic fuori **non** lo chiude, come prima. A 768 e oltre non cambia nessuna regola CSS.

## Da ricontrollare nel browser
- GM 375: aprire il riquadro PF e poi toccare la barra di un'altra riga, in cima, a metà e in fondo: le righe non si muovono.
- GM 375, ultime righe visibili: il riquadro si apre sopra la barra PF e non finisce sotto la barra delle viste.
- GM 375: un tocco fuori chiude; sul nome o sul vuoto di un'altra riga chiude **e apre quella riga** con un solo tocco; scorrendo col dito il riquadro resta aperto e passa sotto la barra del turno.
- GM 375 con tastiera: Invio o Spazio sulla freccetta di un'altra riga la apre.
- Telefono vero: all'apertura il campo ha il fuoco e la tastiera non copre il riquadro (con `preventScroll` la pagina non scorre da sola per il fuoco).
- Stessa scheda: aprire a 375 un riquadro in basso, allargare a 1440 senza ricaricare e riaprirlo: sotto la barra, allineato a destra.
- Aprendo un riquadro la pagina non deve saltare in cima.
- Telefono vero: con la tastiera aperta sul campo il riquadro resta visibile.
- `/gm/session` sul telefono: riquadro intero.
- GM desktop: come prima.

## Non verificato
Tocco vero e tastiera a schermo (la posizione non si ricalcola quando la tastiera restringe la finestra), scorrimento col dito con il riquadro aperto, scritture vere. `.mobile-nav` come limite in basso è provato solo nei casi di `/gm/session` in cui il riquadro stava già sopra di lei.

## Test visti rossi prima del fix
`src/components/desktop/HpPopoverPhone.dom.test.tsx`: rossi prima del collegamento «un tocco fuori lo chiude» e il controllo del CSS (riquadro non più nel flusso, niente regola che cambia la riga). I cinque casi di posizione provano un modulo nuovo (prima non esisteva); i casi «dentro il riquadro», «altra barra» e «desktop invariato» erano verdi anche prima. Dalla revisione dell'advisor, visti rossi prima della correzione: «passando al desktop gli stili messi sul telefono spariscono» e «un tocco sulla riga chiude il riquadro e basta» (poi rovesciato). Dalla revisione di #309, visti rossi prima della correzione: «un tocco sul nome di un'altra riga chiude il riquadro e apre quella riga», «Invio sulla freccetta di un'altra riga la apre» e «sul telefono il campo prende il fuoco senza far scorrere la pagina». happy-dom non impagina: le posizioni sono calcolate dal test.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; nessun `!important`.
- **A 1440 px** (e a 1024 e 768) nessuna regola applicata cambia: le modifiche stanno in blocchi sotto 767 px. `.gm-hp-popover` misurato dopo: `absolute`, 357×62, sotto la barra e allineato a destra della riga, come nei report precedenti (370 px di larghezza nella pagina di prova di `fix-qa-301.md`, non confrontabile al pixel); righe ferme.

| a 375 | prima (`migliorie-6`) | dopo |
|---|---|---|
| `.gm-hp-popover` | `static`, largo quanto la cella dei PF (202–246) | `absolute`, 248 |
| riga toccata dopo l'apertura | le righe sotto scendono di circa 146; un altro riquadro che si chiude la sposta di 110–147 | ferma |
| «Imposta PF» | 89/89 | 89/89 |
| larghezza della pagina | 375 | 375 |

## Checklist
1. **Test rosso prima del fix**: sì.
2. **Stringhe in entrambe le lingue**: n.a.
3. **Nomi inglesi nell'interfaccia italiana**: n.a.
4. **Slug e `_id`**: n.a.
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: n.a.
7. **Dati calcolati non salvati**: sì (niente si salva).
8. **Desktop e mobile**: sì (misurati entrambi).
9. **Doppia applicazione**: sì: la posizione riparte da zero a ogni apertura (gli stili in linea si cancellano prima di misurare).
10. **Il report dice quello che fa il codice**: sì.
11. **Regola dal manuale**: n.a.
12. **Advisor**: sì: nel giro precedente il margine che cresceva; in questo gli stili che restavano passando al desktop e il tocco fuori che apriva la riga. La soluzione sovrapposta è la decisione del coordinatore.
13. **Estensione ad altri oggetti**: sì: vale per tutte le righe con riquadro PF.
14. **Test di tutta l'area**: sì: `HpPopoverPhone`, `SessionPanel*`, `CombatantStatsEditor*`, `CombatantConditions`, `PlayerConditionsRow`, `GMEffectApplyPopover`, `GMAddCreaturePopover`, `testResetModulesScan` (17 file, 138 verdi).
15. **Tutte le strade dello stesso dato**: sì: apertura e chiusura dalla barra, dal campo, dal tocco fuori; `/gm/monsters` e `/gm/session`. La vista del giocatore non ha la barra PF.
16. **Collisioni e doppioni**: sì: `.gm-combatant-list` ha già `position: relative; z-index: 1` sopra 767 px (container `gm-tracker`), quella nuova sta nel blocco sotto 767: non si sovrappongono. `.gm-hp-popover` conserva le regole base (`absolute`, `top`, `left: 0`, `z-index: 25`). In `gm-mobile.css` restano `flex` e `min-width` di cella e campo. Cercati gli `addEventListener` di clic e pressione sul documento nei file del pannello GM: `GMSessionManager` (menu, `pointerdown`) e `GMQuickLookup` (`mousedown`), che non toccano il riquadro PF.

test:guardie: esito verde sul codice finale (45, 9 e 1 file).
