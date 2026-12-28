# Fix layout A (righe 1 e 2 di `docs/report-fix/controlli-L7.md`)

Delegato: sessione `fix-layout-a`, branch `claude/fix-layout-a-0c747f` (base `test/controlli-audit`, f21fb6dd). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.
Dev server: porta 5231 (la 5191 del brief era occupata dal server di un altro worktree), fermato a fine lavoro.

## Modifiche (tutte in `src/styles/desktop.css`)

| Punto | Regola | Perché in quel file |
|---|---|---|
| 1. Scheda vuota a 768 px | `@media (max-width: 768px) { .desktop-layout { display:none } }` → `max-width: 767px` | La regola è già in `desktop.css` (fine file). Scelto 767 e non 768 perché `CharacterSheetPage.tsx:82` passa al mobile con `useMediaQuery('(max-width: 767px)')`, `mobile-character-sheet.css` è tutto `max-width: 767px` e CSS-MAPPA dice "Preferisci 767px; a 768px+ si ha il layout desktop". Spostare il JS a 768 avrebbe tolto il mobile a 767 dal resto dei CSS. Il commento nella regola spiega l'accoppiamento. |
| 2. Tab `button.character-tab` tagliate | `.character-tabs`: `flex-wrap: wrap`; `.character-tab`: `flex: 0 0 auto` | Le regole base della strip sono in `desktop.css` (`/* ===== Tab Navigation ===== */`); `CharacterTabs.tsx` non ha stili propri. Il bottone non si restringe più sotto la larghezza del testo (nessuna ellissi), e la strip va a capo invece di scorrere (con 12-13 tab non entrano in una riga sotto ~1500 px; lo scorrimento nascondeva le tab senza indizio). Su mobile la strip non è usata (tab mobile separate). |
| (extra, scoperto dal fix 1) sotto-tab incantesimi tagliate a 768 | `.spell-subtabs`: `flex-wrap: wrap`; `.subtab-btn`: `flex: 1 0 auto; white-space: nowrap` | A 768 la scheda ora si vede e "Incantesimi di focalizzazione" risultava tagliato (`taglio`, alta, 91 px in 65). Stessa regola base in `desktop.css`; su mobile vale già `.mobile-sheet-content .spell-subtabs` (nowrap + scroll, più specifico), non toccato. |

Nessun `!important`, nessuno stile in linea, nessun `.tsx` toccato.

## Esito `qa:layout` (`--solo difesa,attacchi,impulsi,incantesimi --vp 768,1024,1280,desktop`)

- **Prova 1** (768, difesa/attacchi): nessuna `schermata-vuota` (la baseline ne aveva 17 a 768; nel primo giro ne ho tolte 4; nel secondo giro a 768 su tutte le 20 schermate sono sparite anche le altre 13: talenti, equipaggiamento, riposo, modali di classe…).
- **Prova 2** (1024/1280/1440): nessun `taglio` su `character-tab`; nessuna voce `alta` in tutto il giro (16 schermate × viewport, 0 errori di script).
- **Baseline abbassata con `--abbassa`**: 355 → 341 voci (tolte 14: 4 `schermata-vuota`@768 + 10 `taglio|character-tab` a 1024/1280/1440).
- **Voci nuove a 768 (primo giro: 83 su 4 schermate; poi, rilanciando tutte le 20 schermate a 768: 137), tutte media/bassa, nessuna alta**: finora a 768 la scheda era vuota, quindi nessun difetto del layout desktop era visibile a quella larghezza.

## Baseline a 768 (secondo giro, deciso dal coordinatore)

Merge di `test/controlli-audit` (lotto B, e607cf4e) nel branch: conflitto solo su `docs/audit/layout-baseline.json`, risolto tenendo le rimozioni di entrambi (`incantesimi@1024|contrasto|span.spell-row-actions` dal lotto B, `impulsi@768|schermata-vuota` mio); verificato che `desktop.css` contenga le regole di B (`.spell-row-actions:not(.clickable)`, `.browser-item .item-category`) e le mie.
Poi `qa:layout -- --vp 768 --aggiorna` su tutte e 20 le schermate (0 errori di script) e `qa:layout -- --vp 768` senza flag: 0 nuove, 0 aumentate (exit 0). Motivazione dell'aggiornamento: **768 prima invisibile (scheda vuota): voci nuove già presenti come famiglie agli altri viewport, da correggere in un lotto successivo.** Baseline: 308 → 432 voci (tolte le 13 `schermata-vuota`@768, aggiunte 137 voci a 768).

Voci aggiunte per famiglia (tipo → n voci; schermate: difesa 20, attacchi 23, incantesimi 19, talenti 16, equipaggiamento 17, impulsi 20, impulsi-tiri-a-parte 20, classe-fighter 1, classe-witch 1; le altre 11 schermate a 768 sono pulite):
- `testo-piccolo` (< 11 px), 81 voci: `div.choice-label`, `span.ability-name/ability-modifier/save-label/skill-proficiency/physical-label/progress-label/status-label/level-text` (7 schermate ciascuna), `span.icon-overlay`, `span.prof-badge`, `div.stat-breakdown > span`, `span.stat-label`, `span.weapon-trait`, `span.feat-level`, `div.attack-label`. Stesse famiglie degli altri viewport.
- `bersaglio-piccolo` (touch < 24 px), 40 voci: `button.name-edit-btn`, `button.modal-btn.modal-btn-secondary`, `button.initiative-manual-icon-btn`, `span.character-class` (7 schermate ciascuno), `label.blast-option-checkbox > input/select`, `div.feature-card > button`, `button.hp-btn.damage`, `button.options-btn`, `button.weapon-options-btn`, `button.stow-weapon-btn`, `button.remove-weapon-btn`, `button.quantity-btn.plus/minus`.
- `ellissi`, 12 voci: `span.character-name` (7), `span.skill-name`, `span.character-class`, `span.spell-row-range` (probabilmente voluti).
- `contrasto`, 3 voci: `span.impulse-level` (2), `button.hp-btn.damage` (già noti come #10 di L7).
- `testo-fuori-box`, 1 voce: `span.spell-row-actions` (incantesimi, #8 di L7).

## Scatti prima/dopo (difesa, attacchi, incantesimi, talenti, equipaggiamento, impulsi; 1440, 1280, 1024, 768, 375)

- **375**: 6/6 `uguale` (nessuna regressione mobile).
- **1440**: 4/6 `uguale`; `incantesimi` 0,4 % (le sotto-tab del Mago ora larghe quanto l'etichetta invece di uguali: voluto); `impulsi` 14,7 % (con 13 tab la strip va a capo su 2 righe e il contenuto scende di ~38 px; "Equipaggiamento" prima tagliata ora intera).
- **1280**: uguale tranne `incantesimi` (sotto-tab) e `impulsi` (2 righe).
- **1024**: tutte DIVERSE (strip a 2 righe, etichette intere; es. difesa: 5 tab su riga 1, "Talenti/Azioni/Note" su riga 2).
- **768**: prima vuoto, ora la scheda a 3 colonne è visibile ma stretta (colonne laterali ~220 px + centrale 240 px; la colonna del contenuto è ~290 px: "CD incantesimo" va a capo, i badge TEML escono dal bordo destro nello scatto incantesimi). Non è parte del compito; segnalo come lavoro possibile (layout tablet).
- Scatti in `…/scratchpad/scatti/{prima,dopo,diff_prima_dopo}` (fuori dal repo).

## Da ricontrollare nel browser

- Scheda del Cineticista a 1440 px, tab Impulsi: strip su 2 righe ("Azioni", "Note" a capo), nessuna etichetta tagliata, il contenuto sotto scende senza sovrapporsi.
- Scheda del Guerriero a 1024 px: tab su 2 righe, tutte intere; cambiare tab (il pulsante attivo resta evidenziato).
- Scheda del Mago a 1440 e 768 px, tab Incantesimi: sotto-tab (Mago / Incantesimi di focalizzazione / Rituali / Incantesimi innati) tutte intere.
- Qualsiasi scheda a 768 px (tablet verticale): non più vuota; a 767 px resta il layout mobile.
- Mobile 375 px (tab Incantesimi e menu scheda): invariato.
