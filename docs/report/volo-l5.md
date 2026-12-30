# Volo, Lotto 5: volo attivato senza regole

Esito: fatto, 10/10 test del file verdi (6 nuovi), `check:delegato -- --base lavoro/k16-3b` VERDE.

## File
- `src/data/featSupplementRules.ts` (spunte `self:effect:<slug>`, regole `BaseSpeed fly` / `FlatModifier fly-speed`):
  - Fly on Shadowed Wings: aggiunto `BaseSpeed fly = terra` accanto alla resistenza precisione già presente (stessa spunta).
  - Rise Up! (archetipo Rose Warden, non Rebel): `fly max(20, terra)`, spunta `self:effect:rise-up`. Valgono solo i benefici del PG; i due alleati non sono sulla scheda.
  - Klingegeist: `fly 30`, spunta `self:effect:klingegeist`.
  - Sanguine Evasion: `fly = terra`, spunta `self:effect:sanguine-evasion` (il resto di Vapor Form non è modellato).
  - Unlimited Ghost Flight: `FlatModifier fly-speed` stato +10, spunta `self:effect:unlimited-ghost-flight` (il volo base viene da Ghost Dedication, `fly = terra`).
- `src/utils/kineticistFlightSupplements.test.ts`: 6 test nuovi («Volo attivato da spunta (Lotto 5)»).

## Voce saltata
- **Ghost Flight (8)**: toglie solo il limite di altezza («a few inches above the ground») del volo che Ghost Dedication già dà; nessuna Velocità da aggiungere. Il test verifica che non compaia una spunta e che il volo resti = terra.

Descrizioni JSON lette per intero per tutte e 6 le voci.

## Comandi
- `npx vitest run src/utils/kineticistFlightSupplements.test.ts` → 10/10.
- `npm run check:delegato -- --base lavoro/k16-3b` → VERDE.

## Prove
Per ogni voce: volo assente a spunta spenta, spunta elencata da `collectSituationalEffects`, fly atteso a spunta accesa (shadowed wings = terra + resistenza precisione 10 a L10; Rise Up! = max(20, terra); Klingegeist 30; Sanguine Evasion = terra; Unlimited Ghost Flight = terra + 10; spenta torna a terra).

## Non verificato
- Suite completa e browser. Nessuna chiave i18n aggiunta (le spunte `self:effect:*` si etichettano da sole; non ho controllato come appare in italiano il nome «rise-up»/«klingegeist»).
- Durata (1 min / 10 min / «fino a fine turno») non modellata: spunta manuale.
- Ghost Dedication con un PG non-fantasma (prerequisiti non controllati dal test).

## Da ricontrollare nel browser
- Pannello situazionale: le 5 spunte compaiono con il talento, con etichetta leggibile in IT; accese, la Velocità in TopBar mostra il volo (anche l'«+10» di Unlimited Ghost Flight).

Lezione nuova: nessuna.
Candidato hook: nessuno.
Candidato strumento: nessuno.
