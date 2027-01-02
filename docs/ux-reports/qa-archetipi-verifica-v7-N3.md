# QA archetipi v7 — N3 (D trucchetti innati/da oggetto, E persistenza planner, C-resto Bloodrager)

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi`, modifiche non committate di altre sessioni. Dev server proprio `npx vite --port 5304 --strictPort` (fermato a fine lavoro). Playwright + Chromium in cache, **un solo browser**, 1366x768. SOLO REPORT: nessuna modifica a `src/`, nessun commit.

Metodo: personaggio creato con `make()` (classe/livello/caratteristiche) poi scelte fatte con clic reali sul planner (carte, modali, bottoni livello). Un processo Chromium per livello (il dado 3D/WebGL fa andare in "Target crashed" il browser dopo 3-4 aperture consecutive: non e' un bug dell'app). Console: **0 errori** in tutte le run, salvo un `ReferenceError: processAnnotations is not defined` isolato e non riproducibile durante un edit HMR di un'altra sessione (`pf2eAnnotationParser.ts`, la funzione esiste a riga 513).

Esito: **0 HIGH, 2 MEDIUM, 4 LOW**.

## Bug

| # | Sev. | Descrizione | Passi | Atteso / ottenuto | File sospetto |
|---|---|---|---|---|---|
| 1 | MEDIUM | **Trucchetto dannoso concesso da un oggetto: danno sbagliato e fisso, non segue il livello.** Frustata di Vitalita' (Vitality Lash) da Hunter's Brooch mostra sempre **3d6 vitalita'** a L1/3/7/9/11 (IT e EN); il nome riga e il dettaglio dicono "(1)" / "GRADO 1" e il testo del dettaglio dice "Infliggi 2d6" | Guerriero L11 (seed), aggiungere Hunter's Brooch (`4ObrlZ5GhCPA2E2s`, investito), tab Incantesimi > "Concessi da oggetti"; abbassare il livello 11 -> 1 col bottone | Atteso: come il trucchetto innato da talento (che funziona: vedi sotto) cioe' 2d6 a L1 e aumento di 1d6 per grado di incantesimo seguendo la meta' del livello arrotondata per eccesso. Ottenuto: 3d6 ovunque (riga, dettaglio `3d6 vitalita'`; i trucchetti da oggetto non hanno il pulsante dado). Causa dedotta dal codice: `SpellGrantingItem` registra `rank: 1` per i trucchetti (rango base 0), `SpellsPanel` usa `rank > base.rank` e crea una copia intensificata a rango esplicito 1 (+1 passo: 2d6 -> 3d6) che salta `getDisplayedSpellDamage` e l'auto-intensificazione al livello; l'etichetta `(1)` accanto a un trucchetto e' il sintomo. Conferma: `pf2e-loader.ts:705` assegna `rank: 0` ai trucchetti. Tra gli oggetti della tabella fissa Hunter's Brooch e' l'unico con trucchetto dannoso (gli altri: Telekinetic Hand, Prestidigitation, Ghost Sound, Figment, Message, Guidance, Read Aura, Shield, Detect Magic, Sigil, senza danno; stessa etichetta `(1)` e stesso "GRADO 1" nel dettaglio) ( Ring of Sigils e' senza danno: l'intensificazione conta solo per la durata e il dettaglio resta "GRADO 1" anche a L11 invece di rango 6) | `src/components/desktop/SpellsPanel.tsx` (~2060-2064, `itemSpellRows`, ramo `rank > base.rank`), `src/data/spellGrantingItemsFixed.ts` (righe 68-83, `rank: 1` sui trucchetti) |
| 2 | MEDIUM | **Nel pannello Talenti (desktop) cliccare un talento non fa nulla** (risposta alla domanda di N1: non e' voluto, e' un segnaposto). Non c'e' modo di leggere la descrizione di un talento gia' acquisito dalla scheda, es. Blood Calls Blood | Barbaro Bloodrager L8/L12/L18, tab Talenti (IT/EN), clic su `.feat-item` | Atteso: apre il dettaglio/browser del talento (come sul layout che usa `onOpenFeatBrowser`). Ottenuto: nessun modale; in console compare `Feat: {featId: blood-calls-blood, level: 4, source: class, slotType: archetype}` (verificato). Il layout desktop `activeTab === 'feats'` passa `onFeatClick={(feat) => console.log('Feat:', feat)}`; l'altra istanza (riga 614) passa `onOpenFeatBrowser?.(feat.featId)` e funziona | `src/components/desktop/DesktopCharacterLayout.tsx:884` (ref. `FeatsPanel.tsx:218` `onClick={() => onFeatClick(feat)}`) |
| 3 | LOW | Righe innate da talento (es. Spruzzo Acido da Magia Ultraterrena): **nessun modo di aprire il dettaglio** (descrizione, intensificazione); clic sulla riga e sull'icona azione aprono entrambi il dado, mentre le righe "da oggetto" aprono il dettaglio | Elfo con Magia Ultraterrena, tab Incantesimi, clic sul nome della riga (IT e EN) | Atteso: dettaglio con testo e danno per grado. Ottenuto: si apre solo il pannello dadi (dado riga = tooltip dado: coerente, ma senza dettaglio) | `SpellsPanel.tsx:2012` (`itemGrantKey ? handleViewSpellDetails : handleOpenDiceBoxForSpell(..., 'other')`) |
| 4 | LOW | Blood Calls Blood (Bloodrager, bottone "+1 Prosciugato" / "+1 Drained"): **nessun tooltip** ne' descrizione (`title=""`) in IT e EN; Siphon Magic ha un tooltip che parla di "icone degli slot" che nel riquadro non ci sono. Gia' noto da N1 (LOW 4), riconfermato | Bloodrager L8/12/18, tab Incantesimi, mouse sui bottoni | Atteso: tooltip con innesco/effetto. Ottenuto: vuoto | `src/components/desktop/BloodragerSpellBox.tsx` (~49-58), chiavi `bloodrager.*` |
| 5 | LOW | Cambio istinto da Sangue Furioso ad Animale **con furia attiva e Prosciugato 4**: la Dedizione sparisce e il tab Incantesimi sparisce, ma resta la condizione **Prosciugato 4** (PF max 88 invece di 120, vedi L8) e restano nel Talenti i talenti Rising/Blood Calls Blood/Siphon Magic senza il prerequisito; la furia resta attiva (corretto). Tornando a Sangue Furioso tutto riappare (Drained 4, Dedizione). L'unico modo per togliere Prosciugato e' il pannello condizioni | Barbaro L8 Bloodrager, furia + 2 lanci + Blood Calls Blood + Siphon Magic, cambiare la carta Istinto in Istinto Animale | Atteso (da decidere): Prosciugato dovuto al Bloodrager non resta (o avviso). Il toggle Harvest Blood viene rimosso correttamente (`pruneHarvestBloodToggle`) | `src/utils/bloodragerSpellFeatures.ts`, `characterRecalculator.ts` |
| 6 | LOW | Cleric/Champion con sfondo "Vendicatore di Abadar" (e Scout "Esploratore"): la carta figlia "Abilita' a tua scelta" apre un modale **senza descrizione dello sfondo** (solo il `select`), mentre "Esploratore — Conoscenza" mostra la descrizione completa: incoerenza minore | Chierico/Campione L1, carta "Vendicatore di Abadar — Abilita' a tua scelta" | Ottenuto: titolo + select + Conferma. Atteso: stessa descrizione sfondo di Scout | `PlanChoiceModal.tsx` (ramo select) |

## Esiti per punto

### D) Trucchetti innati e da oggetto con heightening

- **Innato da talento (Magia Ultraterrena, Elfo, scelta "Spruzzo Acido" con la UI reale: carta figlia "Magia Ultraterrena — Scegli un trucchetto", 57 opzioni): OK.** Riga = tooltip dado = pannello dadi: L1 `1d6 acido + 1 acido`, L7 `2d6 + 1`, L9 `3d6 + 2`, L11 `3d6 + 2` (rango = meta' del livello arrotondata per eccesso: 1/4/5/6, +1d6 ogni 2 gradi e +1 al danno splash), critico `2×`. Identico in EN (`Acid Splash`, `acid`). Dopo reload a ogni livello: righe invariate. Bonus attacco/CD (+4/14 a L1, +16/26 a L11) coerenti con la caratteristica.
- Descrizione del talento in IT: "Un trucchetto viene intensificato a un grado pari a meta' del tuo livello, arrotondato per eccesso": coerente col comportamento.
- **Da oggetto: Bug 1 (MEDIUM).** Hunter's Brooch: 3d6 fisso L1-L11 (IT/EN). Ring of Sigils (`yzc8Sll1YMWq8PpR`, investito): riga `Sigillo (1) · Ring of Sigils`, nessun danno (corretto: Sigil non ha danni), il dettaglio apre ("GRADO 1", `unlimited`) ma resta GRADO 1 a L11/9/7/1 invece di seguire il livello (l'intensificazione di Sigil cambia la durata: 3o 1 mese, 5o 1 anno, 7o mai).
- Righe da oggetto non hanno il pulsante dado (`.spell-row-actions` non apre il pannello): coerente con "lancio" di trucchetto senza tiro, da confermare con il design.
- Bug 3 (LOW): nessun dettaglio per le righe innate da talento.

### E) Persistenza dopo reload delle scelte del planner (IT; livello 1 e 10)

Tutti gli elementi: scelta -> reload -> stesso valore sulla carta e nello storage; **cambio scelta -> reload -> nuovo valore persistente**. Nessun elemento perso o tornato al default; 0 errori.

| Caso | L1 | L10 | Note |
|---|---|---|---|
| Strega: Patrono (17), Malefici (2) | OK | OK | Patrono "Strega Zanzara", Malefici "Famiglio Sfasato" (`witchHexSpell: phase-familiar`) persistono; default Malefici "Marionetta del Patrono" |
| Druido: Ordine (9), Voce della Natura (2) | OK | OK | |
| Chierico: Dottrina (3), Fonte Divina (2), Iniziato al Dominio (6) | OK | OK | Cambio Dottrina->Credo della Battaglia: la carta Iniziato al Dominio sparisce e a L10 compare "Dedizione del Presagio di Battaglia — Scelta" (atteso). Fonte Divina Guarigione<->Danno persiste |
| Campione: Causa (7), Incantesimo di devozione (3) | OK | OK | Giustizia->Iniquita', Scudi dello Spirito->Tocco del Vuoto persistono |
| Ranger + Background Scout | OK | OK | Abilita' (select), Conoscenza testo libero (Foreste->Caverne), Vantaggio del Cacciatore Fitta->Giustiziere persistono (anche a L10) |
| Ranger + Legato allo Zodiaco | OK | OK | Segno "Il Drago del Sottosuolo" + Vantaggio del Cacciatore Fitta persistono; cambio ok |
| Guerriero + Legato allo Zodiaco + abilita' di classe | OK | OK | |

EN: solo Scout L1 completo (abilita' select, Lore testo libero, Hunter's Edge Flurry->Vindicator): persistono dopo reload. Chierico/Campione/Strega/Druido/Zodiac non rifatti in EN (script con regex IT; run interrotto).

### C-resto) Bloodrager (Barbaro, Sangue Furioso, Arcano) — L8 (IT), L12 (IT), L18 (EN)

- **Il "modale Rage" di N1 non esiste**: il bottone "Entra in Furia" / "Rage" nel tab Azioni (`RageToggle`) attiva direttamente la furia (nessun modale). Il modale che bloccava lo script n1c era il modale del planner rimasto aperto dal setup. Furia: `activeRage` true, PF temporanei +10 (L8), +15 (L12), +22 (L18) = livello + Cos, "FURIANDO! 10 round rimasti" e bottone "Termina Furia".
- Riquadro Furiasangue / Bloodrager (IT+EN): "Prosciugato/Drained N", bottoni Raccogliere il Sangue (disabilitato a Prosciugato 0; +2/+3/+4 PF = mod. Cos), Il Sangue Chiama Sangue, Risucchio Magico; in furia compaiono badge `🩸furia`/`🩸rage` sugli incantesimi e il testo Furia di Sangue / Blood Rage.
- **Tick Blood Rage nel pannello dadi** (Spruzzo Acido): L8 Drained 0: `+4`; Drained 1: `+5 (4+1 Rising)`; Drained 4: `+5` (solo Rising a L8). L12: Drained 0 `+4`, 1 `+5`, 4 `+7 (4+3, Rising+Surging)`. L18 (EN): `+8`, `+9 (8+1)`, Drained 4 `+16 x2` (Exultant raddoppia). Corrisponde alla logica di `getBloodRageSpellDamage`. L'etichetta usa il Prosciugato al momento del lancio.
- Heightening con furia: L8 `2d6+1`, L12 `3d6+2`, L18 `5d6+4` (rango 4/6/9). Riga = dado = tooltip.
- Drained: ogni lancio +1; Blood Calls Blood e Siphon Magic +1 ciascuno (verificato 0->1->2->3->4->5); PF massimi e correnti scalano di livello x Drained (L8: 120/112/104/96/88/80; L12: 188->152->140; L18: 296->242->224). Raccogliere il Sangue: Drained -1, PF temp = max(attuali, mod Cos) (quindi non cumula), toggle situazionale `self:effect:harvest-blood` attivo e riquadro "Raccogliere il Sangue ✓".
- **Reload con furia attiva (L8/L12/L18)**: stato identico (`rage`, condizione Drained, PF temporanei e correnti/max, toggle Harvest, badge, riquadro).
- Cambio istinto dopo furia: vedi Bug 5; furia resta attiva, non compare piu' il testo Blood Rage ne' il tab Incantesimi; tornando a Sangue Furioso lo stato torna come prima.
- Lancio in furia ad alti livelli: ok, nessun errore, il tick Blood Rage segue Rising/Surging/Exultant con le condizioni della descrizione.
- Descrizioni dei talenti: Bug 2 (niente dettaglio dal pannello Talenti). Nomi IT coerenti: "Magia del Sangue Ascendente", "Magia del Sangue Impetuosa", "Magia del Sangue Esultante", "Il Sangue Chiama Sangue", "Risucchio Magico". Nessuna chiave grezza (`{x|..}`, `@UUID`, `undefined`) nel corpo pagina.
- Nota script: nel run EN il reload ha riportato la UI in italiano perche' lo script reimposta la lingua con `addInitScript` ad ogni navigazione (artefatto del test, non un bug).

## NON verificato

- D: Natural Ambition / Arcane Evolution e altri talenti che concedono trucchetti (testato solo Magia Ultraterrena); solo Hunter's Brooch e Ring of Sigils per gli oggetti (altri oggetti con trucchetto dannoso nella tabella `spellGrantingItemsFixed.ts` non provati: il Bug 1 potrebbe colpirli tutti); dettaglio del trucchetto innato non apribile (Bug 3), quindi il confronto riga/dado/dettaglio e' riga=dado.
- E in EN: solo Scout L1 (vedi sopra); Chierico/Campione/Strega/Druido/Zodiac non rifatti in EN. Non testati livelli diversi da 1 e 10 ne' altre classi.
- C: Siphon Magic non rigenera visibilmente slot (il riquadro non ha icone slot); non verificata la descrizione ufficiale dei due talenti perche' non apribili (Bug 2); L18 solo EN, L8/L12 solo IT; Cambio istinto non verificato in EN; Exultant richiede Arcana leggendario/Surging master: le prerequisiti non sono stati controllati (seed diretto dei talenti).
- Mobile non testato.

## Per riprendere

Script in `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\c4a66ed7-7c17-42ec-9cb7-62605a42c780\scratchpad\qa\` (temp, puo' sparire): `d2.mjs` (D: `seed|view <lang> feat|item <livello>`, env `ITEMID`/`ROWNAME`), `e2.mjs`/`e3.mjs`/`e4.mjs` (E), `n3c.mjs <livello> <lang>` (C, env `INSTINCT=skip`). Setup: `npx vite --port 5304 --strictPort`, `QAURL=http://localhost:5304 node ...`.
