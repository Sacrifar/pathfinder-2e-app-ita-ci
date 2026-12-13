## 2026-11-07 (coord-ripresa-3: giro QA browser 4-10 e fix)

- **Obiettivo**: chiudere QA browser con i fix su tutte le classi finora integrate, poi giro classi rimanenti.
- **Responsabile**: coord-ripresa-3 (coordinatore); QA: sessione qa-browser-classi (solo report, branch `claude/zealous-bartik-dc7cf7`); fix: fix-qa-bug (branch `claude/great-meitner-d5518f`, fermo per budget) e subagenti sonnet nel worktree integrazione (Codex non utilizzabile: `~/.codex/config.toml` contiene `service_tier`).
- **Stato**: HEAD `e2ccc146` (`integrazione/fix-classi`, + commit docs successivi), non pushato. Controlli verdi: tsc 0, lint 0 errori/123 warning, 281 file/2991 test, isolati 16/16. Integrati: fix QA giri 4-9 (Oracle senza Mystery, Shield Thaumaturge, Crossblooded `_bloodline_N`, Quick Alchemy plurali, Bard Muse Maestro focus 1, posture Monk selezionabili solo col talento + valori CA reali, Barbarian i18n, Inventor Overdrive non bloccato dal malfunzionamento (non e' azione instabile, verificato su Guns & Gears), traduzioni IT Inventor/Investigator/Runesmith, Kineticist: opzioni della card Elemental Blast solo con il talento e livello <= PG).
- **QA browser**: 25 classi coperte (le 15 dei giri 1-6 + Runesmith, Commander, Bard, Kineticist, Investigator, Monk, Barbarian, Inventor nei giri 7-9). Giri 10-11 (Kineticist blast) chiusi senza bug aperti: opzioni blast legate al livello di SELEZIONE del talento (`feats[].level`), slug Crowned in Tempest's Fury corretto, etichette blast IT tradotte; la doppia card Elemental Blast e' voluta (1 azione e 2 azioni). Non provato (nessuna UI o dadi/WebGL assenti): Bonded Focus Wizard pool>1, Psi Burst/Strikes, Instrument of Zeal/Slaughter, Mated Birds, Hands del Cleric, Sacrifice Armor numerico, tiri con dadi, selettore file import reale.
- **Residui LOW noti (non corretti)**: descrizioni effetto rune Runesmith in EN in IT, modifiche iniziali Inventor in EN nella Overview IT, id grezzi nel tab Talenti Inventor, etichette abilita' Investigator, layout modale mobile con spazio vuoto, nome drago Barbarian "Cinder" non tradotto, tab Rage EN etichetta Instinct dragon.
- **Da fare**: giro classi non ancora fixate (Witch, Swashbuckler, Gunslinger, Rogue, Fighter, Guardian), poi archetipi (`claude/audit-archetypes-2-c240c3`, solo audit); rilettura diff conflitti SpellsPanel; chiusura sessioni solo con OK utente; nessun push/deploy (produzione a a089175e).

## 2026-11-07 (coord-ripresa-4: fix D aperte Rogue/Fighter/Guardian/Gunslinger)

- **Obiettivo**: chiudere le D (assenti) residue delle classi gia' integrate. Witch e Swashbuckler hanno D=0: servono solo QA browser.
- **Responsabile**: coordinatore; esecutori: sessioni sonnet fix-rogue, fix-fighter, fix-guardian, fix-gunslinger (stesso worktree `integrazione-fix`, Codex non utilizzabile: `service_tier`).
- **Stato**: modifiche NON committate in `integrazione/fix-classi` (HEAD 0167bf48, non pushato). Controlli completi sullo stato integrato: tsc 0, lint 0 errori/123 warning, 288 file/3035 test, isolati 16/16.
- **Esiti**: Rogue (Avenger, Minor Magic, Strong Arm; `rogueAvenger.ts`), Fighter (D 0; Dueling Parry A, Lunge/Dazing Blow/Overwhelming Blow/Warrior of Legend P), Guardian (Guardian's Techniques, Punishing Shove, Perfect Protection), Gunslinger (Way of the Spellshot D->P; Drifter non toccata). Indice rigenerato: rogue D 8, guardian D 3, gunslinger D 1 (altre voci, da rileggere).
- **Da fare**: rileggere D/P residue per classe, commit su integrazione (con OK), QA browser mirato (Playwright, un agente alla volta) su Rogue/Fighter/Guardian/Gunslinger/Witch/Swashbuckler, aggiornare RIEPILOGO-APERTI.md.

## 2026-11-08 (coord-ripresa-4, seguito: fix QA giri 2-3 e verifica)

- **Esito**: fix logica (Avenger slot L2, Witch lezione evidenziata, nomi) e mobile/slug (tab modali in striscia, un solo scroll, Panache modale, caselle 44px) applicati in `integrazione-fix`, NON committati. Controlli: tsc 0, lint 0/123, 291 file/3042 test, isolati 16/16. QA di verifica (`docs/ux-reports/qa-verifica-fix.md`): tutti i MEDIUM risolti, nessuna regressione, console pulita. Guardian CA 30 non riproducibile (33 corretto).
- **LOW residui non risolti**: 'Fencer' nella card piano, Rogue 'Caratteristiche della classe'/Sneak Attack in EN, 'Precisione del Sperone', 'Double Slice Second', Panache '+2 Circostanza – *', sorgente chip Fighter `classFeature:Battlefield Surveyor`, etichette tab troncate anche a desktop (L-N1), `patrons-grid` Witch con scroll proprio (L-N2).
- **Da fare**: commit (con OK), eventuale giro fix LOW i18n, QA mobile approfondito sui tab non visti, aggiornare RIEPILOGO-APERTI.md.

## 2026-11-08 (coord-ripresa-4, chiusura per budget coordinatore)

- **Stato**: `integrazione/fix-classi` HEAD e6020ae7 + ~50 file NON committati (fix Rogue/Fighter/Guardian/Gunslinger + fix QA giri 2-3 + A1/A2/B + AGENTS.md regola QA parallelo max 3). Controlli: tsc 0, lint 0/123, 292 file/3044 test, isolati 16/16 (prima dei fix C). Non pushato.
- **QA di verifica** (3 report: `qa-verifica-1-stringhe.md`, `qa-verifica-2-mobile.md`, `qa-verifica-3-desktop.md`): nessun HIGH. Aperti: Swashbuckler Stylish Combatant etichetta Velocita' (+20 vs +10 reale) e sorgente effetto EN, Panache non azzerato dal riposo lungo, Gunslinger tab Via layout (MEDIUM), vari contrasti LOW (chip T/E/M/L arancio, #4a9eff, badge Witch, Rogue), checkbox Rogue Attacco furtivo.
- **Schede proposte, NON avviate**: Fix C1 (task_3fcd059c, logica/stringhe Swashbuckler) e Fix C2 (task_0f9203cb, CSS Gunslinger Via + contrasti). Dopo: controlli completi (pf2e-checker haiku), QA di verifica (max 3 in parallelo), poi commit con OK utente.

## 2026-11-08 (nuovo coordinatore: giri C e D, fix e verifica)

- **Responsabile**: nuovo coordinatore (sessione figlia della precedente); esecutori sonnet nello stesso worktree `integrazione-fix` (Codex non utilizzabile: `service_tier` in `~/.codex/config.toml`, quindi eccezione alla regola 1:1, tutto su sonnet). Sessioni vecchie archiviate su richiesta dell'utente (resta la coordinatrice precedente, non archiviata).
- **Giro C** (C1 logica/stringhe, C2 CSS): Stylish Combatant Velocita' +10 (+20 con Panache) e sorgente localizzata, 'Incontro', Panache non azzerato dal riposo lungo, Guerriero della Leggenda 'Condannato' senza +0 e gruppi armi tradotti (N-3/N-6/N-7), Gunslinger tab Via, contrasti chip/Witch/Fighter/Rogue, target 44px, x effetti, spazio resistenza Guardian (L-6).
- **Giro D** (da QA C): C1 L-1/L-2/L-3 stringhe, B-6 (bug vero: Dedizione del Guerriero della Leggenda spariva a livello 1, corretto con test); L-4 '+Bonus' lasciato (scelta voluta). C2 contrasti B-1..B-5 (badge Witch tab attivo, `.survival-action-btn`, riquadro CA, LOW).
- **Controlli completi** (haiku, stato finale): tsc 0, lint 0 errori/123 warning, 292 file/3048 test, isolati 16/16, validate:data OK.
- **QA di verifica**: C (stringhe, mobile, desktop) e D (desktop+stringhe, mobile): nessun HIGH/MEDIUM aperto; report `docs/ux-reports/qa-verifica-c-*.md`, `qa-verifica-d-*.md`.
- **Non verificato**: B-2, B-4 e freccia save-degree su mobile; EN solo a campione; 'Modifica' del Profilo non individuato; Rituali non coperti.
- **Stato git**: ~tutte le modifiche NON committate su `integrazione/fix-classi` (HEAD e6020ae7), non pushato. **Prossimo passo**: OK dell'utente per il commit (trailer Co-Authored-By: Claude Sonnet 5.5).

