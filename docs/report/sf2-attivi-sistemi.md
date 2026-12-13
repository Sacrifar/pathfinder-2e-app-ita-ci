# sf2 lotto 4a: sistemi per classe (campione, chierico, druido) su getActiveFeats

## Esito
Fatto. Branch `lavoro/sf2-attivi-sistemi` (base `lavoro/seguiti-finali-2`, merge fatto prima di riprendere), niente push. Controlli: tsc, eslint, test pertinenti, audit:effects e check:delegato verdi.

## File e comportamento
Regola: con Archetipo Gratuito spento un talento in slot `archetype` (e il figlio concesso solo da lui) non «è posseduto» per questi sistemi. Rilevatori «possiede / applica» passati a `getActiveFeats` (o `characterHasFeatId`, che ne usa la stessa regola e accetta slug e `_id`).

| File | Letture migrate |
|---|---|
| `championBlessingSystem.ts` | scelte di Blessing of the Devoted / Second Blessing (vecchi salvataggi), slot benedizioni, Radiant Armament, Armament Paragon, Shield of Reckoning/Grace, Divine Reflexes, Swift Paragon, potenziamenti per benedizione |
| `championReactionSystem.ts` | Expand Aura, Aura of Courage/Despair/Faith/Life/Righteousness/Vengeance/Determination, Anchoring Aura |
| `championAuraSystem.ts` | Expand Aura, `getActiveAuras`, `hasAura` |
| `championFeatEffects.ts` | `hasChampionFeatSlug` (usato da ChampionModal, RestModal, classFeatureChoices: ora scarta gli inattivi; un oggetto senza `variantRules` vale tutte le voci), `reached` di Instrument of Zeal/Slaughter e Sacrifice Armor |
| `clericDomainSystem.ts` | `getDomainInitiateCount`, `hasAdvancedDomain`, `hasExpandedDomainInitiate`, `hasDomainFocus`, `getSelectedDomains`, `getAdvancedDomainPicks` |
| `clericDivineFont.ts` | Healing Hands, Harming Hands, Versatile Font, prerequisito Harmful Font |
| `druidOrderSystem.ts` | `getOrderExplorerOrders`, `getOrderMagicSpellIds`, forme di Forma Selvatica (Insect/Elemental/Dragon/Plant/Monstrosity Shape) |
| `druidGaps.ts` | `hasActive` (Primal Focus, Hierophant's Power, Primal Aegis, Leshy Familiar/Secrets); `ensureDruidFeatGrants`: un Order Explorer inattivo non concede il talento di 1° livello (la voce concessa sparisce, riaccendendo la variante torna) |

### Correttivo (2 basse del reviewer)
1. `setDomainInitiateChoice` calcola i domini già usati dai `choices[0]` di TUTTE le copie salvate di Domain Initiate / Expanded Domain Initiate (lista grezza, esclusa la copia modificata) più i domini di Sincretismo, non più da `getSelectedDomains` (solo attivi, filtrato per livello): una copia in slot archetipo con FA spento blocca comunque il suo dominio. Effetto collaterale voluto: anche una copia sopra il livello attuale blocca il dominio (coerente con l'invariante del builder: tornando su il livello non nascono duplicati). Test: «chierico: unicità del dominio sulle copie salvate».
2. Test Sacrifice Armor: ora con Leather Armor equipaggiata; FA spento → `undefined`, FA acceso → `{ armorLevel, reduction, broken: false }`. Mutazione provata a mano e ripristinata: tolti i filtri attivi (`hasChampionFeatSlug` e `reached`) il test fallisce; sostituito `used` con `getSelectedDomains` il test del dominio fallisce. Nota: in `getSacrificeArmorInfo` il secondo filtro (`getActiveFeats` su `reached`) è ridondante con `hasChampionFeatSlug`, che già scarta gli inattivi; la mutazione ha dovuto toglierli entrambi.

### Letture lasciate sul grezzo (devono vedere tutto)
- `clericDomainSystem.ts`: `ensureCloisteredDomainInitiate`, `ensureWarpriestFeats` (gestiscono le voci concesse dalla dottrina, riscrivono la lista completa); `getDomainInitiateSlots` e `setDomainInitiateChoice` (lavorano per indice nella lista completa: la scelta di un Domain Initiate in slot archetype va comunque impostabile dal modale).
- `druidGaps.ts`: la copia/filtro di `original`/`feats` in `ensureDruidFeatGrants` (rigenerazione delle voci concesse sulla lista completa; la chiave della concessione è l'indice nella lista completa, annotato nel codice).
- `championBlessingSystem.ts`: `blessingSelections` e `getBlessingSlots` leggono `championData`, non `feats`: invariati.

## Prova
`src/utils/sf2AttiviSistemi.test.ts` (9 test): per champion, cleric e druid, con Dedizione in slot `archetype` più i talenti letti dal sistema, nello stesso slot: FA spento → assenti (auree, benedizioni, Healing Hands, Domain Focus/Initiate, Order Explorer, Primal Focus, forme, talento concesso); `freeArchetype: true` → presenti; stessi talenti in slot di classe → attivi anche a variante spenta; le voci restano in `feats`.

Nota onesta sul «talento reale preso con Dedizione multiclasse»: la Dedizione è reale (`champion-dedication`, `cleric-dedication`, `druid-dedication`), ma i talenti letti da questi sistemi sono talenti di classe (Aura of Courage, Healing Hands, Order Explorer, ...). Nessuno dei talenti di archetipo di champion/cleric/druid in `src/data/pf2e/feats/archetype/` è letto da questi 8 file (Champion's Reaction, Devout Blessing, Devout Magic, Basic/Advanced Dogma, Divine Breadth, Order Spell...). Un grep su `src/utils` li trova solo in `dedicationSpellcasting.ts`, `featChoiceParsing.ts`, `featPlanChoices.ts` (fuori ambito); non ho verificato se altrove i loro effetti sono implementati. Il test usa quindi i talenti di classe nello slot `archetype`, che il modello consente (`slotType` è libero) e che è esattamente il caso che `getActiveFeats` filtra.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-attivi-sistemi lavoro/seguiti-finali-2`, `git merge lavoro/seguiti-finali-2` (riprendendo), `npm install`, `npm run generate:pf2e-data`: ok.
- `npx tsc -b`: pulito (primo errore: tipo di `hasChampionFeatSlug` con `variantRules` opzionale, corretto).
- `npx eslint` sui 9 file toccati: pulito.
- `npx vitest run src/utils/champion src/utils/cleric src/utils/druid src/utils/sf2AttiviSistemi src/utils/archetypeFeatInactive`: 17 file, 159 test verdi.
- `npm run audit:effects`: 17 file, 97 test verdi (exit 0).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow <i 10 file>`: ESITO VERDE (area, residui, i18n, dati, tsc -b, eslint).

## Da ricontrollare nel browser
- Scheda di un Guerriero con Champion Dedication a mano (variante Archetipo Gratuito spenta): ChampionModal non mostra auree/benedizioni di talenti messi in slot archetipo; accendendo la variante compaiono.
- Chierico con Healing Hands / Domain Focus in slot archetipo (caso limite): con variante spenta il Guarisci resta d8 e il Riposo non rifornisce il pool a pieno; acceso, d10.
- Druido con Order Explorer in slot archetipo: spento, l'ordine extra e il talento di 1° livello concesso spariscono dal pannello Ordini; acceso tornano.
- Nessun CSS toccato.

## Non verificato
- Nessuna prova nel browser. Non migrati (fuori brief): `*SimpleFeats.ts`, `characterRecalculator.ts`, `recalcModifiers.ts`, `activeRules.ts`, `situationalEffects.ts`, `dedicationSpellcasting.ts`, i componenti (DruidModal ha letture dirette: lotto 5).
- Suite completa non eseguita (la fa il coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i talenti di archetipo reali di champion/cleric/druid (Champion's Reaction, Devout Blessing/Magic, Order Spell...) non sono letti dagli 8 sistemi per classe: un audit che per ogni talento d'archetipo confronti «presente sulla scheda» con «effetto/azione visibile» direbbe quali sono solo testo e quali sono già coperti altrove.
