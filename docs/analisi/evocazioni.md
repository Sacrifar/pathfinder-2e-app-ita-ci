# Analisi: creature evocate nella sezione Pet

Solo lettura. Base: `origin/lavoro/seguiti-fase6` (4d93b9efc). Manuali: PF 2e Player Core (testo .txt). Nessun codice scritto.

## 0. Sintesi

- **Due famiglie di incantesimi.** Col tratto `summon` si sceglie una creatura dal bestiario (Summon Animal, Elemental, Undead, ecc.): sono le uniche adatte al nuovo tipo di Pet. Col tratto `incarnate` (Summon Stampede, Summon Irii, Incarnate Kaiju, ecc.) NON esiste una creatura persistente: arrivano, fanno un effetto «Arrive», durano fino a fine del turno successivo e fanno un effetto «Depart». Vanno trattate come testo, fuori dal Pet.
- **Il bestiario importato basta.** `creatureIndex.ts` ha 6 121 creature con livello, tratti, rarità e fonte; `loadCreature(id)` + `foundryCreatureToGMMonster` danno già uno statblock completo (CA, PF, TS, attacchi, azioni, abilità, velocità, sensi, incantesimi). Si riusano senza toccarli.
- **La tabella rango → livello massimo** (Player Core p. 360) è un dato fisso e semplice: `{1:-1, 2:1, 3:2, 4:3, 5:5, 6:7, 7:9, 8:11, 9:13, 10:15}`.
- **Il tracker GM non va toccato nel primo giro.** Una creatura evocata è un *minion*: agisce nel turno di chi la evoca (2 azioni, 0 reazioni), non ha iniziativa propria.
- **Rischio principale:** la pulizia dell'elenco (varianti Weak/Elite, duplicati legacy/Remaster, nomi con «(Quest 22)»). Vedi §3.

## 1. Fonti che evocano nei dati Foundry

Scansione di `src/data/pf2e/{spells,feats,equipment,class-features,actions}` (tratto `summoning`/`summon`, nome «summon», oppure parola «summoned» nella descrizione): 104 voci rilevanti (38 incantesimi, 31 talenti, 31 oggetti, 2 privilegi di classe, 2 azioni), da cui sotto le sole utili.

### 1a. Incantesimi col tratto `summon` (scelgono una creatura del bestiario)

Tutti: 3 azioni, gittata 30 ft, durata «sustained fino a 1 minuto», creatura comune che guadagna il tratto *summoned*. Potenziamento: «come da tratto summon» (tabella §2). Rango = rango minimo.

| Incantesimo | Rango | Tratto/i ammesso/i | Tradizioni | Remaster | Note |
|---|---|---|---|---|---|
| Summon Animal | 1 | animal | arcane, primal | sì (Player Core) | |
| Summon Construct | 1 | construct | arcane | sì | |
| Summon Fey | 1 | fey | occult, primal | sì | |
| Summon Plant or Fungus | 1 | plant **o** fungus | primal | sì | nei dati il testo dice «plant or fungus trait» |
| Summon Undead | 1 | undead | arcane, divine, occult | sì | |
| Summon Lesser Servitor | 1 | celestial, fiend, monitor, oppure animal «dell'Esterno» con tratti celestial+holy / fiend+unholy / monitor | divine | sì (Player Core 2) | potenziamenti propri fino al 4° (livello −1, 1, 2, 3: coincidono con la tabella standard); restrizioni di santificazione della divinità |
| Summon Elemental | 2 | elemental | arcane, primal | sì | l'elemento (aria, terra, fuoco, acqua, metallo, legno) è scelto dal creatura-tratto; i talenti ancestrali lo fissano |
| Summon Celestial | 5 | celestial | divine | sì | la divinità può restringere i tipi |
| Summon Dragon | 5 | dragon | arcane, divine, occult, primal | sì | se il drago ha un tratto di tradizione, vale solo se si lancia con quella tradizione |
| Summon Entity | 5 | aberration | occult | sì | |
| Summon Fiend | 5 | fiend | divine | sì (+ tratto `unholy`) | la divinità può restringere i tipi (diavoli sì, altri no) |
| Summon Giant | 5 | giant | primal | sì | |
| Summon Monitor | 5 | monitor | divine | sì | |
| Summon Anarch | 5 | celestial/monitor/fiend **caotico** | divine | no (Secrets of Magic, legacy) | vincolo di allineamento (non esiste nel Remaster) |
| Summon Axiom | 5 | celestial/monitor/fiend **legale** | divine | no (legacy) | idem |

Solo questi 14 chiedono di scegliere una creatura. Per gli ultimi due (e per Summon Lesser Servitor, Elemental) il filtro per tratto non basta: servono note a testo.

### 1b. Incantesimi `incarnate` / simili (NON sono Pet)

Summon Healing Servitor (5), Summon Stampede (7), Summon Elemental Herald (8), Summon Irii (8), Summon Warden of the Wild (8), Summon Ancient Fleshforged (9), Incarnate Draconic Legion (9), Incarnate Kaiju (10), Summon Oliphaunt of Jandelay (10): creatura speciale con statistiche fisse nel testo dell'incantesimo, durata «fino alla fine del tuo prossimo turno», nessun controllo del giocatore. Il testo dell'incantesimo già mostra tutto: non si crea un Pet.

Altri incantesimi con «minion» ma senza il tratto `summon` (Animate Object, Create Undead, Illusory Creature, Phantasmal Custodians, Haunting Spirit, Shadow Zombie, Reanimate Foe…): ognuno ha regole proprie (creature permanenti, illusioni, oggetti animati). Fuori dal primo giro.

### 1c. Talenti che lanciano un incantesimo `summon`

Danno quasi tutti lo stesso incantesimo, già presente tra gli incantesimi innati del personaggio:

- **Ancestrali elementali** (livello 13): Summon Air/Earth/Fire/Water/Metal/Wood Elemental. Una volta al giorno, Summon Elemental come innato primal di 5° rango, ma l'elemento è fisso. Summon Nephilim Kin (13): Summon Celestial/Fiend di 5° rango, solo creature della propria stirpe (angelkin → tratto `angel`).
- **Animal Summoner** (9, Awakened Animal): Summon Animal innato primal, una volta al giorno, potenziato a metà livello arrotondata per eccesso.
- **Tupilaq Carver** (1): aggiunge Summon Construct alla lista.
- **Elemental Summons** (druido 4): sostituisce un incantesimo preparato con Summon Elemental.
- **Musical Summons** (bardo 14): lancia Summon Animal più una composizione da 1 azione.
- **Primal Summons** (druido 12): dà l'incantesimo d'ordine Primal Summons (focus 6). Potenzia una creatura appena evocata con aria/terra/fuoco/metallo/acqua/legno (velocità di volo/scavo/nuoto, danni extra, resistenze).
- **Fearsome Familiar** (cineticista 6, Rage of Elements): **impulso**. Il famiglio si scambia con un elementale comune di livello ≤ livello del personaggio − 4; durata sostenibile fino a 1 minuto; il famiglio sparisce per tutto il tempo e se usato più di una volta al giorno muore. **Questo è l'unico impulso del Cineticista che evoca** (non ne ho trovati altri nei dati).
- **Thoughtform Summoning** (psichico 4, Dark Archive): ogni evocazione può diventare un costrutto psichico (resistenza fisica = metà livello, debolezza 5 a forza e mentale).
- **Summon Ensemble** (4): solo per Summon Instrument (strumenti, non creature).
- Modificatori che agiscono sull'evocazione: Explosive Arrival (mago 6), Ostentatious Arrival (6), Boost Summons (8, summoner), Mythic Allies (8, mitico), Master Summoner / Legendary Summoner (summoner, slot doppi).

### 1d. Oggetti

- **Staff of Summoning** (6/10/14) e **Staff of the Dead**: lanciano Summon Animal/Elemental/Undead (e simili). Le creature guadagnano **PF temporanei pari al rango** dell'incantesimo.
- **Summoning Handscroll** (8): una creatura evocata da un summon preparato arriva con 10 PF temporanei.
- **Beastmaster's Sigil** (5/9/…): lancia l'incantesimo Summon Animal, e l'animale evocabile è quello inciso sul disco.
- **Wondrous Figurine** (Bismuth Leopards 8, Golden Lions 10, ecc.): trasformazione in creatura con il tratto minion, statistiche fisse nella descrizione.
- **Viper Arrow** (4): diventa una Viper (Monster Core, nome fisso); scompare dopo 1 minuto.
- **Wand of the Ash Puppet** (14): un Sulfur Zombie (Monster Core 2, nome fisso).
- **Illuminated Folio** (14), **Portable Seal**, **Bloodstone Doll**, **Sarkorian God-Caller Garb**, **Doctrine of Blissful Eternity**: modificano o contrastano creature evocate, non le creano.

### 1e. Azioni

Raise the Horde (Battlecry!, sciame di non morti; durata fino a fine del tuo prossimo turno, sostenibile fino a 1 minuto, si muove con Stride): creatura speciale senza statblock; Summon Sloth (Crypt of Runes, spiriti dei runelord, mitico): non è un Pet.

## 2. Regole (Player Core)

**Tratto summon** (p. 360, anche in `gm-screen.json`, pagina «Summon Trait»):

> «Unless noted otherwise, the creature must be common, it gains the summoned trait, and it must appear in an unoccupied space in range large enough to contain it. The highest level of creature the spell can summon depends on the rank of the spell.»

Tabella (rango → livello massimo): 1°: −1; 2°: 1; 3°: 2; 4°: 3; 5°: 5; 6°: 7; 7°: 9; 8°: 11; 9°: 13; 10°: 15. Si può scegliere anche una creatura di livello più basso.

**Tratti summoned e minion** (Player Core p. 301, Glossario dei tratti):
- «A creature called by a spell or effect gains the summoned trait. A summoned creature can't summon other creatures, create things of value, or cast spells that require a cost. It has the minion trait. If it tries to cast a spell of equal or higher rank than the spell that summoned it, it overpowers the summoning magic, causing its own spell to fail and the summon spell to end.»
- «Immediately when you finish casting, the summoned creature uses its 2 actions for that turn.»
- Una creatura derivata (spawn) torna allo stato originale alla fine dell'evocazione.
- «Summoned creatures can be banished by various spells and effects. They are automatically banished if reduced to 0 Hit Points or if the spell that called them ends.»
- Senza comandi attacca i nemici «to the best of its ability»; se si può comunicare, il GM decide quanto segue i comandi.

**Minion** (p. 301): «Your minion acts on your turn in combat, once per turn, when you spend an action to issue it commands. […] for a minion that's a spell or magic item effect, like a summoned minion, you Sustain the effect; […] you issue a verbal command as a single action with the auditory and concentrate traits. […] A minion has only 2 actions and 0 reactions per turn […] A minion can't control other creatures.» Senza comandi un minion non fa nulla tranne difendersi o fuggire da danni evidenti.

**Sostenere (Sustain)** (p. 419): azione singola, tratto concentrate. «If the effect has a sustained duration, its duration extends until the end of your next turn. (Sustaining more than once in the same turn doesn't extend the duration to subsequent turns.)» Gli effetti con durata sostenuta finiscono alla fine del tuo turno se non li sostieni (Player Core, regole del round in Encounter Mode). Se Sostenere è interrotto, l'effetto finisce. I summon durano al massimo 1 minuto (10 round).

**Cosa può / non può fare la creatura:** usa le abilità standard della sua specie; non evoca altro, non crea oggetti di valore, non lancia incantesimi che richiedono un costo. Un incantesimo di rango pari o superiore al suo fa fallire l'incantesimo e l'evocazione. Per le evocazioni con spazio: deve comparire in uno spazio libero nel raggio di 30 ft abbastanza grande (la creatura grande può non starci: il GM decide).

## 3. Bestiario importato

Campi in `CreatureIndexEntry`: `id` (slug), `name`, `level` (−1…25), `traits[]` (slug), `rarity`, `size`, `source` (titolo pubblicazione), `pack`, `creatureType`, `perception`, `remaster`. `loadCreature(id)` restituisce il JSON Foundry completo (da un solo shard), `foundryCreatureToGMMonster` lo converte in `GMMonster` (livello, tratti, taglia, Percezione, TS, CA, PF, resistenze/debolezze/immunità, velocità, abilità, sensi, linguaggi, attacchi, azioni, incantesimi strutturati, fonte). Contenuto **in inglese** (non esiste una traduzione dei mostri).

`filterCreatures` in `creatureSearch.ts` filtra già per `minLevel`, `maxLevel`, `rarity`, `size`, `creatureType` (un solo tratto), `source`. Per le evocazioni servono: filtro per **uno tra più tratti** (plant|fungus; celestial/fiend/monitor per Lesser Servitor/Anarch/Axiom), un secondo tratto (elemento, `holy`/`unholy`), e rarità fissa «common».

Conteggi su 6 121 creature (comuni), per tratto e rango dell'incantesimo (cumulativo: livello ≤ massimo del rango). La riga «grezzo» sono le creature comuni col tratto, senza pulizia:

| Tratto | grezzo comuni | 1° (≤−1) | 2° (≤1) | 3° (≤2) | 5° (≤5) | 7° (≤9) | 9° (≤13) |
|---|---|---|---|---|---|---|---|
| animal | 407 | 43 | 122 | 181 | 303 | 380 | 400 |
| construct | 88 | 4 | 12 | 44 | 63 | 79 | 84 |
| fey | 96 | 12 | 34 | 41 | 73 | 85 | 93 |
| plant/fungus | 110 | 9 | 24 | 37 | 71 | 91 | 104 |
| undead | 214 | 17 | 43 | 69 | 132 | 175 | 197 |
| elemental | 179 | 5 | 40 | 55 | 95 | 129 | 171 |
| celestial | 50 | 1 | 10 | 10 | 17 | 31 | 38 |
| fiend | 155 | 3 | 22 | 28 | 59 | 98 | 122 |
| monitor | 39 | 1 | 8 | 8 | 12 | 19 | 31 |
| dragon | 214 | 0 | 1 | 4 | 12 | 86 | 183 |
| giant | 48 | 0 | 0 | 1 | 12 | 29 | 42 |
| aberration | 87 | 3 | 16 | 29 | 48 | 68 | 77 |

Elementi (creature comuni col tratto elemental): fuoco 35, terra 38, acqua 36, aria 30, legno 27, metallo 21.

**Ostacoli di pulizia dell'elenco (da risolvere nel lotto 1, con test):**
1. **Varianti Weak/Elite** compaiono come voci separate («Weak Water Wisp», «Elite Air Scamp»): sono solo 5 tra gli animali, ma abbassano/alzano il livello. Raccomandazione: escluderle (l'aggiustamento ufficiale esiste già in `monsterAdjustments` ed è un'altra scelta del giocatore).
2. **Duplicati legacy/Remaster** con lo stesso nome (107 nomi ripetuti in tutto l'archivio): conservare la versione Remaster. Attenzione: ho provato una pulizia aggressiva (togliere le parentesi) e fa crollare i draghi da 214 a 69 perché fonde varianti vere («Adult X (Spellcaster)»). La regola giusta è nome identico (case-insensitive), preferendo `remaster`; le parentesi vanno lette caso per caso («(Quest 22)» è una versione di campagna, «(Spellcaster)» una variante vera).
3. **Rarità**: solo `common` (regola del tratto). 2 490 creature comuni in tutto.
4. **Tratto `summoned`** presente su solo 2 creature: va aggiunto dall'app, non filtrato.
5. **Dragon al 5° rango**: 12 creature (livello ≤ 5). Summon Giant al 3°: 1.
6. Per il 1° rango gli **animali di livello −1** sono 43 (es.: Eagle, Raven, Viper, Giant Rat, Guard Dog, Monkey).

## 4. Modello dati, UI, GM

### 4a. Dati

`PetType` oggi: `familiar | animal-companion | eidolon` (`src/types/character.ts:607`; `Pet` a r. 760 con `data: PetSpecificData`). Riferimenti a `PetType`/`pet.type`: PetsPanel (19), ActionsPanel (5), tipi (2). Poche, quindi estendere l'unione è fattibile.

Proposta:

```ts
export type PetType = 'familiar' | 'animal-companion' | 'eidolon' | 'summon';

export interface SummonData {
  creatureId: string;            // id dell'archivio ('goblin-warrior'), come monsterId senza 'db:'
  statblock: GMMonster;          // copia al momento dell'evocazione (offline, nessun caricamento a vista)
  sourceKind: 'spell' | 'feat' | 'item' | 'manual';
  sourceId?: string;             // slug dell'incantesimo / talento / oggetto
  sourceName?: string;
  castRank: number;              // rango a cui è stato lanciato (già potenziato)
  hp: { current: number; max: number };
  tempHp?: number;               // Staff of Summoning, Handscroll...
  roundsRemaining?: number;      // 10 = 1 minuto; undefined = finché non la congedi
  sustained?: boolean;           // sostenuta in questo turno
  summonedAt: number;
  notes?: string;
}
```

`Pet.data` diventa `FamiliarData | AnimalCompanionData | EidolonData | SummonData`. Le funzioni `isFamiliarPet`/… in `petStats.ts` restano come sono; il rendering di `renderPetCard` (PetsPanel.tsx:452) fa un ritorno anticipato verso un nuovo componente `SummonCard`, così il file da 1 669 righe non cresce.

- **Niente ricalcolo del PG.** Una creatura evocata non modifica le statistiche del personaggio (stessa linea delle forme da battaglia: tab/blocco dedicato, mai sovrascrivere il PG). `recalculateCharacter` non va toccato.
- **Persistenza:** sta già in `character.pets`, quindi esportazione JSON, Google Drive e cloud la portano senza altro lavoro; `migrateCharacter` (types/character.ts:2443) inizializza già `pets`.
- **Tick dei round:** la pipeline di fine turno (`utils/turnEffects.ts`) già chiama `tickCompositions`; si aggiunge un `tickSummons` simmetrico che decrementa `roundsRemaining` e segnala (non rimuove) la creatura a 0.
- **Congedo a riposo:** le evocazioni dovrebbero cadere al Riposo (preparazione giornaliera).

### 4b. Punti d'ingresso nella UI

1. **Pets tab, pulsante «Aggiungi evocazione»** (accanto a «+ Aggiungi» di PetsPanel.tsx:1141): apre un selettore con scelta dell'incantesimo di partenza (tra quelli con tratto `summon` conosciuti/innati del PG, oppure «altra fonte»), rango (precompilato) e creatura (lista filtrata, ricerca, anteprima con `GMMonsterStatBlock`).
2. **SpellRow (SpellsPanel):** sugli incantesimi col tratto `summon` un pulsante «Evoca…» dopo «Lancia», che apre lo stesso selettore col rango già impostato (si usa `handleConsumeSpellSlot` esistente; nessuna logica nuova di slot).
3. **Tab visibile:** `hasCompanionSource` (`utils/sheetTabs.ts`) mostra già la tab Pet se `pets.length > 0`; per i personaggi che hanno solo incantesimi summon la tab compare appena si evoca la prima creatura. **Verifica da fare:** su mobile il blocco `pets` non risulta avere contenuto proprio in `MobileCharacterSheet.tsx` (la tab c'è, il render del pannello non l'ho trovato): vale la pena controllare prima di promettere il mobile.
4. **Fonti non-incantesimo (lotto successivo):** oggetti (Beastmaster's Sigil, Wondrous Figurine, Viper Arrow, Wand of the Ash Puppet) e Fearsome Familiar usano lo stesso modello con un elenco di creature fisso (`sourceKind: 'item'/'feat'`).

### 4c. Tracker GM / sessione (rivisto dopo la verifica sul «agisce subito dopo l'evocatore»)

**Verifica sul Player Core (p. 301, tratti Minion e Summoned):** la regola non dice «subito dopo il giocatore» in iniziativa: la creatura agisce DENTRO il turno dell'evocatore, con le azioni che il giocatore spende per comandarla.
- Al lancio: «Immediately when you finish casting, the summoned creature uses its 2 actions for that turn.» (p. 301, Summoned). Quindi subito dopo il lancio, nello stesso turno, ha 2 azioni.
- Nei turni successivi: «Your minion acts on your turn in combat, once per turn, when you spend an action to issue it commands.» (p. 301, Minion). Per un minion da incantesimo, come uno evocato, quell'azione è Sostenere («you Sustain the effect», rimando p. 419); se non si sostiene, l'incantesimo finisce a fine turno.
- «A minion has only 2 actions and 0 reactions per turn.» Senza comandi: nessuna azione se non difendersi o fuggire.
- Non esiste un tiro di iniziativa né una posizione propria nell'ordine. Il GM Core non ha una regola diversa per le creature evocate (cercato «minion» nel testo: nessun altro riferimento).
- Unica eccezione che dice «agisce a fine del tuo turno»: la Viper Arrow (oggetto, testo dei dati); non è la regola generale.

**Conseguenze per la proposta:**
1. **Nessuna voce d'iniziativa autonoma** nella sessione (`Session.monsters` resta solo del GM): niente nuovo `InitiativeEntry` per le evocazioni.
2. **Legata al turno dell'evocatore:** nella scheda dell'evocazione si mostrano «Azioni: 2 / Reazioni: 0» e lo stato «comandata in questo turno» (stesso interruttore di Sostenere del lotto E4), azzerato quando inizia il turno del giocatore.
3. **Se la si mostra sotto l'evocatore nel tracker** (seguito, non primo giro): è una riga figlia dell'evocatore, derivata da `character.pets` (`SessionCharacterStats`), che segue la posizione del giocatore e non conta come combattente a sé: nome, PF in fascia, azioni rimaste. Il GM non deve poterla spostare né farle fare un turno proprio.
4. Ordine corretto in sala: la creatura può agire solo durante il turno del giocatore, quindi «subito dopo di lui» è sbagliato se inteso come turno separato; è corretto solo come «subito dopo il lancio, dentro il suo stesso turno».

Primo giro: **nessun legame col tracker**; il seguito sopra richiede una decisione sul GM (fascia di salute visibile o no).

(Versione precedente di questa sezione, ora sostituita:)

Le creature in sessione (`Session.monsters: InitiativeEntry[]`, `isMonster`, `monsterId`) sono solo del GM; i PG entrano per iniziativa propria. Una creatura evocata agisce nel turno dell'evocatore (minion, 2 azioni, 0 reazioni): non deve avere iniziativa propria. Primo giro: **nessun legame col tracker**. Eventuale seguito: far apparire nel riquadro del GM le evocazioni attive del giocatore come informazione (nome, PF in fascia, azioni rimaste), derivate da `character.pets` nel `SessionCharacterStats`; richiede però una decisione sul GM (fascia di salute visibile o no). Non è nel primo giro.

## 5. Lotti proposti (2-3 punti, prova attesa)

**E1 (logica pura, un file nuovo `src/utils/summonRules.ts` + test)**
1. Tabella rango → livello massimo e funzione `maxSummonLevel(rank)`; regole per incantesimo `SUMMON_SPELL_RULES` (slug incantesimo → tratti ammessi «uno tra», tratto obbligatorio extra, note, rango minimo); le 14 voci di §1a.
   *Prova:* `maxSummonLevel(1) === -1`, `(5) === 5`, `(10) === 15`; `SUMMON_SPELL_RULES['summon-plant-or-fungus']` accetta tratto plant O fungus.
2. `filterSummonCandidates(entries, spellSlug, rank, { element? })` su `CreatureIndexEntry[]`: rarità comune, livello ≤ massimo, tratti, esclusione Weak/Elite, dedupe per nome identico preferendo Remaster.
   *Prova:* Summon Animal 1° → tutte e sole le creature animal di livello ≤ −1 senza varianti Weak/Elite (conta fissata sul dato, ~34-43; il test fissa il numero dopo la verifica); Summon Elemental 2° con elemento `fire` → solo creature col tratto `fire` e livello ≤ 1 (es. Fire Mephit, Fire Scamp); Summon Dragon 5° → solo `dragon`, livello ≤ 5.
3. Elemento e restrizioni: `elementFilter` per i talenti ancestrali (fire/air/earth/water/metal/wood); Nephilim Kin = tratto della stirpe; regola `holy`/`unholy` per Summon Lesser Servitor.
   *Prova:* Summon Fire Elemental → nessuna creatura senza tratto `fire`.

**E2 (modello e durata, `types/character.ts`, `utils/summonedCreatures.ts` + test)**
1. `PetType 'summon'` + `SummonData`; `createSummonedPet(monster, ctx)` che parte da `foundryCreatureToGMMonster`, imposta PF, `roundsRemaining = 10` per le sostenute, `castRank`.
   *Prova:* creatura L−1 (Giant Rat) con rango 1 → `hp.max === statblock.hp`, `roundsRemaining === 10`, `type === 'summon'`; non cambia le statistiche del PG.
2. `tickSummons` agganciato a `turnEffects.ts`; `applySummonDamage` (PF temporanei prima, 0 PF = «banita»).
   *Prova:* 10 tick → creatura segnalata scaduta; 3 danni con 2 PF temporanei → 1 PF persi.
3. Congedo manuale e a riposo.
   *Prova:* `restCharacter` rimuove tutte le evocazioni `type === 'summon'` (e non tocca famiglio/compagno).

**E3 (selettore, nuovo `SummonPickerModal.tsx` + stili + i18n en/it)**
1. Modale con incantesimo + rango + elenco filtrato (E1) e anteprima `GMMonsterStatBlock`; conferma crea il Pet (E2).
   *Prova (test componente, `renderToStaticMarkup` + logica estratta):* rango 1 → 34-43 righe, nessuna di livello > −1; cambiare il rango a 3 aggiorna il massimo a 2.
2. Pulsante «Aggiungi evocazione» in PetsPanel e «Evoca…» in SpellRow per gli incantesimi summon.
   *Prova:* test che il pulsante compare solo per spell con tratto `summon`.

**E4 (scheda `SummonCard.tsx` nella tab Pet)**
1. Scheda con nome, PF/PF temporanei (± come per gli altri Pet), CA, TS, attacchi e azioni dallo statblock, timer round e pulsante «Sostenuta questo turno», «Congeda».
   *Prova:* congedare rimuove la voce; PF a 0 mostra «Bandita».
2. Testo di regole fisso (minion, 2 azioni, nessun incantesimo di rango pari o superiore).
   *Prova:* chiavi i18n presenti in en e it (controllo esistente).

**E5 (fonti non-incantesimo)**
1. Oggetti con creatura fissa (Viper Arrow, Wand of the Ash Puppet) e Beastmaster's Sigil (Summon Animal con animale scelto).
2. Fearsome Familiar (elementale livello ≤ livello PG − 4, il famiglio scompare nel frattempo; avviso del rischio di morte oltre 1 uso al giorno).
   *Prova:* elementale ammesso fino a `level - 4`, il Pet famiglio risulta «nascosto» mentre c'è l'evocazione.

**E6 (modificatori manuali)**
Staff of Summoning/Staff of the Dead (PF temporanei = rango), Summoning Handscroll (10), Primal Summons (elemento), Thoughtform: **interruttori manuali** sulla scheda dell'evocazione (decisione del progetto: mai solo testo, mai sempre attivi), con effetto dichiarato in chiaro.
*Prova:* con «Staff of Summoning» attivo e rango 3, `tempHp === 3`.

## 6. Decisioni aperte e raccomandazioni

1. **Tipo Pet o array separato?** Raccomando `PetType 'summon'` dentro `character.pets` (persistenza e sync già pronte, 26 riferimenti da adattare, rendering in un componente a parte).
2. **Statblock: copia o riferimento?** Raccomando **copia** (`GMMonster`) più `creatureId`, così la scheda funziona anche senza caricare lo shard e le modifiche del bestiario non cambiano una creatura già evocata. Dimensione: poche migliaia di caratteri per creatura.
3. **Lingua.** Statblock in inglese (come il bestiario), etichette dell'interfaccia en/it, metri in italiano (1,5 m = 5 ft, decisione 2026-11-15) già gestite dal componente dello statblock.
4. **Weak/Elite e livelli aggiustati.** Escludere le voci già Weak/Elite; non offrire l'aggiustamento nel primo giro.
5. **Legacy.** Includere i legacy comuni (il testo dice «Monster Core and similar books»), preferendo il Remaster in caso di nome uguale. Escludere solo le non comuni.
6. **Santificazione/tradizione.** Per Summon Celestial/Fiend/Monitor/Anarch/Axiom/Lesser Servitor e Summon Dragon la restrizione dipende dalla divinità o dalla tradizione del lancio: nota a testo, **nessun blocco** (decide il GM, e il PG potrebbe non avere divinità).
7. **Sostenere.** Un campo `sustained` per turno con avviso a fine turno («Non sostenuta: finisce»), **senza rimozione automatica** (si dimenticherebbe facilmente il pulsante).
8. **PF a 0.** Segnare «Bandita» e proporre la rimozione, non cancellare in silenzio.
9. **Iniziativa.** Nessuna iniziativa propria (minion).
10. **Più creature insieme.** Consentirle (Master Summoner, più lanci). Nessun limite.
11. **Attacchi cliccabili.** Nel primo giro lo statblock è solo leggibile; i tiri con il roller dadi dopo, se serve (il lotto E4 usa quello già esistente se si riesce senza dipendenze dal GM).
12. **Rango dell'innato.** Per Animal Summoner il rango è «metà livello, per eccesso»; per i talenti ancestrali è fisso a 5: `castRank` lo prende dalla fonte, non dall'utente.

## 7. Cosa non è verificato

- Non ho letto le descrizioni di tutti i 31 talenti e 31 oggetti: ho letto quelli citati sopra. Gli altri sono modificatori o riferimenti.
- Il rendering mobile del pannello Pet (vedi §4b.3) non l'ho aperto nel browser.
- I conteggi della tabella §3 sono sul dato grezzo con rarità comune; il numero dopo la pulizia (Weak/Elite e duplicati con nome identico) va fissato nel test E1.
- Pagine citate: 301 e 419 dal testo del Player Core letto; il numero 360 viene dalla stessa tabella del tratto `summon` (confermato dal file `gm-screen.json` e dal testo dell'incantesimo).
