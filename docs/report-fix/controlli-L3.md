# Controlli L3: lingua nella scansione del DOM (K1a)

Branch `claude/ctrl-l3-2d6529` (base `test/controlli-audit`). Nessun fix di app: le stringhe inglesi trovate sono bug candidati e stanno in baseline.

## Consegnato
- `scripts/qa/lingua.mjs`: apre in italiano le 11 schermate di `scatti.mjs` (lista duplicata nello script: `scatti.mjs` esegue codice all'import e non è riusabile; non modificato) più i modali di classe Evocatore, Necromante, Cineticista, Strega (aperti dal nome della classe, con scorrimento di tutte le tab del modale). Raccoglie testo visibile (per riga e per frase) e gli attributi `title`, `aria-label`, `placeholder`, `alt`, le `option` dei select e il `value` dei pulsanti, ciascuno col selettore. Scrive `<QA_OUT_DIR>/lingua/<desktop|mobile>.json`.
- `scripts/qa/lingua-regole.mjs`: regole `inglese-funzionale`, `sigla-inglese`, `grezzo` (`@UUID`, `[[..]]`, `{..}`, chiavi i18n, `PF2E.`, `customPack:`, `Perform:`, `undefined`, tag/entità HTML).
- `scripts/qa/lingua-whitelist.json`: eccezioni con motivo (Pathfinder, Foundry, Google, Drive, Firebase, "Focus", "Background", schema `For +1`).
- `docs/audit/lingua-baseline.json`: ratchet per schermata (`nome@1440`, `nome@375`).
- `package.json`: solo `"qa:lingua": "node scripts/qa/lingua.mjs"`.
- `docs/QA-PLAYBOOK.md`: sezione "Lingua nel DOM". `docs/LEZIONI-AGENTI.md`: una voce.

Comandi: `npm run qa:lingua` (controlla, exit 1 se c'è una violazione nuova o una schermata non si apre), `npm run qa:lingua -- aggiorna-baseline`, opzioni `--vp desktop|mobile`, `--solo a,b`.

## Prove
| Prova | Esito |
|---|---|
| 1. JSON con stringhe per schermata | **Parziale.** Prodotto per 15 schermate x 2 viewport. Stringhe raccolte a 1440: attacchi 280, incantesimi 231, difesa 252, equipaggiamento 226, talenti 206, modale-strega 244, modale-evocatore 105, browse-equip 89, modale-necromante 86, modale-cineticista 37, selettore-talenti 29, personaggi 21, riposo 21, dettaglio-oggetto 18, home 9. Nessuna raggiunge 300: le schermate sono più povere di quanto stimato (home ha 9 testi visibili), e conto solo ciò che è visibile (nessuna riga nascosta o collassata). Non ho gonfiato il conteggio. |
| 2. "HP:" in `DefensePanel.tsx` | **Superata.** Con `HP: ` davanti a `{t('defense.resistances')…}` (modifica locale, ripristinata con `git checkout`) `npm run qa:lingua -- --solo difesa` esce con 1 e stampa `NUOVA [sigla-inglese] "HP:" (HP) in testo @ div.defense-panel > div.defense-section > div.section-header > h4`. Due esecuzioni → output identico. |
| 3. Ratchet, due esecuzioni uguali | **Superata.** Due giri completi a 1440 con baseline: stesso output (`diff` vuoto), exit 0, 0 nuove. Un giro a 375: exit 0. Con la stringa nuova (prova 2) exit 1. |

Nota sulla prova 2: il dev server NON vede le modifiche ai file in un worktree sotto `.claude/worktrees/` (`vite.config.ts` ignora `**/.claude/**` nel watcher): la prima prova non rilevò nulla perché Vite serviva il modulo vecchio; riavviando Vite dopo la modifica il rilevamento funziona (vedi LEZIONI-AGENTI).

## Bug candidati trovati (in baseline, non corretti)
Tutti della regola `sigla-inglese` sulla abbreviazione **"Lv"** (Livello), usata ovunque dall'app:
| Schermata | Testo | File sospetto |
|---|---|---|
| personaggi (1440 e 375) | "Lv" (tag del livello sulla card del PG) | pagina `/characters` (`tag-level`) |
| talenti (1440 e 375) | "Lv" (`span.feat-level`) | pannello Talenti |
| modale-strega (1440 e 375) | "(Lv. 1)", "(Lv. 2)", … "(Lv. 20)" (9 voci su `span.feat-name`) e "Lezioni Base/Maggiori/Superiori (Lv. N)" (3 voci su `.lesson-tier-section h3`) | `WitchModal.tsx` (+ lista talenti) |

**Decisione richiesta al coordinatore/utente (non decido io terminologia):** "Lv" è un'abbreviazione inglese; l'italiano sarebbe "Liv." (come nella scheda, che usa "LIVELLO"). Se "Lv" è voluto, aggiungere la parola "Lv" in `lingua-whitelist.json` e rigenerare la baseline; altrimenti sono 14 voci x 2 viewport da correggere.

Altro rilevato e **messo in whitelist** (con motivo): "Background" (etichetta dello slot usata in italiano dal progetto, documentata in QA-PLAYBOOK), "Punti Focus" (termine dell'edizione italiana), "For +1" (Forza abbreviata, requisito di Forza dell'armatura), marchi.

Su tutte le altre schermate analizzate l'italiano è pulito per queste regole (0 `inglese-funzionale`, 0 `grezzo`, nessun HP/AC/DC/STR). Coerente con l'analisi (§K1): l'inglese residuo sta nei contenuti di gioco senza traduzione, che le regole sulle parole funzionali non vedono se il nome non le contiene.

## Limiti
- Copre solo le schermate in elenco e le tab dei 4 modali; la finestra dadi non è aperta in nessuna schermata, quindi i titoli dei tiri (fonte nota di inglese) non sono nel DOM. Un L3-bis potrebbe aprire una finestra dadi per arma, incantesimo e impulso e raccogliere titoli e tooltip.
- Non rileva nomi inglesi di contenuti non tradotti senza parole funzionali (es. "Fire Shield").
- Il contatore ≥ 300 non è raggiunto (vedi prova 1).
- Lista delle schermate duplicata da `scatti.mjs`: se L7 la cambia va riallineata a mano.

## Da ricontrollare nel browser
Nessuna modifica all'app (nessun `src/` toccato).

## Verifiche
- `npm run qa:lingua` due volte (desktop) + una (mobile): vedi tabella prove.
- eslint: `scripts/qa/` è escluso dal lint del progetto (nessun file coperto).
- Dev server su 5181 fermato a fine lavoro; Chromium chiuso da `done()`.
