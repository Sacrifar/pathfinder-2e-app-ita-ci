# Revisione PR #784 (claude/fix-audit-c)

Punta `416a7686a`, diff contro `61a3a4644`. Sola lettura del ramo. I comandi sono girati in un worktree staccato nello scratchpad.

## Esito

**Nessun rilievo alto, medio o basso, e nessun cosmetico che richieda un intervento.**
- Le correzioni dei dati stanno in `src/data/i18n/` e in `rogueSneakAttack.ts`: nessun file di `src/data/pf2e/` nel diff.
- L'eccezione del Bigino è stretta: componente `GMCheatSheetContent`, elemento `.gm-cheat-card-name`, testo intero «X (English)». Le sole carte che la soddisfano sono i titoli delle abilità dei mostri in italiano.
- Le glosse che copre per la regola `glossario` sono esattamente le 6 dichiarate.

## Comandi (uno alla volta, `maxForks=2`)

| Comando | Risultato |
|---|---|
| `conditionDescriptionsIt`, `glossarioVietati`, `rogueRacketVista`, `rogueSneakAttack` | 4 file, 97 test verdi |
| `testoIt.audit.test.ts` (campione, config audit) | 10 verdi, 3 saltati (quelli del completo), 51 s. Il caso `bigino-nome-tra-parentesi` non viene usato dal campione, che non apre il Bigino |
| Sonda mia: i 53 titoli del glossario dei mostri, scritti come in `MonsterAbilityCard`, passati a `scanText` | 52 nella forma «X (English)»; rilievi `glossario` solo su At-Will Spells, Constant Spells, Lifesense, Reactive Strike, Retributive Strike, Tremorsense (= le 6). Nessun rilievo `glossario` sul solo nome italiano |

Non eseguiti: `testoIt` completo (`AUDIT_FULL=1`; il delegato lo dichiara verde), `testoItEn`/`testoItOriginale` con la regola nuova, suite completa, guardie, tsc, build.

## Alte
Nessuna.

## Medie
Nessuna.

## Basse
Nessuna.

## Cosmetiche
Nessuna.

## Schede provate (reggono, una riga ciascuna)

- **Eccezione del Bigino.** Anche le carte delle azioni di combattimento (`CombatCard`) usano `.gm-cheat-card-name`, ma nessun `gmCheat.combat.action.*.name` di `it.ts` ha parentesi: la regex non le prende.
- **Bigino in EN.** Il titolo è il solo nome (`itName === entry.name`, senza parentesi): nessuna copertura.
- **Parte italiana del titolo.** L'eccezione toglie la regola `glossario` anche lì. Sonda: nessun nome italiano dei mostri ha rilievi, e `glossarioVietati.test.ts` scansiona i valori di `it.ts` (test «anche nel dizionario it.ts»): il controllo resta alla fonte.
- **Altri componenti.** Fuori da `GMCheatSheetContent`, o fuori dal titolo della carta (corpo, note, testo completo), le glosse restano segnate: `casoCopre` richiede il componente, `element.matches(selettore)` e la regex.
- **Prono, Confuso, Invisibile.** Il `@UUID` senza etichetta disegna già il nome: «Sei Impreparato e subisci», «Sei Impreparato, non consideri», «diventare Osservato mentre» (test nuovo, sulle descrizioni come le mostra `cleanDescriptionForDisplay`). Il test su tutte le descrizioni non trova altri nomi doppi. Testi EN non toccati.
- **«finesse».** Dopo la PR non resta più in nessuna chiave italiana di `src/data/i18n/**` né in `it.ts`; le 18 occorrenze rimaste sono tutte in chiavi `en`. Nei moduli `.ts` restano solo id di tratto e commenti.
- **Regola `finesse-in-italiano`.** Non scatta su «non-finesse» né su «finesse weapons» (test del delegato). La guardia `glossarioVietati` è verde, quindi nessun testo italiano esistente la viola.
- **Omografa «appropriate».** Pesa solo quando la parola sta in un testo più lungo; da sola resta un difetto (`text !== w`). È italiano corretto («qualità soprannaturali appropriate»).
- **Coerenza col glossario.** `GLOSSARIO-IT.md`: «accurata / accurato» per finesse, coerente con `TRAIT_IT` e con la regola esistente `finezza`.

## Confronto col report del delegato (`docs/report/fix-audit-c.md`)

- Quello che dichiara, il codice lo fa: tre descrizioni, due talenti (`Bm8votckjbge54bl`, `CR9NcAIPTT4oWSEy`), una stringa del Ladro, regola nuova, omografa, eccezione ristretta.
- «7 voci su 10 chiuse con un'eccezione»: confermato. La sonda mostra che l'eccezione non copre altre glosse.
- Il report dice che il campione non apre il Bigino: confermato (`casiUsati` del campione senza il caso). Un difetto nuovo nei titoli si vedrebbe solo nel giro completo, ma `glossarioVietati` continua a controllare la parte italiana.
- Non detto nel report: niente da aggiungere.
