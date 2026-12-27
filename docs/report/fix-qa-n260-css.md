# fix-qa-n260-css — QA n260, fuori lista basso 6 (`.section-title` globale)

## Esito
Fatto. Branch `claude/fix-qa-n260-css` da `lavoro/migliorie-6` (`47cba788d`), PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/604. Un titolo di finestra ha ora lo stesso aspetto qualunque finestra sia stata aperta prima. I titoli e i riquadri poco leggibili di undici finestre sono corretti.

## File e comportamento
- 21 CSS di finestra (`animist`, `barbarian`, `champion`, `cleric`, `commander`, `druid`, `fighter`, `guardian`, `gunslinger`, `gunslinger-archetype`, `inventor`, `magus`, `monk`, `psychic-archetype`, `ranger`, `summoner`, `swashbuckler`, `swashbuckler-archetype`, `thaumaturge-archetype`, `werecreature-archetype`, `wizard`): ogni selettore con `.section-title`, `.subsection-title`, `.class-description`, `.class-info`, `.filter-group` comincia con `:where(.<finestra>-modal-content)` (Ranger: `.ranger-modal`). Comprese le regole con antenato (`.key-features .section-title` e simili) e quelle in `@media`. Nel primo commit (`fb6cecf0d`) le dichiarazioni non cambiano; i colori e i fondi cambiati dopo, in 11 finestre, sono nella sezione «Titoli schiariti».
- `champion-modal.css`: regola nuova `.subsection-title` (titolo del compagno), che il Campione non aveva.
- `desktop.css`: regola nuova `.dragonet-breath-card .subsection-title` per le carte del Soffio del Draghetto, dei Frammenti Mentali e dello Sputo nella linguetta Azioni. Prima prendevano il rosso scuro del Mannaro.
- Regola globale rimasta: solo `.section-title` in `components.css:1025` (documentata in CSS-MAPPA).
- `classiCondiviseModali.test.ts` (nuovo, 24 test, in `test:guardie`): nessun selettore senza contenitore; ogni finestra o carta che disegna un titolo ha una regola propria; ogni contenitore esiste nel TSX; i colori e i fondi corretti restano leggibili. Estende il controllo B2 dell'Esemplare a tutti i CSS; il test dell'Esemplare resta com'è.
- `MagicalItemsPanel`: non lo disegna nessuno, **non toccato**. Usa `.section-title` e, se tornasse in uso, avrebbe solo la base di `components.css`.
- Nessun TSX modificato.

### Elenco delle regole che erano globali (riga sulla base `47cba788d`)
Fra parentesi dimensione e colore sulla base. Le proprietà complete sono in `git show fb6cecf0d`, dove cambia solo il selettore.

| File | Righe e selettori |
|---|---|
| components.css | 1025 `.section-title` (resta globale) |
| animist | 68 `.class-info`, 74 `.section-title` (28px #6b4c9a), 84 `.subsection-title` (20px #7b5ba8), 94 `.class-description`, 739 `.section-title` in @media ≤480 (22px) |
| barbarian | 101 `.section-title` (16px, colore ereditato), 143 `.subsection-title` (14px) |
| champion | 80 `.class-info`, 87 `.class-info .section-title` (18px), 93 `.class-description`, 107/159/205/251/350 `.key-features`, `.cause-section`, `.stats-summary`, `.reaction-header`, `.aura-base .section-title`, 554 `.section-title` (16px) |
| cleric | 62 `.class-info`, 69 `.class-description`, 76 `.section-title` (16px) |
| commander | 66 `.class-info`, 70 `.section-title` (24px #2c3e50), 79 `.subsection-title` (18px #34495e), 87 `.class-description` (#555), 226/232/238/516/520 `.filter-group` |
| druid | 67 `.class-info`, 71 `.section-title` (1.5em #27ae60), 78 `.subsection-title` (1.2em #2ecc71), 85 `.class-description`, 354 `.companion-stats .subsection-title` |
| fighter | 72 `.class-info`, 79 `.class-description`, 86 `.section-title` (16px), 387 `.subsection-title` (14px) |
| guardian | 71 `.class-info`, 79 `.class-description`, 510 `.section-title` (20px #D4AF37), 597 in @media ≤480 (16px) |
| gunslinger-archetype | 68 `.section-title` (1.5em #d35400), 75 `.subsection-title` (1.2em #e67e22) |
| gunslinger | 60 `.class-info`, 64, 71, 78 (come sopra; 331 era già limitata, #ffb26b) |
| inventor | 62 `.class-info`, 66 (#d35400), 73 (#e67e22), 80 |
| magus | 124 `.section-title` (1.25rem bianco), 207 `.study-abilities .section-title`, 409 e 585 `.spellstrike-feats`/`.defensive-feats .subsection-title` |
| monk | 123 `.section-title` (1.25rem #333), 199 `.subsection-title` (1rem) |
| psychic-archetype | 72 (1.5em #9b59b6), 79 (1.2em #8e44ad) |
| ranger | 77 (20px #52a8b8), 84 (16px #d4a574) |
| summoner | 62 `.class-info`, 66 (#c39bd3), 73 (#9b59b6), 80 |
| swashbuckler-archetype | 72 (#8e44ad), 79 (#9b59b6) |
| swashbuckler | 64 `.class-info`, 68 (#ffb4a8), 75 (#ff8a7a), 82 |
| thaumaturge-archetype | 72 (#e67e22), 79 (#d35400) |
| werecreature-archetype | 72 (#e74c3c), 79 (#c0392b) |
| wizard | 62 `.class-info`, 69 `.class-description`, 76 (16px), 83 (14px) |

## Cosa cambia a vista rispetto a prima
A scheda appena aperta vinceva `werecreature-archetype-modal.css` (arriva con la scheda): per questo il QA vedeva rosso 24 px.
- Finestre d'archetipo Pistolero, Spadaccino, Psichico, Taumaturgo: dal rosso del Mannaro al proprio colore.
- Magus (due riquadri dei talenti) e Monaco (linguetta Qi): il sottotitolo perde i 15 px di margine sopra, che venivano dal Mannaro.
- Monaco, linguetta Qi: sottotitolo chiaro come il resto del riquadro, ora arancio scuro (prima titolo rosso su arancio-giallo).
- Carte della linguetta Azioni: 14 px bianco (prima 19,2 px rosso scuro). Campione, titolo del compagno: 14 px chiaro.
- Le finestre di classe alla prima apertura sono come prima, salvo i colori schiariti di Comandante e Animista (sezione «Titoli schiariti»).
- I colori delle finestre d'archetipo qui sopra sono quelli poi schiariti: vedi la stessa sezione.

## Comandi eseguiti
- `npx vitest run classiCondiviseModali.test.ts ExemplarModal.temaScuro.test.ts` (maxForks=2): 28/28 verdi.
- Unito `origin/lavoro/migliorie-6` con la #603 (`ccefd35aa` e successivo), senza conflitti; ricalcolo dei contrasti sullo stato unito: nessun titolo sotto 4,5.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (area, `tsc -b` 0 errori, eslint, fixture QA, misure CSS).
- test:guardie: verde in 463 s (principale 4415 test, 30 saltati; audit 160; isolati 7).

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in due lingue: n.a., nessun testo.
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: sì, valori calcolati a 1440 e 375; browser non aperto.
9. Doppia applicazione: n.a.
10. Report come il codice: sì, conteggi dal diff.
11. Regola dal manuale: n.a.
12. Advisor: sì, tre volte (sezione «Advisor»).
13. Estensione ad altri oggetti: sì, tutte le 21 finestre elencate sopra.
14. Test di tutta l'area: sì per i test che leggono questi CSS per queste classi (Esemplare e nuovo); il resto con test:guardie.
15. Tutte le strade: sì, lettori delle classi: i TSX delle finestre, `ClassCompanionPanel`, le tre carte di `ActionsPanel`, `BarbarianBlastCards`, `MagicalItemsPanel`.
16. Collisioni: sì, controllate le regole di altri CSS che colpiscono gli stessi titoli (sotto, «Non verificato»).

Altri lettori controllati: quelli della riga 15.

## Test visti rossi prima del fix
- `classiCondiviseModali.test.ts` › «ogni regola è limitata al contenitore del suo modale»: rosso sulla base (81 selettori senza contenitore).
- stesso file › «chi usa .section-title o .subsection-title ha una regola…»: nato dopo il fix; visto rosso togliendo la regola nuova del Campione («ChampionModal.tsx: .subsection-title»).
- stesso file › «il contenitore di ogni modale esiste…»: sempre verde, protegge da un contenitore scritto male.
- stesso file › «… è leggibile sul fondo scuro» (17 casi), «il bianco si legge su …» (3) e «le icone delle capacità del Qi…»: ogni caso visto rosso prima dei colori del suo giro (13, poi 8).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole nei CSS delle singole finestre perché valgono solo lì; la regola delle carte in `desktop.css` accanto a `.dragonet-breath-card`.
- **Non misurato: nessun browser.** I valori sotto («Da ricontrollare») sono calcolati dal CSS con uno script, non letti a schermo.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| titoli delle finestre | non misurato | non misurato | non misurato | non misurato |

## Da ricontrollare nel browser
Per ogni riga: aprire la finestra a scheda appena caricata, annotare colore e dimensione del titolo; poi aprire Guerriero (o un'altra finestra) e il Mannaro, tornare: **i valori devono essere identici**. Il titolo è il primo della linguetta Panoramica. «chiaro» = rgb(248,250,252). Valori in `em` con genitore a 16 px. Sotto 480 px: Animista 22 px, Guardiano 16 px; le altre come a 1440.

**Da guardare per prime** (cambiano anche i fondi):
1. `Q05-monaco-posizioni-L14` → finestra del Monaco → linguetta del Qi: riquadro arancio scuro, tutto il testo e le icone delle voci chiari e leggibili.
2. `O3S2-magus-maelstrom-L5` → finestra del Magus → Panoramica e linguetta «Colpo Magico»: riquadri magenta più scuri, testo bianco, pulsanti come prima.

Fixture per finestra (in `scripts/qa/fixtures`; scelte per classe o dedizione, non aperte da me):

| Finestra | Fixture |
|---|---|
| Animista | `Q15-animista-forest-heart-L16` |
| Barbaro | `O3S1-barbaro-spirito-L12` |
| Campione | `G-campione-aura-L14` |
| Chierico | `G-chierico-L5` |
| Comandante | `O3S2-comandante-stendardo-L5` |
| Druido | `O3S1-druido-forma-L12` |
| Esemplare | `Q20-esemplare-ikon-L10` |
| Guerriero | `Q40-guerriero-spadaccino-evasiveness-L12` |
| Guardiano | `QLV-01-guardiano-L4` |
| Pistolero | `QLV-06-pistolero-L8` |
| Inventore | `O3S4-inventore-sovraccarico-L5` |
| Magus | `O3S2-magus-maelstrom-L5` |
| Monaco | `Q05-monaco-posizioni-L14` |
| Ranger | `O3S2-ranger-compagno-L16` |
| Evocatore | `D-evocatore-eidolon-L5` |
| Spadaccino | `Q19a-spadaccino-panache-L16` |
| Mago | `O3S2-mago-risorse-L10` |
| Archetipi Pistolero, Psichico, Spadaccino, Taumaturgo, Mannaro | `QFA-24-guerriero-dedizioni-modali-L12` |
| Carte della linguetta Azioni e titolo del compagno in Campione e Comandante | nessuna fixture individuata |

| Finestra | `.section-title` | `.subsection-title` |
|---|---|---|
| Animista | bianco 28 px (17,4; prima 2,6) | nei riquadri chiari #7b5ba8 20 px (5,4); Pratica e Talenti bianco (17,4; prima 3,2) |
| Barbaro | chiaro 16 px | chiaro 14 px |
| Campione | chiaro 18 px (primo riquadro), 16 px gli altri | compagno: chiaro 14 px |
| Chierico | chiaro 16 px | — |
| Comandante | bianco 24 px (17,4; prima 1,6); descrizione grigia (7,5; prima 2,3) | Panoramica #34495e 18 px su riquadro chiaro (8,8); Stendardo e compagno bianco (17,4; prima 1,9) |
| Druido | #27ae60 24 px | #2ecc71 19,2 px |
| Esemplare | bianco 24 px | bianco 18 px |
| Guerriero | chiaro 16 px | chiaro 14 px |
| Guardiano | #d4af37 20 px | — |
| Pistolero (archetipo) | bianco 24 px (17,4; prima 4,2) | #e67e22 19,2 px |
| Pistolero | #ffb26b 24 px | #e67e22 19,2 px |
| Inventore | bianco 24 px (17,4; prima 4,2) | #e67e22 19,2 px |
| Magus | bianco 20 px sul riquadro magenta più scuro (4,9; prima 4,3); anche linguetta «Colpo Magico» | #2b2b2b 18 px |
| Monaco | #333 20 px (su riquadro chiaro) | linguetta Qi: riquadro arancio scuro; titolo, saldo, nota, «Capacità» e voci con icona tutti chiari e leggibili (prima bianco su arancio-giallo) |
| Psichico (archetipo) | bianco 24 px (17,4; prima 3,7) | bianco 19,2 px (14,7-17,4; prima 2,5-3,0) |
| Ranger | #52a8b8 20 px | #d4a574 16 px |
| Evocatore | #c39bd3 24 px | bianco 19,2 px (14,7-17,4; prima 3,1-3,7) |
| Spadaccino (archetipo) | bianco 24 px (17,4; prima 3,0) | bianco 19,2 px (14,8-17,4; prima 3,2-3,7); «Bravado» resta #27ae60 (5,1) |
| Spadaccino | #ffb4a8 24 px | #ff8a7a 19,2 px |
| Taumaturgo (archetipo) | #e67e22 24 px | bianco 19,2 px (14,8-17,4; prima 3,6-4,2) |
| Mannaro (archetipo) | #e74c3c 24 px (4,6) | bianco 19,2 px (14,8-17,4; prima 2,7-3,2) |
| Mago | chiaro 16 px | chiaro 14 px |
| Azioni (Draghetto, Frammenti Mentali, Sputo) | — | bianco 14 px, margine sotto 8 px |

## Non verificato
- Niente browser: né aspetto né misure.
- **Residuo dello stesso tipo, non corretto:** `.companion-stats` ha regole senza contenitore solo in `druid-modal.css` e `ranger-modal.css`. Nel Campione e nel Comandante il riquadro del compagno (fondo e bordo) compare o no secondo quali finestre sono state aperte prima. Il titolo resta leggibile in entrambi i casi (fondi scuri).
- Restano regole di altri CSS di finestra che colpiscono alcuni di questi titoli: `.feats-display h3` (quattro CSS d'archetipo), `.abilities-section h3` (`sorcerer-modal.css`, sul Barbaro), `.panache-actions h3` e `.panache-info h3` (`swashbuckler-archetype-modal.css`, sullo Spadaccino di classe). Dichiarano gli stessi valori della finestra colpita: nessuna differenza a vista.
- Le altre classi generiche ripetute tra finestre (`.feat-name`, `.feat-item`, `.empty-state`, `.stat-label`, `.key-features`…) restano globali: fuori da questo compito.

## Titoli schiariti (deciso dal coordinatore)
Obiettivo almeno 4,5:1 sul fondo, con le variabili del tema. Rapporti **calcolati dal CSS**, non letti a schermo. «Prima» è il colore proprio della finestra; solo dove il titolo era coperto dal Mannaro è indicato anche quello.

| Finestra, elemento | Prima | Ora |
|---|---|---|
| Comandante, titolo Panoramica | #2c3e50, 1,6 | bianco (`--desktop-text`), 17,4 |
| Comandante, descrizione della classe | #555, 2,3 | `--desktop-text-secondary`, 7,5 |
| Comandante, testo sotto «Stendardo del Comandante» (`.banner-description`) | #555, 2,3 | `--desktop-text-secondary`, 7,5 |
| Comandante, sottotitoli di stendardo e compagno | #34495e, 1,9 | bianco, 17,4 |
| Animista, titolo Panoramica | #6b4c9a, 2,6 | bianco, 17,4 |
| Animista, sottotitoli di Pratica e Talenti | #7b5ba8, 3,2 | bianco, 17,4 |
| Mannaro, sottotitoli | #c0392b, 2,7-3,2 | bianco, 14,8-17,4 |
| Psichico d'archetipo, titolo | #9b59b6, 3,7 (a scheda aperta rosso, 4,6) | bianco, 17,4 |
| Psichico d'archetipo, sottotitoli | #8e44ad, 2,5-3,0 (rosso, 2,7-3,2) | bianco, 14,7-17,4 |
| Spadaccino d'archetipo, titolo | #8e44ad, 3,0 (rosso, 4,6) | bianco, 17,4 |
| Spadaccino d'archetipo, sottotitoli | #9b59b6, 3,2-3,7 (rosso, 2,7-3,2) | bianco, 14,8-17,4 |

- I sottotitoli nei riquadri chiari di Comandante (Tattiche, Stendardo in Panoramica: 8,8) e Animista (5,4) restano com'erano. Nell'Animista la regola usa `>` perché `.practice-management` contiene tre riquadri bianchi.
- Mannaro, titolo di sezione #e74c3c: 4,6, lasciato.
- Descrizioni: ho usato `--desktop-text-secondary`, come Esemplare, Guerriero e Mago.

### Secondo giro (le altre sei finestre)
| Finestra, elemento | Prima | Ora |
|---|---|---|
| Pistolero d'archetipo, titolo | #d35400, 4,2 | bianco, 17,4 |
| Inventore, titolo | #d35400, 4,2 | bianco, 17,4 |
| Evocatore, sottotitoli | #9b59b6, 3,1-3,7 | bianco, 14,7-17,4 |
| Taumaturgo d'archetipo, sottotitoli | #d35400, 3,6-4,2 | bianco, 14,8-17,4 |
| Magus, due riquadri «Colpo Magico» (testo bianco) | sfumatura #E91E63→#C2185B, 4,3-5,9 | #D81B60→#AD1457, 4,9-7,0 |
| Monaco, linguetta Qi, tutto il riquadro (testo bianco) | sfumatura #FF9800→#FFC107, 2,2-1,5 | #7C2D12→#78350F, almeno 4,5 anche sulle voci con velo bianco e testo al 90% |

- Nei due riquadri colorati il testo era già bianco: ho scurito il fondo (non ci sono variabili del tema per magenta e arancio).
- Qi: l'icona delle voci aveva `color: #333` per le carte chiare; sul fondo scuro sarebbe sparita, ora eredita il bianco.

Nessun `.section-title`, `.subsection-title` o `.class-description` di finestra resta sotto 4,5 nel calcolo. Non ho passato in rassegna gli altri testi delle finestre.

## Advisor
1. Prima di scrivere: `:where` per non alzare la specificità, contenitori verificati uno a uno, carte fuori dalle finestre.
2. Scoperto che i CSS d'archetipo arrivano con la scheda: confronto «prima/dopo» e regole per carte e compagno.
3. A lavoro chiuso: allineati report e PR, fixture per le righe del browser, residuo `.companion-stats`.

## Candidato strumento
- `var(--…)` mai definita in nessun CSS (`--desktop-text-primary`, `--desktop-panel-bg`) → test che confronta le variabili usate con quelle dichiarate.
- Classi generiche ridefinite senza contenitore in più CSS di finestra → estendere `SHARED` in `classiCondiviseModali.test.ts` a lotti.
