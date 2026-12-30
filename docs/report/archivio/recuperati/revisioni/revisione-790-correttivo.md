# Revisione del correttivo della PR #790 (QA fisso)

Diff rivisto: `b7b56282a..77fcf4ed4` (ramo `claude/qa-fisso`, punta remota verificata con `git ls-remote`: 77fcf4ed4). Sola lettura, nessun commit.

## Esito

**Accettabile.** Tutte le voci della revisione 790 sono chiuse; B4 era un mio errore (falsa). Restano due rilievi bassi sul nuovo test, nessuno bloccante.

## Voci

| Voce | Chiusa | Prova |
|---|---|---|
| M1 (QF-40, atteso sbagliato) | Sì | QF-40 (docs/QA-FISSO.md:105) ora attende il testo inglese «The GM closed the session. You can leave; if the GM reopens it you will see it running again.», che è `gm.sessionClosedNotice` in en.ts; aggiunti l'avviso del tiro che resta sul dispositivo e la scheda intatta. |
| B1 (Maestria nelle armi) | Sì | Nota G5 (riga 36): «Al 5° non scegliere il gruppo della Maestria nelle armi», con il motivo (+13 → +15); QF-06 (riga 51) ripete l'istruzione. |
| B2 (pagine della stampa) | Sì | QF-15: «3 pagine (le tre fisse… 4ª solo con incantesimi, 5ª solo con compagni)»; QF-17: «4 pagine (le tre fisse più quella degli incantesimi)». Il conteggio delle pagine non l'ho verificato sul codice della stampa: da vedere al primo giro nel browser. |
| B3 (QF-18 vago) | Sì | Ora concreto: riquadro dei Colpi in pagina 1 che chiude con «+N altri» (N > 0), ultima riga intera dentro il bordo. |
| B4 («Compra (1 mo)») | **Falsa (mio errore)** | `WeaponsPanel.tsx:1024` a 77fcf4ed4 compone `{t('actions.buy')} ({formatAmount(priceGp)} {gp})`: il pulsante mostra davvero «Compra (1 mo)». La voce non andava sollevata. |
| B5 (QF-05, secondo talento) | Sì | QF-05 nomina «Vicious Swing»; `src/data/pf2e/feats/class/fighter/level-1/vicious-swing.json`: livello 1, tratto `fighter`. Scelta valida al 1°. |
| B6 (QF-36 atteso aperto) | Sì | Atteso: GM (IT) «Guerriero Goblin», giocatore (EN) «Goblin Warrior». Coerente col codice: `SheetInitiativePanel.tsx:46` usa `shownEntryName(e, language)`, che in lingua diversa da `it` restituisce `row.name` (il nome inglese salvato), in italiano `sessionNameIt` (`src/utils/sessionNames.ts:40-43`). Il nome italiano esatto «Guerriero Goblin» non l'ho confrontato col file di traduzione: da vedere nel browser. |
| B7 (nessun test su G5) | Sì | Nuovo `src/utils/qaFissoFixture.test.ts`, vedi sotto. |
| C1 (scelte non fatte) | Sì | Nota G5 (riga 36): retaggio, talenti, abilità, incrementi lasciati vuoti di proposito; l'avviso «scelte da fare» è atteso. |
| C2 (QF-37 ambiguo) | Sì | «da lì premilo ancora due volte… Dopo la prima di queste due pressioni: il goblin, round 1; dopo la seconda: QF Guerriero, round 2». Non ambiguo. |
| C3 (regola NP «proposta») | Sì | Regole NP e fuori lista ora «decisione del coordinatore (2026-12-14)». |

## Il nuovo test `qaFissoFixture.test.ts`

- **Fallisce se i numeri di G5 cambiano: sì per i numeri principali.** `toMatchObject` con valori esatti su PF 78, CA 22, Tempra 13, Riflessi 11, Volontà 10, Percezione 10, Atletica 11, Intimidire 8, Guerra 8 (riga 49) e, al 4° livello, PF 60, CA 21, 11/9/8 (riga 57). Danni: `toContain('1d8+4')` e `toContain('1d4+4')`.
- **Niente stato condiviso: sì.** Ogni test chiama `load()`, che rilegge il file e passa da `prepareStoredCharacter`; il test del 4° costruisce un oggetto nuovo (`{...load(), level: 4}`) e lo ricalcola. Nessuna variabile a livello di modulo modificata, nessun mock.
- Esecuzione: `npx vitest run --poolOptions.forks.maxForks=2 src/utils/qaFissoFixture.test.ts` nel worktree a 77fcf4ed4 → 2/2 verdi (26 s).
- La prova che il test diventa rosso cambiando un numero l'ho fatta solo leggendo il codice (le asserzioni sono `toMatchObject` esatti); non ho modificato il fixture per vederlo fallire.

### Rilievi bassi

- **B1 (bassa).** L'attacco della Spada Lunga è controllato con `toContain('13')` (riga 50): passa anche se le penalità per attacchi multipli (+8/+3, scritte in QA-FISSO.md:40) cambiano, e passerebbe anche con un attacco come «+113» o «+31… / +13». Meglio un'asserzione sulla stringa intera (o sui tre valori).
- **B2 (bassa).** L'attacco del Pugno (+13/+9/+5, QA-FISSO.md:40, con le penalità ridotte dell'arma agile) non è controllato: c'è solo il danno. È proprio il numero che distingue un'arma agile da una non agile.

## Altro

- PR #788: `origin/claude/cert-banco` è ancora a **b3abc719a** (`git ls-remote`), cioè la punta già rivista in `docs/report/revisione-788.md`. Nessun delta nuovo da rivedere.

## Da ricontrollare nel browser

- QF-15 e QF-17: numero di pagine della stampa (3 e 4).
- QF-36: il nome italiano esatto mostrato al GM («Guerriero Goblin»).

## Comandi eseguiti

- `git diff b7b56282a..77fcf4ed4` (lettura), `git ls-remote origin claude/cert-banco claude/qa-fisso`.
- `npx vitest run --poolOptions.forks.maxForks=2 src/utils/qaFissoFixture.test.ts` → 2/2 verdi.
