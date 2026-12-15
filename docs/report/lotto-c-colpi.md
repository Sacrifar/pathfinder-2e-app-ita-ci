# Lotto C4: specializzazione critica e regole dei Colpi da talenti e oggetti

Branch `lavoro/lotto-c4-colpi` (da `origin/main` 9645b0bd4), nessun push. Strumento di conteggio: `node scripts/rule-coverage-summary.mjs` (sola lettura, legge `audit-out/rule-coverage.json` prodotto da `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts`).

## 1. Riconteggio (2026-11-21, prima delle modifiche)

| Tipo | Occorrenze | Lette/dedicate | NON coperte |
|---|---:|---|---:|
| CriticalSpecialization | 101 | 32 dedicate | 69 (60 talenti, 8 oggetti, 1 background) |
| AdjustStrike | 103 | 15 dedicate, 3 non lette | 85 (materiali 33, tratti 20, rune 15, tratti dell'arma 9, gittata 8) |
| AdjustModifier | 252 | 81 dedicate, 7 non lette | 164 |

Diffusione. Specializzazione critica: quasi tutti i talenti di familiarità con le armi delle ascendenze (29), Archer/Mauler/Crossbow Infiltrator/Undersea Privateer Dedication, Aristocratic Arms (8 casate), Brawling Focus, Monastic Weaponry. AdjustStrike: sparso (nessun talento ne ha più di tre); la gittata (8) è già a mano ed è sorvegliata dall'audit `rangeRules`. AdjustModifier: CA 26 (21 talenti), Sopravvivenza 20 (tutti bussole, oggetti), TS 14, danno dei Colpi 11, tiro per colpire 8, abilità; ogni regola aggiusta un altro modificatore per slug.

Già gestite a mano ma contate come non coperte (sovrastima segnalata nel documento originale): in `strike-damage` Guard's Fury, Undead Slayer, Advantageous Assault, Fearsome Brute, United Assault; in `strike-attack-roll` Distant Archer, Sniper's Aim, Triple Shot (grep nel codice); Triangulate e Far Throw (`range-penalty`). Non gestite: Expert Backstabber (il tratto `backstabber` non è modellato: manca il danno di precisione contro un bersaglio impreparato) e Kaiju Defense Oath (upgrade a +6 di un bonus che la scheda non ha).

## 2. Specializzazione critica concessa (commit a856b0e6b)

Nuovo `src/utils/grantedCritSpec.ts`: legge le regole `CriticalSpecialization` di talenti, patrimoni, background e ascendenze attivi (`getActiveRules`) e le valuta contro l'arma del Colpo con una valutazione a tre stati: tratti, base, gruppo, categoria dell'arma (`weaponPredicateFilter`), più `gte self:level` e `gte item:proficiency:rank`. Concede solo su `pass`: un atomo non decidibile (arma scelta, `item:id`, tag, casata) non concede mai e non cancella le alternative decidibili (Tengu e Oni concedono le armi per base). `strikeData.getStrikeLine` mostra il testo dell'effetto del gruppo e «attiva» (`critSpecEffect`, `critSpecEnabled`) senza spunta; la spunta manuale resta per ciò che non si deduce.

Prova (`grantedCritSpec.test.ts`, 9 test): Dwarven Weapon Familiarity dà il martello da guerra dal 5° livello (non al 4°, non la spada lunga); Archer Dedication: arco per un Guerriero esperto sì, per un Mago no, spada lunga no; Garuda's Squall: ogni arco; Tengu 5° con katana sì, Oni 5° con nodachi sì, al 4° no; Samsaran e `item:id` non risolti non concedono; artiglio concesso (Slag May) con My Claws are Daggers al 5° sì, senza no; la riga del Colpo è attiva solo col talento.

Promemoria o numero: è un **promemoria** (testo dell'effetto del gruppo sulla riga del Colpo). Nessun calcolo cambia: oggi neppure la spunta manuale tocca il tiro (il campo `criticalSpecialization` è letto solo da `strikeData` per la visualizzazione); gli effetti numerici del Ladro (`rogueSneakAttack`) restano com'erano. Il calcolo del critico (fattore) non è toccato.

Copertura K16: CriticalSpecialization non coperte 69 → 33.

## 3. AdjustStrike (commit f328bb8bf)

- **Tratti sempre attivi** (`strikeTraitToggles.ts`, `PASSIVE_STRIKE_TRAITS` e `getPassiveStrikeTraits`, usati da `applyStrikeTraitToggles` e quindi da `getStrikeTraits`): Celestial Strikes (Nephilim 13: magico + santo), Fiendish Strikes (13: magico + empio), Quietus Strikes (Duskwalker 9: magico). Test `strikePassiveTraits.test.ts` (4): dal livello del talento in su, su arma da mischia e da tiro, niente doppioni. Il danno extra di Quietus Strikes (vuoto/vitalità) è un'altra regola, non toccata.
- **Materiali dei Colpi concessi** (`grantedStrikeAlterations.ts`, passo 5): oltre al caso `item:id:{item|id}` già letto (Sterling Dynamo), una regola `AdjustStrike` `materials` add la cui `definition` nomina il Colpo (`item:slug:`, `item:base:`, tag della sorgente) lo applica. Test `grantedStrikeMaterials.test.ts` (3): Slag May → artiglio di ferro freddo; Ore Fists → ferro freddo e argento; Adamantine Fists → adamantio sul `stonestrike`; nessun altro Colpo ne prende. **Non provato**: `item:base:` col morso reale di House Drake (stesso codice, nessun test con quel Colpo reale).

Copertura K16: AdjustStrike non coperte 82 → 65 (il rilevatore conta coperti gittata, i tre tratti, i materiali con `definition` su slug/base e Sterling Dynamo; l'equipaggiamento con `item:slug` è contato coperto per la stessa regola ma non provato).

## 4. AdjustModifier: non implementato (motivo)

Ogni voce aggiusta un modificatore diverso per slug (upgrade, moltiplicazione, soppressione) e quasi tutte dipendono da una spunta, dal bersaglio o da un modificatore che la scheda non ha. Dei più diffusi (CA 26, Sopravvivenza 20, TS 14, danno dei Colpi 11) nessuno è «generico»: le bussole (20) sono oggetti che aggiustano il bonus di un altro oggetto; la CA riguarda scudi e armature specifici. Un lettore generico serve solo se prima i modificatori bersaglio hanno uno slug stabile nel ricalcolo (`recalcModifiers.ts`): lavoro a parte.

## 5. Cosa resta e decisioni per l'utente

- **Specializzazione critica**: 33 occorrenze alla spunta manuale: scelte (Signature Weapon, Samsaran: servirebbe leggere la scelta del talento), casata (Aristocratic Arms), tag (Hunter's Fangs), oggetti (Drake Rifle, Sun Sling: `item:id` dell'oggetto stesso), Lavasoul (danno persistente extra).
- **Backstabber**: il tratto non produce il danno di precisione contro il bersaglio impreparato; è il prerequisito per Expert Backstabber (raddoppia). Decisione richiesta: modellarlo come spunta sulla riga del Colpo (come gli altri effetti del bersaglio)?
- **Promemoria vs numero** della specializzazione critica: per ora testo; un effetto numerico (es. +1 dado per alcuni gruppi) richiederebbe una spunta «colpo critico» sul tiro, dove un'altra sessione sta cambiando il fattore del critico: da fare dopo il suo merge.
- Ghost touch (15 rune di proprietà) e tratti `weapon-traits` (9) hanno quasi sempre il bersaglio (`target:trait:incorporeal`) nel predicato: la scheda non ha il bersaglio, quindi restano testo.
