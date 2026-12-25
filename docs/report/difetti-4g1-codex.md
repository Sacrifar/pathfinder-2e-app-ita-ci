# Otto difetti sui numeri della scheda (4g1)

## Esito

Fatto, otto punti su otto. Ramo `claude/correzione-4g1` da `claude/correzione-4d9`, un commit per punto più `4f89e8c15` (seguito del punto 6: «Opzioni scudo» mostra 1 PF, non 0) e quello dei documenti. Nessun push.

| Punto | Commit | Prima → ora |
|---|---|---|
| 1. Risucchiato | `e9495a9ec` | abbassava solo il massimo → toglie anche i PF attuali, una volta sola |
| 2. Martial Experience | `23bae1114` | nessun effetto fino al 10° → il livello è la competenza dell'arma non addestrata |
| 3. Innati | `754abb27d` | un incantesimo che l'oggetto chiama innato usava i numeri della classe → quelli degli innati |
| 4. Velocità | `2638bb08a` | lo scudo impugnato non contava, le situazionali saltavano le penalità, la terra poteva arrivare a 0 → contano tutte, minimo 1,5 m |
| 5. Verdant Weapon | `8f928b016` | sotto il livello del talento l'arma perdeva rune e opzioni → restano da parte e tornano |
| 6. Scudo implemento | `0c4e44b71` | si distruggeva e da rotto non si alzava → si ferma a 1 PF e si alza con un punto in meno |
| 7. Limite di Destrezza e dado | `c0e12ffe9` | 22 sulla scheda e 24 nella finestra; dado aumentato due volte → 24 ovunque; un aumento solo |
| 8. Artigianato | `5071c7c61` | mezzo livello, 5/6/7/8 mo al giorno → livello intero, tabella «Income Earned» |

## File e comportamento

1. **Risucchiato.** `settleHitPoints` ([drainedHitPoints.ts](../../src/utils/drainedHitPoints.ts)) è l'unico calcolo dei PF attuali nel ricalcolo. Player Core p. 443: «You also lose a number of Hit Points equal to your level (minimum 1) times the drained value»; quando il valore cala «you don't immediately recover the lost Hit Points». Cambiare livello non cura e non ferisce.
2. **Competenza con le armi.** `getWeaponProficiencyBonus` ([weaponFamiliarity.ts](../../src/utils/weaponFamiliarity.ts)) serve attacco e intestazione delle competenze. Talento: «When wielding a weapon you aren't proficient with, treat your level as your proficiency bonus». La regola si legge dai dati (`strike-attack-roll`, tipo `proficiency`), non dal nome. Il dato non dice «non competente»: quel limite e l'esclusione dei colpi senz'armi stanno nella funzione.
3. **Innati dagli oggetti.** `readInnateCast` ([innateText.ts](../../src/data/itemSpells/innateText.ts)) cerca «innate» nella frase che nomina l'incantesimo, senza elenchi. Hunter's Brooch: «you can cast the Vitality Lash cantrip as an innate divine spell». Un numero stampato sull'oggetto vince. Words of Unraveling: «If you couldn't already cast occult spells, these spells use Intelligence as your spellcasting ability».
4. **Velocità.** In `recalculateSpeed` un solo passaggio toglie le penalità a tutte le Velocità, condizionali comprese. Player Core p. 274: «A shield's Speed penalty applies whenever your character is holding the shield, whether they have raised it or not»; p. 420: «Penalties can't reduce your Speeds below 5 feet».
5. **Verdant Weapon.** `shelveVerdantSeed` ([druidGaps.ts](../../src/utils/druidGaps.ts)) tiene la voce da parte finché il talento è sulla scheda. «any runes on the previous seed transfer to the new seed at no cost».
6. **Scudo implemento.** [shieldStats.ts](../../src/utils/shieldStats.ts): `lowestShieldHp`, `cannotRaiseHeldShield`, `getRaisedShieldAcBonus`. «it's instead reduced to 1 Hit Point»; «its circumstance bonus to AC when you Raise a Shield is reduced by 1 (this can't reduce the bonus below 0), and you can't Shield Block».
7. **Limite di Destrezza e dado.** `getAcDexCap` contiene l'effetto personalizzato, tolto dalla finestra. `increaseWeaponDie` ([weaponDie.ts](../../src/utils/weaponDie.ts)) segna la copia del Colpo (`dieIncreased`) e `getWeaponDamageParts` lo legge. Player Core p. 275-276: «You can't increase your weapon damage die size more than once». Enhanced Damage lo ripete: «this modification isn't cumulative with complex simplicity».
8. **Artigianato.** `CraftingPanel` usa `earnIncome` del foglio del GM. Player Core p. 236: l'importo segue la tabella di p. 229 «based on your proficiency rank in Crafting and using your own level instead of a task level». Sotto 1 mo il testo mostra le monete d'argento.

**Codice tolto.** Il calcolo dei PF attuali e di quelli nascosti in `recalculateHP`; i tre passaggi separati delle penalità in `recalculateSpeed`; i cicli del dado in `pf2e-math`, `clericWeapon`, `monkStrikeAlterations`, `inventorWeaponAlterations` e `barbarianAnimalInstinct`; la somma del limite di Destrezza in `armorClassBreakdown`; la tabella 5/6/7/8 e il mezzo livello in `CraftingPanel`. `getRaisedShieldAcBonus` è passato da `sheetStats` a `shieldStats`.

**Altri lettori controllati:** stampa (`printSheet`, `printStrikes`, `printSpellPage`), finestre di dettaglio (CA, incantesimo, opzioni dell'arma), finestra dei dadi, offerte agli alleati, spunte sul tiro, ordine dello zaino e vendita, controlli da telefono (`MobileSheetControls`), `visibleSheet` dell'audit. Desktop e telefono montano gli stessi pannelli Armi, Difesa, Incantesimi e Artigianato.

### Attesi cambiati in test che esistevano

| Test | Prima | Ora | Perché |
|---|---|---|---|
| `guardianFixes.test.ts`, Everstand Stance con Shield Warfare | `d10` | `d8` | già autorizzato dal brief |
| `allyShieldOffers.test.ts`, offerta del Paragone con lo scudo implemento rotto | nessuna | `rank: 1` | il bonus ridotto vale finché lo scudo è rotto; se è abbassato l'offerta non c'è, come prima |
| `CraftingPanel.test.tsx`, competenza da esperto al 10° | +9 | +14 | il +9 fissava il mezzo livello, che è il difetto del punto 8 |

Il secondo e il terzo non erano autorizzati in anticipo: li dichiaro qui.

## Comandi eseguiti

Un processo di test per volta, un fork (il controllo di chiusura ne usa fino a tre, di suo).

- Giri finali, a otto punti chiusi: 19 file e 292 test; 15 file e 393 test; 8 file, 3.592 test verdi e 32 saltati (quelli abituali di `qaFixtures`); 4 file e 46 test. Nessun rosso. Comprendono tutti i file chiesti dal brief, `rawFeatsReads.audit` (11 su 11), `eccezioni` (170 su 170) e `importCycles`.
- Giri per punto, tutti verdi: punto 1, 7 file e 198 test; punto 5, 12 e 168; punto 6, 19 e 234; punto 7, 38 e 580; punto 8, 6 e 194. I giri larghi dei punti 3 (21 file) e 4 (16 file) avevano rossi solo in prove nuove mie, sbagliate: quattro corrette e ripassate nei giri finali, una (punto 4) tolta.
- `npm run check:delegato -- --base claude/correzione-4d9 --allow "<i 61 file del ramo>"`, senza `--audit`: **ROSSO per `tsc` soltanto**. Gli 11 errori stanno nei quattro file che usano `fast-check`, assente nei `node_modules` di questa copia: `RestModal.risorse.dom.test.tsx`, `sequenzeCasuali.ts`, `copieConcessioni.test.ts`, `grantOwnership.sequenze.test.ts`. Nessuno nei file toccati. Verdi area, residui, stili, chiavi i18n, dati, ESLint (59 file), `qaFixtures` e gli 84 file di test vicini a quelli toccati.
- ESLint: 0 errori, 5 avvisi `no-explicit-any` che c'erano già. `git diff --check`: pulito.
- Contratto dello stato (`stato.cert.test.ts`, PF e Risucchiato su livelli, salti e ricarica), con `CERT_PARTI=57 CERT_PARTE=0`, cioè la parte 0 dei personaggi del banco: 16 su 16, contratto non toccato.
- test:guardie: non eseguito, il brief lo vieta (lo fa chi coordina, con la CI).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo. Provata in italiano e in inglese la riga dei progetti.
3. Nomi inglesi nell'interfaccia italiana: sì, le monete dei progetti sono mo/ma.
4. Slug e `_id`: sì per Martial Experience, Words of Unraveling, Verdant Weapon, Implement Initiate e Deadly Simplicity; Risucchiato con slug e `_id`.
5. Livello: sì, giù fino al 1° e ritorno per i punti 1, 2, 3, 5, 7 e 8.
6. Righe inerti nel pannello situazionale: sì, nessuna riga nuova; il beneficio da adepto dello scudo sparisce quando vale 0.
7. Dati calcolati non salvati nell'inventario: sì, `dieIncreased` sta solo sulla copia del Colpo. L'arma-seme messa da parte è una voce salvata, voluta.
8. Desktop e mobile: sì, pannelli comuni; schermate sotto «Da ricontrollare nel browser».
9. Doppia applicazione: sì, provati Shield Warfare, Everstand Stance, Deadly Simplicity, Dual-Handed Assault, anello di addestramento con Martial Experience. Humble Strikes passa dallo stesso passo unico, senza una prova sua.
10. Il report dice quello che fa il codice: sì, numeri presi dai comandi.
11. Regola dal manuale: sì, pagine e frasi sopra.
12. Giro di critica: sì, riletto tutto il diff. Trovati e corretti: con uno scudo implemento salvato a 0 PF la riparazione partiva da 0 e «Opzioni scudo» mostrava 0 invece di 1; in `character.ts` un commento era finito sulla costante sbagliata.
13. Estensione ad altri oggetti: sì, punto 3. I 49 oggetti sono elencati uno per uno in `innateItemStats.dom.test.tsx`, che fallisce se la lista cambia.
14. Test di tutta l'area: sì, elenco in «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, scheda, stampa, finestra e tiro nei test dei punti 3, 4, 6 e 7.
16. Collisioni e doppioni: sì, chiave propria per l'arma-seme da parte; mai due insieme.

## Test visti rossi prima del fix

Falliti sul codice di partenza, verdi ora:

1. `src/utils/drainedHitPoints.test.ts` › «pieno, Risucchiato 2: 58/58…», «ferito: 40/68 con Risucchiato 2 è 30/58…», «di 1 in 1 conta solo la differenza…», «riposo lungo…», «dato da un oggetto (Chalice of Justice…)», «giù e su con Risucchiato attivo…» e altri: 13 su 15. La sedicesima prova chiama direttamente `settleHitPoints`, che prima non esisteva: lì è stata esclusa.
2. `src/utils/martialExperience.dom.test.tsx` › «arma in cui non si è addestrati…», «armi avanzate comprese…», «livello su e giù, talento tolto e scheda riaperta» (slug e `_id`), «Mago Elfo di 5° con Forza +4…»: 7 su 12.
3. `src/components/desktop/spells/innateItemStats.dom.test.tsx` › i cinque casi di Hunter's Brooch all'11° e al 12°, «il danno che dipende dalla caratteristica segue il Carisma…», «gli oggetti che chiamano innato il loro incantesimo…», «Guerriero di 12° con Int +4 e Car +0: +20 e CD 30…» (slug e `_id`): 9.
4. `src/utils/speedPenalties.test.ts` › «Fighter con Tower Shield: da 25 a 20», «ogni scudo dei dati con una penalità la applica…», «la Posizione della Montagna toglie 5 anche al volo situazionale…», «due effetti che toglierebbero tutto lasciano 5 piedi…» e altri: 12 su 14.
5. `src/components/desktop/verdantSeedShelf.dom.test.tsx` › «giù al 2° (o al 1°) e di nuovo al 6°» (slug e `_id`), «salvando e riaprendo al 2°», «spegnendo e riaccendendo l'Archetipo Libero…», «la voce torna al suo posto…», «cambiando seme passano al nuovo rune e personalizzazioni…», «fuori dall'ordine da telefono…»: 7 su 11.
6. `src/components/desktop/shieldImplementBroken.dom.test.tsx` › «colpito fino in fondo resta a 1 PF…», «alzato, il colpo che lo rompe non lo abbassa», «per tutto il tempo in cui è rotto…», «adepto (7°)…» e altri: 7 su 13. La prova «salvato a 0 PF dalla versione vecchia…» è arrivata dopo, con la correzione della finestra delle opzioni: non vista rossa a parte.
7. `src/utils/weaponDieOnce.test.ts` › «Pugnale arma favorita, Campione + Esemplare: 1d4 → 1d6», «Umbone in Everstand Stance con Shield Warfare: 1d8…», «Guerriero 5°, Des 16, Cotta di Maglia: 22; col limite +1 23, +2 24…» e altri: 9 su 16.
8. `src/components/desktop/CraftingPanel.workDay.dom.test.tsx` › «livello 1, trained: competenza +3, 2 ma al giorno», «livello 20, legendary…», «un progetto salvato continua da dov'è…» e altri: 12 su 13.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e a 375, con un personaggio nuovo in ogni riga:

- Difesa: Taumaturgo di 1° con scudo implemento e Steel Shield in mano. Togliere PF finché si può: si ferma a 1, «Alzare lo Scudo» resta acceso e la CA sale di 1, non di 2.
- Equipaggiamento: Druido di 6° con Verdant Weapon preso al 4° e una runa sull'arma. Scendere al 3°: l'arma non si vede. Tornare al 6°: c'è con la runa.
- Incantesimi: Mago di 5° con Hunter's Brooch investito. La riga di Vitality Lash e la finestra di dettaglio hanno gli stessi numeri.
- Artigianato, linguetta Progetti: personaggio di 1° addestrato, «2 ma/giorno»; un giorno di lavoro porta il progetto a 2 ma.

## Non verificato

- Nessuna prova nel browser. Suite completa, `test:guardie`, banco intero e CI non eseguiti, come chiede il brief.
- Saltati perché `fast-check` manca nei `node_modules` di questa copia: `RestModal.risorse.dom.test.tsx`, `copieConcessioni.test.ts`, `grantOwnership.sequenze.test.ts` (usano `sequenzeCasuali.ts`).
- Contratti della certificazione: provato solo `stato` sulla parte 0 di 57. Il resto va nel giro del banco. `HitPoints` ha quattro campi in più (`dormantShown`, `dormantLower`, `dormantDrained`, `dormantFull`), `Character` nessuno.
- `src/audit/compagniPgLib.ts` calcola ancora la Velocità attesa con la sola armatura: con uno scudo pesante l'audit potrebbe segnalare una differenza. Non toccato né eseguito.

## Decisioni prese

- **Risucchiato**: se cambia mentre un livello più basso nasconde dei PF, paga solo i PF che si vedono (`bf2Parcheggio` fissa già questo caso).
- **Innati**: dalla regola sul testo gli oggetti sono 49, il brief ne contava 23 (18 sono Aeon Stone). Esclusi dal testo stesso: Dragonclaw Scutcheon (stampa la CD 35), Blackaxe, Amaranthine Pavise. Le attivazioni dello stesso oggetto restano di chi lancia.
- **Velocità**: per Unburdened Iron lo scudo non è un'armatura ma «some other reason»: 1,5 m in meno, su una penalità sola. In forma di battaglia lo scudo non conta.
- **Scudo implemento**: la scheda non chiede quale scudo sia l'implemento, quindi vale ogni scudo impugnato di Ingombro 1 o meno. Vale anche per l'archetipo, ma solo con Implement Initiate.
- **Limite di Destrezza**: l'effetto alza il limite dell'armatura, non quello di Bands of Force.
- **Dado**: i passi scritti a mano nelle opzioni dell'arma sono una scelta del giocatore e non si contano. Un dado messo dalla presa o da uno studio del Magus non contiene aumenti, quindi il passo vale ancora.
- **Artigianato**: l'importo è quello del successo. Il critico (livello + 1) non c'è, perché la scheda non chiede l'esito della prova.

## Fuori dagli otto punti, non corretto

- **Entities From Afar** ([innateSpellSourcesFeats.ts](../../src/data/innateSpellSourcesFeats.ts), riga 150): ha la stessa frase di Words of Unraveling, ma l'Intelligenza vale anche per chi lancia già incantesimi occulti.
- **Words of Unraveling ed Entities From Afar**: «your proficiency […] for occult spells increases to expert» per chi lancia già occulti non ha un lettore.
- **Oggetti con incantesimi innati non registrati**: Heartstone, Skarja's Heartstone, Luck Blade (Wishing), Orb of Dragonkind, Pact of the Herald e Pact of the Host.
- **Root in Place**: l'effetto che azzera la Velocità non è nella libreria.
