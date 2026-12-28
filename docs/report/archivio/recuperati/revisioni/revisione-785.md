# Revisione PR #785 (claude/fix-audit-a)

Punta `008344204`, diff contro `61a3a4644`. Sola lettura del ramo. I comandi sono girati in un worktree staccato nello scratchpad.

## Esito

**Nessun rilievo.** L'audit non è stato solo ammorbidito:
- le quattro Dedizioni danno davvero l'effetto, e i casi nuovi più quelli già presenti lo provano su scheda ricalcolata, scelta dal piano compresa;
- le tre EXCEPTIONS d'iniziativa coprono tre chiavi esatte, e nessuna delle tre fonti dà un bonus all'iniziativa con Percezione: JSON, description e test lo confermano.

## Comandi (uno alla volta, `maxForks=2`)

| Comando | Risultato |
|---|---|
| `dedizioniLoreFisse`, `initiativeStatistic` | 2 file, 188 test verdi |
| `sceltaTalenti.audit.test.ts` (modo normale) | 7 verdi, 1 saltato, 81 s |
| `backgroundHeritage.audit.test.ts` + `backgroundHeritageParte2.audit.test.ts` (modo normale) | 8/8 verdi, la parte 2 in 173 s. Il delegato non le aveva lanciate |

Non eseguiti: i giri `AUDIT_FULL=1`. La copertura C20 gira solo nel completo; il delegato lo dichiara verde (8/8 e 7/7). Non eseguiti nemmeno `sceltaTalentiSelettore`, suite, guardie, tsc e build.

## Alte
Nessuna.

## Medie
Nessuna.

## Basse
Nessuna.

## Cosmetiche
Nessuna.

## Schede provate (reggono, una riga ciascuna)

**Le quattro Dedizioni** (JSON: ChoiceSet `skill` più ActiveEffectLike `{item|…skill}.rank` = 1; description «trained in your choice of X or Y…; if already trained, expert»; in `featSkillGrants.ts:106-110` `up('@ownSkill')`):

- Senza scelta, con la scelta della seconda opzione e con la prima su un'abilità già addestrata:
  - senza scelta nessuna delle due abilità sale; con la seconda opzione sale solo quella (test nuovi, 4 casi, scelta fatta con `getFeatPlanChoices(...).select`);
  - prima opzione: addestrato da zero, esperto se lo era già (`UPGRADES`, righe 101, 111, 113 e 121, già presenti).
- Doppio conteggio regola più concessione (addestrato dalla regola, poi esperto dalla concessione): escluso, perché «da zero = 1» è verde per tutte e quattro.
- Lore fisse (Mzali, Espionage tramite Lore Aggiuntiva, Magic Warrior, Warfare): coperte da `LORES`.

**Le tre EXCEPTIONS d'iniziativa:**

- Ant Kholo: `FlatModifier` initiative con predicato `deception`. Kanchil: selettore deception con `or[…, "initiative"]`. Escaped from Time: initiative con `check:statistic:base:occultism`, +2. Le description dicono «when you roll Deception/Occultism for initiative». Nessuna dà un bonus con Percezione.
- `initiativeStatistic.test.ts` prova `[Inganno 1, Percezione 0, Furtività 0, nessuna spunta]` per Ant Kholo e Kanchil, `[Occultismo 2, Percezione 0, Furtività 0]` per Escaped from Time, il livello e il «non si sommano».
- Le parti del Mentire e di Percepire Intenzioni (Ant Kholo, Kanchil) restano spunte sulla prova: test alle righe 78 e 93.
- Le chiavi sono esatte (`heritage:kanchil:regola:FlatModifier(initiative)` ecc.); le altre regole delle stesse fonti, come `FlatModifier(deception)` di Ant Kholo, restano controllate. Il campione le prende comunque (`normalSample` con le chiavi elencate) e il giro è verde.
- Una regressione del bonus con Inganno/Occultismo non la vedrebbe l'audit ma il test qui sopra. Il rimedio duraturo è il «Candidato strumento» del delegato (`numbers` con `initiative-<statistica>`).

## Confronto col report del delegato (`docs/report/fix-audit-a.md`)

- Quello che dichiara, il diff lo fa: tre file, nessun codice dell'app.
- «Parte 2 e modo normale non verificati»: ora verificati, verdi.
- Il report dice «151 → 147 provati»: non ricontato, ma il diff toglie esattamente 4 nomi.
- Deviazione dichiarata (checkout staccati nel suo worktree): niente nel diff ne porta traccia.
