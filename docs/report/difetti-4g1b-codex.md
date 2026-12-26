# Spunte, azioni con innesco, bonus degli oggetti (4g1b)

## Esito

Fatto, nove punti su nove (sette del brief, due aggiunti dall'incarico). Ramo `claude/correzione-4g1b` da `claude/correzione-4g1`, un commit per punto, più:

- `c351711aa`: Boastful Hunter, vedi «Attesi cambiati»;
- `cd2e63c5f`: ritocco del punto 5, gli id dei bonus già salvati restano uguali;
- `046c49421` e `eadbe0fb1`: solo prove (il secondo ritocca anche due commenti);
- i commit dei documenti;
- sette commit per i rossi della CI e la revisione della prima parte: vedi la sezione apposita.

Nessun push.

**Da guardare per primo**: su Boastful Hunter insultato ho seguito il testo dell'arma, non l'atteso del brief.

| Punto | Commit | Prima → ora |
|---|---|---|
| 1. Advanced Element Control | `d866ecb1c` | offriva impulsi di tutti gli elementi → solo quelli dell'elemento posseduto |
| 2. Competenza (B12, B13) | `574b01513` | Tales of the Road si sommava, Learn by Watching dava solo il livello → una competenza sola; 2 + livello |
| 3. Talenti con innesco | `5d49399ba` | 9 talenti fuori dalle azioni → 7 reazioni e 2 azioni gratuite |
| 4. Cut From the Air, Deflect Projectile | `5c4a91bda` | l'interruttore non faceva nulla → spunta +4 di circostanza alla CA |
| 5. Bonus degli oggetti | `5982065c8` | regole scartate o non lette → vedi «Oggetti che cambiano» |
| 6. Righe inerti del pannello | `d25f57fa3` | righe senza effetto → tolte |
| 7. Slither con Toppling Tentacles | `b4454a9b4` | il dettaglio mostrava il tiro salvezza → non c'è, con la modifica attiva |
| 8. Entities From Afar | `3ee7f523c` | sempre Intelligenza → solo per chi non lancia già incantesimi occulti |
| 9. Audit delle forme | `3ca5e7320` | la Velocità attesa ignorava lo scudo → lo conta, con un personaggio che lo impugna |

## Rossi della CI e revisione della prima parte

Arrivati dopo i nove punti, sullo stesso ramo, un commit ciascuno.

| Da dove | Commit | Prima → ora |
|---|---|---|
| CI 1 e revisione 2: scudo senza PF attuali | `9b1ccecb0` | «Opzioni scudo» mostrava «NaN / 20» e, salvando, lo scudo finiva a 0 → intero ovunque |
| CI 2: audit dello scudo implemento | `d91d6d15c` | l'audit aspettava zero per ogni scudo rotto → bonus ridotto di 1 per lo scudo implemento, zero per gli altri |
| CI 3: dado con Everstand Stance e Shield Warfare | `d856a57b4` | quattro prove aspettavano d10 → d8 |
| Revisione 1: Risucchiato con Sanguine Tenacity o Svetocher | `fe05de8eb` | preso o tolto di 2 in un colpo regalava i PF → stesso risultato di 1 alla volta |
| Revisione 3: arma-seme e mani | `d329ba870` | sospetto confermato, tornava come terza mano → torna non impugnata se le mani sono piene |
| Revisione 4: Worldscale Shield | `95f8b9040` | Durezza 0, PF 0 → Durezza 9, 60 PF, soglia 30 |
| Trovato qui: riga di Precisione sotto Preda | `07e9d2d91` | errore mio di `d25f57fa3`: la riga spariva → c'è di nuovo |

### Comportamento

- **Scudo senza PF attuali.** Un `currentHp` assente, `null` o non numerico vuol dire scudo intero in Difesa, «Opzioni scudo», blocco, bonus e migrazione. Il valore illeggibile nasceva anche nell'app: bastava svuotare «PF attuali» nella finestra e salvare. Una scheda già passata dal secondo salvataggio sbagliato ha 0 PF scritti: non si distingue da uno scudo distrutto e va riparata a mano.
- **Risucchiato.** Il massimo di base è quello senza la condizione, qualunque sia la fonte (`hitPointRules` in [recalcDefenses.ts](../../src/utils/recalcDefenses.ts)). Ciò che una regola dà solo da Risucchiati abbassa il costo della condizione, mai sotto zero. `drainedValue` resta il valore della condizione: le schede salvate si leggono come prima.
  - Con tutti e due i talenti e Risucchiato 1 i PF massimi salivano sopra il normale (164 invece di 152): ora no.
  - Con i PF massimi scritti a mano i talenti non contavano, e il campo «PF massimi base» del telefono mostrava un livello di troppo (164 invece di 152). Ora contano. Su una scheda salvata così, all'apertura sale il massimo (128 → 140) e i PF attuali restano.
- **Arma-seme.** `seedFitsHands` ([druidGaps.ts](../../src/utils/druidGaps.ts)) conta armi, scudo e l'oggetto in mano dichiarato nel pannello. Rune e personalizzazioni restano sempre.
- **Worldscale Shield.** `SHIELD_STAT_FIXES` in [errataSystem.ts](../../src/data/errataSystem.ts), una riga con la fonte (Pathfinder #218: Titanbane). È l'unico scudo del catalogo con Durezza o PF a zero, e una prova lo controlla. Chi lo aveva già in mano lo ritrova a 0/60: va riparato da «Opzioni scudo».
- **Precisione.** Il filtro nascondeva una regola sotto ogni interruttore che il predicato non nomina in positivo, anche se non lo nomina affatto. Ora solo sotto ciò che nomina negato.

### Attesi cambiati, autorizzati dal coordinatore

- `sf2BreakdownDado.test.ts`, `sf2BonusFisso.test.ts` (due prove), `sf2PresaResidui.test.ts`: d10 → d8. Player Core, Increasing Die Size: «You can't increase your weapon damage die size more than once».
- `k9Shield.audit.test.ts`: per lo scudo implemento rotto il bonus è quello intero meno 1, minimo 0; tre soggetti in più. Il controllo «PF Difesa↔Opzioni scudo» non è stato toccato: è tornato verde con la correzione dell'app.
- Ricerca nel repo di altri test o audit che fissano gli stessi due comportamenti: nessuno. `guardianFixes.test.ts`, `weaponDieOnce.test.ts` e `allyShieldOffers.test.ts` avevano già i valori giusti.

### Rossi visti prima della correzione

- `shieldMissingHp.dom.test.tsx`: 7 su 8 («NaN / 20», «NaN / 6», «NaN / 64», `currentHp: NaN`).
- `k9Shield.audit.test.ts`: le due differenze di `SC7-taumaturgo-scudo-paragone-L17`.
- `drainedHitPoints.test.ts`: 11 su 27, fra cui 133/140 invece di 121/140, 152/152 invece di 140/152, 100/140 invece di 88/140 (Chalice of Justice), 164 invece di 152. Il giro casuale ha ora anche il riposo e i due talenti, slug e `_id`: 6000 partite sulla sola funzione, 24 sulla scheda intera, ognuna confrontata con il passo di 1 in 1.
- `verdantSeedShelf.dom.test.tsx`: 4 prove nuove (due armi, arma a due mani, arma e scudo, arma e oggetto in mano; Archetipo Libero riacceso).
- `shieldStatsErrata.test.ts`: 3 su 3.
- `classFeatureStrikes.test.ts` › «the situational panel lists Hunt Prey…»: rosso dal mio `d25f57fa3`. Non era nell'elenco dei test del primo giro.

### Comandi, sul codice finale

Un processo e un fork per volta, su `95f8b9040`:

| Che cosa | Esito |
|---|---|
| Tutti gli elenchi del primo giro, più ogni test che importa un modulo toccato e quelli su scudi, PF ed errata | 574 file, 15155 verdi, 35 saltati da condizioni già nei test |
| `k9Shield.audit`, con `vitest.audit.config.ts` | 6 verdi |
| `ruleCoverage.audit` e `ordineRicalcolo.audit` | 27 verdi |
| `compagni.audit` e `compagniCarte.audit` | 24 verdi |
| `gameDataStore.loader.test.ts` e `gameDataModuleScan.test.ts`, con `vitest.isolated.config.ts` (solo questi file) | 3 verdi |
| ESLint sui file toccati | 0 errori, 6 avvisi già presenti |
| `git diff --check claude/correzione-4g1` | pulito |
| `check:delegato` senza `--audit`, contro `claude/correzione-4g1` | rosso solo per `tsc`: gli stessi 11 errori per `fast-check`, in 4 file non toccati |

- test:guardie: non eseguito, il brief lo vieta.
- Il primo giro non comprendeva 296 file che importano i moduli toccati: per questo la riga di Precisione era sfuggita. Ora sono dentro.
- Nel browser non ho guardato nulla. Da vedere: «Opzioni scudo» svuotando «PF attuali» e salvando; Risucchiato 2 dalla finestra delle condizioni con Sanguine Tenacity al 12°; «PF massimi base» sul telefono con lo stesso personaggio; Worldscale Shield in Difesa.

### Visto e non corretto

- **Spectral Dagger**: ha la stessa terza mano dell'arma-seme. Provato: giù al 1°, due lance in mano, di nuovo al 6° e le armi in mano risultano tre. Le altre armi concesse passano dallo stesso codice (`grantedItems.ts`).
- **Forge Warden**: il testo dice Durezza 8, PF 72, soglia 36; l'app, come i dati, 10/40/20.
- **Vambrace of Gorum**: il testo dice 20/160/80, l'app 12/128/64, perché il materiale (adamantio) non è contato.
- **Energized Shield** Moderate, Greater e Major: il testo ripete i valori della versione minore (8/64/32), i dati seguono la runa. Non ho controllato quale sia giusto.

## File e comportamento

1. **Advanced Element Control.** `hasImpulseElements` ([kineticistElements.ts](../../src/utils/kineticistElements.ts)) è l'unico filtro degli impulsi: vale per gli slot di classe, per Through the Gate e per questa casella. Un impulso composto chiede tutti i suoi elementi; un talento che non è un impulso resta. «Your options include impulse feats for your kinetic element». Una scelta già salvata di un altro elemento non si cancella.
2. **Competenza.** `fitLoreTick` ([proficiencyTicks.ts](../../src/utils/proficiencyTicks.ts)) toglie dalla spunta ciò che la scheda dà già e la nasconde sulle Sapienze che hanno già almeno quel bonus. `effectProficiencyValue` ([recalcEffects.ts](../../src/utils/recalcEffects.ts)): «you add 2 + your level as your proficiency bonus if you're untrained instead of adding your level alone».
3. **Azioni.** `FEAT_ACTION_TYPE_FIXES` in [errataSystem.ts](../../src/data/errataSystem.ts): una riga per talento, con la fonte del simbolo. Shadow Self, Reanimating Spark, Agent of all Holds e Blessed Medicine restano fuori.
4. **Condizioni negate.** `deniedPredicateAtoms` ([situationalToggles.ts](../../src/utils/situationalToggles.ts)) trova ciò che la regola nomina solo per escluderlo. La scheda di prova non lo accende. Da Impreparato la spunta non c'è.
5. **Oggetti.** In [recalcModifiers.ts](../../src/utils/recalcModifiers.ts) un buff per oggetto, statistica, tipo e segno: conta il più alto. `mapGearSelector` legge le abilità di una caratteristica e il danno dei Colpi; `getPatronSkill` trova l'abilità del patrono, anche con Doppia Classe o Witch Dedication. Il numero al tiro per colpire scritto sull'arma è in [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts): nella riga del Colpo se dipende solo dagli interruttori dell'arma, spunta se resta una condizione.
6. **Pannello.** Tre regole in [situationalEffects.ts](../../src/utils/situationalEffects.ts): Advantageous Assault è fra i talenti con la spunta altrove; un numero di un oggetto che il pannello non può applicare non ha interruttore (`isUnreadItemNumber`); una condizione nominata solo negata non elenca la regola sotto di sé. Gli Alchemist Goggles tengono il bonus ad Artigianato.
7. **Slither.** `getSpellSave` ([spellModifications.ts](../../src/utils/spellModifications.ts)): nessun tiro salvezza se la modifica aggiunge il tiro per colpire. Senza modifica torna.
8. **Entities From Afar.** Stesso campo di Words of Unraveling, `keyAbilityIfNotCasting`: «If you couldn't already cast occult spells, these spells use Intelligence as your spellcasting ability».
9. **Audit.** `speedInBattleForm` in [compagniPgLib.ts](../../src/audit/compagniPgLib.ts) toglie armatura e scudo impugnato. Il nuovo soggetto è il Guerriero con uno Scudo a torre.

**Codice tolto.** Il filtro degli elementi scritto a mano in `featOffers` e l'elenco `ELEMENTS` in `kineticistPlanChoices`; il caso a parte di Pathfinder Agent in `proficiencyTicks`; l'eccezione per un solo `_id` in `fixKnownFeatActionType`; i due controlli dei doppioni in `processEquipmentBonuses`; `FEATS_WITH_OWN_WEAPON_TICK`.

**Altri lettori controllati:** finestra dei dadi e carta del Colpo (stesso `buildWeaponStrikeView`), stampa, forma di battaglia (il bonus di The Beating è di oggetto e lì non vale), browser degli incantesimi (catalogo: resta il testo standard), Spellstrike ed Eldritch Shot (Slither costa 3 azioni), anteprima di Follow the Expert.

### Oggetti che cambiano

Confronto di tutto il catalogo prima e dopo: 970 oggetti e 332 armi con regole, spenti, con ogni interruttore acceso e con tutti accesi.

| Oggetto | Prima | Ora | Testo |
|---|---|---|---|
| Wildwood Ink, Greater, Major, nelle foreste | +1, +2, +3 | +2, +3, +4 | «+2 item bonus to Stealth checks, which increases to +3 in forests» (Greater) |
| Fiddle of the Maestro, mentre lo si suona | Riflessi +1 anche da leggendario; niente alle abilità | Riflessi e abilità di Destrezza +1 da maestro, +2 da leggendario | «+1 item bonus to Dexterity-based skill checks. If you're legendary in Performance, the bonuses are +2» |
| The Beating, ai fianchi | niente | +2 ai danni in mischia, +3 dal 17° | «your melee Strikes gain a +2 item bonus to damage» |
| Crown of Witchcraft, Greater | niente all'abilità del patrono | +2, +3 | «if you're a witch, you gain a +3 item bonus to your patron skill» (Greater) |
| Hexing Jar | niente | +2 | «giving you a +2 item bonus to your patron skill» |
| Caress of the Great Serpent, Serpent's Kiss | niente | −2 in quell'arma | «up to eight Strikes with a –2 penalty» |
| Dragon's Crest, bomba incastrata | niente | −1 in quell'arma | «you take a -1 penalty to attack rolls with the shield» |
| Boastful Hunter, annoiato | niente | spunta −1, contro chi non è un animale | «imposes a –1 item penalty to attack rolls against non-animal targets» |
| Arcing Hand Crossbow | riga da applicare a mano | spunta +1 di circostanza sul Colpo | «a ranged Strike with a +1 circumstance bonus to the attack roll» |
| Pick of Arcane Accuracy | riga da applicare a mano | spunta +1 di stato sul Colpo | «You gain a +1 status bonus to this Strike» |
| Alchemist Goggles, Greater, Major | interruttore senza effetto | nessun interruttore | danno da schizzo di una bomba che manca, non modellato |
| Staff of Healing, Greater, Major, True | casella «dipende dal tiro» senza effetto | nessuna casella; resta la spunta sul tiro di Heal (+1, +2, +3, +4), che c'era già | «+1 item bonus to the Hit Points you restore anytime you cast the heal spell» |

Hexing Jar, Arcing Hand Crossbow, Pick of Arcane Accuracy e i bastoni non erano nel brief: li cambiano le stesse regole generali. Hanno una prova ciascuno, i bastoni in `inertPanelRows.test.ts` e gli altri in `lostItemBonuses.test.ts`.

Nei talenti (2662) cambiano solo Cut From the Air, Deflect Projectile, Deflecting Wave, Sanguine Mastery e Advantageous Assault. Fra talenti d'archetipo, classi al 5° e al 20° ed effetti della libreria (1408 voci), solo Swashbuckler's Speed: sotto il Panache non elenca più anche il +5 di chi non ce l'ha. Quest'ultimo confronto riguarda i punti 4 e 6, con la vecchia lettura delle condizioni simulata nel test.

### Attesi cambiati

- **Test che esistevano**: nessuno. In `situationalToggleCoverage.audit.test.ts` c'è una riga in più fra le eccezioni, per Advantageous Assault, uguale a quella di Dual-Handed Assault. In `tabelleRicalcolo.known.ts` è cambiata la motivazione delle due corone e di Hexing Jar.
- **Atteso del brief**: Boastful Hunter insultato. Il brief chiede −1 al tiro per colpire. Il testo dice «imposing a –1 item penalty to Deception, Diplomacy, and Intimidation skill checks, and all attacks with it incur a misfire chance»: così nella description del JSON, in Guns & Gears (Remastered) e su [Archives of Nethys](https://2e.aonprd.com/Equipment.aspx?ID=4282). Il −1 agli attacchi c'è solo nella regola di Foundry. L'ho tolto con un'errata in un commit a parte, `c351711aa`: per tornare all'atteso del brief basta annullare quello.

## Comandi eseguiti

Un processo e un fork per volta, alla fine dei nove punti (`cd2e63c5f`; per il codice di adesso vedi «Rossi della CI e revisione»):

| Che cosa | Esito |
|---|---|
| Elenco del brief, test del ramo, azioni, errata, `eccezioni.test.ts`, `rawFeatsReads.audit` | 45 file, 4471 verdi, 32 saltati da `qaFixtures` (condizioni già nel test) |
| Bonus dell'equipaggiamento (`customItemMechanics`, `acItemStacking`, `recalcModifiers`…) | 8 file, 127 verdi |
| Altri test che nominano gli oggetti, i talenti o i moduli toccati, più tutto il pannello situazionale | 138 file, 3341 verdi |
| `ruleCoverage.audit` e `ordineRicalcolo.audit`, con `vitest.audit.config.ts` | 2 file, 27 verdi |
| `compagni.audit`, con `vitest.audit.config.ts` | 1 file, 9 verdi |
| ESLint sui file toccati | 0 errori, 6 avvisi già presenti |
| `git diff --check claude/correzione-4g1` | pulito |
| `npm run check:delegato -- --base claude/correzione-4g1 --allow "…"`, senza `--audit` | rosso solo per `tsc`: 11 errori in 4 file non toccati, perché manca `fast-check`. Tutto il resto verde, compresi `qaFixtures` e 55 file di test |

- test:guardie: non eseguito, il brief lo vieta.
- Confronto del catalogo prima e dopo con un test temporaneo, cancellato. Il confronto è precedente a `cd2e63c5f`, che cambia solo gli id.
- Una volta due miei processi di test si sono sovrapposti per circa un minuto.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto. Quattro prove sono arrivate dopo la correzione (Staff of Healing, Arcing Hand Crossbow, Pick of Arcane Accuracy, Swashbuckler's Speed): le ho viste rosse spegnendo per un momento la correzione che coprono.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo. Il dettaglio di Slither è provato in italiano e in inglese.
3. Nomi inglesi nell'interfaccia italiana: sì, le condizioni delle due spunte nuove hanno già le parole italiane («quadrello curvo», «Colpo Mistico»).
4. Slug e `_id`: sì, per tutti i talenti dei punti 1, 2, 3, 4, 6 e 8 e per Witch Dedication.
5. Livello: sì, giù al 1° e ritorno per i punti 1, 3, 4 e 6; The Beating al 16° e al 17°; Fiddle of the Maestro al 6°, 14° e 16°.
6. Righe inerti nel pannello situazionale: sì, è il punto 6. Una prova passa tutto il catalogo degli oggetti.
7. Dati calcolati non salvati nell'inventario: sì, il numero dell'arma sta solo in `effectBuffs`, sulla copia usata per il Colpo.
8. Desktop e mobile: sì, stessi pannelli. Schermate sotto «Da ricontrollare nel browser».
9. Doppia applicazione: sì. The Beating non è anche una spunta; la penalità nella riga del Colpo non è anche una spunta; Advantageous Assault resta una spunta per arma.
10. Il report dice quello che fa il codice: sì, numeri presi dai comandi.
11. Regola dal testo: sì, frasi sopra. Differenza fra dati e manuale trovata e dichiarata per Boastful Hunter.
12. Giro di critica: sì, riletto tutto il diff. Trovati e corretti: le tre versioni di Magnetic Shot (munizione) avevano perso la riga da applicare a mano; il personaggio con lo scudo dell'audit era Ingombrato e al 20° toccava il minimo di 5 piedi; Boastful Hunter; il tipo aggiunto all'id di ogni bonus di oggetto faceva fallire `qaFixtures` su 8 personaggi salvati (solo gli id, nessun numero).
13. Estensione ad altri oggetti: sì, tabella «Oggetti che cambiano», una riga ciascuno.
14. Test di tutta l'area: sì, elenco in «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì. L'id di un bonus di oggetto resta «oggetto:statistica»; tipo e segno si aggiungono solo per un secondo bonus sulla stessa statistica. Nel catalogo di oggi non capita: la prova aggiunge due regole a un oggetto.

## Test visti rossi prima del fix

Falliti sul codice di partenza, verdi ora:

1. `src/utils/grantedFeatChoiceLotA.test.ts` › «Advanced Element Control…»: le sette porte, l'elenco intero al Fuoco all'8°, «slug or Foundry id, saved and opened again…».
2. `src/utils/sheetStats.proficiency.test.ts` › «Learn by Watching…» (slug, `_id`, anteprima) e «Tales of the Road…» (slug, `_id`, i quattro casi con Untrained Improvisation ed Eclectic Skill): 10.
3. `src/utils/triggeredFeatActions.test.ts` › i nove talenti, «una volta sola, con slug e _id…». Keep Up the Good Fight e i quattro passivi erano già verdi.
4. `src/utils/negatedConditionTick.test.ts` › i due talenti, per slug e `_id`: acceso e spento, riapertura e livello, Impreparato.
5. `src/utils/lostItemBonuses.test.ts` › Wildwood Ink ×3, due copie, Fiddle of the Maestro al 14° e al 16°, The Beating al 16° e al 17°, i nove casi del patrono, cambio di patrono, Witch Dedication, Caress of the Great Serpent, Dragon's Crest, Boastful Hunter annoiato e, prima dell'errata, «Boastful Hunter insultato…».
6. `src/utils/inertPanelRows.test.ts` › Advantageous Assault (slug, `_id`), i tre Alchemist Goggles, il catalogo, le quattro condizioni negate: 10. Arrivate dopo e viste rosse a correzione spenta: Staff of Healing ×4 e Swashbuckler's Speed (e, in `lostItemBonuses.test.ts`, Arcing Hand Crossbow e Pick of Arcane Accuracy).
7. `src/components/desktop/SpellsPanel.spellModification.dom.test.tsx` › «il dettaglio non mostra il tiro salvezza…» in inglese e in italiano.
8. `src/utils/innateAbilityIfNotCasting.test.ts` › Entities From Afar «chi li lancia già usa Carisma» (slug, `_id`). Words of Unraveling era già giusto.
9. `src/audit/compagni.audit.test.ts` › «niente cambia le statistiche del PG…» con il Guerriero e lo Scudo a torre e l'attesa vecchia: 250 forme e 6 interruttori fuori posto (es. Boar Form al 1°: 20 → 25, attesa 20).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e a 375, con un personaggio nuovo in ogni riga:

- Difesa: Guerriero di 10° con Cut From the Air. Acceso l'interruttore nel pannello, la CA offre la spunta +4; con Impreparato la spunta sparisce e il pannello non ha righe del talento sotto Impreparato.
- Azioni: un personaggio con Defy Chains ha la reazione fra le azioni, una volta sola.
- Equipaggiamento: Wildwood Ink investito, poi «foresta» nel pannello: Furtività sale da +1 a +2.
- Armi: Caress of the Great Serpent in mano, acceso «Serpent's Kiss»: −2 su quella riga e non sulle altre.
- Incantesimi: Slither con Toppling Tentacles attivo. Nel dettaglio non c'è il riquadro del tiro salvezza; tolta la modifica torna.

## Non verificato

- Nessuna prova nel browser. Suite completa, `test:guardie`, banco intero e CI non eseguiti, come chiede il brief.
- Saltati perché `fast-check` manca nei `node_modules` di questa copia: `RestModal.risorse.dom.test.tsx`, `copieConcessioni.test.ts`, `grantOwnership.sequenze.test.ts` (usano `sequenzeCasuali.ts`).
- I simboli d'azione dei nove talenti sono quelli letti da chi ha scritto il brief: non li ho riletti su Archives of Nethys.
- Il testo di Slither nel dettaglio resta quello standard, che cita il tiro salvezza: la modifica è descritta a parte.

## Decisioni prese

- **Learn by Watching**: vale solo per l'abilità scelta con Follow the Expert, come dice il testo.
- **Witch Dedication**: Crown of Witchcraft e Hexing Jar contano il patrono scelto con la Dedizione. Nei dati il patrono scrive la stessa abilità per la classe e per la Dedizione.
- **The Beating**: il testo dice «your melee Strikes», la regola di Foundry ogni Colpo. Vale il testo.
- **Numeri di un oggetto senza lettore**: la regola generale vale per gli oggetti. Per i talenti il numero lo legge il modulo del talento, e l'elenco sta in `situationalToggleCoverage.audit.test.ts`.

## Fuori dai nove punti, non corretto

- **Boastful Hunter**: la nota sulla mancata accensione non si vede. È già nell'elenco dei testi da scrivere di `weaponNotes.test.ts`.
- **Cut From the Air**: il testo chiede una mano libera o un'arma da mischia; i dati non lo controllano, quindi la spunta c'è comunque.
- **Deflecting Wave**: il pannello non ha una riga per scegliere il tipo di danno della resistenza.
- **Entities From Afar e Words of Unraveling**: «your proficiency […] for occult spells increases to expert», per chi lancia già occulti, non ha un lettore.
- **Assassin's Skin** (`unarmed-strike-attack`) e **The Big Sky** (`unarmed-attack-roll`): non ho controllato se il loro bonus a Fuggire arriva anche quando si fugge con il tiro senz'armi.
- **Pick of Arcane Accuracy**: l'1d4 di forza persistente dell'attivazione è solo nel testo, senza una regola: nessuna spunta.
