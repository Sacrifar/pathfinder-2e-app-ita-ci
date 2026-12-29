# Revisione PR #614: `.btn-secondary` degli archetipi limitati alla propria finestra

Branch `claude/fix-btn-secondary-archetipi`, head d11741e4b, base `origin/lavoro/migliorie-6`, merge-base 630ca470f. 13 file. Report del delegato: `docs/report/fix-btn-secondary-archetipi.md`.

## RIEPILOGO

**0 alte, 0 medie, 1 bassa.** Nessuna finestra d'archetipo perde lo stile dei propri bottoni. Specificità e ordine di caricamento reggono, il tetto della guardia è giusto, la regola `:has` dell'Animista non serve più e la guardia anti-ritorno funziona. Resta un punto da decidere: il colore di quasi tutti i secondari della scheda cambia.

## Bassa

### B1. Le regole «di riparo» di Campione, Comandante, Druido, Ranger, Guerriero e Magus hanno commenti ormai falsi, e lasciano la scheda con due stili di secondario

- `champion-modal.css:279-287`;
- `commander-modal.css:144-152`;
- `druid-modal.css:392-400`;
- `ranger-modal.css:259-267`;
- `fighter-modal.css:407-411`;
- `magus-modal.css` (stessa regola).

I commenti dicono «`.btn-secondary` dei CSS di archetipo è bianco su #3498db (3,2:1)», ma dopo questa PR quel globale non esiste più. Il risultato è che i PF del compagno, i bottoni del Guerriero e del Magus restano azzurri `#1f6fb2`, mentre i secondari delle altre finestre e della scheda diventano grigio-blu. Il delegato lo segnala come follow-up. Lo metto come bassa perché la causa è questa PR (il commento diventa falso adesso) e perché la correzione è di poche righe.

**Fix**, a scelta:
- togliere le sei regole di riparo, così tutto passa alla base grigia con contrasto 13,98:1, e abbassare i tetti se contano;
- tenerle per scelta, riscrivendo il commento («azzurro di questa finestra, voluto»).

## Decisione da prendere (non è un rilievo)

Il cambio di colore è voluto e il delegato lo dichiara («Cosa cambia a schermo»).
- **Prima:** tutti i secondari della scheda erano azzurri `#3498db` (contrasto 3,15:1). Il colore arrivava dai globali dello Spadaccino e del Taumaturgo, caricati con la scheda; prima ancora c'era il viola del Psichico, a seconda dell'ordine.
- **Ora:** prendono la base grigio-blu di `components.css` con bordo, come home, elenco e GM.

Tra le aree interessate:
- PsychicAmpPanel nella finestra dello Psichico;
- «Perdi Panache» nella finestra di classe dello Spadaccino;
- DragonetBreathCard, MindShardsCard, SpellstrikeRow, DefensePanel;
- le parti di gear (CustomItemMechanics, HardlightBarrier…).

Il contrasto migliora. Il colore cambia su molte schermate, quindi conviene che lo confermi chi decide l'aspetto; il delegato propone come alternativa un azzurro scurito nella base.

## Verificato senza rilievi

- **Finestre d'archetipo.**
  - Il piede (`actions`) di Gunslinger, Psychic, Swashbuckler, Thaumaturge e Werecreature ha solo `btn-primary` dentro `.modal-actions`. `DetailModal` non disegna `.btn-secondary` da sé, quindi nessun bottone del piede dipendeva dai globali tolti.
  - Il solo archetipo con secondari è lo Spadaccino: i suoi `test-buttons` (Ottieni/Perdi Panache, righe 324-333) stanno dentro `.swashbuckler-archetype-modal-content` (riga 122), quindi `:where(.swashbuckler-archetype-modal-content) .btn-secondary` li prende.
  - Psichico e Taumaturgo archetipo non hanno secondari.
- **Specificità e ordine** (come nella #605).
  - `:where(.swashbuckler-archetype-modal-content) .btn-secondary` vale 0,1,0, come prima, ed è caricato dopo `components.css`, quindi batte la base. Il suo `border: none` toglie il bordo della base. L'hover 0,3,0 batte `.btn-secondary:hover` (0,2,0).
  - `.btn-secondary:where(:not(.btn))` (0,1,0) sta in `components.css`, importato da `index.css` dopo `design-tokens` e `layout`. Ho controllato le classi che accompagnano `btn-secondary` senza `.btn` nei TSX:
    - `modal-btn` (desktop.css), `item-activation-chip` (item-activations.css) e `btn-small` (guardian-modal.css) sono definite con imbottitura e raggio a pari specificità in file caricati dopo, quindi vincono;
    - nessuna è definita in `layout.css`.
  - L'imbottitura 8/16 e il raggio 4 sono gli stessi che i globali tolti davano su tutta la scheda, quindi sulla scheda la forma non cambia.
- **Animista.** La regola `.detail-modal:has(.animist-modal-content) .modal-actions > .btn-secondary` non serve più.
  - Correggeva «Annulla» bianco su azzurro, che veniva dai globali.
  - Le regole di riparo rimaste (B1) partono tutte dal proprio contenitore e non arrivano al piede dell'Animista, che ora prende la base (13,98:1).
  - Il tetto 85→83 corrisponde ai due selettori tolti.
- **Guardia anti-ritorno** (`classiCondiviseModali.test.ts`).
  - Fallisce con un `.btn-secondary` nudo (anche `button.btn-secondary` e con pseudo-classi) in ogni CSS tranne `components.css`.
  - Nei CSS caricati con la scheda e in quelli d'archetipo fallisce se il selettore non parte dal contenitore.
  - In più controlla la forma della base e il contrasto di base, hover e Spadaccino.
  - Insieme al tetto per i `*-modal.css` lazy, i casi ragionevoli sono coperti.
  - Il `resolved` ricorsivo dei token è un miglioramento.
- **Contrasti delle linguette:** Pistolero `#b34700`, Taumaturgo `#a85410`, Mutaforma e forma scelta `#c0392b`. Le misure e i test sono del delegato, che ha visto rossi i test prima del fix.
- **Chip di prova:** `button.item-activation-chip { min-height: 24px }` sopra 768 px. Sotto valgono i 44 px della scheda.
- Il refuso `#2980b9b` (colore non valido) dell'hover dello Spadaccino è sparito.

## Note

- Mi aspetto che fuori dalla scheda i `btn-secondary` senza `.btn` (GMItemLibrary nelle pagine GM, CustomItemModal) prendano ora sempre imbottitura 8/16 e raggio 4 dalla base. Prima l'avevano solo dopo aver aperto una scheda, perché i CSS d'archetipo restavano caricati. Non l'ho visto a schermo: va provato nel browser, riga 6.
- Nel test mancano due spazi (`animist: 83,barbarian`, `',(file`). È solo estetica e lint passa.
- Il report del delegato segnala che `.btn-small` è ancora globale in `guardian-modal.css`. È preesistente, da sistemare in un lotto a parte.

## Da ricontrollare nel browser

1. Finestra dell'archetipo Spadaccino (Dedizione), IT, 1440 e 375: «Ottieni Panache» / «Perdi Panache» azzurro scuro `#1f6fb2`, al passaggio del mouse `#185a91`, senza bordo; «Chiudi» del piede invariato.
2. Finestre degli archetipi Psichico, Taumaturgo, Pistolero, Mutaforma: piede «Chiudi» invariato; linguetta attiva più scura e leggibile; Mutaforma, forma «Umanoide» scelta più scura.
3. Finestra dell'Animista: «Annulla» nel piede grigio-blu leggibile; nessuno sbordo a 375.
4. Scheda senza aver aperto finestre, poi dopo aver aperto lo Spadaccino archetipo: i secondari fuori dalla finestra (finestra di classe dello Psichico: Amp; Spadaccino di classe: «Perdi Panache»; soffio del Draghetto) restano grigio-blu in entrambi i casi (prova che il globale non torna).
5. PF del compagno (Campione o Druido) e finestra del Guerriero: oggi azzurri (B1); dopo il fix di B1, come deciso.
6. Pagina GM, libreria oggetti (GMItemLibrary) e oggetto personalizzato: i secondari hanno forma 8/16 e raggio 4 anche se la scheda non è mai stata aperta, nessuno sbordo.
7. Finestra del Discepolo del Drago, 1440 e 375: nomi dei talenti, spunte e informazioni sul drago scuri e leggibili sui riquadri chiari.
8. Oggetto con attivazione e chip di prova (tiro di chi usa l'oggetto), 1440: chip alto almeno 24 px, imbottitura 2/8.

## Comandi eseguiti

Solo letture: `git diff/show/grep` e uno script Node nello scratchpad sull'albero della head, che elenca le classi che accompagnano `btn-secondary` senza `.btn` e dove sono definite. Nessun test lanciato e nessuna prova nel browser.
