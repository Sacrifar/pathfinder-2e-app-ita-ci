# QA browser di ricontrollo archetipi (r1)

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi` (HEAD dc4234f2 + lavoro E2-E7 non committato). SOLO REPORT: nessuna modifica al repo oltre a questo file. Playwright da scratchpad, Chromium 1228 (uno solo, chiuso a fine lavoro), desktop 1366x768, lingua IT.

**Dev server**: la porta 5231 era occupata da un `node` non mio (PID 38780): non l'ho toccato. Ho usato `npx vite --port 5241 --strictPort` (vite PID 8464, avviato da me, verificato dalla riga di comando), fermato a fine lavoro. Gli script ora puntano alla 5241.

Metodo: personaggio Guerriero L20 creato con la funzione di test (come V1-V3), poi clic reali nella scheda `/sheet/<id>` (slot, ricerca per nome IT, "Seleziona", scelte figlie, "Rimuovi", bottoni livello − / +). **Seed** = Dedizione/talento d'ingresso inserito nel setup quando la UI non lo consente (prerequisiti reali non soddisfatti dal PG di test); le scelte e la rimozione restano via UI. Script in `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/88c20892-12ad-4589-be2a-c634839f1b7b/scratchpad/qa` (`v5.mjs`, `v5b.mjs`, `b.mjs`, `bb.mjs`, `c.mjs`, `d.mjs`, `d2.mjs`, `e.mjs`, `g.mjs`, `h.mjs`; output in `out/`).

## Esito sintetico
**0 HIGH, 2 MEDIUM, 3 LOW.** Nessun errore console / pageerror in nessuna delle esecuzioni (0 errori), nessuna stringa grezza (`{item|…}`, `flags.system`, `{Item|Name}`, `undefined`, `NaN`, `[object`, `@UUID`, `Compendium`) in nessuna tab su 9+6 archetipi. I fix reggono: rimozione Dedizione pulita, talenti non archetipo conservati, scelte leggibili in IT.

| Voce | Esito |
|---|---|
| A. Rimozione Dedizione + scansione grezzi (9 archetipi) | **OK** (vedi tabella; nota B3 su Vindicator) |
| B. Gelid Shard / Splinter of Finality / Ursine Avenger Hood: rimozione talento d'ingresso | **OK sulla rimozione**; **BUG MEDIUM B1** sulla selezione via UI |
| C. Tab Talenti, scelte leggibili | **OK** (nessun `(acid)`, `(enigma)`, JSON); LOW B4 |
| D. Prerequisiti Captain / Linguist / Red Mantis, mitici | Captain **OK**, Linguist **OK**, Red Mantis **BUG MEDIUM B2**; mitico **OK** |
| E. Regressione (5 del crash, Dedizioni con spellcasting, livello) | **OK** (Red Mantis solo con seed, per B2) |

## A. Rimozione Dedizione + scansione stringhe grezze
Setup: Dedizione + 1-6 talenti dell'archetipo + Assurance + Toughness; rimozione dal modale dello slot ("Rimuovi"); confronto del personaggio salvato prima/dopo (valori numerici, abilità, sensi, spellcasting, ecc.).

| Archetipo | Dedizione | Talenti aggiunti via UI | Dopo "Rimuovi" | Grezzi |
|---|---|---|---|---|
| vigilante | UI | Social Purview (+ Alchemist Dedication concessa), Startling Appearance | OK: solo Assurance+Toughness, tracking `{}` | 0 |
| stonebound | UI | Elemental Existence (+Adopted Ancestry, Dustsoul), Stonebound Magic, Rocky Flesh | OK | 0 |
| war-mage | seed | Spellshield | OK; sparisce *Warfare Lore* addestrata (atteso, concessa dalla Dedizione) | 0 |
| student-of-perfection | seed | Perfect Strike, Perfect Ki Adept, Perfect Resistance (+Qi Spells) | OK | 0 |
| spellmaster | seed | Familiar Form, Glyph Expert, Spellmaster's Resilience | OK | 0 |
| vindicator | seed | Interrogate, Call the Hunt | OK (con la riga giusta, vedi B3); al primo giro "Rimuovi" assente | 0 |
| warrior-of-legend | seed | Heroic Defiance, Spear Dancer, Only My Doom May Claim Me, Needle in the Gods' Eyes | OK: restano Spear Dancer e Needle in the Gods' Eyes (hanno solo il tratto `fighter`, come da note V2) | 0 |
| timewracked | UI (L12) | Be Right Back, Temporal Fury, Timelessness | OK | 0 |
| gelid-shard | vedi B | | | 0 |

Per i non rimossi/orfani: 0 talenti `archetype`/`dedication` residui in tutti. Talenti rifiutati per prerequisiti reali (non bug): Hidden Magic, Frightening Appearance, Secrets of Steel, Battlefield Arcana, Perfect Ki Grandmaster, Absorb Spell, Vindicator's Judgment.

## B. Archetipi oggetto (senza Dedizione)
- **Rimozione: OK.** Seminati *tutti* i 10 talenti di Gelid Shard e di Splinter of Finality / Ursine Avenger Hood, poi "Rimuovi" sul talento d'ingresso (First Frost / Spectral Dagger / Ursine Avenger Form) dalla UI: restano solo Assurance, **spariscono tutti gli altri talenti** e l'**immunità al freddo** (`derived:feat:icy-apotheosis:Immunity:cold` presente prima, assente dopo). 0 errori.
- **B1 [MEDIUM] I talenti degli archetipi oggetto non sono selezionabili dalla UI.** Scheda Guerriero L20, slot "Talento di classe" a L2: ricerca di "Primo Gelo" / "First Frost" / "Gelo" → 0 risultati (nel selettore compaiono solo i livelli 1-2 e nessun talento Gelid Shard). Anche con il talento d'ingresso già presente (seed) i restanti 9 talenti non si trovano ("non trovato nel selettore" per tutti: Evocatore di Neve, Passo Nevoso, Apoteosi Gelida…). Stessa cosa per Spectral Dagger e Ursine Avenger Form. Causa probabile: `FeatBrowser.tsx` ~273-282 scarta i talenti `archetype` per cui `isFeatAvailableForCharacter` non è disponibile/taken, e l'archetipo senza Dedizione non ha il vincolo `activeDedicationConstraint`. Atteso: il talento d'ingresso selezionabile (poi gli altri). Da decidere se è voluto (E3: "entry feat" gestito altrove), ma dalla UI l'archetipo non è raggiungibile. Non verificato se lo era prima di E2-E7.

## C. Tab Talenti: scelte leggibili (IT)
| Archetipo | Riga nella tab Talenti | Esito |
|---|---|---|
| Eldritch Researcher | "Dedizione del Ricercatore Arcano (Occultismo)"; opzioni scelta: Arcano / Occultismo | OK (nessun JSON, nessun "Occultism"). LOW B4 sul focus spell |
| Dragon Disciple | 50 tipi di drago in IT (Nero, Blu, … **Adamantino** …); con Nero "(Acido, Nero)", con Adamantino "(Contundente, Adamantino)"; "Artigli del Drago" | OK |
| Werecreature | "Dedizione della Creatura Mutaforma (Upipoltero)"; 9 forme (Upipoltero, Ursorso, Urocinghiale, Ucoccodrillo, Ualce, Urottolo, Usqualo, Utigre, Uomo Lupo) | OK leggibile |
| Spellmaster | "Resilienza del Maestro di Incantesimi (Arcano)"; opzioni Arcano / Divino / Primordiale / Occulto | OK (non piu' "Trait Arcane") |
Forme Werecreature: nel pannello Effetti situazionali (tab Difesa) "Forma animale" spenta → ATTIVO; poi clic su "Forma ibrida" → "Forma ibrida ATTIVO" e il gruppo "Forma animale" scompare: **esclusive OK**.

## D. Prerequisiti
- **Captain Dedication: OK.** Selezionabile (Seleziona abilitato), prerequisito "Non hai un compagno animale…" ora in italiano e verificato (nessun compagno); scelte "Diplomazia" e "Coercizione di Gruppo"; scheda apre senza errori.
- **Linguist Dedication: OK.** Con il solo Comune bloccata dal prerequisito verificato "Parli almeno tre lingue." (⚠️, comportamento corretto); dopo aver scelto 2 lingue dallo slot Lingue (Common, Elven, Dwarven) è selezionabile e le scelte sono "Società: Addestrato" / abilità. (Non e' piu' "Unknown prerequisite".)
- **B2 [MEDIUM] Red Mantis Assassin Dedication: ancora bloccata.** Anche con divinità Achaekek impostata (la riga "La tua divinità è Achaekek." è verificata), "Seleziona" resta disabilitato. Unico prerequisito non soddisfatto: **"trained in sawtooth sabres"** (`checkPrerequisites` → "Requires trained in sawtooth sabres"; testo ancora in inglese nel modale). Il Guerriero L20 ha le armi marziali (la sciabola a denti di sega è marziale), quindi dovrebbe essere soddisfatto, oppure il prerequisito non verificabile dovrebbe essere un avviso non bloccante come da brief. "member of the Red Mantis assassins" non blocca. Passi: PG Guerriero con divinità Achaekek → slot Talento di classe L2 → cerca "Mantide Rossa" → ⚠️ + Seleziona disabilitato. Il resto del flusso è stato provato con seed (vedi E).
- **Mitici: OK.** Archfiend Dedication (L12) aggiunta dalla UI; nello slot classe L14 la ricerca "Signore dei Demoni" / "Lord of the Fiends" / "Lord" trova *Signore dei Demoni* (Liv 14, Classe, prerequisito Archfiend Dedication), Seleziona abilitato e il talento viene aggiunto (V3 di v1 risolto).

## E. Regressione
- **Livello 20→1→20** (19 clic su − poi 19 su +; nessun modale di conferma): `feats[]` (id, livello, source, slotType, choices, grantedBy) identici a L1 e al ritorno; tracking `archetypeDedications` invariato; 0 errori; nessuna chiave grezza a L1.
  | Archetipo | Dedizione | Talenti | Esito |
  |---|---|---|---|
  | dandy | UI | 9 | OK |
  | captain | UI | 10 | OK |
  | kitharodian-actor | UI | 9 | OK |
  | linguist | seed (PG con solo Comune; prerequisito lingue) | 8 (4/6 aggiunti) | OK |
  | red-mantis-assassin | seed (B2) | 8 (6/7 aggiunti) | OK |
  La scheda si apre senza crash per tutti e 5 (nessun `toLowerCase`, nessuna etichetta numerica/UUID).
- **Rimozione Dedizioni con spellcasting** (UI "Rimuovi", 4-6 talenti ciascuna): Cleric, Bard, Cultivator, Wylderheart (Dedizione via UI), Shadowdancer, Time Mage (seed): tutti **OK**, 0 orfani, Assurance e Toughness restano, 0 errori. Differenze base→dopo solo gli effetti rimossi: Shadowdancer perde `greater-darkvision` (Dedizione); Time Mage perde focus spell e `focusPool.max 1→0`. Le tre Dedizioni che il PG di test soddisfa non hanno richiesto seed.

## Bug riassunto
| ID | Gravità | Sintesi |
|---|---|---|
| B1 | MEDIUM | Archetipi oggetto (Gelid Shard, Splinter of Finality, Ursine Avenger Hood): né il talento d'ingresso né gli altri sono selezionabili dalla UI (0 risultati nel selettore di classe). Rimozione OK. |
| B2 | MEDIUM | Red Mantis Dedication non selezionabile: "trained in sawtooth sabres" (non riconosciuto/EN) blocca anche con divinità Achaekek; doveva essere soddisfatto o solo avviso. |
| B3 | LOW | "Dedizione del Vendicatore" è il nome IT sia di Avenger Dedication (`feats.it.json:245`) sia di Vindicator Dedication (`:3685`): due righe uguali nel selettore. Selezionando la riga non posseduta (la prima) il modale non offre "Rimuovi" (solo "Svuota"/"Seleziona", e "Già selezionato" sull'altra): confusione per l'utente. Prerequisito Vindicator mostrato come "Avenge" (inglese). |
| B4 | LOW | Eldritch Researcher › Seeker of Truths: scelta "Focus spell" con nomi in inglese (Scholarly Recollection, Whispering Quiet, Word of Truth), mostrata anche in tab Talenti "(Scholarly Recollection)". |
| B5 | LOW | Werecreature: "Upipoltero" (werebat) resta una traduzione dubbia (già in v3). Lo stato "Forma animale" scompare dalla lista invece di mostrarsi spento quando si attiva la ibrida (comportamento esclusivo corretto, ma non visibile). |

## Cosa NON è stato provato
- Mobile (375) e inglese: solo desktop 1366x768 IT.
- Seed usati dove la UI blocca per prerequisiti reali: war-mage, student-of-perfection, spellmaster, vindicator, warrior-of-legend, shadowdancer, time-mage, linguist (nel test di livello), red-mantis, e i 3 archetipi oggetto (talento d'ingresso e talenti). Per Wildspell, Runelord ecc. non rieseguito.
- Effetti situazionali: solo Werecreature (esclusività forme); non letti i valori numerici dopo i toggle né aperto il dado con "Modificatori opzionali".
- `spellcastingFromFeats` (V4/L-1) non riverificato; non letto il testo della Difesa dopo la rimozione dell'immunità al freddo (verificata sullo stato salvato).
- Bottone "Svuota", Dragon Disciple con stregone draconico reale, Gelid Shard dopo cambio livello, import/export.
- Il primo giro Vindicator (riga sbagliata) è stato ripetuto con `v5b.mjs` che sceglie la riga "Già selezionato": solo il secondo vale come esito.
