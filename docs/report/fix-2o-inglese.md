# Lotto 2O «inglese: persistente e riferimenti» (ondata 2, giro 3)

## Esito
T27 e T04 corretti, tutte le chiavi del lotto tolte, controlli verdi. Branch `claude/fix-2o-inglese` da `origin/lavoro/migliorie-6` `46b8a0b72`.

## File e comportamento
- `utils/pf2eAnnotationParser.ts` (`parseDamageAnnotation`): in inglese un danno persistente si scrive «1d6 persistent fire», qualunque sia l'ordine nei dati (`[persistent,fire]` e `[fire,persistent]`). **Le due strade** (dettaglio col parser, carta col loader `cleanDamageReferences`) chiamano questa funzione: la correzione è una sola e i test le provano entrambe. In `pf2e-loader.ts` cambia solo un commento che citava la vecchia forma. Il ramo italiano è invariato (`italianPersistentDamage` ricompone i tipi con «, »).
- `utils/wizardArcaneSchool.ts` (**fuori dai file indicati**, avvisato il coordinatore): causa di T04. La descrizione inglese delle scuole arcane toglieva solo gli `@UUID` con etichetta; ora passa dal parser delle annotazioni (School of Unified Magical Theory).
- `utils/summonTexts.ts` (**fuori dai file indicati**, avvisato): le traduzioni dei testi di creature hanno per chiave il testo inglese reso, che ora cambia. `normalizeSummonText` fa valere «persistent, fire» e «fire, persistent» come «persistent fire»: i JSON dei lotti non cambiano e le creature GM salvate prima trovano ancora l'italiano.
- `data/weaponRunes.ts` (**fuori dai file indicati**; avviso al coordinatore messo in coda, nessuna risposta ricevuta: vedi «Decisioni richieste»): la descrizione inglese scritta a mano della runa Demolishing mostrava «1d6[persistent,force]» grezzo (non passa né dal parser né dal loader); ora «1d6 persistent force damage». Trovato da `testoItEn` completo (`persistente-virgola|schermo`, WeaponOptionsModal); nel modo campione non compare. `descriptionIt` invariata.
- `docs/MAPPA-APP.md` 2.11: una riga sulle chiavi dei testi delle creature.

## Chiavi: prima → dopo
`testoItEn.known.ts`, 9 righe tolte a mano:

| chiave | prima (completo / campione) → dopo |
|---|---|
| `persistente-virgola\|dati: armature` | 5 / 5 → tolta |
| `persistente-virgola\|dati: armi` | 36 / 36 → tolta |
| `persistente-virgola\|dati: azioni` | 6 / 6 → tolta |
| `persistente-virgola\|dati: equipaggiamento` | 82 / 82 → tolta |
| `persistente-virgola\|dati: incantesimi` | 58 / 58 → tolta |
| `persistente-virgola\|dati: scudi` | 6 / 6 → tolta |
| `persistente-virgola\|dati: talenti` | 47 / 47 → tolta |
| `persistente-virgola\|schermo` | 5 / 0 → tolta |
| `grezzo\|You eschew the idea…` (`@UUID`) | 1 / 1 → tolta |

`KNOWN_CASES_EN` deriva dalle righe.

**Altra modifica sotto `src/audit`:** `testoItEn.audit.test.ts`, prova «un caso in più o in meno»: prendeva dall'elenco vero una riga con più di un caso nel campione, che ora non c'è. Usa una riga finta (parametro nuovo di `cambiate`).

## Test visti rossi prima del fix
`src/utils/lotto2oInglese.test.ts`:
- › T27, danno persistente: carta (loader) e descrizione (parser) › «in inglese si scrive…», «vale anche in un'annotazione con più danni»
- › T27, formula senza testo attorno
- › T27, testi delle creature › le due prove (la seconda, ordine inverso, vista rossa dopo che `summonTexts.orphans` aveva trovato la chiave orfana di Olobigonde)
- › T04 › le due prove
- › T27, testi scritti a mano delle rune › «Demolishing dice “persistent force”…»

## Comandi eseguiti
Uno alla volta, `maxForks=2`, dopo aver aspettato che sul PC non girassero altri vitest, tsc, build o `scripts/qa` (per i pesanti).

| comando | esito |
|---|---|
| 46 file di test di parser, testi creature, scuole, `monsterAdjustments` | 792 verdi e 1 vecchia prova rossa, riscritta; poi parser + lotto 148 verdi |
| isolati: `summonTexts.orphans`, `bestiaryTexts.orphans`, `foundryCreatureToGMMonster`, `gameDataModuleScan` | 4 file, 32 verdi |
| `lotto2oInglese.test.ts` + `weaponRunes.test.ts` (codice finale) | 57 verdi |
| `AUDIT_FULL=1` `testoIt` + `testoItEn` + `testoItLib` | `testoIt` e `testoItLib` verdi (1 saltato); `testoItEn` 1 rosso (la runa Demolishing) |
| `AUDIT_FULL=1` `testoItEn` dopo la correzione della runa | 8/8 verdi (712 s) |
| test:guardie: esito | **tutto verde in 203 s** (63 + 12 + 1 file) |
| `npm run audit:effects` | 64 file, 693 verdi, 5 saltati (605 s); nessun file riscritto |
| ESLint sui file di codice toccati | pulito |
| `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6` | **VERDE** (compresi `tsc -b` 0 errori, ESLint, test dei file cambiati) |

Dopo la correzione della runa non è ripetuto `testoIt`: la sola modifica di codice è una frase inglese. Dopo `check:delegato` cambiano solo un commento di `pf2e-loader.ts` e questo report.

La base si è spostata di un commit solo di documentazione (`1fac3bfed`, `docs/HANDOFF.md`): unione senza conflitti, niente rebase.

## Advisor
- Prima del codice: un solo punto di correzione per le due strade, ramo italiano intatto, chiavi dei testi creature con i test orfani, riga finta nella prova dell'audit, causa di T04, regex di `monsterAdjustments`, giro completo per le chiavi «schermo».
- Dopo i commit: cercare in tutto il codice altri testi a mano nella vecchia forma e lettori dell'inglese che si aspettino la virgola. Fatto (`git grep` fuori da dati Foundry, `i18n/`, audit e test): nessun altro testo e nessun lettore; quelli che cercano «persistent <tipo>» (`persistentDamageBonus`, `monsterTextIt`, `spellText`) leggono la forma nuova. Trovato solo il commento del loader.

## Checklist
1. Test rosso prima del fix: sì (elenco sopra; le prove sul formato italiano sono di blocco, verdi anche prima).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo; l'italiano è invariato.
3. Nomi inglesi nell'interfaccia italiana: n.a.; l'italiano è invariato e le creature salvate trovano ancora la traduzione (test).
4. Slug e `_id`: n.a., nessun rilevatore o registro toccato.
5. Livello: n.a., solo testo.
6. Righe inerti nel pannello situazionale: n.a., pannello non toccato.
7. Dati calcolati nell'inventario: n.a., niente di nuovo salvato.
8. Desktop e mobile: sì per il codice (funzioni condivise, nessun componente toccato); da guardare nel browser a 1440 e 375.
9. Doppia applicazione: n.a., nessun effetto numerico; la normalizzazione delle chiavi applicata due volte dà lo stesso risultato per costruzione.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., cambia la forma del testo, non la regola.
12. Advisor: sì, prima di scrivere codice e dopo i commit.
13. Estensione ad altri oggetti: n.a.; la correzione vale per ogni annotazione da un solo punto, la runa è l'unico testo a mano segnalato per il persistente.
14. Test di tutta l'area: sì (tabella sopra).
15. Tutte le strade dello stesso dato: sì: carta (loader) e dettaglio (parser) provate; `italianPersistentDamage` (ramo IT invariato); `monsterAdjustments` (la sua regex ora riconosce «persistent fire damage» e lo restituisce invariato); chiavi dei testi creature; descrizione della runa (lettore: `WeaponOptionsModal`).
16. Collisioni e doppioni: sì: «nessun testo inglese compare in due lotti» (`summonTexts.test.ts`) e il confronto bestiario/evocati (`bestiaryTexts.orphans`) verdi con la nuova normalizzazione.

Le prove «il formato italiano non cambia» (carta e descrizione) erano verdi prima e restano verdi.

Vecchie prove riscritte perché fissavano la virgola inglese: due in `pf2eAnnotationParser.test.ts` (Acid Splash; «in inglese si scrive “persistent fire”»).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375 px, in inglese:
- Sfoglia, un incantesimo e una bomba con danno persistente: carta e dettaglio dicono «persistent <tipo>».
- Mago, scheda delle scuole: School of Unified Magical Theory senza `@UUID`.

In italiano: sessione GM, una creatura con capacità a danno persistente (per esempio Olobigonde, Decomposing Toxin) mostra il testo italiano, anche se salvata prima della modifica.

## Non verificato
- Nessuna prova nel browser. `lingua-layout-noti.json` e `flussi-noti.json` non toccati (nessuna voce con la virgola).
- Suite principale completa, `test:isolated` completa e build: non eseguite (toccano alla CI / al coordinatore).

## Decisioni richieste
- Confermare la frase cambiata in `data/weaponRunes.ts` (file fuori dal brief) e che nessun altro lotto lo tocchi.
- Nessun termine italiano nuovo.

## Candidato hook
`cd <cartella> 2>/dev/null; <comando>` sposta la cartella della sessione (lezione già nota; l'hook ferma solo `cd x && cmd`) → usare percorsi assoluti o una subshell.

## Follow-up (non toccati)
- `data/weaponRunes.ts`, righe 855 e 870: altre due descrizioni inglesi con annotazione grezza (`1d6[mental]`, `2d6[mental]`); non sono danni persistenti.
