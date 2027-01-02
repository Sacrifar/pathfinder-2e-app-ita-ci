# Banco delle classi · Barbaro e Stregone

## Difetti dell’app in ordine di gravità

I rilievi 1–17 vengono da prove dei singoli lettori su oggetti minimi. Conservo i numeri già assegnati. La seconda parte aggiunge il 18 e conferma il 12 sul percorso completo. Gravità e probabilità sono qualitative secondo [DECISIONI-UTENTE](../DECISIONI-UTENTE.md). «Frequente» si riferisce al percorso indicato. I casi rari restano da accorpare. Una spunta proposta non equivale a un bonus automatico. I conteggi distinguono le altre classi nel catalogo locale dalle Dedizioni che riusano lo stesso lettore.

1. **Grave, frequente dall’11° del Barbaro. Manca il danno di Furia Possente.** Furia, For +4, spadone, Ira da Quick-Tempered, primo Colpo del primo turno. PC2 p. 73 e `mighty-rage.json` richiedono un altro +7, poi di nuovo il solo +7. `getClassFeatureRules` trova RollOption e AdjustModifier, `getAppliedClassFeatureRules` nessuno dei due. Anche imponendo `activeToggles: ['mighty-rage-attack']`, `getWeaponDamageParts` dà sempre `rage: 7`, nessun altro contributo di classe in questa prova, né opzione in `getClassFeatureStrikeDamage` o nel pannello. Isolata la quota d’Ira senza aggiungere la specializzazione dell’arma. Tutti gli istinti, nessun’altra classe con questo privilegio.

2. **Grave, sistematico con Superstizione. Mancano cura e bonus ai TS.** Barbaro 11, Cos +3, 5/50 PF, nessuna Ira nei 10 minuti precedenti. PC2 pp. 76–77 e `superstition-instinct.json` danno 14 PF temporanei e recupero di 14 PF, quindi 19/50, più +2 di stato contro magia durante l’Ira. `startRaging` lascia 5/50 con 14 temporanei. Né `collectSituationalEffects` né `listOptionalRollModifiers` offrono quel +2. La descrizione di `barbarianTotems` non cambia i numeri. Un istinto su dieci, zero altri privilegi di classe identici. Da riprovare anche con Instinct Ability da Dedizione.

3. **Grave, sistematico con Bloodrager. Addestramento iniziale errato.** Barbaro Bloodrager 1, Int +0, senza sovrapposizioni di background. War of Immortals p. 60 e `bloodrager.json` impongono Atletica e Medicina più due abilità libere. `recalculateSkills` dà Athletics trained e Medicine untrained, `getSkillTrainingSlots` dà 3 e `getSkillTrainingBoxes` offre Medicina fra le scelte. È esattamente il risultato di Furia sullo stesso input. Fra gli archetipi di classe con sostituzione esplicita delle abilità di partenza il caso analogo è Avenger del Ladro. `additionalSkillsOf` gestisce solo quello.

18. **Grave, frequente sui percorsi con Scouring Rage. Il selettore blocca una scelta legale.** Barbaro con istinto Elementale, aria ed elettricità, posto di classe dell’8° di `barbarian-01`. Il talento di 6° in PC2, `feats/class/barbarian/level-6/scouring-rage.json`, richiede un istinto che permetta di cambiare il tipo del danno aggiuntivo d’Ira. `elemental-instinct.json` lo cambia già in elettricità. Il PG ha anche Elemental Evolution con tagliente. Atteso selezionabile. `checkSlotFeatPrerequisites` restituisce `met: false`, motivo `Requires an instinct`. Il confronto per nome in `prereqValidator.ts` legge l’articolo inglese «an» come nome dell’istinto. Quattro prove interrotte allo stesso gesto. Nessuna eccezione.

    **Controprova sui dieci istinti al 6°** con `checkPrerequisites` su schede minime. Respinti tutti e quattro quelli che cambiano il tipo, ossia Drago, Elementale, Spirito e Decadimento. Passano invece Animale, Gigante e Bloodrager. Nei nomi Animal, Giant e Sangue Furioso il confronto trova «an». Sanguinamento persistente aggiunto da Blood Rage non sostituisce il tipo del danno d’Ira. Furia, Legnoso e Superstizione respinti correttamente.

    **Stessa causa in altre classi.** La scansione dei prerequisiti del catalogo trova altri tre incipit con articolo e tipo di specializzazione. Per lo Stregone al 20° il controllo di Entreat with Forebears e Bloodline Mutation rifiuta Genie, Phoenix e Psychopomp con `Requires a bloodline` e accetta le altre 15 linee per entrambi. Caso netto Genie, col tratto genie e una creatura corrispondente approvata dal GM. I due testi chiedono corrispondenza con la creatura, il confronto cerca «a» nel nome. Non classifico automaticamente come legali tutte le altre combinazioni. Terza frase in Esoteric Reflexes del Taumaturgo, «an implement that grants a reaction», solo candidata da riprovare.

4. **Grave per i due percorsi, occasionale. Mancano gli archetipi di classe opzionali dello Stregone.** Al 1° scegliere linea Elementale e filosofia, oppure Imperiale e Wellspring. `elemental-magic.json` (Rage of Elements p. 58) sostituisce la lista e consente di cambiare focalizzati, `wellspring-magic.json` (Secrets of Magic) riduce trucchetti e slot. Entrambi impongono la propria Dedizione al 2°. `getClassArchetypeDedications` li dà con `selectable: false`, il primo solo sotto Wizard. Nessuna di queste scelte in `getFeaturePlanChoices` per Elementale. Quattro voci disabilitate in tutto, le altre due sono Flexible Spell Preparation e Runelord. Già visto per le scuole del [Mago](banco-mago-ranger-codex.md). Bloodrager invece è selezionabile e la sua Dedizione viene scritta al 2°.

5. **Grave per il repertorio interessato, raro. Il rango del dono si perde.** Fenice 7 senza firme, `bloodline-phoenix.json` (#168) assegna Cleanse Affliction al 4°. `getSorcererGiftSpells` dà 4. Dopo `processClassSpellExtras`, `mainSpellRepertoire` lo colloca al 2° e `offersRepertoireRank` nega il 4°. Un solo dono di rango diverso dal minimo nelle 18 linee. L’altro utilizzatore dello stesso lettore, Oracolo, ha 0 scarti su 44 doni di 11 misteri. Al 18° Imperiale con Crossblooded Evolution angelica e Greater Crossblooded Evolution, scegliere Heal senza firma. PC2 e `greater-crossblooded-evolution.json` richiedono rango 9. Stessi lettori danno 1, niente offerta al 9° e limiti 5 al 1°, 4 al 9° anziché 4 e 5. Qui il problema riguarda tutti i doni secondari intensificabili sotto il massimo. Nessun’altra classe possiede questo talento di 18°.

6. **Grave, raro dal 18°. Exultant Blood Magic dimezza gli slot disponibili nell’app rispetto alla regola.** Bloodrager con Dedizione al 2°, Rising al 4°, Surging al 12° ed Exultant al 18°. [War of Immortals con errata](https://2e.aonprd.com/Archetypes.aspx?ID=283), `exultant-blood-magic.json` e benefici da incantatore in PC2 (txt 10673–10676) portano da sei slot al 17° a 14 al 18° e 16 al 20°. `getDedicationSpellcastingList` e `processDedicationSpellcasting` ne danno 6 → 7 → 8, uno per rango. Uguale su Arcana con slug e Religione con ID Foundry dei tre talenti. Competenza da maestro e terza firma invece arrivano. Unico fra gli undici talenti con la frase «spell slots you gain from» a includere i due ranghi più alti. Gli altri dieci, tra cui le sette espansioni di Bardo, Chierico, Druido, Mago, Oracolo, Strega e Stregone, li escludono espressamente. Il ramo Breadth standard darebbe ancora due slot in meno.

7. **Medio, frequente con sei linee. Magia del sangue anche per un trucchetto.** Diabolica 5, Ignition come trucchetto. PC2 pp. 149–153 e `bloodline-spells.json` richiedono uno slot per il dono o un Punto Focalizzazione per la magia di linea. `buildSpellRollData` offre +3 fuoco fra gli `optionalModifiers` senza condizioni. Anche Elementale fuoco con Electric Arc riceve la proposta. Al 10° passando un trucchetto con danno allo stesso lettore ci sono sei risultati su 18, +5 per Aesir, Diabolica, Elementale, Fenice, Psicopompo e Non Morta. Solo lo Stregone ha questo meccanismo di classe, possibili riusi da Crossblooded Evolution. Potenza Magica invece è assente sul trucchetto e compare come bonus di stato +3 su Fireball da slot.

8. **Medio, frequente con l’istinto Elementale. Resistenze aggiuntive per tipo.** Al 9° con Cos +3 e acqua, `elemental-instinct.json` e [AoN](https://2e.aonprd.com/Instincts.aspx) richiedono resistenza 6 in Ira contro le fonti acquatiche, anche se il tipo di danno è diverso. Un martello comune non basta. `getRagingResistanceEntries` dà anche due righe da 6 per contundente e freddo senza vincolo di fonte. `recalcDefenses` e `BarbarianModal` consumano la lista. Sono 11 righe per tipo nei sei elementi. Il dato è condizionale, non ho misurato una sottrazione automatica di PF. Nessun’altra classe usa questa tabella di resistenza.

9. **Medio, frequente con l’istinto Animale se si usa un altro attacco senz’armi.** Barbaro 1, Lupo, niente equipaggiamento. `animal-instinct.json` e PC2 pp. 74–75 vietano le armi. Player Core, tratto Unarmed (txt righe 21773–21776), distingue gli attacchi senz’armi. Attesi pugno e fauci. `getEquippedStrikeItems` passa da Fist a Jaws soltanto. Anche Orso restituisce Jaws e Claw senza Fist. `isStrikeStanceActive` tratta l’Ira come una posizione esclusiva e `getGrantedUnarmedStrikes` esce subito. Tutti i 22 animali seguono lo stesso ramo. Zero altre classi con Bestial Rage come privilegio. Le posizioni del Monaco con esclusività espressa hanno una regola diversa.

10. **Medio, occasionale. Un prerequisito di tradizione fallito lascia uno slot utilizzabile nei dati.** Imperiale 4, nessun altro lignaggio, Divine Evolution. PC2 p. 154 e `divine-evolution.json` richiedono una linea divina. `checkPrerequisites` dà `met: true` con avviso, `processClassSpellExtras` su quella scelta concede comunque uno slot di 2° per Heal/Harm. Stesso slot su Aberrante e Fatata, corretto su Angelica. Fra le quattro linee e le quattro Evoluzioni di 4° tutte le 16 coppie passano il controllo, 12 fuori tradizione. [Occult Evolution](https://2e.aonprd.com/Feats.aspx?ID=6096) ha inoltre un refuso nel requisito Foundry. Il rilievo riguarda il beneficio concesso anche in assenza del requisito verificabile. Nel catalogo ci sono sei requisiti di questa forma, tutti dello Stregone. Gli altri due sono Blessed Blood e Soulsight, da provare separatamente.

11. **Medio, occasionale con Occult Evolution. La magia del giorno occupa un posto ordinario.** Aberrante 4, `dailySpell` impostato a Fear non ancora noto. PC2 p. 154 e `occult-evolution.json` lo aggiungono fino ai preparativi. Devono restare tre scelte libere di 1° oltre al dono e a Fear. Dopo `applySorcererEvolutionSpells`, `mainSpellRepertoire.placesAt(1)` conta 2 su un limite di 4 in `getSpellsKnownLimits`. Con e senza scelta, `getEmptySpellCount` restituisce rispettivamente 2 e 3. Il limite viene esteso solo per il prestito arcano. Non ho osservato cancellazioni. Nessun altro proprietario del talento, il Bardo con Esoteric Polymath ha un incremento dedicato in `addBardExtras`.

12. **Medio, raro al 19°–20°. Slot aggiuntivi di 10°.** Angelica con Divine Evolution o Fatata con Primal Evolution, livello 19. PC2 p. 149 e `bloodline-paragon.json` escludono lo slot di 10° dal calcolo di altri slot. Massimo idoneo 9. `processClassSpellExtras` passa 10 a `buildSorcererEvolutionSlots` ed entrambe le righe limitate hanno `rank: 10, max: 1`. Stessa misura su Oracolo 19, mistero Flames e Gifted Power (`oracular-clarity.json`, `gifted-power.json`). Da controllare separatamente la fonte del Chierico e i due slot del Necromante che ricevono lo stesso massimo. Il [Mago](banco-mago-ranger-codex.md) ha un caso affine sul recupero. Misurata la riga, senza consumarla.

13. **Medio, raro. Due scelte di drago non rappresentate.** Stregone 1, Wyrmblessed. `bloodline-wyrmblessed.json` (The Mwangi Expanse) richiede il drago che determina anche area e tipo del soffio. `getFeaturePlanChoices` restituisce solo linea e due abilità libere. Manca la scelta fra 20 draghi. Per Draconica ci sono le quattro tradizioni, senza gli otto esemplari specifici ammessi dal GM. Con il consenso del GM, Adamantine dovrebbe dare primordiale, Natura e Shatter al 2° rango. Simulando la chiave `adamantine` i lettori restituiscono arcana, solo Intimidazione e nessun dono ai ranghi 2, 5, 8. È una prova di rappresentabilità, quella chiave non è selezionabile. Anche l’esemplare secondario di Crossblooded si limita alle quattro tradizioni. Nessun’altra classe ha una linea propria.

14. **Medio, raro. Ragno senza ragnatela.** Barbaro 1, Ragno in Ira. Tabella e nota di `animal-instinct.json`, attacco a distanza con incremento di 15 piedi, senza danni, penalità di 10 piedi alla velocità per un round e immobilizzazione al secondo successo durante la penalità. `getAnimalInstinctStrikes` e `getEquippedStrikeItems` danno soltanto Fangs. Un solo animale su 22 perde un attacco della tabella, zero altre classi con questa tabella. È indipendente dal pugno del caso 9.

15. **Medio, raro nel cambio di livello. Elemental Evolution rimane efficace sotto soglia.** Barbaro fuoco 2, tipo normale fuoco, secondo tipo freddo, Ira attiva e potenziata. Scendere a 1 e risalire senza azzerare la scelta. `elemental-evolution.json` di 2° e invariante del builder richiedono freddo → fuoco → freddo. `hasOptionalInstinctRage` dà vero → falso → vero, ma `getRageDamageType` restituisce sempre freddo. In `RageToggle` la spunta al 1° non è più esposta. I sei elementi condividono il lettore, nessun’altra classe con il medesimo privilegio. Riprodotto a stato di Ira conservato, da controllare il passaggio completo in UI.

16. **Minore, raro. Resistenza perforante duplicata.** Barbaro Drago 9, Cos +3, Crystal o Forest. `dragon-instinct.json` dà perforante e il tipo del soffio, qui coincidenti. Una resistenza efficace da 6. `getRagingResistanceEntries` restituisce due volte perforante 6 con lo stesso ID e `BarbarianModal` mappa entrambe le etichette. Due draghi su 50, zero altre classi con lo stesso lettore. Non è dimostrata una riduzione di 12.

17. **Minore, frequente nel catalogo. Fonte mostrata errata.** Al 1° aprire le specializzazioni del Barbaro e cercare Bloodrager. `system.publication.title` dice War of Immortals. `getSpecializationById('instinct_bloodrager')` restituisce Player Core 2, l’etichetta usata da `ClassSpecializationBrowser`. Stessa differenza con Decay e Ligneous (#202), Elemental (Rage of Elements), Aesir (Battlecry!), Genie, Nymph, Psychopomp e Shadow (Advanced Player’s Guide), Harrow (Stolen Fate Player’s Guide), Phoenix (#168) e Wyrmblessed (The Mwangi Expanse). Totale 4/10 e 8/18. Fra le specializzazioni statiche con stesso nome e tratto di classe del documento, anche tre misteri dell’Oracolo (Ashes, Blight, Time) sono etichettati PC2 e otto studi del Magus Secrets of Magic invece della pubblicazione locale. Per le ristampe va distinta la prima pubblicazione dall’edizione caricata.

Il confronto sul catalogo ha contato 29 classi. Solo Mighty Rage fra i privilegi usa `AdjustModifier` in moltiplicazione su `strike-damage`. Solo il Barbaro possiede Instinct e Raging Resistance, solo lo Stregone Bloodline Spells. Spell Repertoire è presente anche in Bardo, Oracolo, Psichico ed Evocatore. Contare i proprietari non esclude percorsi multiclasse o doppia classe.

## Seconda parte · banco integrato

Base `8b37904a7` su `claude/codex-banco-mago-ranger` dopo l’unione con `claude/codex-rossi-cg`. Sono registrate otto classi, 156 PG. Le posizioni 0–110 sono ancora delle prime sei classi. Nessun cambiamento dell’app. Nessun commit.

### Scarti dei due PG

Un solo PG per volta. Le righe di rifiuto contano quattro test e un unico gesto fallito. Le due differenze numeriche contano due misure dello stesso privilegio. Nessun altro scarto osservato nelle otto prove. Il rifiuto del Barbaro impedisce il verdetto sui livelli successivi.

| PG | Strato | Passo | Atteso | Letto | Rilievo |
|---|---|---|---|---|---|
| barbarian-01 | scelte | L8, Scouring Rage | selezionabile | Requires an instinct | 18 |
| barbarian-01 | numeri | L8, costruzione | proseguire con il talento | scelta non offerta | 18 |
| barbarian-01 | K3 | L8, gesto da riaprire | selezione valida | Requires an instinct | 18 |
| barbarian-01 | scheda | L8, costruzione campione | arrivare alle viste | Requires an instinct | 18 |
| sorcerer-01 | scelte | L1–20 | 127 caselle controllate | verde | — |
| sorcerer-01 | numeri | L19, Divine Evolution | slot limitato di 9° | 10° | 12 |
| sorcerer-01 | numeri | L20, Divine Evolution | slot limitato di 9° | 10° | 12 |
| sorcerer-01 | K3 | riaperture | almeno 20 passi | 398, nessun passo non provato | — |
| sorcerer-01 | scheda | due lingue | 40 viste | 40 viste e 22 165 testi, zero scarti | — |

**Portata delle misure.** Angelica con Sarenrae e Blessed Blood. Numeri 6 851 confronti, due rossi, tre valori senza lettura completa del delta di rimozione (Blessed Blood, Soulsight, Bloodline Mutation). Situazioni 71 421 confronti, zero rossi, 47 valori mancanti fra condizioni, bersaglio, effetti e iniziative. Scelte con otto prerequisiti non giudicati, le sette Dedizioni Battle Harbinger, Bloodrager, Elementalist, Flexible Spellcaster, Runelord, Vindicator e Warrior of Legend più Consecrate Spell. Non traggo conclusioni di copertura dal tratto di copione precedente al blocco del Barbaro.

### Unione e file comuni

- Ho confrontato gli otto file toccati da entrambi i rami rispetto a `08a126f01`. Ricetta, `banco/assi.ts`, `inventario.ts`, `piano.ts`, `piano.test.ts`, `contratti/tipiDiVoce.ts`, `strati/numeri.ts` e `proprieta.ts` conservano le scelte di scuola e compagno, il controllo dei requisiti prima della concessione, la ridata di Toughness da Battle Harbinger e le correzioni di armatura, attacchi e penalità multiple. Verifica statica e di piano. Non ho rilanciato i PG delle classi precedenti.
- `oracolo/tipi.ts` mancava di Mago e Ranger. `ClasseScelta` comprende ora le otto chiavi con un confronto di tipi in `banco/piano.test.ts`. `Classe` copre le quattro tabelle indipendenti di Ladro, Bardo, Barbaro e Stregone. Nessun import esterno alla cartella nell’oracolo. K7 legge le progressioni, le abilità, la chiave magica e la velocità. La magia da Dedizione resta fuori dal dominio numerico di K7.
- Schema, inventari e mutanti distinguono sottoclasse, scelte dipendenti, concessioni condizionate, tradizione, doni, incantesimi di focus e archetipi. Il nome Foundry della linea arriva integro all’adattatore. Solo il menu elimina il prefisso. `banco/dettagli.ts` tiene le opzioni da provare separatamente. La rotazione delle origini esaurisce prima la metà assegnata e completa con le stirpi ancora libere. Ogni classe ha stirpi e background distinti al suo interno.
- Le azioni per il repertorio e la firma dipendono da `repertorio` in `classi.json`. Posti liberi, doni, firme, vincoli del rango, incantesimi limitati e punti focus si controllano sulla tabella risolta. Un culto scelto per un talento non concede di per sé l’abilità divina del Chierico. `banco/magiaArchetipo.ts` conta le prese effettive e le soglie, separando gli slot raddoppiati dai conosciuti.
- `banco/istinto.ts`, sessione, proprietà e copione browser distinguono la modale del Barbaro dalle caselle del piano. Le controprove di Ira, Harvest Blood e Potenza in `strati/iraELancio.ts` usano copie separate. Il copione salvato non entra in Ira, quindi non introduce una data volatile. Resta da controllare il gesto browser reale.

### Piano effettivo, seme 1

| Classe | Percorsi | Scelte |
|---|---|---|
| Barbaro, Forza | 27, indici 111–137 | Elementale ×7, Animale ×3, Drago ×3, Gigante ×3, Superstizione ×4, Furia ×2, Bloodrager ×2, Spirito, Decadimento, Legnoso |
| Stregone, Carisma | 18, indici 138–155 | Uno per linea. Draconica arcana, Elementale aria e Genio janni sono i tre esemplari principali. Le altre 12 combinazioni sono alternative di scelta, senza un PG aggiuntivo |

**Barbaro.** Tutti i 22 animali sono nel copione come scelte, con Orso, Ragno e Scorpione come percorsi. Drago usa Adamantine, Diabolic e Mirage. Furia aggiunge Sudden Charge o Acute Vision al posto manuale di Moment of Clarity. Le prove su oggetti minimi verificano la collisione, la copia futura e il ritorno di livello. La prova dell’Ira misura 1, 6, 7, 8, 9, 14, 15, 16, 17, 20 e ritorno a 1. Un mutante del danno al 7° deve produrre uno scarto per ciascun istinto. Le resistenze per tipo sono un confronto separato nelle situazioni del PG.

**Bloodrager.** Il 16 prende Religione nuova e il 17 sceglie Arcana già addestrata. Dedizione al 2° e due trucchetti con almeno un attacco. Il 16 copre Rising, Surging ed Exultant al 4°, 12° e 18°, firme al 6°, 12° e 18°, oltre a Spelldrinker. Il 17 copre Blood Calls Blood, Siphon Magic ed Hematocritical. Lo schema non consuma il posto di classe del 1° per la Dedizione.

**Stregone.** 15 linee senza selettore più quattro tradizioni draconiche, sei elementi e cinque geni. Il test leggero confronta sul menu reale le 30 combinazioni e i doni ID/rango ai 20 livelli senza costruire PG interi. Per tutte le 18 linee prova i quattro insiemi di focalizzati, incluso Greater senza Advanced ed entrambi insieme. Il piano comprende Advanced da solo sul 03, Greater da solo sul 04, Crossblooded e Greater Crossblooded sul 04 e 05, Fenice sul 15 e casi con e senza Bloodline Perfection. Per le mutazioni il GM deve confermare la corrispondenza con la creatura ed eventuali resistenze. I 20 draghi Wyrmblessed e gli otto esemplari draconici specifici restano dati di riferimento, vedi rilievo 13.

**Lacune di piano.** Elemental Magic e Wellspring Magic richiedono un secondo percorso di classe che l’app non permette di selezionare (rilievo 4). Il test 25 di `strati/numeri.cert.test.ts` verifica l’esistenza di entrambi, `selectable: false`, le due Dedizioni mancanti e l’uguaglianza esatta con i talenti fuori piano. Le voci già registrate per Mago e Bardo rimangono uniche. Aggiunte le sole lacune Wellspring Control, Urgent Upwelling, Interfering Surge e Surging Might. Eliminata quella di Unbalancing Sweep, ora nel piano del Barbaro. In tutto 55 voci senza copione su 776. Nessun rifiuto o valore errato dei due PG è registrato come eccezione.

### Prove della seconda parte

- Vitest con `npm.cmd --ignore-scripts test -- --run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism`. Verdi schema 235, atteso 145, talenti 12, eccezioni 170, piano 298, vari 12 e sei file dell’oracolo 164. Verdi anche le tre prove mirate di `strati/iraELancio.test.ts` e i due controlli di copertura di scelte e numeri.
- Per i PG, configurazione `vitest.cert.config.ts`, `CERT_PARTI=156`, `CERT_PARTE=111` o `138`. Filtri dei titoli `controlla righe e offerte`, `misura tutti i livelli`, `riapre ogni PG attorno`, `verifica la scelta di Viking`. Nessun altro PG pesante. Tutte le differenze sono nella tabella.
- Verdi `node --check scripts/qa/certificazione.mjs`, `git diff --check` e i due test mirati di `scripts/giro-banco/finale.test.mjs` per matrice e titoli di prova. Diagnostica TypeScript sui soli 33 file TypeScript modificati con dichiarazioni ES2023 in memoria, senza emissione. Con la sola libreria ES2020 del progetto isolato mancano dichiarazioni anche per usi preesistenti di `at`, `hasOwn` e `findLastIndex`. Nessuna modifica alla configurazione.
- `npm.cmd --ignore-scripts run test:guardie -- --skip-audit` eseguito una volta. Verde in 611 s, 106 file principali (6 454 test superati e 33 saltati) e tre isolati (15 superati). I limiti dei fork e `--no-cache` arrivano anche ai processi Vitest interni con preload Node in memoria. Nessuna rigenerazione dei dati dell’app. Questa corsa precede la separazione fra elemento e tipi e l’ultimo confronto dell’etichetta di linea. Ho riprovato i casi interessati senza ripetere le guardie.
- `src/audit/tipiDanno.audit.test.ts` con `vitest.audit.config.ts` ha prima segnalato cinque nomi di elementi letti come danni in `banco/dettagli.ts`. Dopo aver separato il campo elemento dalla coppia dei tipi, 14 verifiche verdi. Stesso ordine dei sette percorsi. Nessuna eccezione di audit.
- Nessuna suite, build, `tsc -b`, audit completo o giro. Mancano il browser, la CI, K1/K2/K4–K7 sui nuovi PG, 43 percorsi pesanti e la ripresa dopo il blocco all’8°. Non sono esaustivi il consumo dei bonus, i divieti di azione, la rimozione di ogni talento, il primo Colpo, la durata in combattimento e la spesa giornaliera. Il piano e i test di scelta non sostituiscono queste prove.
- Coppia consigliata nella [ricetta](../certificazione/aggiungere-una-classe.md) aggiornata, Guardian e Swashbuckler.

## Fonti e interpretazioni

- [Barbaro](https://2e.aonprd.com/Classes.aspx?ID=57), Player Core 2 pp. 71–83. Ira di classe senza penalità di CA. La Dedizione del Barbaro al contrario specifica −1. Furia è un istinto selezionato, con un secondo talento di 1°. L’assenza di scelta lascia la sola Ira base. La specializzazione dell’arma e il danno dell’istinto sono distinti.
- [Istinti](https://2e.aonprd.com/Instincts.aspx), PC2 pp. 74–77, Rage of Elements p. 54 e #202. Per Superstizione AoN conferma la specializzazione superiore delle armi al 15° dove il txt nomina quella dell’Ira. Per Elementale il testo aggiornato consente gli impulsi corrispondenti anche con concentrazione. Il txt attribuiva il tratto ira. Nessun anatema inventato per le opzioni che non ne hanno uno.
- [Bloodrager](https://2e.aonprd.com/Archetypes.aspx?ID=283), War of Immortals pp. 60–61. Occupa l’istinto e il posto di classe del 2°. AoN conferma Arcana o Religion secondo tradizione per Surging ed Exultant, e per Exultant anche i benefici da maestro oltre allo slot aggiuntivo per rango. Il txt parla di Religion o Occultism e del solo grado di competenza.
- [Stregone](https://2e.aonprd.com/Classes.aspx?ID=62), PC2 pp. 145–159. Tabella degli slot p. 147 verificata su AoN perché nel txt resta il titolo. Quattro trucchetti liberi e uno di linea. Due scelte libere di rango 1 più un dono. Al 19° due magie comuni di 10° e un solo slot. Potenza si applica al primo danno o cura da slot, una volta per creatura.
- [Linee di sangue](https://2e.aonprd.com/Bloodlines.aspx), PC2 pp. 149–153 e supplementi indicati nelle voci. Per il Genio uso i nomi aggiornati dei documenti Foundry in corrispondenza delle cinque varianti legacy di AoN. I doni condizionati sostituiscono il rango interessato. La linea Draconica segue l’esemplare anche quando il riassunto generale dice arcana. Il testo di Hag indica sia fine sia inizio del turno successivo. Restano distinti i due riferimenti temporali.
- Rage of Elements pp. 58–60, Elementalist mantiene la tradizione. Secrets of Magic, Wellspring Mage (txt righe 21484–21551), si impara normalmente con una riduzione dei trucchetti e degli slot giornalieri. I talenti dei due archetipi e i loro prerequisiti restano separati dalle scelte di classe ordinarie.
- [Greater Physical Evolution](https://2e.aonprd.com/Feats.aspx?ID=6112) spende uno slot dello Stregone o di Primal Evolution. La lettura non crea uno slot di Arcane Evolution. [Occult Evolution](https://2e.aonprd.com/Feats.aspx?ID=6096) risolve il refuso della frase di prerequisito. Il campo grezzo conserva l’originale.
- I testi dei supplementi sono indicati in `source`. Per materiale senza txt disponibile ho usato il documento Foundry integrale. Ho trattato le mappe di Magia del sangue come effetti alternativi, con le eccezioni specifiche dei talenti. Per la Fenice il rango appreso è quello del dono. Per Wellspring la riduzione per rango include il 10° come dichiarato in `interpretations`.

## Prima parte · esito iniziale

Prima parte su `claude/codex-banco-mago-ranger`, base `3cb293221`. Solo file nuovi. Nessun commit, nessuna correzione dell’app. Alla consegna della prima parte le due classi erano ancora da registrare. Per lo stato attuale vedere la seconda parte subito dopo i rilievi.

## File e comportamento

| File in `src/certificazione/atteso/` | Contenuto |
|---|---|
| `barbarian.json` | 20 livelli, dieci istinti compreso Bloodrager, 22 animali, 50 draghi, sei elementi, sei opzioni iniziali per il talento extra di Furia prima delle altre scelte |
| `sorcerer.json` | 20 livelli, 18 linee, 54 assegnazioni di focalizzati, 38 serie di dieci doni comprese le otto alternative del GM, 20 draghi Wyrmblessed, 12 sostituzioni di Elementalist |
| `talenti/barbarian-1-8.json`, `talenti/barbarian-10-20.json` | 85 nuovi su 96, 11 già presenti |
| `talenti/sorcerer-1-8.json`, `talenti/sorcerer-10-20.json` | 51 nuovi su 71, 20 già presenti |
| `talenti/archetipi-barbaro-stregone.json` | Dedizione Bloodrager e sette talenti della catena, tre di Wellspring Mage e Surging Might |

I ranghi in `slots` e `repertoireBeforeBloodline` partono da 1. I trucchetti sono separati. Al 1° quattro liberi e uno di linea, due incantesimi liberi e un dono. Ai ranghi 1–9 il primo accesso dà due scelte, il livello successivo una. Al 19° due scelte al 10° e un solo slot. I doni di linea non aggiungono posti liberi. Il rango 0 nelle concessioni è il trucchetto. Le voci senza `when` si sommano alle sole voci della variante attiva. Le due condizioni di talento nei focalizzati sono indipendenti e il livello in tabella è il minimo.

**Altri lettori controllati** — `barbarianRage`, `barbarianFuryFeat`, `barbarianAnimalInstinct`, `barbarianRagingResistance`, `activeRules`, `classFeatureStrikes`, `situationalEffects`, `pf2e-math`, `strikeData`, `recalcAbilitiesSkills`, `skillTrainingSlots`, `featurePlanChoices`, `classArchetypeDedication`, `dedicationSpellcasting`, `recalcSpells`, `sorcererBloodlineSpells`, `bloodlineSkills`, `focusCalculator`, `sorcererCrossblood`, `sorcererEvolutions`, `classSpellExtras`, `spellListData`, `spellHeightening`, `mainSpellRepertoire`, `spellsPanelState`, `buildSpellRollData`. Lettura del codice di scheda e stampa, senza avviare il browser.

Nei campioni senza i difetti sopra, Ira dà livello + Cos, 10 round e penalità CA 0. La sequenza immediata di nuove Ire non ripristina i temporanei. Danno diretto nelle condizioni di ciascun istinto verificato ai livelli 1, 6, 7, 14, 15, 20. Furia aggiunge Sudden Charge come bonus, una scelta vuota no. Per le 30 combinazioni ordinarie delle linee al 20° coincidono tradizione, abilità, ID e ranghi dei doni e identità dei tre focalizzati con entrambi i talenti. Con il solo Greater al 10° il lettore dà due focalizzati e due punti su tutte le linee. Per Imperiale, ai 20 livelli coincidono slot, limiti del repertorio, trucchetti, numero di firme e punto base. Il conteggio da solo non prova l’identità delle firme.

## Piano PG proposto per la seconda parte

In coda al Ranger, senza rinumerare i sei piani. Sono vincoli di copertura, non conteggi `pg` ricavati da un giro. Usare il seme 1, aggiungere PG finché cresce la copertura e registrare il totale effettivo dopo `banco/piano.test.ts`. Diversificare stirpe, retaggio e background. Alternare abilità nuove e già addestrate, Int 0 e positiva, poi perdita e recupero delle scelte sopra livello.

- **Barbarian** con `chiave: "str"`, `partenza: "instinct_fury"`, `rotazione` con `resto: 0`, `abilitaDaScegliere: []`, `conGruppi: false`, `abilitaBase: "athletics"`. Varianti con array vuoto per Animal Instinct, Bloodrager, Decay Instinct, Dragon Instinct, Elemental Instinct, Fury Instinct, Giant Instinct, Ligneous Instinct, Spirit Instinct, Superstition Instinct. Nessun secondo asse di caratteristica. Fare anche il controllo iniziale senza scelta. Furia con due talenti distinti e prova di collisione. Animale con Orso, Ragno e variante con veleno, poi scelta degli altri animali. Drago con danno fisico coincidente, soffio di energia e altro tipo. Elementale con i sei elementi, cambi di danno e perdita del talento. Gigante con arma normale e sovradimensionata. Spirito, Decadimento e Legnoso con potenziamento spento/acceso. Superstizione con e senza bersaglio incantatore, quattro coppie di tradizioni. **Due Bloodrager**, Arcana e Religione, uno già addestrato, Dedizione nel posto di classe del 2°, almeno un trucchetto con tiro per colpire, catena 4/12/18, firme a 6/12/18, Drained e Harvest Blood.
- **Sorcerer** con `chiave: "cha"`, `partenza: "bloodline_imperial"`, `rotazione` con `resto: 1`, `abilitaDaScegliere: []`, `conGruppi: false`, senza `preparati`. Mantenere il prefisso Foundry `Bloodline: ` nelle varianti di `classi.json` finché l’inventario usa `p.name`, con array vuoto per ciascuna. Aberrant, Aesir, Angelic, Demonic, Diabolic, Fey, Hag, Harrow, Imperial, Nymph, Phoenix, Psychopomp, Shadow, Undead e Wyrmblessed più Draconic × 4 tradizioni, Elemental × 6 influenze, Genie × 5 tipi. Sono 30 combinazioni da seguire fino ai doni alti. Far ruotare i 20 draghi Wyrmblessed e gli otto esemplari con consenso del GM come controlli di scelta separati e dichiarare quelli non rappresentabili. Alternare iniziale solo, Advanced, Greater senza Advanced ed entrambi. Aggiungere firma appresa sopra il minimo, doppia scelta extra di rango base fino a 3, dono fuori tradizione, Fenice al 7°, Crossblooded al 18°, slot di 10° con e senza Bloodline Perfection.
- **Archetipi facoltativi** su rami distinti. Elemental Magic con entrambe le filosofie, sostituzioni iniziale e avanzata indipendenti per Elementale e controllo negativo per una linea arcana non elementale. Wellspring Magic con e senza slot consumato. In entrambi i casi posto del 2° vincolato. Flexible Spell Preparation escluso. Non contare come coperti i rami che l’app non permette di selezionare.
- Verificare sempre prima/dopo le soglie e ritorno. Includere il 9° per le resistenze, 11° per Mighty Rage, 17° per Revitalizing Rage, 19° e 20° per le eccezioni. In K1 annullare al passo, in K2/K4 incrociare concessione, seconda fonte e copia manuale, in K3 riaprire, in K5 tornare con PF temporanei consumati o slot spesi, in K6 confrontare il posto allo stesso livello, in K7 usare armi agili e normali, da lancio, attacchi senz’armi e armature.

## Interventi proposti alla fine della prima parte

Percorsi relativi a `src/certificazione/` salvo gli script. Non servono eccezioni ai confronti per far sparire i difetti dell’app.

### Registrazione, schema e test leggeri

1. **`classi.json`**. Aggiungere i due record in coda come sopra. Il caricatore `leggiGrezzo` e la partizione del banco seguono il registro. Non fissare 8 né una dimensione totale nei test o negli script. Serve per ogni prossima classe.
2. **`atteso.schema.ts`**, schemi `tabellaClasse`, `sottoclasse`, stato e liste. In `COSA_SI_SCEGLIE`, `DA_DOVE`, `FONTE_DELLA_SCELTA`, `ELENCO_DELLA_SCELTA` aggiungere `instinct → instincts` e `bloodline → bloodlines`. In `SCELTA_DEL_PRIVILEGIO` usare `instinct: ['instinct']` e `bloodline: ['bloodline']`. Ammettere la tradizione `bloodline` e le fonti `accessible bloodline tradition cantrips`, `accessible bloodline tradition spells`, `common bloodline tradition 10th-rank spells` solo per chi ha questa tradizione. Stesso problema di tradizione variabile per Strega ed Evocatore.
3. Nello stesso file, tipizzare `rage` con condizione, danni ai livelli 1/7/15, eventuale `againstCaster`, resistenze e anatema anche nullo. `bonusClassFeat` richiede livello, tetto e sei slug verificati tramite `rimandi`. Liste `animals` e `elements` come mappe di elenchi, `dragons` come mappa tradizione/danno. Per le linee aggiungere `tradition`, anche `exemplar`, e `variants` con tradizione/abilità o danno. `wyrmblessedDragons` associa drago e danno. `elementalistFocusSpells` associa elemento e due riferimenti con rango minimo. Verificare insieme appartenenza, identità, assenza di doppioni e chiavi condizionali. Servirà anche per Cineta, Druido, Monaco e compagni.
4. **`atteso.schema.ts`**, `SOLO_SPONTANEI` e `invariantiScelte`. Rendere obbligatoria una sola serie di dieci valori liberi fra `repertoireBeforeMuse` e `repertoireBeforeBloodline` secondo la fonte. Mantenere `signatureSpells` comune. Sommare al totale dei trucchetti liberi il dono di rango 0. Per ogni variante risolta verificare un dono per rango 0–9 a `max(1, 2*rango - 1)`, un iniziale e le soglie indipendenti di Advanced e Greater. Non richiedere per questi casi un `feature` della sottoclasse allo stesso livello del dono. Verificare la somma delle scelte libere fino al 10° e la distinzione slot/conosciuti. Riuso per Oracolo e Psichico.
5. **`atteso.schema.test.ts`**, `controIDati`. I test testuali oggi positivi solo per Ladro e Bardo presumono tradizione letterale, riduzioni di slot e doni della musa. Aggiungere casi separati per la tradizione che rinvia alla linea, testo e varianti delle liste, focalizzati dei tre tipi e rango concesso distinto dal minimo. Per Furia leggere il GrantItem da ChoiceSet come talento bonus, per Elemental Magic distinguere l’opzione riservata al Mago e l’assenza di riduzione. Provare guasti singoli ai danni, grado, condizioni, ID e ranghi. Riuso per Oracolo, Mago e le future sottoclassi a concessioni progressive.
6. **`atteso.test.ts`**. Aggiungere a `SUBCLASS` le liste `instincts` e `bloodlines`. Nei prerequisiti confrontare il nome intero dell’istinto, già comprensivo di Instinct, anche in `animal instinct or untamed order`. Separare requisito di tradizione e nome della linea. Le abilità di Bloodrager includono Medicina dal testo, assente dalle regole numeriche. Per Draconic valutare la chiave di abilità per esemplare. Leggere anche `greater-weapon-specialization-barbarian` nel fattore di specializzazione. Per l’ammissione di Elemental Magic valutare la tradizione risolta, mantenendo la condizione per PG. Nella mappa `sources` inserire per Barbaro rage due volte, quick-tempered, furious-footfalls, brutality, juggernaut, raging-resistance, mighty-rage, greater-juggernaut, indomitable-will, revitalizing-rage, devastator. Per Stregone bloodline-spells, sorcerous-potency, spell-repertoire, signature-spells, majestic-will, bloodline-paragon e i 18 slug di linea ricavati dal tag Foundry. Riuso per Druido, Oracolo e gli altri marziali.
7. **`talenti.test.ts`**, dentro `inScope` prima del ritorno. Il registro porterà da solo i due tratti di classe. Per i restanti dodici documenti servono queste tre righe, verificate ricostruendo l’insieme degli slug. La Dedizione Wellspring è già presente. Le catene servono anche a Bardo e agli altri incantatori con repertorio.

```ts
forced.add('Bloodrager Dedication');
additional.push('surging-might');
chain.push('Bloodrager Dedication', 'Rising Blood Magic', 'Surging Blood Magic', 'Wellspring Mage Dedication');
```

### Piano, comandi e lettori

| File | Intervento e motivo | Altri beneficiari |
|---|---|---|
| `banco/inventario.ts`, `banco/assi.ts`, `banco/prerequisiti.ts`, `banco/requisiti.ts` | Conservare nome Foundry e ID della scelta UI distinti. Tradurre `Bloodline: X` in X solo al confine con l’app. Leggere dal testo la sostituzione di abilità di Bloodrager, coprire i requisiti di istinto, tradizione, «bloodline spell», alternative e grado dell’abilità associata. Registrare i veri ignoti. | Druido, Strega, Oracolo, multiclasse |
| `banco/scelteTesto.ts`, `banco/piano.ts`, `banco/vari.ts` | Modellare sotto-scelte dipendenti, bonus di Furia fuori dai posti normali e variante con Dedizione imposta. Permettere una seconda progressione facoltativa senza perdere la linea. Pianificare per seme anche le varianti con doni tardivi. | Mago, Druido, Guerriero, Cineta |
| `banco/classi.ts` in `tabellaDelPG` | Comporre sottoclasse e archetipo distinti. Applicare lista, sostituzioni di focalizzati e `slotModifier` senza ridurre il repertorio di Wellspring. Per Bloodrager applicare soglie di competenza secondo la catena davvero scelta. | Bardo, Mago, Druido, archetipi con slot |
| `banco/azioni.ts`, `banco/sessione.ts`, `strati/proprieta.ts` | Estendere il ramo riservato al Bardo per repertorio e firma. Includere livello appreso, assegnazioni di linea e gesti del piano o della modale per `barbarianInstinctChoice` e `sorcererExemplar`. Registrare i campi nel confronto e ripetere i gesti nelle proprietà. La modale Barbaro contiene scelte che il piano non espone. | Oracolo, Psichico, Evocatore, compagni |
| `banco/copioneBrowser.ts`, `banco/gestiBrowser.ts`, `scripts/qa/certificazione.mjs` | Tradurre gli stessi gesti in selettori reali, distinguendo casella del piano, modale e scelta di rango. Segnalare le scelte assenti, senza simulare un successo. | Tutte le classi con modali dedicate |
| `strati/scelte.ts`, `strati/numeri.ts`, `strati/paginaMagie.ts` | In `firmeRegolari` e nei controlli di offerta distinguere doni e posti liberi. Estendere i requisiti di copertura e i confronti oggi subordinati a `repertoireBeforeMuse`. Confrontare ID, rango appreso, firme, slot normali e limitati, focalizzati e punti anche in stampa. | Bardo, Oracolo, Psichico |
| `strati/situazioni.ts`, `strati/tiriSituazioni.ts`, `strati/mostrato.ts` | Controllare numeri con e senza Ira, primo Colpo, tipo, agile, PF, CA, divieti, danno iniziale e guarigione da slot, trucchetto, dono e focus. Distinguere effetto automatico, spunta e costo. Aggiungere i valori per PG solo sul piano definitivo. | Monaco, Campione, altri incantatori |
| `strati/volatili.ts`, `strati/volatiliJson.ts` | Se il copione entra in Ira, trattare `activeRage.startedAt` come data generata, validando formato e cambio di giorno. Confrontare sempre round, blocco e PF residui. | Forme e altre durate |
| `oracolo/tipi.ts`, `oracolo/classi.ts`, `oracolo/calcola.ts`, `oracolo/profili.ts` | Aggiungere le due classi all’unione e a `TABELLE`, superare i rami riservati al Bardo per magia e caratteristica, coprire specializzazione e K7 senza «classe senza tabella». | Altri marziali, incantatori spontanei |

Provare i nuovi casi in `banco/piano.test.ts` e `banco/vari.test.ts`, poi nei test dei rispettivi strati. Nessun aggiornamento fisso delle dimensioni della CI. I contratti dovranno distinguere il mancato supporto dell’app dall’assenza del gesto nel banco.

## Comandi eseguiti nella prima parte

- `npm.cmd --ignore-scripts test -- --run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts`. Due esecuzioni, prima e dopo l’ultima integrazione dei dati. In entrambe 355 verdi e due rossi su 357. `atteso.test.ts` verde sui 114 casi delle classi registrate.
- Lettura Python in memoria dei documenti e dei JSON consegnati. Confrontati 40 livelli per ID e nomi dei privilegi, gradi, PF, progressioni di talenti e opzioni, ranghi e somme delle scelte libere, fonti e tag delle sottoclassi, riferimenti di talenti, doni e sostituzioni. Verificati 776 slug e 776 ID distinti e differenza vuota con l’inventario esteso dalle tre righe proposte. La sola scansione di abilità a percorso fisso non basta per Medicina da testo e la chiave variabile Draconic.
- Sonde temporanee Vitest in `atteso/`, stessi limiti e `--no-cache`, rimosse. Input parziali sui singoli lettori, nessun PG intero. Due errori di scrittura delle sonde (nome della variabile animale, separazione di un import) risolti prima di usare i risultati. L’ultima replica sui due percorsi Bloodrager completa entrambe le prove.
- `npm.cmd run check:delegato -- --base 3cb293221 --no-tsc --allow "src/certificazione/atteso/**,docs/report/banco-barbaro-stregone-codex.md"`. Limiti passati anche al Vitest interno tramite preload Node in memoria. Esito in fondo.
- test:guardie non lanciato. In questa fase sono ammessi i controlli mirati e la chiusura senza audit, i due inventari attendono i file comuni.

## Checklist

Per la seconda parte i punti 1, 5, 9, 14 e 15 includono i controlli e i limiti riportati sopra. Il seguente elenco conserva il dettaglio della prima parte.

1. **N.a.** Nessun fix. I due rossi d’inventario sono riportati sotto.
2. **N.a.** Nessuna nuova stringa UI. Dati di riferimento in inglese come le altre classi.
3. **N.a.** Nessuna modifica alle etichette dell’app.
4. **Sì.** Riferimenti slug/ID verificati sui documenti e prova delle due rappresentazioni su Bloodrager.
5. **Sì, parziale.** Soglie e totali sui 20 livelli, esempi di discesa nei lettori. Mancano le sequenze complete.
6. **N.a.** Nessuna nuova riga situazionale nell’app. Verificata la disponibilità dei modificatori nei casi indicati.
7. **N.a.** Nessun salvataggio o inventario modificato.
8. **No.** Nessuna sessione desktop o mobile in questa parte.
9. **Parziale.** Verificati duplicati, contributi di Ira e posti del repertorio. Nessuna prova del consumo finale.
10. **Sì.** Conteggi dei file, riferimenti e perimetro ricontrollati sul disco.
11. **Sì per l’atteso.** Fonti, pagine e nomi dei documenti riportati senza trascrivere i manuali. Nessun fix da accompagnare con test.
12. **Sì.** Il confronto dal dono al rango effettivo ha rivelato due perdite di rango. La verifica del testo di Exultant ha distinto gli slot extra da Breadth.
13. **N.a.** Nessuna estensione di un fix. Indicati i casi analoghi e i limiti del censimento.
14. **No.** Solo i tre file pertinenti, sonde e fixture di chiusura. Nessuna PR.
15. **Parziale.** Elenco dei lettori sopra. Restano le prove dal gesto alla scheda.
16. **Sì sui dati.** Nessun doppione nelle 776 voci. I 31 talenti di classe esistenti non sono stati ricopiati.

## Test visti rossi prima del fix

**Seconda parte.** I due inventari originariamente rossi sono ora verdi. Ho visto fallire la classificazione degli esemplari del GM, la rotazione limitata a 23 stirpi, la doppia assegnazione di Arcana, la separazione fra dono e scelta manuale, le tre scelte di Blessed Blood, l'attribuzione automatica dell'abilità divina fuori dalla classe, il registro delle lacune e il conteggio delle copie di Furia. La copia futura è conservata. Si conta la voce efficace al livello corrente. L’ultimo controllo di scheda ha inoltre trovato 40 volte la differenza tra il titolo Foundry e l’etichetta Angelic. Adesso menu e scheda usano lo stesso nome breve, mantenendo la verifica contro il titolo della variante e contro la traduzione. Riprova delle 40 viste verde. Restano visibili i rossi 12 e 18 del prodotto.

**Prima parte.** Nessuna correzione richiesta. `atteso.schema.test.ts › schema dell’atteso: le tabelle vere › caricano senza errori e sono intere` confronta 6 classi registrate con 8 file. `talenti.test.ts › una voce, e una sola, per ogni talento nel perimetro` confronta 628 voci attese con 776 presenti. Anche dopo la registrazione serviranno i nuovi campi. Ho chiamato direttamente `validaTabellaClasse` per individuare quelli respinti. Questi rossi riguardano il banco e sono distinti dai 17 rilievi dell’app.

## Da ricontrollare nel browser

Verificare la modale del Barbaro, la seconda casella del tipo di danno, i menu condizionali di linea ed evoluzione, selezione, riapertura, spesa e stampa a 1440 e 375. Nessun fix visivo o di flusso.

## Non verificato

Per la seconda parte vedere la sezione delle prove e le lacune di piano. Alla fine della prima parte valevano i limiti seguenti.

Nessun giro del banco, PG pesante, suite, build, controllo completo dei tipi, audit o QA browser. Nessun conteggio di copertura dei talenti giocati. I 148 talenti hanno una voce di riferimento, ma non ho eseguito ogni loro azione in gioco. Nessuna garanzia di assenza di altri difetti. Restano da provare tutte le combinazioni di talenti, tradizioni, condizioni esterne, altre classi e cambi di fonte. I file comuni sono rimasti intatti.

## Decisioni richieste

Nessuna. Il piano effettivo è nella seconda parte. Per i casi rari e minori la destinazione successiva è il registro dei seguiti, fuori dai file autorizzati.

## Lezione nuova / Candidato strumento

Per gli incantatori spontanei conviene un test che segua ogni dono fino al rango offerto e conti i posti liberi prima/dopo un prestito. Un confronto di soli ID e massimi sarebbe verde anche nei casi 5 e 11.

## Chiusura della seconda parte

Controllo finale con `npm.cmd run check:delegato -- --base 8b37904a7 --no-tsc --allow "src/certificazione/**,docs/certificazione/**,scripts/giro-banco/**,scripts/qa/certificazione.mjs,docs/report/banco-barbaro-stregone-codex.md"`, senza audit né `--cert`. **Esito verde** sui 38 file in area, ESLint senza errori o avvisi nuovi sui 33 TypeScript, fixture QA e 10 file di test vicini verdi. Il comando salta sei file pesanti. Scelte, numeri e scheda sono stati eseguiti a parte sui due PG, insieme a K3. Sonde rimosse. La cache Vitest del 26 dicembre preesisteva e non è stata modificata.

## Chiusura della prima parte

`check:delegato` ha controllato gli otto file rispetto a `3cb293221`. Area rispettata, nessuna sonda residua, dati Foundry intatti, fixture QA verde. Nessun TS/TSX da sottoporre a ESLint o test vicino da lanciare. Tipi saltati con `--no-tsc`. Questo comando non esegue i due inventari rossi indicati sopra.

```text
ESITO: VERDE
```
