# QA fase 2 — P: descrizioni IT dei privilegi di classe

Solo report (nessuna modifica a `src/`). Data: 2026-11-09. Branch `integrazione/fix-classi`, worktree con molte modifiche non committate di altre sessioni (HMR attivo: vedi nota ambiente).
Dev server proprio su porta 5341 (fermato a fine lavoro), Playwright + Chromium in cache, un solo browser, viewport 1366x768, lingua IT (EN solo per regressione).
Script e JSON grezzi: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\329b25cc-4225-4a9a-9660-013122f85848\scratchpad\qa\` (`harvest.mjs`, `harvest2.mjs`, `lint*.mjs`, `out\*.json`).
Screenshot: `...\scratchpad\qa\out\` (`k3.png`, `s-runesmith-table.png`, `s-kin-threshold-en.png`, `s-inventor-wall.png`, `s-sorc-repertoire.png`, `s-necro-en-title.png`).

## Metodo

- Personaggio di livello 20 per ciascuna delle 15 classi (creato via storage, aperto in `/sheet/:id`), pianificatore a sinistra. Cliccate TUTTE le card-privilegio (senza valore) di tutti i livelli: il clic apre un `DetailModal` con la descrizione. Totale ≈ 300 modali IT (Cineticista 25, Inventore 26, Necromante 21, Esemplare 21, Strega 15, Ranger 20, Guerriero 16, Barbaro 19, Stregone 17, Runefabbro 19, Chierico 16, Investigatore 23, Monaco 18, Alchimista 19, Taumaturgo 24).
- Seconda passata sulle card di scelta (`— Scelta`, Dottrina, Ikon, Epiteti, Sentiero…): aperto ogni modale e cliccate fino a 30 opzioni leggendo il pannello descrizione.
- Controlli automatici sul testo (marcatori `@UUID/@Embed/@Damage/@Check/@Template/@Localize`, `[[`, `{`/`}`, entità HTML, parole ripetute, "rango", "Gate", "tiro salvezza tiro salvezza", parole inglesi, spazio prima della punteggiatura, parole incollate) + lettura manuale dei testi più lunghi.
- Regressione EN: stessa raccolta in EN per Cineticista, Inventore, Strega, Chierico, Esemplare, Runefabbro, Necromante, Stregone; confronto con IT.
- Livello su/giù su Inventore: 20 → 12 → 7 → 1 → 20.

## Esito sintetico

- **Marcatori grezzi: nessuno.** 0 occorrenze di `@UUID`, `@Embed`, `@Damage`, `@Check`, `@Template`, `@Localize`, `[[`, `{`/`}`, `&lt;` ecc. in tutti i ~300 modali IT, nelle opzioni delle card di scelta e in EN.
- Nessun "rango", nessun "tiro salvezza tiro salvezza", nessun "Cancello"; "Portale" corretto ovunque nei testi dei privilegi (vedi comunque H1: nelle opzioni della Soglia del Portale compare ancora "gate" inglese perché il testo è inglese).
- Console: **0 errori** in tutte le esecuzioni stabili (15 classi IT + 8 EN + livelli). Comparsi errori solo in momenti isolati, vedi "Nota ambiente".
- Livello su/giù: nessun errore, le 20 sezioni restano (invariante builder rispettata), conteggio card invariato.
- EN: testo invariato (il percorso EN non usa `classFeatureDescriptionsIt`); nessun marcatore grezzo.

## Difetti

### HIGH

**H1 — Cineticista, "Soglia del Portale — Scelta": le due opzioni mostrano testo INGLESE in modalità IT**
Passi: Cineticista lv 20, IT → card "Soglia del Portale — Scelta" (lv 5/9/13/17) → opzione "Espandi il portale" o "Dirama il percorso".
Atteso: descrizione italiana (come nella card "Soglia del Portale" che invece è tradotta). Osservato: "You reach a new milestone in your odyssey… Expand the Portal : Your gate attunes more precisely…" (screenshot `s-kin-threshold-en.png`). Compare anche il termine "gate" inglese.
Causa probabile: [kineticistPlanChoices.ts:32-35](src/utils/kineticistPlanChoices.ts) (`thresholdDescription`) usa sempre `getClassFeatureByName("Gate's Threshold")?.description` senza ramo IT / `getClassFeatureDescriptionIt`.

**H2 — La finestra del privilegio appiattisce tutto l'HTML: elenchi, sottotitoli e TABELLE non sono renderizzati** (identico in EN: non è una regressione IT, ma i testi nuovi lunghi diventano un muro di testo)
Passi: qualunque privilegio lungo → clic sulla card. Il contenuto è un unico `<p class="action-full-description" style="white-space: pre-wrap">` con `<span class="degree-of-success-text">`: niente `<ul>/<li>/<h3>/<table>/<strong>`.
Effetti: sottotitoli incollati al testo ("…accedere a nuovi elementi cinetici. Portale Singolo Il tuo portale cinetico è…", "Aria Prima o dopo gli altri effetti… Terra Frammenti di pietra…"); Innovazione Radicale (7.720 caratteri) e Rivoluzionaria (9.003) sono un unico blocco; **Runefabbro "Repertorio Runico": la tabella diventa una sequenza di numeri** ("Il Tuo Livello Repertorio Runico Rune Incise Massime 1 4 2 2 4 2 3 4 2 …", screenshot `s-runesmith-table.png`). Stessa sorte per le tabelle d'incantesimi/innovazione altrove.
Nota: le card di scelta usano invece un pannello con interruzioni di paragrafo (es. `s-kin-threshold-en.png`), quindi il rendering ricco esiste già in un'altra superficie.

### MEDIUM

**M1 — Inventore, Innovazione Radicale (lv 7) e Rivoluzionaria (lv 15): ~35 nomi di modifica lasciati in inglese**
Titoletti: "Antimagic Plating", "Camouflage Pigmentation (Solo Subterfuge Suit)", "Dense Plating", "Enhanced Resistance", "Heavy Construction (Solo Power Suit)", "Hyper Boosters", "Layered Mesh", "Tensile Absorption", "Advanced Weaponry", "Antimagic Construction", "Climbing Limbs", "Durable Construction", "Marvelous Gears", "Turret Configuration", "Advanced Rangefinder (Solo a Distanza)", "Aerodynamic Construction", "Inconspicuous Appearance", "Integrated Gauntlet", "Manifold Alloy", "Rope Shot", "Tangle Line"; Rivoluzionaria: "Automated Impediments:", "Energy Barrier:", "Incredible Resistance:", "Multisensory Mask (solo subterfuge suit):", "Perfect Fortification (solo power suit):", "Physical Protections:", "Rune Capacity:", "Flight Chassis:", "Miracle Gears:", "Resistant Coating:", "Runic Keystone:", "Wall Configuration:", "Attack Refiner:", "Deadly Strike:", "Enhanced Damage:", "Extensible Weapon (solo in mischia):", "Impossible Alloy:", "Momentum Enhancer:", "Omnirange Stabilizers (solo a distanza):", "Rune Capacity:".
Incoerente con il corpo del testo, che cita le stesse modifiche in italiano minuscolo ("placcatura densa, maglia stratificata o assorbimento elastico", "regolatore flogistico", "ingranaggi prodigiosi", "lanciaproiettili"). Anche "Tratti dell'Armatura baluardo, trincea" e "elenco a pagina 18" (rimando a pagina del libro).

**M2 — Righe-azione concesse con titolo inglese + riga duplicata**
- Necromante lv 1 "Command a Thrall" (testo IT, titolo EN); lv 3 compaiono SIA "Ritorno Inevitabile" (privilegio) SIA "Inevitable Return" (reazione, titolo EN) → riga duplicata solo in IT (in EN c'è una sola riga: 20 modali EN vs 21 IT). Screenshot `s-necro-en-title.png`. Il filtro `sourceNamesAtLevel` in [levelSections.ts](src/components/desktop/levelSections.ts) non scherma questo caso (il nome IT del privilegio e l'inglese dell'azione non coincidono).
- Runefabbro lv 1 "Invoke Rune" e "Trace Rune" (titoli EN; nel corpo del privilegio "Rune" compaiono ancora "Trace Rune", "Invoke Rune" in inglese accanto a "Invocare Runa"/"Tracciare Runa").

**M3 — Stregone, "Repertorio di Incantesimi" (lv 1): testo inutilizzabile, con residui inglesi**
Il modale mostra solo: "Bardo Part One Part Two Part Three Sostituire gli Incantesimi nel Tuo Repertorio Spell Swapping Oracolo Part One Part Two Part Three … Psichico … Stregone … Evocatore …" (screenshot `s-sorc-repertoire.png`). Identico in EN ("Bard Part One Part Two Part Three Swapping Spells in Your Repertoire Spell Swapping Oracle…"): la descrizione sorgente è markup a schede, serve un testo dedicato (anche IT) per questo privilegio.

**M4 — Chierico, "Dottrina" / "Prima…Quinta Dottrina": inglese e contenuto mancante**
- "Dottrina" (lv 1) termina con "Cloistered Cleric Warpriest" (nomi delle schede in inglese).
- "Prima/Seconda/Terza/Quarta/Quinta Dottrina" e "Dottrina Finale": "Ottieni il primo beneficio della tua dottrina: Chierico Chiuso Guerriero Sacro" — solo i nomi, senza i benefici (anch'esso così in EN: "First Doctrine … Cloistered Cleric Warpriest").

**M5 — Taumaturgo, "Primo Implemento ed Esoterica": nomi degli implementi in inglese**
"Scegli un implemento fra le opzioni presentate di seguito: Amulet Bell Chalice Lantern Mirror Regalia Shield Tome Wand Weapon", mentre la card di scelta li mostra in italiano (Amuleto, Campana, Specchio, Tomo, Arma…).

**M6 — Necromante, "Incantesimi del Necromante": incantesimo in inglese**
"…l'incantesimo di 1° grado Danno e altri quattro… Puoi preparare e lanciare **harm** come incantesimo occulto." Incoerente con "Danno" poche righe sopra.

**M7 — Privilegi condivisi mostrano i paragrafi di tutte le classi**
"Esperienza con le Armi", "Sensi Vigili/Maestria in Percezione", "Tempra Magica", "Incantatore Esperto/Maestro/Leggendario", "Esperienza con le Armature Medie", "Maestria con le Armature", ecc.: l'utente vede 700-1.800 caratteri con "Campione, Esemplare, Investigatore, Magus, Runefabbro… Druido, Cineticista… Strega, Mago…" invece del solo paragrafo della propria classe. Identico in EN (testo Foundry multi-classe), ma con le traduzioni IT il problema è più visibile; valutare la scelta del paragrafo per classe.

**M8 — Esemplare, opzioni "Epiteto": nomi d'azione in inglese e unità metriche**
"Dopo aver usato **Spark Transcendence**, ti muovi (**Stride**) fino a metà Velocità…" mentre il privilegio IT usa "Scintilla della Trascendenza"; distanze in metri ("entro 9 m", "18 m") mentre il resto dell'app usa ft. (Probabile fuori dal perimetro dei file nuovi: testo da `classSpecializations`.)

### LOW

**L1 — Parole incollate (manca lo spazio tra blocchi) solo in IT**
"Frequenza una volta per round**Sposti** il tuo potere…" e "…potenziato.**Speciale** Oltre all'uso…" (Esemplare, Spostare l'Immanenza); "Frequenza una volta ogni 10 minuti**Indichi** un dettaglio…" (Investigatore, Seguire una Pista); "…entro 30 ft muore.**Le** morti…" (Necromante, Inevitable Return); "Mettere sulla Pista" (…e.C…); "1 o 2**Le** tue dita danzano" (Runefabbro, Trace Rune). In EN gli stessi punti hanno lo spazio (0 occorrenze). Sono descrizioni di azioni (`descriptionIt`), non dei file nuovi dei privilegi.

**L2 — Spazio prima della punteggiatura** ("Espandi il Portale **:**", "pietra runica **,**", "( potenziamento dell'armatura e resiliente )", "tracciata **.**", "guarigione o danno **.**"): residuo dell'appiattimento di link/grassetti, presente anche in EN (" : ", " ,").

**L3 — Chierico, "Iniziato al Dominio — Scelta" (61 domini): ~18 con testo inglese o miste** — es. Abominio ("You seek to instill abhorrence and horror in those around you", "Effetto dell'incantesimo: Lift Nature's Caul (Bonus)"), Freddo, Fiducia, Decomposizione, Disorientamento, Drago, Sogni, Polvere, Dovere, Famiglia, Glifo, Indulgenza, Introspezione, Fulmine, Magia (inizio frase "You …"); incoerenze: "bonus di status" (11 occorrenze, glossario: "stato"), "5 piedi" (invece di ft), "prova semplice/prova piatta", condizioni con maiuscole diverse ("Nauseato 1… Stordito 1… stordita 1"). Probabile fuori dal perimetro dei file nuovi (traduzioni degli incantesimi di dominio).

**L4 — Nomi propri/termini lasciati in inglese nelle card di scelta**: Alchimista "Bomber", "Chirurgeon", "Mutagenist", "Toxicologist"; Stregone "Aesir", "Harrow"; Ranger "Suppianto" (non è una parola italiana; per Outwit probabile refuso, vedi [classSpecializations.ts:635](src/data/classSpecializations.ts)); Ranger "Giustiziere (War of Immortals)". Esemplare: alcune opzioni Ikon hanno solo "Uso: Impressa nella pelle" come descrizione.

**L5 — Etichette poco coerenti**: Guerriero "Gruppo di maestria con le armi" / "Gruppo di leggenda delle armi"; privilegi con suffisso "(Livello 15/19)" (Specializzazione nelle Armi Maggiore (Livello 15), Maestria con le Armature Leggere (Livello 19), "(Barbaro)").

## Cosa ha funzionato

- Cineticista: "Portale Cinetico" (3.346 caratteri), "Impulsi", "Soglia del Portale/Secondo/Terzo/Quarto", "Rifluire degli Elementi", "Portale Finale" leggibili e sensati; "Portale" usato ovunque (mai "Gate"/"Cancello"); gradi di successo ("successo critico/successo/fallimento/fallimento critico") corretti ovunque letti.
- Strega: Incantesimi della Strega, Famiglio (Strega), Malefici, Patrono, Dono del Patrono: italiano pulito, nessun residuo inglese; le card di scelta Patrono (17 opzioni) e "Malefici — Scelta" (Marionetta del Patrono / Famiglio Sfasato) in IT corrette.
- Chierico "Fonte Divina", Esemplare "Scintilla Divina e Ikon", Taumaturgo "Sfruttare la Vulnerabilità", Inventore "Innovazione/Riconfigurare", Ranger "Cacciatore Magistrale", Runefabbro "Rune/Artigiano Runico", Barbaro "Furia Possente/Rivitalizzante": testo italiano completo e coerente con il glossario (grado, slot incantesimo, Intensificato, CD, PF, bonus di stato/circostanza, ft).

## Nota ambiente (non sono difetti dell'app)

Durante la QA altre sessioni modificavano file sotto `src/`: il dev server (porta 5341) è andato in segfault una volta (exit 139) e in 3 momenti ho visto errori transitori in console (`useLanguage must be used within a LanguageProvider` in PwaUpdateNotice, `useAuth must be used within an AuthProvider`, 500 su `bootstrap.tsx`) coincidenti con HMR "Could not Fast Refresh" di file toccati da altri; tutti spariti al rilancio, **non riproducibili** a server stabile. I risultati qui sopra vengono da esecuzioni senza errori.

## NON coperto

- Letti integralmente solo i testi più lunghi/rappresentativi (Cineticista 6, Inventore 3, Necromante 4, Esemplare 3, Runefabbro 5, Strega ~12, Chierico 8, Investigatore 3, Monaco 3, Alchimista 3, Taumaturgo 3, Ranger 2, Guerriero 2, Barbaro 3, Stregone 2); i rimanenti (soprattutto i privilegi brevi di Monaco, Guerriero, Barbaro, Investigatore, Alchimista) solo via controlli automatici.
- Privilegi che compaiono solo dopo una scelta: modifiche Radicale/Rivoluzionaria dell'Inventore una volta selezionata l'innovazione; privilegi di Barbaro/Stregone/Ranger/Taumaturgo/Alchimista/Necromante/Esemplare dipendenti da istinto/stirpe/vantaggio/implemento/campo/metodo (selezionati solo per Strega con patrono, e il patrono non risulta applicato in UI); Chierico con divinità e dominio scelti; benefici "Adepto/Paragone" dell'implemento; Fonte Divina come card di scelta (richiede divinità con font "both").
- Viewport mobile, tema chiaro, altre superfici che mostrano le stesse descrizioni (tab Talenti/Azioni/Dettagli, modale di classe, embed `@Embed`/`@UUID` in altri testi).
- Verifica rispetto al testo ufficiale/ai manuali (non richiesta; controllo solo di lingua e formato).
- Mai provato il cambio livello su classi diverse dall'Inventore.
