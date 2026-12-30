# QA v8 R4-V5 — Taumaturgo, EN esperienza/maestria, Mago L1, regressioni, multiclasse

Build: `dist-v8c` (produzione) servita con `vite preview` su porta **5622** (la 5621 era ancora occupata dal processo del predecessore QA-V3). Playwright, un solo Chromium, `serviceWorkers:'block'`, desktop 1366x768. Solo report: nessuna modifica al repo oltre a questo file.
Scratchpad (script, JSON, screenshot in `out/`): `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\e5c6bb16-7566-420b-b0fe-60f6b8a9156b\scratchpad\`.

## Conteggi: HIGH 0 — MEDIUM 1 — LOW 9
Console: 0 errori/pageerror in tutte le esecuzioni (escluso "Service worker registration failed" per il blocco SW).

## Esito per punto
| # | Punto | Esito |
|---|-------|-------|
| 1 | Modale Taumaturgo IT/EN, L5 e L13, 2 implementi | OK (solo LOW minori, sotto) |
| 2 | EN Esperienza in Riflessi / Armature Medie / Maestria con le Armi | OK (1 LOW di coerenza intestazione) |
| 3 | Mago L1 da UI: nomi scelte (non slug) | OK IT e EN |
| 4 | Regressioni LOW (sigle caratteristiche, Pugno, 24h, Acid Splash) | OK (Acid Splash: dato coerente, 1 LOW di testo) |
| 5 | Regressioni generali Guerriero | OK |
| 6 | Multiclasse Guerriero + Dedizione del Mago | Funziona; 1 MEDIUM + 1 LOW di traduzione |

## 1) Modale classe Taumaturgo (IT + EN, L5 e L13)
Procedura: PG Taumaturgo seed L5 e L13 (stesso template dei QA precedenti), clic su nome classe in testata → modale "Gestione Taumaturgo", tab Panoramica / Implementi / Vulnerabilità / Talenti (IT) e Overview / Implements / Vulnerability / Feats (EN). Poi, nel tab Implementi, scelto Tomo e Amuleto dal select "Aggiungi implemento" (2/2); Panoramica mostra "2 Implementi" con Tomo e Amuleto. Screenshot: `out/t2-*`, `out/t3-*`.

OK:
- **Benefici Iniziato/Esperto/Intensificare/Paragone** tutti presenti per tutti gli 11 implementi, in italiano in IT (badge INIZIATO / ESPERTO / INTENSIFICARE / PARAGONE) e in inglese in EN (INITIATE / ADEPT / INTENSIFY / PARAGON). Scansione parole inglesi nei testi IT: nessuna (unico residuo: unità "ft", vedi LOW, coerente con la testata "25 ft" della scheda).
- **Griglia "Tutti gli implementi"**: verificata a occhio sugli screenshot (scroll completo del modale fino in fondo) e con bounding box dei soli figli diretti della griglia: 11 carte, 0 sovrapposizioni (le 44-45 "sovrapposizioni" del predecessore erano carte annidate). Layout a **colonna singola** (426px): le carte sono alte 550-750px, scroll totale ~7100px. Fine in fondo raggiungibile ("Reazioni degli Implementi"), "Posseduto" marcato sulle carte degli implementi scelti. Uguale in IT/EN, L5/L13.
- "Nessun implemento" in testata e "Nessun implemento selezionato" (Panoramica a 0 implementi); "Sfruttare la Vulnerabilità" (IT) / "Exploit Vulnerability" (EN) in Panoramica e tab Vulnerabilità; **"Regalia"** (non "Insegne") in IT; "Regalia" in EN. Antitesi Personale: debolezza 4 a L5, 8 a L13 (2 + metà livello, corretto).
- Nessuna sezione tronca o scroll orizzontale nel modale.

**Domanda Incensiere (11 voci vs 10 nel testo)**: dato **coerente**, non un bug. `thaumaturgeImplement.ts` definisce `censer` con fonte "Dark Archive (Remastered)" e il Foundry contiene `swing-the-censer`, `initiate-benefit-censer`, `paragon-benefit-censer`. Il testo del talento "Primo Implemento ed Esoterica" (e la sua traduzione IT) elenca i 10 implementi di Player Core 2 (senza Incensiere) perché è la descrizione Foundry del talento di classe; il selettore ne ha 11 perché include l'implemento aggiuntivo. Nel PC2 e in Dark Archive txt locali non ho trovato l'elenco, quindi non ho verificato la regola su manuale: segnalo solo che testo e selettore sono incoerenti a vista (già LOW del predecessore, resta LOW/informativo).

Problemi (tutti LOW):
- **LOW** — Terminologia incoerente IT: nel tab Implementi le carte usano "Esperto" come badge del beneficio 2, mentre il select usa "Implemento Adepto (7)", "Secondo Adepto (11)", "Benefici Adepto e Paragone" e il talento "Adepto dell'Implemento". Uniformare (adepto vs esperto).
- **LOW** — Select "Competenza Taumaturgica (9)" in IT mostra i nomi abilità in inglese: "Arcana, Nature, Occultism, Religion" (dovrebbero essere Arcano, Natura, Occultismo, Religione).
- **LOW** — Riga implemento posseduto: "Tomo" + "Rimuovi" renderizzati attaccati senza spazio/stile ("TomoRimuovi"), il pulsante sembra testo semplice (screenshot `out/t2-it-t13-impl-0.png`).
- **LOW** — Griglia "Tutti gli implementi" a colonna singola e molto alta (7000px+) per un modale da 500px: poco usabile per confrontare gli implementi (2 colonne o accordion aiuterebbero). Non è un difetto funzionale.
- **LOW** — Panoramica: titolo "Talenti Chiave" / "Key Feats" senza alcun contenuto sotto (nessun talento chiave mostrato né testo "nessuno"), anche a L13. (Il PG QA non ha talenti: da riverificare con talenti presenti.)
- Nota non-bug: "Reazioni degli Implementi: Nessuna reazione disponibile" anche con Amuleto scelto (la reazione Sospensione dell'Amuleto non compare): non so se dipende da "nessuna reazione attiva"; da verificare.

## 2) EN — Esperienza in Riflessi / Armature Medie / Maestria con le Armi
Scansione di tutte le card del piano a L13 in EN per Taumaturgo, Investigatore, Ranger, Mago, Guardiano, Inventore (74-87 modali ciascuno, 1 vuoto per PG = "Known languages"). Dati: `out/b1-en-inv_ran_wiz_grd_invt_thau13.json`, estratto `out/en-expert.txt`.

OK (nessun paragrafo di classi estranee, come in IT):
- **Reflex Expertise**: Taumaturgo, Mago, Inventore solo testo comune; **Guardiano**: testo comune + paragrafo "Guardiano" dopo l'intro (corretto).
- **Medium Armor Expertise**: Ranger e Taumaturgo solo testo comune; **Inventore**: testo comune + paragrafo "Inventore" (critical specialization armatura innovazione) dopo l'intro.
- **Weapon Mastery**: Investigatore e Ranger solo testo comune ("You fully understand your weapons..." → master); Taumaturgo "Magus, Runesmith, Thaumaturge"; Guardiano "Guardian"; Inventore "Inventor Weapon Mastery". Nessun paragrafo di Barbaro/Comandante/Guardiano nelle altre classi.
- Weapon Expertise: Mago "Witch, Wizard" (simple + unarmed), Investigatore "Champion, Exemplar, Investigator, Magus, Runesmith", Guardiano "Guardian", Taumaturgo "Thaumaturge".

Problema:
- **LOW** — Intestazione dei gruppi incoerente EN vs IT per Weapon Mastery: in IT Investigatore, Ranger e Taumaturgo mostrano tutti "Campione, Investigatore, Magus, Ranger, Runefabbro, Spadaccino, Taumaturgo"; in EN Investigatore/Ranger non hanno intestazione e il Taumaturgo mostra "Magus, Runesmith, Thaumaturge" (non elenca Champion/Investigator/Ranger/Swashbuckler). Il testo è corretto, ma il gruppo mostrato non è lo stesso nelle due lingue.

## 3) Mago L1 da UI (scelta nomi)
Creazione dal builder (script `create.mjs`/`create-en.mjs`: Umano, Umano Versatile, Esploratore/Scout, Mago/Wizard, Scuola Elementale, tesi Plasmaggio Sperimentale):
- IT: "Plasmaggio Sperimentale: talento di plasmaggio di 1° livello — Scelta" → **Incantesimo a Distanza** (non slug). A L4: "Plasmaggio Sperimentale: talento di plasmaggio giornaliero — Scelta" → Incantesimo a Distanza.
- EN: "Experimental Spellshaping: 1st-level spellshape feat — Choice" → **Reach Spell**; L4 "…daily spellshape feat — Choice" → Reach Spell.
- Scuola della Teoria Magica Unificata (IT) / School of Unified Magical Theory (EN): scelte "Teoria Magica Unificata: talento di mago extra di 1° livello" (Contromagia (Preparato), Famiglio, Incantesimo a Distanza, Prodigio del Grimorio, Incantesimo Ampliato / EN Counterspell (Prepared), Familiar, Reach Spell, Spellbook Prodigy, Widen Spell) e "incantesimo extra di 1° rango" (Esplosione Acida, Raggio Ammonitore… / EN Acidic Burst…): tutti con nomi localizzati, nessuno slug.
- Lista tesi IT: Plasmaggio Sperimentale, Sintonia Migliorata con il Famiglio, Fusione degli Incantesimi, Sostituzione degli Incantesimi, Nesso del Bastone.

## 4) Regressioni LOW
- **Modali "Incrementi di livello"** (L5): IT mostra FOR/DES/COS/INT/SAG/CAR e nomi Forza…Carisma; EN STR/DEX/CON/INT/WIS/CHA e Strength…Charisma. **Corretto**.
- **Pannello dadi**: "Attacco: Pugno" / "Tiro del danno: Pugno" / "PUGNO", cronologia "Tiri recenti" con orario **24h** (22:39:14). **Corretto**.
- **Acid Splash** (Mago L5, trucchetto grado 3): riga "30 ft, 2d6 acido + 1 acido" in IT e "30 feet, 2d6 acid + 1 acid" in EN. Il dato Foundry è Core (remaster:false): grado 3 → 2d6 + 1 splash, grado 5 → 3d6 + 2, 7 → 4d6 + 3, 9 → 5d6 + 4; quindi il numero **è coerente col dato** (il dubbio del predecessore non è un bug di scala).
  - **LOW** — Testo del successo critico: "persistente, acido danni" (IT) / "persistent, acid damage" (EN) nella descrizione (resa grezza dell'inline `@Damage[...persistent,acid]`; dovrebbe essere "danni persistenti da acido" / "persistent acid damage"). Anche l'Intensificato (3°) non cita lo splash, che resta 1 (coerente col dato). Non ho potuto verificare il tiro del danno: "Lancia" non ha mostrato modale/overlay in headless (canvas dadi 3D senza WebGL).

## 5) Regressioni generali (Guerriero creato da UI, L5; livelli 2-5 verificati)
Creato da zero via UI (umano, Esploratore, Guerriero) fino a L5.
- Salva/ricarica pagina: snapshot (livello, talenti 9, scelte, aumenti abilità, boost) identico.
- Export JSON (download `character-<uuid>.json`) + re-import da menu: nuovo personaggio ("Personaggio importato come nuovo personaggio."), stessi talenti, livello 5, PF 73/73.
- Import Pathbuilder (fixture `pathbuilder-horatio.json`): scheda aperta; alert "2 elementi non importati" (Other Spells vuoto; Archetype Wizard senza incantesimi preparati). Importare invece il JSON nativo dell'app come Pathbuilder fallisce con "Importazione del personaggio non riuscita" (atteso: formato diverso).
- Riposo: modale breve/lungo ("Punti ferita 73 → 73 / 73"). Condizioni: lista completa in IT, Spaventato 1 applicato (chip sulla scheda, CA/tiri −1).
- Livello su/giù 5→1→5: talenti (9), scelte, aumenti abilità, boost, PF identici all'originale; a L1 62 carte "future" senza perdita.
- Console: 0 errori.
- Nota procedurale (già nota): in creazione dal builder il talento di stirpe a L5 e il gruppo di armi vanno scelti dopo (script non completa 4 carte; non è un bug).
- Nota UI (non bug): le card di boost già completate (icona ✓) hanno comunque classe CSS `incomplete`; il conteggio nel modale è 4/4.

## 6) Multiclasse: Guerriero + Dedizione del Mago
Guerriero L5 portato a L6; slot "Talento di classe" L6: Dedizione del Mago.
- A L2 il talento è **bloccato** correttamente: "⛔ Prerequisiti mancanti: Intelligenza +2" con pulsante Seleziona disabilitato (INT 12 a quel livello); a L6 (INT 14 dopo i boost di L5) il prerequisito è soddisfatto e si seleziona. Descrizione dei privilegi in IT corretta e completa ("Lanci incantesimi come un mago… grimorio con quattro trucchetti… preparare due trucchetti al giorno… Intelligenza… addestrato in Arcano… Seleziona una scuola…"), con riga "Scegli le opzioni concesse negli slot figli del piano" e slot figli "Dedizione del Mago — Scuola arcana" e "— Addestramento abilità".
- Dati salvati: `wizard-dedication` con scelte [scuola, abilità], `archetypeDedications.wizard {dedicationLevel:6, featsCount:1}`. Tab Incantesimi mostra "Archetipo Mago", CD incantesimo 20 / attacco +10 (Int +2, Prof +2, Liv +6), sezione Trucchetti con 2 slot, tab "Creazione" aggiunto, "CD del Guerriero 20". Nell'elenco talenti dopo la dedizione compare "Arcana di Base" (liv 4) tra i selezionabili.
Problemi:
- **MEDIUM** — Scelta "Dedizione del Mago — Scuola arcana": **tutte le 21 scuole in inglese** nel selettore e nel valore mostrato sulla scheda ("Elemental School", "School of Ars Grammatica", "Red Mantis Magic School"…), mentre il selettore della scuola del Mago di classe è in italiano ("Scuola Elementale", "Scuola della Teoria Magica Unificata"…). Passi: Guerriero L6 → talento di classe Dedizione del Mago → card "Dedizione del Mago — Scuola arcana". Atteso: nomi IT come nella classe Mago. Osservato: inglese (la card mostra "Elemental School" dopo la scelta). Screenshot `out/m5-it.png`, `out/m4-it-spells.png`.
- **LOW** — "Dedizione del Mago da Guerra": prerequisito in inglese nell'interfaccia IT: "Prerequisiti: You have a spellcasting class feature." e "⚠ Non verificabile in automatico, controlla tu: You have a spellcasting class feature.".
- Non verificato: la dedizione in EN, la selezione di scuola con scelte figlie (es. Scuola Elementale → elemento) e il grimorio/preparazione dei trucchetti dell'archetipo (non ho riempito i 2 slot trucchetti).

## Cosa NON è verificato
- Mobile (non richiesto in R4-V5).
- Dedizione del Mago in EN; talenti extra dell'archetipo (Arcana di Base, ecc.); preparazione effettiva dei trucchetti/grimorio dell'archetipo.
- Tiro del danno di Acid Splash e animazione dadi 3D (headless senza WebGL).
- Taumaturgo con esoterica giornaliera e con 3 implementi (L15+); effetto di "Implemento Adepto" selezionato (ho solo letto i select, non assegnato i benefici); Panoramica con talenti presenti.
- Verifica su manuale del numero di implementi/Incensiere (solo coerenza dati-vs-Foundry).
- Server: lasciata la porta 5621 del predecessore invariata (non mia); la mia istanza su 5622 va fermata a fine lavoro (vedi messaggio finale).
