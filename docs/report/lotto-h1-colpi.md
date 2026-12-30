# Lotto H1: danno dei Colpi (L1, L2 e danno piatto di altro tipo a parte)

## Esito

**Parziale: fatto il punto 3 intero, L2 e L1 in parte (18 regole K16 su 30).** Branch `claude/lotto-h1-colpi` (base `origin/lavoro/migliorie-6` a bd8ba26dc), PR in bozza verso `lavoro/migliorie-6`, senza CI. Tre commit separati, come chiede DELEGA («Lotti piccoli»): L2, poi punto 3, poi L1.

| Misura (audit `ruleCoverage`) | Prima | Dopo |
|---|---:|---:|
| Non coperte nei tipi parziali | 133 | **115** |
| DamageDice | 46 | 28 |
| ItemAlteration | 83 | 83 |
| GrantItem | 3 | 3 |
| CriticalSpecialization | 1 | 1 |

Lo scarto è esattamente 18: 8 di L2 e 10 di L1 (il «prima» è la base rimisurata dopo #166-#171: 251 → 133 con la classe B, nessun'altra variazione).

**Non fatto, con il motivo** (restano in elenco K16, nessuna è stata ignorata di proposito). **Attenzione:** il lettore di `<strike>-damage` è generico, quindi **legge** anche queste fonti (Stonebane, Feeding Frenzy, Bloodletting Fangs, Potent Nectar persistente, Kishin Rage): sono «lette, non provate sul Colpo reale» e per questo il rilevatore le conta ancora non coperte (`strike-slug-not-proven`). Dove il Colpo non esiste nell'app la spunta non compare mai; dove esiste (Stonebane sul Colpo `stonestrike`, Kishin Rage sulle corna) dovrebbe comparire come spunta del solo Colpo con quello slug, **ma non l'ho provato**. Quelle di L2 restano non lette:

| Regola | Lotto | Perché non è coperta |
|---|---|---|
| Steelhoof (`hoof-damage`) | L2 | l'app non ha un Colpo «zoccolo»: nessuna regola `Strike` lo concede (i Centauri non hanno il Colpo nei dati) |
| Claws of the Dragon | L2 | altera il Colpo dell'incantesimo Dragon Claws (`dragon-claw-damage`), che non è un Colpo della scheda |
| Breaker Surki (cuneo da scavo) | L2 | `digging-wedge-active` richiede `evolution:digging-wedge`, che la scheda non decide (scelta dell'evoluzione non letta) |
| Guerrilla Weaponry ×2 | L2 | la cerbottana è un'arma d'inventario con danno «1» senza dado: serve una lettura di `ItemAlteration damage-dice-faces` (override) e di `diceNumber` su armi d'inventario |
| Iris of the Sky | L2 | tipo di danno fuoco con l'interruttore `solar-flame` su un'arma d'inventario (non è un Colpo concesso): `applyWeaponOwnDamageType` legge solo le scelte salvate |
| Feeding Frenzy, Bloodletting Fangs | L1 | il Colpo delle fauci non esiste nell'app (Werecreature Dedication non lo concede, la discendenza dhampir neppure): non si può provare sul Colpo reale |
| Potent Nectar (persistente e splash) | L1 | manca il Colpo del nettare e la scelta persistente/schizzo; lo schizzo richiede un pulsante a parte (vedi sotto) |
| Tidal Crossbow (splash) | L1 | stessa mancanza: nessun tiro di schizzo per il giocatore |
| Effect: Kishin Rage | L1 | il Colpo delle corna dipende dal tag `hungerseed-horns` e dall'effetto acceso: non provato |

**Proposta per lo schizzo (splash), non fatta:** un secondo tipo di pulsante accanto a «Danno persistente» (`PersistentStrikeButtons`), con il termine del glossario «danni da schizzo» (`gm.rollSplash` = «Danno da schizzo» c'è già per il GM); non si moltiplica sul critico (`gm.splashNotDoubled`). Richiede un campo `splashRoll` su `OptionalRollModifier`, un ramo in `mergePersistentReminders` e il pulsante: lotto S a parte.

## File e comportamento

### Commit 1: L2, override di dado e tipo dei Colpi concessi (8 regole)

- [grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts): `alterStrike` legge anche l'override su `{item|id}-damage` per il Colpo il cui id è `granted-<slug della fonte>-…` (Energy Beam: la Miglioria alza il d4 a d6, **una volta** anche se il Colpo passa due volte dai lettori) e la condizione sul numero di facce del dado (`item:damage:die:faces`, `lte`/`lt`/`gt`/`gte`/`eq`: Powerful Lash porta la frusta da d4 a d6 solo se il dado ha al massimo 6 facce). `isOwnStrikeDieOverride` per il rilevatore (non `isStrikeOwnDamageOverride`: l'override del *tipo* su `{item|id}-damage` è la regola propria di un'arma d'inventario, Chimera Flail).
- [fistStrike.ts](../../src/utils/fistStrike.ts) (`FIST_VOID_SOURCES`) e [grantedUnarmedStrikes.ts](../../src/utils/grantedUnarmedStrikes.ts) (`applyGhostVoid`): Hand of the Lich e Ghost Dedication: il Pugno (e, per il fantasma, i Colpi senz'armi concessi) infligge danno `void`.
- [ruleCoverage.ts](../../src/audit/ruleCoverage.ts): `STRIKE_OVERRIDE_PROVEN` (+ Automaton Armament ×2, Puncturing Horn, Petrified Skin, Energy Beam, Powerful Lash) e `UNARMED_TYPE_PROVEN` (Hand of the Lich, Ghost Dedication): una fonte conta «letta» solo se provata sulla riga del Colpo.
- Già giusti, solo provati: Automaton Armament (artiglio d4→d6, chela d6→d8 con la Miglioria, non con quella di un altro talento), Puncturing Horn (d6, d8 per lo xyloshi), Petrified Skin (d8; d10 sotto metà PF).

### Commit 2: punto 3, danno piatto di un altro tipo a parte

- [classFeatureStrikes.ts](../../src/utils/classFeatureStrikes.ts): `splitStrikeFlat(flat, tipoArma)`: applica il cumulo (circostanza/stato/oggetto: solo il più alto) **a tutto l'elenco** e poi divide per tipo; `getStrikeOtherTypeFlat` (valori a parte, anche il Furore di un istinto spirituale/draconico/elementale), `getStrikePrecisionFlat` (la precisione resta nel totale: categoria del danno del Colpo, non un tipo; solo nell'etichetta), `mergeTypedDamage`.
- [pf2e-math.ts](../../src/utils/pf2e-math.ts) `getWeaponDamageParts`: nuovo `typedOther`; `fixed`, `classFeaturesTotal` e il testo di `calculateWeaponDamage` non lo contengono (il Furore del tipo dell'arma sì).
- [weaponCustomOptions.ts](../../src/utils/weaponCustomOptions.ts) `partitionExtraFlat`: il danno extra personalizzato o di una regola di tipo diverso va a parte; `physical` su un'arma fisica e `precision` restano nel totale. [damageBreakdown.ts](../../src/utils/damageBreakdown.ts) e [weaponStrikeView.ts](../../src/utils/weaponStrikeView.ts): `total` e formula senza; `extraTypedDamage` (a parte) e `labelTypedDamage` (dentro, solo nome in etichetta).
- [optionalRollStore.ts](../../src/utils/optionalRollStore.ts): le spunte di danno piatto con `damageType` diverso dal tipo del tiro (Smithing Weapons +1 fuoco) tornano in `typedExtras` per i Colpi, non solo per gli incantesimi; `previewArmedToFormula(..., ownType)` per i titoli dei pulsanti.
- [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx): `handleWeaponDamageRoll` passa `typedExtras` (×2 sul critico, ×3 sul triplo) a `rollDice`; l'etichetta non ripete il valore; i titoli dei pulsanti Danno / Critico / Triplo lo elencano dopo la formula («1d6+4 piercing + 2 force»). Da lì `DiceRoll.typedExtras` arriva alla finestra (`TypedExtras`), alla cronologia, a `rollDiceText` e al registro del GM: nessun file nuovo da toccare, sono i percorsi di #170.
- Il rilevatore e le descrizioni: nessun CSS toccato (`roll-typed-extra` è di #170).

### Commit 3: L1, danno dei Colpi naturali su `<strike>-damage` (10 regole)

- [situationalEffects.ts](../../src/utils/situationalEffects.ts) `readDamageDice`: `<slug>-damage` → selettore `slug-<slug>-damage` (`strikeSlugDamageSelector`); `melee-damage` letto; il sanguinamento sul critico delle fauci è **persistente** per la description anche se il dato non ha `category: persistent` (`PERSISTENT_BY_DESCRIPTION`: Vicious Fangs, Bloodletting Fangs, Feeding Frenzy); escluse le fonti con modulo dedicato (`STRIKE_SLUG_DICE_READ_ELSEWHERE`: Goring Charge, Stasian Smash, Tiger Slash, Animal Strength, stance del Monaco): niente doppia applicazione; `getAppliedDamageDice` le salta (mai dadi sempre accesi su ogni arma).
- [weaponOptionalModifiers.ts](../../src/utils/weaponOptionalModifiers.ts): al Colpo si aggiunge `slug-<ruleSlug o slug del nome>-damage`; `forRoll` la fa rispondere a `damage`; `isWeaponOnlyModifier` la tiene fuori dal pannello situazionale generale.
- Risultato al tavolo: pulsante «solo su colpo critico» per il persistente (Accursed Touch sul Pugno, Channel Rot su ogni arma da mischia, Accursed Claws, Aggravating Scratch, Thorned Seedpod, Fox Arson, Vicious Fangs, Soul Bleed) e spunta con i dadi del critico (Piercing Quills, Spectral Dagger), sempre e solo sul Colpo giusto, mai nel totale.
- [ruleCoverage.ts](../../src/audit/ruleCoverage.ts): `STRIKE_SLUG_DICE_PROVEN`; una fonte con selettore di Colpo non provata torna `strike-slug-not-proven:<selettore>`.

### Altri file

- Test cambiati (vecchia attesa nel commento di ognuno): barbarianRageDamageType, classFeatureStrikes (×2), weaponCustomOptionsIntegration, sf2BonusFisso (×6), sf2BreakdownDado, `__reference__/` (àncore e oracolo dell'Esemplare, vedi sotto).
- [MAPPA-APP.md](../MAPPA-APP.md) §2.1: tre righe nuove della tabella (danno piatto di altro tipo, danno di un solo Colpo su `<slug>-damage`, override di dado/tipo di un Colpo concesso) e una trappola. [copertura-regole.md](copertura-regole.md): riga in testa.

## Regola dal manuale (punto 3)

Player Core, «Damage Rolls» (p. 406-408; riga ~31211 del .txt) e «Resistance» (riga ~31411):
- i passi del danno sono tre: tira i dadi e applica i modificatori; **determina il tipo**; **poi** applica immunità, debolezze e resistenze;
- «When an effect deals damage of multiple types … apply the resistance to each type of damage separately»: con 7 tagliente e 4 fuoco e resistenza 5 a tutto, il tagliente scende a 2 e il fuoco si azzera;
- i bonus dello stesso tipo si sommano **una volta sola, il più alto**: la regola è sul tiro di danno e non per tipo di danno; per questo il cumulo si applica a tutto l'elenco e solo dopo si divide (scelta prudente: non cambia nessun totale già noto ai giocatori; **non ho verificato** come Foundry ordini cumulo e raggruppamento per tipo).

Casi limite, ognuno con un test: cumulo tra tipi (stato +2 al tagliente e stato +1 alla forza: vale il +2); tipo uguale (nel totale); `physical` su un'arma fisica (nel totale), `precision` (nel totale), tipo diverso (a parte, anche cumulato tra fonti: Furore spirituale +3 più un «+2 spirituale» personalizzato = +5 spirituale); critico ×2 e triplo ×3; spunta con `damageType` diverso o uguale; titolo del pulsante uguale al tiro; valore a parte nella finestra, nella cronologia, nel registro del GM e nel testo del registro; Esemplare: Spirit Striking (+2, +6 dal 15°).

## Comandi eseguiti

- `npm ci --ignore-scripts`, `npm run generate:pf2e-data` nel worktree nuovo: ok.
- Audit `ruleCoverage` (21 test) sulla base, dopo ogni commit, e alla fine: 133 → 125 (L2) → 115 (L1); il punto 3 non cambia il conteggio.
- Test mirati: h1ColpiOverride (7), h1ColpiNaturali (9), weaponStrikeView.altroTipo (4), GlobalDiceDisplay.dannoAltroTipo (5), SessionPanelTypedExtras (7); ampi giri sui prefissi `weapon strike damage magus barbarian classFeature optionalRoll pf2e-math sf2 fist granted persistent monk rogue swashbuckler inventor fighter ranger exemplar situational` e `GlobalDiceDisplay`, `WeaponsPanel`, `SessionPanel`, `__reference__`: verdi (202 file / 2578 test, poi i 21 file di `__reference__`).
- `npx tsc -b`: pulito dopo ogni commit. `npx eslint` sui file toccati: 0 errori (3 avvisi preesistenti in `GlobalDiceDisplay.tsx`).
- `npm run test:guardie`: la prima corsa è risultata **rossa su 3 test** (lo ha preso la guardia, come previsto dalla checklist): `spellDamageLocalizeScan` (una chiamata di `localizeSpellDamage` in più nel titolo: ora una sola, come prima) e due livelli del PG di riferimento Esemplare (àncora e oracolo sommavano lo Spirit Striking nel totale: vedi sotto). Dopo la correzione **tutto verde in 98 s** (principale, ratchet di `src/audit`, isolati).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file>"`: esito nella sezione «check:delegato» in fondo.
- Dopo la seconda consultazione dell'advisor: ripetuti i giri su `spell impulse bard optionalRoll oracle sorcerer kineticist` e sui pannelli degli incantesimi e delle spunte (99 file, 1300 test verdi) e `test:guardie` da solo.

## Esemplare di riferimento (decisione di design, da confermare)

Le àncore scritte a mano del PG di riferimento Esemplare (`__reference__/specs/exemplar.ts`) davano il danno a 10° `2d8+6` e a 20° `4d8+11`: Spirit Striking (+2, Greater +6) era sommato come «specializzazione nelle armi». Spirit Striking è danno **spirituale** (Player Core 2, Esemplare): con il punto 3 non sta più nel totale tagliente. Ho cambiato **àncora e oracolo** insieme (`apartType: 'spirit'` nella spec; l'oracolo non lo somma) e nel test sul numero a parte (`weaponStrikeView.altroTipo.test.ts`) verifico che la scheda lo riporti: +2 a 10°, +6 a 20°. I valori di `exemplarExtras.test.ts` (bastone) sono cambiati allo stesso modo. Vecchie attese nei commenti. Non ho riscritto un test per avere verde: la regola (tipi separati) e la decisione del coordinatore (punto 3) impongono questo risultato; **se l'utente preferisce il numero unico, va deciso a monte** e il punto 3 cambia per tutti i casi.

## Checklist

1. Test rosso prima del fix: **sì**. Punto 3: i test sul tiro (`GlobalDiceDisplay.dannoAltroTipo`) sono **rossi senza il passaggio di `typedExtras` a `rollDice`** (verificato togliendolo: 4 su 5 rossi; il quinto è la precisione, che non deve cambiare) e le vecchie attese sono diventate rosse col cambio (barbarianRageDamageType, classFeatureStrikes ×2, weaponCustomOptionsIntegration, sf2BonusFisso ×6, sf2BreakdownDado, PG di riferimento Esemplare e bastone ai livelli 10 e 20, visti rossi dalla guardia). L1: `h1ColpiNaturali` è **rosso senza il lettore** (8 su 9 rossi con `readSlug` spento, il nono è il test negativo). L2: Energy Beam con la Miglioria (1d4 anziché 1d6), Powerful Lash (1d4), Hand of the Lich e Ghost Dedication (contundente) sono stati visti rossi in una sonda con le stesse costruzioni, prima del codice; Automaton Armament, Puncturing Horn e Petrified Skin erano già verdi: **mai rossi** (provati senza codice).
2. Stringhe in entrambe le lingue: **n.a.** Nessuna stringa nuova (i tipi di danno e «Danno persistente» esistono in EN e IT); provata la riga in italiano (`forza`) e quella in inglese.
3. Nomi inglesi nell'interfaccia italiana: **sì**. Il tipo a parte è l'icona con `title` italiano; il titolo del pulsante passa da `localizeSpellDamage`.
4. Slug e `_id`: **sì**. `h1ColpiNaturali` prova Accursed Touch con lo slug e con il `_id`; `{item|id}-damage` si riconosce per lo slug della fonte nell'id del Colpo.
5. Livello: **sì**. Accursed Touch sotto il livello 8 non offre il pulsante, risalendo ricompare; i dadi per livello (2d6/3d6/4d6, 1d6/2d6/3d6) e Spirit Striking (7°, 15°).
6. Righe inerti nel pannello situazionale: **sì**. Le spunte di un solo Colpo (`slug-…`) non compaiono nel pannello generale (`isWeaponOnlyModifier`, provato per Piercing Quills); nessuna riga informativa nuova.
7. Dati calcolati non salvati nell'inventario: **sì**. Niente scritto in `equipment`: il danno a parte è calcolato a ogni lettura (`typedOther`, `extraTypedDamage`).
8. Desktop e mobile: **n.a. per il codice** (stesso `GlobalDiceDisplay` e stessa carta); le schermate sono in «Da ricontrollare nel browser» a 1440 e 375.
9. Doppia applicazione: **sì**. Moduli dedicati elencati in `STRIKE_SLUG_DICE_READ_ELSEWHERE`; la forza dell'Arcane Cascade è nel totale **o** a parte, mai in tutti e due (test: `fused` torna nel totale, `typedOther` vuoto); l'etichetta non ripete il valore a parte.
10. Il report dice quello che fa il codice: **sì**: conteggi dall'audit; i non fatti sono elencati con il motivo verificato nei dati.
11. Regola dal manuale: **sì**, sopra, con i casi limite.
12. Advisor: **sì**, due consultazioni: prima del codice e prima della PR (vedi sotto).

## Test visti rossi prima del fix

- `src/components/common/GlobalDiceDisplay.dannoAltroTipo.dom.test.tsx` › quattro dei cinque test: rossi togliendo `typedExtras` da `rollDice` in `handleWeaponDamageRoll` (la forza dell'Arcane Cascade ×1/×2/×3, il «+ 1» con l'icona e il titolo, il testo del registro, la spunta di Smithing Weapons).
- `src/utils/h1ColpiNaturali.test.ts` › 8 test su 9: rossi con il lettore dei selettori di Colpo spento.
- `src/utils/h1ColpiOverride.test.ts` › Energy Beam con la Miglioria, Powerful Lash, Hand of the Lich, Ghost Dedication: visti rossi con una sonda (stesse costruzioni) prima di toccare `alterStrike` / `fistStrike`. I test sotto livello (Ghost Dedication al 1°, Hand of the Lich al 13°) e la spada in mano sono nati dopo il codice e sono verdi per costruzione: l'invariante del builder (il livello che sale ripristina) è quella di `fistSourceNames` / `hasFeatNamed`, già con il filtro di livello.
- `src/components/common/GlobalDiceDisplay.dannoAltroTipo.dom.test.tsx` › spunta «solo sul critico» di tipo diverso: rossa togliendo `m.critical === undefined` da `isTyped` (usciva a parte su ogni colpo).
- `src/utils/h1ColpiNaturali.test.ts` › etichetta del selettore: rossa («Danno di Slug Fangs») prima di `selectorLabel.ts`; pannello situazionale senza righe inerti: verde per costruzione (nessuna riga prima e dopo).
- `src/utils/weaponStrikeView.altroTipo.test.ts`: le attese sul totale che esclude il Furore dello spirito e il danno extra personalizzato sono quelle che le vecchie attese di sf2BonusFisso/barbarianRageDamageType smentivano (rosso con il codice del commit 2 senza i cambi ai test).
- Automaton Armament, Puncturing Horn, Petrified Skin: **mai rossi** (già giusti, solo provati).

## Non verificato

- **Nessuna prova nel browser** (non richiesta dal brief): la finestra dadi con il «+ N [icona]» accanto al totale su un Colpo vero a 1440 e 375 px.
- Le fonti L1 non provate (Feeding Frenzy, Bloodletting Fangs, Potent Nectar, Tidal Crossbow, Kishin Rage) e quelle L2 non fatte (tabella in cima) restano non coperte: non ho ignorato nessuna regola con `ignoredOccurrences`.
- Il tipo di un Colpo cambiato dal tiro (Dazing Blow: contundente) o scelto al tavolo (Elemental Spark) non cambia quale valore è «di un altro tipo»: il valore a parte è calcolato sul tipo statico dell'arma, tranne le spunte, confrontate con il tipo del tiro (`ownType = rollDamageType`).
- `check:delegato --audit`, suite completa e CI: non lanciati (a carico del coordinatore).
- Riga della scheda stampata (`getStrikeRows`): elenca già il valore di un altro tipo per tipo (come prima); non cambia.
- **`customDamageType`:** con un tipo di danno personalizzato dell'arma la riga della carta (`calculateDamageBreakdown` / `formatDamageInline`) usa ancora il tipo base dell'arma per decidere cosa è «di un altro tipo», mentre il tiro e `weaponStrikeView` usano il tipo personalizzato: i due possono dividere diversamente un danno extra dell'altro tipo. Era già così per l'elenco; non l'ho allineato (fuori scopo, nessun test lo copre).
- **Privilegi di classe:** `classFeatureStrikes` chiama `readDamageDice` ma filtra con `appliesToStrike` (selettori di Colpo generici): i soli due privilegi con un selettore `<x>-damage` nei dati (Fire Gate e Metal Gate, `elemental-blast-damage`, dell'impulso) restano esclusi e ho tolto `elemental-blast` dai selettori di Colpo.
- **Punto 1 della seconda consultazione:** una spunta piatta di tipo diverso con `critical` / `undoubled` / «solo sul mancato» non esce a parte (test nel file DOM, visto rosso togliendo la condizione).

## Da ricontrollare nel browser

1. Magus in Arcane Cascade (forza): scheda → Armi → stocco/spada lunga → «Danno»: il totale è solo Forza + dado, a parte «+ 1» con l'icona della forza; «Critico»: «+ 2»; «Triplo»: «+ 3». 1440 e 375 px.
2. Barbaro con istinto dello spirito e Furore potenziato: «Danno» → totale senza il Furore, «+ 3 [icona spirituale]» a parte (italiano: «spirituale»).
3. Colpo con un danno extra personalizzato «+2 fuoco» (modale delle opzioni dell'arma): il titolo del pulsante Danno dice «… + 2 fuoco»; il totale no.
4. Cronologia della finestra e sessione GM: dopo un secondo tiro, il valore a parte del primo si vede ancora; il registro del GM mostra «= totale» e il valore a parte.
5. Pugno con Mummy Dedication + Accursed Touch e un critico: pulsante «Danno persistente (solo su colpo critico)» di 2d6 void sul Pugno, non sulla spada; Channel Rot: anche sulla spada. A 375 px i pulsanti non escono dal riquadro.

## Decisioni richieste

1. **Esemplare di riferimento:** conferma che Spirit Striking (spirituale) resti a parte dal totale e che àncora/oracolo dell'Esemplare cambino (sopra). Se no, il punto 3 va rivisto per i danni di classe che già avevano il tipo.
2. **Splash (schizzo):** lotto S per un pulsante a parte «Danno da schizzo» (Potent Nectar, Tidal Crossbow): sì o no? Il termine italiano esiste («danni da schizzo», `gm.rollSplash`).
3. **Fonti senza Colpo nell'app** (Steelhoof, Feeding Frenzy, Bloodletting Fangs): vanno ignorate con motivo o concedere il Colpo (zoccolo, fauci)? Ho lasciato le regole non coperte.

## Advisor

**Due consultazioni.** La seconda, prima di aprire la PR, ha trovato quattro cose che avevo lasciato: (1) `isTyped` mandava a parte anche le spunte piatte «solo sul critico» / non raddoppiate / «solo sul mancato» e quelle del critico ×2 (corretto, con un test visto rosso); (2) non avevo rilanciato i lettori di `optionalRollStore` fuori dai Colpi (incantesimi, impulsi, Inno: ora 99 file verdi); (3) il lettore `<slug>-damage` e il pannello situazionale (nessuna riga inerte: provato; `elemental-blast` escluso; etichetta del selettore resa senza «slug» grezzo, provata); (4) il report: «letti, non provati», questa sezione, l'esito di `check:delegato`, i casi sotto livello di Hand of the Lich e Ghost Dedication, la spada in mano per il fantasma.

**Prima consultazione**, prima del codice. Ha cambiato: l'ordine dei tre commit (L2 → punto 3 → L1) con L1 «non a metà» se il budget stringe; il test sulla riga del Colpo per tutte le 13 fonti di L2 (6 verdi senza codice), con la condizione sui numeri di facce e il controllo del passo di dado (d4→d6, non d8); il cumulo dei bonus applicato a tutto l'elenco prima della divisione per tipo; la precisione che resta nel totale; il grep dei chiamanti di `getWeaponDamageParts` prima di cambiare `fixed`; l'insieme «letto altrove» prima di allargare il lettore a `<slug>-damage` (Animal Strength, Goring Charge, Stasian Smash, Tiger Slash, e le stance del Monaco emersa dall'audit); il rilevatore che conta letta solo la fonte provata. La checklist l'ho compilata davanti alla seconda risposta.

## Dopo la revisione di #175 (rilievo medio)

- **Bug:** il valore a parte del Furore di altro tipo era calcolato due volte con condizioni diverse: `getWeaponDamageParts` (arma con `weaponHasTrait('thrown')`, che riconosce `thrown-10`, e `isAnimalAttack`) per togliere il Furore da `fixed`, e `getStrikeOtherTypeFlat` (con `traits.includes('thrown')`, falso per `thrown-10`/`thrown-30`) per la vista. Barbaro con Furore spirituale/draconico + Raging Thrower, pugnale lanciato: il Furore spariva dal totale e dal titolo.
- **Correzione:** una sola fonte. `buildWeaponStrikeView` prende `typedOther` da `getWeaponDamageParts` (stessa arma, stessi dadi, stesse condizioni di Furore e di capacità di classe), non più da `getStrikeOtherTypeFlat` (resta esportata, usata dai test del Furore). Test: `weaponStrikeView.altroTipo.test.ts` › pugnale lanciato con Raging Thrower e Furore spirituale (+1 spirituale a parte, +1 nel totale senza il Furore potenziato), **visto rosso** con il vecchio calcolo (`[]` anziché `spirit +1`).
- Verifiche: giri su `weapon strike barbarian classFeature sf2 __reference__ GlobalDiceDisplay h1` (110 file, 2715 test verdi), `tsc -b` pulito, eslint pulito, `test:guardie` verde in 112 s.
- Le regole K16 rimaste e il pulsante dello schizzo restano a un lotto successivo (non coperte).

## test:guardie e check:delegato (stato finale)

- `npm run test:guardie`: **tutto verde in 97 s** (dopo tutte le correzioni; la prima corsa era rossa su 3 test, vedi «Comandi eseguiti»).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<33 file>"`: **VERDE**: area, residui, stili, CSS (nessuno), sezioni di consegna, i18n, `pf2e/` intatto, `tsc -b` 0 errori, eslint 0 problemi su 30 file, fixture QA, 40 file di test dei file cambiati. Senza `--audit` (a carico del coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: gli audit «letto da X» di K16 vengono provati a mano, fonte per fonte, con un personaggio costruito e la riga del Colpo letta (`STRIKE_OVERRIDE_PROVEN`, `STRIKE_SLUG_DICE_PROVEN`, `UNARMED_TYPE_PROVEN`): un controllo che costruisca **da solo** il Colpo di ogni fonte (feat + Strike concesso) e confronti dado/tipo/ticks prima e dopo toglierebbe i tre elenchi scritti a mano.
- Candidato strumento: un test che elenchi i punti in cui `calculateWeaponDamage` o `getWeaponDamageParts().fixed` sono letti da un percorso nuovo e ricordi di sommare `typedOther`: oggi lo sa solo la mappa.
