# QA v8 R3-V3 — report PARZIALE (budget sessione esaurito)

Build: dist-v8b (produzione) su `vite preview` porta 5621. Playwright, un solo Chromium, serviceWorkers bloccati, desktop 1366x768, IT. Solo report, nessuna modifica al repo.
Scratchpad (script, JSON, screenshot): `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\4dfe17fb-d03b-4049-a5cc-2106c9b86448\scratchpad\` (cartella `out/`).

## Conteggi provvisori: HIGH 0 — MEDIUM 1 — LOW 8

## A) Regressioni generali desktop

Creati da zero via UI fino a L5: **Guerriero** (umano, Umano Versatile, Esploratore) e **Mago** (scuola Elementale, tesi Plasmaggio Sperimentale). Tutti gli slot del piano compilati (incrementi, aumenti abilità, abilità bonus INT, talenti L1-L5).

OK:
- Salva/ricarica pagina (localStorage `pf2e-characters`): snapshot identico (livello, talenti con scelte, aumenti abilità, boost).
- Export JSON (download `character-<id>.json`) e re-import dal menu: nuovo personaggio, stessi talenti, stessi PF (73/73), livello 5.
- Import Pathbuilder (fixture `src/utils/__fixtures__/pathbuilder-horatio.json`): Horatio Grigori Lupescu L20 Investigatore, alert con "2 elementi non importati" (Other Spells vuoto; Archetype Wizard), scheda aperta, CA 41, PF 288.
- Dadi: pannello arma (Pugno) con Attacco/-4/-8/Danno/Critico + tiro rapido; Attacco totale 22 (+12), Danno 5 (+2); cronologia "Tiri recenti"; overlay si chiude con ✕. Canvas 3D vuoto in headless (nessun WebGL): non valutabile.
- Riposo: modale breve (Curare ferite) e lungo (anteprima "Punti ferita 73 → 73 / 73").
- Condizioni: lista completa in IT; Spaventato 1 applicato: CA 20→19, TEM/RIF/VOL −1, chip "Spaventato × − 1 +" sulla scheda.
- Builder level giù 5→1 e su 1→5 (Guerriero e Mago): talenti (11), scelte, aumenti abilità, boost, skills, PF identici all'originale; a L1 i livelli superiori sono "future" (63 card) senza perdita.
- Mago: tab Incantesimi, "Impara incantesimo" (Spruzzo Acido) persiste dopo reload.
- Console: 0 errori/pageerror (a parte "Service worker registration failed" per il blocco SW).

Problemi:
- **MEDIUM** — Piano livelli Mago, L1: la scelta "Plasmaggio Sperimentale: talento di plasmaggio di 1° livello — Scelta" mostra lo slug grezzo `reach-spell` invece di "Incantesimo a Distanza" (a L4 la scelta analoga mostra il nome IT). Dump: `out/f4-spells.png` / testo piano di wiz5c.
- **LOW** — Modali "Incrementi di livello — Livello 5" mostrano sigle inglesi (STR/DEX/CON/INT/WIS/CHA) mentre "Incrementi di caratteristica" e la scheda usano FOR/DES/COS/INT/SAG/CAR.
- **LOW** — Pannello dadi: nome arma "FIST" (non tradotto, "Attacco: Fist" nella cronologia); orario cronologia in formato 12h "09:20:05 PM" in IT.
- **LOW** — Esc non chiude la modale Riposo (ne' altre modali: serve ×/Annulla).
- **LOW** — Export JSON: nome file `character-<uuid>.json` (non contiene il nome del personaggio); il personaggio creato senza nome si chiama "Avventuriero sconosciuto".
- **LOW** — Card "Lingue conosciute automaticamente: Comune" cliccabile ma senza modale (informativa).
- **LOW** — Elenco implementi: scelta "Implemento — Scelta" ha 11 voci (con Incensiere), il testo di "Primo Implemento ed Esoterica" ne elenca 10 (senza Incensiere): incoerenza (il dato `thaumaturgeImplement.ts` contiene `censer`).
- **LOW** — Modale Abilità bonus di INT (L5): mostra "1 / 1 Selezionate" gia' pre-compilato dopo che nel piano la card risultava non completata; non chiaro se L5 richieda 1 o 2 scelte (da riverificare a mano).
- Non verificato nei numeri: Spruzzo Acido a L5 mostra "2d6 acido + 1 acido" (possibile scala heightening non corretta, dato non riscontrato su manuale).
- Nota procedurale (non bug app): in creazione dal builder lo slot "Talento di stirpe" a L5 richiede il filtro/selezione esplicita di un talento (liv.5 non in cima alla lista: i primi 25 sono di liv.1); funziona selezionando "Improvvisatore Astuto".

## B) Descrizioni IT (scansione di tutte le card del piano livelli: Taumaturgo L5/L13, Investigatore, Ranger, Mago, Stregone, Bardo, Guardiano, Inventore, Guerriero a L13; 75-88 modali per personaggio)

OK:
- 0 markup grezzo (`@Tag[`, `[[`, `{x}`, tag HTML, `@Localize`, undefined) e 0 modali vuoti (unica eccezione: Lingue automatiche, vedi sopra). 0 console error.
- **Maestria con le Armi** (Investigatore e Ranger L13): una sola intestazione di gruppo ("Campione, Investigatore, Magus, Ranger, Runefabbro, Spadaccino, Taumaturgo") e un solo testo ("Comprendi appieno le tue armi... maestro"); nessun paragrafo di Barbaro/Comandante/Guardiano.
- **Esperienza in Riflessi** (Mago, Stregone, Bardo, Taumaturgo, Inventore): solo testo comune, nessun paragrafo Guardiano. **Guardiano**: intro comune + paragrafo "Guardiano" dopo l'intro (corretto).
- **Esperienza con le Armature Medie** (Ranger, Taumaturgo): solo testo comune, nessun paragrafo Inventore. **Inventore**: intro + paragrafo "Inventore" dopo l'intro (corretto).
- Invariati e corretti: Esperienza con le Armi (Mago "Strega, Mago"; Investigatore "Campione, Esemplare, Investigatore, Magus, Runefabbro"; Guardiano "Guardiano"), Tempra Magica (Mago/Stregone "Oracolo, Stregone, Mago"), Incantatore Esperto (Mago solo "Mago"; Stregone solo "Stregone" con testo tradizione), Esperienza in Tempra (Investigatore/Bardo "Bardo, Comandante, Investigatore, Spadaccino").
- Taumaturgo: scelta classe: "L'implemento mistico che porti..." (corretto); "Primo Implemento ed Esoterica" con lista Amuleto, Campana, Calice, Lanterna, Specchio, Regalia, Scudo, Tomo, Bacchetta, Arma (IT, corretto); "Sfruttare la Vulnerabilità" nel testo; "Secondo Implemento", "Potenziamento dell'Implemento", "Conoscenza Esoterica" in IT pulito.

NON VERIFICATO (budget finito) — da fare:
- Modale classe Taumaturgo (click sul nome classe in testata): tab Panoramica/Implementi/Vulnerabilità/Talenti. Scansione eseguita con `scratchpad/b2.mjs` ma output NON analizzato: testi in `out/b2-it.json`, screenshot `out/b2-it-t5-*.png` / `b2-it-t13-*.png`. Da controllare: benefici Iniziato/Esperto/Intensificare/Paragone in italiano, griglia "Tutti gli implementi" senza carte sovrapposte (l'euristica di overlap ha dato 44-45 sovrapposizioni ma conta anche card annidate: va verificato a occhio sugli screenshot), "Nessun implemento", "Sfruttare la Vulnerabilità", "Regalia" (non "Insegne").
- Passaggio EN (Esperienza in Riflessi / Armature Medie in EN): non eseguito (`node b1.mjs en` pronto).
- Link @UUID classfeatures nei testi: nessun nome vuoto trovato nella scansione IT (controllo solo a campione sui pattern), nessuna analisi approfondita.
- Mago: tabella grande, multiclasse, export/import del Mago: non eseguiti.

## Come riprendere
- Server: `node node_modules/vite/bin/vite.js preview --outDir "C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\7af1a2c7-7e3e-442c-bd92-e52f74d2753f\scratchpad\dist-v8b" --port 5621` dal repo (da fermare a fine lavoro).
- Script in scratchpad: `create.mjs <lang> <Classe> <livello>`, `fin.mjs <in.json> <out.json>`, `r1..r6.mjs` (regressioni), `b1.mjs <lang>` (scansione card), `b2.mjs <lang>` (modale Taumaturgo).
