# Correzioni del QA del giro F (KO e anomalie di `docs/report/qa-giro-f.md`)

- Branch `claude/fix-qa-giro-f` da `origin/lavoro/migliorie-6`. PR in bozza verso `lavoro/migliorie-6`, senza CI (la lancia il coordinatore).
- Ogni punto ha un test scritto prima (rosso sul difetto, verde dopo). Verifica nel browser con Vite sulla porta 5191 (fermato a fine lavoro), 1440 e 375 px, IT; EN dove serve. Screenshot in `docs/report/img/fix-qa-giro-f/`.
- Advisor consultato una volta, dopo i primi 8 punti: ha segnalato il punto 9 non risolto, il punto 7 non spiegato, i nomi del punto 6 scritti senza leggere i talenti, e la portata del punto 8. Tutto recepito sotto.

## Causa e correzione, punto per punto

### 1. Anteprima «Opzioni arma» senza `ruleExtraDamage` (riga 1)
- **Causa**: la carta calcola il danno extra delle regole dell'arma (Hyldarf's Fang, +2d6) in `getEquippedStrikeItems`; l'anteprima del modale (`WeaponsPanel.getPreview`) ricostruisce l'oggetto a mano e non ricalcolava `ruleExtraDamage`.
- **Correzione**: estratta `deriveRuleExtraDamage` in `strikeData.ts`, usata da entrambi i percorsi.
- **Test**: `src/utils/weaponOptionsPreview.test.ts` (4).
- **Browser**: anteprima «Risultato — Attacco: +22 · Danno: 3d6+2 +2d6» a 1440 e 375 (`v1-preview-d-it.png`).

### 2. Frequenza «una volta all'ora (…)» solo su mobile (riga 9)
- **Causa**: la nota nasceva solo in `FeatsPanel.getDetailNote` (dettaglio di sola lettura), mai nel `FeatBrowser` desktop.
- **Correzione**: `featFrequencyNote(character, feat, t, language)` in `featFrequency.ts`, usata dal `FeatBrowser` (blocco `.detail-frequency-note`) e dal pannello esistente.
- **Test**: `src/utils/featFrequencyNote.test.ts` (IT/EN, negativi, talento sopra il livello).
- **Browser**: Fortuna del Gatto con Fortuna Affidabile: «Frequenza: una volta all'ora (Fortuna Affidabile)» su desktop (`v1-freq-d-it.png`) e mobile (`v1-freq-m-it.png`).

### 3. Bloodknuckles + Bendaggi (riga 12)
- **Causa**: `resolveUnarmedRunes` (`fistStrike.ts`) dava la precedenza assoluta alle rune proprie dell'arma senz'armi; i Bendaggi contavano solo per chi non ne aveva.
- **Regole** (revisione): Bloodknuckles e Handwraps of Mighty Blows sono entrambi `usage: worngloves` (GM Core, Usage: un solo paio alla volta) e i Bloodknuckles sono a loro volta dei bendaggi, quindi le rune **non si fondono** (sarebbe un oggetto che non esiste). La frase «use the handwraps' item bonus if it's higher» è di Improvised Pummel (Player Core 2) e vale solo per le armi improvvisate.
- **Correzione**: con due paia di guanti indossati vale **un solo set intero**, quello con la potenza migliore e poi lo striking migliore (le proprie in caso di parità), con le sole rune di proprietà di quel set (`betterRuneSet`, `fistStrike.ts`). La carta mostra l'avviso «Hai indossato un secondo paio di guanti…» (`getStrikeLine().secondGloves`).
- **Avviso (secondo giro di revisione)**: era calcolato sulle rune già risolte, quindi compariva sul Pugno e sui Colpi concessi di chiunque portasse i Bendaggi. Ora `hasSecondGlovePair(character, weapon)` legge l'**inventario**: serve che la carta sia di un oggetto `worngloves` indossato e che ci sia un secondo `worngloves` indossato (Bendaggi investiti). `LoadedWeapon.usage` è nuovo (dal Foundry `system.usage.value`).
- **Test**: `fistStrike.test.ts` (set intero dei Bendaggi, parità e striking, potenza migliore alle proprie) e `strikeResolvedRunes.test.ts` (livello carta, risultato visto dal giocatore: `item.runes` = `weaponRunes` = +2 greater striking senza il wounding di serie; avviso: solo Bendaggi → nessun avviso sul Pugno; Bendaggi + Bloodknuckles indossati → avviso sui Bloodknuckles e non sul Pugno; Bloodknuckles non indossati → nessun avviso). Visti rossi prima del fix (3 su 3). **Non rifatto nel browser** dopo la revisione.
- **Browser** (prima della revisione, con la fusione): carta «+2 Colpitore Maggiore Ferrimento Nocche Sanguinose», +23, 3d4 (`r8-bloodWraps-it.png`; prima +1 striking +22 / 2d4). Con il set intero i numeri sono gli stessi, il nome della carta perde il «Ferrimento».
- **Nota**: il test di lotto F2 che diceva «le rune proprie vincono sui Bendaggi» riguardava un'arma senza rune di serie: invariato e verde.

### 4. Imposizione delle Mani: tiro di danno contro i non morti (riga 14)
- **Causa**: i dati hanno solo gli overlay «Healing» e «Vs. Undead» e nessun `damage`; il plugin `pf2e-json-slim` toglie `system.overlays`, quindi il loader non poteva leggerli.
- **Description verificata**: «Undead Creature: The target takes 1d6 vitality damage with a basic Fortitude save … Heightened (+1) … the damage to an undead target increases by 1d6».
- **Correzione**: tabella `SPELL_DAMAGE_OVERLAY` in `pf2e-loader.ts` (Lay on Hands 1d6 vitality; Touch of the Void 1d6 void, stessa struttura): `damage`, `save` base su Tempra e potenziamento +1d6 per rango. Il focus si potenzia da sé (Campione L14 = 7d6).
- **Test**: `src/data/spellOverlayDamage.test.ts` (5, compreso quello che la spunta dell'Oath of the Slayer compare sull'incantesimo caricato).
- **Browser**: riga «7d6» con icona vitalità, spunta «+3 Giuramento dell'Uccisore»; con il raddoppio acceso due spunte (`r10-oath-it.png`).
- **Non verificato**: la cura (6 PF, +6 per rango) resta come prima solo nella descrizione, non nel tiro (non era richiesta).

### 5. Riga «X (da fonte)» duplicata nella DIFESA mobile (riga 15)
- **Causa**: `MobileCharacterSheet` aggiungeva con `getSourcedConditionLines` una riga per ogni condizione derivata, ma la lista delle condizioni attive già le mostra con la fonte.
- **Correzione**: tolto il blocco e l'import; resta una sola riga.
- **Test**: `MobileCharacterSheet.test.tsx`, nuovo describe «condizioni derivate con la fonte».
- **Browser**: 375 e 1440, «Prosciugato 2 (da Calice della Giustizia)» una volta (`v1-defense-m-it.png`).

### 6. «Oath Of The Slayer Double» in inglese + altri interruttori senza nome (riga 14)
- **Causa**: `situationName` cade su `titleCase(<slug>)` quando l'atomo non ha frase, né talento omonimo, né nome nelle tabelle.
- **Correzione**: 24 frasi `situational.situation.self:effect:<atomo>` (IT e EN): `oath-of-the-slayer-double`, `smite-*`, `enforce-oath-others`, `exalted-reaction-desecrator` (Grandezza Esaltata, Profanazione), `emblazon-energy-*`, `giants-stature`, `titans-stature`, `dragons-rage-wings`, `deitys-protection`, `divine-weapon-opposed`, `rise-up`, `crowned-in-tempests-fury`. Nomi dei talenti da `feats.it.json` (Punizione, Imporre il Giuramento, Giuramento dell'Uccisore…), tipi di danno dalla tabella.
- **Test**: `src/data/supplementToggleNames.test.ts`: ogni atomo `self:effect:*` delle regole di supplemento ha un nome (rosso prima: 24 atomi).
- **Limite**: il controllo copre `FEAT_SUPPLEMENT_RULES`; le altre tabelle scritte a mano con `self:effect:` non sono scandite (le spunte da `ItemAlteration` le copre già `rollOptionToggleName.coverage.test.ts`).
- **Browser**: «Giuramento dell'Uccisore: danni spirituali raddoppiati (fino alla fine del tuo prossimo turno)» a 1440 IT; «Oath of the Slayer: spirit damage doubled …» in EN; nessun overflow orizzontale a 375.

### 7. «Munizioni Elementali (Moderate, Fuoco)» (riga 2)
- **Non modificato, decisione richiesta.** «Moderate» è il plurale femminile corretto di «moderato» e concorda con «munizioni»: lo stesso schema di «Superiori» e «Inferiori» già in `equipment.it.json` per le altre due versioni della stessa munizione. «Moderata» sarebbe un errore di concordanza. Se volevi altro (per esempio «Intermedie»), dimmelo: sono 5 righe in `equipment.it.json`.

### 8. Envenomed Edge e Coating of Slime sulle carte arma (riga 3)
- **Causa**: (a) l'atomo nudo `unarmed` di Coating of Slime non entrava nel predicato dell'arma (`situationalEffects.ts` teneva solo gli atomi `item:*`); (b) `item:damage:type:*` era sempre «sconosciuto» quando il tipo non coincideva, quindi Envenomed Edge compariva anche su una Mazza.
- **Correzione**: `unarmed` valutato sulla categoria dell'arma; `item:damage:type:<b|p|s>` fallisce se l'arma ha un altro tipo fisico e nessun tratto `versatile-<lettera>` o `modular`.
- **Test**: due test in `persistentStrikeRolls.test.ts` (Mace no, Daga/Morningstar sì; Spada lunga no e Pugno sì per Coating of Slime).
- **Browser**: Mazza senza pulsante; Spada lunga e Mazzafrusto (versatile P) con «1d4 veleno»; Pugno senza il pulsante veleno; Coating of Slime solo sul Pugno (`v8-edge-d.png`, `v8-slime-d.png`); stesso elenco di pulsanti a 375.
- **Effetto più ampio (da sapere)**: la regola di tipo di danno vale per tutte le regole di talenti con `item:damage:type:…` (114 file di dati lo nominano). Ora scompaiono dalle armi che non possono infliggere quel tipo. Per Scalpel's Point («piercing or slashing damage») questo ha **invertito un test di design precedente** («resta visibile su ogni arma»): ora Mazza da guerra e Pugno non lo prendono, Spada lunga e Arco corto sì. Ho cambiato quel test e il suo titolo di conseguenza. L'audit degli effetti non è stato lanciato: potrebbe reagire.

### 9. «+1» costante sul danno degli incantesimi del Mago L20 (riga 13)
- **Causa**: non era del Mago ma di **Burn It!**: la sua terza regola è «+1 di stato a qualsiasi danno persistente da fuoco» (`damageCategory: persistent`, selettore `damage`) e finiva tra i bonus sempre attivi dei danni (`character.buffs`, id `feat:burn-it!:damage`), quindi «6d6+1» sulla Palla di Fuoco (e +1 in tutti i tiri di danno).
- **Correzione**: `isPersistentOrSplashFlatDamage` in `recalcModifiers.ts`, usata nei tre punti dove un FlatModifier di talento/aura/effetto diventa un bonus sempre attivo.
- **Test**: `spellFlatDamage.test.ts` («il +1 al danno persistente non è un bonus sempre attivo»).
- **Browser**: Palla di Fuoco 6d6 / 8d6 / 10d6 a rango 3/4/5, titolo «Tiro del danno: 6d6 fuoco», spunta «+1/+2/+2 Bruciala!» invariata (`r13-spells-it.png`).
- **Residuo chiuso (richiesta del coordinatore)**: il +1 di stato ai danni persistenti da fuoco ora è nel tiro del persistente. `persistentDamageBonus.ts` (`getPersistentDamageBonus`, `addPersistentBonus`): sui Colpi entra in `persistentRoll.base` (`getWeaponOptionalModifiers`), quindi pulsante normale `2d4+1` e critico/triplo con gli stessi dadi `2d4+1` moltiplicati nel totale (dadi + 1, poi ×2 / ×3); sugli incantesimi nella formula di ogni riga persistente (`buildSpellRollData`). Solo se il tipo è fuoco. Test: `persistentDamageBonus.test.ts` (5: normale, critico/triplo, senza talento, acido senza bonus, incantesimo Scorching Blast, tipo diverso). Revisione: (a) il bonus salta le regole il cui predicato non dà `pass` (`persistentBonusFromRules`, test con regola sintetica `retributive-strike`: 4 senza predicato, 0 con); (b) il +1 entra anche nel persistente da fuoco scritto nella formula principale (Heat Metal, Sticky Fire, Searing Rain) tramite `withPersistentBonuses` in `resolveSpellDamage`, quindi riga e tiro coincidono (test sui tre incantesimi reali). Non coperto: il persistente di un oggetto alchemico a parte. Non verificato nel browser dopo queste aggiunte.

### 10. `title` del danno sulla carta e Dazing Blow armato (riga 5)
- **Causa**: il `title` era sempre il testo del danno base; l'armato (`setsDamageType`) agiva solo sul tiro.
- **Correzione**: `damageTitleWithArmedType` (`armedDamageTitle.ts`) e un piccolo componente `StrikeDamageValue` in `WeaponsPanel` che segue gli armati (`useSyncExternalStore`).
- **Test**: `armedDamageTitle.test.ts` (2).
- **Browser**: Spada lunga + Dazing Blow: prima «1d8+7 tagliente», dopo aver spuntato il Colpo Stordente «1d8+7 contundente», a 1440 e 375.

## Comandi eseguiti
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (1 avviso preesistente `no-explicit-any` in `pf2e-loader.ts`).
- Test mirati con `--poolOptions.forks.maxForks=2`: weaponPredicate, persistentStrike, fistStrike, featFrequency, weaponOptionsPreview, spellOverlayDamage, supplementToggleNames, armedDamageTitle, rollOptionToggleName, MobileCharacterSheet, situationalEffects, spellFlatDamage, recalc*, strikeResolvedRunes, i18n; più 61 file che nominano Lay on Hands / Envenomed / Scalpel / `unarmed` / `item:damage:type` (2231 test verdi).
- Browser (Playwright, Chromium): 1440 e 375, IT; EN per il punto 6.

- Secondo giro di revisione: `git merge origin/lavoro/migliorie-6` (docs/MAPPA-APP.md, `test:guardie`); `docs/MAPPA-APP.md` aggiornata (2.1, 1.3, 2.2, 3.3, 3.6; B2 spostato in «Risolti»).
- `test:guardie` (prima corsa): ROSSO, 3 guardie dei miei cambiamenti, tutte corrette: ciclo di import (`persistentDamageBonus` ← `spellRollModifiers` ← `activeRules`: il +1 della formula principale ora si somma in `buildSpellRollData` e `SpellRow`, non più in `resolveSpellDamage`), lettura grezza di `character.feats` in `featFrequency.ts` (ora `getActiveFeats`), `localizeSpellDamage` non filtrata in `armedDamageTitle.ts` (eccezione «non-incantesimo» motivata nel test di scansione).

## Altri lettori controllati
- Rune dei guanti: `resolveUnarmedRunes` / `getHandwrapsRunes` sono letti da `strikeData.ts` (carta, risolve una volta con `runesResolved`), `weaponStrikeView.ts` (stampa, rispetta `runesResolved`) e `battleFormView.ts` (solo il bonus di attacco del Pugno con le rune dei Bendaggi: non tocca il caso Bloodknuckles). `hasSecondGlovePair` è letto solo da `getStrikeLine`.
- Persistente: `persistentRoll` è prodotto da `weaponOptionalModifiers` (+1 di Burn It! incluso), `classFeatureStrikes`, `monkStrikeAlterations` (Colpi, senza il +1 di Burn It!: sono persistenti di sanguinamento/altri tipi) e letto da `persistentStrikeRolls`. Per gli incantesimi: pulsanti (`buildSpellRollData`), riga (`SpellRow`), formula principale (`withPersistentBonuses`). **Non toccati**: il testo del dettaglio dell'incantesimo in `SpellsPanel` e `SpellBrowserModal` (`persistentRollText`) mostra ancora il persistente senza il +1 (descrittivo, non è un tiro).
- `isPersistentOrSplashFlatDamage`: usata nei tre punti di `recalcModifiers.ts` dove un FlatModifier diventa un buff sempre attivo; `recalcEffects.ts` (effetti della libreria) non la usa (grep sui dati: gli unici effetti con un FlatModifier persistente sono `effect-tail-toxin` e `effect-grab-debris`, con selettori `{scelta}-damage` e `*-inline-damage` che non diventano `damage`; non diventano buff sempre attivi comunque).

## test:guardie: esito
- Prima corsa: rosso (3 guardie, vedi «Comandi eseguiti»). Seconda corsa dopo le correzioni: **tutto verde in 113 s** (principale 36 file, isolati 8 + 1 file).

## Checklist
1. Test rosso prima del fix: sì per l'avviso guanti (3 su 3 rossi); per i punti 1-10 i test sono stati scritti prima e visti rossi dove c'era un difetto da riprodurre (punti 8 e 9 sì; punto 7 non modificato). Il test del predicato di `persistentBonusFromRules` è stato visto verde anche senza il controllo con regole reali (Relentless Reaction, Dokkaebi Fire non raggiungibili dal selettore), quindi rifatto con regole sintetiche e verificato che il controllo conta.
2. Stringhe EN e IT: sì (`weapons.secondGloves`, 24 frasi `situational.situation.*`); IT provato a schermo per le frasi del pannello.
3. Nomi inglesi nell'interfaccia italiana: sì (punto 6); unità in metri nelle frasi (3 m / 6 m).
4. Slug e `_id`: sì per Burn It! (slug e rawId) e per `featFrequencyNote`.
5. Livello: sì per `featFrequencyNote` (talento sopra il livello); n.a. per il resto.
6. Righe inerti nel pannello situazionale: sì, ogni frase nuova nomina una spunta già esistente; nessuna riga nuova.
7. Dati calcolati non salvati nell'inventario: sì, `secondGloves` e le rune risolte restano sul Colpo risolto.
8. Desktop e mobile: avviso guanti solo sulla carta desktop (`WeaponsPanel`); la scheda mobile non mostra le rune dei guanti (n.a.); punto 5 e 2 provati a 1440 e 375.
9. Doppia applicazione: il +1 di Burn It! è sommato una sola volta per percorso (pulsanti nei dati del Colpo, formula principale in `withPersistentBonuses`); test sui tre incantesimi reali.
10. Il report dice quello che fa il codice: riletto dopo le correzioni (conteggi, file e lettori sopra).
11. Regola dal manuale: Bloodknuckles / Handwraps (GM Core, Usage, `worngloves`; Improvised Pummel, Player Core 2), Lay on Hands (description), Burn It! (description).
12. Advisor: consultato una volta a metà lavoro (non con la checklist davanti).

## Test visti rossi prima del fix
- `strikeResolvedRunes.test.ts › avviso del secondo paio di guanti… › Bloodknuckles impugnati (wielded, senza worn) con i Bendaggi: avviso…` (terzo giro: l'avviso contava solo `worn`; ora `worn || wielded`, come la scelta del set di rune).
- `strikeResolvedRunes.test.ts › avviso del secondo paio di guanti… › un solo paio (Bendaggi): nessun avviso sul Pugno`, `› Bendaggi + Bloodknuckles indossati…`, `› Bloodknuckles non indossati…` (3 rossi con `hasSecondGlovePair` sulle rune risolte).
- `persistentStrikeRolls.test.ts › Envenomed Edge…` e `› Coating of Slime…` (punto 8); `spellFlatDamage.test.ts › Burn It!: il +1 al danno persistente non è un bonus sempre attivo` (punto 9, la riproduzione era anche nel browser); `fistStrike.test.ts` (punto 3).
- `persistentDamageBonus.test.ts`: i test nuovi del bonus nascono insieme al codice; quello sul predicato è stato reso discriminante (vedi Checklist 1).

## NON verificato
- Suite completa, `test:isolated`, `audit:effects`, build: non lanciati (CI).
- Punto 6 a 375: il pannello situazionale non era raggiungibile nella vista mobile che ho aperto; ho solo controllato l'assenza di overflow orizzontale.
- Punto 8: effetto sulle altre regole con `item:damage:type:` non esaminato una per una (vedi sopra).
- Magic Missile / Raffica di Forza con Burn It! (rimasto dalla riga 13 del QA).

## Da ricontrollare nel browser
- Carte arma di chi ha un talento con predicato di tipo di danno (Envenomed Edge, Scalpel's Point, altri): sulle armi contundenti non devono più comparire.
- Spunta «Imposizione delle Mani» con i Bendaggi/Bloodknuckles in una sessione di gruppo.
- Etichette lunghe del pannello situazionale a 375 px.

## Decisioni richieste
1. Punto 7: confermare che «(Moderate, …)» resta così (plurale femminile corretto) o indicare la resa voluta.
2. Punto 8: l'inversione del test di Scalpel's Point (le armi solo contundenti non lo prendono) è voluta?
3. Punto 9: vuoi che il +1 ai danni persistenti da fuoco di Burn It! compaia come promemoria sulle carte con danno persistente da fuoco?
