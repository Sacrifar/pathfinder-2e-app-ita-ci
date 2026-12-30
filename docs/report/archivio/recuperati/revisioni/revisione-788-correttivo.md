# Revisione del correttivo della PR #788 (progetto del banco di certificazione)

Diff rivisto: `b3abc719a..697514bbe` (ramo `claude/cert-banco`, punta remota dopo `git fetch`; due commit: `1ebdf62d9`, `697514bbe`). File: `docs/certificazione/progetto-banco.md`, nuovo `docs/certificazione/prova-metodo.md`, nuovo `docs/report/cert-banco-revisione.md`. Sola lettura, nessun commit.

## Esito

**Accettabile con una correzione media consigliata (M4, nuova).** Tutte le voci della revisione 788 sono chiuse. Ho ricontrollato B6 sui commit di quei bug: è falsa. Il rilievo nuovo M4 riguarda un modo per ridurre il denominatore dopo il congelamento.

## Voci

| Voce | Chiusa | Prova |
|---|---|---|
| M1 (cricchetto delle eccezioni senza lotto; inventario incompleto) | Sì | §1.1 ha quattro righe nuove: `ancestryFeatDeltas`, `dedications`, `boundaryLevels` + `stacking`, `ratchet.ts`. §2.4: `eccezioni.json` «a cricchetto come `__reference__/ratchet.ts`», rosso se una voce non è più vera o se le voci superano il numero scritto, «File e test sono del lotto L4». L4 ha ora la voce 3 e i file `eccezioni.json` ed `eccezioni.test.ts` (3 voci, entro il massimo). §2.6 riusa la forma «con e senza» dei due test di riferimento. |
| M2 (manca il banco verde prima della patch; contava qualunque rosso) | Sì | `prova-metodo.md` §1. Regola 5: «Prima di ogni patch il banco intero è verde sulla stessa punta, senza patch; l'hash della punta va nel resoconto. Un banco rosso o instabile si corregge prima». Regola 7: conta solo un rosso pertinente («fallisce un controllo del banco e la sua differenza riguarda la voce toccata dal difetto»); non contano errori di compilazione, di caricamento ed eccezioni generiche. Regola 3: ogni patch è rivista da un'altra sessione. |
| M3 (B597 escluso con un motivo circolare) | Sì | B597 è di nuovo in elenco (`2d703d2b`, scelte, B, forse) e la riga «non può emergere» è sparita da «Fuori». Regola nuova in §2: «Che un bug non può emergere lo decide chi congela l'elenco, non chi stima la previsione». Elenco: 60 righe, contate (24 sì, 20 forse, 9 «no in B», 7 no). Le quote tornano: 19/60 = 32%, 30/60 = 50%, 24/60 = 40%, 47/60 = 78%, 53/60 = 88%. |
| B1 (scheda montata solo a campione) | Sì | §5 punto 4: «Se non si monta ogni livello, è un'eccezione dichiarata in `eccezioni.json`, non una scelta silenziosa». |
| B2 (nessun posto per le fughe) | Sì | §4, paragrafo «Fughe»: il bug va segnato «fuga» in BUG-REGISTRO e chi lo corregge aggiunge il controllo per tutte le classi certificate, nello stesso lotto. L11 ha la voce 3 «regola delle fughe», da scrivere in `docs/DELEGA.md`. |
| B3 (L7 e L8 dipendono dall'atteso esterno) | Sì | Colonna «Dipende da» di L7 e di L8: «**atteso di `claude/cert-atteso` unito**». |
| B4 (doppia strada del racket senza lotto) | Sì | L6, voce 3: «test delle due strade del racket (piano e `RogueModal`)», con un test fra i file. |
| B5 (congelamento senza prova; §3 letto da chi implementa) | Sì | Il §3 del progetto ora ha solo un riassunto senza numeri di bug: ho cercato `B[0-9]{3}` nel progetto e non c'è nessuna occorrenza. Protocollo, perimetro ed elenco stanno in `prova-metodo.md`, che «chi implementa L0-L11 non apre». Regola 4: congelamento «con un commit prima del primo lancio; l'hash va nel resoconto». |
| B6 (B379/B380/B383 toccano forse Bardo o dedizioni) | **Falsa, confermato** | `c17a55419` (B379, B380). In `spellSlotProgression.ts` la condizione del 10° rango passa da `className === 'Bard'` a `['Bard','Sorcerer','Oracle']`: per il Bardo resta 2 come prima. In `SpellsPanel.tsx` la riga cambiata (`getBaseRepertoireLimits`) è nel ramo `spontaneous`, dopo il `return archLimits` delle dedizioni. `getBaseRepertoireLimits` aggiunge il +1 solo se `character.classId` è Stregone od Oracolo, e per un Ladro o un Bardo con dedizione `classId` resta la sua classe. `cff0b3179` (B383): ramo «uno per slot» solo per `className === 'Summoner' \|\| 'Psychic'`; in `SpellsPanel` cambia solo un commento. Nessuno dei due tocca il Bardo né il ramo degli slot d'archetipo. |

La tabella del delegato (`docs/report/cert-banco-revisione.md`) corrisponde voce per voce a quello che ho trovato nel diff.

## `prova-metodo.md` contro la regola M2 e il congelamento

- **Banco verde prima di ogni patch: sì** (regola 5, con l'hash della punta nel resoconto).
- **Solo rossi pertinenti: sì** (regola 7). Le istantanee registrate dal codice già corretto restano escluse (regola 8).
- **Denominatore congelato con un commit: sì, come regola** (regola 4, con l'hash nel resoconto). Oggi non è congelato e non deve esserlo: il primo passo di L12 è la passata completa del registro (§2), poi il commit. L'ordine che ne segue è giusto: passata, commit di congelamento, banco verde, patch.
- **Il file non va agli implementatori: sì.** È scritto in testa e ripetuto nel progetto (§3); il progetto non contiene più numeri di bug.

## Rilievi nuovi

- **M4 (media): il denominatore può ancora scendere dopo il congelamento.** La regola 2 dice «Senza testimone la patch non conta». Non dice però se quel bug esce dal denominatore o resta come «non rosso». Lo stesso vale per una patch che la revisione della regola 3 respinge e che non si riesce a riscrivere. Letta nel primo modo, chi esegue la prova può far uscire dal conteggio i bug difficili dopo il congelamento, cioè lo stesso effetto di M3. Proposta: una riga nel §1, «Dopo il congelamento il denominatore non cambia: un bug senza patch accettata o senza testimone conta come verde (non preso); il resoconto lo elenca a parte».
- **B7 (bassa): non è detto chi giudica la pertinenza di un rosso** (regola 7). Proposta: chi esegue scrive per ogni rosso il controllo fallito e la differenza; il revisore della regola 3, o il coordinatore, la conferma.
- **B8 (bassa): `eccezioni.json` è un file di L4, ma le voci le aggiungono altri lotti.** Mi riferisco alla scheda montata non a ogni livello (§5.4, cioè L9) e alle voci scoperte dell'inventario (L5), che non hanno il file nella loro colonna. L'ordine dei lotti mette L4 prima di L9, quindi non ci sono due scrittori insieme; manca solo la riga «L5 e L9 possono aggiungere voci a `eccezioni.json`», o un'eccezione scritta da L4 su loro indicazione.

## Comandi eseguiti

- `git fetch origin claude/cert-banco`, `git log` e `git diff b3abc719a..origin/claude/cert-banco`.
- `git show origin/claude/cert-banco:docs/certificazione/prova-metodo.md` (letto tutto; conteggio delle righe dell'elenco e delle previsioni).
- `git show c17a55419` e `git show cff0b3179` sui file `spellSlotProgression.ts`, `SpellsPanel.tsx` e `sorcererBloodlineSpells.ts`; righe B379, B380 e B383 di `docs/BUG-REGISTRO.md`.
- Nessun test: il diff contiene solo documenti.
