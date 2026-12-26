# Fase 6: ricontrollo QA dei fix QF1-QF3 (lista chiusa)

Un solo giro di ricontrollo sui fix del QA senza sessione GM (report in `docs/gm-dashboard/qa/`). Solo report, nessun fix. Kit: [docs/QA-PLAYBOOK.md](../QA-PLAYBOOK.md). Interfaccia in **italiano** (salvo dove indicato). Profilo pulito salvo R2/R4 (bestiario con almeno 4 mostri: copiarli dall'archivio). Ogni percorso: esito OK/KO, passi, atteso/osservato, screenshot, file sospetto, gravità.

Desktop = 1440 px; mobile = 375 px (R5 anche 390 px).

| # | Dove | Cosa fare | Atteso |
|---|---|---|---|
| R1 | `/gm/monsters?tab=archive` | Goblin Warrior → Élite → anteprima; ripetere da Editor Bestiario e tab Combattimento su una copia | Nessuno scorrimento orizzontale (mobile: `scrollWidth` = 375); «Salva … nel mio bestiario» e «Annulla» visibili; «Tiro Segreto GM» su una riga; desktop: pulsante a destra del titolo |
| R2 | Archivio → Amalgamite, Aapoph Granitescale, Angelic Chorus | Leggere i tratti dei Colpi, la nota sotto i pulsanti d'attacco, toccare un dado nel testo (Aapoph «1d4»), leggere il tile PF di Angelic Chorus | Tratti «Letale 2d8» / «Gittata N m» (non Deadly/Range, non ft); nota «letale 2d8» visibile inline; dado nel testo con area ≥ 40 px su mobile, desktop alto come prima; PF «210 · (4 segments); Thresholds 140 (3 segments), 70 (2 segments)» (niente «Thresholds 210») |
| R3 | Profilo pulito, archivio | «Copia nel mio bestiario» su una creatura → tab Combattimento | Statblock della copia, non «Nessun mostro» |
| R4 | `/gm/monsters?tab=combat` e intestazione | Mobile 375 e 390, IT ed EN: select «Mostro selezionato» con 4+ mostri; tre tab di modo | Select dentro il riquadro, niente scorrimento orizzontale; etichette delle tab intere (a capo), nessuna parola spezzata |
| R5 | Archivio | Mobile: clic su una creatura; poi clic su un'altra e risalire subito alla lista. Livelli: max 2 rimasto, min 5 → Tab → max 10 → fuori; poi min 8, max 3, fuori dalla coppia | Il dettaglio scorre in vista; risalendo subito la pagina NON torna giù; desktop: nessun salto. Livelli: 5-10 senza scambi intermedi; 8/3 → campi 3 e 8 con nota, «Azzera filtri» la toglie |
| R6 | GM > Incontri | Salvare un incontro con 1 creatura e 1 pericolo; Importa da file con 0 nuovi e 1 diverso, poi con 1 nuovo; avviare l'incontro | Riga «1 creatura · 1 pericolo»; con 0 nuovi niente «solo i nuovi», solo «sovrascrivi i diversi (1)»; con 1 nuovo «Importa solo i nuovi (1)»; messaggio di avvio al singolare |
| R7 | Mobile, editor «Nuovo incontro» | Misurare i campi Nome, Quante, Nota, Livello e Nome del pericolo | Altezza ≥ 40 px, nessun overflow orizzontale, select e pulsanti allineati |
| R8 | Statblock (Combattimento) e cheat sheet (prova semplice), dadi 3D attivi | Tirare Percezione, un TS, un attacco, un danno, una prova semplice; poi lanciare un secondo tiro prima che il primo si fermi | Durante il volo «…» / «In attesa dei dadi…», nessun esito; a dadi fermi totale ed esito coincidono con i dadi; il primo tiro, sostituito, mostra un valore definitivo (non resta «…»). Console senza errori |

Fuori lista: il pannello dadi a schermo intero su mobile (B448, seguito).
