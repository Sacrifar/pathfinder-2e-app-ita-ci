# Analisi dell'app: cosa ottimizzare, migliorare, aggiungere (2026-11-20)

Sintesi del coordinatore di quattro analisi in sola lettura sullo stato di main dopo la PR 117: prestazioni e peso, completezza delle regole, uso/mobile/lingua, salute del codice. Le stime di sforzo sono S (ore), M (un lotto), L (più lotti). Nessun tempo reale è stato misurato nel browser: i numeri di peso vengono da `npm run build`.

## Da fare subito (sicurezza)

- **Client secret OAuth nel repo**: `client_secret_29737476837-….apps.googleusercontent.com.json` è tracciato da git (repo privato) dal commit `21c1b0af1`. Toglierlo dal repo (`git rm --cached`, `client_secret*.json` in `.gitignore`); la rotazione del secret nella console Google la decide e la fa l'utente. Il file resta nella storia di git.

## Lotto A: veloce, sicuro, alto valore (S)

| # | Cosa | Perché | Dove |
|---|---|---|---|
| A1 | 1 naturale senza CD mostrato come «Fallimento critico» (B465) | tocca quasi ogni tiro senza CD digitata | `docs/BUG-REGISTRO.md:498`, pannello dadi |
| A2 | Precache del service worker: oggi scarica 14 MB di traduzioni ma lascia fuori loader e dati, quindi l'app non va offline | offline vero dopo il primo uso, niente raffica all'installazione | `vite.config.ts` globIgnores (~44): il glob `pf2e-core-*` esclude anche il loader |
| A3 | `getActiveRules` richiamato dentro i cicli del pannello situazionale | ricalcoli a ogni modifica del personaggio | `situationalEffects.ts:639, 671, 804` |
| A4 | Scheda mobile senza `useMemo` su calcoli ripetuti a ogni render | fluidità su telefono | `MobileCharacterSheet.tsx:305, 308` |
| A5 | CI: dati rigenerati 4 volte (21 s l'una); test «chiavi orfane» degli evocati da 15 s | ~1-2 min in meno a run, meno timeout | `ci.yml`, `package.json` pretest/prebuild, `summonTexts.test.ts` |
| A6 | Lint: 169 avvisi, 107 in audit/test | soglia `--max-warnings` per non salire | `eslint.config.js`, `scansioneIt.test.ts:161-200` |
| A7 | Documentazione obsoleta: tempi suite e test esclusi in AGENTS.md, `GEMINI.md` vecchio, `docs/OPTIMIZATION.md` con punti già fatti, due `MODULARITY.md` | gli agenti rifanno lavoro già fatto | AGENTS.md, GEMINI.md, docs/OPTIMIZATION.md |
| A8 | «Punti concentrazione» (riposo) contro «Punti focalizzazione» (statistiche) | stesso termine ovunque | `GLOSSARIO-IT.md:181` |

## Lotto B: valore al tavolo (M)

| # | Cosa | Note |
|---|---|---|
| B1 | Dadi su mobile: l'overlay a schermo intero non si chiude da solo (B448) | `BUG-REGISTRO.md:481` |
| B2 | Vista «Al tavolo» sul telefono (PF, condizioni, slot, azioni in un tab) con interruttore Costruzione/Gioco | oggi fino a 12 tab, `MobileCharacterSheet.tsx:54` |
| B3 | «Tocca a te» in sessione: vibrazione, banner, schermo acceso (`wakeLock`) | nessun uso oggi in `src` |
| B4 | «Ripeti la preparazione di ieri» e set di incantesimi con nome | oggi ogni slot si riempie a mano dopo il riposo |
| B5 | Bonus alla guarigione non applicati (Staff of Healing, `inline-healing`) | `copertura-regole.md:45` |
| B6 | Danno persistente strutturato per ~30 incantesimi e munizioni (B250) | `BUG-REGISTRO.md:283` |
| B7 | Talento non valido che offre ancora effetti (B499); santificazione holy/unholy incoerente (B501) | `BUG-REGISTRO.md:532, 534` |
| B8 | Una sola tabella dei tipi di danno (oggi 8 mappe e 4 elenchi divergenti) | `spellText.ts:13`, `weaponOptionalModifiers.ts:48`, editor custom |
| B9 | Presa dell'arma: `pf2e-math.ts` e `damageBreakdown.ts` la ricalcolano da un booleano invece di `weaponGrip` | rischio di dado diverso fra pannello e tiro |
| B10 | `check:delegato` che esegue i test dei file cambiati; CI in job paralleli; workflow notturno (audit, qa:lingua, smoke:build, test degli hook) | CI da ~12 a ~7 min |
| B11 | Effetti mancanti di Ranger/arco (Share Hunter's Edge, Impossible Shot, Favorable Winds…) | `sf2-gittata-seguiti.md:22-23` |
| B12 | Scansione lingua «non bloccante» trasformata in soglia che può solo scendere | `scansioneIt.test.ts:159-166` |

## Lotto C: lavori grandi (L)

- **Aure e buff degli alleati** (fase 7 di OBIETTIVI): 111 aure su 135 non coperte. È la lacuna più diffusa al tavolo.
- **Bestiario GM in italiano** riusando la pipeline degli evocati, partendo dalle capacità più frequenti; subito (S) una ricerca bilingue sui nomi già tradotti.
- **Peso dell'avvio**: Firebase inizializzato solo quando serve, dizionario della lingua non attiva caricato a richiesta, `pf2e-classes` (1,9 MB) fuori dalla home, blob dei dati come JSON.parse e poi diviso per categoria.
- **Specializzazione critica, AdjustStrike, AdjustModifier** da talenti e oggetti (69 + 82 + 154 casi, numeri del 16/11 da ricontare).
- **Componenti enormi** da dividere: `SpellsPanel.tsx` 2596 righe, `PetsPanel.tsx` 1742, `ImpulsePanel.tsx` 1470.
- Minori: portata (Jotun's Heart), Magia del Sangue per l'archetipo Stregone, Mind Smith M2/M3, CD difensive, pareggio d'iniziativa.

## Funzioni nuove proposte

1. **Cronologia dei tiri della sessione** consultabile dal giocatore (M).
2. **XP e tesoro del gruppo** assegnati dal GM, con salita di livello (M-L).
3. **QR per condividere la scheda** al tavolo, sopra il link di condivisione che esiste già (S).
4. **Set di preparazione con nome** (vedi B4).
5. **Spiegazione delle creature non evocabili**: riga grigia «serve l'incantesimo X a rango Y» invece dell'assenza (S, il blocco resta).

## Già a posto (da non rifare)

Persistenza con debounce, indici per id di talenti e incantesimi, dice-box 3D e creature caricati a richiesta, cache immutabile degli asset, ricarica automatica dopo un deploy (PR 116).

## Ordine proposto

1. Sicurezza (client secret) + Lotto A in due sessioni parallele (regole/UI: A1, A8; prestazioni e strumenti: A2-A7).
2. Lotto B a gruppi: mobile al tavolo (B1-B3), incantatori (B4-B6), coerenza interna (B7-B9), strumenti (B10, B12), Ranger (B11).
3. Lotto C uno alla volta, a partire dalle aure.
