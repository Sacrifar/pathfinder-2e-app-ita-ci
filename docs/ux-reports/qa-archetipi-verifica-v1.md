# QA browser di verifica fix archetipi (v1) — PARZIALE

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi`, modifiche E2+E3 non committate. Dev server Vite porta 5201 (PID 8992, avviato 2026-11-08 00:39 da altra sessione, NON da me; non l'ho ucciso). Verifica fatta dopo l'avviso del coordinatore: il processo e' `vite --port 5201 --strictPort` e serve il codice corrente del worktree (file E2/E3 modificati fino alle 13:48, es. `archetypeDedication.ts`, `featPlanChoices.ts`, `archetypeSpellPicks.ts`, `innateSpellSourcesArchetype2.ts`, risultano serviti con il contenuto su disco). Coerente con i risultati: il crash `toLowerCase` e le etichette numeriche/UUID non si riproducono piu'. Playwright (Chromium 1228 in cache), 1366x768, lingua IT, un solo Chromium. SOLO REPORT: nessuna modifica al repo oltre a questo file.

**Stato: voci 1-4 verificate, voce 5 NON eseguita** (budget di sessione esaurito prima di completarla). Script riusabili in `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/666cae3f-25cb-4f5c-907b-4a52fe5e8d01/scratchpad/qa` (`arch.mjs` helper UI, `v1`..`v5.mjs`, output JSON in `out/`).

## Metodo (UI reale)
- Personaggio base Guerriero L20 creato con la stessa funzione di test usata dai QA precedenti (`make`: personaggio vuoto con classe/stirpe/caratteristiche e abilita' addestrate per soddisfare i prerequisiti). Da li' TUTTO tramite clic nella scheda `/sheet/<id>`: click sullo slot "Talento di classe/abilita'", ricerca per nome IT, "Seleziona", poi click sugli slot figli "<Talento> — Scelta N / Addestramento abilita'" (modale opzioni, "Accetta"); rimozione con click sullo slot, selezione della riga, bottone rosso "Rimuovi"; livello con i bottoni − / + della sidebar.
- Nessuna chiamata diretta a `applyFeatSelection` ecc. Unica eccezione ("seed"): quando la UI NON permette di selezionare la Dedizione (vedi bug V1) il talento e' stato inserito in `character.feats` dal setup e le scelte sono comunque fatte via UI. Nei run "seed" lo snapshot "base" include gia' la Dedizione, quindi le differenze base→dopo-rimozione mostrano gli effetti rimossi (atteso), non residui.
- Lo stato per i confronti e' letto da `localStorage` (`pf2e-characters`) dopo ogni azione.

## Esito sintetico
- **Voce 1 (crash scheda): OK** su tutti e 5 (Dandy, Captain, Linguist, Kitharodian Actor, Red Mantis Assassin): la scheda si apre, nessun `pageerror`/`console.error`, scelte con etichette leggibili. Restano 2 bug minori e 1 MEDIUM (vedi sotto, V1/V2).
- **Voce 2 (rimozione Dedizione): OK** su 13/13 archetipi provati: nessun talento archetipo/concesso orfano, talenti non archetipo (Assurance, Toughness) restano, spellcasting/focus/sensi/abilita' tornano al baseline. Residuo solo `spellcastingFromFeats` (LOW, V4).
- **Voce 3 (mitici/Sanguimancer): tracking OK, MA** i talenti dei mitici non sono selezionabili (V3, MEDIUM).
- **Voce 4 (builder-mode): OK** (Kitharodian Actor e Sanguimancer).
- **Voce 5: NON eseguita** (vigilante, stonebound, war-mage, student-of-perfection, spellmaster, vindicator, warrior-of-legend, gelid-shard, timewracked). Bard coperto dalla voce 2.

## Voce 1 — crash scheda
| Archetipo | Dedizione via UI | Scelte offerte (etichette) | Scheda `/sheet/<id>` | Console |
|---|---|---|---|---|
| dandy | OK | "Inganno: Esperto", "Societa': Esperto", abilita' (Acrobazia, Arcano...) | OK | 0 errori |
| captain | **bloccata** (V1), seed | Scelta 1: Diplomazia / Intimidire; Scelta 2: "Coercizione di Gruppo" / "Impressione di Gruppo" (non piu' UUID) | OK | 0 errori |
| linguist | **bloccata** (V1), seed | "Societa': Addestrato" / "Societa': Esperto" (non piu' numeri), abilita' | OK | 0 errori |
| kitharodian-actor | OK | talenti con scelta "Natura: Esperto" (Animal Actor) | OK | 0 errori |
| red-mantis-assassin | **bloccata** (V1, anche deity Achaekek), seed | "Furtivita': Addestrato/Esperto", **"Trait Unholy" / "None Option"** (V2) | OK | 0 errori |
Talenti dell'archetipo aggiunti via UI quando i prerequisiti lo consentono (Dandy 12/16, Captain 10/11, Linguist 4/7, Kitharodian 10/10, Red Mantis 9/11): i rifiuti sono prerequisiti reali (maestro/leggendario in abilita', talento prerequisito). Nessuna etichetta numerica/UUID/`Compendium` nel testo della scheda (grep su tutte le tab).

## Voce 2 — rimozione Dedizione (bottone "Rimuovi" nello slot)
Setup: Dedizione + 3-5 talenti dell'archetipo (spellcasting/focus per primi) + Assurance + Toughness; rimozione dal modale dello slot della Dedizione.
| Archetipo | Dedizione | Talenti aggiunti | Dopo rimozione |
|---|---|---|---|
| cleric | UI | Basic Cleric Spellcasting, Basic Dogma (+Domain Initiate), Advanced Dogma, Divine Breadth | OK (spellcasting = baseline, 0 orfani); resta `spellcastingFromFeats` (V4) |
| bard | UI | 5 | OK; V4 |
| cultivator | UI | 5 | OK; V4 |
| dragon-disciple | UI | 3 | OK; V4 |
| sanguimancer | UI | Blood Shield, Exsanguinate, Transfusion, Venipuncture | OK, nessun residuo |
| wylderheart | seed | Demon-Hunting Companion, Wyldsinger, Blessed Sentinel, Primal Guardian (focus spell scelti via UI) | OK: sparisce Demon Lore; nessun orfano |
| time-mage | seed (UI bloccata: prerequisito) | Chronocognizance, Future Spell Learning, Spell Acceleration, Quickened Casting, Timeline-Splitting Spell | OK: sparisce focus spell e focus pool max 1→0 |
| shadowdancer | seed (UI bloccata: maestro Furtivita'/esperto Intrattenere) | Shadow Magic, Shadow Sneak Attack, Additional Shadow Magic, Shadow Illusion | OK: sparisce visione nel buio superiore; V4 |
| wildspell (mitico) | seed | solo Dedizione (V3) | OK: sparisce focus spell |
| warshard-warrior (mitico) | UI | solo Dedizione (V3) | OK |
| archfiend (mitico) | UI | solo Dedizione (V3) | OK |
| avenging-runelord (mitico) | UI | solo Dedizione (V3) | OK |
| runelord | seed (UI bloccata: prerequisiti) | 2 | OK |
In tutti: 0 errori console, scheda ricaricata OK, `archetypeDedications` svuotato, Assurance e Toughness restano. Non provato: bottone "Svuota" sullo slot della Dedizione (rimuove tutti i talenti dello slot-tipo, per design).

## Voce 3 — Dedizioni mitiche e Sanguimancer
- Tracking: Archfiend/Avenging Runelord/Warshard Warrior (livello 12) e Sanguimancer registrati in `archetypeDedications` dopo l'aggiunta dalla UI (es. `{"archfiend":{"dedicationLevel":12,"featsCount":1}}`) e rimossi alla rimozione. OK.
- Regola dei due talenti — Sanguimancer: subito dopo la Dedizione "Dedizione del Damerino" NON e' piu' elencata nel selettore; dopo 2 talenti Sanguimancer (Blood Shield, Exsanguinate) il Damerino viene selezionato e tracciato. OK.
- Archfiend: la regola blocca le altre Dedizioni (Damerino non elencato) ma i talenti dell'archetipo non sono selezionabili (V3).

## Voce 4 — builder-mode
Kitharodian Actor (9 talenti) e Sanguimancer (6): clic su "−" 19 volte → L1 (feats invariati, 9/9 e 6/6) e "+" 19 volte → L20: `feats[]` (id, livello, source, slotType, choices, grantedBy) identici prima/dopo. 0 errori console.

## Bug / osservazioni
### V1 [MEDIUM] Dedizioni non selezionabili dalla UI per prerequisiti testuali "sconosciuti"
`checkPrerequisites` tratta un prerequisito testuale non interpretabile come NON soddisfatto (`Unknown prerequisite: ...`) e `FeatBrowser` disabilita "Seleziona" (`FeatBrowser.tsx:755-759`). Colpiti: Captain Dedication ("you don't have an animal companion, construct companion, or other companion that functions similarly"; testo in inglese nel modale), Linguist Dedication ("You speak at least three languages."), Red Mantis ("deity is Achaekek", legittimo per la divinita'). L'utente non puo' prendere queste Dedizioni (il crash originale era raggiungibile solo da dati importati/seed). Atteso: prerequisiti non verificabili mostrati come avviso ma non bloccanti (o verificati: lingue conosciute >= 3, nessun compagno).
Anche Time Mage, Wildspell, Runelord, Shadowdancer risultano bloccate da prerequisiti reali non soddisfatti dal PG di test (non e' un bug, ma rende impossibile la prova senza seed).
### V2 [LOW] Etichette di scelta non tradotte/poco leggibili in Red Mantis Assassin
Scelta "Trait Unholy" / "None Option" (slot "Dedizione dell'Assassino della Mantide Rossa — Scelta", senza numero mentre l'altra e' "Scelta 1"). Atteso: "Empio"/"Nessuna".
### V3 [MEDIUM] I talenti degli archetipi mitici non compaiono nel selettore dei talenti di classe
Con Archfiend Dedication attiva (L12) e un slot di classe L14 libero, la ricerca di "Signore dei Demoni" (Lord of the Fiends), "Indossa il Tuo Fervore", "Alleato dell'Atleta" (Warshard), ecc. restituisce 0 risultati; il selettore mostra solo talenti normali del Guerriero (103 voci). Sono talenti `class` livello 14 con tratto `mythic` (senza `archetype`), prerequisito la Dedizione. Conseguenza: con la regola dei due talenti attiva (`featsCount: 1`) l'utente non puo' mai "sbloccare" un'altra Dedizione dopo una Dedizione mitica. Verificato con Archfiend, Avenging Runelord, Warshard Warrior, Wildspell (solo Dedizione aggiungibile).
### V4 [LOW] `character.spellcastingFromFeats` non ripulito alla rimozione
Dopo "Rimuovi" restano i nomi (es. cleric: Cleric Dedication, Expert Cleric Spellcasting, Master Cleric Spellcasting; shadowdancer: Shadow Magic, Shadow Illusion). Il campo e' solo scritto (`featProficiencies.ts:99-105`), non letto altrove: nessun effetto visibile. Include anche talenti mai aggiunti (Expert/Master), quindi probabilmente e' costruito a partire da altro. Da pulire per coerenza.

## Cosa NON e' stato provato
- **Voce 5 intera** (vigilante, stonebound, war-mage, student-of-perfection, spellmaster, vindicator, warrior-of-legend, gelid-shard senza Dedizione, timewracked). Gli script `v5.mjs` (rimozione + scansione stringhe grezze `{item|..}`, `flags.system`, `{Item|Name}` in tutte le tab) e `runv5.sh` sono pronti: il primo lancio e' fallito per un errore di sintassi (gia' corretto, `node --check` OK) e non ha prodotto dati. Gelid Shard: usare `v1.mjs gelid-shard` (talenti aggiunti senza Dedizione).
- Panel Effetti situazionali e dado con "Modificatori opzionali" non aperti con click (solo scansione testuale del body nelle tab); nessun controllo mobile ne' EN.
- "Archetipo Gratuito": non esiste uno slot dedicato nella scheda; i talenti sono stati messi negli slot di classe/abilita'.
- Non verificato che i valori numerici di spellcasting (slot, proficiency) combacino con le regole: solo "tornano al baseline" dopo la rimozione.
