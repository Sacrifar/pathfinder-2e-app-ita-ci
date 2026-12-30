# QA archetipi v4 — Area A (lotto 2b-2: 9 class archetype) — PARZIALE

Data: 2026-11-08. Worktree `integrazione-fix` (branch `integrazione/fix-classi`, modifiche non committate). Dev server Vite porta 5241 (avviato da me). Playwright/Chromium 1366x768, IT, un solo browser. SOLO REPORT.
**Stato: PARZIALE** (budget di sessione esaurito). Voci 1-5 fatte per tutti e 9; voci 6-7 (Dedizione normale + terza Dedizione con regola dei due talenti; Dedizione class archetype scelta a mano) NON concluse; L1 Avenger/Vindicator letto solo in parte.

## Metodo
Seed (dichiarato): personaggio vuoto L4 con classe/caratteristiche tramite `make()` (nessun talento/archetipo). Tutto il resto con clic reali nella scheda `/sheet/<id>`: carta "Specializzazione/Metodologia/Via/…— Scelta" di Livello 1 (modale → opzione → Accetta/Conferma; Guerriero della Leggenda: select + Conferma), scelte figlie della Dedizione, bottoni −/+ del livello, riscelta di un'altra opzione per togliere il class archetype. Stato letto da `localStorage`. Script: `scratchpad/qa4` (`run1.mjs`, `run2.mjs`, `ded.mjs`).

## Esito per class archetype (IT, L4)
| Class archetype (classe → scelta UI) | Dedizione al L2 nello slot di classe, bloccata | Effetti | L4→L1→L4 | Tolto il class archetype | Console |
|---|---|---|---|---|---|
| Palatine Detective (Investigatore → Metodologia Esoterica) | OK 🔒 "Dedizione del Detective Palatino"; clic sullo slot: nessun modale/nessun Rimuovi | OK: riga "Egida Mistica" (azione) sotto L2; situazionale "+1 Stato – Tutti i tiri salvezza (… Effetto con tratto: Mentale)"; Quick Identification | Dedizione presente a L1 e di nuovo a L4 | OK: sparisce Dedizione e Quick Identification, resta solo il grant della nuova metodologia | 0 |
| Avenger (Ladro → Specializzazione Vendicatore) | OK 🔒 | Intimidazione addestrata, Dedizione presente | OK | OK nessun orfano | 0 |
| Warrior of Legend (Guerriero → privilegio alternativo, debolezza contundente) | OK 🔒 "Dedizione del Guerriero Leggendario" + Tenace concesso | Acrobazia/Atletica addestrate | OK | OK (Dedizione e Tenace spariscono) | 0 |
| Way of the Spellshot (Pistolero → Via dello Spellshot) | OK 🔒 + scelte figlie "Abilità addestrata (Arcano è già addestrato dalla tua via)" e "Addestramento abilità" | tab Incantesimi "Archetipo Spellshot": CD 16, attacco +6, Arcano A; **nessun trucchetto selezionato** (lista vuota, vedi note) | OK | OK (incantesimi/abilità tornano al baseline) | 0 |
| Vindicator (**Ranger** → Vantaggio del Cacciatore "Giustiziere"; il brief diceva Campione) | OK 🔒 "Dedizione del Giustiziere" | situazionale "+2 Circostanza – Religione (… Bersaglio marcato: Preda cacciata, Il bersaglio venera la tua divinità)" tradotto | OK | OK | 0 |
| Light Mortar / Munitions Master (Inventore → Innovazione) | OK 🔒 "Dedizione del Maestro di Munizioni" | riga "Efficienza dell'Ingegnere" (azione) | OK | OK | 0 |
| Seneschal (Strega → Patrono Siniscalco) | OK 🔒 "Dedizione della Strega Siniscalca" | Occultismo addestrato (dal patrono); **Witch's Charge non concesso** (vedi M-2) | OK | OK | 0 |
| Bloodrager (Barbaro → Istinto Sangue Furioso) | OK 🔒 "Dedizione del Furiasangue" + scelta tradizione (Arcano/Divino) | Arcano addestrato; **nessun repertorio/tab incantesimi** (M-1) | OK | OK | 0 |
| Battle Creed (Chierico → Dottrina Credo della Battaglia) | OK 🔒 "Dedizione del Presagio di Battaglia" + scelta Acrobazia/Atletica; Robustezza (Toughness) concessa come "Talento libero" | Acrobazia addestrata; Colpo Reattivo (credo) | OK | non provato (opzioni Dottrina non esplorate) | 0 |

`archetypeDedications` resta `{}` con la Dedizione concessa: non conta nel vincolo (atteso).

## Bug / osservazioni
- **M-1 [MEDIUM, noto in audit come P/H] Bloodrager Dedication: nessun repertorio.** Il Barbaro con Sangue Furioso non ha tab Incantesimi, ne' scelta dei 2 trucchetti, ne' CD/attacco incantesimi (`bloodrager` assente da DEDICATION_SPELLCASTING; `docs/audit/overrides/archetype-bloodrager.json`).
- **M-2 [MEDIUM/LOW, noto P/L] Seneschal: la Dedizione dice "ottieni il talento Witch's Charge" ma nessun talento viene aggiunto** (nessuna riga nel planner, `feats` senza `witchs-charge`; il codice usa solo `witchs-charge` in `witchSimpleFeats.ts`).
- **L-1 [LOW] Strega/Inventore: opzioni Innovazione in inglese** nel modale ("Armor Innovation", "Construct Innovation", "Weapon Innovation", "Light Mortar Innovation") e nel valore della carta.
- **L-2 [LOW] Palatine: tipo "proficiency" in inglese** nel modificatore "+4 proficiency – Tutte le abilità (Ricordo Acuto…)". L'effetto +1 Stato e' etichettato "Tutti i tiri salvezza" con condizione "Effetto con tratto: Mentale" (comprensibile, ma l'etichetta sembra sempre attiva).
- **Da verificare (non bug certo) Battle Creed**: scegliendo Credo della Battaglia sparisce il talento libero "Iniziato al Dominio" del Chierico; non verificato sui manuali se sia voluto.
- **Spellshot**: il "+ Aggiungi incantesimo" va usato a mano per i 4 trucchetti; non verificato il flusso.
- Il brief indica Vindicator come Campione: nel codice e' il Ranger (edge "vindication").

## NON verificato
1. Dedizione normale dopo la concessa + terza Dedizione solo con 2 talenti del secondo archetipo: provata su Palatine ma lo script cercava le righe in modo errato (selettore corretto solo a meta'); **nessun risultato valido** per ora. Osservazione preliminare da NON considerare conclusiva: nel run difettoso "Dedizione del Duellante Aldori" risultava selezionabile (pulsante abilitato) con l'avviso "richiede ancora 2 talento/i" dopo un solo talento del secondo archetipo (potrebbe essere avviso non bloccante e non ricerca esatta). Da rifare con `scratchpad/qa4/ded.mjs` (regex esatta, righe `^Nome\s+Liv`).
2. Dedizione class archetype scelta a mano da chi non ha il class archetype (selezionabile con avviso).
3. L1 Avenger/Vindicator senza buchi funzionali (solo verificato che a L1 la Dedizione c'e' ancora nello stato salvato dopo L4→L1).
4. Rimozione del class archetype per Battle Creed; EN; mobile.
5. Altre classi del lotto (Ranger/Chierico) oltre ai campi esaminati; confronto abilita' con il JSON Foundry non completo.

## Prossimo passo
Riprendere da `ded.mjs` (porta 5241 da riavviare: `npx vite --port 5241 --strictPort`): palatine e bloodrager per la regola dei due talenti, poi test della Dedizione manuale su un Guerriero senza archetipo.
