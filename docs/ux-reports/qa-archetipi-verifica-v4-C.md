# QA archetipi v4 — area C (mobile 375x812, import Pathbuilder, EN, builder-mode) — PARZIALE

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi`, stato non committato. Dev server mio su porta 5243 (`npx vite --port 5243 --strictPort`, poi fermato). Playwright (Chromium 1228 in cache), emulazione viewport 375x812 + UA mobile (`isMobile`, `hasTouch`), un solo Chromium. SOLO REPORT: nessuna modifica in `src/`.
Nota di metodo: i primi script (c1-c8) hanno usato per errore la porta 5201 (default di `lib.mjs`, server di un'altra sessione sullo stesso worktree). Le prove decisive (import Horatio, duplicato Palatine, avvisi, scansione EN, FeatBrowser, Red Mantis) sono state rifatte o eseguite su 5243. Le prove mobile del planner/Werecreature/builder-mode (c1-c8) sono state eseguite su 5201: stesso worktree, esito atteso identico, ma non rieseguite su 5243.
Seed dichiarato: i personaggi di base (classe/livello/caratteristiche/specializzazione, talenti Werecreature/Dire Growth/General Training) sono creati con la funzione `make` dei QA precedenti; le scelte (Addestramento Generale -> Tenace, tipo Werecreature -> Tigre Mannara) sono fatte con clic reali; l'import Horatio passa dalla UI (menu ☰ -> "Importa da JSON" con file chooser reale).
Script e output: `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/e4aebfa6-a1a6-4495-a9bd-45ccda95a515/scratchpad/qa` (`c1..c16.mjs`, `out4/`).

## Esito sintetico
**1 MEDIUM, 4 LOW**, 0 HIGH. Console: 0 `pageerror`/`console.error` in tutte le prove su 5243 (su 5201 solo il WebSocket HMR rifiutato, rumore del server di un altro).

## Bug

### C-M1 [MEDIUM] Import Pathbuilder: la Dedizione del Detective Palatino finisce DUE volte in `character.feats`
Passi: carica l'app, apri una scheda, menu ☰ -> "Importa da JSON" -> `src/utils/__fixtures__/pathbuilder-horatio.json` (Investigatore, metodologia Esoterica). Oppure da codice: `importPathbuilderBuild(fixture)` (anche senza aprire la scheda).
Atteso: una sola voce `palatine-detective-dedication` (il test `pathbuilderImportDedication.test.ts` dice "non duplicata" ma controlla solo `toContain`).
Ottenuto: `character.feats` contiene 2 voci L2/class/class: una con `grantedBy: "class-archetype:palatine-detective:dedication"` (la concessione automatica, bloccata) e una senza `grantedBy` (quella dell'export Pathbuilder). Gia' dopo `importPathbuilderBuild`, stabile dopo ricalcoli ripetuti. La UI mostra una sola riga (🔒 Dedizione del Detective Palatino) e il tracking `archetypeDedications` e' corretto (`palatine detective: featsCount 2` = Dedizione + Thaumaturgic Ritualist), quindi l'effetto visibile e' nullo, ma i dati sono sporchi: possibili doppi effetti/doppie concessioni, rimozione parziale del class archetype lascia una Dedizione "libera" orfana, export JSON con duplicato. Causa probabile: l'importer aggiunge il feat dopo che il ricalcolo ha gia' concesso la Dedizione (`ensureClassArchetypeDedication` salta la concessione solo se il feat manuale esiste gia' al momento del ricalcolo). Riprodotto anche sulle varianti irregolare/destino. Da verificare lo stesso per Avenger/Warrior of Legend/Vindicator importati.

### C-L1 [LOW] Mobile 375: layout del pannello "Effetti situazionali" (Difesa)
Il pallino di stato "spento" della riga "Inseguire una Traccia: la prova fa avanzare un'indagine attiva" va a capo spezzando la parola ("spen/to"); le voci di "Modificatori opzionali per un tiro" sono strette in 3-4 righe (es. "+1 Stato – Tutti i tiri salvezza +6 proficiency..."), poco leggibili. Nessun overflow orizzontale di pagina.

### C-L2 [LOW] Mobile: glifi azione minuscoli e riga bloccata senza feedback
Nel planner le righe azione concesse (Escogitare uno Stratagemma, Seguire una Pista, Mettere sulla Pista, Egida Mistica) mostrano il simbolo azione/reazione a ~8px, a stento riconoscibile. Il tap sulla riga 🔒 "Dedizione del Detective Palatino" non fa nulla (nessun modale ne' messaggio sul perche' e' bloccata): atteso il blocco, manca solo un cenno.

### C-L3 [LOW] Stringhe inglesi residue in UI italiana
- Prompt dello slot Conoscenza Aggiuntiva: "CONOSCENZA AGGIUNTIVA — LORE SUBCATEGORY (E.G. WARFARE, SAILING)" e valore "Politics" (Horatio L2).
- Tradizione Arcano: valore "Arcane" nella riga "DEDIZIONE DELL'ARCIERE ARCANO — TRADIZIONE MAGICA".
- "Conoscenza (One Terrain)" nella riga Esploratore (Horatio L1).
- Tab Attacco: "+2d6 Colpo Strategico (Devise A Stratagem)".
- Dialog di import: i motivi sono "EN / IT" nella stessa riga a prescindere dalla lingua e i `kind` sono grezzi (`spells-empty`, `dedication`, `mythic-destiny`); e' la convenzione di `diagnostic()` e di `alert()`, non nuova.

### C-L4 [LOW] Select disabilitato senza motivo (FeatBrowser, mobile)
Red Mantis Assassin Dedication: "Seleziona" disabilitato (con divinita' Achaekek impostata, `checkPrerequisites` -> `reasons: ["Requires trained in sawtooth sabres"]`), ma il dettaglio mostra solo "Prerequisiti: ..." e nessun testo sul prerequisito non soddisfatto (`reasons` non e' mai mostrato: `FeatBrowser.tsx:594` lo calcola, nessun altro uso). Il blocco per competenza e' coerente con le regole (prerequisito reale), ma l'utente non sa perche'. Non classificato come regressione di B2 (qui il prerequisito e' riconosciuto e bloccante).

## Osservazione da verificare (non classificata)
Import Horatio: la riga "Incrementi di caratteristica" del livello 1 mostra **5 / 9** (incompleta), perche' i 4 incrementi liberi finiscono in `abilityBoosts.levelUp[1]` e `free: []`. I punteggi finali coincidono con l'export (str 10, dex 18, con 20, int 22, wis 20, cha 12). Lo stesso schema `levelUp[1]` + `free: []` c'e' anche per ErTigre, quindi sembra comportamento dell'importer anteriore a questo lotto; da decidere se spostarli in `free`.

## Verifiche eseguite (OK)
1. **Planner mobile, Investigatore Palatine (Esoterica), L5 e L6**: riga "METODOLOGIA — SCELTA: Esoterica" (EN "METHODOLOGY — CHOICE"), riga "METODOLOGIA ESOTERICA" sotto "SUL CASO" (EN "ESOTERICA METHODOLOGY"), azioni concesse "Escogitare uno Stratagemma", "Colpo Strategico", "Seguire una Pista", "Mettere sulla Pista"; L2: "🔒 Dedizione del Detective Palatino" nello slot di classe + "Egida Mistica". Avenger e Warrior of Legend: "🔒 Dedizione del Vendicatore" / "🔒 Dedizione del Guerriero Leggendario". Nessun overflow orizzontale di pagina (scrollWidth 375), nessun tap target < 32px (button/a/choice-card/input), la barra schede scorre orizzontalmente (atteso).
2. **Duplicato free feat**: General Training (stirpe) con scelta "Tenace" fatta dalla UI: "Tenace" compare una volta (riga figlia), nessun "TALENTO LIBERO" duplicato.
3. **Werecreature**: tipo scelto dalla UI -> "Tigre Mannara" (lista: Pipistrello, Orso, Cinghiale, Coccodrillo, Alce, Ratto, Squalo Mannaro, Tigre Mannara, Lupo Mannaro). Pannello situazionale (Difesa): "Forma animale" e "Forma ibrida" mostrano solo la velocita' ("Velocita' Terra 25"), l'effetto "Taglia: Grande" e "+2 Stato – Danni dei Colpi in mischia" compare UNA volta sotto "Crescita Terribile". Attivando Forma animale + Crescita Terribile: stato "ATTIVO", taglia Grande, in Attacco compaiono gli attacchi della forma (1d8+2 perforante, 1d6+2 tagliente). Il +2 stato ai danni e' marcato "dipende anche dal tiro" (resta modificatore opzionale sul tiro): non verificato aprendo il dado.
4. **Import Horatio** (UI, 375 IT e EN): nessun crash; `gradualAbilityBoosts` true, punteggi finali = export; **nessun avviso di Dedizione irregolare** (L6 Scrollmaster+Eldritch Archer regolare per la regola PFS, L2 Palatine+Pathfinder Agent regolare: la Dedizione class archetype non conta nel vincolo); solo 2 avvisi non pertinenti (spellcasting entry vuota, preparati "Archetype Wizard"). Senza Scrollmaster: avviso non bloccante "Eldritch Archer Dedication (dedication: rule of two feats ... Pathfinder Agent (1) ... / regola dei due talenti ...)". Con Archfiend+Godling: avviso `mythic-destiny` "only one mythic destiny ... / un solo destino mitico" (+ avviso `feat-choice` realmDamage atteso). Il personaggio viene importato come nuovo, una sola riga Palatine in UI.
5. **EN** (Palatine+Werecreature L6, Avenger L6, Warrior of Legend L6, 7 tab: Creation, Defense, Attack, Actions, Feats, Skills, Profile): scansione automatica di parole italiane e chiavi grezze (`a.b`, `{...}`, `undefined`, `NaN`, `[object`, "Unknown prerequisite"): 0 occorrenze. FeatBrowser EN/IT: Hellknight Dedication selezionabile con avviso "Cannot be checked automatically, please verify: trained by a Hellknight Order" (IT "Non verificabile in automatico, controlla tu: ..."); Avenger Dedication selezionabile con avviso "Prerequisites: Avenger"; Rogue Dedication selezionabile senza avvisi dopo la Dedizione class archetype (la Dedizione concessa non conta nel vincolo).
6. **Builder-mode** (Palatine+Werecreature, Avenger, Warrior of Legend, L6 -> L1 -> L6 con i bottoni − / + reali): `feats[]` (id, livello, source, grantedBy, choices) identico a ogni passo e al ritorno a L6 (feat count 5 / 2 / 3), righe 🔒 Dedizione presenti a ogni livello, 0 errori console.

## NON eseguito / non verificato
- Warrior of Legend e Avenger solo su mobile 375 in IT (builder-mode e riga bloccata); Vindicator, Way of the Spellshot, Light Mortar, Seneschal, Bloodrager, Battle Creed/Harbinger non provati. Non provato "togli il class archetype -> la Dedizione sparisce" dalla UI.
- Import: solo la fixture Horatio e due varianti sintetiche (senza Scrollmaster, con 2 destini); non provato desktop 1366, ne' ErTigre/Thandrin via UI.
- Il dado/"Modificatori opzionali" con il +2 Crescita Terribile non aperto; tap targets misurati solo come dimensione (nessun tap fisico).
- Dedizioni mitiche: avviso "secondo destino" nel FeatBrowser (dettaglio) non visto a schermo.
- Prove c1-c8 su porta 5201 invece di 5243 (vedi sopra).
- Sessione fermata per budget: nessun altro passo eseguito.
