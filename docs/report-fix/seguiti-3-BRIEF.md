# Seguiti 3 — brief (2026-11-13)

Coordinatore: "Coordinatore" id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande SOLO a questo id (SendMessage), anche quando il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) + `docs/LEZIONI-AGENTI.md` (prima di iniziare; aggiungi una riga per ogni ostacolo nuovo alla fine).
Worktree: DEDICATO, branch di base `fix/seguiti-3` (= main `add28ed6`). All'inizio `npm install`. Puoi committare sul TUO branch (niente push, niente altri branch). Alla fine `npm run check:delegato -- --base fix/seguiti-3 --allow "<i tuoi file>"` verde.
Report: `docs/report-fix/seguiti3-<sigla>.md` NEL TUO worktree (anche committato). Sezioni: esito per punto, frase della description implementata, file cambiati, comandi e risultato, "Da ricontrollare nel browser", cosa NON è verificato.
Lista dei passi (`update_plan`): piano completo col primo tool call, avanzamento a ogni passo (l'utente segue da lì).
Niente browser né dev server. Niente suite completa: test mirati + `npx tsc -b` + eslint sui file toccati.
`src/i18n/en.ts`/`it.ts`: solo piccoli inserimenti (i conflitti li risolve il coordinatore). Terminologia italiana nuova: NON inventarla; deriva da nomi già tradotti (`translations.ts`, `src/data/i18n/*.it.json`, `docs/GLOSSARIO-IT.md` se esiste); se non c'è un precedente, chiedi al coordinatore.
Fonte dei difetti: `docs/report-fix/qa-seguiti-2.md` (Q4, Q7, Q8a, Q2) nel worktree del coordinatore `C:\Pathbuilder2e Ita\pathfinder-2e-app-ita-1\.claude\worktrees\coordinamento-progetto-0e2de3` (leggilo da lì se nel tuo manca).

## A — Chimera Flail ed Esecutore Virtuoso (sigla `a`)
Area: `src/utils/choiceLabel.ts` (+ test), `src/components/desktop/WeaponOptionsModal.tsx`, `src/utils/weaponOwnRules.ts` (+ test), eventuali chiavi in `src/i18n/en.ts`/`it.ts`.
1. Atomi di predicato non etichettati: nelle condizioni della card di Chimera Flail restano "non: Bursting Breath Used", "Pouncing Whirl", "Pouncing Whirl Used", "Stride Half", "Charging Horns", "Charging Horns Used"; dopo la scelta dell'Esecutore Virtuoso (Adept Storyteller) la condizione è "Azione: Perform:acting". Etichettarli in italiano (nomi delle capacità derivati dal testo tradotto dell'oggetto/talento, se esiste; altrimenti chiedi).
   Prova attesa: test su `choiceLabel` (o la funzione che compone "solo se: …") con gli atomi `chimera-flail:bursting-breath-used`, `chimera-flail:charging-horns`, `action:perform:acting` → stringhe italiane senza inglese.
2. I due select del modale Opzioni arma per Chimera Flail sono entrambi etichettati "Scelta": devono dire quale è la testa e quale il tipo di danno (usa l'etichetta della regola `ChoiceSet`, `prompt`/`flag`, se c'è).
   Prova attesa: test di render o della funzione che calcola l'etichetta: per Chimera Flail due etichette diverse.
3. Testa Drago o Leone: la description dice danno perforante invece di contundente, ma la riga DANNI della card e il tiro restano "contundente" (regola `DamageDice` con `override` `damageType piercing` scartata in `weaponOwnRules.ts` ~71).
   Prova attesa: Chimera Flail con scelta testa Drago → tipo di danno base `piercing`; testa Capra → `bludgeoning`.

## B — Etichette di scelta e prerequisiti (sigla `b`)
Area: `src/utils/prereqValidator.ts`, `src/utils/featChoiceOptions.ts`, `src/utils/featChoiceParsing.ts`, `src/components/desktop/FeatBrowser.tsx` (solo etichette), `src/data/translations.ts` (solo voci nuove), test relativi. NON `choiceLabel.ts` (è di A).
1. Il prerequisito di Magical Knowledge nel dettaglio e nell'avviso "Prerequisiti mancanti" è in inglese ("trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other").
   Prova attesa: la funzione che rende il testo del prerequisito restituisce in italiano un testo senza "trained in".
2. Le nove opzioni dello slot di Esecutore Virtuoso (Acting, Comedy, Dance, Keyboards, Oratory, Percussion, Singing, Strings, Winds) sono in inglese.
   Prova attesa: opzioni localizzate in IT (Recitazione, Commedia, … dai precedenti esistenti; chiedi se mancano).
3. Le quattro scuole della Dedizione dell'Allievo della Perfezione sono in inglese ("Unblinking Flame", "Unbreaking Waves", "Unfolding Wind", "Untwisting Iron") mentre gli incantesimi concessi sono tradotti ("…della Fiamma Vigile"): derivare i nomi dalle traduzioni degli incantesimi.
   Prova attesa: opzioni della scelta in IT = nomi coerenti con quelli degli incantesimi.

## C — Testi italiani residui (sigla `c`)
Area: `src/i18n/it.ts`, `src/data/i18n/*.it.json`, `src/data/classFeatureDescriptionsIt/**`, `src/data/translations.ts` (solo le voci citate). NON `en.ts` salvo chiavi nuove.
1. "Orichalcum" nel select delle scelte giornaliere di Counterclockwork Focus → "Oricalco" (come il menu dei materiali). "Tradizione: primeva" nella descrizione dell'eidolon → "Primordiale" (come il resto del modale Evocatore). "condividete un unica riserva" → "un'unica".
   Prova attesa: test (anche grep in un test, come `classModalsItalian.test.ts`) che fallisce prima e passa dopo.
2. "thrall" residui nei testi italiani del Necromante e "ft" nei testi italiani: trova le occorrenze visibili in IT (grep), sostituisci con "schiavo/schiavi" e con la resa dei piedi già usata nel progetto (cerca il precedente: es. "m" o "piedi"; se ci sono due usi, chiedi). Elenca nel report quante e dove.
   Prova attesa: test che non trova "thrall" né " ft" nelle stringhe IT dei file toccati.

## D — Riserva focus dopo cambio di livello (sigla `d`)
Area: modulo che calcola la riserva focus (cerca `focusPool` in `src/utils/recalc*.ts` / `characterRecalculator.ts` / calcolatore focus) + test. Breve analisi prima.
1. Segnalazione: la riserva focus torna piena se si scende e si risale di livello (o in generale al ricalcolo). Atteso: `focusPool.current` è stato di gioco, il ricalcolo lo conserva limitandolo al nuovo massimo (se il massimo scende, si abbassa; se sale, non si riempie da solo). Prima verifica se è così o no: se il comportamento attuale è già questo, scrivilo e chiudi senza modifiche.
   Prova attesa: PG con riserva 2/2 e `current` 0 → ricalcolo allo stesso livello → `current` 0; scende a un livello con massimo 1 → `current` 0; risale → `current` 0. Con `current` 2 e massimo che scende a 1 → `current` 1.
2. Controlla che riposo/refocus (il pulsante che riempie) continui a riempire.
   Prova attesa: test esistente o nuovo sulla funzione di refocus/riposo.

Fatto = punti chiusi con test verdi, `check:delegato` verde, report scritto e commit sul tuo branch, SendMessage al coordinatore con: branch, commit, esito per punto, cosa non verificato.
