# Testi dei racket, debilitazioni e Colpo Magistrale

## Esito

Primo giro in `19affd112`, secondo in `5c3ba68d7`. Le tabelle per il QA includono le modifiche del terzo giro.

## Terzo giro

Solo testi sul ramo `claude/codex-furfante`, base `5c3ba68d7`, senza commit. In `RogueModal` il promemoria dei 2d6 dipende dalla disponibilità di `precision-damage`, anche a casella vuota. La scelta indica quale debilitazione infliggere. La spunta sull'arma riguarda gli attacchi successivi. Nessun cambiamento ai dadi o al salvataggio.

Il selettore del Vendicatore in `classSpecializations.ts` ora include Furtività come la panoramica. War of Immortals p. 58, «trained in Intimidation, Religion, Stealth». In `rogueDebilitations.ts` la spunta critica e il suffisso iniziano col nome del talento. La CD resta quella del Ladro anche in seconda classe. Player Core p. 175, «save against your class DC» e «an additional 2d6 precision damage from your attacks».

In `src/data/i18n` ho confrontato ogni frase con il pacchetto generato o con il campo `en` della creatura. Il glossario alla riga 213 dà «copertura minore». Sono 25 occorrenze in 22 descrizioni, incluse due etichette di collegamento. In Shared Prey (riga 4482) «Cacciare la Preda» ricorre sia nei benefici sia nella durata. In Methodical Debilitations (4595) «can't flank or contribute to allies' flanking» corrisponde a «non può fiancheggiare né contribuire al fiancheggiamento degli alleati».

| Catalogo e righe | Riscontro per la copertura minore |
|---|---|
| actions 1030 | Corpse Crenellation, corpo del nemico a terra |
| equipment-combat 399, 924 | Siege Shield, creatura Grande. Shining Shield, aumento a standard |
| equipment 7652, 8774 | Sandalwood Fan, protezione per 1 round. Golden-Cased Bullet (Standard), bonus alla CA ignorato |
| equipment 9165, 10118 | Pinpoint Arrowhead e Wind-up Wings (Homing), due passaggi di grado per oggetto. «Di un grado inferiore» resta invariato |
| feats 4595, 5317, 5427 | Methodical Debilitations, bonus negato. Ceaseless Shadows, aumento a standard. Switcheroo, successo |
| feats 5624, 6623, 7163 | Pride Hunter, alleati. Construct Shell, in sella. Verdant Presence, sottobosco leggero |
| feats 8229, 8437, 8461, 9907 | Forge-Blessed Shot, i tre gradi. Sniping Duo Dedication, Colpi della coppia. Turpin Rowe Lumberjack Dedication, alberi. We Are One, spazio condiviso |
| spells 2557, 2777 | Manifest Will, tradizione occulta. Osseous Cage, attacchi attraverso la gabbia |
| creatures-evoc e05 90, mc t04 57, tranche l10 132 | Piercing Shot, sia il requisito sia la copertura ignorata. Perfect Aim e Sentry's Aim, copertura ignorata |

Altri lettori controllati: `getSpecializationById`, `RogueModal`, `getAvailableDebilitations`, `getDebilitatingStrikeModifiers`, `getWeaponOptionalModifiers`, `OptionalModifierTicks`, `applyArmedModifiers` e `getContentDescriptionIt`. Identificatori, campi inglesi delle creature e collegamenti Foundry invariati.

## Secondo giro

B1082–B1089. Sul ramo `claude/codex-furfante`, base `19affd112`, senza commit. La casella nel Ladro sceglie quale debilitazione infliggere al prossimo bersaglio. La spunta sull'arma applica i dadi contro chi ha già subito l'effetto. Il giocatore decide se il marchio vale ancora. Il cambio di scelta lascia armata la spunta, il tiro la consuma. Una sola copia dal 10° con il talento attivo, anche con due scelte e in seconda classe. Nessuna copia nel pannello situazionale. La regola Foundry resta esclusa in `situationalEffects.ts`.

Riferimenti del primo giro confermati sulle descrizioni del pacchetto generato e sui manuali locali. Player Core p. 167, «an agile or finesse unarmed attack». Per il Furtivo basta uno dei due tratti. War of Immortals p. 58, «in addition to the weapons listed in the sneak attack class feature». Il requisito della preda nell'errata riguarda l'estensione. Calcolo invariato, verificato con Pugnale di Pharasma, Arco Lungo di Erastil e Scimitarra di Sarenrae. Advanced Player’s Guide p. 134, «as a bonus feat» e «must meet its other prerequisites». Le altre citazioni e le eccezioni sono nella tabella delle fonti sotto.

### Testi esatti della finestra e del selettore

`{dc}` indica la CD della Canaglia. Nelle righe di esempio del tiro è 29.

| Dove | IT | EN |
|---|---|---|
| Vendicatore, selettore | Segui una divinità e sei addestrato in Intimidazione, Religione, Furtività, nell'abilità divina della tua divinità, nella sua arma preferita e nelle armature medie. Contro la tua preda, alle armi ammesse per l'Attacco Furtivo si aggiunge quella preferita. La sua specializzazione critica si applica contro bersagli Impreparati. Perdi Attacco Improvviso e ottieni Cacciare la Preda. Dedizione del Vendicatore è il tuo talento di classe di 2° livello. La Forza può essere il tuo attributo chiave. | You follow a deity and are trained in Intimidation, Religion, Stealth, your deity's divine skill, its favored weapon and medium armor. Against your prey, the favored weapon also qualifies for Sneak Attack. Its critical specialization applies against off-guard targets. You lose Surprise Attack and gain Hunt Prey. Avenger Dedication is your 2nd-level class feat. Strength can be your key attribute. |
| Vendicatore, panoramica e dettaglio | Segui una divinità e sei addestrato in Intimidazione, Religione, Furtività, nell'abilità divina della tua divinità (un'altra abilità a scelta se l'hai già) e in armatura media. Sei addestrato nell'arma preferita della tua divinità e, ogni volta che un privilegio di classe ti concede competenza esperta o superiore con le armi semplici o marziali, la ottieni anche con quell'arma. Puoi infliggere danno da Attacco Furtivo alla tua preda con l'arma preferita della divinità, oltre alle armi normalmente ammesse per l'Attacco Furtivo. Quando ottieni un successo critico con essa contro un bersaglio Impreparato, applichi il suo effetto di specializzazione critica. Ottieni l'azione Cacciare la Preda al posto di Attacco Improvviso. Dedizione del Vendicatore è il tuo talento di classe di 2° livello. Puoi scegliere Forza come attributo chiave. Quando ottieni Maestria con armature leggere (esperta o maestra), ottieni la stessa competenza con l'armatura media. | You follow a deity and are trained in Intimidation, Religion, Stealth, your deity's divine skill (another skill of your choice if you already have it) and medium armor. You are trained in your deity's favored weapon, and whenever a class feature grants you expert or greater proficiency with simple or martial weapons, you gain it with that weapon too. You can deal sneak attack damage to your prey with your deity's favored weapon in addition to the weapons that normally qualify for Sneak Attack. When you critically succeed with it against an off-guard target, you apply its critical specialization effect. You don't gain Surprise Attack. You gain the Hunt Prey action instead. Avenger Dedication is your 2nd-level class feat. You can choose Strength as your key attribute. When you gain light armor expertise or mastery, you gain the same proficiency in medium armor. |
| Divinità e arma preferita | Sei addestrato nell'arma preferita della tua divinità e nella sua abilità divina. Per l'Attacco Furtivo contro un bersaglio Impreparato, devi designarlo come preda solo se l'arma preferita non è già ammessa. Se è agile, accurata o a distanza, valgono le regole normali. La specializzazione critica richiede un bersaglio Impreparato anche se non è la tua preda. Dedizione del Vendicatore occupa il posto del talento di classe di 2° livello. Cacciare la Preda sostituisce Attacco Improvviso. | You are trained in your deity's favored weapon and divine skill. To Sneak Attack an off-guard target, you must designate it as your prey only if the weapon wouldn't normally qualify. Agile, finesse and ranged weapons follow the usual rules. Critical specialization requires an off-guard target even if it isn't your prey. Avenger Dedication takes your 2nd-level class feat slot. Hunt Prey replaces Surprise Attack. |
| Cacciare la Preda / Hunt Prey | Designa una creatura che vedi o senti o di cui segui le tracce durante l'esplorazione. Ottieni un bonus di circostanza +2 a Individuare (Percezione) e Seguire Tracce (Sopravvivenza) contro di essa e ignori la penalità agli attacchi a distanza contro di essa entro il secondo incremento di gittata. Dura finché designi un'altra preda o fino ai preparativi giornalieri successivi. | Designate one creature you can see or hear, or are tracking during exploration. You gain a +2 circumstance bonus to Seek (Perception) and Track (Survival) against it and ignore the penalty for ranged attacks against it within your second range increment. This lasts until you designate another prey or your next daily preparations. |
| Stratega | Sei addestrato in Società e in un'abilità aggiuntiva scelta tra Arcano, Natura, Occultismo o Religione. Quando identifichi con successo una creatura usando Ricordare Conoscenze, quella creatura è Impreparata contro i tuoi attacchi fino all'inizio del tuo prossimo turno. Se ottieni un successo critico, è Impreparata contro i tuoi attacchi per 1 minuto. | You are trained in Society and one additional skill chosen from Arcana, Nature, Occultism, or Religion. When you successfully identify a creature using Recall Knowledge, that creature is off-guard against your attacks until the start of your next turn. If you critically succeed, it's off-guard against your attacks for 1 minute. |
| Truffatore Mistico, selettore | Scegli un archetipo multiclasse con talenti di incantesimi base, esperto e maestro. Ottieni la sua Dedizione come talento bonus. Puoi ignorare il prerequisito di livello, ma devi soddisfare tutti gli altri prerequisiti. | Choose a multiclass archetype with basic, expert, and master spellcasting feats. You gain its dedication as a bonus feat. You can ignore its level prerequisite but must meet all other prerequisites. |
| Attacco Furtivo, condizioni | Attacchi senz'armi agili o accurati | Agile or finesse unarmed attacks |
| Colpo Debilitante, 9°–14° | Scegli le debilitazioni da infliggere (max 1). Quando un tuo Colpo colpisce un bersaglio Impreparato e infligge danni, puoi applicarle come azione gratuita. Sul bersaglio sostituiscono le debilitazioni precedenti e di norma durano fino alla fine del tuo prossimo turno. | Choose which debilitations to inflict (max 1). When your Strike hits an off-guard target and deals damage, you can apply them as a free action. They replace previous debilitations on that target and normally last until the end of your next turn. |
| Con Debilitazioni Precise | Per un bersaglio già debilitato, trovi sempre i 2d6 tra le spunte dell'arma. | The 2d6 checkbox for an already debilitated target is always available on your weapon. |
| Dal 15°, dopo lo stesso testo con «max 2» | Se ne applichi due insieme, rimuoverne una le rimuove entrambe. | If you apply two together, removing one removes both. |
| Precisione | +2d6 danni di precisione dai tuoi attacchi successivi | +2d6 precision damage from your subsequent attacks |
| Sanguinamento | 3d6 danni persistenti da sanguinamento | 3d6 persistent bleed damage |
| Copertura | Niente bonus di circostanza alla CA da Alzare lo Scudo o copertura minore/standard. Solo +2 da copertura maggiore o Andare in Copertura | No circumstance bonus to AC from Raise a Shield or lesser/standard cover. Only +2 from greater cover or Take Cover |
| Critica | TS su Tempra contro CD di classe (Incapacitazione), dal risultato migliore al peggiore: nessun effetto / Rallentato 1 / Rallentato 2 / Paralizzato [Solo sul colpo critico] | Fortitude save vs class DC (incapacitation), best to worst: unaffected / Slowed 1 / Slowed 2 / Paralyzed [Only on a critical hit] |
| Colpo Magistrale / Master Strike, dal 19° | Quando un tuo Colpo colpisce un bersaglio Impreparato e infligge danni, puoi usare questa azione gratuita al posto di Colpo Debilitante. Il bersaglio effettua un TS su Tempra contro la tua CD di classe {dc} (Incapacitazione). Con un successo critico, nessun effetto. Con un successo è Indebolito 2 fino alla fine del tuo prossimo turno. Con un fallimento è Paralizzato per 4 round. Con un fallimento critico scegli se è Paralizzato per 4 round, Privo di Sensi per 2 ore o ucciso. Dopo il TS è immune al tuo Colpo Magistrale per 1 giorno. | When your Strike hits an off-guard target and deals damage, you can use this free action instead of Debilitating Strike. The target attempts a Fortitude save against your class DC {dc} (incapacitation). On a critical success it is unaffected. On a success it is Enfeebled 2 until the end of your next turn. On a failure it is Paralyzed for 4 rounds. On a critical failure you choose whether it is Paralyzed for 4 rounds, Unconscious for 2 hours, or killed. After the save it is immune to your Master Strike for 1 day. |

### Carta dell'arma, finestra dei dadi e tiro

| Dove | IT | EN |
|---|---|---|
| Spunta da 2d6 | +2d6 Precisione Debilitazioni Precise (solo se: Bersaglio marcato: Debilitazioni Precise) | +2d6 Precision Precise Debilitations (only if: Marked target: Precise Debilitations) |
| Suffisso del danno | (+2d6 precisione Debilitazioni Precise) | (+2d6 precision Precise Debilitations) |
| Spunta critica | Debilitazione Critica – Tempra CD 29, Rallentato 1/2 o Paralizzato [Solo sul colpo critico] (solo se: Impreparato) | Critical Debilitation – Fortitude DC 29, Slowed 1/2 or Paralyzed [Only on a critical hit] (only if: Off-guard) |
| Suffisso sul critico | (Debilitazione Critica – Tempra CD 29, Rallentato 1/2 o Paralizzato) | (Critical Debilitation – Fortitude DC 29, Slowed 1/2 or Paralyzed) |
| Spunta copertura | Debilitazioni Metodiche – scudo e copertura (solo se: Impreparato) | Methodical Debilitations – shield and cover (only if: Off-guard) |
| Suffisso copertura | (Debilitazioni Metodiche – scudo e copertura) | (Methodical Debilitations – shield and cover) |
| Pulsante separato, nome accessibile | Danno persistente 3d6 sanguinamento - Debilitazione Sanguinaria | Persistent damage 3d6 bleed - Bloody Debilitation |
| Etichetta con lo stocco | Danno persistente: Stocco - Debilitazione Sanguinaria | Persistent damage: Rapier - Bloody Debilitation |

Il pulsante invia `3d6 persistent bleed` una sola volta, senza moltiplicatore del critico. Il tipo può comparire come icona. I due promemoria a valore zero lasciano invariato il danno. Se si usano entrambi sul critico, il tiro li elenca fra le stesse parentesi, separati da una virgola. Eliminati `getScoundrelOffGuardDuration` e `getMastermindOffGuardDuration`, privi di chiamanti.

Altri lettori controllati: oltre a quelli del primo giro, `classSpecializations`, `getSneakAttackTooltip`, `armedTickSync`, `buildWeaponStrikeView`, `generalPanelModifiers`, `optionalModifierLabel`, `persistentStrikeButtons` e `PersistentStrikeButtons`. La mappa §2.9 riporta il percorso aggiornato.

## File e comportamento

`src/utils/rogueRacketData.ts` alimenta sia la panoramica sia il dettaglio di `RogueModal`. In `src/i18n/en.ts` e `it.ts` sono allineati i promemoria della stessa finestra. Le citazioni brevi sono estratti delle description JSON, senza i collegamenti Foundry.

| Testo | Esito e fonte |
|---|---|
| Furfante, Fintare | B1073. Player Core pp. 166 e 239. «against your melee attacks until the end of your next turn», al critico «against all melee attacks until the end of your next turn». Passo gratuito «immediately after the Feint» anche se fallisce, con arma da mischia agile o accurata. |
| Fintare ordinario | Invariato. Entro portata, Inganno contro CD di Percezione. Successo per il prossimo attacco in mischia del PG entro il turno corrente, critico per i suoi attacchi in mischia fino a fine turno successivo. Al fallimento critico è il PG a esporsi agli attacchi in mischia del bersaglio fino a quella scadenza. Player Core p. 239. |
| Stratega | Corretto. «successfully identify a creature» con Ricordare Conoscenze. Fino a inizio turno successivo, al critico «against your attacks for 1 minute», inclusi quelli a distanza. Player Core p. 166. |
| Picchiatore | Corretto. Player Core pp. 166 e 168. Limiti inclusivi d8 semplice e d6 marziale/avanzata per l'estensione del Furtivo, «Apply any abilities that alter the damage die size first». Specializzazione sul critico «if the target is off-guard to you». Armatura media addestrata al 1°, «expert proficiency in medium armor» al 13° e «master proficiency in medium armor» al 19°, come la leggera. |
| Ladro | Corretto. «you can add your Dexterity modifier» al posto di Forza, solo in mischia con arma o attacco senz'armi accurato. Player Core p. 167 e [racket su AoN](https://2e.aonprd.com/Rackets.aspx). La scheda usa il risultato migliore. |
| Truffatore Mistico | Corretto. «you must meet its other prerequisites». Solo il livello della Dedizione è dispensato. Imbroglione Magico dal 2°. [Advanced Player’s Guide p. 134 su AoN](https://2e.aonprd.com/Rackets.aspx?ID=4), TXT assente. |
| Vendicatore | Corretto. War of Immortals p. 58. Furtività inclusa, competenza dell'arma da «a class feature», Dedizione «as your 2nd-level class feat». Il TXT omette «to your prey» per il Furtivo con l'arma preferita. Prevalgono [AoN](https://2e.aonprd.com/Rackets.aspx?ID=10) e JSON. La spunta mostra preda e Impreparato per le armi ammesse solo dal racket. La specializzazione critica richiede Impreparato anche senza preda. |
| Preda del Vendicatore | Corretto. Player Core pp. 154–155. Anche «tracking the prey during exploration». Bonus e gittata riguardano quella preda. Alla sostituzione «the prior creature loses the designation», altrimenti fino ai preparativi successivi. |

<a id="debilitazioni-e-colpo-maestro"></a>

### Debilitazioni e Colpo Magistrale

| Testo | Esito e fonte |
|---|---|
| Colpo Debilitante, 9° | Integrato. «Your Strike hits an off-guard creature and deals damage». Azione gratuita, sostituisce le precedenti, di norma «until the end of your next turn». Player Core pp. 167–168. |
| Doppia Debilitazione, 15° | Integrato. Due contemporanee, «removing one removes both» sul bersaglio. Le caselle della scheda scelgono le opzioni da offrire, non rimuovono condizioni del nemico. Player Core p. 168. |
| Indebolito 1 | Conforme, base, Player Core p. 168. |
| Velocità | Conforme, base, penalità di status a tutte le Velocità, 10 piedi o 3 m. Player Core p. 168. |
| Sbigottito 1 | Conforme, Eldritch Debilitations 10°, JSON e [riscontro SRD](https://pf2.d20pfsrd.com/feat/eldritch-debilitations/). TXT Advanced Player’s Guide assente. |
| Divieto di Passo | Conforme, Eldritch Debilitations 10°, medesime fonti. |
| Spaventato 1 | Conforme, Heartless Debilitations 10°, Lost Omens High Seas pp. 64–65. |
| Debolezza a sanguinamento e veleno | Conforme, 5 a entrambi, Heartless Debilitations 10°, High Seas pp. 64–65. |
| Divieto di reazioni | Conforme, Tactical Debilitations 10°, Player Core p. 175. |
| Divieto di fiancheggiare o contribuire | Conforme, un'unica voce con Tactical o Methodical Debilitations 10°, Player Core p. 175. |
| Copertura | Corretto, Methodical Debilitations 10°. Niente bonus di circostanza alla CA da scudo alzato o copertura minore/standard, «+2 circumstance bonus to AC only from greater cover or Taking Cover». Player Core p. 175. |
| Maldestro 1 | Conforme, Vicious Debilitations 10°, Player Core p. 175. |
| Debolezza fisica | Conforme, 5 a un tipo a scelta tra contundente, perforante e tagliente. Vicious Debilitations 10°, Player Core p. 175. |
| Impreparato | Conforme, Precise Debilitations 10°, Player Core p. 175. |
| Danno di precisione | Corretto, Precise Debilitations 10°, Player Core p. 175. «The target takes an additional 2d6 precision damage from your attacks». Solo sugli attacchi successivi contro il bersaglio già debilitato. La regola Foundry richiede `target:mark:precise-debilitations`. Eliminata la seconda spunta generica. |
| Sanguinamento | Conforme, Bloody Debilitation 12°. Il JSON dice «The target takes @Damage[3d6[bleed]] damage». [AoN](https://2e.aonprd.com/Feats.aspx?ID=4967) e Player Core p. 175 confermano il persistente. Tiro separato senza raddoppio. |
| Debilitazione Critica | Integrato, 12°, Player Core p. 175. Solo su colpo critico. Tempra contro CD di classe, Incapacitazione. «Critical Success The target is unaffected», poi Rallentato 1, Rallentato 2, Paralizzato, fino a fine turno successivo. |
| Enduring Debilitation | Nessuna voce autonoma da aggiungere. Eccezione alla durata, 20°, una volta al minuto per 1 minuto. JSON di Broken Promises, TXT non reperito. |
| Colpo Magistrale | Corretto, 19°, Player Core pp. 168–169 e 414–415. Stesso innesco di Colpo Debilitante, una sola risposta. Tempra contro CD di classe, Incapacitazione. Nessun effetto, «Enfeebled 2 until the end of your next turn», Paralizzato per 4 round, oppure al fallimento critico scelta tra la stessa paralisi, «Unconscious for 2 hours, or killed». Dopo il TS «temporarily immune to your Master Strike for 1 day». |

Altri lettori controllati: `ClassModalHost`, `RogueModal`, `classFeatureDescriptionsIt/rogue.ts`, `rogueRacket`, `rogueChoices`, `rogueEldritchTrickster`, `rogueAvenger`, `pf2e-math`, `rogueSneakAttack`, `rogueDebilitations`, `classProficiency`, `situationalEffects`, `weaponOptionalModifiers`, `OptionalModifierTicks` e `optionalRollStore`. I flag Fintare e Ricordare Conoscenze attivano solo le note. Nessuno stato del nemico salvato nella scheda.

## Comandi eseguiti

Vitest con `run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con `timeout`.

### Verifiche del terzo giro

- Ladro, selettore, CD di seconda classe e prove collegate ai nomi e agli identificatori. Su 46 file, 1.330 prove superate, due saltate in `druidSimpleFeats.featId` e una fallita in `rogueTestiQaFinale` in 101,40 s (limite 480 s). Riuscita alla ripetizione dopo la correzione del conteggio descritta sotto.
- `src/i18n/`, `src/data/i18n/`, `rogueTestiQaFinale`, `importCycles`, `creatureTextGuards`, `bugRegistryAreas` e `qaFixtures`. Tutti i 55 file verdi in 236,02 s (limite 540 s), 4.157 prove superate e 32 saltate nelle fixture. Inclusi i quattro casi di `rogueTestiQaFinale` e i due di `debilitazioniEPreda`.
- `--config vitest.isolated.config.ts src/data/i18n/index.test.ts`, due verdi in 13,05 s (limite 120 s). Verificata la presenza nei risultati di tutti i 51 file di test delle due cartelle i18n. Contando una volta sola il file ripetuto, **101 file, 5.486 prove superate, 34 saltate, nessun errore residuo nei test**.
- `eslint --no-cache` sui dieci file TS/TSX senza errori o avvisi (limite 150 s). `git diff --check` pulito. Nessuna delle tre varianti di copertura o di «Caccia la Preda» rimasta nei cataloghi controllati.
- `tsc -p <scratchpad>/tsconfig-furfante3-codex.json --pretty false` sui dieci file, dichiarazioni e dipendenze senza emissione (limite 240 s). Con ES2020 si ripetono i tre TS2550 del secondo giro in `errataSystem.ts:2252`, `gmCheatSheet.ts:50` e `recalcAbilitiesSkills.ts:582`. Nessun errore nei file modificati. Con `--lib ES2022,DOM,DOM.Iterable` il comando passa. Configurazione del progetto invariata.
- `test:guardie` completo non eseguito (0 s). Nessuna PR prevista. Comandi mirati anche al posto di `check:delegato` per mantenere il limite di due processi, la cache disattivata e il controllo dei tipi sui soli file interessati.

### Secondo giro

- Ladro, effetti situazionali, spunte armate, carta, finestra dei dadi e test collegati a nomi e identificativi. 61 file, 1.285 prove superate in 174,06 s (limite 510 s), compresi i 30 casi della finestra e i 24 di `situationalRowNames`.
- `src/i18n/`, `src/data/i18n/`, `importCycles`, `bugRegistryAreas`, `qaFixtures`, `nomiPrivilegiTalentiParita`, `rollAtomEnglish`, `archetypeLabels`, `optionalModifierLabel`, `classFeatureDescriptionsIt`. 57 file, 5.166 verdi in 151,69 s (limite 540 s), inclusi i 9 casi di `importCycles`. Saltate 32 prove delle fixture e una delle descrizioni.
- Altri lettori, prerequisiti, scheda delle armi e pulsanti del persistente. 17 file, 304 verdi in 64,32 s (limite 240 s). `--config vitest.isolated.config.ts src/data/i18n/index.test.ts` per l'unico file delle due cartelle i18n escluso dalla configurazione principale, 2 verdi in 16,39 s (limite 120 s).
- Totale verificato sugli elenchi di Vitest, 136 file distinti, **6.757 prove superate, 33 saltate, 0 fallite**.
- `eslint --no-cache` sui dodici file TS/TSX, zero errori e avvisi (limite 150 s). `git diff --check` pulito. Nessun test nuovo escluso o in modalità esclusiva.
- `tsc -p <scratchpad>/tsconfig-furfante2-codex.json --pretty false` sui dodici file, dichiarazioni e dipendenze, senza emissione (limite 240 s). Con le librerie ES2020 del progetto tre TS2550 in dipendenze invariate, nessuno nel diff. `replaceAll` in `errataSystem.ts:2252` e `recalcAbilitiesSkills.ts:582`, `Object.hasOwn` in `gmCheatSheet.ts:50`. Stesso comando con `--lib ES2022,DOM,DOM.Iterable` verde. Configurazione del repository invariata.
- `test:guardie` come script completo non eseguito (0 s). Nessuna PR prevista. Le guardie dei testi sono eseguite con Vitest direttamente per rispettare `--no-cache`. Anche i controlli di `check:delegato` sono separati perché lo script imposta tre fork e usa la cache.

### Primo giro (storico)

- Primo giro verde sul Ladro, 18 file e 142 prove in 50,29 s.
- `src/i18n/`, `src/data/i18n/`, `importCycles`, `bugRegistryAreas` e `qaFixtures` con la configurazione principale, 52 file, 4.139 verdi e 32 saltate nelle fixture in 214,52 s. I 9 controlli di `importCycles` sono verdi.
- Dopo il fix dell'etichetta del tiro, Ladro, spunte, lettori e test trovati per nome, slug o ID, inclusi `situationalEffects`, `weaponOptionalModifiers`, `importCycles` e `bugRegistryAreas`. 70 file, 2.515 verdi e una saltata in `classFeatureDescriptionsIt.test.ts` in 167,20 s. Verdi tutte le 26 prove in `RogueModal.scelte.dom.test.tsx`, comprese le 20 nuove.
- `--config vitest.isolated.config.ts src/data/i18n/index.test.ts`, unico file di queste due cartelle escluso dalla configurazione principale. Due verdi in 14,42 s.
- Totale senza contare due volte i file rilanciati, 121 file, 6.645 prove superate e 33 saltate.
- `timeout 150s node node_modules/eslint/bin/eslint.js --no-cache` sui sette file TS/TSX del diff e `timeout 240s node node_modules/typescript/bin/tsc --project …/scratchpad/tsconfig-furfante-codex.json --pretty false` sugli stessi file con dichiarazioni del progetto, senza emissione. Entrambi verdi. `git diff --check` pulito.
- `test:guardie` non eseguito (0 s). Nessuna PR prevista. Per la verifica preliminare dei processi, Windows ha negato l'accesso a `Get-CimInstance` e la richiesta di autorizzazione non è andata a buon fine. `Get-Process` mostra altri processi Node senza identificarne i comandi. Controlli mirati eseguiti separatamente anche al posto di `check:delegato`, che imposta tre fork, usa la cache e avvia il controllo dei tipi completo.

## Test visti rossi prima del fix

Terzo giro, nove prove rosse prima dei cambi di testo.

- `RogueModal.scelte.dom.test.tsx` › «avenger in panoramica e nel dettaglio» e «il promemoria dei 2d6 segue Debilitazioni Precise anche cambiando scelta e livello», entrambi in IT ed EN.
- `rogueDebilitationsLabel.test.ts` › «critico e copertura hanno etichette brevi sul tiro, anche insieme» e «inglese: Critical Debilitation mostra anche la CD di classe». In `classFeatureOfDC.test.ts` › «Guerriero + Ladro livello 12» la verifica della CD di Destrezza ora comprende il nome del talento.
- `debilitazioniEPreda.test.ts` › «Debilitazioni Metodiche usa fiancheggiare e copertura minore» e «Shared Prey nomina Cacciare la Preda sia per i benefici sia per la loro durata». Per le altre 21 descrizioni di copertura ho confrontato i testi uno per uno, senza aggiungere una prova per voce.
- Dopo il cambio dell'etichetta, `rogueTestiQaFinale.test.tsx` › «FL-B2 … in inglese» contava anche «Critical» nel nome. Ora verifica il nome e la CD a schermo nelle due lingue e, tolto il nome inglese una volta, richiede ancora una sola indicazione del critico.

Nel secondo giro, prima delle correzioni, 13 prove rosse nel DOM e 4 nei due file dei modificatori.

- `RogueModal.scelte.dom.test.tsx` › «mastermind», «avenger» ed «eldritch_trickster in panoramica e nel dettaglio», «il Vendicatore mantiene il Furtivo ordinario con Pugnale e Arco Lungo», «attacchi senz’armi e rimozione doppia solo dal 15° anche cambiando livello», «Colpo Debilitante, copertura e gradi del TS della debilitazione critica», «Colpo Magistrale dal 19°, quattro esiti e immunità dopo il TS», «una sola spunta da 2d6 contro chi ha già subito la debilitazione precisa». Dopo il fix era rimasto un confronto inglese sulla maiuscola di «Agile» a inizio frase. Reso esplicito il testo della condizione e aggiunta la verifica delle due armi preferite.
- `rogueDebilitationsLabel.test.ts` › «cambiando scelta per B la spunta armata per A resta e aggiunge 2d6 una volta sola» (usciva `1d6`), «carta e finestra al 10° e al 15°, anche in seconda classe, mai nel pannello» e «critico e copertura hanno etichette brevi sul tiro, anche insieme».
- `sanguinamentoPersistente.test.ts` › «Bloody Debilitation: 3d6 persistente a parte, mai raddoppiato». Era rosso il nome della fonte, già verdi i dadi e il mancato raddoppio.

**Primo giro (storico)**

`src/components/desktop/RogueModal.scelte.dom.test.tsx` › Regole nella finestra del Ladro (it ed en). Rossi i sei casi «in panoramica e nel dettaglio», «Colpo Debilitante, copertura e gradi del TS della debilitazione critica», «Colpo Maestro dal 19°, quattro esiti e immunità dopo il TS», «una sola spunta da 2d6 contro chi ha già subito la debilitazione precisa». Poi rosso anche «il Vendicatore richiede la preda solo per il Furtivo con un’arma altrimenti esclusa». Prima esecuzione 18 rosse, seconda mirata 4 rosse, comprese le due ripetute con gli ID delle spunte. Il controllo aggiunto al tiro ha poi mostrato in entrambe le lingue «+2d6 Debilitating Strike: +2d6 precision damage from your subsequent attacks».

## Checklist

1. **Test rosso prima del fix** — Sì, vedi sopra.
2. **Stringhe in entrambe le lingue** — Sì, finestra e spunte rese nel DOM in IT ed EN.
3. **Nomi inglesi nell'interfaccia italiana** — Sì, verificati Fintare, condizioni, azioni, nome della spunta e unità in metri.
4. **Slug e ID** — Sì, `rogueDebilitationsTable.test.ts` confronta entrambe le forme per gli otto talenti. Nessun rilevatore nuovo.
5. **Livello** — Sì, soglie 9, 10, 12, 15, 19, comprese le scelte salvate scendendo e risalendo.
6. **Righe inerti** — Sì, eliminato il doppione generico di Debilitazioni Precise in `situationalEffects.ts`. Nessun nuovo interruttore.
7. **Inventario** — N.a., nessun dato salvato.
8. **Desktop e mobile** — Stessi componenti. Nessuna verifica visiva nei due formati.
9. **Doppia applicazione** — Sì, confronto delle spunte di `getWeaponOptionalModifiers` a scelta accesa e spenta, quindi verifica dei dadi usati da `applyArmedModifiers`.
10. **Report e codice** — Sì, mappa §2.9 ancora valida, registro B1073–B1089 nei primi due giri e B1090–B1093 nel terzo. Confrontati con gli originali i 25 riferimenti su 22 righe e le due menzioni in Shared Prey.
11. **Manuale** — Sì dove disponibile, con eccezioni documentate e riferimenti per testo.
12. **Giro di critica** — Sì, scelta tolta, sostituita e tiro ripetuto. Con il talento salvato in anticipo il 9° poteva avere i dadi. Ora la tabella richiede il 10° anche con quella scheda. Verificate la variante spenta e la risalita di livello.
13. **Estensioni** — Sì, controlli per singola voce nella tabella. Nessuna estensione ad altre classi.
14. **Test dell'area** — Sì per i test mirati. Aggiornati gli attesi di `RogueModal.scelte.dom.test.tsx` (disponibilità senza scelta, nomi, tipo) e `sanguinamentoPersistente.test.ts` (nome del talento). Nessun cambiamento nel banco.
15. **Lettori** — Sì, elencati sopra. Il selettore in `classSpecializations.ts` usa riassunti propri. Fintare vi riportava già la durata e il critico corretti.
16. **Collisioni** — Sì, ID della spunta stabile, una sola copia. Aggiunte `rogue.doubleDebilitationHint` al secondo giro e `rogue.preciseDebilitationsHint` al terzo in entrambe le lingue, nessun cambiamento al salvataggio.

## Da ricontrollare nel browser

Controlli visivi a 1440 e 375 px in italiano e inglese. Per il testo completo confrontare le tabelle aggiornate sopra.

- `scripts/qa/fixtures/Q06-ladro-presa-L16.json` → Canaglia → Attacco Furtivo. A casella vuota e dopo aver scelto «Indebolito 1» deve restare «Per un bersaglio già debilitato, trovi sempre i 2d6 tra le spunte dell'arma.» In inglese «The 2d6 checkbox for an already debilitated target is always available on your weapon.» Ripetere con `scripts/qa/fixtures/css1/CSS1-ladro-debilitazioni-L10.json` senza Debilitazioni Precise. Il promemoria deve mancare.
- `scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json` → Creazione → Racket → Vendicatore. Nel selettore leggere «Intimidazione, Religione, Furtività» o «Intimidation, Religion, Stealth».

- `scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json` → Creazione → livello 1 → Racket → Furfante → conferma → finestra Canaglia → Panoramica e Racket. In entrambe «contro tutti gli attacchi in mischia fino alla fine del tuo prossimo turno» al critico. In inglese «against all melee attacks until the end of your next turn».
- `scripts/qa/fixtures/css1/CSS1-ladro-debilitazioni-L10.json` → Canaglia → Attacco Furtivo. Controllare che sia leggibile fino a «Solo +2 da copertura maggiore o Andare in Copertura» e «Only +2 from greater cover or Take Cover».
- `scripts/qa/fixtures/bb1/BB1-ladro-concessi-L20.json` → Canaglia → Attacco Furtivo → Colpo Magistrale. Leggere fino a «immune al tuo Colpo Magistrale per 1 giorno» e «immune to your Master Strike for 1 day».
- `scripts/qa/fixtures/Q06-ladro-presa-L16.json` → Creazione → livello 10 → Canaglia → Attacco Furtivo. Controllare «max 1», senza la rimozione doppia. Scegliere «+2d6 danni di precisione dai tuoi attacchi successivi», chiudere e armare la spunta sulla Katana impugnata. Tornare in Canaglia, togliere la scelta e selezionare «Indebolito 1». Sulla Katana la spunta da 2d6 rimane accesa. Aprire i dadi e tirare il danno. Atteso una volta «(+2d6 precisione Debilitazioni Precise)», al secondo tiro senza riarmare nessun 2d6 di questo talento. Al 9° sparisce, al 15° ricompare una sola volta e la finestra dice «max 2» con la rimozione doppia.
- `scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json` → Creazione → Racket. Confrontare i riassunti di Truffatore Mistico e Vendicatore con la tabella. Confermare Vendicatore, scegliere Pharasma nei dettagli del personaggio, aprire Canaglia → Racket e leggere «solo se l'arma preferita non è già ammessa». Ripetere con Erastil.

## Non verificato

Nessun browser, app pubblicata, suite completa, build, audit, banco o CI. Nessuna modifica in `src/data/pf2e` o `src/certificazione`. Non disponibili i TXT di Advanced Player’s Guide e Broken Promises. I salvataggi contro gli effetti e la durata sul bersaglio restano affidati al tavolo. Per il coordinatore, se il banco confronta le vecchie spunte, usare le due tabelle sopra. In particolare con Debilitazioni Precise attivo si attende una sola spunta anche senza scelta. Nessuna verifica degli attesi interni di `src/certificazione` per il vincolo del brief.

## Decisioni richieste

Nessuna. Per i nomi dell'azione e del privilegio ho usato «Cacciare la Preda» e «Colpo Magistrale» del catalogo. Il glossario indica «Arcano», «copertura minore» e «senz'armi». Per il tiro separato ho usato il nome del talento «Debilitazione Sanguinaria».

## Candidato strumento

Candidato hook: prima del controllo mirato con ES2020, segnalare le API successive nelle dipendenze e distinguere i tre TS2550 dai file modificati (vedi `docs/lezioni/qa-browser-1.md`, riga 50).

Confrontare le spunte effettive prima e dopo ogni scelta della finestra di classe. Una stessa fonte di dadi esposta da due identificatori diversi può sfuggire ai controlli sul singolo modulo.
