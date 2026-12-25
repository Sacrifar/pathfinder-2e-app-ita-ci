# sf2-rune-specifiche: le rune incorporate degli oggetti specifici (system.specific.runes)

## Esito
Fatto. Branch `lavoro/sf2-rune-specifiche` (da `lavoro/seguiti-finali-2`), niente push. Il loader legge `system.specific.runes` **solo per un elenco esplicito di oggetti la cui descrizione dichiara le rune** (oggi la sola Rod of Razors: «+2 adamantine greater striking halberd»; il **massimo** con `system.runes`, mai la somma) e la flechette della Rod prende le rune della verga: **+2 di potenza e greater striking → 3d8** (la description dice «The flechette inflicts 3d8 piercing damage»). Le fixture QA non sono cambiate (`qaFixtures.test.ts` verde: nessuna rigenerazione).

**Correttivo dopo la revisione (2026-11-20)**: la prima versione leggeva le specifiche per qualunque oggetto (massimo generico) e dava +2 greater striking anche a **Nyctessa's Staff** (livello 4, 90 mo): la sua descrizione non nomina nessuna runa, quindi `specific.runes` 2/2 e' quasi certamente un dato sbagliato di Foundry. Ora `withSpecificRunes(itemId, …)` legge le specifiche solo per gli id in `SPECIFIC_RUNES_DECLARED_BY_DESCRIPTION` (Rod of Razors, con la citazione della descrizione nel commento); Nyctessa resta senza rune. Non ho usato l'errata (`errataSystem.ts`): le sue patch non si applicano alle armi del loader (nessuna chiamata `applyErrata` in `transformWeapon`), un elenco nel loader e' piu' pulito.

## 1. Censimento (grep su `src/data/pf2e/equipment`, 6004 JSON)
- **676** oggetti hanno `system.specific.runes`. In **653** coincidono con `system.runes` (nessun effetto).
- **23** sono diversi. Si dividono in due famiglie:
  - **2 con le specifiche PIU' ALTE**: **Rod of Razors** e **Nyctessa's Staff**: `system.runes` 0, specifiche +2 / striking 2 (greater striking). La Rod lo dichiara nella descrizione (bug reale: appariva senza rune); Nyctessa **no** (dato sbagliato di Foundry, vedi il correttivo sopra): non si tocca.
  - **21 con `system.runes` PIU' ALTO** (versioni «Greater / Major» e simili: Flashblade Greater 2/2 contro 1/1, Blast Lance Greater, Blood Red Bludgeon Greater, Plate of Yled Greater/Major/True, Hero's Plate Greater, Rockslide Plate Greater, Trident of the Azarketis Greater, Worldringer Greater, Ouroboros Flail Major, Tulgey Wood Breastplate Greater, Black Scorpion Stingmace, Doomsweeper, Restorative Handwraps, Musket Staff of Force/Void, Pistol Wand, Accoutrements of Bone, Stifling Shield). Qui `system.runes` e' gia' quello vero (le specifiche sono quelle della versione base): **non si tocca**, il massimo le lascia com'erano. Provato su Flashblade Greater e **Flashblade Major**, Blast Lance Greater, Blood Red Bludgeon Greater e Plate of Yled Major.
- **ItemAlteration che leggono `@item.system.runes.*`**: solo 2, entrambe della Rod of Razors (`runes-potency` e `runes-striking` della flechette). **FlatModifier che le leggono** (`@item.system.runes.potency`, bonus di oggetto): 6 (Battle Lute, Draddeth's Edge, Dragonfire Halfbow, Maul-spade, Soulcutter e Soulcutter Heroic): leggono la potenza INCISA, non le specifiche, e non sono toccati.
- Armature e scudi: nessun caso con le specifiche piu' alte (solo `system.runes` piu' alto): l'unione e' scritta per armi e armature per coerenza, senza effetto sui dati d'oggi.

## 2. Cosa ho cambiato
- `src/data/pf2e-loader.ts`: `RawItemSpecific` e `withSpecificRunes(runes, specific)` (massimo per ogni rune fondamentale, unione delle proprieta': mai la somma); usata per `baseRunes` di armi e armature. Nuovo campo `LoadedWeapon.grantedByItem` (id dell'oggetto che concede un Colpo).
- `src/utils/grantedUnarmedStrikes.ts`: un Colpo concesso da un oggetto ricorda l'oggetto (`grantedByItem`).
- `src/utils/strikeData.ts`: `grantedStrikeRunes`: le rune del Colpo concesso da un oggetto sono quelle della voce d'inventario con `withBaseRunes` (incorporate + incise, massimo, mai la somma). Non per i Colpi «senz'armi» (percorso delle fasce) ne' per gli oggetti senza rune (Venom Glands, Throwing Shield).
- `src/audit/rangeRules.known.ts`: la riga di Rod of Razors non ha piu' la «LACUNA nota»; token nel codice (`grantedByItem`) e prove nel loader, in `strikeData.ts` e nel test.

## 3. Test (`src/utils/specificRunes.test.ts`, 13; i primi 9 erano 5 rossi prima, poi verdi)
- Correttivo: **Nyctessa's Staff senza rune**; test strutturale «nessun oggetto fuori dall'elenco prende le rune specifiche» (legge i JSON delle armi con `specific.runes`, tutte tranne la Rod: il loader deve dare esattamente `system.runes`; fallisce se si aggiunge un oggetto all'elenco o si torna al massimo generico); personaggio NON ricalcolato con una Rod senza flag `baseRunesApplied` (la flechette ha comunque +2 greater striking, calcolate al volo); due Rod nell'inventario (il Colpo prende le rune della copia impugnata/indossata, non della prima in elenco).
- Loader: Rod of Razors → potenza 2, greaterStriking; Flashblade Greater (2/2) e Major (3/2), Blast Lance Greater (1/striking), Blood Red Bludgeon Greater (2/striking), Plate of Yled Major (2/resilient 1) invariati; Aerekostes, Alicorn Trigger, Blackaxe invariati; Longsword senza rune; Stifling Shield con la sua rinforzo.
- Flechette: porta le rune dell'oggetto; 3d8 e +2 di bonus di oggetto all'attacco (come la verga impugnata, che fa 3d10 con le stesse rune); rune incise sopra quelle incorporate = massimo (+1 incisa → +2; +3 incisa → +3), mai la somma; Venom Glands senza rune; senza la verga indossata/impugnata nessun Colpo; **con i Bonus Automatici di Progressione** (livello 5) il bonus di potenza e' quello del livello (un solo +1 di oggetto) e i dadi sono quelli di ABP, non le rune.
- Verificato: `qaFixtures.test.ts` e i test su rune/armi/scudi/Colpi (126 file, 1726 test) verdi: **nessuna fixture QA da rigenerare** (`QA_FIXTURES_WRITE` non serve).

## 4. Limiti
- La Rod come ARMA ora ha le rune (+2 greater striking) senza che il giocatore le incida: e' il comportamento voluto dalla descrizione; il nome mostrato dell'oggetto non cambia. Nyctessa's Staff resta senza rune (vedi il correttivo).
- `grantedStrikeRunes` con piu' copie dello stesso oggetto sceglie la copia impugnata, poi quella indossata/investita, poi la prima.
- Le rune incorporate vengono materializzate sulla voce d'inventario al momento dell'equipaggiamento (`withBaseRunes`, percorso gia' esistente): una voce gia' presente nel salvataggio prima di questo lotto non le ha sulla voce, ma il Colpo della flechette le calcola dall'oggetto (`withBaseRunes` al volo); la verga come arma le prende al **primo ricalcolo** (`applyBaseRunesToEquipment`, `baseRunes.ts:98`, che il ricalcolo esegue a ogni apertura/modifica della scheda), non solo all'equipaggiamento. **Una migrazione non serve**: le voci salvate si aggiornano da sole. Coperto da un test (personaggio non ricalcolato, voce Rod senza flag).
- Non provato nel browser.

## Comandi eseguiti (3 fork)
`npm ci`, `generate:pf2e-data`; `specificRunes.test.ts` 9; giro largo (baseRunes, weapon, strike, granted, rune, qaFixtures, shield, armor, equipment, importCycles, i18n, loader) 126 file / 1726 test verdi (8 saltati preesistenti); `npx tsc -b` 0 errori; eslint sui file toccati 0 errori (3 avvisi `any` preesistenti nel loader); `npm run audit:effects` intero 29 file / 250 test verdi (con `docs/audit` creata a mano: l'audit archetype-testmatrix la richiede, vedi la nota al coordinatore). `check:delegato`: vedi sotto.

## Misure CSS
Nessun CSS toccato.

## Advisor
Nessuna consultazione (lavoro con un perimetro stretto e test per ogni scelta); dichiarato.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna. Candidato strumento: un test del censimento «le rune del loader coincidono con le attese per gli oggetti con `specific.runes` diverso da `system.runes`» (le 23 voci), oggi coperto solo da 4 esempi.
