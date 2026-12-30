# Report SF-termini: «Retaggio» e «aumento di caratteristica»

Branch `lavoro/sf-termini` (da `lavoro/seguiti-finali`). Regola (GLOSSARIO-IT): Heritage = «Retaggio», (attribute) boost = «aumento di caratteristica».

## Cosa è cambiato

**`src/i18n/it.ts`**
- Heritage → retaggio: `choice.heritageChoices(+desc)`, `choice.heritageSkill`, `builder.chooseHeritageSpell/Tradition/Feat`, `builder.noHeritageSpells/Feats` (accordi di genere inclusi: «questo retaggio»).
- Boost → aumento: `builder.abilityBoosts`, `ui.abilityBoosts`, `builder.abilityBoost`, `builder.levelUpBoosts`, `builder.zodiacSignDescription`, `builder.backgroundBoosts` («Aumenti di caratteristica del background»), `builder.chooseBoost/chooseFreeBoost`, `browser.freeBoost/oneBoost`, `customPackUi.boosts`, `customOriginUi.freeBoosts/fixedBoosts/bgBoosts` (qui anche «retroscena» → «background», come da glossario).
- `abilityBoostModal.notSelected`: «attributo» → «caratteristica».
- Lasciati: `alchemist.boost` (EN «Boost:» è il potenziamento del mutageno, non un aumento di caratteristica), `champion.enhancements`, `damage.buffs`, Potenziamento Offensivo, `choice.abpSkill` (potency), «incremento di gittata», «Incrementi di abilità» (skill increase), `customSlots.*` (EN «Ability increases», punti diretti al modificatore, non un boost).

**`src/i18n/en.ts`**: «Ability Boost(s)» → «Attribute Boost(s)» (10 chiavi: builder/ui.abilityBoosts, builder.abilityBoost, zodiac, pets.eidolon.boosts, sorcerer.abilityBoosts, backgroundBoosts, customPackUi.boosts, customOriginUi.free/fixedBoosts, bgBoosts). Per coerenza Remaster anche «Ability Flaw(s)» → «Attribute Flaw(s)» (3 chiavi: builder.abilityFlaws, ui.abilityFlaw, customOriginUi.flaw): fuori dal brief alla lettera, ma stesso termine.

**`src/data/i18n/*.it.json`** (confronto con l'EN per `_id`, script di sola lettura):
- «eredità» che traduce heritage: 57 occorrenze trovate, **56 corrette** in «retaggio» con articolo/genere/aggettivo concordati (feats 52→ tutte tranne 1; backgrounds 4; equipment 1; spells 0). Ritrovate dopo: 0 nei punti EN-heritage.
- Lasciate 40 occorrenze (EN legacy/inheritance/heirloom/«in eredità»/«ereditare»): nomi «Eredità dei Monarchi», «Eredità dello Studioso», «Richiamare l'Eredità», 15 in backgrounds (culturale/eroica/ecc.), e la frase di Legacy of Monarchs «la tua eredità non morirà mai» (EN legacy). Nella stessa voce «la sua eredità e i suoi talenti» (EN heritage) è stata corretta.
- «incremento/potenziamento» dove l'EN dice boost di caratteristica: 1 sola (spells «Antimagic Artifice»: «incremento di attributo» → «aumento di caratteristica»). Le altre ~370 occorrenze sono legittime (incremento di gittata, potenziamento = potency/boost Inventore/Eidolon/Polvere Nera, Potenziamento dell'Armatura, ecc.).

## Correttivo (revisione pf2e-reviewer)
1. `feats.it.json` Ds4MuyTe7t2Xosks (Grand Metamorphosis): «a un retaggio che hai già evoluto o a uno diverso» (era «una diversa»).
2. `feats.it.json` sbIZJnrc7r3VzSoE (Unlimited Pluripotency): «un retaggio surki diverso per sostituirlo» (era «sostituirla»).
3. `scansioneIt.test.ts`: regex `/increment[oi]\b|potenziament[oi]\b/i` (riconosce il singolare) + caso positivo «Incremento di caratteristica» vs «Attribute Boost» → 1 violazione; il negativo «Incremento di gittata» resta a 0 grazie al filtro sull'EN (la chiave EN non contiene «boost»). Con la regex corretta il test sul dizionario reale non trova altre violazioni in `it.ts`.
4. `it.ts`: 5 «retroscena» → «background» (`customPack.kind.background`, `customPackUi.tab.backgrounds`, `customPackUi.featId`, `customOriginUi.bgStory`, `customOriginUi.bgFeatExtra`); `grep -i retroscena src/i18n/it.ts` → 0.
5. **Quale occorrenza heritage è rimasta in `feats.it.json`, e perché.** Una: voce aMp7crNLWFfMGLGO (Legacy of Monarchs), «la tua eredità non morirà mai». L'EN di quella voce contiene «heritage» una sola volta, nella frase finale («retaining only their ancestry, heritage, and ancestry feats»), già corretta in «il suo retaggio»; la frase d'apertura («your legacy will never die») parla di legacy, non di heritage, e il nome del talento è «Eredità dei Monarchi». L'analisi per `_id` la segnala ancora come EN-HIT perché conta le parole «heritage» per voce, non per frase: è un falso positivo voluto. Nota: il «57» contava anche questa riga; le occorrenze corrette sono 56.

## Prova
`src/i18n/scansioneIt.test.ts` esteso: `findHeritageBoostViolations(it, en)` (EN heritage → IT senza «eredit»; EN boost → IT senza «incremento/potenziamento», con elenco di chiavi non di caratteristica) + 2 test sulla funzione + test sul dizionario reale. Prima delle correzioni `it.ts` aveva ~25 chiavi in violazione; ora 0.

Grep finale: `grep -i eredit src/i18n/it.ts` → nessun risultato; `grep -i "ability boost\|ability flaw" src/i18n/en.ts` → nessun risultato.

## Verifiche
- `npm run check:delegato -- --base lavoro/seguiti-finali`: VERDE (tsc -b 0 errori, eslint 0, chiavi i18n allineate, dati intatti).
- `npx vitest run src/i18n src/data/i18n`: 10 file, 71 test verdi (scansioneIt, glossarioVietati, nomiDuplicati, i18nParity…).
- Suite completa non eseguita (compito del coordinatore). Nessuna prova nel browser (solo testi).

## Non verificato / note
- Il confronto EN dei JSON copre le voci con `_id` presente in `src/data/pf2e` e `custom-items`; le voci per nome (nomi propri) non sono analizzate.
- Il controllo dei JSON non è automatico nel test (serve l'EN per `_id`): solo `it.ts`.

## Lezione nuova
Nessuna.
