# Lotto D1: regole AdjustStrike non coperte (65 → 16)

## Esito
Fatto (restano 16 occorrenze non leggibili, elencate sotto). Branch `claude/lotto-d1-adjust-strike-1ab8db`, PR in bozza [#141](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/141) verso `lavoro/migliorie-6`. Conteggio K16 `AdjustStrike`: **65 → 16**; non coperte totali nei tipi parziali 892 → 843. Commit: 7a1fafd4e (lotto), 24ae10fb9 (prima revisione), 7888e6c46 (seconda revisione); b15b33c30 (terza revisione: slug dei Colpi dalla stessa fonte del pannello armi, test Megaton su tutte le liste); la quarta (posizione attiva: riga solo con la divinità del pugno, e i Colpi della posizione ora prendono le regole, prima ne erano esclusi) è nel commit successivo. La CI è bloccata dalla fatturazione GitHub (job non avviato), la rilancia il coordinatore.

## Unione con `lavoro/migliorie-6` (dopo #139 e #140)
Merge (non rebase) di `origin/lavoro/migliorie-6`; conflitti in due file, risolti tenendo entrambi i lotti:
- `src/utils/weaponPredicateFilter.ts`: `PredicateWeapon` ha tutti i campi, quelli di D3 (`id`, `tags`) e i miei (`magical`, `deityFavored`); i due insiemi di atomi non si toccano.
- `docs/report/copertura-regole.md`: la riga `CriticalSpecialization` è quella di D3 (11 non coperte), la riga `AdjustStrike` è la mia (16); tolte le due righe vecchie in conflitto.
Gli altri file (pf2e-loader, situationalEffects, strikeData, ruleCoverage) si sono uniti da soli. Dopo l'unione: test di `weaponPredicateFilter`, `grantedCritSpec`, `strikeRuleProperties`, `checkRollDegree`, `situationalEffects` (113 test) verdi, `tsc -b` pulito.

## File e comportamento
- [strikePropertyRules.ts](../../src/utils/strikePropertyRules.ts) (nuovo, foglia): riconosce gli `AdjustStrike` `add` di tratto / materiale / runa; `strikePropertyNotRead` dà il motivo per cui una regola non si legge (lo stesso test usano lettore, pannello e rilevatore K16); `strikeRuneId` (`ghost-touch` → `ghostTouch`). Fonti lette altrove o escluse (`READ_ELSEWHERE_SLUGS`): Sanctified Soul, Aura of Faith, Megaton Strike (il suo `unstable` è già la spunta «Megaton Strike, unstable function» dell'Inventore).
- [grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts): `strikeRuleProperties` / `applyStrikeRuleProperties` sostituiscono il vecchio passo «materiali» di `alterStrike`. Una regola vale per un Colpo se è del proprio oggetto (`item:id:{item|id}` / `{item|_id}`) o se le altre atomi di `definition` valgono per il Colpo, e il predicato è deciso dalla scheda. Scelte non fatte (`{item|flags…}`) saltate. Contesto `StrikeRuleContext`: `magical` (runa incisa) e `deityFavoredIds` (armi predilette della divinità). Risultato: `traits`, `materials` e `ruleRunes` sul `LoadedWeapon` ([pf2e-loader.ts](../../src/data/pf2e-loader.ts)).
- [strikeData.ts](../../src/utils/strikeData.ts): `getEquippedStrikeItems` applica le regole a ogni Colpo; la runa è un'etichetta della riga (non nel nome); carta e finestra dadi leggono lo stesso `weaponData`.
- [weaponPredicateFilter.ts](../../src/utils/weaponPredicateFilter.ts): `item:magical` (Ghost Hunter, Spirit Coffin) e `item:deity-favored` (Shadow of Death, Divine Rebuttal: solo l'arma prediletta della divinità scelta; senza divinità nessun Colpo).
- [situationalEffects.ts](../../src/utils/situationalEffects.ts) + [SituationalEffectsPanel.tsx](../../src/components/desktop/SituationalEffectsPanel.tsx): `AdjustStrike` entra tra le regole del pannello. Quelle che aspettano il bersaglio o un'azione sono **conferme manuali**: confermata, la regola perde il predicato e il Colpo prende il badge. Le regole di una fonte con lo stesso predicato hanno una sola chiave (`manualRuleKey` ignora il valore per `AdjustStrike`) e una sola riga con tutto ciò che danno (`strikeProperties`). Nessuna riga se la regola non può cambiare un Colpo: senza predicato o decisa dalla scheda, escluse, o con `item:deity-favored` senza divinità o senza un'arma prediletta impugnata.
- [errataSystem.ts](../../src/data/errataSystem.ts): Sister of the Golden Erinys Dedication: «Se sei empio…», il Foundry non ha predicato; aggiunto `self:trait:unholy`.
- Rilevatore K16 [ruleCoverage.ts](../../src/audit/ruleCoverage.ts) + [ruleCoverage.json](../../src/audit/ruleCoverage.json) (nota): usa gli stessi test del lettore.
- i18n: chiavi `situational.kind.strike-property` e `situational.strikeProperty.trait|material|rune` in en/it.

Forme coperte (49 regole): materiali del proprio oggetto (bombe Nail/Silverscrap/Silversoul, Chalice of Justice, Serithtial), passive di talenti (Ghost Dedication, Sacred Armaments, Sister of the Golden Erinys), oggetti addosso (Aeon Stone Pearlescent Pyramid, Moonsilver Necklace), Colpi concessi (Seedpod manipulate, Iruxi Spirit Strike per slug/tag), scelte già fatte (Metal-veined Strikes, Precious Alloys, Counterclockwork Focus), conferme manuali sul bersaglio o su un'azione (Ghost Hunter, Spirit Coffin, Ghost Eater, Greenwatcher, Between the Scales, Shadow of Death, Fiend Worshipper, Angel of Death, Mantis Embrace, Chaplain's Cudgel, Four-Ways Dogslicer, Hunter's Anthem, Starshot Arrow, Spiritual Strike, Palatine Enchantment, Fiendish Brand, Ivy Playhouse Strike, Divine Rebuttal, Illimitable Finisher).

## Le 16 non coperte (non leggibili; `ruleCoverage.json` ignora per tipo, non per occorrenza)
- Megaton Strike (`unstable` è già la spunta dell'Inventore: leggerlo darebbe il tratto a ogni Colpo).
- Signature Weapon ×3 (arma scelta a tavola), Elemental Spark (Colpo dello Sprite con scelta dell'elemento).
- Shield Augmentation ×2 (tratti scelti sull'oggetto, `item:group:shield`).
- Pristine Weapon ×2 (`item:tag:verdant-weapon`: nessuna fonte che marchi l'arma).
- Sanctified Soul (già letto da `championSanctification`).
- Aura of Faith ×2 (l'aura dà il tratto ai Colpi altrui).
- Munizioni ×4: Awakened Adamantine/Cold Iron/Silver Shot, Ghost Ammunition (la scheda non modella il carico).

## Comandi eseguiti (locale)
- `npm run generate:pf2e-data`: ok.
- `npx vitest run src/utils/strikeRuleProperties.test.ts`: 23 test verdi (include Shadow of Death con e senza divinità, Megaton con i suoi interruttori accesi e controllo di tutte le liste, Moonsilver non investita, nessuna riga per Ghost Dedication / Aeon Stone / Sister).
- Test vicini (18 file, 194 test: grantedStrike*, grantedUnarmedStrikes*, situational*, weaponPredicateFilter, sf2ColpiStirpe, sf2FeverishEnzymes, i18n…) e `situationalToggleCoverage.audit.test.ts` (10): verdi.
- Audit `ruleCoverage` e `rangeRules` (config audit): verdi; AdjustStrike 65 → 16.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori.
- I test DOM `.tsx` non girano qui (manca `happy-dom`): li copre la CI.

## Da ricontrollare nel browser
- Ghost Dedication (livello 2): sul pugno e sulle armi impugnate l'etichetta «Tocco Spettrale» / «Ghost Touch».
- Ghost Hunter (livello 1) con un'arma impugnata: nel pannello situazionale UNA riga di conferma («ottengono: runa Tocco Spettrale, tratto magical»); spuntata, il Colpo mostra tratto o runa; tolta la spunta sparisce.
- Shadow of Death con divinità e arma prediletta impugnata: una riga; senza divinità nessuna.
- Bomba Silverscrap impugnata: etichetta del materiale.
- Leggibilità del testo italiano delle conferme.

## Non verificato
- Suite completa, `test:isolated`, build, audit completo e DOM `.tsx` (CI, ora bloccata dalla fatturazione). Nessun browser.
- Le conferme valgono per tutti i Colpi che rispettano la `definition`, non per una singola arma.
- Tratto e runa non cambiano da soli danni o tiri: sono etichette del Colpo; i tratti che la scheda già legge (backstabber, `death`) passano da `weaponData.traits`.

## Decisioni richieste
Nessun termine nuovo. Le frasi d'interfaccia («I Colpi che rispettano la regola ottengono: …», «tratto/materiale/runa X») vanno rilette.

## Advisor
1 consultazione: ha spostato il lavoro dalle spunte-nota sul tiro alle conferme manuali del pannello (il Colpo cambia davvero) e ha chiesto rilevatore = lettore e test su `getStrikeLine`/`getEquippedStrikeItems`.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: `ruleCoverage.json` scarta per tipo e non per occorrenza → un campo `ignoredForms` per forma darebbe un posto per le 16 residue con il motivo.
