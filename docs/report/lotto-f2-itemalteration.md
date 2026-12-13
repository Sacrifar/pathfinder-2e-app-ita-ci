# Lotto F2: ItemAlteration residue (CD persistente, plasmaggi, rune, frequenza)

## Esito
Il conteggio K16 di `ItemAlteration` scende da **232 a 171** (audit `ruleCoverage` all'inizio e alla fine, `maxForks=2`, verde, 21 test). Fatte quattro forme; le altre sono escluse con il motivo qui sotto. Branch `claude/lotto-f2-itemalteration-525ef3`, PR in bozza verso `lavoro/migliorie-6`.

| forma | prima | dopo | come |
|---|---|---|---|
| `pd-recovery-dc` | 20 | 0 | lettore nuovo `persistentRecovery.ts`, riga nella condizione Danni Persistenti |
| `frequency-per` | 18 | 2 | lettore nuovo `featFrequency.ts`, nota nel dettaglio del talento |
| `runes-potency` / `runes-striking` | 13 / 10 | 7 / 4 | `strikeAlterationRunes` (lettore comune dei Colpi), massimo con la runa vera |
| `traits` (plasmaggi) | 100 | 91 | «letta altrove»: `spellshapeRuleRead` su `SPELLSHAPE_EFFECTS` |
| `area-size` | 24 | 20 | Widen Spell e Spiritual Expansion: «letta altrove» (stessa tabella) |

## File e comportamento
- [src/utils/persistentRecovery.ts](../../src/utils/persistentRecovery.ts) (nuovo): `persistentRecoveryDC(character, tipo)`, `persistentRecoveryByType`, `persistentRecoveryNotRead` (il rilevatore e il lettore si fanno la stessa domanda). CD base 15, con aiuto −5 (Player Core: «reduced from 15 to 10, or from 10 to 5 after receiving especially appropriate assistance»). Modi come Foundry (`AELikeRuleElement.getNewValue`): downgrade = min, upgrade = max, override, add/subtract/remove; ordine per `priority` (propria o di default del modo +100). Predicato con atomi `item:damage:type:` / `item:damage:category:` risolti sul tipo (sanguinamento = fisico, acido/freddo/… = energia, mentale/veleno/spirito senza categoria); gli altri atomi sulla scheda (livello). Atomi di tavolo (Toothy Knife) = non letta.
- [src/components/desktop/ActiveConditions.tsx](../../src/components/desktop/ActiveConditions.tsx): sotto la condizione Danni Persistenti (se c'è nella scheda e almeno una fonte cambia la CD) la riga «Prova semplice per far finire i danni persistenti: fuoco CD 10 (CD 5 con aiuto) [Fire Savvy]». Chiavi nuove `condition.persistentRecovery*`.
- [src/utils/featFrequency.ts](../../src/utils/featFrequency.ts) (nuovo): `featFrequencyOverride(character, feat)` + `featFrequencyNotRead`. Il bersaglio è `item:slug:` o il talento stesso (`itemId {item|id}`); predicato residuo sulla scheda (livello 9/10). Vince l'intervallo più corto; slug alla Foundry (`cats-luck`) confrontati con `foundrySlug(name)` perché gli id del loader tengono l'apostrofo (`cat's-luck`).
- [src/components/desktop/FeatsPanel.tsx](../../src/components/desktop/FeatsPanel.tsx): `getDetailNote` (dettaglio desktop e scheda touch) aggiunge «Frequenza: una volta all'ora (Reliable Luck)». Chiavi `feats.frequencyChanged`, `feats.frequencyInterval.*` in `en.ts` / `it.ts`.
- [src/utils/grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts): `strikeAlterationRunes` (regola propria dell'oggetto o predicato dell'arma, valutato con gli stessi atomi di `strikeAlterationTraits`) e `withVirtualRunes` (massimo, mai somma; lo stesso oggetto se nulla cambia). [src/utils/strikeData.ts](../../src/utils/strikeData.ts): le rune virtuali entrano in `runes` del Colpo prima di `magical`, quindi arrivano a bonus di oggetto, dadi e nome. [src/utils/strikePropertyRules.ts](../../src/utils/strikePropertyRules.ts): `itemAlterationRuneNotRead`, `RUNES_READ_ELSEWHERE_SLUGS` (Rod of Razors).
- [src/utils/spellshapeEffects.ts](../../src/utils/spellshapeEffects.ts): `spellshapeRuleRead`.
- [src/audit/ruleCoverage.ts](../../src/audit/ruleCoverage.ts): quattro rami nel rilevatore `ItemAlteration`; [docs/report/copertura-regole.md](copertura-regole.md): riga aggiornata. `situationalEffects.ts` NON toccato.

### Frasi delle description implementate
- Phantom Shroud: «You gain the benefits of a +2 weapon potency rune with these unarmed attacks (granting a +2 item bonus to your attack rolls)»; Unholy Plate: «They're a martial melee weapon with the effects of a +2 weapon potency rune»; Lion's Shield: «The lion's head functions as +1 striking shield boss»; Berserker's Cloak: «You gain the benefits of a +1 weapon potency rune and a striking rune with these attacks»; Dwarven Thrower (striking per i nani).
- Crimson Shroud: «At 10th level, you can use this ability once per hour instead of once per day»; Incredible Ferocity: «frequency of once per hour, rather than once per day»; Stormy Heart: «once per 10 minutes, rather than once per day».
- Persistente: Player Core, condizione «Persistent Damage» (righe ~34169 del `.txt`): prova semplice CD 15, CD 10 con aiuto; talento che abbassa «from 15 to 10, or from 10 to 5 after receiving especially appropriate assistance» (riga ~6036).

## Test (tutti verdi)
- `persistentRecovery.test.ts` (10): senza fonti, Fire Savvy (slug e `_id`), Cindersoul (`or`), Steelskin Hobgoblin (categoria), più fonti (vince la più bassa), livello, CD con aiuto che non scende sotto 0, rilevatore.
- `ActiveConditions.persistentRecovery.test.tsx` (4): riga in EN e IT, slug e `_id`, senza fonti / senza condizione nessuna riga.
- `featFrequency.test.ts` (8): Reliable Luck (slug e `_id`), Stormy Heart, Crimson Shroud (livello 9/10), più fonti, testi EN/IT, 18 regole dei dati: 16 coperte, Rain of Bolts e Unbelievable Luck no.
- `strikeAlterationRunes.test.ts` (10): Phantom Shroud (rune, +2 di oggetto, nessun Colpo senza mantello, ABP), Unholy Plate, Lion's Shield, Dwarven Thrower (nano sì, umano no), Berserker's Cloak (solo il Colpo concesso dal mantello), `withVirtualRunes` (+3 e +2 = +3, +1 e +2 = +2, striking), rilevatore.
- `spellshapeRuleRead.test.ts` (11): tratti dei plasmaggi della tabella contro i dati; area Widen/Spiritual Expansion (+5 / +10) contro `applyAreaRule`; Melodious Spell resta fuori.
- Correlati rilanciati: specificRunes, strikeAlterationTraits, strikeData, spellshapeEffects, fistStrike, grantedUnarmedStrikes, FeatsPanel, ActiveConditions, i18n, qaFixtures, situationalToggleCoverage: verdi (116 + 1723 test).

## Resta non coperto, con il motivo
- **`area-size` 20**: Wand of Widening (18: 9 bacchette × 2 regole): l'app non ha il flusso «lancio da bacchetta» (la attivazione «Cast a Spell» è nascosta in `ItemActivationsSection`); un interruttore globale allargherebbe ogni incantesimo mostrato. Overwhelming Harm (harm in 3 azioni, area 60 ft) e Folding Drums (emanazione +30 ft dei trucchetti di composizione, spunta propria): non esistono nell'app né l'incantesimo variante né il lancio da oggetto. Serve un modello del lancio da oggetto prima.
- **`frequency-per` 2**: Rain of Bolts (aspetta la spunta `enhancement:rain-of-bolts` del tavolo) e Unbelievable Luck (il bersaglio è un'azione, `itemType action`). Nessuna delle 18 riguarda un'attivazione di oggetto: `ItemActivationsSection` non è il posto (sono tutte frequenze di talenti); l'app non ha un contatore d'uso dei talenti, la nota nel dettaglio è l'unico lettore a valle (nessun contatore inventato).
- **`runes-potency/striking` 11**: Gloom Blade e Frost Fair Yanyuedao (luce e ambiente: nessun atomo `lighting:` / `environment:` tra gli interruttori); Berserker's Cloak, regola dell'istinto bestiale (tag `instinct-unarmed-strike` mai dato dalla scheda); Core Cannon e le altre formule (`ternary(...)`) o oggetti scelti al tavolo (olio, cristallo, Conductive Weapon): sono effetti. Rod of Razors resta «letta altrove» (rune dell'oggetto, `grantedStrikeRunes`).
- **`traits` 91**: invariato il resto della lista di E1 (tratti di incantesimi, azioni, per-azione, tag mai dati); Melodious Spell non ha voce in `SPELLSHAPE_EFFECTS` (aggiungerla cambia il comportamento della barra: decisione sotto). Sanctified Soul e Megaton Strike hanno altre regole in `ignoredOccurrences`, quelle in elenco sono le altre.
- Armored Skirt, Sapling Shield, Walking Cauldron, Shadow Signet (`ac-bonus`, `bulk`, `hardness`…), `frequency-max` 5, `focus-point-cost` 3, `name` 5, `damage-type` 2, `damage-dice-faces` 2: non toccati (oggetti con regole proprie / azioni, come in E1).

## Dopo la revisione di #161
- Le rune finali di un Colpo (`item.runes`, `runesResolved: true`) sono risolte una volta sola per ogni voce (`resolveUnarmedRunes` per tutte: anche un'arma impugnata senz'armi come i Bloodknuckles prende i Bendaggi), poi alzate dalle rune virtuali per massimo; `getStrikeLine` e `buildWeaponStrikeView` le usano così come sono. Test: `strikeResolvedRunes.test.ts` (Bloodknuckles + Bendaggi, Animal Strength con arma scelta: `item.runes` = `weaponRunes` = rune in prestito).
- Il modale delle opzioni dell'arma riceve la voce dell'inventario (`WeaponsPanel.virtualRunes.dom.test.tsx`).
- **Non letto: Runic Body** (e Runic Weapon, Augmented Body): il valore di `runes-potency` è una formula `ternary(...)` sul livello dell'oggetto e sono effetti, non oggetti della scheda.
- **I denti del Berserker's Cloak non si provano sul percorso reale**: con un Barbaro 12° in Furia (istinto Furia), mantello e Bendaggi la scheda non concede il Colpo (la regola `Strike` chiede anche `not feature:animal-instinct`, indecisa senza la capacità nota). Provato sul Phantom Shroud e sulla regola del mantello con un Colpo sintetico.

## Atomi `feature:<istinto>-instinct` decisi (Berserker's Cloak per i Barbari senza istinto animale)
- Prima: `feature:<slug>` entrava nei fatti solo per le capacità raggiunte; un atomo assente restava `conditional`, quindi `not feature:animal-instinct` non si decideva mai e i denti e gli artigli del mantello (`self:effect:rage` + `not feature:animal-instinct`) non arrivavano a nessun Barbaro.
- Ora (`activeRules.ts`): `SheetFacts.rageInstinct` (solo per la classe Barbaro che ha scelto un istinto, da `getRageInstinct`) decide gli atomi `feature:<istinto>-instinct` in entrambi i sensi: vero per l'istinto scelto, **falso** per gli altri. Nessun istinto scelto: l'atomo resta indeciso come prima. **Non** ho reso falso ogni `feature:<slug>` assente: le capacità scelte (stirpe dello Stregone, innovazione dell'Inventore, ecc.) non sono tutte in `getReachedClassFeatures`, e un falso a priori le spegnerebbe.
- L'istinto è quello del Barbaro (`getRageInstinct`) **o** quello scelto con la Barbarian Dedication (`getDedicationInstinct`, «You have that instinct for all purposes»: la prima scelta del talento che nomina un istinto; slug e `_id` provati).
- **Regole che cambiano** (solo per un personaggio con istinto scelto, per gli istinti NON scelti: da «indecise» a «false», cioè restano spente invece di aspettare una conferma):
  1. Berserker's Cloak e Berserker's Cloak (Greater): denti e artigli (e le loro rune) ora compaiono per gli istinti non animali; con l'istinto animale no;
  2. Instinct Crown (`effect-instinct-crown`);
  3. Giant Instinct (energia: la regola `feature:giant-instinct` dell'istinto del gigante);
  4. Natural Ambition;
  5. Instinct Ability (`instinct-ability`).
  Gli altri file con quell'atomo sono PNG/iconici dei moduli, non caricati dall'app.
- Verifica: `ruleCoverage` invariato (12766 regole, 530 non coperte nei parziali, 12 non gestite); test mirati: activeRules, barbarian*, classFeature*, situational* (inclusi `situationalToggleCoverage.audit`), pannello situazionale, BarbarianModal: 320 test verdi. `audit:effects` completo non lanciato (a carico del coordinatore).
- **Berserker's Cloak e Bestial Rage** (Player Core 2, mantello: «If you have an animal instinct and the bestial rage instinct ability, instead of gaining these unarmed attacks…»; Instinct Ability: «You gain the instinct ability for the instinct you chose for Barbarian Dedication»): i denti si perdono solo con l'istinto animale E Bestial Rage. L'errata sta in `errataSystem.ts` (`fixKnownRuleTypos`, già applicata dal loader alle regole di oggetti, armature e scudi; individua lo Strike che aspetta `self:effect:rage` e `not feature:animal-instinct`, quindi vale per il mantello e per il Greater) e corregge il predicato dei due Strike: `not feature:animal-instinct` → `not (feature:animal-instinct and feature:bestial-rage)`. `feature:bestial-rage` è deciso dalla scheda (`SheetFacts.bestialRage`, `hasBestialRage`): vero per un Barbaro con istinto animale e per chi ha la Dedizione con istinto animale più Instinct Ability al suo livello (slug e `_id`). Un Guerriero dedicato con istinto animale senza Instinct Ability riceve i denti.
- Test: `strikeResolvedRunes.test.ts`: Barbaro 12° con istinto Furia, in Furia, mantello e Bendaggi +2 greater flaming → denti e artigli con `item.runes` = `weaponRunes`; istinto animale o senza Furia → nessun Colpo del mantello. Bloodknuckles: le loro rune proprie di serie vincono sui Bendaggi (comportamento invariato di `resolveUnarmedRunes`); il test dei Bendaggi usa quindi un'arma senz'armi senza rune di serie e rune diverse (+2 greater flaming, `toEqual`).

## Decisioni di design da segnalare
1. **Frequenza «upgrade»/«downgrade»**: i modi di Foundry si contraddicono (Crimson Shroud `upgrade` a PT1H non cambierebbe nulla se letto alla lettera; Consistent Surge `downgrade` a PT10M sì). Tutte le 18 regole sono miglioramenti secondo le description: il lettore dà sempre l'intervallo della regola, il più corto se ce n'è più d'una.
2. **Rune virtuali**: il massimo con la runa vera; con ABP vale il bonus del livello (invariato da prima).

## Comandi eseguiti
- `npx vitest --run --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts` (inizio e fine, `maxForks=2`): verde, ItemAlteration 232 → 171.
- Test mirati elencati sopra: verdi. `npx tsc -b` pulito. `npx eslint` sui file toccati: 0 errori (1 avviso preesistente a `FeatsPanel.tsx:141`).
- Suite completa, `test:isolated`, build, CI: non lanciati (a carico del coordinatore).

## Da ricontrollare nel browser
- Scheda con Fire Savvy (o Scar-Thick Skin, Cindersoul…) e la condizione Danni Persistenti aggiunta: sotto la condizione compare «fuoco CD 10 (CD 5 con aiuto) [Fire Savvy]»; senza la condizione o senza il talento, nessuna riga.
- Scheda con Cat's Luck + Reliable Luck (o Stormy Heart + Invoke the Elements; Crimson Shroud a livello 10): apri il dettaglio del talento bersaglio (desktop e scheda touch): sottotitolo «Frequenza: una volta all'ora (Reliable Luck)».
- Phantom Shroud (indossato e investito): il Colpo concesso mostra +2 di oggetto all'attacco e il dado di greater striking; Unholy Plate (armatura in uso): corni con +2; Lion's Shield: testa di leone +1 e striking. Con i Bonus Automatici di Progressione acceso: solo il bonus del livello.
- Dwarven Thrower impugnato da un nano: striking maggiore sulla riga; da un umano no.

## Non verificato
- Nessuna prova nel browser; il dettaglio del talento in `FeatsPanel` è provato solo come testo/chiavi (nessun render della modale), la riga nella condizione con un render statico.
- Lion's Shield: il test ha confermato il Colpo con lo scudo in `equippedShield`; il flusso reale dell'attivazione («Raise a Shield») non è stato provato.

## Decisioni richieste
1. Melodious Spell: aggiungere la voce a `SPELLSHAPE_EFFECTS` (tratto e area non dai dati?) o lasciarla fuori.
2. Wand of Widening / Folding Drums / Overwhelming Harm: serve un lotto «lancio da oggetto» (bacchette con area allargata, spunta per lancio) prima di leggerle.
3. Il promemoria dei danni persistenti del GM (`PersistentDamageReminder`) usa «CD 15 o 10» fissi: per mostrare la CD del giocatore serve un campo sincronizzato nuovo (lo snapshot dei combattenti non ha dati di recupero); se lo si fa, passare la CD e non il booleano «aiutato» (con CD 13, 8 o 5 `persistentFlatCheckEnds(natural, flatDc === 10)` sbaglia).

## Advisor
1 consultazione, prima del codice: ha ristretto l'ambito (5 forme in ordine, regole sui manuali, detector = lettore), segnalato che Widen/Spiritual e i plasmaggi sono già in `spellshapeEffects`, che le 18 `frequency-per` non sono attivazioni di oggetto e che Rod of Razors è già letta; ho seguito tutto. Non ho fatto la seconda consultazione prima di chiudere (budget).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: gli id del loader tengono l'apostrofo (`cat's-luck`) mentre `item:slug:` di Foundry è `cats-luck` → un helper condiviso `featByFoundrySlug` (e un test che confronti tutti gli `item:slug:` dei dati con i talenti del catalogo) eviterebbe la ricerca per id sbagliata.
