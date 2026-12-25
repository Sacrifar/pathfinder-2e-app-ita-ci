# Lotto audit-C: 10 difetti nuovi nell'audit del testo italiano (dopo i fix del QA n265)

Branch `claude/fix-audit-c`, base `lavoro/migliorie-6` @61a3a4644.

## Esito

Le 10 voci:

- **3 corrette alla fonte**: i due nomi ripetuti e «finesse»;
- **6 sono la glossa voluta del Bigino del GM**: eccezione ristretta in `testoIt.eccezioni.ts`, con il motivo;
- **1 («appropriate») è italiano corretto** scambiato per inglese: voce nelle omografe di `testoIt.eccezioni.ts`.

| Voci | Causa | Correzione |
|---|---|---|
| «Sei Impreparato Impreparato», «Osservato Osservato» | `conditions.it.json`: collegamento `@UUID` senza etichetta (mostra già il nome) seguito dal nome scritto a mano. Tre casi: Prono, Confuso, Invisibile (l'audit ne apriva due). L'audit li vede ora perché la finestra delle condizioni del PetsPanel è disegnata sul body (4484f8607) | tolta la parola ripetuta |
| 6 glosse «Italiano (English)» in `/gm/monsters` | Scelta scritta del Bigino (`GLOSSARIO-IT.md`, «Nomi delle voci del glossario delle abilità dei mostri»; commento in `GMCheatSheet.tsx`; `GMCheatSheet.test.tsx`). L'eccezione dell'audit copriva solo la regola «inglese»; le due regole di glossario che ora le segnano sono del 2026-12-08 (`spell-strike-feat-inglese`) e del 2026-12-12 (`glossa-inglese-tra-parentesi`): testo vecchio, regole nuove. La CI lancia solo il campione dell'audit (senza `AUDIT_FULL`), che in `/gm/monsters` ripete il solo clic «Crea oggetto personalizzato» e non apre il Bigino | eccezione `bigino-nome-tra-parentesi` estesa a `glossario`, ristretta al titolo delle carte (`.gm-cheat-card-name`) |
| «armi finesse» (Attacco Furtivo, Ladro) | stringa italiana scritta in `rogueSneakAttack.ts` | «armi accurate» |
| «appropriate» («qualità soprannaturali appropriate») | italiano corretto. `en.ts` contiene 3 volte «appropriate» e `it.ts` nessuna: l'audit la considera parola solo inglese | voce nelle omografe, come «complete» |

Trovati e corretti anche due «arma finesse» nelle descrizioni italiane dei talenti Riposizionamento Fluido e Scossa del Martello
(`feats.it.json`), che l'audit non apre.

## File cambiati e comportamento

- `src/data/i18n/conditions.it.json`: Prono, Confuso, Invisibile senza nome ripetuto.
- `src/utils/rogueSneakAttack.ts`: «(Ladro: Des ai danni con armi accurate)». L'inglese non cambia.
- `src/data/i18n/feats.it.json`: «arma accurata» in due talenti.
- `src/i18n/glossario-vietati.json`: regola nuova `finesse-in-italiano`.
- `src/audit/testoIt.eccezioni.ts`: omografa «appropriate»; caso del Bigino esteso a `glossario` e ristretto al titolo delle carte.
- `docs/GLOSSARIO-IT.md`: riga sulle glosse aggiornata e riga sul tratto finesse.
- Test: `src/data/conditionDescriptionsIt.test.ts` (nuovo), `rogueRacketVista.test.ts`, `glossarioVietati.test.ts`.

## Comandi eseguiti

- Audit sulla base (`AUDIT_FULL=1 … testoIt.audit.test.ts`): 10 difetti nuovi, gli stessi del brief.
- Stesso audit dopo la correzione: 12 passati, 1 saltato (la scrittura dei percorsi), nessun difetto nuovo. Il giro completo comprende il
  campione; il controllo «ogni caso voluto serve ancora» gira solo nel completo, quindi il caso ristretto non può far rosso il campione.
- Test nuovi prima della correzione: 7 rossi, 77 verdi. Dopo: 84 verdi su 84.
- File di test delle aree toccate (`src/i18n`, `src/data/i18n`, Ladro, condizioni, Bigino): 95 file, 1318 test, tutti verdi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi.

## Cosa NON è verificato

- Suite completa, `test:guardie`, `check:delegato`, build e il browser.
- Gli altri audit, anche quelli del testo (`testoItEn`, `testoItOriginale`, `testoItLib`) con la regola nuova `finesse-in-italiano`.
- L'audit `testoIt` nel solo modo campione: non lanciato a parte (vedi sopra).

## Advisor

Consultato 2 volte.

1. Prima delle eccezioni: ha indicato di correggere i tre casi nei dati (non due) con un test su tutte le descrizioni, di ristringere
   l'eccezione del Bigino al titolo delle carte e di non riscrivere «appropriate» ma capire quale ramo dell'audit la segna.
2. Prima di consegnare (commit già fatto): ha chiesto di controllare il modo campione, di aggiornare i comandi di questo report e di dire
   apertamente al coordinatore che 7 voci su 10 sono chiuse con un'eccezione. Nessun cambio al codice.

## Da ricontrollare nel browser

A 1440 e a 375.

1. **Condizioni.** Scheda con un compagno animale (ranger): sulla carta del compagno «+ Condizione», scegli Prono, poi Confuso, poi
   Invisibile. Atteso in IT: «Sei Impreparato e subisci…», «Sei Impreparato, non consideri…», «Non puoi diventare Osservato mentre…», ogni
   nome una volta sola. In EN i testi restano quelli di prima. Stesso controllo dalla finestra delle condizioni della scheda del PG.
2. **Ladro.** Ladro di 1° con racket Ladro, finestra di classe del Ladro, riquadro «Attacco Furtivo». Atteso IT: «… (Ladro: Des ai danni
   con armi accurate)». EN: «(Thief: Dex to damage with finesse weapons)».
3. **Talenti.** Nel selettore dei talenti cerca «Riposizionamento Fluido» (Guerriero, 2°): «Stai impugnando un'arma accurata o un'asta»,
   anche nel testo che segue. «Scossa del Martello» (archetipo, 14°): «un'arma da mischia non accurata a due mani».
4. **Bigino (nessun cambiamento).** `/gm/monsters`, Bigino, gruppo dei mostri, in IT: i titoli restano «Colpo Reattivo (Reactive
   Strike)», «Senso Vitale (Lifesense)».

## Visto di passaggio

- L'audit del testo completo gira solo a mano: il campione della CI non apre le carte dei mostri del Bigino, quindi un difetto lì non si
  vede in PR.
- `getSneakAttackTooltip` è solo inglese, ma nessuna schermata lo usa (solo i test).

## Decisioni

- **Glosse del Bigino tenute** perché scritte nel glossario. Il motivo originale («il nome che compare nelle schede delle creature») è oggi
  più debole: in italiano le schede delle creature mostrano i nomi italiani. Se si vogliono togliere: `GMCheatSheet.tsx` (riga del titolo),
  il suo test, la riga del glossario e il caso dell'audit.
- **«appropriate» non riscritto**: è italiano corretto, quindi niente «traduzione alla fonte».

## Lezione nuova

- Una parola italiana corretta diventa «inglese» per `testoIt` quando `en.ts` la contiene almeno 3 volte e `it.ts` non abbastanza: prima di
  riscrivere la frase conta le occorrenze nei due dizionari.
