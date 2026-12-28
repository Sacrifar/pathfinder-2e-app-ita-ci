# QA archetipi v5, area F (import Pathbuilder IT/EN, mobile 375x812, EN)

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi`, stato non committato. Dev server mio su porta 5253 (`npx vite --port 5253 --strictPort`). Playwright (Chromium 1228 in cache), un solo Chromium, mobile = viewport 375x812 + UA Pixel 7 + touch (`isMobile`, `hasTouch`). SOLO REPORT: nessuna modifica in `src/`.
Seed dichiarato: i personaggi di base (classe/livello/caratteristiche/specializzazione) sono creati con `make` dei QA precedenti; scelte (tradizione, trucchetti, dottrina, patrono, istinto) fatte con tap reali sulla UI mobile; l'import passa dalla UI (☰ → "Importa da JSON" con file chooser reale). Script in `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/8d33cc43-1f7f-49e6-bc1f-9005a73a1771/scratchpad/qa` (`f1.mjs` import, `m1..m9.mjs` mobile).

## Esito sintetico (checkpoint)
Verificato OK: punto 2 (import, IT e EN), mobile Palatine/Bloodrager/Battle Creed/Seneschal (no overflow, nessun tap target < 32px, nessun orfano), EN (0 stringhe italiane / chiavi grezze). Trovati **0 HIGH, 0 MEDIUM, 4 LOW**. Console: 0 `pageerror`/`console.error` su tutte le prove mobile e EN; 1 solo `console.error` (React key duplicata) sulla scheda Horatio importata, vedi F-L0.

## Bug

### F-L0 [LOW] WeaponsPanel: chiave React duplicata con due armi identiche (Horatio, 2 Arco corto)
Passi: importare `pathbuilder-horatio.json` dalla UI (☰ → Importa da JSON) e aprire la scheda (desktop 1366, IT o EN).
Atteso: nessun warning in console.
Ottenuto: `console.error` "Encountered two children with the same key `hIgqLgH3YcLZBeoT`" con stack `WeaponsPanel.tsx:76`. L'equipaggiamento importato ha 2 istanze di "Shortbow" (`id` uguale, `instanceId` diversi: `inst-…-7qpjp7` e `inst-…-o3sah1`; l'export Pathbuilder ha "+1 Striking Shortbow" e "Shortbow"); `WeaponsPanel.tsx:843` usa `key={item.id}` invece di `instanceId`. Con chiavi duplicate React non garantisce che entrambe le carte vengano mostrate/aggiornate correttamente (verificato dopo: nella tab Armi di Horatio compaiono 4 carte, "Pugno", "+1 Colpitore Arco Corto", "Kukri", "Arco Corto": entrambi gli archi si vedono, quindi l'effetto visibile e' nullo, ma la chiave duplicata puo' sbagliare riordino/rimozione). Riguarda qualunque scheda con due copie della stessa arma, non solo l'import.

### F-L1 [LOW] Import: nessuna mappatura del class archetype Avenger (e Warrior of Legend) dal nome classe `Rogue (Avenger)`
Solo variante sintetica (vedi sotto): con `class: "Rogue (Avenger)"` e "Avenger Dedication" nello slot di classe L2, l'importer strip-pa la parentesi e la Dedizione entra come talento libero senza `grantedBy` (1 sola voce, ma NON bloccata: `{"featId":"avenger-dedication","level":2,"source":"class","slotType":"class"}`), perche' Avenger e' rilevato da `isAvenger` su un campo del personaggio che l'importer non imposta (solo Palatine Detective via specialization Esoterica e Bloodrager via special "Bloodrager" sono mappati). Il brief dice solo "idem altri class archetype importati": per Palatine e Bloodrager la voce e' una sola ed e' bloccata. Nessuna fixture reale di Avenger/Warrior of Legend in `__fixtures__`, quindi non e' un dato Pathbuilder reale.

### F-L2 [LOW] Tap sulla riga 🔒 Dedizione (mobile): nessun feedback (nota v4 C-L2 invariata)
`button.mobile-build-choice` della riga "🔒 Dedizione del Furiasangue" (72px di altezza, non `disabled`, senza `aria-disabled`): il tap non apre modale, non cambia il testo della pagina e non mostra toast. Stesso comportamento sulle altre righe bloccate. Gia' noto.

### F-L3 [LOW] Stringhe miste IT/EN nell'UI italiana (mobile)
- Tab spells Bloodrager: il sottotitolo/scheda incantesimi dell'archetipo si chiama "Archetipo Bloodrager" (il nome IT del class archetype e' "Furiasangue" altrove nella stessa scheda).
- Modale "Dottrina" (Cleric): la descrizione di "Credo della Battaglia" e' in inglese ("Battle Harbinger: you follow the battle creed instead of a doctrine. ...").
- Dialog di import, avviso "Incantesimi preparati" (IT): l'elemento stampa il JSON grezzo `[{"spellLevel":0,"list":[...]}]` nella riga.
- Variante sintetica Bloodrager: il dialog elenca "Bloodrager Dedication (Scelta del talento: scelta assente al livello 2; da selezionare: skill)" con la chiave grezza `skill` (artefatto della variante sintetica, in un export reale la scelta c'e').

## Verifiche eseguite (OK)

### 2. Import Pathbuilder (desktop 1366, via UI, IT e EN)
- Fixture `pathbuilder-horatio.json` (Investigatore Palatine, L20): `character.feats` contiene UNA sola voce `palatine-detective-dedication` (L2, class/class, `grantedBy: "class-archetype:palatine-detective:dedication"`), IT e EN, letta da `localStorage['pf2e-characters']`. Prima (v4 C-M1) erano 2. CORRETTO.
- Dialog di import (`alert`): tipi di avviso con etichette leggibili e motivo SOLO nella lingua UI.
  - IT: "Personaggio di Pathbuilder 2e importato come nuovo personaggio. 2 elementi non importati, da aggiungere a mano: - Other Spells (Staves etc) (Lancio di incantesimi vuoto: voce di lancio di Pathbuilder vuota (nessun incantesimo), ignorata) - Archetype Wizard (Incantesimi preparati: ...)".
  - EN: "Pathbuilder 2e character imported as a new character. 2 item(s) could not be imported ...: (Empty spellcasting entry: empty Pathbuilder spellcasting entry (no spells), skipped) ... (Prepared spells: This entry has no preparation storage ...)".
  - Nessun `spells-empty`, `mythic-destiny`, `dedication` grezzo, nessun "EN / IT".
- Varianti sintetiche (declarate, da fixture Thandrin/Kertas modificate nel mio scratchpad, `fx/bloodrager.json` e `fx/avenger.json`): Thandrin con special "Bloodrager" e "Bloodrager Dedication" L2 → 1 sola voce `bloodrager-dedication` (`grantedBy` class-archetype:bloodrager:dedication); Kertas `Rogue (Avenger)` → vedi F-L1. Altre fixture (`ertigre`, `kertas`, `kobold-bard`, `taren`, `thandrin`) non hanno class archetype.

### Mobile 375x812, IT (UA/viewport emulati, tap reali)
- **Palatine (Investigatore L5, Esoterica)**: planner con "🔒 Dedizione del Detective Palatino" in L2 slot di classe, "Egida Mistica", "SUL CASO / METODOLOGIA ESOTERICA / ESCOGITARE UNO STRATAGEMMA / COLPO STRATEGICO / SEGUIRE UNA PISTA / METTERE SULLA PISTA"; `scrollWidth` 375 = `clientWidth`; 0 elementi interattivi < 32px (button/a/input/select/choice).
- **Bloodrager (Barbaro L6)**: L2 "🔒 Dedizione del Furiasangue" + riga "DEDIZIONE DEL FURIASANGUE — SCELTA" (modale con Arcano/Divino, Annulla/Accetta); scelta Arcano → `choices:["arcana"]`; tab INCANTESIMI mostra "Archetipo Bloodrager", CD 18, attacco +8, "Car +0 | Prof +2 | Liv +6" (coerente: 10+0+2+6), sezione "Trucchetti" con 2 slot "Non selezionato"; i trucchetti si scelgono nel Browser incantesimi (tap sullo slot → lista → "+ Impara incantesimo") e finiscono in `spellcasting.knownSpells` (2 id). Overflow 375, nessun tap target < 32px, 0 errori console.
- **Cambio istinto (Sangue Furioso → Animale)**: `bloodrager-dedication` sparisce dai feats, la riga 🔒 e l'`archetypeCasting` sono rimossi. NOTA da valutare (non classificata): `spellcasting.knownSpells` conserva i 2 trucchetti dopo il cambio (non sono mostrati nella tab; probabilmente voluto per la regola builder-mode "mai cancellare scelte"; reimpostando Sangue Furioso tornerebbero). Provato con trucchetti messi via tap e tradizione impostata con un seed (`choices=['arcana']` via storage nella prova m8).
- **Battle Creed (Chierico L6)**: init: "🔒 Dedizione del Presagio di Battaglia" L2 (grantedBy class-archetype:battle-creed:dedication). Scelta abilita' (Atletica) → compare `toughness@2[battle-harbinger-dedication]` UNA volta (feats e planner "Robustezza": 1). Cambio Dottrina → Chierico Chiuso (tap reale): sparisce la Dedizione E la Robustezza, nessun orfano (feats = Assurance + Domain Initiate), slot classe L2 libero; dopo reload identico. Ri-scelta Credo della Battaglia: riga 🔒 ricompare (la scelta abilita' e quindi la Robustezza ripartono da zero: la Robustezza torna una volta sola dopo aver rifatto la scelta; stesso dopo reload). Overflow 375, 0 errori.
- **Seneschal (Strega L6)**: "🔒 Dedizione della Strega Siniscalca" + "Carica della Strega" come riga libera (`witch's-charge@2[seneschal-witch-dedication]`, slot bonus), una volta sola; cambio patrono → Baba Yaga: sparisce Dedizione e Carica (feats = Assurance). Con "Witch's Charge" gia' preso a mano (L1 bonus): nessun duplicato, resta dopo il cambio patrono (e' il talento dell'utente). Overflow 375, 0 errori.
- Nota carico: dopo `reload` la scheda mobile impiega >6 s a mostrare il planner sulla macchina sotto carico (corpo vuoto a 1/3/6 s, pieno a 10 s): non e' un bug, ma e' un'attesa lunga.

### EN (mobile 375x812, tutte le tab)
- Palatine Investigatore L4 (9 tab: BUILD, DEFENSE, OFFENSE, GEAR, SKILLS, FEATS, ACTIONS, INITIATIVE, ABOUT) e Bloodrager Barbaro L6 (10 tab, con SPELLS): scansione automatica (parole italiane comuni e chiavi grezze `a.b.c`, `undefined`, `NaN`, `[object`, `{{`, `snake_case`) 0 occorrenze reali (l'unico match, "bonus" in FEATS, e' parola inglese). Righe: "METHODOLOGY — CHOICE", "ESOTERICA METHODOLOGY", "DEVISE A STRATAGEM", "STRATEGIC STRIKE", "PURSUE A LEAD", "CLUE IN", "🔒 Palatine Detective Dedication", "MYSTIC AEGIS"; "🔒 Bloodrager Dedication", "BLOODRAGER DEDICATION — CHOICE"; tab SPELLS: "Bloodrager Archetype", "SPELL DC 18", "SPELL ATTACK +8", "Cantrips", "Not Selected" x2.
- Modali EN (tradizione Bloodrager "Arcane/Divine", istinto, dottrina Cleric, scelta abilita' Battle Harbinger "Acrobatics/Athletics"): 0 stringhe italiane. Console EN: 0 errori.

### Mobile: tap target e overflow su tutte le tab (IT)
Bloodrager (10 tab), Palatine (9), Battle Creed (10), Seneschal (11, con COMPAGNI): `scrollWidth` = 375 ovunque. Nessun elemento interattivo < 32px tranne i `<input type=checkbox>` 22x22 di Palatine in DIFESA (3) e ATTACCO (1), che stanno dentro `label.situational-toggle` / `label.optional-tick` larghi 325-329px e alti 44-96px (area di tap reale ampia: OK). Tap fisico non misurato oltre alla dimensione.

## NON eseguito / non verificato
- Seneschal: non provato "Witch's Charge" con una Dedizione normale gia' presa; provato il caso "Witch's Charge gia' preso a mano in uno slot bonus" (nessun duplicato).
- Bloodrager: non verificato il tiro/CD in gioco, ne' i testi "non implementati" (attesi: vincolo trucchetto con tiro per colpire, Drained 1, tratto rage, danno extra Blood Magic); tradizione Divina non provata (solo Arcano); il filtro del Browser incantesimi mostra "Tutte le tradizioni" di default (non verificato se la tradizione scelta limita i trucchetti selezionabili).
- Import desktop 1366 provato solo con Horatio (IT/EN); in mobile 375 non rieseguito (gia' fatto in v4 C).
- Cambio istinto: `knownSpells` residui, vedi osservazione sopra (non classificata come bug).
- Un secondo fixture reale con class archetype non esiste in `__fixtures__` (varianti sintetiche dichiarate).
