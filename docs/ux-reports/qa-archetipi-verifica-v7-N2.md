# QA archetipi v7 — N2 (mobile 375x812) — PARZIALE (budget sessione esaurito)

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi`. Dev server Vite porta 5302 (mio). Playwright/Chromium 375x812 touch + userAgent mobile (Android), IT e EN, un solo browser alla volta. SOLO REPORT, nessuna modifica a `src/`. Script e screenshot nello scratchpad:
`C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\081a6af3-b623-4c24-989e-8c2e3c4532b5\scratchpad\qa\` (`lib.mjs`, `mh.mjs`, `n1..n23.mjs`, screenshot in `out\`, note grezze in `out\NOTES.md`).

Seed: `make()` + clic/tap reali per le scelte; stato letto da `localStorage` (`pf2e-characters`) dopo ogni passo e dopo reload di `/sheet/<id>`.

## Bug / osservazioni

| ID | Sev. | Dove | Passi | Atteso / Ottenuto | File sospetto |
|---|---|---|---|---|---|
| N2-1 | MEDIUM | Dettaglio trucchetto (IT **e** EN), es. Spruzzo Acido | Barbaro L9 Bloodrager, tab Incantesimi, tap sul nome | Atteso testo pulito. Ottenuto formula grezza "(ceil(@item.level/2)) persistent, acido danni" (IT) / "(ceil(@item.level/2)) persistent, acid damage" (EN). Screenshot: `out\n18-it-spell-detail.png` | `src/utils/spellText.ts` o pulizia descrizione in `pf2e-loader.ts` (E17 sta editando `spellText.ts`: ricontrollare dopo) |
| N2-2 | MEDIUM | Tab Difesa, Resistenze (Bloodrager) | Barbaro Bloodrager, tab Difesa | Chiave/slug grezzo visibile: "Danni tutto da **the-creature-whose-blood-you-last-harvested**" (IT), "All damage from the-creature-…" (EN), resistenza 5 situazionale (Resistenza Furiosa). Atteso nome leggibile ("la creatura di cui hai raccolto il sangue per ultima"). Fonte: `out\n23-it-1.txt` riga 67 | `src/utils/barbarianRagingResistance.ts` / `src/utils/recalcDefenses.ts` (non ancora letti) |
| N2-3 | MEDIUM | Pannello Effetti situazionali, Difesa/Attacco (layout) | Investigatore L5 + Dedizione Detective Palatino, tab Difesa | Badge stato `.situational-state` ("spento"/"ATTIVO") compresso a 22px: va a capo "spe/nto", "ATT/IVO". I "Modificatori opzionali per un tiro": testo in colonna strettissima ("Competen/za"), con `em` accanto: illeggibile a 375px. Screenshot: `out\n10-it-situ.png`, `out\n7-it-tab1-DIFESA.png` | `src/components/desktop/SituationalEffectsPanel.tsx`, `src/components/common/OptionalModifierTicks.tsx`, `src/styles/mobile-character-sheet.css` |
| N2-4 | LOW | Dettaglio Arte Magica dell'Arcimago (Mago L20, IT) | Mago L20, tap carta read-only "ARTE MAGICA DELL'ARCIMAGO" | Descrizione tutta in inglese sotto IT (in EN ok) + nome misto "Potenza dell'Arcimago" dentro il testo inglese | `src/data/translations.ts` / `src/data/i18n/feats.it.json` |
| N2-5 | LOW | Righe trucchetto e testo in furia (IT) | Bloodrager, entra in furia, tab Incantesimi | Riga mostra badge "🩸rage" e testo "hanno il tratto rage" in inglese sotto IT | `src/components/desktop/SpellRow.tsx`, `src/i18n/it.ts` |
| N2-6 | LOW | Carta Guerriero della Leggenda (IT) | Guerriero L4, tap carta alternativa | Descrizione IT contiene "Warrior of Legend Dedication", "Diehard" in inglese, mentre il planner dice "Dedizione del Guerriero Leggendario"/"Tenace" | `src/data/classSpecializations.ts` |
| N2-7 | LOW | Spellshot (Pistolero) | Via dello Spellshot | Nome incoerente: Via "Spellshot" ma talento "Dedizione del Colpo Magico" | `src/data/translations.ts` |
| N2-8 | LOW | Dialog riga 🔒 (Talento di classe) | Tap su riga 🔒 | Nota presente ("Concessa dalla tua scelta di Via dello Spellshot." / EN idem) ma sotto il titolo c'è un riquadro grigio vuoto (contenitore azione vuoto) | `src/components/mobile/MobileCharacterSheet.tsx` (`action-cost-display` con `detail.action` vuoto) |
| N2-9 | LOW | Pannello dadi spell (mobile) | Tap azioni riga trucchetto | Bottoni "Attacco incantesimo (+13)" 154x28, "Danno" 154x25, "Critico" 154x25 sotto i ~32px; X 36x36; dadi 100x41 ok | `src/components/common/GlobalDiceDisplay.tsx` |
| N2-10 | LOW | Browser incantesimi / FeatBrowser mobile | Aprire browser con Filtri espansi | Ricerca nascosta dietro "Filtri ▾" (collassato di default); con Filtri aperti + dettaglio, la lista resta ~1 riga visibile; "Mostrati 300 / 899" | `src/components/desktop/FeatBrowser.tsx` |
| N2-11 | LOW | Testo piccolo | Difesa/Abilità | Lettere proficienza A/E/M/L a 9px, badge prof/tag fonte azione/label a 10px | `src/styles/mobile-character-sheet.css` |

## A) Lacune note (misurate)
- **Overflow orizzontale pagina: nessuno** su tutte le 9-10 tab (scrollWidth = 375 = viewport) in IT; solo la striscia tab scrolla (previsto).
- **Checkbox Palatine/optional tick:** `input` 22x22 ma la `label.situational-toggle`/`.optional-tick` è tutta tappabile (329x48, 329x72, 329x96, 325x44): usabile col tocco. Tap sul testo della label alterna lo stato. Gli effetti "self:effect:…" persistono (`activeToggles`, ok dopo reload); i tick opzionali sono armati solo in sessione (non persistono, per progetto).
- **Glifi azione:** `img.action-icon` 14px (Creazione/Talenti, dopo il nome), 18px; nella lista Azioni ~22px. Il testo più piccolo è 9px (lettere proficienza), vedi N2-11.
- **Pannello situazionale stretto:** confermato, vedi N2-3.

## B) Planner e sistemi (IT, poi EN)
- **Mago L1/L20:** scuola e tesi si scelgono nel planner (`wizardArcaneThesis`, `classSpecializationId`), grimorio 20 incantesimi curricolari, persistono dopo reload; Scuola Elementale → carta figlia "ELEMENTO — SCELTA" (select Aria/Terra/Fuoco/Metallo/Acqua/Legno) → `wizardElement: fire` persiste. L20: carta read-only Arte Magica dell'Arcimago apre il dettaglio (EN ok, IT inglese: N2-4). EN: stesso esito.
- **Spellshot (Pistolero L4):** Via → Dedizione 🔒 + UNA carta figlia abilità; Atletica → `choices ["Athletics"]`, Atletica addestrata, stabile dopo reload, tab Incantesimi appare. IT e EN.
- **Bloodrager (Barbaro L9, Sangue Furioso, Arcano):** istinto → carta 🔒 Dedizione + carta Tradizione; trucchetti aggiunti dal browser mobile: righe `3d6 acido + 2 acido` (Spruzzo Acido L9) e `2d6+2 vuoto + 3 persistente vuoto` (Polvere Antica); Lancia 55x44 / 44x44 → Prosciugato 1 (PF max 134→125); Raccogliere il Sangue 319x66 disabilitato a Drained 0 (title presente), dopo il lancio abilitato; tap → Prosciugato rimosso, PF temporanei 2, `activeToggles ["self:effect:harvest-blood"]`. Furia: pulsante "Entra in Furia"/"Rage" (Azioni) → `activeRage {damageBonus 4, tempHP 11}`, "FURIANDO! 10 round rimasti", persiste dopo reload (IT e EN).
- **Warrior of Legend (Guerriero L4):** select alternativo → `fighterWarriorOfLegend: bludgeoning`, Dedizione 🔒 + Tenace, Debolezza Contundente 2 in Difesa, stabile dopo reload (IT e EN).
- **Dedizione irregolare (FeatBrowser mobile):** Guerriero L4 con Wizard Dedication L2, tap "Dedizione dell'Arciere": avviso arancione "⚠ Dedizione irregolare (regola dei due talenti). Puoi prenderla comunque. Mago richiede ancora 2 talenti." (EN idem), selezione accettata e persistente.

## C) Interazioni
- Tap su riga 🔒: dialog con la nota (N2-8 per il riquadro vuoto). Dettaglio trucchetto si apre (tap sul nome, 273x44). Lancio con tiro dadi: pannello dadi si apre dai ·44x44, tiro danno Spruzzo Acido totale 16 (3d6+2) e 8 (EN, altro tiro), etichetta "Tiro del danno: Spruzzo Acido".
- Sweep testo tab (IT e EN): nessuna chiave i18n grezza, nessun testo inglese di rilievo sotto IT oltre a N2-2/N2-4/N2-5/N2-6; nessun italiano sotto EN.

## D) Persistenza dopo reload (mobile)
Scelte planner (scuola/tesi/elemento, Via + abilità, istinto + tradizione, WoL): OK. Furia attiva: OK. Toggle situazionale "Inseguire una Traccia" e `harvest-blood`: OK; tick opzionali non persistono (per progetto).

## Console
0 errori in run puliti (IT e EN). Eccezione: durante edit altrui via HMR (`useLanguage.tsx`) comparso "useLanguage must be used within a LanguageProvider" e un 500 su `spellText.ts` (errore sintassi a metà edit di E17): transitorio, run successivo pulito.

## NON verificato
- Mago: scelta carte Scelta oltre scuola/tesi/elemento (es. Sostituzione/Nesso del Bastone), spellbook dopo cambio scuola, slot preparati/lancio di un incantesimo preparato; WizardModal (escluso).
- Bloodrager: Blood Rage con tick/dadi (Rising/Surging/Exultant), cambio istinto dopo furia, lancio in furia con il pannello dadi a livelli alti; Spellshot: trucchetti della Dedizione e lancio.
- Sweep EN completo della Difesa Bloodrager (N2-2 visto in EN via file), sweep EN su Palatine; misure touch in EN; tablet/altri viewport.
- Fonte esatta di N2-2 (probabile `barbarianRagingResistance.ts`/`recalcDefenses.ts`, non letti) e di N2-1.

## Per riprendere
`npx vite --port 5302 --strictPort` (fermato a fine sessione, va riavviato), `QAURL=http://localhost:5302 node nN.mjs it|en` dallo scratchpad sopra. Prossimi passi: confermare N2-2/N2-1 con una lettura del codice; completare "NON verificato".
