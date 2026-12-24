# QA archetipi v7 — QA-L (Warrior of Legend, Spellshot, smoke mobile)

Data: 2026-11-09. Solo report: nessuna modifica a `src/`, nessun commit. Worktree `integrazione-fix` (branch `integrazione/fix-classi`, modifiche non committate di altre sessioni). Dev server proprio su porta 5273 (fermato a fine lavoro). Playwright/Chromium unico, IT; desktop 1366x768, mobile 375x812 (UA Pixel 7, touch).
Seed dichiarato: personaggio vuoto con `make()` (Guerriero L4 For, Pistolero L4 Des, Barbaro L6 / Investigatore L5 / Chierico L6 per il mobile); tutte le scelte (Guerriero della Leggenda, Via, Dedizione, figli abilita', tradizione, trucchetti) con clic reali; stato letto da `localStorage` (`pf2e-characters`) dopo ogni passo e dopo reload (`/sheet/<id>`).
Console: 0 `console.error`/`pageerror` in tutti gli script (un solo errore transitorio di parsing JSON su `pf2e-data.generated.js` durante un caricamento, causato dalla rigenerazione dei dati da un'altra sessione; rieseguito senza errori).

## Sintesi

0 HIGH, 1 MEDIUM, 2 LOW. Warrior of Legend e Spellshot: nessun orfano, nessun duplicato, tutto stabile dopo reload e cicli di cambio/ritorno. Smoke mobile pulito.

| # | Sev. | Titolo |
|---|------|--------|
| L-M1 | MEDIUM | Dedizione Spellshot: due carte di scelta abilita'; quella con l'etichetta dedicata ("Abilita' addestrata (Arcano e' gia' addestrato dalla tua via)") non addestra nulla, funziona solo la seconda ("Addestramento abilita'") |
| L-L1 | LOW | Spellshot: dopo la Dedizione la scheda mostra 2 slot trucchetto, la regola parla di libro degli incantesimi con 4 trucchetti (ne prepari 2) — da decidere se e' semplificazione voluta |
| L-L2 | LOW | Dedizione presa a mano + scelta Guerriero della Leggenda: la concessa non si aggiunge e la manuale resta sbloccata (comportamento sensato, da confermare come voluto) |

## Punto 9a — Warrior of Legend (Guerriero L4) — OK

Carta L1 "Guerriero della Leggenda (privilegio alternativo)" (select + Conferma), opzioni: Guerriero standard / debolezza maledetta ai danni contundenti / perforanti / taglienti.
Ciclo: start (standard) → contundenti → reload → standard → reload → contundenti → reload → taglienti (cambio tipo) → reload.
- **Contundenti/taglienti:** `fighterWarriorOfLegend` impostato; `feats[]` = Assurance (background) + `Warrior of Legend Dedication` (L2, class, `grantedBy: class-feature:warrior-of-legend:dedication`, `choices: []`) + `Diehard` (L1, bonus, general, `grantedBy: class-feature:warrior-of-legend:diehard`). Debolezza derivata `derived:fighter:warrior-of-legend`, valore 2 a L4 (meta' livello), tipo corretto, cambia da bludgeoning a slashing al cambio. Planner: L2 slot classe = "🔒 Dedizione del Guerriero Leggendario", L1 riga libera "Tenace".
- **Ritorno a standard:** feat concessi, debolezza e riga bloccata spariscono; slot classe L2 torna libero; armature pesanti di nuovo addestrate (nel WoL non lo sono). Nessun orfano, anche dopo reload.
- **Ri-scelta WoL:** stato identico alla prima volta (stessi feat, una sola Dedizione, un solo Tenace). `archetypeDedications` = `{}` in tutti i passaggi (la concessa non e' tracciata).
- **Dedizione presa a mano (L2 classe) + WoL perforanti:** nessun duplicato della Dedizione (resta 1 sola, non bloccata, senza `grantedBy`), compare Tenace concesso, debolezza e armature (pesanti non addestrate) corrette. Ritorno a standard: la Dedizione manuale RESTA, Tenace e debolezza spariscono; `archetypeDedications` mantiene `{"warrior of legend":{"dedicationLevel":2,"featsCount":1}}` anche dopo reload. (L-L2: la manuale non diventa 🔒; coerente con "Dedizione manuale resta tracciata".)

## Punto 9b — Spellshot (Pistolero L4) — OK tranne L-M1 (+ L-L1)

Carta "Via — Scelta" (6 opzioni) → Via dello Spellshot → Accetta.
Ciclo: start → Spellshot → reload → Vagabondo → reload → Spellshot → reload → Cecchino → reload; ripetuto con Triggerbrand.
- **Spellshot:** `feats[]` = Assurance + `Spellshot Dedication` (L2, class, `grantedBy: class-archetype:way-of-the-spellshot:dedication`). Planner L2: "🔒 Dedizione del Colpo Magico" con due figli abilita'. `spellcasting`: tradizione arcana, `keyAbility: int`, `archetypeCasting: "Spellshot Archetype"`. Tab Incantesimi: sotto-scheda "Archetipo Colpo Magico", CD 17 / attacco +7, sezione Trucchetti con 2 slot. Stabile dopo reload.
- **Cambio ad altra Via (Vagabondo/Cecchino/Triggerbrand):** sparisce la Dedizione, spariscono i figli, `archetypeCasting` torna null, `keyAbility` torna `cha` (valore iniziale del Pistolero), il tab Incantesimi non mostra piu' la sotto-scheda ne' CD/attacco (nessun pannello per Triggerbrand). Slot classe L2 libero. Nessun orfano.
- **Ritorno a Spellshot:** Dedizione + figli di nuovo, una sola volta; i 2 trucchetti scelti prima (Spruzzo Acido, Polvere Antica) **tornano** (known 2 → 0 con Vagabondo → 2 tornando, anche dopo reload), coerente con la correzione E14 "dormant". Spruzzo Acido a L4 con Int +1: "1d6 acido + 1 acido". `archetypeDedications` = `{}` in tutti i passaggi.

### L-M1 [MEDIUM] Dedizione Spellshot: carta "Abilita' addestrata (Arcano...)" inerte, doppia scelta abilita'
- Passi: Pistolero L4 → Via dello Spellshot → nel planner L2 compaiono DUE carte figlie della Dedizione: (a) "Dedizione del Colpo Magico — Abilita' addestrata (Arcano e' gia' addestrato dalla tua via)" e (b) "Dedizione del Colpo Magico — Addestramento abilita'". Scegli Acrobazia in (a), poi Atletica in (b).
- Atteso: UNA sola scelta (la regola: "diventi addestrato in Arcano; se gia' addestrato, in un'abilita' a scelta"), cioe' una sola abilita' guadagnata, senza carte ridondanti e senza carta rimasta [vuoto].
- Ottenuto: `choiceMap` = `{ "spellshot-dedication_spellshotSkill_0": "acrobatics", "spellshot-dedication_conditionalSkill_0_1": "Athletics" }`. Dopo la sola scelta (a) NESSUNA abilita' diventa addestrata (Acrobazia resta `untrained`, snapshot `skills` identico al base), mentre (b) da sola addestra l'abilita' (Atletica `trained`, anche dopo reload). Con (a)+(b) si guadagna solo Atletica, e Acrobazia resta non addestrata. Chi sceglie solo la carta dall'etichetta esplicativa (a) non ottiene l'abilita' e vede (b) ancora [vuoto]/incompleta.
- Causa probabile: `recalcAbilitiesSkills.ts` (~riga 222) legge `cf.choiceMap?.spellshotSkill`, ma la chiave salvata e' prefissata con il featId e il suffisso (`spellshot-dedication_spellshotSkill_0`), quindi non trova mai la scelta; l'abilita' addestrata arriva solo dal parser generico `conditionalSkill_*` (`featSkillEffects.ts` / `dedicationAnalyzer.ts`). File sospetti: `src/utils/recalcAbilitiesSkills.ts`, `src/utils/featChoiceParsing.ts:407`, `src/utils/dedicationAnalyzer.ts:397-419`.
- Nota: in uno dei miei script ho scelto (a) poi (b) con la prima opzione disponibile (Acrobazia) e (b) non e' rimasto selezionato (stessa abilita' gia' scelta in (a)); con abilita' diversa le due coesistono.

### L-L1 [LOW] Libro degli incantesimi dello Spellshot
- La Dedizione dice "libro degli incantesimi con quattro trucchetti arcani comuni a scelta; prepari due trucchetti al giorno". La scheda offre 2 slot trucchetto e un solo elenco (con `knownSpells`, nessun `preparedSpells`). Non verificato se i 4 trucchetti del libro sono modellati altrove; se e' una semplificazione voluta, ignorare.

## Smoke mobile 375x812 (IT) — OK

Casi: Bloodrager (Barbaro L6, Sangue Furioso, tradizione Arcano scelta con tap sulla riga "DEDIZIONE DEL FURIASANGUE — SCELTA", 2 trucchetti), Palatine (Investigatore L5, Esoterica), Battle Creed (Chierico L6). Tab percorse con clic reale: Creazione, Difesa, Attacco, Equipaggiamento, Abilita', (Incantesimi), Talenti, Azioni, Iniziativa, Profilo.
- `scrollWidth` = 375 su tutte le tab di tutti e tre (0 overflow orizzontale di pagina). Nel tab Incantesimi i bottoni `.subtab-btn` sporgono oltre 375 ma sono nella striscia sotto-schede scorrevole (`overflow-x: auto`, `clientWidth 351`, `scrollWidth 695`): comportamento voluto, non overflow.
- Elementi interattivi < 32 px: nessuno, tranne i checkbox 22x22 gia' noti (Bloodrager: 1 in Difesa; Palatine: 3 in Difesa, 1 in Attacco), contenuti in etichette larghe 325-329 px e alte 44-96 px: invariati rispetto alla v6.
- **Bloodrager, tab Incantesimi:** il box nuovo `bloodrager-spell-box` (larghezza 351) mostra "Furiasangue / Prosciugato 0 / 🩸 Raccogliere il Sangue (Prosciugato −1, +1 PF) / Lanciare un incantesimo del repertorio ti rende Prosciugato 1 (o +1). Solo Raccogliere il Sangue lo riduce." ; CD 18, attacco +8; trucchetti Spruzzo Acido ("2d6 acido + 1 acido" a rango 3) e Polvere Antica ("1d6 vuoto + 2 persistente vuoto", Car +0 → senza modificatore, atteso dal brief E15). Nessun taglio di testo.
- **Pannello situazionale (Palatine, Difesa):** `situational-panel` larghezza 351 (right 363 ≤ 375), voci "Dedizione del Detective Palatino; solo se: Effetto con tratto: Mentale" e "Ricordo Acuto; solo se: ..." ben leggibili; Attacco: "+2d6 Colpo Strategico (solo se: Escogitare uno Stratagemma)". Nessun peggioramento rispetto alla v6.
- Console: 0 errori per i tre casi.

## Non verificato
- Rage attiva sul Bloodrager in mobile (badge rage in `SpellRow`, tick Blood Rage, danno extra Blood Magic): coperto da QA-K in desktop, non provato in mobile. Drained dopo il lancio non provato in mobile.
- Glifi azione in mobile: non ho trovato un selettore stabile; nessuna regressione visibile negli screenshot (`out/m1/*.png` nello scratchpad) ma non misurati.
- Warrior of Legend: pulsante nel pannello Guerriero per la debolezza maledetta (Condannato 2), abbassamento/rialzo del livello con WoL attivo, EN, mobile; Spellshot: abbassare il livello sotto 2, talenti Spellshot presi a mano prima del cambio Via, EN, mobile.
- Battle Creed: verificato solo il caricamento e il layout mobile (non la scelta Dottrina nel flusso).
