# sf2-subfeatures-gradi: gradi da subfeatures, armi avanzate, panache della Dedizione

## Esito
Fatto, tre commit sul branch `lavoro/sf2-subfeatures-gradi` (da `lavoro/sf2-slug-piccoli` con `lavoro/seguiti-finali-2` già unito), nessun push: `5c8f50229` (punto 1), `f3f4b4b17` (punto 2), `d0ab7645c` (punto 3).

## Punto 1: grado di tiro salvezza / Percezione da `subfeatures.proficiencies`
**Approccio generico** (come chiesto, niente righe a mano): `recalculateSavesAndPerception` (`recalcDefenses.ts`) legge `feat.subfeatures.proficiencies` di `fortitude`/`reflex`/`will`/`perception` dei talenti effettivi e li applica come upgrade (`Math.max`, grado `rank * 2`: scala 1-4 = addestrato…leggendario, diversa dai valori Foundry delle regole `ActiveEffectLike`, dove 1 non è un grado). La lettura sta PRIMA dei `continue` su `feat.rules` (quattro degli otto talenti hanno `rules: []`). Tolta da `featSupplementRules.ts` la riga a mano di Evasiveness (diventava un doppione); commenti che la citavano aggiornati.
**Gli otto talenti** (grep su tutte le `feats/**/*.json`: sono tutti e soli quelli con quelle chiavi), tutti del 12°, description letta per intero: **nessuna ha condizioni né un successo che diventa critico**; «esperto in …» è solo prerequisito (non verificato dal codice, come per gli altri prerequisiti).
- Juggernaut's Fortitude (Barbaro; prerequisiti Dedication e Tempra esperto): «Your proficiency rank in Fortitude saves increases to master.» (Player Core 2, riga 10878 del .txt)
- Ironclad Fortitude (Guardiano; Battlecry!, riga 3348): stesso testo, Tempra.
- Evasiveness (Ladro o Spadaccino; Player Core 2): Riflessi.
- Resolute (Taumaturgo; Dark Archive Remastered, riga 3553): «Your proficiency rank for Will saves increases to master.» (Volontà)
- Eagle Eye (Pistolero): «You become a master in Perception.» (NB: l'«EAGLE EYES» di Guns & Gears riga 9773 è un altro talento, Sniping Duo, non la fonte di questo.)
- Master Spotter (Investigatore: Player Core 2, riga 10998; Overwatch: Guns & Gears riga 3608; Ranger: Player Core 1 riga 17134): «Your proficiency rank in Perception increases to master.»
**Test** (`src/utils/subfeaturesGradi.test.ts`, scritti prima: 21 rossi, evasiveness verde per via della riga a mano poi tolta; ora 8 righe x 5 forme): tabella di 8 righe dai dati (asserisce che ognuno ha `rank 3` nei dati), fixture Mago 12° «esperto» in tutte e quattro le statistiche (asserito, così nessuna riga passa a vuoto); per ogni talento: esperto → maestro per slug e per `_id` con le altre statistiche invariate; upgrade e non downgrade (classe che al 12° è già maestro: Guerriero per Tempra/Percezione, Ladro per Riflessi, Bardo per Volontà) più Ladro 14° leggendario che resta leggendario; talento sopra il livello (nessun effetto e, risalendo, torna: il talento resta nella scheda); archetipo spento (slot archetipo senza Free Archetype) nessun effetto, con Free Archetype sì. `swashbucklerEvasiveness.test.ts` e `featProficiencies.test.ts` restano verdi senza modifiche (prova di non regressione dopo la rimozione della riga).

## Punto 2: la chiave `advanced`
Significa competenza nelle ARMI AVANZATE, non una CD. La scheda le modella già (`weaponProficiencies` con categoria `advanced`, letta da `getWeaponProficiencyRank` per i Colpi e dalla specializzazione del Guerriero). Quindi `featProficiencies.ts`: `advanced` aggiunta al ciclo delle armi (applicata come upgrade) ed esclusa da quello delle CD di classe. Diverse Weapon Expert (Guerriero 12°, Player Core 1 riga 16997): semplici e marziali esperto, avanzate addestrato. Arcana of Iron (War Mage 6°, Battlecry! riga 4567): addestrato nelle armi avanzate; la parte «se ottieni Weapon Expertise, marziali e avanzate diventano esperto» è la regola `ActiveEffectLike` con predicato `feature:weapon-expertise` già gestita dal ciclo delle regole (non modificata né testata qui). Test: `src/utils/subfeaturesArmiAvanzate.test.ts` (6; 5 rossi prima): slug e `_id`, nessuna CD «advanced», upgrade e non downgrade (Guerriero 13°: marziali maestro e avanzate esperto restano), livello e archetipo spento.

## Punto 3: panache della Swashbuckler Dedication
Description della Dedication (Player Core 2): «You gain the Panache and Stylish Combatant class features, and you apply the bravado trait to Tumble Through and any actions indicated in your swashbuckler style, allowing you to gain panache.» `archetypeHasPanache` ora: vero per la classe Spadaccino (come prima, via `hasPanache`) OPPURE per chi ha la Dedizione (effettiva: livello e archetipo attivo) e lo stato `swashbucklerPanache.hasPanache` acceso e non scaduto (stessa scadenza legacy `expiresAt`). `hasPanache` NON allargato (accenderebbe i privilegi di classe per ogni multiclasse). Non serviva toccare `swashbucklerPanache.ts`: `gainPanache`/`losePanache`, i pulsanti della modale e il toggle situazionale «panache» scrivono lo stato senza controllare la classe.
**Dove entra davvero `getSpeedBonus`**: solo nel riepilogo della modale (`getSpeedBonuses`/`getArchetypeSummary`). La velocità vera della scheda è `recalculateSpeed` con le regole di Swashbuckler's Speed (FlatModifier `all-speeds`, predicato `self:effect:panache`, +10/+5 ft), che già leggeva lo stato senza controllare la classe: lì il panache della Dedizione funzionava già; il bug era nel riepilogo (e in `archetypeHasPanache`).
**Test** (`src/utils/swashbucklerArchetypePanache.test.ts`, 8; 5 rossi prima): Guerriero con la Dedizione, panache dal percorso vero della modale (`archetypeGainPanache`/`archetypeLosePanache`), Dedizione per `_id`, senza Dedizione (o Dedizione sopra il livello) anche con stato residuo: falso, scadenza passata/futura, Swashbuckler's Speed nel riepilogo +10 con e +5 senza, velocità vera ricalcolata della scheda +5/+10 col toggle acceso, Spadaccino di classe invariato.
Commento `character.ts:1832` corretto («Evasiveness (Level 12)»), solo il commento.

## Comandi eseguiti (2 fork, un comando alla volta)
- Mirati per punto: subfeaturesGradi + swashbucklerEvasiveness + featProficiencies + featSupplementRules (4 file/67), recalcDefenses/classProficiency/builderFixes (4/74), ruleCoverage audit (15), armi avanzate + featProficiencies + builderFixes + dedications + prereq (12/217), swashbuckler* + slugPiccoli + archetypeDetectors + situational + classIdChecks (17/265): tutti verdi.
- `npx vitest run --config vitest.audit.config.ts …` (audit:effects intero): 24 file / 153 verdi, nessun artefatto da ripristinare.
- `recalcIdempotent` + `importCycles` + `moduleInitOrder` + `featSupplementRules`: 4 file / 29 verdi.
- `npx tsc -b` pulito. check:delegato: vedi messaggio finale.

## Non verificato
Nessun browser, nessuna suite completa. Arcana of Iron con Weapon Expertise (regola già esistente) non testata. I prerequisiti («esperto in …») non sono verificati dal codice.

## Da ricontrollare nel browser
- Scheda Mago/Chierico/qualunque di livello ≥12 con uno degli otto talenti (Juggernaut's/Ironclad Fortitude, Resolute, Eagle Eye, Master Spotter, Evasiveness): Tempra / Volontà / Percezione / Riflessi mostrano «maestro» e il totale sale di +2 rispetto a esperto; nessuna CD di classe fittizia (reflex, fortitude, will, perception, advanced) nel pannello CD e in stampa.
- Guerriero con Diverse Weapon Expert: tab Armi, un'arma avanzata ha competenza «addestrato»; Mago con Arcana of Iron idem.
- Guerriero con Swashbuckler Dedication e Swashbuckler's Speed: nella modale Archetipo Spadaccino i pulsanti del panache accendono/spengono, il riepilogo velocità mostra +10 ft (3 m) con panache e +5 ft (1,5 m) senza, e la velocità della scheda cambia di conseguenza.

## Advisor
Consultato prima di scegliere l'approccio: confermata la via generica; indicazioni seguite: lettura delle subfeatures sopra i `continue` su `rules`, scala `rank * 2` con `max`, test di non regressione di Evasiveness dopo la rimozione della riga, fixture con Mago esperto in tutte le statistiche (il Guerriero ha Percezione maestro dal 7°), tabella dai dati con conteggio 8, `advanced` già modellata (verificato), non allargare `hasPanache` e verificare dove `getSpeedBonus` entra davvero.
