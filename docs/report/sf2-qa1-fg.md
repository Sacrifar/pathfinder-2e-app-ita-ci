# Report sf2-qa1-fg (lotto F+G: UI, accessibilità e GM)

Branch: `claude/sf2-qa1-fg-5a25f1`. Nessun push. Punti: B02, B20, B21, B22, B23, B24, B25, D05, D13: tutti chiusi, nessuno rimandato.

## Cosa è cambiato

- **B02** — [monkStances.ts](../../src/utils/monkStances.ts): `rawStances()` ora include anche le posizioni di classe del Monaco che mancavano (talenti con tratto `stance` in `src/data/pf2e/feats/class/monk`): Cobra, Pavone, Aspide, **Sangue di Ferro**, Medusa, Foresta Intricata, Lama Vorticosa, Manipolatrice di Vitalità. Descrizione, livello e Colpo vengono dal talento / da `STANCE_STRIKES` (come per le altre). Una carta attiva si termina con un clic (già così). Escluse di proposito: Posizione Riflessa e Fusione (nel dato non hanno il tratto `stance`) e le posizioni da archetipo (Artiglio/Sperone, Cuore della Foresta, Pugno di Polvere).
- **B20** — il select di Pugno da un Pollice mostrava la chiave Foundry spezzata («Two»/«Three»). `PF2E.SpecificRule.Actions.TwoActions/ThreeActions` → «Due»/«Tre» (EN «Two»/«Three»). Controllo generale sulle scelte dei talenti: stesse chiavi mancanti per `Numbers.One…Four` (Uno…Quattro), `BonusLabel.PlusOne/Two/Three` (+1…+3), `SpellRank.First…Tenth` («Rango 1»…), Esemplare, Uccelli Accoppiati in Volo `MatedBirdsInPairedFlight.Single/Pair` («Singolo»/«Coppia»). Tabelle: `foundryOptionLabelTranslationsIt` ([translations.ts](../../src/data/translations.ts)) e `foundryOptionLabelEn` ([featChoiceLabels.ts](../../src/utils/featChoiceLabels.ts)). Termini nuovi scelti da me («Singolo», «Coppia», «Rango N»): «Singolo» e «Coppia» approvati, «N° rango» sostituito da «Rango N» (revisione).
- **B21** — causa: il checkbox nascosto di «Filtri» era `display:none` (non focusabile, fuori dal Tab); il focus iniziale quindi cadeva su «Annulla». Ora su mobile il checkbox è invisibile ma focusabile (1 px, trasparente), con anello di focus sull'etichetta «Filtri»; diventa il primo controllo visibile e riceve il focus iniziale. Desktop invariato. File: [browser-filters-toggle.css](../../src/styles/browser-filters-toggle.css). Vale per tutti i browser che usano `BrowserFiltersToggle` (talenti, incantesimi, equipaggiamento, ecc.).
- **B22** — [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx): il title del primo «Attacco» usa `applyArmedModifiers(..., consume=false)` con gli stessi argomenti del tiro (spunte armate, bonus esistenti, Anthem), quindi coincide con la formula tirata e non spende le spunte; segno `-` quando negativo. La penalità di gittata resta nella parte «· Incremento…» del title, come prima.
- **D05** — [ExemplarModal.tsx](../../src/components/desktop/ExemplarModal.tsx): nella tab Ikon la riga dell'ikon selezionato ma oltre il massimo ha `ikon-locked`, `aria-disabled`, `tabIndex=0`, `title` e il motivo visibile (`aria-describedby`); la carta bloccata della Panoramica ora ha anche `aria-disabled` e `tabIndex=0`. CSS in [exemplar-modal.css](../../src/styles/exemplar-modal.css) (attenuazione sui figli, motivo leggibile, come per `.ikon-card.ikon-locked`).
- **D13** — [FighterModal.tsx](../../src/components/desktop/FighterModal.tsx): i due `div.stance-action` sono un `button type="button"` (senza `aria-pressed`: l'etichetta che cambia basta); il clic sale alla carta (un solo cambio di posizione). Gli altri `.stance-action` dello stesso tipo: nessuno (la classe è usata solo lì). Reset del pulsante in [fighter-modal.css](../../src/styles/fighter-modal.css).
- **B23** — [gm-monsters.css](../../src/styles/gm-monsters.css): `.gm-header-join` `inline-flex`, `min-height: 24px` (desktop), `44px` a ≤ 767 px.
- **B24** — [GMMonstersPage.tsx](../../src/pages/GMMonstersPage.tsx): la scrittura (`persist` → `safeSetItem` → notifica a StorageErrorNotice) girava dentro gli updater di `setMonsters` (React li esegue durante il render). Ora `commitMonsters` legge la lista da un ref, scrive fuori dal render e poi fa `setMonsters(next)`; usata da crea, copia, elimina, modifica. Il test fallisce sul codice vecchio (verificato) e passa col nuovo.
- **B25** — [summonLocalization.ts](../../src/utils/summonLocalization.ts): nuova `localizeArchiveFastHealing` (stessa tabella `fastHealingConditions` delle evocazioni, ora anche confronto senza maiuscole): traduce la capacità «Fast Healing N (…)» e la riga «PF» (`hpNote`, «fast healing 2 (in shadow)»); usata nello stat block dell'Archivio ([GMCreatureBrowser.tsx](../../src/components/desktop/GMCreatureBrowser.tsx)). Il resto dell'archivio resta in inglese (avviso `gm.archive.englishContent` ancora vero); una condizione sconosciuta resta in inglese. Nota: una copia Élite/Debole fatta dallo stat block porta la riga PF già tradotta.

## Correttivo dopo la revisione (base `lavoro/seguiti-finali-2` unita, dati rigenerati)

- **Alta 1 (B20):** il select del pannello situazionale usava `pickOptionLabel` → «Two». Aggiunte `situational.pickOption.two/three` in EN («Two actions»/«Three actions») e IT («Due azioni»/«Tre azioni») in `en.ts`/`it.ts`; test DOM `SituationalEffectsPanel.onInchPunch.dom.test.tsx` (Monaco L6, select del pannello, IT e EN). Le tabelle `foundryOptionLabel*` restano per il flusso dei piani (`featPlanChoices`), dove l'etichetta del talento è «Due»/«Tre».
- **Media 2 (B25):** `GMMonsterStatBlock` ha il nuovo prop `adjustSource`; l'Archivio gli passa il mostro originale e `MonsterAdjustmentBar` parte da quello: lo stat block mostra la Guarigione Rapida in italiano, la copia Élite/Debole salva la riga PF in inglese. Test `GMMonsterStatBlock.archiveAdjust.dom.test.tsx` (Lesser Shadow Scamp, Debole, conferma).
- **Bassa 3:** tolto `aria-pressed` dal pulsante del Guerriero. **Bassa 4:** frase corretta in «Da ricontrollare».
- **Bassa 5 (B21):** `<BrowserFiltersToggle />` ora sta dopo la ricerca in FeatBrowser, FeatsPanel, PlanChoiceModal, TacticBrowser, DeityBrowser, WeaponsPanel, RitualsPanel, EsotericPolymathModal, EquipmentBrowser (a schermo la ricerca è già sopra, `order:-1`): il Tab segue l'ordine visivo, il focus iniziale (primo controllo non testuale su touch) resta «Filtri». Test: ordine nella tabella del Tab. Non toccato SpellsPanel: lì tra toggle e ricerca c'è la casella «Mostra elenco completo», che spostando il toggle smetterebbe di chiudersi con i filtri. (La riga «:51» citata dalla revisione non c'è nel report: nessuna correzione necessaria; la causa del B21 è nella riga B21 qui sopra.)
- **Bassa 6 (B02):** ogni carta disponibile del modale Monaco ha un `button.monk-stance-action` («Attiva/Disattiva posizione», chiavi esistenti) che con Invio/Spazio fa il clic sulla carta; CSS in `monk-modal.css`. Test esteso (clic sul pulsante = un solo cambio).
- **Bassa 7 (D05):** la carta/riga bloccata è `role="group"` con `aria-label` (nome dell'ikon), `aria-describedby` sul motivo e `aria-disabled`, sia in Panoramica sia in tab Ikon; test aggiornati.
- **Bassa 8 (B22):** `applyArmedModifiers` ha un parametro `wouldArm` (solo anteprima): il title conta anche le spunte `armOnAttack` (Backswing/Follow-Up Assault) senza armarle; test DOM.
- **Misure CSS (bassa 9):** NON misurate, per decisione del coordinatore: si fanno nel secondo giro di QA dopo l'unione. Da misurare con `getBoundingClientRect()`: `.gm-header-join` in /gm/monsters a 1440, 1024, 768, 600 e 375 px (attesa altezza ≥ 24 px fino a 768 px incluso, ≥ 44 px a 767 px e sotto, cioè 600 e 375; testata non rotta); `.stance-action` del modale Guerriero (tab Posizioni, con una posizione) a 375 px (atteso: pulsante a larghezza piena della carta, altezza ≥ del testo, può risultare più grande di prima per la regola globale dei button di mobile-character-sheet.css 119-129) e a 1440 px (atteso uguale a prima: testo azzurro centrato, larghezza della carta).

## Test aggiunti / aggiornati

- `src/utils/monkStances.test.ts` (B02: elenco con Sangue di Ferro e ogni posizione con Colpo modellato) + `MonkModal.ironblood.dom.test.tsx` (la carta c'è, si attiva e si termina).
- `src/utils/featChoiceLabels.numeric.test.ts` (B20).
- `BrowserFiltersToggle.dom.test.tsx` (B21: mobile = checkbox nel giro del Tab e focus iniziale lì; desktop = fuori; usa il CSS reale).
- `GlobalDiceDisplay.range.dom.test.tsx` (B22: title con spunta armata, non spesa, segno negativo).
- `ExemplarModal.dom.test.tsx` (D05, Ikon e Panoramica).
- `FighterModal.stanceButton.dom.test.tsx` (D13: button, un solo cambio).
- `GMMonstersPage.saveError.dom.test.tsx` (B24).
- `gmHeaderJoin.css.test.ts` (B23, regole CSS; la misura reale è sotto).
- `summonLocalization.test.ts` (B25, Lesser Shadow Scamp).

## Comandi eseguiti

- `npm ci` + `npm run generate:pf2e-data`: ok.
- vitest (`--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3`, un comando alla volta) sui file sopra + `monkStanceAc.test.ts`, `GlobalDiceDisplay.rollTwice.dom.test.tsx`: tutti verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (3 warning `react-refresh` preesistenti in GlobalDiceDisplay.tsx).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "…" --audit`: vedi in fondo.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole messe nel file CSS di ogni area: `browser-filters-toggle.css` (toggle dei filtri), `exemplar-modal.css` (solo Esemplare), `fighter-modal.css` (solo Guerriero), `gm-monsters.css` (testata GM). Niente `!important` né stili in linea nuovi.
- Correttivo: aggiunto `.monk-stance-action` in `monk-modal.css` (solo modale Monaco, tab Posizioni).
- Elementi toccati: `.monk-stance-action` (modale Monaco, 375 e 1440: non misurato), `.browser-filters-check` (toggle filtri nei browser su mobile), `.ikon-item.ikon-locked` (modale Esemplare, tab Ikon), `.stance-action` (modale Guerriero, tab Posizioni), `.gm-header-join` (testata di /gm/monsters).
- Non misurato: nessun browser (il brief non lo autorizza); schermate in «Da ricontrollare nel browser».

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .browser-filters-check | non misurato: nessun browser (display:none) | invariato (display:none) | non misurato (display:none) | non misurato (1×1, trasparente, fuori flusso) |
| .ikon-item.ikon-locked | non misurato: nessun browser | non misurato: nessun browser (stesse dimensioni, solo colori e motivo sotto) | non misurato | non misurato |
| .stance-action | non misurato: nessun browser | non misurato: nessun browser (atteso uguale: padding 0, larghezza 100%) | non misurato | non misurato |
| .gm-header-join | non misurato: nessun browser (alto < 24) | non misurato (atteso ≥ 24 px) | non misurato | non misurato (atteso ≥ 44 px) |

## Da ricontrollare nel browser

- 375 px, scheda con `G-chierico-L5`: aprire «Talento di stirpe» e «Aggiungi · Talenti di classe»: il focus entra su «Filtri» (anello visibile), Tab raggiunge ricerca e filtri solo a filtri aperti, Spazio sul focus apre/chiude i filtri, nessun salto in alto; il layout della riga «Filtri» non cambia. Stessa cosa sul browser incantesimi/equipaggiamento mobile (stesso componente).
- Modale Monaco (livello ≥ 8 con Posizione del Sangue di Ferro), tab Posizioni: carta presente, clic = attiva/termina; compare anche per le altre posizioni elencate.
- Pugno da un Pollice (Monaco liv. ≥ 6): il select mostra «Due»/«Tre».
- Box dadi di un'arma con una spunta situazionale: il title del pulsante «Attacco» (passando il mouse) mostra la formula con la spunta e il tiro la usa.
- Esemplare (liv. 7 senza Icona Aggiuntiva, 4 ikon): tab Ikon e Panoramica, il 4° è attenuato e raggiungibile col Tab con il motivo annunciato.
- Guerriero con una posizione, tab Posizioni: il pulsante «Entra/Esci dalla Posizione» si raggiunge col Tab, Invio/Spazio cambia posizione, testo azzurro centrato; a 375 px il pulsante può risultare più grande di prima per la regola globale dei button di mobile-character-sheet.css (119-129): voluto, bersaglio più comodo.
- /gm/monsters a 1440/1024/768/600/375: il link «Entra nella sessione» alto ≥ 24 px (≥ 44 sotto 768), la testata non si rompe.
- /gm/monsters con `localStorage` pieno: «Crea mostro», console senza «Cannot update a component».
- Archivio creature, Lesser Shadow Scamp (lingua italiana): «Guarigione Rapida 2 (all'ombra)» sia nelle capacità sia nella riga PF.

## Non verificato

- Nessuna prova in browser (nessuna misura reale; i test DOM usano happy-dom, il CSS è letto dal file).
- Suite completa non lanciata (spetta al coordinatore); `check:delegato --audit`: vedi sotto.

## Advisor

Nessuna consultazione.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: warning React «Cannot update a component while rendering…» → un test/audit che renda le pagine con `console.error` spiato e un errore di salvataggio forzato; oggi si vede solo a mano (B24, setState/persist dentro gli updater di `setState` — schema da cercare anche in altre pagine con `setX(current => { persist(...); … })`).
- Nessuna lezione nuova.
