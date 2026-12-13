# Fix del giro mirato su 25ced7613

## Esito
Fatto. Branch `claude/fix-giro-mirato-25ced` da `origin/lavoro/migliorie-6` (`25ced7613`). Commit `8b24ed7cd` (istantanea K1) e `e363eb6b4` (audit background).

Due punti diversi dal brief:
- **La base `b21625187` era già rossa** sui 12 difetti (provati i casi di Accolito e Legato ai Segni): non li ha introdotti questo giro. La causa è `20565e79f` (2026-12-07, QA n257): sul commit precedente gli stessi casi sono verdi.
- **Nessun testo da tradurre:** la correzione è nell'audit. A schermo quei background sono già in italiano.

## File e comportamento
- `src/utils/__snapshots__/strikeDamage.json`: 476 righe aggiunte, 0 tolte. **12 voci nuove** (FL3 ×2, FL6, FL7, FL8, FL9, IA1-IA4, STR1, TOM1), tutte col solo pugno; nessuna voce esistente cambia. Delle fixture nominate nel brief, `G-bardo-composizioni`, `N259` e `SS3` erano già nell'istantanea e sono invariate.
  - Valori controllati contro la fixture: Forza (+2/+3/+4/+5, 0 per la Strega con Forza 10); d6 per chi ha Pugno Poderoso (i due monaci e il guerriero FL3, che ha la Dedizione del Monaco: «gain the Powerful Fist class feature»), d4 per gli altri; Specializzazione nelle Armi +2 solo per i guerrieri dal 7° (IA1-IA4); tipo contundente ovunque.
- `src/audit/backgroundHeritageChecks.ts`: nuova `englishInShownText`, usata da `checkItalianData`. Cerca le parole inglesi sul testo coi rimandi risolti dall'app (`stripHtml(…, true)`), non sull'HTML grezzo. Il controllo delle chiavi `PF2E.` resta sul grezzo.
- `src/audit/backgroundHeritageSuite.ts`: un test sulla funzione (rimando col nome italiano: pulito; rimando senza nome italiano: segnalato; frase inglese: segnalata).

### Causa
`20565e79f` ha aggiunto `rawDescriptionIt` ai background per i capoversi di Sfoglia. `checkItalianData` prende `rawDescriptionIt || descriptionIt`, quindi da allora legge l'HTML grezzo; il suo riduttore trasformava `@UUID[…Item.Student of the Canon]` nel nome inglese del documento. L'app invece mostra «Allievo del Canone»: controllato per tutti gli 11 background sia sui blocchi di Sfoglia (`parseDescriptionBlocks`) sia su `descriptionIt`.

Non ho aggiunto etichette `{…}` in `backgrounds.it.json`: ripeterebbero nomi che l'app ricava già e resterebbero vecchie alla prossima rinomina. `known.ts` non è toccato.

Altri lettori controllati: la descrizione dei background si mostra in Sfoglia (`BrowsePage`, `RichDescription` sul grezzo) e nella scelta del background (`BackgroundBrowser`, testo piano `descriptionIt`).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/strikeDamageCaratterizzazione.test.ts -u`: 4/4, 1 istantanea aggiornata.
- `npx vitest run --config vitest.audit.config.ts` sui due file `backgroundHeritage*`: prima della correzione rosso (12 difetti), dopo 2/2 file verdi, senza voci «non più trovate» né conteggi cambiati.
- Casi scelti (`BH_ONLY="acolyte|sign"`): rosso su `b21625187`, verde su `20565e79f^`.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"`: VERDE (`tsc -b` 0 errori, eslint 0 problemi, fixture QA verdi).
- test:guardie: non eseguito, per brief.

## Checklist
1. Test rosso prima del fix: sì, il test nuovo è stato visto fallire col vecchio riduttore.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: sì, controllato che gli 11 background non ne mostrino.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: n.a., l'app non cambia.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola di gioco.
12. Advisor: sì, due consultazioni.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, entrambi i file dell'audit; la funzione toccata è usata solo lì.
15. Tutte le strade dello stesso dato: sì, Sfoglia e testo piano.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
- `src/audit/backgroundHeritage.audit.test.ts` › «la descrizione si giudica come si legge…» (riceveva `['the']` per «Student of the Canon»).
- `src/audit/backgroundHeritage.audit.test.ts` e `backgroundHeritageParte2.audit.test.ts` › «raccoglie i difetti».

## Da ricontrollare nel browser
Nessuna riga: l'app non cambia.

## Non verificato
Suite completa, audit completo e `test:guardie`.

## Candidato strumento
Il rosso è nato il 7 dicembre ed è emerso il 10: sulle unioni intermedie questo audit non risulta girato → nel giro mirato, lanciare `backgroundHeritage*` quando il diff tocca `src/data/backgrounds.ts`, `pf2e-loader.ts` o `backgrounds.it.json`.

## Advisor
Due consultazioni: la prima ha confermato la correzione nell'audit e chiesto il test che il controllo sappia ancora fallire; la seconda ha chiesto di verificare la voce FL3 (1d6 su un guerriero) e gli altri lettori.
