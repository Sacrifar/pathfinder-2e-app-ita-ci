# QA archetipi v5 — Area D (Battle Creed + Palatine + Avenger, Seneschal, Bloodrager)

Data: 2026-11-09. Worktree `integrazione-fix` (branch `integrazione/fix-classi`, modifiche non committate = stato verificato). Dev server Vite porta 5251 (avviato da me). Playwright/Chromium 1366x768, **IT**, un solo browser. SOLO REPORT: nessuna modifica a `src/`.
Punti del brief coperti: **1** (Battle Creed, Palatine, Avenger), **5** (Seneschal), **6** (Bloodrager). Non coperti: Warrior of Legend e Spellshot del punto 1 (non assegnati a QA-D), EN, mobile.

## Metodo
Seed dichiarato: personaggio vuoto di classe/livello/caratteristiche con `make()` (Chierico L4 Sarenrae, Investigatore L4, Ladro L4, Strega L4/L6, Barbaro L4). Per il caso "Witch's Charge preso a mano" il talento e' seedato nello slot di classe L6 (Strega L6); per "Robustezza presa a mano" e' seedata nello slot generale L3. Tutto il resto con clic reali nella scheda `/sheet/<id>` (carte del piano di livello, modali opzione/Accetta, tab Incantesimi, browser incantesimi, bottoni livello −/+). Stato letto da `localStorage` (`feats[]` con `grantedBy`, `spellcasting`, `archetypeDedications`) e dalle righe del piano. "Reload" = ricarica `/sheet/<id>`. Script in scratchpad (`c2..c7`, `cyc.mjs`, `w1.mjs`, `b1..b8`). **Console: 0 errori in tutte le sessioni (console.error e pageerror).**

## Esito per punto

### 1) Battle Creed / Palatine / Avenger — OK (con 2 note LOW)
| Caso (L4, IT) | Esito |
|---|---|
| **Chierico**: Credo della Battaglia → Guerriero Sacro → Credo della Battaglia (e: → Chierico Chiuso → Credo della Battaglia), reload dopo ogni passo | OK. Con Credo della Battaglia: riga L2 slot di classe **🔒 "Dedizione del Presagio di Battaglia"** (una sola `Battle Harbinger Dedication`, `grantedBy class-archetype:battle-creed:dedication`), slot di classe L2 occupato solo dalla riga bloccata. Cambiando Dottrina: sparisce la Dedizione, **sparisce Robustezza** (`Toughness` con `gb=battle-harbinger-dedication`), nessun orfano in `feats[]` ne' nel piano, slot classe L2 di nuovo "Non selezionato"; Guerriero Sacro concede Blocco con lo Scudo, Chierico Chiuso Iniziato al Dominio (corretti, uno solo). Ri-scegliendo Credo: Dedizione 🔒 ricompare (una volta), identico dopo reload. |
| Robustezza una sola volta | OK. **Dopo la scelta figlia** (Acrobazia/Atletica della Dedizione) compare la riga libera "Robustezza" L2 (una copia, `Toughness|L2|bonus`), stabile dopo reload; con Robustezza **gia' presa a mano** (slot generale L3): nessun duplicato, Robustezza manuale intatta al cambio Dottrina. |
| **Investigatore Palatine**: Esoterica → Empirismo → Esoterica, reload dopo ogni passo | OK. 🔒 "Dedizione del Detective Palatino" + "Identificazione Rapida" (riga libera) con Esoterica; con Empirismo spariscono entrambe e compare "È Strano" libera (slot di classe L1 e L2 liberi); ritorno a Esoterica: tutto una volta sola, stabile dopo reload. |
| **Ladro Avenger**: Vendicatore → Ladro → Vendicatore, reload | OK. 🔒 "Dedizione del Vendicatore" L2 solo con Vendicatore, nessun orfano con Ladro, ripristinata una volta. |

Note LOW (punto 1):
- **L-1 [LOW] `archetypeDedications` stantio dopo reload.** Alla prima apertura della scheda `recalculateDedicationTracking` (CharacterSheetPage, solo se il tracking e' vuoto) registra anche la Dedizione **concessa** (`{"battle harbinger":{"dedicationLevel":2,"featsCount":1}}`; idem `palatine detective`, `avenger`, `seneschal witch`), mentre senza reload resta `{}` (come da brief: la Dedizione concessa non conta nel vincolo). Cambiando poi Dottrina/Metodologia/Patrono la voce **non viene rimossa** e resta nel salvataggio. Effetto osservato: **nessun blocco** (scelta di "Dedizione del Guerriero" abilitata e riuscita con tracking stantio; nessun avviso). Incoerenza dello stato salvato, potenziale effetto sulla regola dei 2 talenti con altri archetipi (non provato oltre).
- **L-2 [LOW]** Battle Creed: la scelta figlia (Acrobazia/Atletica) non e' conservata quando si cambia Dottrina e si torna a Credo (torna "Non selezionato"; Robustezza ricompare solo dopo averla rifatta). Coerente col "ricalcolo da zero" ma da sapere. Il testo della Dedizione dice "se hai gia' Robustezza ottieni un altro talento generale a scelta": con Robustezza manuale **non viene offerto nessun talento generale aggiuntivo** (verifica non esaustiva).

### 5) Seneschal (Strega, Patrono Siniscalco) — OK
- Siniscalco → `Seneschal Witch Dedication` L2 🔒 ("Dedizione della Strega Siniscalca") + riga libera L2 **"Carica della Strega"** (`Witch's Charge`, `grantedBy seneschal-witch-dedication`), una sola copia, stabile dopo reload.
- Cambio patrono (Baba Yaga): spariscono Dedizione e Carica (nessun orfano, anche dopo reload). Ri-scelta Siniscalco: tornano una volta sola (reload OK).
- **Witch's Charge preso a mano** (seed L6 slot di classe): con Siniscalco nessun duplicato (`feats[]` ha una sola Witch's Charge L6 `class`, il grant non aggiunge la riga libera), cambio patrono e ritorno: il talento manuale resta, sempre una copia.
- Nota LOW **L-3**: la riga concessa ha `slotType` `undefined` subito dopo la scelta e `bonus` dopo il reload (cosmetico, non visibile nell'UI).

### 6) Bloodrager (Barbaro, Istinto Sangue Furioso) — OK nel flusso principale, 1 bug MEDIUM sulla rimozione
- Sangue Furioso → 🔒 "Dedizione del Furiasangue" L2 (`grantedBy class-archetype:bloodrager:dedication`) + scelta figlia **Arcano/Divino** ("Dedizione del Furiasangue — Scelta"); Arcano concede Arcano addestrato (Arcano A +7 a L4).
- **Tab Incantesimi**: sotto-scheda **"Archetipo Bloodrager"**, **CD 17 / attacco +7 a L4** (Car +1, Prof +2, Liv +4, spontaneo, `keyAbility cha`, `trained`), sezione Trucchetti con **2 righe "Non selezionato"**; a L2 CD 15 / +5; a L1 la sotto-scheda Archetipo scompare (Dedizione L2 conservata in `feats[]`), ricompare a L2 e L4 con CD corrette. Conferma L1/L2/L4/L2/L1/L2/L4: i 2 trucchetti scelti restano.
- **Selezione trucchetti**: clic su una riga vuota apre il Browser incantesimi con filtri "Tutti" + "Solo La Mia Tradizione": **tradizione Arcano → lista solo arcana, Divino → solo divina** (verificato: 34 trucchetti divini, 0 senza tradizione divina). I 2 trucchetti scelti compaiono nelle righe (es. Spruzzo Acido, Polvere Antica; Polvere Antica, Approssimare in Divino) e persistono dopo reload. Dopo 2 trucchetti non resta alcun segnaposto.
- Ricollocazione: il cambio di tradizione resetta alla tradizione di default dopo cambio istinto e ritorno (torna `arcane`).

**M-1 [MEDIUM] Cambiando istinto restano orfani gli incantesimi del Bloodrager.** Passi: Barbaro L4 → Sangue Furioso → tradizione Arcano → 2 trucchetti → Istinto Animale. Atteso: "cambia istinto → sparisce tutto". Ottenuto: spariscono Dedizione, riga 🔒 e sotto-scheda "Archetipo Bloodrager"; **restano** in `character.spellcasting`: `knownSpells` (2 id), `tradition: arcane`, `spellcastingType: spontaneous`, `keyAbility: cha`, `proficiency: trained`. Dopo reload il Barbaro (Istinto Animale) mostra nel tab Incantesimi **"CD INCANTESIMO 17 / ATTACCO INCANTESIMO +7"** e le sotto-schede Focalizzazione/Rituali/Incantesimi innati, come un incantatore (baseline: Barbaro senza istinto Bloodrager non mostra nessuna CD). Ri-scegliendo Sangue Furioso i 2 trucchetti ricompaiono (e la scelta Arcano/Divino torna "Non selezionato"/arcano).
Prima della reload (stessa sessione) il tab non mostra CD, ma il dato orfano e' gia' nello stato salvato.

## Non verificato / fuori area
- Warrior of Legend, Spellshot (punto 1), punti 2, 3, 4, 7 del brief (altre aree).
- EN e mobile. Scheda a L1/L2/L4 verificata solo per Bloodrager (piano e tab Incantesimi), per gli altri solo L4.
- Non provato un terzo trucchetto / un incantesimo di rango >= 1 (il browser mostra tutti i ranghi con filtro "Tutti": non verificato se la riga "Trucchetti" accetta incantesimi di rango superiore).
- Danni di "Polvere Antica" mostrati come "1 vuoto + 0 vuoto" nella riga trucchetto (possibile problema di formattazione/traduzione danno vuoto; non analizzato).
- Non implementati (attesi): vincolo trucchetto con tiro per colpire, Drained 1, tratto rage sugli incantesimi, danno extra Blood Magic.

## Riepilogo severita'
HIGH 0 · MEDIUM 1 (M-1) · LOW 3 (L-1, L-2, L-3) + 2 osservazioni non verificate a fondo (danno "vuoto", rango trucchetti).
