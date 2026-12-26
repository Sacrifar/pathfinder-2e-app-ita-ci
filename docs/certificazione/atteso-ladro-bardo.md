# Atteso indipendente: Ladro e Bardo, livelli 1-20

Pilota della fase 9 di [OBIETTIVI.md](../OBIETTIVI.md). Scritto senza leggere il codice dell'app: solo manuali .txt, JSON di
`src/data/pf2e/` e Archives of Nethys (AoN).

File:

- [rogue.json](../../src/certificazione/atteso/rogue.json) e [bard.json](../../src/certificazione/atteso/bard.json): le tabelle per
  livello, con le situazioni di classe (`situations`).
- [comune.json](../../src/certificazione/atteso/comune.json): formule dei valori derivati (con le righe del manuale), regola
  «già addestrato», abilità, caratteristiche, conteggio degli incantesimi occulti comuni per rango.
- `src/certificazione/atteso/talenti/`: un'attesa per talento, 227 voci (formato sotto).
- [atteso.test.ts](../../src/certificazione/atteso.test.ts) (43 test) e [talenti.test.ts](../../src/certificazione/talenti.test.ts)
  (12 test): controllo di trascrizione contro i JSON Foundry, più pochi valori fissati dal manuale e da AoN.

## Formato del JSON

| Chiave | Contenuto |
|---|---|
| `class`, `base` | identità, PF per livello, caratteristica chiave, abilità iniziali; per il Bardo tradizione e incantesimi di focalizzazione di classe |
| `levels[0..19].gains` | ciò che **arriva** a quel livello: `features` (nome, slug, `_id`), `feats` (slot classe, abilità, generale, stirpe), `skillIncreases`, `attributeBoosts`, `classFeatOptions`, `choices`; Bardo: `repertoire` (incantesimi nuovi: rango e numero) |
| `levels[].state` | valori **cumulati** a quel livello: `classHP`, `ranks` (0-4), `saveUpgrades`, `weaponSpecialization`, `maxSkillRank`; Ladro: `sneakAttack`; Bardo: `cantrips`, `cantripRank`, `slots` e `repertoireBeforeMuse` (indice 0 = 1° rango), `signatureSpells`, `focusPoints` |
| `subclasses` | sovrapposizioni alla classe base: `keyAbilityOptions`, `trainedSkills`, `rankOverlay` (grado per livello), `grants`, `suppresses`, `forcedFeats`, `effects`, `classFeats` (talenti di classe che richiedono quella sottoclasse); Avenger: `additionalClassFeats`, `archetypeFeats` |
| `classArchetypes`, `excludedClassArchetypes` | archetipi di classe senza tratto di classe: ammessi, oppure esclusi con il motivo |
| `interpretations` | valori che sono una lettura, con l'alternativa: un rosso su questi percorsi non è per forza un bug |
| `choiceLists` | elenchi delle scelte: racket, muse, debilitazioni (con il talento che le sblocca), Dedizioni dell'Eldritch Trickster, talenti che insegnano incantesimi di focalizzazione e trucchetti di composizione |

Convenzioni: `state` è la classe base senza sottoclasse (si applicano poi `rankOverlay` e `grants`). `focusPoints` e il
repertorio non contano la musa. Gli slug sono i nomi dei file Foundry (`rogues-racket`, `performers-heart`): lo slug calcolato
dall'app può differire sugli apostrofi.

## Formato dell'attesa per talento

Una voce per talento (`slug`, `id`, `level`, `remaster`, `prerequisites` come nei dati). Ogni campo descrive la scheda **con** il
talento rispetto a **senza**.

| Chiave | Contenuto |
|---|---|
| `delta` | cambi permanenti di numeri (`stat`, `value`); vuoto = nessuno. `cap` = tetto del totale (Riserva di Focalizzazione: 3, quindi il delta è 0 se è già piena); `rank` = rango più basso degli incantesimi aggiunti al repertorio |
| `trainedSkills` | abilità addestrate (`skill`, `rank`, `alreadyTrained`); `deity`, `order`, `mystery`, `bloodline`, `patron`, `apparition`, `eidolon` = dipende da quella scelta |
| `added` | righe che compaiono: `type` (`action`, `reaction`, `freeAction`, `activity`, `focusSpell`, `compositionCantrip`, `spell`, `feat`, `note`, `companion`, `familiar`, `item`), `name`, `slug`; un'azione senza `slug` è quella del talento stesso |
| `choices` | scelte che apre, con elenco (`options`) o filtro; il numero è `count`, oppure `countByLevel` se cresce col livello |
| `situational` | quando vale e cosa modifica: non entra mai nei numeri fissi |
| `expectedPrerequisites` | solo dove la regola richiede un prerequisito che i dati non hanno |
| `divergence` | fonti discordi o voce da leggere con cautela |

I costi in azioni vengono dai JSON. La frequenza (`system.frequency`) è riportata nel testo di `situational` dove c'è.

`cantrips` conta i trucchetti, anche quando vanno nel repertorio; `repertoire` solo gli incantesimi di rango 1 o più. Lo stesso
incantesimo non compare mai in entrambi.

Perimetro: i talenti di classe con tratto `rogue` o `bard` (legacy compresi), le 12 Dedizioni dell'Eldritch Trickster, i talenti
dell'Avenger e Wellspring Mage Dedication (`talenti/dedizioni.json`). I talenti con entrambi i tratti stanno una volta sola:
i tre talenti di danza (Masquerade of Seasons Stance, Pirouette, Grand Dance) sono in `bard-1-8.json` anche se valgono per il
Ladro. **Il nome del file non è la classe**: chi legge deve caricare tutta la cartella e cercare per slug.
Non ci sono i talenti di archetipo di altre Dedizioni, né quelli di abilità, generali e di stirpe.

## Fonti comuni a tutte le righe

Manuale: `PF 2e - Player Core.txt` (numeri = righe del file; «p.» = pagina stampata).

| Dato | Ladro | Bardo |
|---|---|---|
| Competenze iniziali, PF, chiave, abilità | .txt 12826-12882 (p.165); `classes/rogue.json` (`hp`, `perception`, `savingThrows`, `attacks`, `defenses`, `trainedSkills`, `keyAbility`); AoN [Classes 37](https://2e.aonprd.com/Classes.aspx?ID=37) | .txt 7594-7649 (p.95); `classes/bard.json`; AoN [Classes 32](https://2e.aonprd.com/Classes.aspx?ID=32) |
| CD di classe iniziale (addestrato) | solo manuale 12874-12876: non è nel JSON di classe | solo manuale 7647-7649 |
| Avanzamento, slot di talento, aumenti di abilità | .txt 12890-12941 (p.166); `*FeatLevels`, `skillIncreaseLevels`; pagina Rogue in `journals/classes.json`; AoN 37 | .txt 7664-7707 (p.96); stessi campi; pagina Bard in `journals/classes.json`; AoN 32 |
| Aumenti di caratteristica (4 a 1°, 5°, 10°, 15°, 20°) | .txt 12955-12963 | .txt 7721-7729 |
| Privilegio a un livello | `items[].level` della classe (**non** `system.level` del privilegio) | idem |
| Grado dato da un privilegio | `class-features/<slug>.json` → `system.subfeatures.proficiencies` | idem |
| Grado massimo delle abilità (maestro dal 7°, leggendario dal 15°) | .txt 13040-13043 | .txt 7939-7943 |
| Talenti di classe disponibili | `feats/` con `category: class` e tratto `rogue`, livello ≤ quello del personaggio | idem, tratto `bard` |

## Fonti riga per riga

Ogni riga usa anche le fonti comuni. I livelli senza privilegi nuovi vengono solo dalla tabella di avanzamento.

### Ladro

| Liv. | Privilegi | Passo del .txt (`Player Core`) |
|---|---|---|
| 1 | Rogue's Racket, Sneak Attack, Surprise Attack | 12897-12901, 12989-13007, 13010-13013 |
| 2 | nessuno | tabella 12897 |
| 3 | Deny Advantage | 13045-13050 |
| 4 | nessuno | tabella 12901 |
| 5 | Weapon Tricks (Attacco Furtivo 2d6) | 13018-13029 |
| 6 | nessuno | tabella 12905 |
| 7 | Evasive Reflexes, Perception Mastery, Weapon Specialization | 13032-13038, 13041-13043, 13045-13050 |
| 8 | nessuno | tabella 12909 |
| 9 | Debilitating Strike, Rogue Resilience | 13058-13073 (p.168) |
| 10 | nessuno | tabella 12913 |
| 11 | Rogue Expertise (Attacco Furtivo 3d6) | 13065-13067 |
| 12 | nessuno | tabella 12919 |
| 13 | Greater Rogue Reflexes, Light Armor Expertise, Master Tricks, Perception Legend | 13070-13091 |
| 14 | nessuno | tabella 12925 |
| 15 | Double Debilitation, Greater Weapon Specialization | 13093-13101 |
| 16 | nessuno | tabella 12931 |
| 17 | Agile Mind (Attacco Furtivo 4d6) | 13103-13107 |
| 18 | nessuno | tabella 12935 |
| 19 | Light Armor Mastery, Master Strike | 13109-13117 |
| 20 | nessuno | tabella 12939 |

Dadi dell'Attacco Furtivo: .txt 13004-13007 e la formula in `class-features/sneak-attack.json`.

### Bardo

| Liv. | Privilegi | Passo del .txt (`Player Core`) |
|---|---|---|
| 1 | Muses, Bard Spellcasting, Spell Repertoire, Composition Spells | 7810-7817, 7732-7741, 7725-7735, 7807-7817 |
| 2 | nessuno | tabella 7671 |
| 3 | Reflex Expertise, Signature Spells | 7906-7908, 7911-7930 |
| 4-6 | nessuno (3° rango al 5°) | tabella 7675-7679 |
| 7 | Expert Spellcaster | 7958-7961 |
| 8 | nessuno | tabella 7683 |
| 9 | Fortitude Expertise, Performer's Heart | 7964-7971 |
| 10 | nessuno | tabella 7687 |
| 11 | Bard Weapon Expertise, Perception Mastery | 7933-7944, 7946-7950 |
| 12 | nessuno | tabella 7691 |
| 13 | Light Armor Expertise, Weapon Specialization | 7952-7966 |
| 14 | nessuno | tabella 7695 |
| 15 | Master Spellcaster | 7968-7972 |
| 16 | nessuno | tabella 7699 |
| 17 | Greater Performer's Heart | 8016-8023 |
| 18 | nessuno | tabella 7703 |
| 19 | Legendary Spellcaster, Magnum Opus | 8016-8019, 8026-8035 |
| 20 | nessuno | tabella 7707 |

- Slot per rango: .txt 7742-7775 (p.97) e la tabella «Spells per Day» della pagina Bard in `journals/classes.json` (il test
  confronta cella per cella). AoN 32 conferma la struttura, non è stata letta cella per cella.
- Repertorio e trucchetti: .txt 7725-7799. Al 1°: 5 trucchetti e 2 incantesimi di 1° rango, più l'incantesimo della musa.
- Riserva di Focalizzazione: regola generale AoN [Rules 276](https://2e.aonprd.com/Rules.aspx?ID=276) (un punto per
  incantesimo di focalizzazione noto, massimo 3; i trucchetti di composizione non contano). Il .txt ripete la stessa formula
  nel testo del Druido (9881-9884).

## Sottoclassi

L'elenco viene dai dati (`otherTags` `rogue-racket` e `bard-muse`, ricerca ricorsiva: `trickster.json` sta in
`class-features/bard/`); il test diventa rosso se ne compare una nuova.

| Sottoclasse | Manuale | JSON (`class-features/`) | AoN |
|---|---|---|---|
| Mastermind, Ruffian, Scoundrel, Thief | Player Core 12905-12986 (pp.166-167) | `mastermind`, `ruffian`, `scoundrel`, `thief` | [Rackets](https://2e.aonprd.com/Rackets.aspx) |
| Eldritch Trickster (legacy) | Advanced Player's Guide: .txt non disponibile | `eldritch-trickster` | Rackets, voce legacy |
| Avenger (archetipo di classe) | War of Immortals 2640-2683 (pp.58-59) | `avenger`, `feats/archetype/avenger/` | [Racket 10](https://2e.aonprd.com/Rackets.aspx?ID=10), [Archetype 282](https://2e.aonprd.com/Archetypes.aspx?ID=282) |
| Enigma, Maestro, Polymath, Warrior | Player Core 7831-7878 (p.98) | file omonimi | [Muses](https://2e.aonprd.com/Muses.aspx) |
| Trickster | Feybound 3408-3465 | `bard/trickster` | Muses |
| Zoophonia | Howl of the Wild 4280-4300 | `zoophonia` | Muses |

Archetipi di classe (tag `class-archetype`): con il tratto `rogue` o `bard` c'è solo Avenger. Tra quelli senza tratto:

| Archetipo | Ladro | Bardo |
|---|---|---|
| Wellspring Magic (Secrets of Magic, legacy): −1 slot per rango, −1 trucchetto, Wellspring Mage Dedication al 2° | no (serve un repertorio) | **sì**: `classArchetypes` in `bard.json` |
| Elemental Magic | no | no (serve la lista arcana o primeva) |
| Flexible Spell Preparation | no | no (serve la preparazione) |

Lo slot di 10° con Wellspring Magic (1 − 1) non è chiarito dalle fonti lette: vedi «Cosa il test non copre».

## Talenti legati alla sottoclasse

`subclasses[].classFeats`, dai prerequisiti «X racket» e «X muse» (il test li confronta con i dati). Multifarious Muse
(Bardo, talento di 2°, ripetibile) fa scegliere un'altra musa e un suo talento di 1°. L'Avenger apre in più Twin Takedown
(4°), Twin Parry (6°), Twin Riposte (12°), Second Sting (14°), Improved Twin Riposte (16°) e i talenti di archetipo di 6°,
8°, 10° e 12° (War of Immortals .txt, pp.58-59).

Per i talenti di abilità, generali e di stirpe il numero di opzioni **non** è tabulato: non dipende dalla classe.

## Scelte offerte

| Quando | Scelta | Elenco |
|---|---|---|
| Ladro 1° | racket (1 su 6), caratteristica chiave (Des o quella del racket), 7+Int abilità (Avenger 3+Int), 4 aumenti | `choiceLists.rackets` |
| Ladro 1°, per racket | Mastermind: 1 abilità su 4; Eldritch Trickster: 1 Dedizione su 12 e la sua caratteristica; Avenger: divinità (e, se già addestrato nell'abilità divina, un'altra) | `subclasses`, `eldritchDedications` |
| Ladro, ogni livello | talento di classe (1° e pari), talento di abilità (tutti), aumento di abilità (dal 2°), generale (3° e ogni 4), stirpe (1° e ogni 4), aumenti di caratteristica (5°, 10°, 15°, 20°) | `gains` |
| Ladro 9° (in gioco) | 1 debilitazione; 2 dal 15° | `choiceLists.debilitations`: 2 di base, le altre da talento |
| Bardo 1° | musa (1 su 6), 4+Int abilità, 5 trucchetti e 2 incantesimi di 1° rango occulti, comuni o con accesso | `choiceLists.muses` |
| Bardo, ogni nuovo slot | un incantesimo in repertorio dello stesso rango | `gains.repertoire` |
| Bardo, livelli 2-19 | scambio facoltativo di un vecchio incantesimo o trucchetto con uno dello stesso rango | `gains.choices` |
| Bardo dal 3° | un incantesimo distintivo per ogni rango accessibile | `state.signatureSpells` |
| Bardo 19° | 2 incantesimi occulti comuni di 10° (1 slot) | `gains.repertoire` |

Debilitazioni: testo dei talenti in `feats/class/rogue/level-10` e `level-12`; base dal .txt 13063-13073. Heartless
Debilitations: High Seas .txt 4379 (non comune, nessun prerequisito). Enduring Debilitation (legacy) non aggiunge opzioni.

## Divergenze

| # | Dove non coincidono | Scelto |
|---|---|---|
| D1 | **Avenger, Attacco Furtivo con l'arma preferita.** War of Immortals .txt: con l'arma preferita della divinità, senza parlare della preda. JSON (`avenger.json`, regola su `target:mark:hunted-prey`) e AoN Racket 10: solo **contro la preda**. Resta il requisito di ogni Attacco Furtivo: bersaglio impreparato. | AoN e JSON: solo contro la preda. |
| D2 | **Avenger Dedication.** Manuale e AoN Archetype 282: va presa come talento di classe di 2° (occupa lo slot). JSON: concessa in automatico (`GrantItem` dal 2°). | Manuale e AoN: occupa lo slot di 2° (`forcedFeats`). |
| D3 | **Nomi dei privilegi.** La tabella di avanzamento del .txt e le pagine in `journals/classes.json` hanno i nomi vecchi (Ladro: vigilant senses, improved rogue reflexes, incredible senses, slippery mind; Bardo, solo .txt: vigilant senses). | Titoli dei privilegi, JSON di classe e AoN: Perception Mastery, Greater Rogue Reflexes, Perception Legend, Agile Mind. |
| D4 | **Elenchi nelle description.** `rogues-racket.json` elenca 5 racket (manca Avenger), `muses.json` 5 muse (manca Trickster); i tag ne danno 6. | I tag: 6 e 6. |
| D5 | **Zoophonia, incantesimo di musa.** Summon Animal è arcano e primevo, non occulto. | Resta in repertorio come dice la musa. |
| D6 | **Riserva di Focalizzazione del Maestro.** Composition Spells dice che si parte con 1 punto; con Lingering Composition gli incantesimi di focalizzazione sono 2. | 2 al 1° livello (regola generale, AoN Rules 276). |
| D7 | **Nimble Strike.** Player Core e AoN (Feats 4962) richiedono Nimble Roll; il JSON non ha prerequisiti. | Manuale e AoN (`expectedPrerequisites`): probabile buco dell'app. |
| D8 | **Sidestep.** Il .txt dice solo entro la portata; JSON e AoN (Feats 4957) anche entro la gittata massima. | AoN e JSON. |
| D9 | **Bloody Debilitation.** JSON: sanguinamento; Player Core e AoN (Feats 4967): sanguinamento persistente, 3d6. | Persistente. |
| D10 | **Scout's Warning.** Il JSON ha anche Stealth nell'innesco; manuale e AoN solo Percezione o Sopravvivenza. | Manuale e AoN. |
| D11 | **Multifarious Muse.** Ripetibile una volta per ogni altra musa (con 6 muse, 5), ma `maxTakable` del JSON è 3; il JSON lascia scegliere qualsiasi talento da bardo di 1°, il testo vuole quello della musa scelta. | Il testo. |
| D12 | **Poison Weapon.** Il .txt del Player Core conta i veleni sul livello da ladro; AoN (Feats 4933, con errata) e JSON sul livello del personaggio (diverso solo per chi lo ha da dedica). | AoN e JSON. |
| D13 | **Avenger.** Silence the Profane: il .txt di War of Immortals è una stampa vecchia. Avenger Dedication: la regola del JSON dà il +1 solo agli effetti divini, description e manuale anche ai danni spirit. | JSON e AoN; description e manuale. |
| D14 | **Dedizioni.** Magus: SoM .txt e regole del JSON danno anche le armi semplici, description e remaster no. Witch: la Dedizione dà l'abilità della tradizione, non la Patron Skill del patrono. | Description della Dedizione. |
| D15 | **Eldritch Trickster e Necromante.** Il racket ammette ogni archetipo multiclasse con talenti Basic, Expert e Master di incantesimi; il suo `ChoiceSet` nel JSON filtra il tag `spellcasting-multiclass-archetype`, che Necromancer Dedication non ha. | Il testo: 12 Dedizioni. Probabile buco dei dati e dell'app. |

Note minori (tratti diversi, manuale non disponibile, costo in azioni mancante) stanno nel campo `divergence` delle singole voci.

## Interpretazioni (non sono divergenze tra fonti)

Stanno anche nella chiave `interpretations` dei due JSON.

- **Incantesimi distintivi al 19°:** 10, perché il testo dice «ogni rango a cui hai accesso» e il 10° arriva con Magnum Opus.
  L'alternativa è 9.
- **`maxSkillRank`:** è il tetto di un aumento di abilità a quel livello, anche dove non ci sono aumenti.
- **Talenti di classe disponibili:** `classFeatOptions` riporta due numeri, tutti (`all`) e solo remaster. Quale dei due debba
  offrire l'app è da decidere: al 20° sono 111 o 89 (Ladro) e 96 o 84 (Bardo). Entrambi **comprendono uncommon e rare**: i soli
  comuni al 20° sono 91 (Ladro) e 83 (Bardo), quindi un'app che nasconde i talenti senza accesso mostra meno voci. I talenti di
  archetipo non sono contati.
- **CD di classe del Bardo:** addestrata a tutti i livelli (nessun privilegio la alza; Player Core, AoN Classes 32).
- **Sottoclassi legacy:** Eldritch Trickster è legacy ma è ancora nell'elenco di AoN e dei dati.
- **Misdirecting Composition:** «an ally within reach of the target» (Feybound e JSON) è letto alla lettera, alleato entro
  la portata del bersaglio. L'alternativa è un alleato che ha il bersaglio entro la propria portata.

## Cosa il test non copre

Vengono solo dalle fonti, senza confronto automatico: aumenti di caratteristica e tetto degli aumenti di abilità (regole
fisse nel test), CD di classe iniziale, `effects`, il testo di `situations` (il test controlla elenco delle fonti e livello di
partenza), l'abilità divina dell'Avenger (solo che preveda un'altra abilità se già addestrata), effetti delle debilitazioni,
`slotModifier` e `effects` di Wellspring Magic, le formule di `comune.json` diverse da bonus di competenza e PF, e la regola
«già addestrato». L'elenco dei talenti aggiuntivi dell'Avenger non è nei dati: il test lo fissa da War of Immortals.

Per i talenti il test controlla copertura, identità, prerequisiti, forma, riferimenti, costo delle azioni, abilità date dalle
regole dei dati, tetto della Riserva di Focalizzazione e numero di Deep Lore, **non il testo** di `situational`, i filtri e
le opzioni di `choices`, né i valori di `delta` diversi da questi. Il contenuto viene dalla description del JSON; sul manuale
è stato controllato solo in parte, e le voci senza .txt (APG, Core Rulebook, Adventure Path) si basano sui dati. Se il banco
trova un rosso su una di queste, prima di chiamarlo bug va riletta la regola.
