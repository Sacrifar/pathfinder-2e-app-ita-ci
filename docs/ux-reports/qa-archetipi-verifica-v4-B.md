# QA browser archetipi v4 — area B (lotti 3 e 2b-1) — PARZIALE

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi`, modifiche non committate. Dev server mio: `vite --port 5242` (PID 23704/45688, avviato da questa sessione; da fermare a fine QA). Playwright, Chromium 1228 in cache, 1366x768, IT (EN dove indicato), un solo Chromium. SOLO REPORT: nessuna modifica a `src/`.
Script e log in `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/72ad23c4-61e7-4ecc-9ac2-25c06ba02227/scratchpad/qa/` (`p1.mjs`, `p2b..p2e2.mjs`, `p3.mjs`, `p4.mjs`; log e screenshot in `out4/`).

**Stato: voci (1) e (2) eseguite; voce (3) Werecreature + pannello situazionale NON completata** (budget di sessione esaurito mentre il toggle script `p4.mjs` aveva un errore di sintassi da correggere).

Metodo: personaggi di base creati con `make` (seed: classe/livello/caratteristiche/abilita', dichiarato), poi tutto via clic reali nella scheda `/sheet/<id>` (slot, ricerca, Seleziona, modali opzioni, Accetta). Per la lista dei talenti ho tolto la spunta "Nascondi non disponibili" (di default e' gia' spenta).

## Esito sintetico
- HIGH: 0
- MEDIUM: 1 (V1, da confermare vs regola)
- LOW: 4 (V2-V5)
- Console: 0 pageerror / console.error su tutte le schede provate.

## (1) FeatBrowser — prerequisiti sconosciuti/narrativi (IT)
Classe di test: Guerriero L20 umano (altre stirpi per i talenti di stirpe: Tripkee, Nagaji, Kitsune, Centaur, Shisk, Shoony, Lucertoloide, Kashrishi, Anadi, Yaksha, Elfo).

| Talento | Prerequisito originale | Seleziona | Messaggio |
|---|---|---|---|
| Hellknight Dedication (Dedizione del Cavaliere Infernale) | trained by a Hellknight Order | **abilitato** | "⚠ Non verificabile in automatico, controlla tu: trained by a Hellknight Order" |
| Runelord Dedication / Seneschal Witch Dedication | runelord / seneschal witch | abilitato | avviso analogo |
| Tripkee Glide, Long Tongue | windweb tripkee / snaptongue tripkee | abilitato | avviso |
| Nagaji / Kitsune Spell Mysteries | at least one innate spell from a … | abilitato | avviso |
| Wavetouched Paragon, Shory Aeromancer, Dragon Spit | ...ethnicity | abilitato | avviso |
| Avowed Insight, Disorienting Venom, Fighting Horn, Ancestral Longevity | testi narrativi | abilitato | avviso |
| Speaker in Training, Quill Spray, Practiced Paddler, Hone Claws | ... | abilitato | avviso |
| Pilgrim's Token (abilita') | trained in Religion; follower of a specific religion | abilitato (Religione ok) | avviso solo per la parte narrativa |

OK: nessuna chiave grezza, nessun "Unknown prerequisite", sempre selezionabili. Non provati: Taste Blood (richiede ascendenza Dhampir, non esiste tra le stirpi caricate), Old Soul (idem).

Talenti archetipo senza Dedizione (Heroic Weakness, Aldori Swordlord, Rivethun Adept, Hellknight Preferment, Embed Aeon Stone, Dueling Acumen, Ivy District Influencer, Animal Fleetness, Gossip Lore): **non compaiono nella lista** (cnt 0) in IT e EN: filtro "serve la Dedizione" di `FeatBrowser`, comportamento di design esistente, quindi non vedo il blocco "Requires <Nome>" per questi.

Prerequisito = nome di talento NON archetipo non posseduto: **BLOCCATO** in IT e EN (riga con ⚠️, "Seleziona" disabilitato): Furious Focus (Vicious Swing), Prescient Consumable (Prescient Planner), Caravan Leader (Pick Up the Pace), Skitter (Dex +3 + Fleet), Numb to Death (Diehard + narrativo). Con Vicious Swing posseduto Furious Focus diventa selezionabile (IT e EN).
Prerequisiti reali ancora bloccanti: Hireling Manager (Carisma +2) bloccato con CAR 10 e sbloccato con CAR alta; Advanced First Aid ("maestro in Medicina") bloccato con Medicina addestrata. Livello: non selezionabili sopra il livello dello slot (slot filtrati per livello).

### V1 [MEDIUM — da confermare] Il motivo del blocco non e' mostrato
Nel FeatBrowser desktop il messaggio `Requires <Nome>` prodotto da `checkPrerequisites` non viene mostrato da nessuna parte (IT o EN): la riga ha solo ⚠️ e il pannello dettaglio mostra la lista dei prerequisiti ("Prerequisiti: Vicious Swing; ...") senza dire quale non e' soddisfatto; nessun `title`/tooltip. Con piu' prerequisiti (Skitter "Destrezza +3; Fleet", Numb to Death) l'utente non sa quale manca. Atteso dal brief: blocco "con messaggio Requires <Nome>". Ho verificato nel codice (`FeatBrowser.tsx` ~594-725): `reasons` non e' renderizzato. Il blocco funziona, manca la spiegazione.
Passi: scheda Guerriero L20 → slot Talento di classe L6 → cerca "Concentrazione Furiosa" → clic riga → solo "Prerequisiti: Vicious Swing", pulsante disabilitato.

### V2 [LOW] Nomi dei talenti prerequisito non tradotti in IT
Il dettaglio IT mostra "Prerequisiti: Vicious Swing" (non "Colpo Vizioso"), "Pick Up the Pace", "Prescient Planner", "Fleet", "Diehard". Anche gli avvisi "non verificabile" riportano il testo inglese originale (previsto dal brief) ma in minuscolo/inglese ("windweb tripkee").

## (2) Planner Investigatore (IT, L10 umano, Int chiave)
- Metodologia scelta con clic sulla riga figlia "Metodologia — Scelta": opzioni offerte Scienze Alchemiche, Empirismo, Medicina Forense, **Interrogatorio** (il brief dice "Interrogazione": il nome IT in app e' "Interrogatorio", non lo considero bug), Esoterica. Righe L1 dopo ogni scelta: **"Metodologia Scienze Alchemiche" / "Metodologia Empirismo" / "Metodologia Medicina Forense" / "Metodologia Interrogatorio" / "Metodologia Esoterica"** (una sola riga per metodologia, nessun duplicato). EN non verificato in UI (solo codice: `<Nome> Methodology`).
- Talenti liberi concessi per metodologia: Alchemical → Artigianato Alchemico; Forense → Acume Forense + Medicina da Battaglia; Interrogatorio → Nessun Motivo di Allarme; Esoterica → Identificazione Rapida + figli (abilita', trucchetto divino, trucchetto occulto).
- Righe azioni read-only (simbolo dopo il nome): **Seguire una Pista** (Pursue a Lead, 1 azione), **Mettere sulla Pista** (Clue In, **reazione**) da "Sul Caso" a L1: OK.
- Palatine Detective con Esoterica: al L2 lo slot Talento di classe mostra "🔒 Dedizione del Detective Palatino" (bloccato, clic non apre modale: 0 modali) e subito sotto la riga **Egida Mistica con simbolo reazione** (Mystic Aegis): OK.
- Eldritch Archer Dedication (Dedizione dell'Arciere Arcano, L6, "expert in a bow/crossbow weapon" soddisfatto dal Guerriero): selezionabile; al L6 appare la riga **Colpo Arcano** (Eldritch Shot) con simbolo 3 azioni (corretto per PC2): OK.
- Duplicati free feat (umano L20): General Training (stirpe L1) → una sola riga figlia "Addestramento Generale — Talento: Conoscenza Aggiuntiva" (nessun "Talento libero: Conoscenza Aggiuntiva" duplicato); Ancestral Paragon (talento generale L3) → riga figlia "Modello Ancestrale — Talento: Tatuaggi Arcani"; Advanced General Training (L13) → riga figlia "Addestramento Generale Avanzato — Talento: Conoscenza Aggiuntiva". Scan dei duplicati (stesso livello/etichetta/valore): 0.

### V3 [MEDIUM? da verificare con le regole] Empirismo occupa lo slot Talento di classe L1
Con Empirismo il L1 mostra "Talento di classe: È Strano" (That's Odd): il talento concesso riempie lo slot di classe invece di essere una riga libera ("Talento libero") come per le altre metodologie; di conseguenza l'investigatore non ha uno slot di classe libero al L1 (con le altre metodologie lo slot resta "Non selezionato"). PC2 dice "You gain the That's Odd investigator feat" (concesso, non usa lo slot). Non verificato se prima fosse cosi' (`levelSections.ts`, commento su `specializationFeatWithoutSlot`: "otherwise the slot shows it" → comportamento voluto nel codice). Inoltre non vedo la riga Expeditious Inspection (azione libera concessa dall'Empirismo; PC2 riga 6484) tra le righe del planner.

### V4 [LOW] Etichetta in inglese
In IT, dopo General Training → Conoscenza Aggiuntiva, compare la riga "Conoscenza Aggiuntiva — Lore subcategory (e.g. Warfare, Sailing): Non selezionato" (inglese) e posizionata sotto "Addestramento abilità" invece che sotto il talento.

### V5 [LOW] Testo parzialmente inglese
Pannello Armi (IT): "+3d6 Colpo Strategico (Devise A Stratagem)" — "Devise A Stratagem" non tradotto.

## (3) Werecreature — NON completata (parziale)
Fatto (IT, Guerriero L20 umano):
- Werecreature Dedication ("Dedizione della Creatura Mutaforma") selezionata da UI; opzioni del figlio "Scelta": **Pipistrello Mannaro, Orso Mannaro, Cinghiale Mannaro, Coccodrillo Mannaro, Alce Mannaro, Ratto Mannaro, Squalo Mannaro, Tigre Mannara, Lupo Mannaro** (OK, nessun vecchio nome Ursorso/Urocinghiale/ecc.).
- Con Pipistrello Mannaro + Rapidita' Animale + Sensi Ferini il pannello situazionale mostra due gruppi: **Forma animale** (Velocita' Terra 10 / Volo 15 dalla Dedizione, Terra 20 / Volo 25 da Rapidita' Animale, Olfatto e Visione crepuscolare da Sensi Ferini) e **Forma ibrida** (Terra 10, Volo 15, sensi). Entrambi spenti di default, taglia "Medio". Solo velocita'/sensi (nessuna taglia ne' danno) in questo setup.

NON eseguito: Dire Growth ("Crescita Terribile", L10: lo slot trovato era di livello troppo basso nel mio script), toggle Crescita Terribile senza forma animale, taglia Grande e +2 danni in mischia solo con Crescita Terribile attiva, esclusivita' animale/ibrida cliccando, "Forma animale" solo velocita'/attacchi con Tigre/Lupo, controllo regressione toggle-che-richiede-toggle in 2-3 classi a caso, EN. Lo script `p4.mjs` ha un errore di sintassi nella riga `sizeTxt` (stringhe con `\n` sfuggite male): rimuovere la riga `sizeTxt` e riavviare con `QAURL=http://localhost:5242 node p4.mjs it`.

## Cosa NON e' verificato
- Voce 3 (Werecreature situazionale) e regressioni toggle in altre classi: non eseguite.
- EN dei messaggi di avviso/metodologia in UI: solo EN dei blocchi "Requires" (nessun testo Requires visibile, vedi V1) e del dettaglio prerequisiti.
- Taste Blood, Old Soul (Dhampir non presente). Mobile non richiesto.
