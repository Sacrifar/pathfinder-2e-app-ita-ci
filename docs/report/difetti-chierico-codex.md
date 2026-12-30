# Chierico · differenze trovate scrivendo gli attesi

## Esito

Ramo `claude/codex-chierico`, base `c48b8a9cc`. Nessun commit. Chiusi i rilievi 1, 5, 6, 7, 8 e 9. Il 4, aperto nella prima consegna, è chiuso nel [Ritocco 1](#ritocco-1). I punti 2 e 3 erano già risolti. Ho letto il report di doppio-5-codex in sola lettura. Nessuna modifica a quel worktree o a `src/certificazione`.

## File e comportamento

### B1801 · Battle Creed

[Divine Mysteries pp. 272–274, Battle Harbinger](https://2e.aonprd.com/Archetypes.aspx?ID=304), manuale locale righe 18899–18971, `battle-creed.json` e sette description. «Instead of choosing a doctrine, you follow the battle creed». Dei tre rami per i privilegi sostituiti in `fighterWarriorOfLegend.ts` uno solo cambia una serie intera. Il selettore Doctrine rimane, spariscono le sei Doctrine numerate, Resolute Faith e Miraculous Spell. Il piano, la stampa e i prerequisiti leggono le sette righe di `clericBattleCreed.ts` con livello e traduzione dei privilegi. `activeRules.ts` le vede solo al livello giusto.

| Livello | Privilegio | Verifica sulla scheda |
|---|---|---|
| 1 | Initial Creed | Armature leggere e medie e armi da guerra addestrate, Tempra esperta. Semplicità Letale per il pugnale di Pharasma. |
| 5 | Lesser Creed | Esperto in armi semplici, da guerra, senz’armi e arma favorita. CD di classe esperta e specializzazione critica della favorita. |
| 9 | Moderate Creed | Colpo Reattivo. Volontà resta esperta. |
| 11 | Greater Creed | Attacco con incantesimi e CD esperti, anche al 19°. Riflessi esperti per Reflex Expertise. |
| 13 | Major Creed | Arma favorita e Tempra a maestro. Un successo di Tempra diventa critico. Con Divine Defense, esperto senza armatura e nelle leggere e medie. Specializzazione dell’Arma dà +3 col pugnale, +2 con la spada lunga. |
| 15 | True Creed | CD di classe e Volontà a maestro, vedi B1804. |
| 19 | Final Creed | Maestro senza armatura e nelle leggere e medie. CD di classe leggendaria. |

Tutti i 20 livelli sono confrontati con numeri indipendenti in `difettiChierico.test.ts`. I gradi, le concessioni e gli slot ordinari risultavano già corretti. Cinque trucchetti nella tabella. Dal 5° due slot del rango più alto e due del precedente. Al 19° e 20° sono 2 + 2 di rango 8 e 9. La Fonte di battaglia offre Anatema e Benedizione, 4 slot al 1°, 5 al 5°, 6 al 15°. La prova sul tiro in `spells/buildSpellRollData.ts` ha trovato CD 33 anziché 37 al 19° nelle due aure. Ora gli slot normali e quelli della Fonte usano la CD di classe con le condizioni per queste due aure. Controllo negativo con Paura.

Per la [specializzazione critica delle dottrine](https://2e.aonprd.com/Doctrines.aspx) ho trovato quattro privilegi con `CriticalSpecialization` e `item:deity-favored`. Tre del Chierico dicono «you apply the weapon’s critical specialization effect» alla stessa soglia del grado esperto. Ora `grantedCritSpec.ts` legge il grado della favorita della classe, anche come seconda classe. Prova con pugnale prima e dopo la soglia e con spada lunga esclusa.

| Privilegio | Fonte | Livello |
|---|---|---|
| Lesser Creed | Divine Mysteries p. 273 | 5 |
| Third Doctrine (Warpriest) | Player Core p. 112 | 7 |
| Fourth Doctrine (Cloistered Cleric) | Player Core p. 112 | 11 |
| Avenger | Ladro, richiede il bersaglio impreparato | percorso distinto, invariato |

### B1802 · Benedizione Eterna

[Player Core p. 120, Eternal Blessing](https://2e.aonprd.com/Feats.aspx?ID=4694), [Bless, p. 318](https://2e.aonprd.com/Spells.aspx?ID=1451), righe 9529–9538 e 24483 del manuale. `eternal-blessing.json` dice «continuously surrounded», l’effetto indica «+1 status bonus to attack rolls». Una sola Aura di talenti, stirpi, retaggi e background richiama un effetto con quel selettore. `recalcModifiers.ts` mappa `attack-roll` nel ramo delle aure. Rimane il solo interruttore già acceso come richiesto da DECISIONI-UTENTE. Verificati +1 in mischia, a distanza e per gli attacchi con incantesimo, 0 con aura sospesa, +1 con Benedizione lanciata anche in presenza dell’aura. Nessun nuovo timer.

### B1803 · Fonte Divina

[Player Core p. 111, tabella e note del Chierico](https://2e.aonprd.com/Classes.aspx?ID=33), righe 8795–8800. Due description con slot aggiuntivi al rango più alto della classe, Divine Font e Battle Creed. Come deciso nel brief, l’asterisco del 19° e 20° dà **sei slot di 10°** per entrambe le dottrine ordinarie. Miraculous Spell continua a dare un solo slot ordinario di quel rango. Per Battle Creed il rango massimo disponibile resta 9.

`classSpellExtras.ts` usa il rango massimo degli slot effettivi. La quantità spesa si conserva per sorgente, compresi gli usi sospesi a livello basso. `RestrictedSlot` conserva gli incantesimi consentiti e gli usi, senza una lista separata di preparazioni di Fonte. Le preparazioni ordinarie rimangono nel loro rango. Provata una vecchia scheda con sei usi al 9° e Guarigione preparata e spesa al 9°, apertura al 19°, discesa al 1°, risalita al 20°, export/import e ritorno. Aggiornati il precedente tetto in `classSpells.test.ts`, l’atteso indipendente in `__reference__/oracle.ts`, la nota in `referenceSpec.ts` e l’àncora scritta a mano in `specs/cleric.ts`.

### B1804 · True Creed

Divine Mysteries p. 274, riga 18948. True Creed concede il grado, senza l’aggiustamento del successo presente in Major Creed e in Resolute Faith. Nella ricerca dei TS a maestro senza l’espressione «critical success» resta un caso pertinente. Light Mortar Innovation cita Munitions Master e Second Path to Perfection usa «critically succeed». `saveDegreeUpgrades.ts` distingue la Volontà di questo Chierico nella vista della singola classe. Invariati gli effetti di altre classi o oggetti.

### B1805 · Battle Harbinger Dedication

Divine Mysteries p. 274, riga 18971. Un solo talento nel catalogo concede «another general feat» o «different general feat». In `featSupplementRules.ts` una ChoiceSet e la relativa concessione usano la condizione `feat:toughness`, come nell’alternativa di Jalmeri Heavenseeker. Il piano verifica il possesso precedente alla concessione, i requisiti e il livello del talento scelto. Provati Robustezza già posseduta al 1°, Dedizione al 2°, scelta di Atletica e Fleet, perdita della Robustezza esterna e ritorno alla concessione normale. Una seconda prova prende Robustezza dal retaggio Umano Versatile e risponde prima al menu del talento generale in italiano, poi ad Acrobazia.

La nuova scelta occupa il secondo posto. Se Acrobazia e Atletica erano già addestrate, la vecchia sostitutiva poteva trovarsi lì. `featChoiceMigration.ts` conserva la risposta nel terzo posto, con e senza mappa. Provati Artigianato, riapertura, 1 → 20 e file esportato e reimportato.

In `grantOwnership.ts` lo scambio si limita alla concessione fissa e all’alternativa salvata. Due casi con questa forma di concessione condizionata al possesso di un talento, Battle Harbinger e Jalmeri. La rimozione e il ripristino di una fonte precedente eliminano la copia ridondante di un talento non ripetibile. Restano le altre concessioni storiche della stessa Dedizione con i loro discendenti e gli usi spesi.

### B1806 · Nomi dei privilegi

Su 556 riferimenti di 29 classi ho ritrovato 12 etichette diverse dal nome del file, una già gestita (Debilitating Strikes). Gli altri 11 ora si risolvono in `activeRules.ts` tramite il nome della fonte dell’UUID quando manca la definizione diretta. Il filtro dei privilegi applicati dal motore generico rimane. Il nome mostrato nel piano resta quello della classe. Per Deity vedi [Player Core, Chierico](https://2e.aonprd.com/Classes.aspx?ID=33), riga 8689 del manuale e `deity-cleric.json`.

| Classe | Etichetta | Definizione letta | N. |
|---|---|---|---|
| Chierico | Deity | Deity (Cleric) | 1 |
| Alchimista | (Choice) Greater Field Discovery | Greater Field Discovery | 1 |
| Pistolero, Inventore, Investigatore, Monaco | Greater Weapon Specialization (Level 15) | Greater Weapon Specialization | 4 |
| Investigatore | Incredible Senses | Perception Legend | 1 |
| Investigatore, Spadaccino | Vigilant Senses | Perception Mastery | 2 |
| Investigatore | Light Armor Mastery (Level 19) | Light Armor Mastery | 1 |
| Fattucchiere | Hexes | Hex Spells | 1 |

### B1807 · Risucchiato, primo tentativo

[Player Core p. 443, Drained](https://2e.aonprd.com/Conditions.aspx?ID=68), riga 34011. La rimozione aumenta il massimo, senza cura immediata. Sei passaggi decrescenti tra classi da 6, 8, 10 e 12 PF (4, 16, 7 e 2 classi). Sono 258 coppie possibili a Costituzione invariata. Provate le sei transizioni nella funzione, poi il caso reale.

Con l’Halfling di 1° a Cos +0 senza classe il ricalcolo parte da **0/0**. Con Risucchiato 1 e Mago diretto, oppure Chierico e poi Mago, si vede 11/11. Tolta la condizione e passando al 2° si ottiene 11/18 o 13/18. Conservare il primo massimo nei cambi di scheda aveva superato la prova isolata, che partiva però dai soli PF della stirpe. La prova della scheda completa ha riprodotto il difetto anche dopo il tentativo. Il calcolo non distingue il massimo maggiore dovuto alla classe da quello di un precedente livello da ripristinare. Ho ritirato modifica e prove sperimentali, come richiesto per i casi minori senza soluzione piccola e sicura.

## Test visti rossi prima del fix

Prima esecuzione di `src/utils/difettiChierico.test.ts` sulla base, 12 rossi e un verde. I confronti delle competenze per tutti i livelli erano verdi in partenza. Le prove aggiunte poi su danni, ordine inverso e piano effettivo sono verifiche ulteriori.

- B1801. Piano con sei Doctrine, zero Creed, specializzazione critica assente alle tre soglie, CD errata per Anatema e Benedizione.
- B1802. Aura di livello 16 senza bonus all’attacco con incantesimo, anche dopo riapertura.
- B1803. Entrambe le schede di 19° ancora al rango 9.
- B1804. Successo di Volontà promosso, fonte generica per Tempra.
- B1805. Nessuna opzione Fleet. Durante il ricontrollo sono caduti anche la vecchia sostitutiva, due casi in `innateLevelChanges.test.ts` e la prova di rientro di Robustezza (due copie). Tutti riprovati verdi, senza cambiare le prove sugli innati.
- B1806. Undici letture mancanti sulle classi.
- B1807. Caso Halfling ancora rosso nella prova sperimentale, nessuna modifica mantenuta.

## Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --silent <file>`, un comando per volta. File selezionati dagli import e dai nomi. Primo gruppo 105 file verdi (3 prove saltate), secondo 132 su 133 (una prova saltata). Ripresa degli innati e dei file di concessione con le prove aggiuntive, prima 19 su 20 poi 21 su 21 con 902 prove verdi. Ultimi tre file, incluse le righe del piano e il retaggio, 66 verdi. Le 14 prove definitive del Chierico sono tutte verdi.
- Diagnostica tramite API TypeScript sui 17 file TS del diff, zero errori. `--no-tsc` nel controllo del delegato per evitare `tsc -b`.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, sui 19 file della consegna. Lint senza errori o nuovi avvisi, fixture QA e 17 file del controllo verdi. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una volta, tutto verde in 694 secondi. Principale 106 file, 6.328 prove superate e 33 saltate. Isolati 3 file e 15 prove superate.

## Checklist

1. **Rosso prima del fix** sì per i difetti, con esiti e controlli aggiuntivi sopra.
2. **EN e IT** sì, nomi già tradotti. Provati la dicitura del talento generale e Credo Maggiore.
3. **Nomi italiani** sì, riuso delle chiavi e delle traduzioni di classe esistenti.
4. **Slug e ID** sì, Benedizione Eterna e Robustezza provate anche con ID Foundry.
5. **Livello** sì, 1–20 per la progressione, riaperture con ritorno al 1°.
6. **Righe inerti** sì, la spunta esistente cambia i tiri. Nessuna nuova spunta.
7. **Inventario** non applicabile, nessuna modifica alle armi salvate.
8. **Desktop e mobile** no per la verifica visiva. Provati i lettori comuni e il piano.
9. **Doppia applicazione** sì, una sola Robustezza e +1 complessivo con entrambe le Benedizioni.
10. **Conteggi** sì, catalogo e prove distinti sopra.
11. **Manuale** sì per le regole del Chierico e Risucchiato. Per gli altri alias verificato il collegamento al file, senza rivedere le regole delle classi.
12. **Critica** sì, il passaggio da prove isolate a schede complete ha portato a ritirare il tentativo sui PF.
13. **Estensioni** sì, altre dottrine, lettori degli alias, scambio delle concessioni e limiti sopra.
14. **Prove dell’area** sì nei limiti richiesti, per import, nomi e selettori.
15. **Lettori** sì per le vie indicate. Piano dei livelli, privilegi raggiunti, prerequisiti, attacchi, CD del tiro, gradi dei TS, slot ristretti e preparazioni ordinarie.
16. **Collisioni** sì, due ordini di compilazione, risposte vecchie, perdita e ritorno della fonte, concessioni di altre origini.

## Da ricontrollare nel browser

A 1440 e 375 px controllare righe e descrizioni nel piano, menu della Dedizione, arma favorita, pannello delle aure, finestra di tiro di Anatema, TS e contatori della Fonte. Controllare anche la stampa dei livelli.

## Non verificato

Nessuna sessione nel browser, suite completa, build, `tsc -b`, audit, giro del banco o CI. Nessun test sull’intero archivio dell’altro autore. Le prove di export/import intercettano il file prodotto dall’app e lo rileggono tramite il suo importatore. Nessun intervento sulla durata del congedo di Benedizione Eterna, sui bersagli alleati o sulle capacità di classi diverse da quelle indicate.

## Decisioni richieste

Nessuna. Per la chiusura di B1807 si veda il ritocco seguente.

## Ritocco 1

Base `08a126f01` su `claude/chierico-e-banco`. Correzioni B1810–B1816 e chiusura di B1807. Le note sul primo tentativo di B1807 descrivono lo stato prima di questo ritocco.

### B1810 · Arma favorita e armi specifiche

GM Core p. 243 e dati completi di Searing Blade e Serpent Dagger. Player Core pp. 112–113 e 283, Divine Mysteries pp. 273–274. Controllate anche le description di Weapon Specialization, Lesser Creed, Major Creed, Third Doctrine (Warpriest) e Fourth Doctrine (Cloistered Cleric).

La corrispondenza va dall’arma impugnata al tipo richiesto. Per una Searing Blade valgono il nome proprio e `baseItem: longsword`. Una regola per Searing Blade rimane esclusiva di quel nome. Restano leggibili le precedenti chiavi di competenza con apostrofo convertito in trattino.

| Punto controllato | Esito |
| --- | --- |
| `weaponFamiliarity`, `rogueAvenger` | Unico confronto per Chierico con eventuale Sincretismo, Campione, Ranger Vindicator e Ladro Avenger. Lo leggono anche Deadly Simplicity, Deific Weapon, competenza e specializzazione critica della favorita, colpi dell’Avenger |
| `weaponFamiliarity`, `featProficiencies` | La riga `weapon:<slug>` del talento Weapon Proficiency e la scelta di Unconventional Weaponry valgono sulle versioni nominate. `item:base:` e la forma breve `item:<arma>` usano il tipo. `item:slug:` resta puntuale |
| `weaponOptionalModifiers` | Il predicato aveva la base, ma la perdeva ricostruendo l’arma per il calcolo del grado. Ora la passa anche a quel calcolo |
| Guerriero, altri gruppi e familiarità | Maestria e Leggenda, armi avanzate, bombe e armi da fuoco leggono già il gruppo o la categoria. Le familiarità con predicati su tratti, gruppo o base restano su quei dati. Aristocratic Arms confronta già il tipo, la spada giornaliera del Tengu usa l’istanza |
| `pf2e-math`, `strikeData`, `grantedCritSpec` | Il nuovo confronto raggiunge tiro, danno di specializzazione e riga del critico. Anche i lettori del grado di Commander, Exemplar e Undersea Privateer passano dal calcolo comune |

**Confronti separati rimasti invariati.** La ricerca nei sorgenti ha seguito nome, slug, base, arma favorita, gruppo e lettori della competenza. L’elenco distingue controlli potenzialmente da estendere e riferimenti intenzionalmente esatti. Non ho verificato ciascuno come difetto di gioco.

- `grantedStrikeAlterations.strikeRuleProperties` confronta il nome per `item:deity-favored` nelle proprietà di AdjustStrike. `magusStudyStrikes` confronta Staff e Bladed Scarf, `monkStrikeAlterations` le spade di Waterfowl Stance e Shuriken, `investigatorDeviseStratagem` Sap e `agileShieldGrip` Shield Boss e Shield Spikes.
- `prereqValidator` identifica dal catalogo le armi degli ordini degli Hellknight, la favorita della divinità, Staff e i tipi indicati dai prerequisiti. `clericDomainSystem` identifica la favorita semplice e il dado di base. `battleFormSacredWeapon` cerca espressamente la versione ordinaria. `featChoiceOptions`, `featChoiceParsing`, `featurePlanChoices` e `spellText` elencano o traducono i tipi.
- `weaponPredicateFilter`, `classFeatureStrikes` e `activeRules` mantengono gli identificatori di singoli oggetti e gli atomi di slug. `strikeTraitToggles`, `weaponRange`, `situationalEffects`, `strikeOutcomeTicks`, `weaponNotes`, `bombOwnDamage` e `wieldedWeapons` hanno anche riferimenti a oggetti, munizioni, Colpi o famiglie particolari. Le scelte per istanza, incluse quelle degli effetti, non si propagano.

### B1811 · Aura Enhancement

La description del talento e [Archives of Nethys, Battle Harbinger](https://2e.aonprd.com/Archetypes.aspx?ID=304) confermano le due aure aggiuntive. Una lista in `clericBattleCreed` alimenta sia le righe della Fonte sia la CD del tiro da slot ordinario. La presenza effettiva del talento determina il livello iniziale. La prova copre l’acquisizione al 4° e quella rinviata all’8°, con slug e ID Foundry, ritorno al 1° e importazione.

### B1812 · Perdita del requisito del talento generale

Seguita la distinzione del progetto fra offerta e talento acquisito. `featPlanChoices` giudica i requisiti sui gradi permanenti al livello del posto. `featSlotUsage.getFeatsInPlay` e `getEffectiveFeats` escludono fra l’altro i posti inattivi e i talenti rimasti senza la Dedizione richiesta. Non sospendono un talento generale acquisito quando cambia il grado di un’abilità. Il caso esaminato perde Atletica, mentre la Dedizione rimane.

Il piano ricontrolla i requisiti del talento concesso separatamente dal filtro dei candidati già posseduti. La riga conserva la risposta e mostra l’avviso localizzato «Prerequisiti mancanti» mediante `staleNote`, letto da LevelSidebar e MobileCharacterSheet. Come negli altri posti, Hefty Hauler dà ancora +2 a entrambe le soglie dal 2° finché resta acquisito. Ripristinando Atletica l’avviso scompare. È la convenzione del builder richiesta nel brief, diversa dalla sospensione proposta nel rilievo.

### B1813–B1816 · Nomi e testi

- B1813. `generalFeat` riusa `builder.generalFeat`, «Talento generico» in italiano.
- B1814. Entrambe le occorrenze del nome del faro di Ruin Delver sono «Luce del Guanto» come nel glossario.
- B1815. Tempra del Soldato della Fede dal 15° cita «Quinta Dottrina (Soldato della Fede)». Il Credo di Battaglia conserva Credo Maggiore. Estesa la scansione a tutti i livelli 1–20 delle classi e alle specializzazioni con progressione sostitutiva. Sulla base i soli sei casi generici erano i livelli 15–20 del Soldato della Fede.
- B1816. «Il gruppo predefinito è quello di Maestria». L’unica altra occorrenza di «di default» in `it.ts` era il suggerimento del GM per la prova di gruppo. Corrette entrambe.

### B1807 · Cambio della classe con Risucchiato

Entrambi i percorsi di selezione della classe passano per lo stesso completamento. Il calcolo ordinario determina il nuovo massimo con la condizione. Quando si parte a PF pieni, senza riserva precedente, la nuova riserva creata esclusivamente dal passaggio a una classe con meno PF viene scartata. Restano invariati i PF effettivi, i feriti e le riserve preesistenti di livello. La riapertura di una vecchia scheda non cancella una riserva di origine sconosciuta. Nessuna eccezione K1.

### Test visti rossi prima del fix

| Prova | Prima | Dopo |
| --- | --- | --- |
| Claustrale di Iomedae, Searing Blade al 13° | +3 al tiro, 0 danni di specializzazione, critico assente | +20, +2 e critico di spada, contro +18 e +2 della Longsword |
| Credo di Battaglia di Pharasma, Serpent Dagger al 13° | +19, +2 e critico assente | +21, +3 e critico di pugnale, contro +20 e +3 del Dagger |
| Specializzazione critica della favorita | Assente sulla versione specifica | Presente dal 5°, 7° e 11° nelle rispettive dottrine, assente prima |
| Fonte con Aura Enhancement e CD delle nuove aure al 5°, 15° e 19° | Due righe, CD 17, 29, 33 | Quattro righe, CD 19, 31, 37 |
| Umano Versatile di Pharasma con Robustezza, Atletica sostituita da Acrobazia | Hefty Hauler senza avviso | Avviso, scelta e bonus conservati, ripristino verificato |
| Etichetta e testi | Flag senza nome, faro inglese, fonte generica, due prestiti in italiano | Etichetta e testi controllati, nessuna fonte generica nel campione esteso |
| Halfling al 1° con Risucchiato 1, Chierico → Mago, rimozione e 2° | 13/18 anziché 11/18 | 11/11 prima della rimozione, 11/18 al 2° come il Mago diretto. Riserva reale di 41 PF del 5° ripristinata a 41/46 |

Nella verifica di compatibilità è emersa anche una perdita della vecchia chiave con apostrofo nella prima implementazione. Aggiunta la prova rossa con `weapon:king-s-blade` e mantenuta la lettura precedente.

### Verifiche e limiti

- 13 prove rosse nei tre file mirati sulla base. Per Ruin Delver corretta anche la lettura del dizionario nella prova e riprodotto il rosso sul testo. Dopo le modifiche 131 verdi in cinque file, compresi `drainedHitPoints` e `levelSections`.
- Dopo le ultime prove di compatibilità, selezione per import dei moduli modificati e dei testi IT. Cinque gruppi successivi di 125, 125, 125, 125 e 119 file. 12.977 test superati, uno saltato in `classFeatureDescriptionsIt.test.ts`. Un comando per volta e al massimo due fork.
- Diagnostica TypeScript senza emissione sui 16 file TS modificati, zero errori.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` verde sui 19 file, con 31 file di test e fixture QA verdi. Nessun errore o nuovo avviso ESLint. `npm run test:guardie -- --skip-audit` verde in 477 secondi, eseguito una sola volta.
- Non eseguiti browser, prova visiva a 1440 e 375 px, stampa, CI, suite integrale, build, `tsc -b`, audit o giri del banco. I test ricostruiscono le schede minime del revisore e usano esportatore e importatore JSON dell’app con API del browser simulate. Verificata la riga del piano condivisa dai due layout.
- Seguiti 1–3 esclusi dal brief. Restano da valutare separatamente il doppione di Sapienza nella Dedizione, il ritorno a Robustezza al 1° e la migrazione della risposta compatta sintetica.

### Checklist del ritocco

1. **Rosso prima del fix** per i sei punti, casi sopra.
2. **EN e IT** riuso delle chiavi per etichetta generale e avviso.
3. **Nomi italiani** glossario del faro e nome della Quinta Dottrina esistente.
4. **Identificatori** slug e ID di Aura Enhancement, base e nome specifico dell’arma.
5. **Livello** 1 → 20 → 1 e soglie intermedie.
6. **Righe inerti** nessuna nuova spunta.
7. **Inventario** armi impugnate a una mano con rune proprie.
8. **Desktop e mobile** dati comuni verificati, prova visiva da fare.
9. **Doppia applicazione** competenza migliore, niente somma tra base e nome.
10. **Conteggi** quattro aure col talento, due senza. Sei occorrenze generiche per Tempra, due chiavi con il prestito italiano.
11. **Fonti** JSON, manuali del lotto, glossario e Archives of Nethys.
12. **Critica** perdita e ritorno del requisito, selezione tardiva, PF di livello.
13. **Estensioni** confronti separati elencati sopra.
14. **Prove dell’area** selezionate per import.
15. **Lettori** riga del Colpo, predicati, Fonte e tiro, piano, TS e riapertura.
16. **Collisioni** nomi propri e base in entrambi i versi, chiave salvata con apostrofo.

## Dal giro a 87 PG

Base `5814c7629`, ramo `claude/chierico-e-banco`. Interventi sull’app. Nessuna modifica al banco o ai JSON Foundry.

### Attacco degli incantesimi · B1817

In Incantesimi l'ultima parte indica gli altri modificatori **del tiro**. È il residuo del totale effettivo dopo caratteristica e competenza (grado e livello), quindi rispetta anche cumulo per tipo, condizioni e variante senza livello. Il nome della caratteristica viene dallo stesso calcolo. La CD conserva il suo calcolo separato. Nel catalogo 19 talenti e 34 carte hanno almeno un FlatModifier con selettore di attacco generale o magico, compresi selettori multipli e bonus condizionati. Il conteggio indica candidati, non bonus sempre applicabili.

Prove sul pannello renderizzato al 16° con caratteristica +5. Sacerdote della Guerra con Benedizione Eterna, +5 +4 +16 +1 = +26, CD 35. Mago con bonus di oggetto +2 al tiro magico, +5 +6 +16 +2 = +29, CD 37. Controllate anche le altre righe.

- I TS sul telefono ricavano gli altri modificatori dal totale. Per le abilità `calculateSkills` separa oggetto, armatura e resto.
- L'anteprima CA di Opzioni armatura somma le sue parti e mostra separatamente lo scudo. La CA di scheda usa `getSheetDefenses`. La vecchia scomposizione in DefensePanel è commentata.
- Nei Colpi il totale arriva da `getStrikeAttackBonus` e la formula dei danni ha la propria scomposizione. Le strisce delle altre fonti magiche mostrano i totali, senza la voce fissa Oggetto +0.

### Talenti e carte · B1818 e B1819

Incrocio temporaneo sui dati caricati di 6.486 talenti e 545 carte. 48 talenti hanno almeno un FlatModifier con predicato `self:effect:`. Confrontati anche nome, riferimenti della fonte, selettori multipli e tipo di beneficio. Quattro candidati con selettore comune.

| Coppia | Esito |
|---|---|
| Dueling Parry e carta omonima | Con la carta si accende anche il predicato del talento. Prima due +2 di circostanza registrati, ora un solo +2 attribuito alla carta. Il comando manuale da solo funziona e con la carta attiva il pannello non lo ripropone. Controllati mani vuote, spada, spada e scudo. |
| Reflexive Shield e carta omonima | Lo scudo alzato è un interruttore dell'equipaggiamento. La formula del talento dava 0 e la carta +2 fisso. Ora si legge il bonus effettivo dello scudo alzato e si mantiene una sola fonte. Con e senza carta +1 per Buckler e +2 per Steel Shield (Player Core p. 145, Reflexive Shield). |
| Masked Casting e Avert Gaze | Due circostanze distinte, discredere illusioni ed effetti visivi. Restano opzionali sul tiro. |
| Juvenile Flight | La carta appartiene alla versione precedente. Il talento Remaster non la suggerisce, i due modificatori di volo hanno predicati e tipi diversi. |

Dueling Dance di Guerriero e Spadaccino mantiene Parata. La libreria dell'app non ha una carta autonoma di Danza. Provato il Guerriero con entrambi i talenti. Il confronto comune in `processEffectBonuses` riguarda solo il contributo di un talento omonimo con lo stesso selettore e tipo. Nessuna spunta aggiunta. Per Scudo Riflesso la prova riguarda l'uso con scudo alzato, non l'attivazione arbitraria di una carta senza i requisiti.

### Ordine di dominio · B1820

Il salvataggio minimo e il ritorno alla dottrina possono ricreare la concessione del Claustrale in coda. `getSelectedDomains` legge le concessioni iniziali per livello, con quella di dottrina per prima a parità di livello. La lista ordinata è una copia. `classSpellExtras` e il recupero delle fonti di devozione in `recalcSpells` condividono già i lettori di dominio. Verificata la sequenza dei due incantesimi al 4° e di tutti e tre con il dominio avanzato all'8°, dopo ricostruzione e riapertura.

### Testi · B1821–B1825

- Sincretismo usa i nomi già disponibili e «Arma preferita». Verificate opzioni IT ed EN sull'intero menu, esclusa la prima divinità. Su 483 divinità e pantheon ci sono 91 nomi italiani. Sui nomi di catalogo `scanText` passa da 88 segnalazioni a zero. I nomi propri privi di traduzione restano in inglese.
- 508 riferimenti ad armi, 103 nomi distinti. Sei privi di nome italiano nel lettore. Aggiunti Fauci, Artiglio, Unghie, Zanne e Bomba Alchemica dai dizionari. Rimane Shuriken Drone, senza corrispondenza trovata.
- Su 2.036 incantesimi i 53 con area a cono erano già tradotti. Lament ha il cono nella gittata. Il lettore ora riusa quello delle aree anche per i casi analoghi Light of Revelation e Primal Chorus. Ignite Ambition passa per le errata prima del testo semplice e di quello annotato.
- Un requisito di Flexible Form, una citazione di Tripkee Dita Appiccicose, due di Guarigione alla Luce del Sole e una descrizione di Exacting Strike («di seguito»). «Silver Mount» e «focus divino» lasciati invariati perché manca una voce pertinente nel glossario.

### Verifiche del seguito

#### Test visti rossi prima del fix

Rossi prima delle modifiche in SpellsPanel.focusSources, parryEffect e difettiChierico. Riprodotti +25 invece di +26, +27 invece di +29, la doppia fonte, l'ordine invertito e i testi. Ulteriori casi rossi con i due scudi e le altre forme nella gittata.

Nel complesso 409 file distinti e 9.296 prove verdi contando l'ultimo esito di ciascun file. Selezione per import dei moduli interessati, nomi, slug e riferimenti ai calcoli, senza eseguire indiscriminatamente ogni consumatore del caricatore generale. Il primo gruppo ha segnalato lo zero di Scudo Riflesso, poi riprodotto per entrambi gli scudi e corretto. Nessun vecchio atteso cambiato. Controllo TypeScript in sola lettura dei 14 file TS e TSX, zero diagnostiche.

#### Checklist del seguito

1. **Rosso** sì, casi sopra. La verifica con la spada è un controllo ulteriore del vincolo sulle mani.
2. **EN e IT** sì, attacco e menu renderizzati o letti in entrambe le lingue.
3. **Inglese** sì per i termini disponibili, tre limiti editoriali elencati sopra.
4. **Identificatori** sì, concessioni lette con i rilevatori esistenti, Parata con ID Foundry, Ceremony of Sun's Gift con l'apostrofo dello slug.
5. **Livello** sì, domini prima e dopo l'accesso all'avanzato.
6. **Interruttori** sì, controllato il pannello con la carta accesa.
7. **Inventario** non applicabile, nessuna scrittura.
8. **Desktop e mobile** parziale, dati e rendering mirato. Da ricontrollare nel browser a 1440 e 375 px la testata, il piano di Sincretismo, i dettagli dei talenti e il pannello delle situazioni.
9. **Cumulo** sì, `spellStats` e `spellRollModifiers` calcolano il tiro una volta sola. Parata e Scudo Riflesso verificati su `buffs`.
10. **Conteggi** sì, cataloghi caricati con le traduzioni. File applicativi `SpellsPanel.tsx`, `deities.ts`, `errataSystem.ts`, `feats.it.json`, `pf2e-loader.ts`, `en.ts`, `it.ts`, `clericDomainSystem.ts`, `featPlanChoices.ts`, `recalcEffects.ts`, `spellText.ts`, `recalcModifiers.ts`.
11. **Regole** sì, Player Core pp. 119–120, 141–142 e 145. Bless dà «+1 status bonus to attack rolls», Dueling Parry «+2 circumstance bonus to AC» e Reflexive Shield «your shield's circumstance bonus to Reflex saves». La durata resta quella delle carte.
12. **Critica** sì, brocchiero, nessuna arma, due mani occupate, concessione in coda, prova in inglese che ha fatto emergere una differenza di maiuscole poi rimossa.
13. **Estensioni** sì, quattro incroci descritti nella tabella. Verificate le altre gittate con forma.
14. **Prove** sì, inclusi i lettori delle opzioni, dei domini e dei modificatori.
15. **Lettori** sì, totale e dettaglio, menu e riepilogo, descrizione semplice e HTML, fonti dei focus e riapertura.
16. **Collisioni** sì, confronto per origine, tipo e selettore. Nessuna nuova chiave delle risposte salvate.

**Non verificato** Browser reale, giro a 87 PG, suite, build, audit e `tsc -b` esclusi. La scansione dei nomi usa il lessico del rilevatore sui dati del catalogo, senza riprodurre le due viste del banco.

**Controlli finali** `check:delegato --base HEAD --no-tsc` senza audit verde, fixture QA e 58 file verdi, zero errori e quattro avvisi ESLint già presenti sulla base. `test:guardie -- --skip-audit` eseguito una volta, 106 file principali con 6.366 prove passate e 33 saltate, 3 file isolati con 15 prove passate. Due fork al massimo. Rimossi la sonda del catalogo e il temporaneo per eseguire Vitest senza cache.

## Ritocco 2

Base `b338be03c` su `claude/codex-rossi-cg`. Corretto il bloccante con i seguiti 1–3 e 7. Lasciati al coordinatore i seguiti 4–6.

### Scudo Riflesso · B1826–B1829

Player Core pp. 145 e 419, descrizioni di Reflexive Shield, della carta, di Raise a Shield, di Broken e dei tre scudi. Il talento concede «your shield's circumstance bonus to Reflex saves» quando lo scudo è alzato. Il 2 fisso nella carta era un ripiego errato già prima di B1819. Un vecchio flag senza scudo ha iniziato a produrre un bonus con `8b458ee52`.

`getActiveRules` risolve insieme i due modificatori omonimi di talento e carta. Richiede lo scudo equipaggiato, alzato e integro e ne legge il bonus da `getRaisedShieldAcBonus`. La formula separata del talento in `recalcModifiers` è stata rimossa. `previewEffect` e `describeActiveEffect` ricevono così lo stesso numero del tiro. Quando manca il requisito la riga del bonus scompare. In `recalcEffects` due istanze conservano le loro descrizioni ma producono un solo contributo. Nessuna cancellazione delle carte salvate.

| Guerriero 12, Riflessi di base +16 | Scudo alzato, solo talento, una o due carte | Abbassato, rotto o riposto |
|---|---:|---:|
| Buckler | +17 | +16 |
| Steel Shield | +18 | +16 |
| Fortress Shield senza copertura | +19 | +16 |

Provati anche la carta senza talento, il turno successivo, 1 PF anche con alzata rimasta attiva, `releaseDefenseForStow` e l'importazione di un vecchio `raised` senza scudo. Per lo scudo implemento rotto del Taumaturgo resta la possibilità di alzarlo per la CA. Ai Riflessi si applica lo zero richiesto anche in questo caso.

### Sorgente Divina · B1830

Player Core pp. 111–112, Divine Mysteries pp. 273–274. Divine Font concede «additional spell slots» e Battle Creed permette di prepararvi le aure. In `ClericModal` il numero degli slot viene da `getDivineFontSlotCount`. Il promemoria della CD e la scheda Sorgente usano `battleAuras`, lo stesso elenco degli slot, e i nomi localizzati degli incantesimi. La Sorgente di Battaglia sostituisce le indicazioni della divinità sul tipo di Sorgente. I testi nuovi sono in `en.ts` e `it.ts`.

Clic sulla scheda in happy-dom nelle due lingue. Al 3° con Aura Enhancement salvato al 4° ci sono quattro slot per Anatema e Benedizione. Al 5° ci sono cinque slot e si aggiungono Benedizione Protettiva e Maledizione. Per il Soldato della Fede di Iomedae al 5° compaiono cinque slot aggiuntivi per Guarire.

### Test visti rossi prima del fix

- `difettiChierico.test.ts` › Scudo Riflesso con i tre scudi, vecchio flag e implemento rotto. Prima +18 anche senza scudo con carta e con il solo flag e talento. Due carte davano +1 e +2 con il brocchiero. Anteprima e carta attiva indicavano +2 anche con lo scudo fortezza.
- `ClericModal.domains.dom.test.tsx` › Sorgente in italiano e inglese. Prima indicazione di focalizzazione, tipo curativo e due sole aure.
- `activeEffects.test.ts` › controllo dell'intero catalogo contro le carte inerti. La correzione ha fatto fallire la prova a mani vuote. Fornito un brocchiero alzato sia al controllo sia al PG con la carta, come per gli altri effetti con requisiti di equipaggiamento. Si richiede anche il guadagno esatto di +1. Nessuna eccezione.

### Checklist

1. **Rosso e verde** sì, casi sopra.
2. **EN e IT** sì, finestra provata in entrambe le lingue.
3. **Nomi** sì, Sorgente Divina, slot incantesimo e nomi dei dizionari.
4. **Identificatori** sì, talento con slug e ID, carta attivata per ID.
5. **Livello** sì, prima e dopo Aura Enhancement.
6. **Interruttori** nessun nuovo comando.
7. **Inventario** nessun valore derivato scritto nell'oggetto.
8. **Desktop e mobile** parziale, dati comuni e finestra in happy-dom.
9. **Doppia applicazione** sì, contato il contributo anche dopo importazione.
10. **Conteggi** tre scudi, due lingue, due dottrine nelle nuove prove.
11. **Regole** testi e manuali indicati sopra.
12. **Critica** rottura con flag ancora presente e implemento alzabile.
13. **Estensioni** nessuna modifica alle altre carte o alla CA.
14. **Prove per import e nomi** 170 file, 3.814 prove verdi in due gruppi dopo la rigenerazione dei dati locali. Prima mancava Cenotaph Stance in `allyShieldOffers.test.ts`. Il catalogo generato era del 22 dicembre. Nessuna modifica a quel test.
15. **Lettori** ricalcolo, tiro, anteprima, descrizione attiva, finestra, export e import.
16. **Collisioni** due istanze distinte della carta senza doppio contributo.

**Non verificato** Browser reale a 1440 e 375 px, suite, build, `tsc -b`, audit e giro del banco. Nessuna ripetizione di `test:guardie`, come richiesto. TypeScript mirato ai nove file TS e TSX, zero diagnostiche.

**Chiusura** `check:delegato --base HEAD --no-tsc` verde senza audit. Fixture QA e cinque file vicini verdi, zero errori e nessun nuovo avviso ESLint. Tutte le prove con `--no-cache` e al massimo due fork. Rimosso il temporaneo usato per applicare le stesse opzioni ai test del comando di chiusura.
