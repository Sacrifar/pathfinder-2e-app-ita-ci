# Lotto I1: i Colpi rimasti dai report H5 e H7

## Esito

**Quasi completo: 6 punti su 7 chiusi, Claws of the Dragon resta seguito.** Branch `claude/lotto-i1-colpi-0dd755` (base `lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`.

| Misura (audit `ruleCoverage`, K16) | Prima | Dopo |
|---|---:|---:|
| Non coperte nei tipi parziali | 12 (misurato dopo le prime correzioni; il brief diceva 14) | **6** |

Restano: Claws of the Dragon, Artokus's Fire, Secrets of Steel, Stonebane, Pummeling Whirlpool, Gird Champion (gli ultimi cinque invariati rispetto a H5/H7).

## Per punto

1. **Kishin Rage** (bug, test visto rosso: nessun tick sulle corna). Causa: `effectRulesOf` ([effectInstances.ts](../../src/utils/effectInstances.ts)) scarta ogni `DamageDice` degli effetti di libreria (restano solo quelle degli alleati con `allyExtraRules`). La regola «+1d4 elettricità sulle corna» non arrivava mai alla scheda. Ora gli effetti in `LIBRARY_STRIKE_DICE_EFFECTS` (solo Kishin Rage) la tengono; compare il tick `slug-horns-damage` 1d4 elettricità sul Colpo delle corna (e non sul Pugno).
2. **Feeding Frenzy** (test visto rosso: nessun Colpo `jaws`). La concessione mancava: i Colpi del werecreature stavano in `werecreatureArchetype.ts` (`getUnarmedStrikes`, in base a tipo e forma) ma non arrivavano mai nel pannello dei Colpi. Ora `getRuleGrantedStrikes` aggiunge `werecreatureStrikes` (forma animale o ibrida; umanoide nessuno; gruppo rissa; slug = nome del Colpo). Con il Colpo `jaws` Feeding Frenzy offre il pulsante persistente 1d4 sanguinamento solo sul critico. **Bloodletting Fangs**: funzionava già (dhampir con il talento «Fangs»): test aggiunto, mai visto rosso; K16 lo contava non provato.
3. **Guerrilla Weaponry** (test visto rosso: «1 piercing» anche con il talento). I dati Foundry hanno già la regola giusta (`ItemAlteration damage-dice-faces` `override` 4, `deadly-d4`, `DamageDice` `max(1 + striking, dadi)`): non serviva un errata. Non c'era il lettore dell'`override` sul dado di un'arma senza dado (un passo di dado non può dargliene uno). Aggiunto `itemAlterationFacesOverride` ([strikePropertyRules.ts](../../src/utils/strikePropertyRules.ts)) e `setFaces` in `strikeAlterationTraits`/`applyStrikeAlterationTraits`. Fonte: Pathfinder Battlecry!, descrizione del talento: «a blowgun's base damage increases from 1 to a 1d4 damage die, and it gains the deadly d4 trait». Test: 1 → 1d4, mortale d4, con striking 2d4 (senza talento resta 1, un'arma senza dado ignora la runa).
4. **Iris of the Sky** (rosso: restava perforante). `applyWeaponOwnDamageType` ora accetta gli interruttori accesi (`getEffectiveToggles`): con `solar-flame` tutto il danno del Colpo è fuoco («All damage from this Strike is fire damage»), spento perforante.
5. **Bolt of War** (rossi: nessun splash, -2/-4). Tolto `jistkan-war-crossbow` da `ITEM_ALTERATION_PER_ACTION_SLUGS`: il tratto splash si applica con `bolt-of-war` acceso. `getRangePenaltyRules` ignora la penalità fino al 3° incremento con l'interruttore acceso (il 4° costa ancora -6).
6. **Breaker Surki**: la sonda di H7 era sbagliata: l'evoluzione si sceglie con Grand Metamorphosis (`choiceMap.evolution`). Con la scelta e `digging-wedge-active` l'artiglio è 1d6, magico, razing, versatile F, non più agile; senza la scelta nulla. Funzionava già: test aggiunto, mai visto rosso.
7. **Claws of the Dragon**: resta seguito. Il Colpo e il dado dipendono da `self:effect:dragon-claws` (l'effetto dell'incantesimo Dragon Claws), che la scheda non ha (non è nella libreria effetti): serve prima l'effetto.

## Perché Claws of the Dragon resta un seguito

La regola `Strike` degli artigli ha il predicato `nand[self:effect:dragon-claws, bloodline-draconic o wyrmblessed]`: l'artiglio base (1d6 tagliente, agile, finesse, rissa) c'è senza l'effetto, mentre con l'effetto acceso e la stirpe draconica il Colpo si chiama `dragon-claw` e la regola `DamageDice` `override upgrade` sul selettore `dragon-claw-damage` alza il dado di un passo (d4 → d6 per lo stregone, che lancia Dragon Claws / Flurry of Claws). Quell'effetto è «Effect: Dragon Claws» dell'incantesimo: non è nella libreria effetti (`effect-library.json`), quindi `self:effect:dragon-claws` non è mai vero sulla scheda. In più il Colpo `dragon-claw` e la resistenza della stirpe (`flags.system.dragonBloodline.damageType`) richiedono la scelta della stirpe e il lancio dell'incantesimo. Sbloccarlo vuol dire prima aggiungere l'effetto Dragon Claws alla libreria (con la stirpe), poi il Colpo e il dado. Non l'ho sondato oltre: non esiste nessun punto dell'app che accenda quell'effetto.

Passi per controllarlo nel browser (a fine seguito): 1. sorcerer con stirpe Draconic, talento Claws of the Dragon (Dragon Disciple Dedication); 2. nel pannello Colpi c'è l'artiglio 1d6 agile/finesse; 3. accendere l'effetto Dragon Claws (dopo averlo aggiunto alla libreria): il Colpo diventa `dragon-claw` con il dado alzato di un passo; 4. spento, torna l'artiglio base; 5. con stirpe non draconica e l'effetto acceso nulla cambia.

## Revisione di #204

1. **Dedica del werecreature** (media; test visto rosso: con il livello a 1 le fauci restavano). `getUnarmedStrikes` ([werecreatureArchetype.ts](../../src/utils/werecreatureArchetype.ts)) ora esce a vuoto senza `hasWerecreatureDedication` (talento effettivo: livello e talento tolto contano).
2. **Bolt of War «for this Strike»** (bassa; test visto rosso: la spunta restava accesa). Voce `bolt-of-war` in `STRIKE_TRAIT_TOGGLES` ([strikeTraitToggles.ts](../../src/utils/strikeTraitToggles.ts)) `singleUse`, solo per il Colpo della Jistkan War Crossbow, con `itemToggle` (nessun talento richiesto): il Colpo che apre la finestra la spegne, tratto splash e gittata tornano normali; il Pugno non la spende.
3. **Kishin Rage senza spunta** (nota; test visto rosso). Con l'effetto acceso il +1d4 elettricità entra da solo in ogni Colpo con le corna come danno di altro tipo (`getAppliedDamageDice` con l'arma: `STRIKE_DICE_ALWAYS_ON_EFFECTS`, selettore `horns-damage` e tag `hungerseed-horns`); nessun tick (`STRIKE_SLUG_DICE_READ_ELSEWHERE`); il Pugno non lo ha; spento l'effetto sparisce.
Verifiche: `i1Colpi.test.ts` 13 verdi, audit K16 ancora 6, 19 file collegati (182 test) verdi; `test:guardie` non rilanciato (come da richiesta).

## File e comportamento

[effectInstances.ts](../../src/utils/effectInstances.ts), [grantedUnarmedStrikes.ts](../../src/utils/grantedUnarmedStrikes.ts), [strikePropertyRules.ts](../../src/utils/strikePropertyRules.ts), [grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts), [strikeData.ts](../../src/utils/strikeData.ts), [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts), [weaponRange.ts](../../src/utils/weaponRange.ts), [ruleCoverage.ts](../../src/audit/ruleCoverage.ts), test [i1Colpi.test.ts](../../src/utils/i1Colpi.test.ts) (11), [MAPPA-APP.md](../MAPPA-APP.md) §2.1 (una riga).

## Comandi eseguiti

- `npx vitest --run src/utils/i1Colpi.test.ts --poolOptions.forks.maxForks=2`: 11 verdi.
- `vitest --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts` (maxForks 2): 22 verdi, K16 = 6.
- test:guardie: esito: tutto verde (119 s) al secondo giro; il primo aveva un rosso mio (`featSlugUnknown`: il letterale `'bolt-of-war'` in `weaponRange.ts`), corretto con una costante.
- `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules` (maxForks 2): verdi dopo aver aggiornato `allyExtraRules.test.ts` (il test di non regressione vietava ogni `DamageDice` negli effetti di libreria: ora l'eccezione voluta di Kishin Rage).
- `check:delegato` senza `--audit`: tutto OK tranne le sezioni del report, aggiunte poi.

## Test visti rossi prima del fix

- Kishin Rage: nessun tick delle corna con l'effetto acceso (rosso, poi verde con `LIBRARY_STRIKE_DICE_EFFECTS`).
- Feeding Frenzy: nessun Colpo `jaws` per il werecreature in forma ibrida.
- Guerrilla Weaponry: «1 piercing» anche con il talento (poi 1d4, mortale d4, 2d4 con striking).
- Iris of the Sky: danno perforante con `solar-flame` acceso.
- Bolt of War: nessun tratto splash e gittata -2/-4 con l'interruttore acceso.
- Non visti rossi: Bloodletting Fangs e Breaker Surki (già corretti, test di conferma).

## Non verificato

- Suite completa, `test:isolated`, audit degli effetti, build: CI/coordinatore.
- Nessuna prova nel browser. L'interruttore `bolt-of-war` resta acceso dopo il Colpo (come in H7). Con il tratto splash non è modellato il danno da schizzo ulteriore oltre ai 10 già letti in H7.
- Il tick di Kishin Rage è un tick del Colpo (si conferma nella finestra dei dadi), non una riga sempre accesa.
- I Colpi del werecreature usano la forma salvata (`werecreatureArchetype.currentForm`): la forma si cambia dal modale esistente.

## Da ricontrollare nel browser

1. Hungerseed con l'effetto «Kishin Rage» acceso: nella finestra dei dadi delle corna compare «+1d4 elettricità».
2. Werecreature (wereshark) in forma ibrida: nel pannello dei Colpi ci sono le fauci 1d8; con Feeding Frenzy, sul critico il pulsante persistente 1d4 sanguinamento. In forma umanoide nessun Colpo.
3. Cerbottana con Guerrilla Weaponry: 1d4 perforante, mortale d4.
4. Iris of the Sky: con «Sear the Sky» acceso il danno è di fuoco.
5. Jistkan War Crossbow con «Bolt of War»: tratto splash sulla carta, gittata senza penalità fino al 3° incremento.

## Checklist

1. Test rosso prima del fix: **sì** per Kishin Rage, Feeding Frenzy, Guerrilla Weaponry, Iris, Bolt of War (tratto e gittata); **no** per Bloodletting Fangs e Breaker Surki (già funzionanti, test di conferma).
2. Stringhe in entrambe le lingue: **n.a.** (nessuna stringa nuova; il nome italiano delle fauci viene da `BASE_TYPE_IT`).
3. Nomi inglesi nell'interfaccia italiana: **sì**.
4. Slug e `_id`: **sì** (slug dei talenti, id del Colpo `granted-werecreature-dedication-jaws`).
5. Livello: **sì** (Guerrilla Weaponry 4, Feeding Frenzy 6 con livello 8).
6. Righe inerti nel pannello: **sì**, nessuna nuova.
7. Dati calcolati non salvati: **sì**.
8. Desktop e mobile: **n.a.** per il codice.
9. Doppia applicazione: **sì** (Kishin Rage: un solo tick; striking di Guerrilla Weaponry una volta).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: descrizioni complete dei JSON (Battlecry, Dragon Disciple, Werecreature, Iris, Jistkan); manuali .txt non consultati.
12. Advisor: non consultato (nessun dubbio di design aperto).

## Decisioni richieste

- Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: in questa sessione ho usato uno script Python su un file del repo (un test) invece di Edit: ha funzionato ma va contro la regola; nessuna riga nuova.
