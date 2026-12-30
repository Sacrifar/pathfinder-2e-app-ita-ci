# Chierico · differenze trovate scrivendo gli attesi

## Esito

Ramo `claude/codex-chierico`, base `c48b8a9cc`. Nessun commit. Chiusi i rilievi 1, 5, 6, 7, 8 e 9. Il 4 resta aperto. I punti 2 e 3 erano già risolti. Ho letto il report di doppio-5-codex in sola lettura. Nessuna modifica a quel worktree o a `src/certificazione`.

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

### B1807 · Risucchiato, aperto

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

Nessuna per i sei rilievi chiusi. Per B1807 occorre distinguere i PF conservati per un livello superiore da quelli di una classe sostituita.
