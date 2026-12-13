# Fix QA giro I-2: nomi degli incantesimi del vaso (Animista)

## Esito

Branch `claude/fix-qa-i2-vaso` da `origin/lavoro/migliorie-6`. Il nome italiano di ogni incantesimo del vaso viene ora da `spells.it.json` / `translations.ts` (fonte unica), non più da testi scritti a mano. Nessun termine nuovo: le traduzioni esistevano già.

## Causa

`animistApparitions.ts` aveva `vesselSpellNameIt` scritto a mano: per «Wish Market», «Gift of the Anemos», «Crown of Prophets» era uguale all'inglese (traduzioni presenti in `spells.it.json`/`translations.ts`: «Mercato dei Desideri», «Dono di Anemos», «Corona dei Profeti»). In più 6 nomi a mano divergevano da quello dell'incantesimo nell'elenco.

## Correzione

- `vesselSpellNameIt` tolto dal tipo e dai 14 dati; nuova `getVesselSpellNameIt(apparition)` (`getContentNameIt('spell', nome)` con ripiego sull'inglese), usata da `getVesselSpell` e da `AnimistModal.tsx`.
- Nomi allineati (approvato dal coordinatore): Officina Viaggiante → **Officina Itinerante**; Conservare il Tempo → **Immagazzinare il Tempo**; Sussurri Sconcertanti → **Sussurri Inquietanti**; Forma dell'Oscurità Divorante → **Forma Oscura Divorante**; Specchi del Truffatore → **Specchi del Burlone**; Forma della Foresta Oscurata → **Forma della Foresta Oscura**.
- Cercati altrove i 6 nomi a mano: nel codice solo in `animistApparitions.ts`; restano nei vecchi report QA (`docs/report/qa-giro-i*.md`, `fix-qa-i-traduzioni.md`), storici, non toccati.

## Test visti rossi prima del fix

- `src/utils/animistApparitions.vesselNames.test.ts` (nuovo): 14 incantesimi senza nome inglese, uguali a `spells.it.json`, i 3 del QA, `getVesselSpell`. Visto rosso rimettendo temporaneamente il nome a mano inglese «Wish Market» (3 test falliti: «ancora in inglese: Wish Market», «expected 'Wish Market' to be 'Mercato dei Desideri'»), poi tolto: verde.

## Comandi eseguiti

- `vitest` (maxForks 2): `animistApparitions.vesselNames` + `AnimistModal*` (vedi messaggio al coordinatore per l'esito finale).
- test:guardie: **verde** (130 s, principale + audit + isolati). check:delegato senza --audit: vedi sotto.
- NON eseguita: suite completa (CI/coordinatore).

## Da ricontrollare nel browser

1. Italiano, Animista con Pastore dei Venti Erranti / Lamento di Patti Sinistri / Oratore nel Sibilo: «Incantesimo del Vaso» mostra «Dono di Anemos» / «Mercato dei Desideri» / «Corona dei Profeti».
2. «Artigiano nella Volta»: «Officina Itinerante» (come nell'elenco incantesimi). Inglese invariato.

## Checklist

1. Test rosso: vedi sopra. 2. Stringhe en/it: n.a. 3. Nomi inglesi nell'interfaccia italiana: corretti. 4-9: n.a. 10. Il report dice quello che fa il codice: sì. 13-14: nomi coerenti con l'elenco incantesimi, nessun termine nuovo. 12. Advisor: nessuna.

## Decisioni richieste

- Nessuna.
