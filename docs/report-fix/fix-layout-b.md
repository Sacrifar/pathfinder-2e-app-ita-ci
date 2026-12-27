# Fix layout B — contrasti insufficienti (bug 3-7 del controllo L7)

Sessione delegata, branch `claude/fix-layout-b-c4c12c`, base `test/controlli-audit`. Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.
Solo CSS: nessun `.tsx`, nessun `!important`, nessun token globale cambiato.

## Colori prima/dopo e file

Contrasto = rapporto WCAG sul fondo reale misurato da `qa:layout`.

| # | schermata / elemento | prima | dopo | file e motivo |
|---|---|---|---|---|
| 3 | Cineticista `span.kineticist-element` | bianco su `#4a9eff` = 2,75 | bianco su `--desktop-accent-blue-strong` (`#1a6fd0`) = 4,97 | `kineticist-modal.css`: il token esiste già proprio per "sfondo con testo bianco ≥ 4,5"; stessa tinta blu, più scura |
| 4 | Evocatore `div.eidolon-tradition > span` (e `.eidolon-ability span`, stessa regola) | `#8e44ad` su fondo scuro = 2,75 | `#c39bd3` = 7,4 su #1a1a1a (5,9 su #2d2d2d) | `summoner-modal.css` (regola `.eidolon-tradition span`): viola più chiaro, resta viola |
| 4 | Evocatore `h2.section-title` | `#8e44ad` = 2,97 | `#c39bd3` = 7,4 | `summoner-modal.css` (regola `.section-title`, che è globale: vedi nota sotto) |
| 5 | Mago `span.badge` (tab: spunta, conteggi) | bianco su oro `#d4af37` = 2,10 | `--desktop-bg` (`#0d0d0d`) su oro = 9,2 | `wizard-modal.css`: `.wizard-tab .badge` e, stessa coppia colori, `.selected-badge` (non nel giro QA ma stesso difetto) |
| 6 | Investigatore `button.investigator-tab.active` | bianco su `#3498db` = 3,15 | bianco su `--desktop-accent-blue-strong` = 4,97 | `investigator-modal.css` |
| 7 | Selettore talenti `span.item-category` ("Classe") | `#c42b2b` su #1a1a1a = 3,09 | `#ff6b6b` = 6,3 (5,0 su #2d2d2d) | `desktop.css`, vedi sotto |
| 7 | Lista incantesimi `span.spell-row-actions` (intestazione "AZIONI" e "—" delle righe senza azioni) | `#c42b2b` = 3,09 | `#ff6b6b` = 6,3 | `desktop.css`, vedi sotto |

### Perché `desktop.css` (deviazione dal brief)
Il brief vieta `desktop.css` ma elenca tra i file modificabili "il CSS del selettore talenti e della lista incantesimi che contiene `.item-category` / `.spell-row-actions`": per CSS-MAPPA (sez. 1) sono entrambi in `desktop.css`, quindi le due regole stanno lì. Sono due blocchi nuovi, isolati, accanto alle regole `.browser-item .item-category` e `.spell-row-actions`: non toccano la strip `.character-tab` (non l'ho aperta). Il rosso `--desktop-accent-red` NON è cambiato (è usato altrove: pulsanti, bordi).
- `.browser-item .item-category { --desktop-accent-red: #ff6b6b; }`: il colore arriva da `style={{ color: getCategoryColor(...) }}` nel `.tsx` come `var(--desktop-accent-red)`; uno stile in linea batte qualsiasi regola, ma una variabile CSS ridefinita sull'elemento stesso è letta dallo stile in linea. Niente `!important`, niente modifica al `.tsx`. Vale solo per l'etichetta di categoria nelle righe del browser (non per il pannello di dettaglio `FeatBrowser.tsx:891`, non segnalato).
- `.spell-row-actions:not(.clickable) { color: #ff6b6b; }`: copre l'intestazione "AZIONI", il rango e i "—". Le celle cliccabili (icona azione) restano come prima.

### Nota sulla specificità di `.section-title`
`.section-title` è definita senza contenitore in molti `*-modal.css` (animist, barbarian, champion, summoner, wizard…): è globale e vince l'ultimo file caricato. La mia modifica cambia il colore della regola del Evocatore (la sola che era flaggata); controllo successivo sugli altri modali: vedi "Controllo Strega, Necromante, Guerriero" sotto (nessun effetto visibile; i modali di classe sono caricati in modo pigro, quindi il CSS dell'Evocatore arriva solo dopo aver aperto quel modale). Se un altro modale carica `summoner-modal.css` e non definisce il suo `.section-title`, il titolo diventa viola chiaro invece di viola scuro (miglioramento di contrasto, non testato visivamente).

## Esito `qa:layout`

Server `vite --port 5242` (5192 era occupata da un'altra sessione; fermato a fine lavoro). Schermate: `classe-kineticist, classe-summoner, classe-wizard, classe-investigator, selettore-talenti, incantesimi`.
- `--vp desktop,mobile` (12 schermate): 0 voci `contrasto`; baseline 355 → 342 con `--abbassa`. Prima dell'ultimo ritocco restavano 7 "—" di `.spell-row-actions` rossi (stessa classe): corretti con `:not(.clickable)`, riverificato.
- `--vp 1280,1024,768,360` (24 schermate): 0 voci `contrasto`; baseline 342 → 322. In totale 33 voci `contrasto` tolte dalla baseline (355 → 322), nessuna altra voce toccata (diff della baseline = solo righe `contrasto`).
- Restano a baseline (non di questo lotto): `testo-fuori-box` su `span.spell-row-actions` "AZIONI" (bug 8), `schermata-vuota` a 768 (bug 1), `testo-piccolo`, ellissi. 0 nuove voci, 0 errori di script.

## Controllo Strega, Necromante, Guerriero (richiesto dal coordinatore)

`qa:layout --solo classe-witch,classe-necromancer,classe-fighter --vp desktop,mobile`, senza `--aggiorna`: 6 schermate, 0 errori, **0 voci nuove, 0 aumentate** (restano solo 2 `testo-piccolo` già in baseline, nessun `contrasto`). Scatti prima (CSS di `f21fb6dd`) e dopo a 1440 di ciascun modale: **tutti e tre identici pixel per pixel**, quindi la modifica non ha effetto visibile su di loro. Il Guerriero ha un proprio `.section-title` (`fighter-modal.css:79`, usato nel suo modale) ed è invariato. Limite: nelle schermate il CSS dell'Evocatore non è caricato (modali pigri), quindi non ho provato la sequenza "apro Evocatore e poi Guerriero nella stessa sessione": l'Evocatore già prima rendeva `.section-title` globale viola, ora viola più chiaro, mai peggio di prima.

## Scatti prima/dopo (1440 e 375)
Fatti con `scatti.mjs salva`/`confronta` sulle 6 schermate: tutte `DIVERSA` ma solo per lo 0,02–1,4 % dei pixel (le zone ricolorate), `incantesimi@375` uguale (la mobile non mostra l'intestazione). Immagini: `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_7520f03c-434e-41f4-b9b8-2a63ee4faf55\fix-layout-b\{prima,dopo}\<schermata>@<larghezza>.png`. Letti a vista: pulsante "Panoramica" dell'Investigatore blu più scuro ma ancora blu; "Aria" del Cineticista blu intenso con testo bianco leggibile.

## Da ricontrollare nel browser
- Modale Cineticista (nome classe nell'intestazione → Panoramica), 1440 e 375: pillole degli elementi blu scuro, testo bianco leggibile.
- Modale Evocatore → Panoramica: titolo "Evocatore" e riga tradizione dell'eidolon in viola chiaro; tab Eidolon: `.eidolon-card .eidolon-name` è ancora `#8e44ad` (non flaggato, non toccato).
- Modale Mago: badge delle tab (spunta Scuola/Tesi, conteggi Grimorio/Talenti) oro con testo scuro; tab Scuola con una scuola scelta (`.selected-badge`, non coperto dal QA).
- Modale Investigatore: tab attiva blu; badge `.investigator-tab .badge.active` verde `#27ae60` con testo bianco non toccato (non flaggato).
- Selettore talenti (scheda → slot talento): etichetta "Classe" rosso chiaro; pannello di dettaglio a destra ha ancora il rosso pieno.
- Tab Incantesimi (desktop 1440): intestazione "AZIONI", "—" e rango rosso chiaro; icone azione cliccabili invariate.
