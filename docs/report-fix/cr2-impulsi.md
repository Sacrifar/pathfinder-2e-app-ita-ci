# CR2 impulsi: B047, B048, B420

Branch di lavoro: worktree dedicato, base `lavoro/correzioni-rapide` (0ef8f945). Delegato: sonnet. Coordinatore: Coord-A.

## Esito in breve
- **B048: già corretto** dal commit 9e02ce0b (2026-11-13, lo stesso giorno del QA): `getImpulseAttackBreakdown` (`impulseRollModifiers.ts`) è la fonte unica di card (`getBlastAttackBonus`) e riga; la riga mostra Cos | Prof | Liv | Altri (buff e condizioni). Mancava solo la prova a mano: aggiunta.
- **B047: regola mobile già presente** (wrap a 375 px, stesso commit); resta il rischio di "|" a inizio/fine riga: nascosti su mobile con gap esplicito.
- **B420: NON è un bug.** La description dice che il danno è senza tipo per regola. Nessuna modifica al codice; test che lo fissa.

## B048: scomposizione "Attacco impulso"
- Codice: `src/components/desktop/ImpulsePanel.tsx` (`getImpulseProficiency`, riga `.stat-breakdown`) legge `getImpulseAttackBreakdown`; la card usa `getBlastAttackBonus` = `getImpulseAttackBreakdown(...).total`. Le voci sono Cos, Prof, Liv (livello), Altri (buff `attack`/`impulse-attack` e penalità di condizioni): la somma = totale per costruzione e per test.
- Test aggiunto (`src/utils/impulseRollModifiers.test.ts`): L7 Esperto, Cos +4 → 4+4+7 = 15; buff +1 di stato e Spaventato 2 (−2 di stato): netto di stato −1 → addendo "Altri" −1, totale 14. Valori calcolati a mano, somma degli addendi = totale. Gli altri casi (L14 = 22, L1 = 6, variante senza livello, Spaventato) c'erano già.
- Non ho modificato il codice di calcolo: nessuna voce mancante trovata.

## B047: separatori a 375 px
- File: `src/styles/mobile-character-sheet.css`, nel blocco `@media (max-width: 767px)` accanto alle altre regole `.impulse-prof-display` (la mappa CSS indica questo file per la scheda mobile; le regole del pannello impulsi su mobile stavano già lì).
- Aggiunto: `.separator` della striscia nascosto su mobile e `column-gap: 12px`. Le regole preesistenti (`flex-wrap: wrap`, `> span { flex: 0 0 auto }`) restano.
- Non verificato nel browser (vedi sotto).

## B420: «Estrarre l'Elemento» mostra «3d4 senza tipo»
- Fonte: `src/data/pf2e/actions/class/kineticist/extract-element.json`.
- Frase della description: "The target takes @Damage[(ceil(@actor.level/2))d4[untyped]] damage (with no damage type) and becomes susceptible to your impulses".
- Conclusione: il danno è senza tipo per regola; «3d4 senza tipo» (livello 5: ceil(5/2) = 3) è il testo giusto, e in inglese «3d4 untyped». Nessuna correzione a `impulseDamageTitle.ts`/dati.
- Test (`src/utils/impulseDamageTitle.test.ts`): description reale → una parte `untyped`, non persistente; al 5° livello titolo IT «3d4 senza tipo», EN «3d4 untyped».
- Decisione per il coordinatore: chiudere B420 come "non è un bug". Se si preferisce una dicitura più chiara («danni senza tipo»), serve una decisione di terminologia: non l'ho fatta.

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda Cineticista (L7+), tab Impulsi: la riga "Attacco impulso" mostra Cos | Prof | Liv | Altri (a 1440 con barre, a 375 senza barre, tutto leggibile, a capo senza sovrapposizioni); con un buff +1 attacco acceso la somma dei quattro addendi = il bonus della card Esplosione Elementale.
- Stesso PG: la card «Estrarre l'Elemento» (da L3) e il suo bottone Danno mostrano «3d4 senza tipo» al 5° livello (voluto).

## Verifiche
- `npx vitest run src/utils/impulseDamageTitle.test.ts` verde (14); `npx vitest run src/utils/impulseRollModifiers.test.ts` verde (87).
