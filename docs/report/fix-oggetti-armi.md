# fix-oggetti-armi: sessione GM, oggetti con incantesimi lotto 4 (armi, armature e scudi)

## Esito

**Fatto.** Branch `claude/fix-oggetti-armi` da `origin/lavoro/migliorie-6` (`d6d338eae`), con le unioni di `lavoro/migliorie-6` a `1973dde7c` (`7db802b37`), a `d0b4d1654`, a `cd7aa28f4` (con la #706) e a `6565b367f` (con la #708).

1. Sessione GM: `21ffaadb2`.
2. Armi, armature e scudi: 73 oggetti registrati e 3 esclusi (i 76 del brief: 66 «cast» e 10 «effect»); `pending/weapons.json` e `pending/defenses.json` vuoti con `max: 0` (`5dfcc38de`; lo Scudo Guardiano registrato dopo la revisione).
3. Benefici sempre attivi dei cuori incantati sull'oggetto ospite: `46efa7302`, `4e30ff687`.
4. Due errori trovati nella revisione finale: dadi del Sigillo del Domatore a distanza e rango della Spezzaincantesimi di Leydroth.

Revisione approvata. Dopo l'unione di `6565b367f` (`284f3566e`, nessun conflitto): `tsc -b`, `check:delegato` e `test:guardie` **verdi**.

## File e comportamento

### Sessione GM

Quando il GM toglie il giocatore di turno al round 1, gli altri non lo leggono più come un'iniziativa azzerata: Sempre Pronto resta speso, l'attesa della Furia resta, i segni dei turni restano. L'unico segno di un azzeramento è `initiativeClearedAt` («Svuota iniziativa»). `isInitiativeResetTransition` è tolta (`utils/turnEffects.ts`, `hooks/useTurnEffects.ts`, riga in `docs/MAPPA-APP.md` §2.10). L'uscita del giocatore con «Disconnetti» non cambia il turno: lo toglie solo il GM.

### Armi, armature e scudi

Un oggetto di questo lotto compare in Incantesimi › «Concessi da oggetti» solo se è impugnato (arma), imbracciato (scudo) o indossato (armatura).

- `data/itemSpells/weapons.ts`, `defenses.ts`, `define.ts`; `data/spellGrantingItems.ts`.
- Campi nuovi: `inUse`; `pair` (due copie impugnate, una riga, un uso); `printedStats.fromStrike` (attacco o CD presi dal Colpo di quell'arma); `focusRankSpellIds` e `spellCauses` (campione); `noRollSpellIds` (Scudo Guardiano); frequenza `minute` («Una volta al minuto», con «Disponibile di nuovo» come per l'ora).
- Un trucchetto a rango scritto sull'oggetto è registrato con `rank: N` e passa da `getFixedRankSpell`, il meccanismo della #706.
- Lettori: `utils/itemInUse.ts` (nuovo), `itemGrantedSpellList.ts`, `spellPanelStats.ts`, `spellHeightening.ts`, `spellRollModifiers.ts`, `printSpellPage.ts`, `components/desktop/spells/InnateSpellsTab.tsx`, `i18n/en.ts` e `it.ts`.

#### Armi registrate (50): incantesimo, rango, frequenza

d = al giorno, s = a settimana, o = all'ora, m = al minuto, v = a volontà; CD = stampata sull'oggetto.

- Aerekostes: Bane, Bless, Heroism, Protection, Resist Energy, Spiritual Armament 3°, 3 lanci al giorno in comune (CD 24)
- Arboreal's Revenge: Oaken Resilience 2° d · Axe of the Dwarven Lords: Summon Elemental 10° s · Azarim: Illusory Disguise 2° v
- Belimarius's Invidious Halberd: Detonate Magic 9° d, Rewrite Memory 9° o, Never Mind 9° v (CD 37)
- Blade of the Black Sovereign: Electric Arc 8° v (CD dal Colpo) · Blessed Reformer: Protection 1° o, Calm 2° d · Blink Blade: Translocate 4° d
- Castrovel's Beacon: Vibrant Pattern 6° d (CD 31) · Chain of Command: Command 1° v (CD 22) · Crimson Bluff: Blur 2° d
- Devil's Trident: Quench 3° o, Paralyze 3° d (CD 25) · Dragonfire Halfbow: Fireball 5° d (CD 29) · Fearcutter: Crisis of Faith 5° d (CD 29)
- Final Rest: Sunburst 7° d (CD 38) · General's Word: Bullhorn 1° v, Telepathy 4° d · Gravedigger's Call: Rouse Skeletons 5° d (CD 30)
- Habu's Cudgel: Fear 1° d (CD 24) · Heavenly Rolling Flames (coppia): Haste 3° d · Jax: Heroism 3° d
- Jian of Life's Duality: Harm o Heal 5° d (CD 30) · Life's Last Breath: Paralyze 9° d · Lion's Call: Locate 5° d
- Monarch: Dream Message 4° d · Piereta: Field of Life 9° d · Rat-Catcher Trident: Control Water 5° d
- Rime Foil: Phantom Prison 5° d (CD 22) · Scarlet Queen: Dispel Magic 5° d
- Searing Blade: Ignition 7° v; (Greater) 9° v (attacco dal Colpo) · Singing Sword: Courageous Anthem 1° m, Rallying Anthem 2° m, Counter Performance 1° o
- Songbird's Brush: Prismatic Spray 7° d (CD 34) · Sonic Tuning Mace: Noise Blast 4° d (CD 25); (Greater) 6° d (CD 30)
- Soulcutter: Weapon Storm 7° d · Spark Dancer: Fireball o Lightning Bolt 7° d (CD 30) · Spellender: Dispel Magic 4° d
- Storm Flash: Lightning Bolt 6° d (CD 33); (Greater) 8° d (CD 38) · Talonstrike Blade (Greater): Planar Tether 5° d (CD 34)
- Vine of Roses: Holy Light 3° d (attacco dal Colpo) · Whip of Compliance: Suggestion 4° v (CD 25)
- Elenco «effect» (l'attivazione riproduce l'incantesimo): Dazzling Shortbow (Revealing Light 2° d, CD 19), Gloaming Shard (Translocate 4° o), Lady's Knife (Status 2° d), Leydroth Spellbreaker (Dispel Magic 9° d, rango di controbilanciamento), Mattock of the Titans (Earthquake 8° d), Petrification Cannon (Petrify 6° o, CD 34), Radiant Lance (Holy Light 7° d), Tiger's Claw (Vision of Death 4° d, CD 28)

#### Armature e scudi registrati (23)

- Guardian Shield: Spiritual Guardian 5° d, senza tiri (`noRolls`)

- Amaranthine Pavise: Divine Wrath 4° d (CD 27) · Cursebreak Bulwark: Cleanse Affliction 8° d · Faerie Queen's Bower: Safe Passage 4° d
- Glorious Plate: Sanctuary 1° v · Helmsman's Recourse (Greater, Major): Water Walk 2° d · Hero's Plate: Heroism 3° d; (Greater) 6° d
- Kizidhar's Shield: Wall of Thorns 3° d, Heal 4° d · Life-Saver Mail: Breath of Life 5° d, Shield 5° v; (Greater) Shield 9° v
- Lion's Pelt (Chain, Leather): Message 1° o · Medusa's Scream: Petrify 6° d (CD 30; Greater 35) · Pillow Shield: Alarm 1° d
- Reef Heart: Coral Eruption 4° d; (Greater) 7° d · Tideplate: Water Walk 2° o · Tiger Shield: Ill Omen 1° d (CD 20)
- Warding Escutcheon: Cozy Cabin 3° d; (Greater) Resplendent Mansion 9° d

#### Da dove viene il rango

- Il paragrafo di attivazione lo dichiara: `itemSpells.census.test.ts` lo rilegge e lo confronta.
- Il testo non lo dichiara (`noRankInText`, 17 armi e 17 difese, con Guardian Shield): è il rango base dell'incantesimo, e il censimento lo pretende. Sono: Belimarius (Detonate Magic), Blessed Reformer (Protection e Calm; Calm sale al rango di focalizzazione del campione), Blink Blade, Chain of Command, Crimson Bluff, Final Rest, General's Word (Telepathy), Habu's Cudgel, Jax, Singing Sword (Counter Performance), Songbird's Brush, Dazzling Shortbow, Gloaming Shard, Lady's Knife, Mattock of the Titans, Petrification Cannon; Amaranthine Pavise, Glorious Plate, Helmsman's Recourse (2), Hero's Plate, Kizidhar's Shield (Wall of Thorns), Life-Saver Mail (2, Breath of Life), Medusa's Scream (2), Pillow Shield, Reef Heart, Tideplate, Tiger Shield, Warding Escutcheon (2).
- Controllati a mano (`checkedByHand`): Aerekostes «casts one of the following as a 3rd-rank spell»; Dragonfire Halfbow «heightened to 5th rank»; i due inni della Spada Canora, trucchetti senza rango scritto, al loro rango minimo (1 e 2); Spark Dancer «as a 7th-rank arcane spell»; Kizidhar's Shield (Heal) «cast at 4th rank by the shield»; Leydroth Spellbreaker 9°, non è un lancio: metà del livello dell'oggetto (17) per eccesso (Player Core p. 431).

#### Esclusi, con il motivo

- Crimson Brand: cambia solo l'area del proprio Invoke the Crimson Oath, non dà un incantesimo.
- Skeletal Claw: scatta su un incantesimo di evocazione di chi la impugna.
- Infiltrator's Accessory: è il bastone da passeggio a ricevere Disguise Magic.

`Pistol of Wonder` (tabella casuale) e `Golden Blade of Mzali` restano dov'erano (`otherCasts`, `notRows`).

### Benefici dei cuori incantati

- `data/spellheartBenefits.ts` (nuovo): tabella scritta a mano delle parti «Armor / Weapon» di 29 famiglie, per grado. `SPELLHEART_NOT_APPLIED` elenca ciò che resta fuori.
- `utils/spellheartPassives.ts` (nuovo): il beneficio vale solo con `getAffix(...).status === 'active'`; con un'armatura soppressa da una forma non vale.
- Rule element in `activeRules.ts`, `recalcModifiers.ts` (`processEquipmentBonuses`), `equipmentRules.ts`; runa (Piuma di Jyoti) e nota sull'esito in `strikeData.ts` e `weaponStrikeView.ts`.
- Resistenze, bonus di oggetto, tiri salvezza e prove con predicato (spunta sul tiro), Ingombro, olfatto.
- Con l'effetto di libreria «Phantasmal Doorknob - Weapon» acceso la nota sul critico resta una. Il Sigillo del Domatore a distanza resta all'effetto di libreria, che ha l'interruttore e i dadi.
- Quell'effetto tirava dadi sbagliati (1d6, 1d6, 2d6 invece di 1d6, 2d6, 3d6): errata in `data/errataSystem.ts`. Un test esistente di `weaponChoiceEffects.test.ts` si aspettava 2d6 per il Maggiore: riscritto sulla regola (description e Treasure Vault p. 124).
- `i18n`: sei voci `defense.custom.*` nuove.
- Fixture `OF4-mago-cuori-passivi-L12`; `OF3` rigenerata; `strikeDamage.json` aggiornato (solo aggiunte).
- `docs/MAPPA-APP.md`: riga «Oggetto che lancia un incantesimo» aggiornata.

## Comandi eseguiti (con risultato)

Tutti con `--poolOptions.forks.maxForks=2`, uno alla volta.

- Punto 1: `useTurnEffects.encounterEnd.dom`, `turnEffects`, `barbarianRageEnd`: 45 verdi; `gmSessionStorageQuota`, `allyTempHpRenew`: 26 verdi.
- Dopo l'unione: 149 file dell'area (oggetti, Colpi, ricalcolo, difese, fixture QA, cicli di import, `gameDataModuleScan`, glossario, i18n, RestModal): 4499 verdi, 30 saltati.
- Dopo l'ultima correzione: `itemSpells.spellheartPassives`, `qaFixtures`, `strikeDamageCaratterizzazione`, `weaponChoiceEffects`: 2895 verdi, 30 saltati; censimento e registro oggetti (5 file): 37 verdi; `itemSpells.spellheartPassives` e `itemSpells.weaponsDefenses`: 25 verdi.
- Dopo le correzioni della revisione finale: `weaponChoiceEffects`, `itemSpells.spellheartPassives`, `effectSuggestions`, `errataSystem`: 70 verdi; oggetti, censimento, registro, fixture QA e caratterizzazione dei Colpi (8 file): 2932 verdi, 30 saltati, un rosso del censimento sulla Leydroth, corretto; `itemSpells.weaponsDefenses` e censimento: 21 verdi.
- `tsc -b` pulito; `eslint` sui file toccati: nessun errore (in `errataSystem.ts` un avviso alla riga 628 su `bonus` non usato, non nelle mie righe).
- Al via del coordinatore, sulla punta `284f3566e`: `tsc -b` pulito; `check:delegato --base origin/lavoro/migliorie-6` VERDE (41 file cambiati, eslint 0 problemi su 33, 21 file di test; «area» saltata, manca `--allow`); `test:guardie` con l'audit: tutto verde in 578 s (principale 94 file, 5338 verdi e 32 saltati; audit 13 file, 185 verdi; isolati 3 file, 14 verdi).

## Checklist

1. Test rosso prima del fix: **sì**, vedi sotto.
2. Stringhe in entrambe le lingue: **sì**, note `note`/`noteIt` per ogni voce, frequenza «al minuto», `defense.custom.*`; non provate a schermo.
3. Nomi inglesi nell'interfaccia italiana: **sì**, distanze in metri; resistenze personalizzate tradotte (testo asserito nel test).
4. Slug e `_id`: **sì**, il registro usa il `_id` Foundry, che è l'id con cui il loader salva armi e oggetti; i cuori si riconoscono dal nome dell'oggetto.
5. Livello: **non applicabile** ai benefici (dipendono dal grado dell'oggetto); il rango di Calm segue il rango di focalizzazione del campione, quello dei trucchetti è fisso e testato.
6. Righe inerti nel pannello situazionale: **sì**, nessuna riga nuova nel pannello; i benefici condizionati diventano spunte sul tiro.
7. Dati calcolati non salvati nell'inventario: **sì**, la runa di Jyoti è virtuale (non scritta in `customization`).
8. Desktop e mobile: **sì** nel codice (la scheda mobile usa gli stessi pannelli); da guardare a 1440 e 375.
9. Doppia applicazione: **sì**, controllati gli effetti di libreria con lo stesso nome (due sovrapposizioni, corrette).
10. Il report dice quello che fa il codice: **sì**, conteggi letti dal registro e dai `pending`.
11. Regola dal manuale: **parziale**. Treasure Vault (Remastered) p. 124 per i cuori («A thrown melee weapon gets the melee weapon benefit», con un assert sul Pugnale, e i dadi del Sigillo); Player Core p. 431 per il rango di controbilanciamento; per il resto ho usato la `description` completa del JSON.
12. Advisor: vedi «Advisor».
13. Estensione ad altri oggetti: **sì**, un oggetto per voce nell'elenco sopra, con l'origine del rango in «Da dove viene il rango»; il test che li copre è `itemSpells.census.test.ts`. Le frasi di attivazione non sono ricopiate una per una.
14. Test di tutta l'area: **sì**, 149 file.
15. Tutte le strade dello stesso dato: **sì**, vedi «Altri lettori controllati».
16. Collisioni e doppioni: **sì**, coppia di ruote in una riga sola, Fireball/Lightning Bolt con un uso condiviso, nota sul critico non doppia.

## Test visti rossi prima del fix

- `useTurnEffects.encounterEnd.dom.test.tsx` › «il GM toglie il giocatore di turno al round 1: Sempre Pronto resta speso e l'attesa della Furia resta» e «lo stesso in una sessione dove l'iniziativa non è mai stata svuotata».
- `itemSpells.weaponsDefenses.test.ts`: al primo giro rossi tutti gli 11 di allora; poi rossi anche «l'uso settimanale dell'Ascia…» e «la Spezzaincantesimi di Leydroth controbilancia al 9° rango…».
- `SpellsPanel.guardianShield.dom.test.tsx`: i due test rossi senza registrazione e ancora rossi con la sola registrazione (la riga mostrava 3d8).
- `weaponChoiceEffects.test.ts` › «Sigillo del Domatore (…)»: rossi il Superiore (1d6 invece di 2d6) e il Maggiore (2d6 invece di 3d6).
- `itemSpells.spellheartPassives.test.ts`: 9 rossi su 12 prima del collegamento; «con l'effetto di libreria acceso… la nota resta una» visto rosso togliendo il filtro (2 note).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano e in inglese.

1. Importa `scripts/qa/fixtures/OF4-mago-cuori-passivi-L12.json`. Scheda «Difesa»: resistenza 5 «Danni non letali». Atletica: +1 di oggetto da «Magnetite Spinosa (Superiore)».
2. Stessa fixture, Colpo con la Spada Lunga: compare la scelta del danno della runa Vitalizzante (Piuma di Jyoti). Colpo con il Pugnale: sul critico la nota «Colpo critico: il bersaglio è Accecato fino alla fine del suo prossimo turno, poi è temporaneamente immune a questo accecamento per 24 ore.», una sola volta.
3. Stessa fixture: togli la Cotta di Maglia. Spariscono la resistenza e il +1 ad Atletica. Rimettila: tornano.
4. Importa `OF3-mago-cuori-incantati-L12.json`: in «Difesa» resistenza 5 «Tutti i danni dalle creature e dalle capacità con il tratto acqua» (il testo lungo non deve uscire dal riquadro a 375).
5. Sulla OF4 aggiungi «Lama Ustionante» dall'inventario e non impugnarla: in Incantesimi › «Concessi da oggetti» non c'è. Impugnala: c'è «Accensione» (EN Ignition), e il tiro di attacco dell'incantesimo ha lo stesso bonus del Colpo con quella spada.
6. Aggiungi e indossa «Armatura dell'Eroe»: «Eroismo» (Heroism), 3° rango, una volta al giorno; «Lancia» lo consuma e il riposo lo restituisce.
7. Aggiungi e impugna «Spada Canora»: i due inni sono «Una volta al minuto»; dopo il lancio compare «Disponibile di nuovo».
8. Aggiungi due «Fiamme Rotanti Celesti»: con una sola impugnata non c'è riga; con due, una riga di «Velocità» (Haste).
9. Aggiungi e impugna «Danzatrice di Scintille»: «Palla di Fuoco» (Fireball) e «Fulmine» (Lightning Bolt) al 7°; lanciandone uno, l'uso finisce per entrambi.
10. Stampa la pagina degli incantesimi con la Spada Canora impugnata: la frequenza «al minuto» è scritta.
11. Aggiungi e impugna «Spezzaincantesimi di Leydroth»: «Dissolvi Magia» al 9° rango, una volta al giorno.
12. Sulla OF4 aggiungi «Scudo Guardiano» e imbraccialo: riga «Guardiano Spirituale» al 5° rango, 1/1, colonna dei danni «—»; «Lancia» porta a 0/1 e non apre i dadi.
13. Sulla OF4 aggiungi e impugna un «Arco Corto», aggiungi «Sigillo del Domatore (Maggiore)» e applicalo all'arco; dagli effetti attivi aggiungi «Sigillo del Domatore - Arma a Distanza» scegliendo l'arco e quel grado; spunta sul Colpo la voce del bersaglio adiacente all'evocato: il sanguinamento persistente sul critico è 3d6.

## Non verificato

- Niente è stato guardato nel browser.
- Cuore su fasciature (guantoni) come arma ospite.
- Armi combinate: nei dati hanno una gittata, quindi l'app le tratta come armi a distanza; il manuale fa scegliere quando si applica il cuore, e l'app non offre la scelta (dedotto dal codice, nessun test).
- `WeaponsPanel` (`otherKeysWith`) legge le rune salvate sull'oggetto, non la runa data dal cuore.
- Le resistenze personalizzate sono segnate «condizionali», come le altre.

### Benefici dei cuori ancora da fare («dopo aver lanciato…»)

Non erano nel compito. Già attivabili dalla libreria degli effetti: Flaming Star, Grim Sandglass, Jolt Coil, Pickled Demon Tongue, Polished Demon Horn, Rime Crystal, Sanguine Fang, Spiny Lodestone, Thorn Triad e Trinity Geode (parte «Weapon»).

Senza interruttore: All-Seeing Eye W, Brightbloom Posy W, Cerebral Barbell W, Cheery Chime W, Clay Sphere W, Deathbane Crescent A+W, Desolation Locket W, Devilwing Badge W, Energizing Vial A+W, Enigma Mirror A+W, Five-Feather Wreath W, Foxglove Token W, Ghostcaller A+W, Heartmoss W, Hydrating Pinwheel W, Jester's Bell W, Judgment Thurible A+W, Lightweave Scarf W, Perfect Droplet W, Radiant Prism A+W, Resonating Fork W, Saurian Spike W, Silver Tongue W, Thirsty Chalice A+W, Thorn Triad A, Trinity Geode A, Wyrm Claw A+W, Wyrm Spindle A+W.

## Decisioni

- Arma, scudo e armatura lanciano solo in uso (`inUse`), come i cuori applicati: le attivazioni chiedono di impugnarli o indossarli.
- Fiamme Rotanti Celesti: servono due ruote impugnate, un uso per la coppia.
- Aerekostes: i tre Punti Mitici diventano tre lanci al giorno in comune.
- Applicata la correzione di S della #705 al lettore del censimento, con le stesse righe.
- Lettore del censimento (`activationText.ts`): ora legge anche «from the …» fra il nome e il rango, entro la frase. Così controlla davvero i ranghi di Arboreal's Revenge, Castrovel's Beacon, Searing Blade (due) e Blade of the Black Sovereign, invece di tenerli fra le eccezioni. La voce a mano del Frammento del Terzo Sigillo (#706) diventava superflua ed è tolta.
- Benefici dei cuori in una tabella a mano e non dagli effetti Foundry, che hanno chiavi sbagliate o mancanti.
- Non applicati: Brightbloom Posy (armatura: parlare con i fiori, nessun numero), Vigilant Eye (armatura: dipende dal livello della creatura nascosta, che la scheda non conosce; arma: cambia la CD della prova piatta, che l'app non tira), Sigillo del Domatore a distanza (effetto di libreria).
- Unione: tenuta la correzione degli usi settimanali già sul ramo di integrazione, tolta la mia.
- Scudo Guardiano registrato (Spiritual Guardian, 5° rango, al giorno) con `noRolls`: il suo guardiano «can't attack», quindi la riga non ha danni, «Lancia» spende l'uso senza aprire i dadi e non compaiono i numeri di chi lancia.

### Nomi italiani nuovi delle attivazioni (31, traduzioni mie, da approvare)

| Inglese | Italiano | Oggetto |
|---|---|---|
| Spell Reserve | Riserva di Incantesimi | Aerekostes |
| Arboreal's Grace | Grazia dell'Arboreo | Arboreal's Revenge |
| Starlight Burst | Esplosione di Luce Stellare | Castrovel's Beacon |
| Will of the Commander | Volontà del Comandante | Chain of Command |
| Shimmer Step | Passo Scintillante | Crimson Bluff |
| Swap Places | Scambio di Posto | Crimson Bluff |
| Dragon's Arrow | Freccia del Drago | Dragonfire Halfbow |
| Cut Cruelty | Recidere la Crudeltà | Fearcutter |
| Battlefield Broadcast | Trasmissione dal Campo di Battaglia | General's Word |
| Call the Fallen | Richiamare i Caduti | Gravedigger's Call |
| Speed of Heaven | Velocità Celeste | Heavenly Rolling Flames |
| Burst of Duality | Esplosione di Dualità | Jian of Life's Duality |
| Find the Pride | Trovare il Branco | Lion's Call |
| Shoot Fire | Sparare Fuoco | Searing Blade |
| Cacophony | Cacofonia | Sonic Tuning Mace |
| Soulcutting Storm | Tempesta Tagliaanime | Soulcutter |
| Lightning Stab | Affondo Folgorante | Storm Flash |
| Grasping Talons | Artigli Ghermitori | Talonstrike Blade (Greater) |
| Show Yourself! | Mostrati! | Dazzling Shortbow |
| Umbral Jaunt | Balzo Umbratile | Gloaming Shard |
| Dispelling Blast | Raffica Dissolvente | Leydroth Spellbreaker |
| Basilisk Beam | Raggio del Basilisco | Petrification Cannon |
| Tiger Shot | Colpo della Tigre | Tiger's Claw |
| Personal Legend | Leggenda Personale | Hero's Plate |
| Secure Site | Mettere al Sicuro il Campo | Kizidhar's Shield |
| Second Chance | Seconda Possibilità | Life-Saver Mail |
| Shielding Light | Luce Protettiva | Life-Saver Mail |
| Contact Ally | Contattare un Alleato | Lion's Pelt |
| Petrifying Gaze | Sguardo Pietrificante | Medusa's Scream |
| Ride the Waves | Cavalcare le Onde | Tideplate |
| Tiger's Eyes | Occhi di Tigre | Tiger Shield |

## Altri lettori controllati

- Elenco degli incantesimi degli oggetti: scheda Innati, stampa, statistiche e modificatori del tiro, riposo (usi settimanali), effetti suggeriti e forme da battaglia (leggono lo stesso elenco).
- Regole dei cuori: `getActiveRules`, `processEquipmentBonuses`, limiti di Ingombro, riga del Colpo (`getStrikeLine` e `buildWeaponStrikeView`).

## Visto di passaggio

- `components/desktop/SessionPanel.tsx` (effetto su `currentTurn` vuoto): il GM che toglie il combattente di turno perde la storia di fine turno usata da «Turno precedente» (`turnEndTicks`).
- Le note degli oggetti nella scheda Innati sono solo un suggerimento al passaggio del mouse: sul telefono non si leggono.
- Il blocco delle opzioni sugli incantesimi nell'inventario esiste solo per gli oggetti generici, non per armi e armature.
- Alla base `strikeDamage.json` non aveva la fixture FT9: ora c'è.

## Sovrapposizioni

#705 (`fix-oggetti-investiti`) e `fix-innati-limiti` sono entrati nel ramo di integrazione e uniti qui; conflitti in `RestModal.tsx` e `itemGrantedSpellList.ts` risolti tenendo la loro versione.

Seconda unione (`d0b4d1654`, `fix-scudi-effetti`): git non ha segnalato conflitti, ma il risultato non compilava. Il loro `endedTurnKey` chiamava `isInitiativeResetTransition`, tolta dal punto 1. Ora usa `isEncounterEndTransition` e in più non conta come fine turno il turno vuoto al round 1 (il loro test resta com'era); il reset di combattimento dipende solo da «Svuota iniziativa». Dopo l'unione: `tsc -b` pulito; 115 file dell'area: 4188 verdi, 31 saltati, 12 rossi per i dati generati vecchi (`spellShieldEffects`, `qaFixtures`, `effectSuggestions`); rigenerati i dati, quei tre file: 2940 verdi, 31 saltati.

## Revisione della #707

- B1 (Guardian Shield): fatto. Dopo la correzione: spell panel, stampa, registro, fixture QA, i18n e glossario (88 file): 4013 verdi, 31 saltati; `tsc -b` pulito.
- M1 (trucchetti a rango scritto con il meccanismo della #706): fatto con l'unione di `cd7aa28f4`. Tolti `cantripRank`, `cantripRanks` e `heightenFixedCantrip`; trucchetti con `rank: N`; restano le due frequenze `minute` e `recharge`. Nove file in conflitto: `MAPPA-APP.md`, `InnateSpellsTab.tsx`, `spellGrantingItems.ts`, `en.ts`, `it.ts`, `itemGrantedSpellList.ts`, `printSpellPage.ts`, `spellHeightening.ts`, `spellRollModifiers.ts`. In `itemGrantedSpellList.ts` il ciclo è quello della #706 (`moreRows`), con la causa del campione, il rango di focalizzazione e `noRolls`.
- Dopo l'unione: censimento, registro, oggetti, spell panel, stampa, evocazioni, fixture QA, caratterizzazione dei Colpi, RestModal, i18n, glossario, cicli di import (126 file): 4585 verdi, 31 saltati; `tsc -b` pulito; `eslint` sui file toccati senza errori.

## Advisor

Consultato a lavoro finito. Rilievi, tutti trattati: dadi del Sigillo del Domatore nella libreria (corretti); assert mancante sull'arma da lancio (aggiunto); testo vecchio nella ricetta 2 e nomi solo inglesi (corretti); origine dei ranghi non dichiarati (aggiunta, e corretta la Leydroth); conteggio dei test rossi (riscritto).
