# Scelte dei talenti e Hindering

## Esito

Completati i due punti del correttivo 3d su `claude/codex-g3`, base `0f94e6334`. Nessun commit, push o PR.

### 1. Slither con Toppling Tentacles

*Grand Bazaar* p. 125, «replace the spell's standard effects with the following» e «takes @Damage[3d6[bludgeoning]] damage». Slither (*Player Core* p. 357) intensifica il veleno e i PF dei serpenti. Il talento aggiungeva l'attacco ma, senza una regola `DamageAlteration`, lasciava entrambi i termini di Slither. In `spellModifications.ts` la modifica attiva su Slither sostituisce l'intera formula prima dei bonus. Black Tentacles conserva danno, tiro e chiave propria. Nessun'altra modifica Spell Trickster sostituisce in questo modo un danno di base.

Altri lettori controllati: `SpellRow`, dettaglio di `SpellsPanel`, `InnateSpellsTab`, `StaffSection`, `SpellBrowserModal` e `buildSpellRollData` usano `resolveSpellDamage`. Nessun persistente condizionale separato. Desktop e mobile condividono il pannello. La stampa non calcola la formula. Spellstrike ed Eldritch Shot escludono i lanci da tre azioni.

Il dettaglio e il selettore leggono ancora `save` e la descrizione base di Slither, inclusi Riflessi e veleno. La finestra dei dadi usa l'attacco. Le altre modifiche aggiungono un attacco e manca una funzione che sostituisca il TS. Come richiesto, nessun nuovo meccanismo e nessun tiro per l'1d6 a fine turno contro chi è già prono, assente anche su Black Tentacles.

### 2. Scuola della Mantide Rossa

[Prey for Death p. 108](https://2e.aonprd.com/Archetypes.aspx?ID=271), Basic Red Mantis Magic, «you can prepare spells from this school» e «they are divine spells». Il manuale locale *World Guide* descrive la versione precedente. In `prereqValidator.ts` mancava l'estensione alla lista divina comune. Ora `collectCastableSpells` legge `curriculumSpells` da `getAllArcaneSchools()` durante la verifica. Si applicano i limiti degli slot della Mantide e il filtro dei trucchetti per «with a spell slot». Nessun incantesimo della scuola con la sola Dedizione, nessuna aggiunta ai noti o alla preparazione.

Altri lettori controllati: `characterAtLevel`, `getCastingEntries`, `castingTraditions`, `getDedicationSpellcastingList`, `wizardArcaneSchool` e `archetypeSpellFeats`. Le magie di focalizzazione restano separate. Nei dati anche Midnight Illusionist Dedication cita un curriculum (School of Shadow Veils), con regole diverse per preparati e spontanei. Fuori dal correttivo.

### Verdetti prima e dopo il 3d

Sonda temporanea rimossa. Confrontati i risultati di `checkPrerequisites(...).met` su 6.486 talenti nello stesso ordine per sette PG, con Spell Trickster Dedication comune per isolare il requisito di lancio. **45.402 confronti, sette da no a sì e zero da sì a no.**

| Profilo | Talenti passati da no a sì |
|---|---|
| Guerriero di 8° con la sola Dedizione della Mantide, Guerriero di 4° con Basic | Nessuno |
| Guerriero di 6° e di 8° con Basic | Drenching Mist e Obscured Terrain in entrambi i casi, grazie a Mist |
| Guerriero di 14° con Basic ed Expert | Gli stessi due per Mist, più Unyielding Disguise per Illusory Disguise |
| Bardo e Animista di 14° senza Mantide | Nessuno |

### Test visti rossi prima del fix 3d

- `prereqSpellWeapon.test.ts` › «Red Mantis counts the curriculum as divine only at its own available ranks». Prima falliva «ability to cast obscuring mist» all'8°. Ora sono veri sia questo requisito sia l'alternativa di Unyielding Disguise. Il talento intero richiede comunque il 9° livello.
- `spellModificationNumbers.test.ts` › «Toppling Tentacles sostituisce anche il veleno intensificato solo su Slither attivo». Ora verde ai ranghi 5–10, con ritorno a Normale e controllo sotto il livello del talento.
- `SpellsPanel.spellModification.dom.test.tsx` › «sostituisce tutto il danno nella riga, nei dadi e nel dettaglio anche al rango 7». Bardo di 14°, prima 3d6 perforanti più 1d6 di veleno persistente al rango 5 e 2d6 al rango 7, ora solo 3d6 contundenti. Verdi 598 prove in 45 file dell'area.

### Comandi eseguiti nel 3d

- Vitest con massimo due fork. Primo giro 45 file e 598 prove verdi. Secondo giro 92 file e 6.628 prove verdi, inclusi `FeatBrowser.offerte.dom` intero (22), `prereqSpellWeapon` (26) e le due prove ampliate nei file sui danni. Sottratti i due file ripetuti (61 + 16 prove), **135 file distinti, 7.149 prove verdi**. Saltate 32 in `qaFixtures` e una in `classFeatureDescriptionsIt`.
- `vitest.audit.config.ts` con un fork, 19/19 in 256 s complessivi. Matrice degli archetipi 12/12 e prerequisiti 7/7, senza aggiornare la baseline.
- `npx.cmd tsc -b`, `npx.cmd eslint` sui sei file TS/TSX modificati e `git diff --check` superati. Aggiornata solo la spiegazione di Toppling Tentacles in `situationalToggleCoverage.audit.test.ts`. Nessuna eccezione aggiunta.

### Checklist 3d

1. Sì, regressioni osservate prima di ciascuna correzione.
2. N.a. Nessuna stringa nuova.
3. N.a. Nessun nuovo nome a schermo.
4. Sì, talenti con slug e ID Foundry.
5. Sì, cambio di livello con scelta conservata e limiti degli slot.
6. N.a. Nessuna voce situazionale aggiunta.
7. N.a. Nessuna scrittura nell'inventario.
8. Pannello condiviso e test DOM. Nessun browser reale.
9. Sì, bonus di stato +2 applicato una sola volta dopo la sostituzione, nessun persistente.
10. Sì, conteggi verificati per file.
11. Sì, fonti e casi limite sopra.
12. Sì, ritorno a Normale, scelta Legacy indipendente, Bardo con slot propri più alti e Mantide in voce separata. Hallucination disponibile al 14° e assente al 13°, Mislead ancora escluso al 14°.
13. N.a. Nessuna estensione ad altri talenti.
14. Sì, test di area e audit richiesti.
15. Sì, lettori delle formule e dei prerequisiti elencati sopra.
16. Sì, chiavi Slither e Black Tentacles separate e insieme degli ID senza duplicati.

### Non verificato nel 3d

Nessun browser reale, suite completa, `test:guardie`, banco o CI. Controlli separati perché `check:delegato` imposta tre fork. Il confronto dei verdetti è limitato ai sette profili indicati. Nessun intervento sulla descrizione di base, sul TS o sul tiro di fine turno.

## Gruppo 3c (storico)

Completati i cinque punti del correttivo 3c su `claude/codex-g3`, base `18ff966d4`. Le sezioni dal 3b in poi sono storiche.

### Test visti rossi prima del fix 3c

In `prereqSpellWeapon.test.ts` fallivano «Animist qualifies» (Scattered Fire), «Animist Dedication includes» (Agile Hand sul Guerriero), «Basic Red Mantis Magic opens» (Shining Arms) e «Toppling Tentacles accepts» (ID di Slither). Riprodotti anche entrambi i rossi della CI.

### 1. Animista

*War of Immortals*, pp. 12–14, 17 e 56. «You gain additional spontaneous spell slots and a spell repertoire from your attuned apparitions». Il controllo non vedeva questa seconda fonte. La voce giornaliera può mancare o contenere solo una parte delle magie. In `collectCastableSpells` contano tutte le 14 apparizioni, con i ranghi di `getApparitionSlotCounts` al livello del posto, più le aggiunte al repertorio. La Dedizione dice «including the cantrip listed in your apparition's apparition spells» e Basic consente «your bonded apparition's apparition spells in your spell slots of the appropriate level». Riutilizzato `bondedSpellIds` anche nella voce separata. Il trucchetto non soddisfa «with a spell slot». Entrambe le prove mirate sono verdi dopo la correzione.

Nel giro di critica «changing a bond» era rosso. Dopo aver sostituito lo Steward con l’Impostor, Fireball salvato fra i noti superava ancora il requisito. Ora nella Dedizione i noti fuori tradizione passano solo attraverso il legame corrente. La scelta resta salvata.

Altri lettori controllati: `getCastingEntries` resta invariato. Nessun cambiamento a `highestSlotRank`, `bestSpellcastingRankIdx` e `castingTraditions`. Il grado e la tradizione divina coincidono con quelli della classe. Il 10° rango delle apparizioni dal 19° non alza le soglie reali dei talenti (3° e 6°). Verificati anche `characterAtLevel`, `processApparitionSpellcasting`, `spellOffers`, `checkSlotFeatPrerequisites` e il selettore.

### 2. Mantide Rossa

`Red Mantis` è un archetipo senza classe omonima. Mancava quindi la lista divina comune. [Prey for Death p. 108](https://2e.aonprd.com/Archetypes.aspx?ID=271), Basic Red Mantis Magic, «You can prepare two common cantrips each day from the divine spell list». La lista conta dal primo slot di Basic, nei ranghi disponibili, senza riempire la preparazione. Il test sul Guerriero di 8° ora riconosce Light, Shield e Harm. Negativi al 3° senza Basic, Fly sopra rango e Fireball fuori lista. Verificati anche i tre archetipi che richiedono una raccolta, con e senza Light appreso. Hedge Mage usa il ricordo, Infernal Pactbreaker il fascicolo e Spellshot il libro.

### 3. Toppling Tentacles

Il requisito «ability to cast black tentacles» non vedeva Slither. [Archives of Nethys rimanda dalla scheda 23 alla 1676](https://2e.aonprd.com/Spells.aspx?ID=23). Aggiunta solo questa coppia in `SPELL_SLUG_ALIASES`, letta anche dal validatore. «Attempt spell attack rolls against the Reflex DCs» (Grand Bazaar, Toppling Tentacles). Il test in `spellModifications.test.ts` ha mostrato anche il menu vuoto su Slither. Ora si può scegliere la modifica su entrambe le versioni. Il tiro aggiunto serve solo a Slither. Black Tentacles ha già il tratto e conserva la vecchia chiave di salvataggio. I quattro file mirati, compreso tutto il selettore, hanno superato 88 prove. Nessun altro posto è cambiato.

**Nomi Legacy nei requisiti.** Confrontati i testi di tutti i talenti con i nomi degli incantesimi, le pubblicazioni JSON e gli alias. Per le richieste di lancio risultano queste corrispondenze.

| Legacy | Remaster |
|---|---|
| Animate Dead | Summon Undead |
| [Animate Rope](https://2e.aonprd.com/Spells.aspx?ID=667) | nessuno |
| Black Tentacles | Slither |
| Cloudkill | Toxic Cloud |
| Dancing Lights | Light |
| Floating Disk | Carryall |
| Mage Hand | Telekinetic Hand |
| [Mirror Image](https://2e.aonprd.com/Spells.aspx?ID=197) | nessuno |
| Obscuring Mist | Mist |
| Vampiric Touch | Vampiric Feast |

Fuori dalle formule di lancio, Wholeness of Body → Harmonize Self (Endurance of the Rooted Tree). Invoke the Crimson Oath → nessuno, in The Tyrant Falls! è anche il titolo del talento richiesto. Veil compare solo in Veil May e Veil Dancer Dedication. Nessun alias dedotto da queste coincidenze.

### 4. Baseline

Il controllo dei nomi introdotto nel 3b ha reso verificabili 21 stringhe prima sconosciute. Audit rosso 1/7. Rigenerata `prerequisites.baseline.json` con `AUDIT_UPDATE_BASELINE=1`. Confronto riga per riga con l’errore originale, 21 rimozioni coincidenti (20 dirette e «shory aeromancer or ability to cast fly»), zero aggiunte.

### 5. Bardo

Nella fixture Q12 al posto di classe del 6° **Necrologist Dedication** chiede «ability to cast spells from spell slots» e «ability to cast summon undead». Gli slot ci sono. Il repertorio contiene Bless, Heal e Fireball. Nemmeno le altre fonti danno Summon Undead. Invertire solo questa riga riproduce esattamente l’impronta precedente `edb041bcab`. Corretto l’atteso di `FeatBrowser.offerte.dom.test.tsx` a 136 mancanti su 272 e aggiunto il controllo di «Seleziona» disabilitato.

### Verdetti prima e dopo il 3c

Sonda temporanea rimossa. Stessi 6.486 talenti nello stesso ordine, 20 profili, **129.720 confronti di `checkPrerequisites(...).met`, 66 da no a sì su 24 talenti distinti, zero da sì a no**. Stesse 13 classi e stessi requisiti di supporto del 3b (quattro talenti e Natura e Religione esperte). Al 20° salvo dove indicato. Nessun cambiamento sulle altre 12 classi di base.

| Profilo | Talenti sbloccati | Motivo |
|---|---|---|
| Animista senza sintonia e con Steward of Stone and Fire, Impostor in Hidden Places o Vanguard of Roaring Waters, una per volta | Agile Hand, Forceful Push · Drenching Mist, Obscured Terrain · Lingering Flames, Scattered Fire, Smoldering Explosion · Surrounding Flames · Toppling Tentacles | Telekinetic Hand, Mist, Fireball, Wall of Fire e Slither. Identici 9 in ciascuno dei 4 profili |
| Guerriero con Dedizione Animista, Steward e Basic | Lingering Flames, Scattered Fire, Smoldering Explosion | Fireball di 3° rango. Nessuno slot di 4° per Wall of Fire |
| Bardo con il solo Slither nel repertorio | Toppling Tentacles | Alias |
| Guerriero con Mantide Rossa e Basic, sia all’8° sia al 20° | Barrier Shield, Command Corpse, Shining Arms, Wild Lights, Summon Ensemble, Tracing Sigil, Siphoning Touch, Steal Vitality | Shield, Harm, Light, Summon Instrument, Sigil e Vampiric Feast |
| Stessi due profili Mantide | Hallowed Necromancer Dedication, Reanimator Dedication, Necrologist Dedication | Vitalità o vuoto per il primo, Summon Undead e slot per gli altri due |
| Mantide solo al 20° | Cautious Word, Slip Into Shadow, Malleable Form, Speak for the Gravelands | Shield, oscurità, metamorfosi e vitalità. Talenti di livello 12, 9, 13 e 14 |

Riferimenti aggiuntivi nei manuali, Grand Bazaar p. 125 e Battlecry! p. 66.

### Comandi eseguiti nel 3c

- Vitest, massimo due fork. Nei 128 file iniziali un solo rosso, `grantedFeatChoiceLotA.test.ts` escludeva Agile Hand anche per l’Animista. L’Impostor rende disponibile Telekinetic Hand già al 2°. Ora entrambe le caselle includono Agile Hand e Forceful Push per l’Animista e li escludono per il Chierico e il Druido senza altre fonti. File ripetuto insieme ad altri quattro, 76/76. Altri 23 file sui lettori, 603/603. Totale senza doppioni, **155 file distinti, 6.557 prove verdi e 32 saltate** dagli `skipIf` di `qaFixtures.test.ts` su aumenti e PF. Inclusi `prereqSpellWeapon.test.ts` 25/25 e `FeatBrowser.offerte.dom.test.tsx` 22/22.
- `vitest.audit.config.ts`, un fork. `prerequisites.audit.test.ts` 7/7 anche senza aggiornamento, `archetype-testmatrix.audit.test.ts` 12/12 in 234 s.
- Un fork, registro `eccezioni.test.ts` 170/170. Con `vitest.cert.config.ts`, `offerta.cert.test.ts` 10/10 mirate, esclusi i due giri completi su personaggi e catalogo.
- `CERT_PARTI=999`, `CERT_PARTE=40`, filtro «di ogni posto» su `offerta.cert.test.ts`. Solo `bard-04`, 29 posti e 12 sottocaselle, zero errori.
- `npx.cmd tsc -b`, `npx.cmd eslint` sui sette file TS/TSX modificati e `git diff --check` puliti.

### Checklist 3c

1. Sì, rossi indicati per ciascuna correzione. Il controllo sulle tre raccolte conferma il comportamento precedente.
2. N.a. Nessuna stringa nuova.
3. N.a. Nomi a schermo invariati.
4. Sì, slug e ID, incluse le due edizioni dell’incantesimo.
5. Sì, posti prima e dopo l’accesso agli slot, con ritorno alla scheda originale.
6. N.a. Nessun comando situazionale.
7. N.a. Nessuna modifica all’inventario.
8. La logica di offerta è condivisa. Verifica DOM del selettore desktop, niente browser reale.
9. Sì, insieme di ID unici e nessun secondo tiro aggiunto a Black Tentacles.
10. Sì, conteggi dai test e dal confronto prima e dopo.
11. Sì, riferimenti e descrizioni sopra. Nessun cambio a durata o gradi di successo.
12. Sì, cambio del legame con la vecchia scelta salvata e due edizioni presenti.
13. Sì, riportati tutti i verdetti modificati.
14. Sì, file di area, audit e banco mirato.
15. Sì, lettori dei requisiti, caselle, modifica di incantesimo e tiro.
16. Sì, le due chiavi di salvataggio restano indipendenti.

### Non verificato nel 3c

Nessun browser reale, suite completa, `test:guardie`, CI, altri audit in `src/audit` o giro intero del banco. `check:delegato` imposta tre fork, controlli separati come nel 3b. Il confronto non copre tutte le specializzazioni e combinazioni di doppia classe. Per la Mantide la correzione automatica riguarda la lista divina comune richiesta, senza aggiungere l’intero curriculum della scuola. Per Toppling Tentacles restano fuori il danno sostitutivo e la gestione dei bersagli. Nessun commit o push.

Nessuna decisione richiesta. Come controllo futuro, confrontare automaticamente i verdetti per nome di talento nelle prove del selettore per individuare la riga dietro un cambio di impronta.

## Gruppo 3b

Correttivo 3b su `claude/codex-g3`, base `da4d69bdb`. Le sezioni sotto «Gruppo 3 originale» documentano il lotto precedente.

### 1. Risposte doppie

Il rifiuto dell’intera selezione contraddiceva «Choose up to two» (Spell Trickster Dedication, Grand Bazaar p. 122). `featSelection` conserva la risposta già data se si modifica solo l’altra. A parità di risposte simultanee o salvate, `featChoiceMigration` conserva la prima in ordine di casella, svuota gli alias della seconda e riapplica le concessioni. La verifica aggiuntiva sul ricalcolo diretto ha trovato un percorso che saltava la sola correzione in apertura. Ora passano entrambi, anche con due copie salvate e dopo due riaperture.

### 2 e 3. Incantesimi

La casella controllava la tabella delle modifiche, il posto lasciava passare i nomi singoli con avviso. Adesso entrambi usano `checkSpellcastingPrereq` e gli alias Remaster. Per le classi preparate `getPreparationSource` distingue libro, famiglio o grimorio dalla lista comune della tradizione. Conta il rango disponibile al livello del posto, indipendentemente dagli slot riempiti oggi (Player Core pp. 110–111, 123–124, 193–194). La progressione della classe evita che uno slot del 5° faccia passare Fireball al 4°. Le altre fonti restano indipendenti. Il primo confronto ha scoperto che il parser generico spezzava «ability to cast heal and harm» verificando solo Heal. Twist Healing conserva l'avviso precedente.

Confronto temporaneo di `checkPrerequisites(...).met` prima e dopo sui 6.486 talenti caricati, 84.318 coppie. PG di 20° inizializzati e ricalcolati, senza aggiunte manuali al libro o repertorio. Per isolare il requisito, tutti con Spell Trickster Dedication, Corpse Tender Dedication, Uzunjati Storytelling, Halcyon Speaker Dedication, Religione e Natura esperte. **32 talenti, 302 sì → no e 15 no → sì**. A = Animista, C = Chierico, D = Druido, M = Magus. Gli altri sono Bardo, Guerriero, Necromante, Oracolo, Psichico, Stregone, Convocatore, Fattucchiere e Mago.

| Talenti | Requisito controllato nei dati | Verdetto sui PG |
|---|---|---|
| Agile Hand, Forceful Push | Mage Hand → Telekinetic Hand | Da tutti a nessuno |
| Animate Net, Confounding Image, Disk Rider, Uneasy Rest, Toppling Tentacles | Animate Rope, Mirror Image, Floating Disk → Carryall, Sleep, Black Tentacles | Da tutti a nessuno |
| Shining Arms, Wild Lights, Tracing Sigil | Light, Dancing Lights → Light, Sigil | Da tutti ad A C D |
| Barrier Shield, Cautious Word, Command Corpse, Summon Ensemble | Shield per i primi due, Harm, Summon Instrument | Da tutti ad A C |
| Siphoning Touch, Steal Vitality | Vampiric Touch → Vampiric Feast, Vampiric Feast | Da tutti ad A C |
| Necrologist Dedication | Summon Undead e slot | Da tutti tranne il Guerriero ad A C |
| Drenching Mist, Obscured Terrain, Volatile Grease | Obscuring Mist → Mist per i primi due, Grease | Da tutti a D |
| Lingering Flames, Scattered Fire, Smoldering Explosion | Fireball | Da tutti a D |
| Surrounding Flames, Directed Poison | Wall of Fire, Cloudkill → Toxic Cloud | Da tutti a D |
| Shory Aerialist | Shory Aeromancer oppure Fly, anche da Studious Spells del Magus | Da tutti ad A C D M |
| Reanimator Dedication | Animate Dead → Summon Undead con slot | Da nessuno ad A C |
| Unyielding Disguise | Humanoid Form oppure Illusory Disguise | Da nessuno a D per Humanoid Form |
| Hallowed Necromancer Dedication | Necromanzia, già letta come vitalità o vuoto, per esempio Stabilize | Al Necromante si aggiungono A C D |
| Slip Into Shadow, Speak for the Gravelands, Malleable Form | Oscurità (Darkness), vitalità (Stabilize), metamorfosi (Tiny Wings o Animal Form) | Da nessuno ad A C D |

### 4. Velocità delle forme

`battleFormView` restituiva le Velocità della forma senza penalità. «Ignore your armor's check penalty and Speed reduction» (Animal Form) lascia attivo il tratto separato (Treasure Vault Remastered p. 8, metamorfosi in Player Core pp. 300–301). Ora si sottraggono 5 piedi dopo i bonus, minimo 5. Con la Lamellar Breastplate la testata del Druido umano di 5° passa da 15 a 20 piedi e l'orso da 30 a 25 rispetto all'orso senza armatura. Coincide la penalità, le basi sono diverse. `BattleFormTab` usa le stesse regole anche per «fly 40 feet (when rotor is active)» del Monolith Mantle. Nessun CSS nuovo.

Altri lettori controllati: `getFeatPlanChoices`, `checkSlotFeatPrerequisites`, `characterAtLevel`, `grantOwnership`, `prepareStoredCharacter`, `spellOffers`, `getEffectiveArmorPenalties`, `recalculateSpeed`, `TopBar`, `MobileProfileStats`, `BattleFormTab`. Vapor Form e Body of Air mantengono la soppressione dell'armatura.

### Test visti rossi prima del fix 3b

- `grantedFeatChoiceLotA.test.ts` › «keeps the first», «keeps the previously answered», «repairs duplicate» davano due `null` e una casella doppia. Rosso anche il ricalcolo aggiunto al terzo caso. Nel giro di critica «clears only the edited box» ha trovato che un menu del piano già aperto lasciava Tracing Sigil al posto del doppione scartato. Ora `setFeatPlanChoice` svuota la casella modificata e toglie la concessione precedente, conservando Agile Hand nell'altra.
- Nello stesso file «checks one named spell» accettava Shining Arms senza Light e «offers the class list» dava zero opzioni al Chierico. In `prereqSpellWeapon.test.ts` «checks named spells outside» accettava Cautious Word senza Shield e «checks list and book» accettava Fireball al 4°. Dopo le correzioni 35/35 nei due file.

- `battleFormView.test.ts` › «sottrae solo i 5 piedi» (30 anziché 25), «riduce tutte le Velocità» (drago, serpente e minimo con valori sintetici). `BattleFormTab.lithicCarapace.dom.test.tsx` › «mostra Ingombrante» mostrava 9 m e volo 12 m. Ora 7,5 m e 10,5 m e una voce «Ingombrante -1,5 m». 49/49.

### Verifiche 3b

- Audit `archetype-testmatrix.audit.test.ts` con un fork, 12/12 in 172 s. Nessun `NOT_ADDED`, nessuna modifica all'audit o alle eccezioni.
- Vitest con massimo due fork su prerequisiti, scelte, archetipi, forme, armature, Velocità e fixture. 176 file, 6.353 superati, 32 saltati dagli `skipIf` delle fixture. Dopo il caso aggiunto sul menu già aperto, 33 file pertinenti ripetuti, 556/556.
- Un fork alla volta, `eccezioni.test.ts` 170/170, `offerta.cert.test.ts` 10/10 escludendo il giro sui PG e la scansione integrale del catalogo.
- `offerta.cert.test.ts` con `CERT_PARTI=999`, `CERT_PARTE=40`, filtro «di ogni posto». Solo `bard-04`, 29 posti e 12 sottocaselle, zero errori.
- `npx.cmd tsc -b`, `npx.cmd eslint` sugli 11 file TS/TSX e `git diff --check` puliti. In PowerShell ho usato `npx.cmd` perché la policy blocca lo script `npx.ps1`.

### Non verificato nel correttivo

Nessun browser reale, suite completa, guardie, altri audit, giro completo del banco o CI. `check:delegato` usa tre fork, quindi ho eseguito separatamente i controlli richiesti. Il confronto dei verdetti usa un PG per classe e lascia fuori le combinazioni di specializzazioni e di classi multiple. Nessun commit o push.

Candidato strumento: ripetere il confronto dei verdetti su tutte le classi quando cambia il parser dei prerequisiti. Ha intercettato il controllo parziale di Twist Healing.

## Gruppo 3 originale (storico, prima del correttivo)

Cinque correzioni su `claude/codex-g3`, senza commit. Il registro scende da 34 a 27 voci, tolte le cinque `k6-*` e le due `k7-hindering-lamellar-*`.

## File e comportamento

- **Signature Synergy** (Secrets of Magic pp. 77–78). «Your summoner level is equal to your character level - 4.» La lista di UUID ignorava il livello. Il supplemento dichiara lo scarto e `featChoiceOptions` legge il livello del talento dai dati. Vale il posto come per Advanced Kata e Elemental Overlap. Ai posti 14, 16 e 20 ci sono rispettivamente 2, 3 e 4 opzioni. Nessun'altra lista con quel limite nei dati.
- **Through the Gate** (Rage of Elements p. 57). «Your options include impulse feats for your kinetic element». `featChoiceParsing` perdeva la negazione nell'OR e `featChoiceOptions` non risolveva i cancelli. Ora legge la Dedizione al livello del posto. Senza elemento rimangono i talenti senza impulso, fermi gli altri prerequisiti (Base Kinesis per Extended Kinesis). Solo questo filtro usa i due riferimenti. Restano invariati Natural Ambition, Cultural Adaptability, Ancestral Paragon ed Elemental Overlap. Traditional Resistances usa una regola diversa. Advanced Element Control ha una frase analoga ma manca il filtro nel supplemento, causa distinta.
- **Spell Trickster Dedication** (Grand Bazaar p. 122). «Choose up to two … You gain those feats, ignoring their level prerequisite.» Due controlli del livello escludevano tutti e sette i talenti. Il piano deroga solo al livello, incrocia gli incantesimi lanciabili di `prereqValidator` con `SPELL_MODIFICATIONS` (anche Mage Hand → Telekinetic Hand e Dancing Lights → Light). Le concessioni hanno già il livello del posto. Entrambe facoltative e distinte in entrambi gli ordini. «The two feats you gain from taking the dedication don't count toward this total.» Escluse dal conteggio in `archetypeDedication`. Nessun altro caso di questa deroga doppia.
- **Advanced Death Dealing** (Impossible Magic p. 89). «You gain one necromancer feat … half your character level.» Il filtro speciale cercava nell'archetipo. Ora usa il generatore degli altri Advanced con tratto necromancer, stesso flag e metà del posto arrotondata per difetto. Nessun altro Advanced con quel filtro.
- **Hindering** (Treasure Vault Remastered p. 8). «You take a –5 penalty to all your Speeds … separate from and in addition to the armor's Speed penalty». `armorPenalties` mantiene distinto il tratto, `recalcMovementSenses` lo applica una volta dopo le formule, minimo 5, anche alle velocità condizionali. Il test copre ogni armatura col tratto, Lamellar Breastplate, Bastion Plate, Highhelm Stronghold Plate, Bastion of the Inheritor e Immortal Bastion. Glue Bullet contiene solo la parola nel testo.

Altri lettori controllati: `featPlanChoicePreview`, `featPlanCache`, `featChoiceDisplay`, `grantOwnership`, `spellModifications`, `DesktopCharacterLayout` → `TopBar`, `MobileProfileStats` (anche nella nuova scheda), `PhoneVitals` (terra), `printSheet` → `PrintSheet`, `statBlock` (terra). Le scelte pregresse fuori filtro restano visibili e possono continuare a dare effetti. Nessuna riscrittura dei salvataggi.

## Test visti rossi prima del fix

- `grantedFeatChoiceLotA.test.ts` › Signature Synergy limits…, Through the Gate offers…, Spell Trickster checks…, allows B first…, neither slot…, grants do not unlock… . Il secondo giro ha scoperto il salvataggio doppio da una finestra già aperta e il conteggio delle concessioni.
- `advancedMulticlassFeats.test.ts` › Advanced Death Dealing offers… e the choice prompt is localized… . Aggiornate le vecchie aspettative su archetipo, quattro evoluzioni al 14° e prima scelta obbligatoria secondo le descrizioni.
- `recalcMovementSenses.test.ts` › Hindering stacks…, Hindering survives… e `TopBarSituationalSpeeds.test.tsx` › Hindering is a separate speed detail… .
- `PlanChoiceModal.test.tsx` › can clear… e `grantedFeatChoiceLotA.test.ts` › can return… e rejects duplicate… . Aggiunto «Svuota» per le concessioni facoltative già compilate. Ora svuotare A conserva B anche su schede con sole risposte posizionali. `featSelection` rifiuta anche un invio doppio simultaneo con slug e ID.

## Comandi eseguiti

- Vitest mirato, massimo due fork, 154 file in due gruppi (129 + 25). 5.910 superati (5.566 + 344), 32 saltati dagli `skipIf` esistenti di `qaFixtures.test.ts` su aumenti e PF.
- Un fork alla volta. Registro 170/170. Senza giro sui PG, offerta 10/10 e oggetti 29/29. Tolto anche il filtro dei rilievi noti nelle prove sintetiche K7. La prova K6 del catalogo, rossa con entrambe le caselle vuote dal 2° al 20° sul PG senza magie, prepara nel solo `offerta.cert.test.ts` un Mago con Telekinetic Hand per questa Dedizione. Intercetta la scelta della classe, lascia intatti offerta e confronti. Nessun cambiamento a `offerta.ts`.
- `CERT_PARTI=999`, `CERT_PARTE=2`, solo `rogue-03`. Oggetti 80 armature, 80 armi, 24 confronti ciascuno su nuoto e scalata. Offerta 40 posti, 17 sottocaselle. Entrambi senza scarti.
- `npx tsc -b` e `git diff --check` puliti. ESLint sui 24 file TS/TSX, zero errori e tre avvisi preesistenti (due `any` di Surki, Fast Refresh in DesktopCharacterLayout).

## Checklist

1. Sì, rossi elencati sopra.
2. Sì, riuso delle etichette EN/IT e di `feats.clear`.
3. Sì, «Ingombrante -1,5 m» e domanda del Necromante.
4. Sì, slug e ID anche nella stessa coppia.
5. Sì, livello del posto, discesa e risalita.
6. Non applicabile al pannello situazionale.
7. Sì, nessun valore derivato in inventario.
8. Sì, desktop e telefono leggono i valori comuni. Controllo visivo da fare.
9. Sì, il volo derivato perde 5 una volta sola.
10. Sì, conteggi dai test.
11. Sì, manuali e descrizioni sopra.
12. Sì, provati B prima di A, finestra aperta, risposte vecchie e rimozione.
13. Sì, cinque armature individuate dal tratto, tutte nel test.
14. Sì, test pertinenti e contratti richiesti.
15. Sì, lettori elencati sopra.
16. Sì, controllati doppioni e salvataggi.

## Da ricontrollare nel browser

A 1440 e 375 px, dalla scheda aperta in italiano.

- `H-guerriero-signature-synergy-L16.json`, piano del 14°, aprire l'evoluzione. Solo Forma Scavatrice e Stazza Massiccia.
- `Q30-mago-archetipi-incantesimi-L10.json`, piano del 2°, Dedizione del Truffatore Magico, scegliere Spinta Potente nella seconda casella. Riaprire e premere Svuota. La prima resta libera e la Dedizione rimane.
- `H-guerriero-signature-synergy-L16.json`, Equipaggiamento, aggiungere e indossare Corazza a Lamelle. Controllare «Ingombrante -1,5 m» in testata e sul telefono nel profilo. Togliendo la corazza la voce sparisce. La distanza stampata deve coincidere con quella della scheda.

## Non verificato

Nessun browser, suite completa, audit, giro intero, CI o test:guardie (escluso dal brief). Niente `check:delegato` perché lo script imposta tre fork. Verifiche mirate, tipi, lint e fixture eseguiti separatamente. Il banco ha provato i quattro talenti del catalogo, senza scansione completa. Add Element richiede Advanced Element Control, che richiede già Through the Gate. Nessuna estensione al secondo elemento successivo.

## Decisioni richieste

Nessuna. Per un eventuale seguito, verificare separatamente il filtro di Advanced Element Control.
