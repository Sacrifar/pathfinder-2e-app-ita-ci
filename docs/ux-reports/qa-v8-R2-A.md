# QA v8 – R2-A (privilegi condivisi M7, formattazione modali, Taumaturgo, Spell Repertoire, Paura)

Data: 2026-11-09. Solo report, nessun fix. Eseguito da una sessione di riserva per il Coordinatore archetipi 11.

## Ambiente e limiti

- Build produzione `dist-final` (scratchpad di 2225bb32, generata alle **19:11**), servita con `vite preview` sulla porta 5501. Playwright/Chromium 1228 headless, un solo browser alla volta, `serviceWorkers: 'block'`, desktop 1366x768 (IT ed EN) e mobile 390x844 (8 casi, IT ed EN).
- Personaggi di test creati con un dev server mio (porta 5537, solo per `createEmptyCharacter` + `recalculateCharacter`), poi esportati in localStorage e caricati nella build: Investigatore L7, Guerriero L7, Mago L7, Ranger L7, Taumaturgo L5, Runefabbro L5, Cineticista L5, Magus L5, Bardo L5, Oracolo L5, Psichico L5, Stregone L5, Evocatore L5.
- **La build è anteriore a modifiche ancora in corso nel working tree**: dopo le 19:11 sono cambiati `src/utils/sharedFeatureClassFilter.ts` (+test, 20:11), `src/data/classFeatureDescriptionsIt/_comuni.ts` (20:09), `featChoice*.ts`, `FeatBrowser.tsx`, `spellSlug.ts`. Quindi i punti M1/M2 qui sotto possono essere già stati toccati: vanno riverificati con una build nuova.
- Scansione sistematica: ogni scheda del piano livelli (`.choice-card`) aperta e letta, 10 personaggi in IT (circa 440 modali con contenuto) e 5 in EN (circa 230), con controllo di markup grezzo (`@Tag[`, `[[`, `{..}`, tag HTML, `@Localize`) e di intestazioni di classe estranee. **Zero markup grezzo, zero modali vuoti o troncati, zero `console.error` / `pageerror`.**
- Non verificabile: (a) **Browse (`/browse`)**: la lista "Caratteristiche di classe" nel dettaglio classe è fatta di nomi non cliccabili, e i privilegi di classe non compaiono in Talenti/Azioni; non ho quindi potuto leggere il "testo completo" di un privilegio condiviso da Browse. (b) **Multiclasse**: non verificato. (c) Una EN completa del Cineticista/Runefabbro: solo i modali citati.

Conteggio: **HIGH 1, MEDIUM 3, LOW 4**.

## HIGH

### H1 – Modale Taumaturgo, tab "Implementi": tutti i benefici sono in inglese (IT)
- Passi: IT, Taumaturgo L5 -> clic sul nome classe in testata -> tab "Implementi" -> sezione "TUTTI GLI IMPLEMENTI".
- Atteso: benefici Iniziato/Esperto/Intensificare/Paragone in italiano (la nota di handoff dice "66 benefici IT").
- Osservato: es. `Gain the Amulet's Abeyance reaction.`, `Gain the Ring Bell activity.`, `10-foot smoke emanation: creatures take a -1 circumstance penalty...`. Solo titoli e descrizioni dell'implemento sono in IT.
- Causa (lettura sorgente): `src/utils/thaumaturgeImplement.ts` ha solo `initiateBenefit`/`expertBenefit`/... in inglese (nessun campo `*It`); `ThaumaturgeModal.tsx:444` li stampa così com'è. I benefici IT di R3 stanno in `classSpecializationDescriptionsIt.ts` (scheda del piano), non in questo modale.
- Screenshot: `qa/f1-thau-tab1-it-1366.png` nel mio scratchpad (percorso in fondo).

## MEDIUM

### M1 – IT: "Maestria con le Armi" di Investigatore e Ranger (liv. 13) mostra i paragrafi di altre classi
- Passi: IT, Investigatore L7 (o Ranger L7) -> piano livelli, livello 13 -> "Maestria con le Armi".
- Atteso: solo il testo della propria classe (come in EN: "You fully understand your weapons...").
- Osservato: elenco con **Barbaro, Comandante, Guardiano, Magus/Runefabbro/Taumaturgo**, nessuno dei quali è la classe del personaggio. Il filtro M7 non trova la classe e ricade sul testo completo. In EN lo stesso privilegio è corretto. L'ipotesi è che in IT il nome visualizzato "Maestria con le Armi" venga risolto sul privilegio condiviso `Weapon Mastery` invece che su `Martial Weapon Mastery`.
- Anche su mobile 390 (`m1-inv-weapmast-it-390.png`).

### M2 – Paragrafo di un'altra classe accodato al testo comune (IT ed EN)
- **Esperienza in Riflessi / Reflex Expertise** (Mago, Stregone, Bardo, Taumaturgo, ...): testo comune + paragrafo extra "**Guardiano**" ("Anche con le armature più pesanti...").
- **Esperienza con le Armature Medie / Medium Armor Expertise** (Ranger, Taumaturgo): testo comune + paragrafo extra "**Inventore**" ("Se hai un'innovazione armatura...").
- Atteso (decisione M7): intro comune + solo il paragrafo della classe del personaggio; i paragrafi di classi diverse non vanno mostrati.
- Osservato: il filtro tratta bene i formati "tutti i paragrafi hanno `<strong>Classe</strong>`" e "gruppi con `<hr>`", ma non questo (prima un paragrafo senza intestazione, poi paragrafi di eccezione di una sola classe). Probabile già in lavorazione (`sharedFeatureClassFilter.ts` modificato dopo la build).

### M3 – IT: modale "Primo Implemento ed Esoterica" elenca gli implementi in inglese
- Passi: IT, Taumaturgo -> livello 1 -> "Primo Implemento ed Esoterica".
- Osservato: dopo "Scegli un implemento fra le opzioni presentate di seguito:" compare la lista `Amulet / Bell / Chalice / Lantern / Mirror / Regalia / Shield / Tome / Wand / Weapon` (mentre la scelta "Implemento — Scelta" è corretta: Amuleto, Campana, Incensiere, ...). Anche su mobile.

## LOW

### L1 – Taumaturgo, modale di scelta classe: "strumento mistico" invece di "implemento"
- Passi: IT, Taumaturgo -> clic sulla card "CLASSE" -> descrizione della classe: "Lo strumento mistico che porti è insieme emblema e arma". L'originale EN è "The mystic implement you carry is both badge and weapon" -> atteso "implemento mistico".
- Gli altri "strumento/i" che restano nel Taumaturgo sono legittimi ("tools"/strumenti musicali, "strumenti mistici" di Esoterica Illimitata). Nessun "strumento" riferito all'implemento in: modale Taumaturgo (4 tab), azioni (Interruzione dell'Implemento, "Impugni un implemento", Potenziamento dell'Implemento), scelta implemento, Secondo/Terzo Implemento, Adepto, Paragone.
- Equipaggiamento: la ricerca "Implemento" dà Implemento Amuleto/Campana/Calice/Lanterna/Specchio/Regalia/Tomo/Bacchetta, corretti.

### L2 – Taumaturgo: incongruenze di maiuscole e nomi nel modale
- Titolo del pannello panoramica "Nessuno Implemento" (atteso "Nessun implemento"); `Aggiungi implemento` / `Sfruttare Vulnerabilità` (altrove "Sfruttare la Vulnerabilità"); "Insegne" per Regalia nel modale mentre la scelta classe e l'equipaggiamento usano "Regalia".

### L3 – Layout del tab "Implementi" del modale Taumaturgo
- A 1366x768 la griglia "TUTTI GLI IMPLEMENTI" mostra carte sovrapposte e tagliate a destra (la prima carta vuota, la seconda sovrapposta). Vedere lo screenshot. Non misurato su mobile.

### L4 – Unità "ft" ancora presente nei testi IT
- Cineticista Portale Singolo/Acqua ("5 ft", "10 ft"), Paura ("30 ft"), Palla di Fuoco ("500 ft", "esplosione di 20 ft"). Il task chiedeva di controllare "ft": segnalo che resta in tutte le distanze. Se la decisione è di lasciare "ft" per le distanze, va ignorato; se la decisione R2 voleva "piedi/m" non è applicata qui. Nota di lettura sorgente (non verificata a schermo): `classSpecializationDescriptionsIt.ts` (Inventore, innovazione arma) lascia in inglese alcuni tratti (`concussive`, `ranged trip`, `razing`, `tearing`, `hampering`, `tethered`).

## Verificati OK

- **M7 (IT ed EN, desktop; IT mobile e EN mobile per 8 casi)**: Esperienza con le Armi (Investigatore: "Campione, Esemplare, Investigatore, Magus, Runefabbro"; Mago: "Strega, Mago"; Stregone: solo "Stregone"; Ranger: voce di classe; Taumaturgo: solo "Taumaturgo"), Tempra Magica (Mago e Stregone: "Oracolo, Stregone, Mago"), Incantatore Esperto/Maestro/Leggendario (Mago: solo "Mago"; Stregone: solo "Stregone" con testo tradizione), Esperienza in Tempra (Investigatore: "Bardo, Comandante, Investigatore, Spadaccino"), Maestria con le Armature (Guerriero: solo "Guerriero"; EN idem), Esperienza con le Armature (testo unico), Maestria in Percezione (Ranger: solo "Ranger"), Sensi Vigili (Investigatore: "Investigatore, Spadaccino, Taumaturgo"). Classi diverse -> paragrafi diversi, nessun testo vuoto/troncato.
- **Formattazione**: Repertorio Runico (paragrafi + tabella, anche mobile senza overflow), Portale Cinetico (paragrafi, grassetti, sottotitoli "Portale Singolo/Doppio"), Colpo Magico (azione, tratti, frequenza, sottosezioni a grassetto), Paura (4 etichette di grado, Durata "variabile"; EN "Duration" ok), Palla di Fuoco, Dominare. Nessun markup grezzo, nessun "danni danni", "tiro salvezza di X salvezza", "Tiro Puro" (non trovato), "prova piatta", `@`, `{`, `[[`.
- **Spell Repertoire IT** (Bardo, Oracolo, Psichico, Stregone, Evocatore): testo italiano pulito, specifico per classe, nessun `@Localize`.
- **Paura**: Durata "variabile" in IT.
- Console: nessun errore.

## File di supporto (scratchpad, fuori dal repo)

`C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\73f5c1ab-b387-4293-a001-ffe532f1451e\scratchpad\qa\` (testi `d2-*.json`, `f1-*.txt`, screenshot `f1-thau-tab1-it-1366.png`, `m1-*-it-390.png`).
