# fix-qa-n260-compagno: l'aspetto dipendeva dalle finestre aperte prima

Residuo di `fix-qa-n260-css.md`. Branch `claude/fix-qa-n260-compagno`, base `lavoro/migliorie-6` (`1d54b4e00`), PR #605.

## Esito
- Riquadro e griglia del compagno non dipendono più dalle finestre aperte prima (Druido, Ranger, Campione, Comandante).
- Nei CSS delle finestre aperte a richiesta ogni regola su una classe disegnata anche altrove comincia dal contenitore: 25 file, circa 600 selettori. `:where` non cambia la specificità.
- Contrasto del compagno: almeno 4,8:1 nel Druido; pulsanti dei PF 5,3:1 nelle quattro finestre.
- Le regole tra finestra e finestra restano in questa PR (scelta del coordinatore).
- Revisione della #605, M1: `.info-row` del Barbaro limitata alla sua finestra (cambiava le righe Mani e Categoria del dettaglio di un'arma).
- QA n261, punti 1, 2, 4 e 5: tutto ad almeno 4,5:1, calcolato dal CSS.
- Tattiche e tasto Furia sulla scheda hanno un CSS proprio, con l'aspetto che prendevano in prestito.
- Revisione della #605, B1: guardia senza elenco di classi. Per file un tetto ai selettori fuori contenitore (1.651 in 32 file, si può solo abbassare) e incrocio con i `className` dei sorgenti: nessuno di quei selettori può colpire fuori dalla sua finestra. Oggi 0 casi e 0 eccezioni; sui CSS di partenza (`1d54b4e00`) ne trova 557, `.info-row` compresa.

## File e comportamento
- 25 `*-modal.css` di `src/styles`: selettori limitati (`.stat-*`, `.btn-*` del Guardiano, carte, `.feat-*`, `.feature-*`, linguette, incantesimi, tattiche, ecc.). I gruppi misti del Magus, Monaco, Oracolo e Druido sono stati spezzati o prefissati membro per membro.
- `druid-modal.css`, `ranger-modal.css`: regole del compagno limitate. La griglia del Druido era scritta `.stat-grid`, classe che nessuno disegna; tolta la sua regola a due colonne sotto 600px, mai applicata.
- `champion-modal.css`, `commander-modal.css`: regole proprie per riquadro, griglia, avviso, attacchi, abilità.
- Contrasto: Druido etichette `#bdc3c7` (3,3 → 5,2), valori `#58d68d` (3,2 → 5,1), targhette `#a04000` (2,8 → 6,5). `.companion-hp-controls .btn-secondary` `#1f6fb2` nelle quattro finestre (3,2 → 5,3).
- `classiCondiviseModali.test.ts`: guardia sui CSS delle finestre, riquadro del compagno, contrasti.
- `ExemplarModal.temaScuro.test.ts`: i selettori `.no-results` e `.no-feats` hanno ora il prefisso; il test segue il nuovo nome, il controllo sul colore è lo stesso.
- `CSS-MAPPA.md`: quattro righe.
- `barbarian-modal.css`: `.info-row` limitata.
- `commander-modal.css`: menu dei filtri e tendina con i colori del tema (era bianco su bianco); contatori delle linguette chiari su pastiglia scura (1,3 → 15:1).
- `animist-modal.css`: menu «Apparizione come Famiglio» e tendina, stesso rimedio.
- `magus-modal.css`: linguette grigio chiaro, attiva bianca; etichette dello studio bianche (2,2:1 prima); pulsanti blu della Panoramica `--desktop-accent-blue-strong` (3,2:1 prima). Il pulsante rosso scuro della Cascata si leggeva già.
- Cinque CSS d'archetipo (Pistolero, Psichico, Spadaccino, Taumaturgo, Mannaro): distintivo «Livello N» bianco su `--desktop-bg-tertiary`. Il QA ha visto lo Spadaccino, ma il rosso su rosso viene dalla `.feat-level` globale dell'ultimo CSS caricato, quindi valeva in tutte e cinque.
- `tactics-panel.css` e `rage-toggle.css` (nuovi), importati da `TacticsPanel.tsx` e `RageToggle.tsx` (che ha ora anche la classe `rage-toggle`). Differenze dal prestito: icona delle azioni e tasto Prepara scuri (sulla carta bianca erano bianchi), «nessuna tattica» col grigio del tema, passaggio del mouse del tasto Furia più scuro (era 3,8:1).

## Lavoro futuro: i 191 selettori globali
Sono nei CSS importati con la scheda: `custom-item`, `custom-pack`, `dragon-disciple`, `ghost`, `gunslinger-archetype`, `plan-choice`, `psychic-archetype`, `swashbuckler-archetype`, `thaumaturge-archetype`, `werecreature-archetype` (tutti `*-modal.css`). Caricati sempre e nello stesso ordine: non dipendono da cosa si apre, ma restano stili globali (per esempio `.btn-secondary` bianco su `#3498db`, 3,2:1, che veste anche «Termina Furia» sulla scheda). Scelta del coordinatore: nessun lotto adesso.

Sono quelli che possono colpire elementi disegnati fuori dalla loro finestra:

- `custom-item-modal.css` (18): `.custom-item-modal`, `.custom-item-modal .modal-content`, `.custom-item-modal textarea`, `.custom-item-modal .modal-close`, `.custom-item-modal .modal-footer button`, `.custom-item-modal .form-group input:not([type="checkbox"]):not([type="radio"])`, `.custom-item-modal .form-group select`, `.custom-item-modal button:not(.modal-close)`, `.custom-item-modal .modal-footer`, `.item-detail-content .item-usage`, `.custom-item-create-btn`, `.custom-item-mods ul`, `.custom-item-hint`, `.custom-item-activations`, `.custom-item-activation`, `.custom-item-activation-head`, `.custom-item-activation-name`, `.custom-item-activation-use`
- `custom-pack-modal.css` (13): `.cpm-toolbar`, `.cpm-list`, `.cpm-row`, `.cpm-row-actions`, `.cpm-row-actions .danger`, `.cpm-empty`, `.cpm-preview`, `.cpm-preview ul`, `.cbl-select`, `.cbl-preview`, `.cbl-applied`, `.custom-buff-library .cpm-row-actions`
- `dragon-disciple-modal.css` (5): `.resistance-value`, `.feat-list`, `.feat-item`, `.feat-name`, `.feat-status`
- `ghost-modal.css` (2): `.traits-list`, `.trait-badge`
- `gunslinger-archetype-modal.css` (31): `.archetype-info`, `.archetype-description`, `.way-display`, `.way-description`, `.way-details`, `.way-skill h5`, `.way-skill-name`, `.proficiency-grid`, `.prof-label`, `.prof-value`, `.no-dedication`, `.way-grid`, `.way-card`, `.way-card:hover`, `.way-card .way-name`, `.way-card .way-skill`, `.way-card .way-desc`, `.way-card .way-deeds`, `.deed-name`, `.feats-tab`, `.feat-count`, `.feat-list`, `.feat-card`, `.feat-card:hover`, `.feat-header`, `.feat-name`, `.feat-level`, `.feat-description`, `.no-feats`
- `plan-choice-modal.css` (4): `.selection-modal.plan-choice-modal:not(.plan-choice-modal-descriptive)`, `.plan-choice-modal > .modal-header`, `.plan-choice-modal > .modal-footer`
- `psychic-archetype-modal.css` (34): `.archetype-info`, `.archetype-description`, `.mind-description`, `.mind-source`, `.cantrip-item`, `.focus-pool-display`, `.feats-display`, `.feats-display h3`, `.feats-display ul`, `.feat-item`, `.no-dedication`, `.mind-card`, `.mind-card:hover`, `.spells-tab`, `.rank-label`, `.slot-label`, `.spells-grid`, `.spell-item`, `.cantrips-grid`, `.feats-tab`, `.feat-count`, `.feat-list`, `.feat-card`, `.feat-card:hover`, `.feat-header`, `.feat-name`, `.feat-level`, `.feat-description`, `.no-feats`, `.btn-secondary`, `.btn-secondary:hover:not(:disabled)`, `.btn-secondary:disabled`
- `swashbuckler-archetype-modal.css` (41): `.archetype-info`, `.archetype-description`, `.style-display`, `.style-description`, `.style-details`, `.style-skill h5`, `.style-skill-name`, `.bonus-value`, `.feats-display`, `.feats-display h3`, `.feats-display ul`, `.feat-item`, `.no-dedication`, `.style-grid`, `.style-card`, `.style-card:hover`, `.style-card .style-name`, `.style-card .style-skill`, `.style-card .style-desc`, `.style-card .style-bravado`, `.panache-status`, `.panache-actions`, `.panache-actions h3`, `.btn-secondary`, `.btn-secondary:hover:not(:disabled)`, `.btn-secondary:disabled`, `.panache-info`, `.panache-info h3`, `.panache-info p`, `.feats-tab`, `.feat-count`, `.feat-list`, `.feat-card`, `.feat-card:hover`, `.feat-header`, `.feat-name`, `.feat-level`, `.feat-description`, `.no-feats`
- `thaumaturge-archetype-modal.css` (25): `.archetype-info`, `.archetype-description`, `.esoterica-value`, `.dc-value`, `.feats-display`, `.feats-display h3`, `.feats-display ul`, `.feat-item`, `.no-dedication`, `.implement-card`, `.implement-card:hover`, `.implement-card .implement-name`, `.feats-tab`, `.feat-count`, `.feat-list`, `.feat-card`, `.feat-card:hover`, `.feat-header`, `.feat-name`, `.feat-level`, `.feat-description`, `.no-feats`, `.btn-secondary`, `.btn-secondary:hover:not(:disabled)`, `.btn-secondary:disabled`
- `werecreature-archetype-modal.css` (18): `.archetype-info`, `.archetype-description`, `.weakness-value`, `.feats-display`, `.feats-display h3`, `.feats-display ul`, `.feat-item`, `.no-dedication`, `.feats-tab`, `.feat-count`, `.feat-list`, `.feat-card`, `.feat-card:hover`, `.feat-header`, `.feat-name`, `.feat-level`, `.feat-description`, `.no-feats`

## Classi senza contenitore rimaste (sicure così)
- **`fighter-modal.css` `.detail-modal:has(.fighter-modal-content)`**: vale solo se dentro c'è la finestra del Guerriero.
- **Classi usate da una sola finestra**: nessun altro le disegna.
- Pulsante in fondo alla finestra del Guardiano (`btn-primary class-modal-close`, fuori dal contenitore): lo veste `desktop.css`; perde solo il sollevamento al passaggio del mouse, ora come le altre.

## Cosa prendevano in prestito (aspetto uguale a pagina appena caricata)
Questi punti non hanno una regola propria: avevano lo stile solo dopo aver aperto un'altra finestra, ora mai.

| Dove | Classi | Prestate da |
|---|---|---|
| Biografia (`BiographyPanel`) | `.quick-stats` | Oracolo, Ladro (era una sbavatura) |
| Alchimista, Barbaro, Druido, Guardiano, Ranger | `.overview-tab` | molte |
| Barbaro / Campione, Comandante, Druido | `.abilities-tab` / `.companion-tab` | Monaco / Ranger |
| Guerriero / Investigatore | `.stance-description` / `.empty-hint` | Guardiano, Monaco / Taumaturgo |
| Archetipi Pistolero / Spadaccino | `.all-ways` / `.all-styles` | classe omonima |

Tattiche e tasto Furia erano in questo elenco: ora hanno un CSS proprio.

## Cosa cambia a vista (a pagina appena caricata)
| Finestra | Prima | Dopo |
|---|---|---|
| Ranger | riquadro verde scuro | invariato, pulsanti dei PF blu più scuro |
| Druido | riquadro verde; voci una sotto l'altra | voci in colonne (una a 375), colori più leggibili |
| Campione | nessun riquadro, abilità senza targhetta | riquadro con bordo, targhette, colonne da 200px |
| Comandante | nessun riquadro, voci una sotto l'altra | riquadro con bordo, targhette, voci in colonne |

## Comandi eseguiti
- `npm test -- --run` su `classiCondiviseModali`, `ExemplarModal.temaScuro`, `layoutAlte2r.css`, `PetsPanel.classCompanion`, `PetAttackRolls.mazzoTavolo` (maxForks=2): vedi «Controlli finali».
- Script nello scratchpad: censimento dei selettori che escono dalla finestra (restano i 191 e il falso positivo del Guerriero); cascata del compagno a 1440 e 375 (nessuna differenza per ordine di caricamento); elenco dei prestiti qui sopra.
- La build non raggruppa i CSS delle finestre (`manualChunks` in `vite.config.ts` letto).

## Controlli finali
Dopo M1, QA n261 e i CSS della scheda: 28 file di test che leggono i CSS o toccano i due componenti, 293/293 verdi. Con B1 la guardia è 67/67.
test:guardie: tutto verde in 442 s (sullo stato con M1, n261, Tattiche/Furia e B1). `check:delegato --base 1d54b4e00`: VERDE, un solo avviso (lo `style={{ margin }}` che `RageToggle` aveva già, sulla riga a cui ho aggiunto la classe).

Prima delle aggiunte, sul codice di `028bb7638`:
- I 25 file di test che leggono i CSS (escluso l'audit): 250/250 verdi.
- `check:delegato --base 1d54b4e00 --allow …`: VERDE (tsc 0 errori, eslint 0, fixture QA).
- `test:guardie`: tutto verde in 432 s.

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in due lingue: n.a., nessun testo.
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: calcolato dal CSS a 1440 e 375; browser non aperto.
9. Doppia applicazione: n.a.
10. Report come il codice: sì, file dal diff.
11. Regola dal manuale: n.a.
12. Advisor: sì (sezione «Advisor»).
13. Estensione ad altri oggetti: sì, tutti i `*-modal.css` aperti a richiesta.
14. Test di tutta l'area: sì, i file qui sopra.
15. Tutte le strade: sì, contenitore controllato file per file (compresi i componenti interni delle linguette «Talenti»).
16. Collisioni: sì, tabella dei prestiti e sezione delle rimaste.

## Test visti rossi prima del fix
Tutti in `classiCondiviseModali.test.ts`:
- `classiCondiviseModali.test.ts` › ogni regola è limitata al contenitore del suo modale
- `classiCondiviseModali.test.ts` › champion / commander / druid / ranger: il riquadro del compagno ha regole proprie
- `classiCondiviseModali.test.ts` › druid-modal.css / ranger-modal.css: le regole .stat-* restano nella finestra
- `classiCondiviseModali.test.ts` › contrasti del Druido: etichette, valori, targhette, pulsanti
- `classiCondiviseModali.test.ts` › M1, rosso su `barbarian-modal.css: .info-row`
- `classiCondiviseModali.test.ts` › 16 contrasti del QA n261 (menu, tendine, contatori, Magus, distintivi)
- `classiCondiviseModali.test.ts` › «ha un CSS proprio» (Tattiche, Furia) e quattro colori sulla carta
- `classiCondiviseModali.test.ts` › nei CSS delle finestre i selettori fuori contenitore non aumentano (rosso con il tetto vuoto)
- `classiCondiviseModali.test.ts` › nessun selettore fuori contenitore può colpire elementi disegnati fuori dalla sua finestra (rosso sui CSS di partenza, 557 casi)

Non visti rossi da soli: il requisito `.companion-stats .stats-grid`, il conteggio delle quattro finestre, i contrasti dei pulsanti in Campione, Comandante e Ranger.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì.
- Elementi toccati: riquadro del compagno e, per il solo selettore, le classi comuni delle finestre.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.companion-stats` | non misurato: nessun browser | non misurato | non misurato | non misurato |
| `.stats-grid` | non misurato: nessun browser | non misurato | non misurato | non misurato |
| `.ability-badge` | non misurato: nessun browser | non misurato | non misurato | non misurato |

## Da ricontrollare nel browser
In tutte: italiano, 1440 e 375, nessuno scorrimento orizzontale, nessuna voce sovrapposta.

Nessuna fixture ha già il compagno per Campione e Comandante, e quella del Druido ha il talento ma non il tipo: le righe 2–4 lo scelgono dall'interfaccia.

| # | Fixture | Passi | Atteso |
|---|---|---|---|
| 1 | `O3S2-ranger-compagno-L16` | finestra del Ranger → «Compagno» | fondo `#1a2a1a`, bordo `#3a4a3a`, pulsanti dei PF `#1f6fb2` |
| 2 | `Q34-druido-ordine-animale-L5` | nel piano, sotto «Compagno Animale», scegliere il tipo → finestra del Druido → «Compagno» | bordo `#27ae60`, etichette grigio chiaro, valori verde chiaro, targhette marrone-arancio |
| 3 | `G-campione-aura-L14` | «Destriero Fedele» nel primo slot di classe libero, scegliere il tipo → finestra del Campione → «Destriero» | riquadro con bordo `#333333`, targhette, pulsanti `#1f6fb2` |
| 4 | `O3S2-comandante-stendardo-L5` | «Compagno del Comandante» nel primo slot di classe libero, scegliere il tipo → finestra del Comandante → «Compagno» | come la riga 3 |
| 5 | `Q34-druido-ordine-animale-L5` | finestra del Druido senza tipo → «Compagno» | solo il testo che rimanda al piano |
| 6 | `O3S2-ranger-compagno-L16` | riga 1, poi senza ricaricare aprire con altri personaggi le finestre di Mago, Guardiano, Ladro e Druido, poi di nuovo la riga 1 | tutto identico |
| 7 | `O3S2-comandante-stendardo-L5` | scheda → linguetta Azioni → Tattiche (se non ce ne sono di note, prenderne dalla finestra del Comandante) | carte bianche in griglia (una colonna a 375), nome `#2c3e50`, testo grigio scuro, icona delle azioni e tasto Prepara visibili; identico prima e dopo aver aperto la finestra |
| 8 | `Q04-barbaro-guardia-ulfen-L18` | scheda → linguetta Azioni → tasto «Entra in Furia» | riquadro con bordo `#333333`, tasto rosso con testo bianco, leggibile anche col mouse sopra; identico prima e dopo aver aperto la finestra |
| 9 | un Barbaro con un'arma | aprire la finestra del Barbaro, chiuderla, poi il dettaglio di un'arma | righe «Mani» e «Categoria» come a pagina appena caricata: padding 8px 12px, nessun bordo sotto |
| 10 | un Comandante | finestra → «Tattiche»: i due menu dei filtri, chiusi e aperti | valore scelto e voci chiari su fondo scuro |
| 11 | un Comandante | finestra: linguette «Tattiche» e «Talenti» | numeri bianchi su pastiglia scura, anche sulla linguetta attiva |
| 12 | un Animista con Famiglio Spirituale | finestra → menu «Apparizione come Famiglio», chiuso e aperto | chiaro su fondo scuro |
| 13 | `O3S2-magus-maelstrom-L5` | finestra del Magus: linguette, riquadro dello studio, pulsanti della Panoramica | linguette leggibili, attiva bianca con riga viola; «Danno» e «Incantesimo del Confluire» bianchi; pulsanti blu scuro |
| 14 | `QFA-24` con Archetipo Gratuito acceso | finestre d'archetipo Spadaccino, Pistolero, Psichico, Taumaturgo, Mannaro → «Talenti» | «Livello N» bianco su pastiglia scura |

### Una riga per finestra
Per ogni riga: (a) ricaricare la pagina, aprire la fixture e la finestra di classe, passare tutte le linguette e controllare i valori; (b) **senza ricaricare**, dalla lista dei personaggi aprire la fixture della finestra «Poi aprire», la sua finestra con tutte le linguette, tornare alla prima e riaprirla. **Atteso in (b): identico ad (a)**, colori, colonne e spaziature compresi. I valori sono letti dal CSS, non misurati; un elemento che il personaggio non disegna (per esempio il riquadro «vuoto») si salta. `--desktop-panel-bg` non esiste: dove compare, l'elemento è senza sfondo.

| Finestra | Fixture | Atteso in (a) | Poi aprire |
|---|---|---|---|
| Alchimista | `Q17a-alchimista-bombe-L12` | `.feat-badge` fondo `var(--desktop-accent-blue)`; `.progression-item` fondo `rgba(255,255,255,0.03)`; `.familiar-ability` fondo `rgba(255,255,255,0.02)` | Druido, Ladro, Strega |
| Animista | `QID-08-animista-L10-slug` | `.feat-category` fondo bianco, `h4` `#6b4c9a`; `.feats-list` gap 24px | Ranger, Taumaturgo, Ladro |
| Barbaro | `Q04-barbaro-guardia-ulfen-L18` | `.effect-value` colore `var(--desktop-text-secondary)`; `.empty-state-text` 16px | Alchimista, Monaco |
| Campione | `QID-07-campione-L8-slug` | `.feature-grid` e `.stats-grid` colonne da 150px; `.stat-item` fondo `rgba(255,255,255,0.03)` | Guardiano, Druido |
| Chierico | `Q13-chierico-fonte-divina-L12` | `.feature-grid` colonne da 180px; `.feature-card` fondo `rgba(255,255,255,0.03)`; `.empty-state` senza sfondo | Guardiano, Monaco |
| Comandante | `QFA-22-comandante-spenti-L5` | `.feats-list` padding `10px 0` | Oracolo, Ladro |
| Druido | `QFA-12-druido-spenti-L12` | `.feat-grid` colonne da 200px; `.stat-item` fondo `#34495e`; `.feat-badge` fondo `#3498db` | Ranger, Guardiano, Mago |
| Esemplare | `O3S2-esemplare-spunte-L12` | `.feats-list` padding `10px 0` | Oracolo, Ladro |
| Guerriero | `Q28-guerriero-spunte-bersaglio-L18` | `.feature-grid` colonne da 180px; `.stance-card` e `.empty-state` senza sfondo | Guardiano, Monaco |
| Guardiano | `QLV-01-guardiano-L4` | `.feature-grid` colonne da 200px; `.stats-grid` da 250px; `.stat-item` fondo `rgba(212,175,55,0.05)` | Campione, Mago |
| Pistolero | `QLV-13-pistolero-L5` | `.feat-grid` colonne da 200px | Ranger |
| Inventore | `Q17c-inventore-L20` | `.feat-grid` colonne da 200px | Ranger |
| Investigatore | `Q19b-investigatore-L9` | `.feats-section h3` `#3498db`; `.feat-category h4` `#95a5a6`; `.feat-badge` padding `6px 12px` | Psichico, Stregone |
| Magus | `O3S2-magus-maelstrom-L5` | `.feat-grid` colonne da 200px; `.empty-state` fondo `#f5f5f5`; `.ability-item` fondo bianco | Ranger, Mago, Strega |
| Monaco | `Q05-monaco-posizioni-L14` | `.stance-card` fondo bianco; `.stance-badge` fondo `rgba(255,255,255,0.2)`; `.empty-state` fondo `#f5f5f5` | Guerriero, Strega |
| Oracolo | `O3S4-oracolo-forma-ancestrale-L12` | `.quick-stats` colonne da 150px; `.skill-badge` fondo `rgba(230,126,34,0.2)`; `.stat-item` senza sfondo | Ladro, Guardiano |
| Psichico | `Q21d-psichico-L14` | `.spell-level-badge` fondo `#5dade2`; `.feats-section h3` `#5dade2` | Stregone, Taumaturgo |
| Ranger | `Q18-ranger-gittata-L8` | `.feat-grid` colonne da 180px; `.feat-category` fondo `#1a2a1a` | Druido, Strega, Magus |
| Ladro | `Q06-ladro-presa-L16` | `.quick-stats` colonne da 120px; `.skill-badge` fondo `rgba(231,76,60,0.2)`; `.stat-item` senza sfondo | Oracolo, Druido |
| Stregone | `Q11-stregone-magia-sangue-L20` | `.feat-badge` fondo `rgba(255,255,255,0.05)`; `.spell-level-badge` fondo `var(--desktop-accent-blue)` | Alchimista, Psichico, Magus |
| Convocatore | `QFA-19-evocatore-runista-psichico-spenti-L12` | `.feat-grid` colonne da 200px | Ranger |
| Spadaccino | `Q19c-spadaccino-finalizzatori-L16` | `.feat-grid` colonne da 200px | Ranger |
| Taumaturgo | `Q21b-taumaturgo-L17` | `.feats-section h3` `#9b59b6`; `.feat-badge .feat-effect` `#27ae60` | Psichico, Stregone |
| Strega | `Q14-strega-calderone-L20` | `.feat-category` fondo `#241b33`; `.familiar-ability` fondo `rgba(139,92,246,0.1)` | Ranger, Alchimista, Magus |
| Mago | `Q51-mago-gradi-talenti-archetipo-L20` | `.feature-grid` colonne da 180px; `.stat-item` e `.empty-state` senza sfondo | Guardiano, Monaco |

## Non verificato
- Niente browser: né aspetto né misure.
- I passi delle righe 2–4 non li ho eseguiti.
- La tabella dei prestiti è un minimo: lo script conta come «ha uno stile» qualunque regola che nomini la classe, e non vede le classi composte a pezzi.
- Il censimento salta `@keyframes`: un CSS di finestra può ancora ridefinire il nome di un'animazione globale (per esempio `pulse` nel Barbaro).
- La guardia non vede le classi passate in variabile (`className={stato}`) o composte a pezzi (`rank-${n}`).
- I CSS «caricati con la scheda» sono ancora un elenco nel test: uno che diventasse a richiesta va tolto di lì.
- Contrasto del resto delle finestre (solo il riquadro del compagno è calcolato).

## Decisioni richieste
Nessuna (B1: scelto dal coordinatore il tetto per file più l'incrocio con i `className`).

## Advisor
1. Prima di scrivere: limitare tutte le classi del compagno; `:where` puro; dichiarare il residuo.
2. Dopo il primo push: Druido a 375, confronto «pulito / tutti caricati», contrasti da dichiarare.
3. Secondo giro: le 242 regole tra finestre non erano sicure, quindi vanno limitate; controllare chi resta senza stile; pulsante del compagno uguale nelle quattro finestre.
