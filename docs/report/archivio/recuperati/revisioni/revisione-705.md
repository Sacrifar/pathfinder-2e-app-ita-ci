# Revisione #705: oggetti investiti con incantesimi (claude/fix-oggetti-investiti, punta 4889a16e7)

Base: `lavoro/migliorie-6` = merge-base cad54a4fd. Revisione in sola lettura (diff, description JSON, nomi italiani degli incantesimi). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 0 basse. Approvabile.

Gli elenchi sono a zero: in `pending/invested.json` cast e effect hanno `max 0` e `items: []`. I conteggi degli esclusi tornano:
- **cast, 10:** Boots of Dancing, Compass, i due Handkerchief, Lost Ember, Oracular Hag Eye, Robe of Feathers Fall, i tre Sihedron;
- **effect, 17:** Barding, Collar, Bloodknuckles, Boots of Elvenkind (Greater), Forgotten Shell, le tre Grave Gown, le sette Necklace of Fireballs, Pathfinder's Pouch, Spotless Spats.

## La riga di `itemSpells.census.test.ts`
Salta le voci di `CATEGORY_SPELL_ITEMS` nel test «rango, frequenza e usi degli oggetti registrati a mano». **È giusta e non spegne controlli veri.**
- Le stesse voci passano dal test «rango e frequenza delle voci per categoria», che usa lo stesso lettore (`rankAndFrequencyProblems`) sui dati di origine.
- Quel test è più severo:
  - `noRankInText` è chiusa nei due sensi;
  - una voce di `checkedByHand` su cui il lettore concorda va tolta.
- Il test generico invece scarta proprio i «va in noRankInText». Senza il salto, le voci per categoria con `checkedByHand` lì fallirebbero, perché il test generico non conosce quella lista.
- Resta controllato anche il resto:
  - gli oggetti registrati a mano fuori dai file per categoria;
  - la soglia di almeno 80 righe.
- Unica differenza: il test generico leggeva la definizione già convertita da `buildCastItem`. Quella conversione è coperta da `invested.test.ts`, che legge le righe reali della scheda.
- T aggiunge la stessa riga nel lotto 3: può dare un conflitto solo testuale, che si risolve tenendo una riga sola.

## Codice nuovo (`halfLevel`)
- `define.ts` aggiunge `halfLevelSpellIds` solo se una cast ha `halfLevel`.
- In `itemGrantedSpellList.ts` il minimo è ora `spellRanks[spellId] ?? spellRank`. Per La Tiranna (`rankFromHalfLevel`, senza `spellRanks`) il risultato è identico.
- **Maschera di Razmiri (Argento), description:**
  - Purificare Afflizione «with a spell rank equal to half your level», «three times per day»: registrata con rango minimo 2, `uses: 3`, `halfLevel`;
  - Scoppio Solare di rango 8 fisso nelle maschere Oro e Porcellana (in `checkedByHand` con la citazione).

## Campione su description (rango, frequenza, investito, note IT/EN)
Tutti corretti:
- **Symbol of Conflict (Major):** rango 6, una volta al giorno, sei incantesimi con un uso in comune. La nota dice di Evoca Celestiale ed Evoca Immondo secondo sacro o empio. CD e modificatore di controbilanciamento 38/+28.
- **Ring of Maniacal Devices (Greater):** Bufera Ululante o Palla di Fuoco di rango 7, una volta al giorno, un uso in comune; Trappola Runica in `notRows`.
- **Ventriloquist's Ring (Greater):** «any number of times per day», a volontà, CD 27.
- **Faith Tattoo** (I, Greater, Major, True):
  - Danno o Guarigione al rango e alla CD della description, uso in comune;
  - `needsSpellcasting`, giusto per l'attivazione «Cast a Spell»;
  - la nota cita l'incantesimo da chierico della divinità.
- **Blast Foot:** una volta ogni 10 minuti, con `10min` (tipo della #700).
- **Blast Foot (Greater):** «once per minute», a volontà con la nota.
- **Winged Sandals:** «can't trigger again for 10 minutes», `10min`.
- **Bravery Baldric (Haste):** una volta all'ora, con il costo di 1 carica nella nota.
- **Arcane Scroll Case:** a volontà a rango 1, `needsSpellcasting` («You must be able to cast spells of a given tradition»).
- **Ka Stone:** il limite dipende dai talenti del Monolito Vivente; a volontà con la nota (in `checkedByHand`).
- **Phylactery of Faithfulness (Greater):** «once every 30 minutes», a volontà con la nota.
- **Aluum Charm:** «once per round», a volontà; Guardian Aluum Charm una volta al giorno.
- **Grisly Brigandine:** reazione una volta all'ora, CD 30, «entro 9 m».
- **Helm of the Tides:** una volta al giorno, «30 m per 30 m».
- **Harmonic Hauberk:** una volta al giorno, Composizione Persistente poi Inno di Raccolta, un uso in comune. È un'attivazione sola che lancia i due incantesimi.
- **Ring of Spell Turning:** reazione, rango 8, +35, limite di 9 ranghi nella nota.
- **Tradecraft Tattoo:** «4th or 5th rank», registrato al 5° con la scelta nella nota.
- **Third Eye:** Vista Verace di rango 8 una volta al giorno, Individuazione del Magico costante in `notRows`.
- **Cauldron of Nightmares:** Incubo una volta al giorno (CD 35), Duplicare il Nemico settimanale.
- **Cloak of Social Graces:** Eroismo una volta al giorno.

**Nomi italiani controllati su `spells.it.json`:** Composizione Persistente, Inno di Raccolta, Controllare l'Acqua, Deviazione Magica, Duplicare il Nemico, Atterraggio Dolce, Purificare Afflizione, Verità Fabbricata, Vista Verace, Salto, Ingrandire, Eroismo, Flagello, Benedire, Ira Divina, Evoca Celestiale, Bufera Ululante, Palla di Fuoco, Ventriloquio, Creazione, Incubo, Auspicio, Dominare.

**Convenzioni delle note italiane:** distanze in metri, nessun «di Tempra/Riflessi/Volontà», nessun «focus».

## Esclusi e motivi (tutti letti sulla description)
- **Necklace of Fireballs I-VII:** ogni perla è lanciata e consumata, con i propri dadi stampati (III: 10d6, 8d6, 6d6, CD 27), che non corrispondono a un rango di Palla di Fuoco. Esclusione giusta.
- **Lost Ember:** Rewrite Memory la lancia l'entità del contratto su di te; l'attivazione dell'oggetto sopprime soltanto Impreparato o Confuso.
- **Sihedron Medallion:** Scrying lo lancia un runelord antico su chi lo indossa, Peaceful Rest è solo un paragone, Bolster Flesh non lancia incantesimi.
- **Oracular Hag Eye:** è un beneficio solo per la megera.
- **Boots of Dancing e i due Handkerchief:** maledizioni subite.
- **Compass of Transpositional Awareness:** Translocate è solo un esempio.
- **Robe of Feathers Fall:** oggetto del pesce d'aprile, non lancia nulla.
- **Bloodknuckles:** Disguise Magic costante; l'attivazione dà PF temporanei.
- **Spotless Spats:** Prestidigitation automatica, nulla da attivare.
- **Barding of the Zephyr:** effetto sul compagno animale.
- **Boots of Elvenkind (Greater):** Vanishing Tracks costante, nelle foreste e con il Cloak of Elvenkind.

## Decisioni di S: d'accordo
- **Frequenze che la scheda non ha:** al minuto, per round, ogni 30 minuti, budget di ranghi. A volontà con il limite nella nota.
- **«Una volta sola»** (Whisper of the First Lie, Ring Of Recalcitrant Wishes): riga giornaliera con il limite nella nota.
  - La riga torna disponibile dopo il riposo, e questo va saputo.
  - `consumed` toglierebbe l'oggetto, che però ha anche bonus permanenti: resta la scelta migliore senza codice nuovo.
- **Trucchetti a rango 0** con il rango stampato nella nota.

## Fuori lista
Nessuno nuovo. I «Visto di passaggio» di S restano da assegnare:
- Orientatore del Colibrì / Trovastrada;
- Vista Vera / Vista Verace;
- tre armature senza descrizione italiana;
- Diabolical Mantle senza nome italiano: termine da proporre.
