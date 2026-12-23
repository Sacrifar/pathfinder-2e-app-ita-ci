# Revisione #712: artefatti e tre punti della #707 (claude/fix-oggetti-artefatti, punta d18a7c7dc)

**Esito: 0 alte, 0 medie, 3 basse. Da correggere prima del merge.**

Revisione in sola lettura: diff, `--remerge-diff`, description JSON e GM Core in txt. Nessun test lanciato, né `tsc -b`.

## Rilievi

### B1. Sigillo del Padre delle Forge: occupa due posti di runa, ma la finestra lo conta come uno
- **Regola** (GM Core, Forgefather's Seal): «it takes the place of two property runes» e «can be etched only onto armor that can bear two or more property runes».
- **Nel codice:** `ArmorOptionsModal` conta `propertyRunes.length` contro `getMaxArmorPropertyRunes(potencyRune)`, quindi il Sigillo vale un posto.
- **Cosa succede:**
  - su un'armatura +1 (un posto) il Sigillo si incide;
  - su una +2 entrano il Sigillo e un'altra runa di proprietà.
- **Correzione:** nella finestra il Sigillo conta due posti. Così non si può scegliere se ne resta uno solo, e l'intestazione «(n/max)» lo conta due. Più un test.
- Il report lo elenca tra i «non modellati», ma per la scheda è una regola che si può far rispettare con poco codice.

### B2. Corno della Ruggine: i suoi incantesimi a cariche si usano anche senza investirlo
- **Regola:** il Corno ha il tratto `invested`. Senza investirlo non si ottengono i benefici magici (Player Core, «Invested Items»).
- **Nel codice:** con `STAVES_WITHOUT_THE_TRAIT` il Corno entra in `getCatalogStaves`/`getStaffDefinition`. `getStaffViews` però legge `activeEquipment` senza guardare l'investitura, perché i bastoni normali non sono investiti.
- **Cosa succede:** la riga «Purificare Afflizione» rispetta l'investitura (`INVESTED`), mentre la scheda «Bastoni» offre Lancia Divina, Vapori Nocivi, Frantumare e Nube Maleodorante, e la loro preparazione, anche con il Corno non investito.
- **Correzione:** in `getStaffViews` (o in `getStaffDefinition`), un oggetto con il tratto `invested` vale come bastone solo se investito. Più un caso nel test degli artefatti.

### B3. Occhio di Abaddon: manca la scurovisione costante
- **Testo** (description JSON): «Once placed, an oculus grants you constant Darkvision». Foundry non ha una regola `Sense` (`rules: []`).
- **Cosa succede:** il PG con l'Occhio non ha la scurovisione tra i sensi. È lo stesso caso della Veste degli Occhi e delle Vesti Perfette, che la #710 ha messo in `data/itemConstantSenses.ts`.
- **Correzione:** il lettore di `recalcMovementSenses.ts:427` vuole `item.invested`, ma l'Occhio non ha il tratto `invested`: si «indossa» nell'orbita. Va aggiunta la voce per `4LnRc8lZjprPPQ0z` con una condizione da oggetto indossato o portato, invece che investito. Esempio: un campo `needs: 'worn'` nella voce, e il lettore che lo rispetta. Più un caso nel test.

## Unione con la base (#710), verificata con `--remerge-diff` di d18a7c7dc
- **`GearPanel.tsx`:**
  - `SpellGrantingConfig` vale per ogni tipo di oggetto (punto 4 di U);
  - `WayfinderStoneSelect` resta solo per gli oggetti generici, come nella #710;
  - entrambe le parti sono tenute.
- **`define.ts`:** nella stessa interfaccia ci sono `casterHeighten` e `minLevel` (U) accanto a `rankPool`, `onlyWith` e `resonant` (#710). Nessun campo perso.
- **Altri file:** nessun conflitto. Il diff della PR rispetto alla base (68b4d7653) contiene solo i file elencati qui sotto.
- **`tsc -b` dopo l'unione:** non lanciato né da U né da me. Lo deve fare il coordinatore nel controllo completo. A lettura le due parti unite sono coerenti nei tipi: `buildCastItem` legge i campi nuovi solo dai `casts`.

## Punti del brief

### 1. Artefatti
- **Conti:** 57 voci «cast» e 4 «effect» danno 61 oggetti. Sono 54 registrati più 7 esclusi; `pending/artifacts.json` è a 0/0.
- **Esclusi**, tutti con un motivo vero, verificato sulla description:
  - Affinity Stones: Status è sempre attivo;
  - Cubi di Nex: i muri sono propri, e il campo antimagia è sempre attivo;
  - Lung Bloodstone: la Nube Tossica nasce solo dalla distruzione;
  - Shadowpiercer: le Tenebre sono solo il modo di distruggerla;
  - Venom of Memories: aiuta un rituale, l'incubo è una conseguenza e la nebbia è un veleno;
  - Whisperer of Souls: è una prova di Occultismo «as if you cast» un rituale.
- **`notRows` giusti:**
  - Geas del Demon's Knot: è la maledizione;
  - Teletrasporto Interplanare dell'Orbe: è un caso del suo Teletrasporto;
  - Movimento Libero di Serithtial: è un beneficio costante.
- **Ranghi, frequenze e CD confrontati con il testo:** le 15 carte della corte, Primordial Flame, Shadowed Scale, Queen Mother, Mountain Man, Starfaring Cloak, Liver Bloodstone, Oculus, Blackaxe, Kortos Diamond, Final Scalecloak, Radiant Spark, Rod of Transdimensional Disruption, Redsand Hourglass, Phoenix Necklace. Tutti tornano:
  - **carte:** rango a metà livello per difetto con il minimo scritto (6°, 7° per la Rocca, 8° per il Ciclone, 9° per il Serpente Alato, 5° per l'Inquisitore). La CD è «class» dove il testo dice «your class DC» (Il Tradimento, Lo Scherzo, anche se il `@Check` dello Scherzo dice class-spell: vince il testo) e «classOrSpell» dove dice «class DC or spell DC». Epidemia Spirituale si sblocca dal 15°;
  - **Primordial Flame:** «half your level rounded up» solo con slot sopra il rango. Va su `focusRank`, cioè `getAutoHeightenRank` per eccesso, condizionato a `getMaxSlotRank`;
  - **Queen Mother:** «half your level rounded down», con `halfLevel` per difetto;
  - **mese e anno** registrati come `week`, con la frequenza vera nella nota (decisione dichiarata).
- **Oggetti tenuti in mano senza `inUse`** (Liver Bloodstone, Primordial Flame, Radiant Spark…): seguono la convenzione di `held.ts`, dove `inUse` vale solo per armi, armature e scudi.

### 2. Storia di fine turno
- **Prima:** `turnEndTicks` si svuotava quando `currentTurn` restava vuoto, e succedeva anche togliendo il combattente di turno.
- **Ora:**
  - si svuota quando cambia `initiativeClearedAt`, che solo `clearInitiativeFields` (Azzera iniziativa) scrive;
  - `SessionPanel` è montato con `key={code}` sia nel GM sia nella tabella condivisa, quindi cambiando sessione la storia non passa dall'una all'altra;
  - il test dello scenario di azzeramento passa ora `initiativeClearedAt`, e il requisito cambiato è dichiarato.

### 3. Nota degli oggetti al tocco
- `InnateSpellsTab` passa `itemNote` (fonte e testo nella lingua giusta) e `SpellsPanel` lo scrive nella finestra dell'incantesimo con la classe che già esiste.
- Il `title` resta, e `wideningWand` è conservato.

### 4. Opzioni degli incantesimi per armi e armature
- `SpellGrantingConfig` non è più limitato a `type === 'gear'`.
- Per un oggetto non registrato non mostra nulla (test con la Spada Lunga).
- Per Serithtial e la Veste di Sorshen mostra la nota, senza avviso di investitura.

## File fuori dal brief: servono e sono giusti?

| File | Serve? | Giusto? |
|---|---|---|
| `data/armorRunes.ts` (runa `forgefathersSeal`) | Sì: senza la runa la voce del Sigillo (`rune: { host: 'armor' }`) non avrebbe dove incidersi, e la resistenza 40 al fuoco non arriverebbe. Stessa strada delle rune artefatto di `held.ts`. | Sì. Livello 24, rara, resistenza al fuoco 40 come da GM Core. Descrizioni EN/IT riassunte, senza testo copiato. Il conto dei posti è il rilievo B1. |
| `utils/armorAlterations.ts` | Sì: ignorare le penalità e dare +1 CA sono effetti sull'armatura portata, e questo è il loro unico punto di passaggio. | Sì. Penalità alle prove e alla Velocità a 0, +1 al bonus di oggetto solo per leggera o media, come da GM Core riga 18359. L'idempotenza (`itemAlterationsApplied`) vale anche con il Sigillo. |
| `utils/staves.ts` | Sì: il testo dice «prepared with charges in the same method as a staff, and it counts as a staff». | Sì per il catalogo. Manca il vincolo dell'investitura (B2). |
| `spells/buildSpellRollData.ts` | Sì: con le chiavi d'uso in comune la riga passa `item:<id>:<uso>`, e `slice` dava un id sbagliato, quindi la CD stampata si perdeva nella finestra dei dadi. | Sì. `split(':')[1]` è l'id Foundry, che non contiene «:». Nessun altro lettore taglia la chiave (grep di `'item:'`). |
| `spells/InnateSpellsTab.tsx` | Sì: punto 3, più la chiave React con il rango, che serve perché Rovo e L'Uomo di Montagna hanno più righe dello stesso incantesimo. | Sì. La chiave ora è unica, perché `castItemKey` distingue le copie. |
| `GearPanel.tsx` | Sì: è il punto 4. | Sì. Unione corretta (vedi sopra). |
| `__fixtures__/qaFixturesO3S3.ts` | Sì: le carte delle rune da armatura passano da 77 a 78 per la runa nuova. | Sì. Solo il numero e il commento. |

Anche i conteggi in `itemSpells.held.test.ts` (12 → 13 rune con incantesimi) e in `staves.catalogo.test.ts` (198 → 199) cambiano per lo stesso motivo.

## Altre cose verificate
- **`getItemRowStats` con `ownDc`:** «class» usa la CD di classe, o in mancanza quella degli incantesimi; «classOrSpell» usa la più alta.
- **`spellMinLevels`:** è indicizzato per `spellId` e toglie la riga sotto il livello. Una riga con lo stesso `useKey` (La Malattia) conserva il contatore in comune.
- **Deduplicazione:** ora tiene conto del rango (`out.some(... e.rank === castRank ...)`), quindi le quattro righe di Rovo restano distinte.

## Non verificato
- **`tsc -b`, lint e suite:** non lanciati (sola lettura). Restano nel controllo completo del coordinatore.
- **Browser:** le righe «Da ricontrollare nel browser» del report di U restano al QA.

## Da ricontrollare nel browser (in più rispetto al report di U)
Ogni riga a 1440 e 375:
- **Dopo B1:** Opzioni armatura di una Corazza +1. Il Sigillo non è selezionabile. Con potenza +2, scelto il Sigillo, l'intestazione dice «2/2» e nessun'altra runa di proprietà si può aggiungere.
- **Dopo B2:** «Corno della Ruggine» non investito. «Bastoni» non lo elenca, o lo segna come non utilizzabile. Investito, compare con i suoi quattro incantesimi.
- **Dopo B3:** «Occhio di Abaddon» indossato. Nei sensi c'è la scurovisione con l'Occhio come fonte; togliendolo sparisce.
