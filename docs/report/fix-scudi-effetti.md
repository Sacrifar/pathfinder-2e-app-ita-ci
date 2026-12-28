# Scudi, parti non modellate

Branch `claude/fix-scudi-effetti` da `lavoro/migliorie-6` (cc04256d0).

## Esito

Fatti i tre punti del brief e, su richiesta del coordinatore, i bonus di scudo per gli alleati che mancavano (punto 4) la scadenza delle offerte in round (punto 5, vale per **tutte** le offerte a tempo) la stessa regola per le durate sulla propria scheda (punto 6), la durata delle composizioni accese dalla libreria (punto 7) e le durate delle voci preimpostate di «+Bonus» (punto 8). Con la base unita (1973dde7c) `tsc -b`, `check:delegato` e `test:guardie` sono **verdi**.

1. **Blasonare l'Energia** è un effetto di libreria («+Bonus → Effetti»): chiede l'arma o lo scudo, il tipo di danno, se il Chierico ha un incantesimo di dominio di quel tipo e, a chi non ha il talento, il livello del Chierico.
   - Scudo imbracciato e non rotto: spunta sui tiri salvezza col bonus dello scudo (anche abbassato), riga del Blocco e, col dominio, riga della resistenza dello scudo.
   - Arma: 1d4 del tipo (1d6 col dominio) nel Colpo di quella sola arma.
   - **Gli interruttori del talento nel pannello situazionale non ci sono più** (vedi Decisioni 1).
2. **Rinforziatore Scintillante**: in Cascata Arcana, con uno scudo non rotto, il riquadro dello scudo dice che il Blocco vale anche contro incantesimi ed effetti magici, con la Durezza totale (+1, +2 dal 7°, +3 dal 15°).
3. **Censimento**: aggiunti Scudo, Scudo di Vetro e Scudo di Fuoco (effetti di libreria) e la riga del Blocco dello Scudo Difesa Magica.
4. **Bonus di scudo per un alleato**: tutti tra le offerte agli alleati (in sessione), nessuno in libreria, perché chi li concede non è alleato di se stesso.

| Offerta | Come parte | Cosa riceve l'alleato | Scudo richiesto | Durata |
| --- | --- | --- | --- | --- |
| Difesa a Tappeto (Guardiano 14) | «Offri agli alleati» | CA di circostanza = bonus dello scudo alzato | alzato | 1 round |
| Scudo dalle Frecce (Guardiano 8) | «Offri agli alleati» | spunta CA +4 di circostanza «Contro l'attacco a distanza che ha innescato la reazione» | alzato | 1 round |
| Recupero Schermato (Comandante 4) | «Offri agli alleati» | +1 di circostanza a CA e Riflessi | imbracciato, **solo per offrire** | 1 round |
| Scudi dello Spirito (Campione) | «Offri agli alleati» | CA +1 di stato, promemoria dei danni spirituali | alzato | 1 round |
| Sicurezza (Campione 4) | «Offri agli alleati» | come sopra | nessuno | 1 minuto |
| Sicurezza Superiore (Campione 8) | «Offri agli alleati» | CA di circostanza = bonus dello scudo | alzato | 1 minuto |
| Beneficio paragone dello Scudo (Taumaturgo 17) | da sola, come un'aura (si può sospendere) | CA = bonus dello scudo; spunta sui TS, di stato, contro la magia | alzato | finché lo scudo è alzato |

5. **Durata in round di tutte le offerte** (difetto trovato col punto 4): calavano alla **fine** del turno di chi offre, ora all'**inizio**. Player Core, «Durations»: «If a spell's duration is given in rounds, the number of rounds remaining decreases by 1 at the start of each of the spellcaster's turns, ending when the duration reaches 0». Prima, in iniziativa, Inno Coraggioso (1 round) spariva dal ricevente prima dei turni nemici.
   - Controllate tutte le voci con una durata (1, 10 e 100 round; Composizione Persistente 3 e 4): un test le scorre una per una. Nessuna chiede «fino alla fine del turno»; gli effetti Foundry di quelle in libreria scadono a inizio turno, tranne Zealous Conviction (10 minuti, `turn-end`: a quella durata la differenza è di un turno e seguo la regola generale).
   - Le due voci con «fine del turno» nel testo (giunzione d'aura dell'Aria, Warden's Boon) non hanno una durata in round: restano come prima.
   - Combattimento finito (il GM azzera l'iniziativa): le offerte a cui resta un solo round cadono, perché chi offre non avrà un altro inizio turno; quelle in minuti restano.

6. **Le durate in round sulla propria scheda** (su richiesta del coordinatore) calano all'inizio del turno, non più alla fine. Censimento:

| Cosa | Chi lo crea | Durata nel testo / Foundry `expiry` | Cala |
| --- | --- | --- | --- |
| Calcolare le Minacce (Psichico) | `psychicActions` | «until the beginning of your next turn», `turn-start` | inizio |
| Current Spell (Druido) | `druidGaps` | «until the start of your next turn», `turn-start` | inizio |
| Inertial Barrier (amp) | `psychicAmps` | «until the start of your next turn», `turn-start` | inizio |
| Mental Balm (amp) | `psychicAmps` | 1 minuto, `turn-start` | inizio |
| Individuazione del Magico (amp, 3 round) | `psychicAmps` | nessun effetto Foundry; Dark Archive «for 3 rounds» | inizio |
| Finale Furioso (Barbaro) | `barbarianFeatEffects` | vale per il solo Colpo; in Foundry senza durata | **fine** (`expiry: 'turn-end'`) |
| Bonus messi a mano (preimpostati, personalizzati) | `BuffBrowser` | «Durata (round)» | inizio, vedi Decisioni 13 |
| Effetti ricevuti da un alleato (`activeEffects`) | `allyEffects` | come l'offerta, con un round di margine | inizio |
| Composizioni (`tickCompositions`) | **nessuno**: nell'app non si creano | n.a. | inizio |

   - Restano alla fine del turno: condizioni, furia, panache, mutageni, forme, Psiche scatenata, Sfruttare Vulnerabilità, evocazioni, interruttori d'arma «fino a fine turno».
   - **Correzione a quanto avevo scritto:** il Bardo non perdeva il proprio Inno a fine turno. Il suo Inno è l'effetto di libreria acceso a mano, che non aveva contatore e non finiva mai: corretto al punto 7.

7. **Composizioni accese dalla libreria** («+Bonus → Effetti»): Inno Coraggioso e le sei varianti di Gesta Eroiche partono con **1 round**, calano all'inizio del turno, e la carta dice «1 round rimasto». Con Composizione Persistente l'Inno si alza da lì con «−/+» fino a 4. Sono gli effetti di libreria di un incantesimo di composizione con durata in round (scelti dai dati, elenco fissato da un test); Loremaster's Etude non ha durata.

## File e comportamento

Punto 6, file: `turnEffects.ts`, `types/character.ts` (`Buff.expiry`, `Buff.ownTurnEnded`), `barbarianFeatEffects.ts`, `i18n` (suggerimento di Finale Furioso: «fino alla fine del turno»), `MAPPA-APP`.


- `effect-library.json`: 4 voci nuove (472 in tutto dopo l'unione con la base cad54a4fd). `errataSystem.ts`: regole di Blasonare l'Energia e dei tre scudi magici.
- `emblazonShield.ts`: tiri salvezza e righe dello scudo; ora anche Rinforziatore (scudo vero e scudi magici) e Scudo Difesa Magica.
- `effectDescribe.ts`: testo di Blasonare l'Energia sullo scudo; Durezza, PF e danni degli scudi magici al rango scelto.
- `featSupplementRules.ts`: tolte le regole del talento Blasonare l'Energia.
- `effectLibrary.ts`, `EffectLibraryPicker.tsx`, `GMEffectApplyPopover.tsx`: la domanda del livello dice «Livello del Chierico» (`levelLabelKey`) invece di «Livello del Cineticista».
- `effectPickerRank.ts`: per chi conosce Scudo o Scudo di Vetro il rango parte da metà livello.
- `i18n/it.ts`, `en.ts`; `docs/MAPPA-APP.md` (§2.5).
- Audit: `loader.fidelity` e `ruleCoverage` sanno chi legge le regole nuove (`isShieldReaderRule`, `isShieldSpellRawPath`); `ruleFields.known.ts`: `adjustName` 480 → 483 (le tre scelte di Blasonare l'Energia, campo di sola presentazione). Senza, tre audit di `test:guardie` erano rossi.

Punto 4, file: `allyBuffCatalog.ts` (7 voci, 76 in tutto), `allyOffers.ts` (`requiresShield`, `rankFrom: 'shield-bonus'`, `grantedByParagon`, `dropAllyOffersWithoutShield`), `characterRecalculator.ts` (la chiama), `MyAllyOffersSection.tsx` («Bonus dello scudo +N», niente scelta del rango), `i18n`, fixture SC4-SC7, `MAPPA-APP` §2.5.

Frasi implementate:
- Difesa a Tappeto: «Until the start of your next turn or until you no longer have your shield raised, each ally that ends their turn adjacent to you gains the benefits of your raised shield».
- Scudo dalle Frecce: «Your adjacent ally gains a +4 circumstance bonus to AC against the triggering attack».
- Recupero Schermato: «they gain a +1 circumstance bonus to AC and Reflex saves…».
- Scudi dello Spirito: «the shields grant them a +1 status bonus to AC, and each time an enemy makes an attack against the ally, the enemy takes 1d4 spirit damage».
- Sicurezza: «even while the ally isn't in your champion's aura and even if your shield isn't raised»; Superiore: «if your shield is raised, the ally with the companion shield gets the same bonus to AC your shield grants».
- Beneficio paragone: «the circumstance bonuses from your shield (both to AC and to saves against spells and other magic effects) also apply to all your allies within 15 feet».
- Blasonare l'Energia (talento, Player Core): «The wielder gains the shield's circumstance bonus to saving throws against that damage type and can use Shield Block against damage of that type. The shield also gains resistance to that damage type equal to half your level if you have a domain spell with a trait matching that type» / «The weapon deals an extra 1d4 damage of that type. Increase this extra damage to 1d6…».
- Rinforziatore Scintillante: «damage you take from a spell or other magical effect while you're in Arcane Cascade can trigger your Shield Block reaction… increase your shield's Hardness by an amount equal to the resistance you have from Arcane Cascade… whether you're using an actual shield, the shield spell, or something else that works like a shield».
- Scudo Difesa Magica (GM Core): «you can Shield Block spells that target you if you have that action».
- Scudo: «counts as using the Raise a Shield action, giving you a +1 circumstance bonus to AC… The shield has Hardness 5… Heightened (+2) … Hardness increases by 5».
- Scudo di Vetro: Durezza 2, al 3° 4, al 5° 7, al 7° 10, al 9° 12; schegge 1d4, 3d4, 4d4, 5d4, 6d4.
- Scudo di Fuoco: «grants you cold resistance 5… You can Raise a Shield with the fire shield… Hardness 10… 40 HP… 2d6 fire damage. Heightened (+2) The cold resistance increases by 5, the HP increase by 10, and the fire damage increases by 1d6».

Regole: scudo rotto, Player Core «Broken» («nor does it grant bonuses»), come nella #699. Bonus di circostanza: non si sommano (Scudo + scudo alzato = il più alto, con test).

Altri lettori controllati: riquadro dello scudo e carta dell'effetto (`DefensePanel` e `ActiveConditions`: sul telefono sono nella linguetta Difesa di `MobileCharacterSheet`; la stampa non mostra le righe del Blocco, nemmeno prima), Durezza mostrata (invariata), Colpi (nessun 1d4 da uno scudo blasonato, Shield Bash compreso), suggerimenti del selettore, effetto applicato dal GM, interruttori salvati vecchi (inerti).

## Altri effetti di Foundry su scudi e Blocco

Cercati in feat/equipment/spell/other/bestiary-effects per nome (shield, block, emblazon, buckler, bulwark) e per testo.

| Effetti non aggiunti | Motivo |
| --- | --- |
| Raise a Shield, Everstand Stance, Lion's Shield (morso), Selfish Shield, Shield of Faith, Shield of the Unified Legion, Spellguard Shield | la scheda li applica già (comando, modulo, regole dell'oggetto, spunta o offerta agli alleati) |
| Blanket Defense, Paragon Benefit (Shield), Shields of the Spirit (e Security), Shield from Arrows, Shielded Recovery | bonus per un alleato: non in libreria, **ora tra le offerte agli alleati** (punto 4) |
| Living Shield | capacità di un mostro (arconte), non di un personaggio |
| Channeling Block, Fortify Shield, Swift Block Cabochon, Elemental Bulwark, Terrain Shield, Shielding Wing, Spined Shield (aculei) | valgono per un solo colpo o Blocco, che l'app non calcola (i PF dello scudo si tolgono a mano) |
| Buckler Dance, Cenotaph Stance, Paragon's Guard | «scudo sempre alzato»: il comando «Alza lo Scudo» resta acceso finché non lo abbassi |
| Shield Ally | versione pre-Remaster (oggi Scudo Benedetto, già gestito) |
| Shield (Amped) | strati e Durezza moltiplicata dello Psichico: lavoro a sé |
| Shield the Faithful, Shielding Wave, Shielding Formation, Tidal Shield, Prismatic Shield, Shield Your Eyes, Body Shield, Living Shields, Shields Up, Thesis Shield, Impersonated Ability | non toccano scudo né Blocco (il nome è solo un'immagine) o sono capacità di mostri |
| Bracers of Devotion, Precious Metals | oggetto o incantesimo con scelte proprie (benedizione, materiale), non effetti dello scudo in sé |
| Shield Immunity | promemoria dei 10 minuti: è scritto nella carta di Scudo e Scudo di Vetro |

## Decisioni

1. **Una sola strada per Blasonare l'Energia** (l'effetto di libreria, come Antimagia e Armamento), tolti gli interruttori del talento. Motivi: con tutti e due il Chierico avrebbe avuto 1d4 e righe doppi; gli interruttori davano l'1d4 a **tutti** i Colpi, la regola solo all'arma emblemata. **Si vede al tavolo:** una scheda salvata con un interruttore acceso perde quel bonus finché non si accende l'effetto.
2. La resistenza dello scudo usa il livello del Chierico: della scheda per chi ha il talento, chiesto nel selettore a un alleato.
3. Il dominio si chiede anche per lo scudo (Foundry lo chiede solo per l'arma), perché la resistenza dipende da quello.
4. La riga del Rinforziatore c'è anche a scudo abbassato, come quella dell'Antimagia: il Blocco richiede comunque lo scudo alzato.
5. Scudo di Fuoco: il +1 alla CA è una spunta della CA («Scudo di Fuoco alzato»), perché lanciarlo non lo alza.
6. Scudo, Scudo di Vetro e Scudo di Fuoco: Durezza e PF sono testo sulla carta dell'effetto, non uno scudo in inventario.

7. Bonus per un alleato come **offerte**, non in libreria: chi li concede non è alleato di se stesso, e in libreria l'effetto sarebbe suggerito proprio a lui.
8. «Fino all'inizio del tuo prossimo turno» = **1 round**, con la scadenza corretta del punto 5 (la durata 2 usata nella prima versione è tolta).
9. Lo scudo che viene meno (abbassato, tolto, rotto) **cancella** le offerte «fino al prossimo turno» e Scudo dalle Frecce: rialzandolo vanno offerte di nuovo. **Sicurezza Superiore** (1 minuto, «if your shield is raised») e il beneficio paragone invece si fermano e tornano da soli; il conto di Sicurezza Superiore va avanti. In tutti i casi il ricevente accetta di nuovo. **Recupero Schermato** fa eccezione (revisione, B1): lo scudo serve solo quando si usa Medicina da Battaglia, poi riporlo o romperlo non toglie nulla; la perdita dell'adiacenza la segna il ricevente togliendo l'effetto.
10. Beneficio paragone: ai TS bonus **di stato**. Il testo del paragone dice «circumstance bonuses from your shield (both to AC and to saves…)», ma il bonus ai TS che estende è quello dell'adepto, che il manuale (Battlecry!) dà come «status bonus»; così anche l'effetto Foundry e l'app. Vale anche per un Taumaturgo da seconda classe (Dual Class).
11. «Un alleato» (Frecce, Recupero, Sicurezza): l'offerta la vedono tutti, la accetta chi è stato scelto. Sicurezza Superiore si può offrire anche senza aver offerto Sicurezza (l'app non lega le due).
12. Il Blocco con lo Scudo per l'alleato resta una reazione di chi concede: nessun comando nuovo.
13. La scheda non sa chi ha lanciato un bonus messo a mano. Perciò un bonus comincia a calare solo **dopo aver visto la fine di un tuo turno**: messo nel tuo turno, resta per i turni nemici e finisce al tuo inizio turno; messo da un alleato che agisce prima di te, vale per tutto il tuo turno. I tuoi turni coperti sono sempre quelli giusti; in questo secondo caso il bonus resta in più solo **fuori** dal tuo turno (reazioni, tiri salvezza), fino al tuo inizio turno seguente. Le schede salvate seguono la stessa regola.
14. A combattimento finito cadono anche i bonus e le composizioni proprie con un solo round rimasto.
15. Contatore **sull'effetto di libreria** (`activeEffects.roundsRemaining`), non in `activeCompositions`: l'effetto è la sola strada che applica il bonus, e campo, scadenza e salvataggio c'erano già.
16. Composizione Persistente dà **3 o 4 round** (1 se la prova fallisce), non «mantenuta»: seguo il testo, non la formulazione della richiesta. Il tiro di Intrattenere non lo fa l'app: il giocatore alza i round sulla carta. Chi conosce l'Inno ha «−/+» solo col talento; chi non lo conosce (lo riceve da un Bardo fuori dalle offerte) può arrivare a 4. Gesta Eroiche resta a 1: Fortissimo e Persistente chiedono entrambi l'azione successiva.
17. Il contatore lo ha **chiunque** accenda la composizione a mano, non solo chi la lancia, con la regola della decisione 13 (chi la accende prima del proprio turno la tiene per tutto il turno). Riaccenderla rinnova la carta invece di aggiungerne una.
18. Doni del GM e offerte accettate restano come prima (il contatore lo mette solo l'accensione dalla libreria della scheda). Gli effetti già accesi su schede salvate restano senza contatore: si tolgono a mano.
19. Preimpostati: 1 minuto = 10 round, 10 minuti = 100 round (il contatore in round c'è già). Armatura Mistica non ha round: nuovo valore `expiry: 'daily'`, che il riposo lungo toglie. I bonus già salvati tengono la durata di prima.
20. La voce di Bless si chiamava «Benedizione» (che è Benediction): ora «Benedire», e «Armatura Mistica» maiuscola.

Nessun termine italiano nuovo di gioco; etichette nuove: «Livello del Chierico», «Incantesimo di dominio di quel tipo», «Scudo di Fuoco alzato», «Bonus dello scudo +N», «Contro l'attacco a distanza che ha innescato la reazione».

## Comandi eseguiti

- `npm run generate:pf2e-data`: 471 effetti.
- Test dell'area (108 file: libreria, situazionali, scudo, Magus, Difesa, selettore): 2980 verdi, 1 saltato, 1 rosso (il conteggio dei suggerimenti, poi aggiornato: 12/12).
- `emblazonShield.test.ts` (26) e `spellShieldEffects.test.ts`: verdi. `qaFixtures.test.ts` intero: verde.
- `importCycles`, `chunkCycles`: verdi. Audit `loader.fidelity`, `ruleCoverage`, `ruleFields` (117): verdi.
- Guardie toccate da stringhe ed effetti nuovi (12 file: libreria, parità, glossario, scansioni italiane, interruttori situazionali): 125 verdi.
- `npx eslint` sui file toccati: 0 errori (1 avviso già presente, `errataSystem.ts:628`).
- Punto 4: `allyShieldOffers.test.ts`, catalogo e offerte agli alleati, `turnEffects`, ricalcolo (28 file, 444 test: 3 rossi di conteggio, poi aggiornati), `qaFixtures`, `strikeDamage` (istantanea: solo aggiunte), `importCycles`, `chunkCycles`, `gameDataModuleScan` (config isolata), stringhe e nomi (14 file, 168 test): verdi. Alla fine, tutti i test che leggono il catalogo, le offerte, le etichette delle spunte (110 file, 2203 test) o il cambio di turno (altri 17 file, 234 test): verdi. `eslint` sui file toccati: 0 errori.
- Punto 6: test del cambio di turno, offerte, furia, evocazioni, forme, interruttori (12 file, 233 test) e dei creatori di bonus (12 file, 164 test): verdi.
- Punto 7: composizioni, carta, cambio turno, parità, cicli (10 file, 101 test) e scheda desktop/telefono, effetti di libreria, offerte (21 file, 480 test): verdi; `eslint` sui file toccati 0 errori.
- Punto 8: preimpostati, riposo, carte, cambio turno, parità, cicli (15 file, 279 test) verdi; `eslint` 0 errori (1 avviso che c'era già in `BuffBrowser.tsx`).
- Al via del coordinatore, base unita: `tsc -b` aveva 2 errori di tipo (la carta e il test dei preimpostati), corretti, poi 0 errori.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE (59 file; tsc 0, eslint 0 su 45 file, fixture QA, 35 file di test dei file cambiati). La prima corsa era rossa solo per la sezione «Misure CSS» mancante. «area» saltata (manca `--allow`).
- test:guardie (senza `--skip-audit`): tutto verde in 445 s (principale 93 file, 5265 test e 31 saltati; audit 13 file, 185 test; isolati 3 file, 14 test).

## Checklist

Punti 1-3; il punto 4 è sotto.

1. Test rosso prima del fix: sì (14 rossi per i punti 1 e 2, 9 per il 3).
2. Stringhe nelle due lingue: sì.
3. Nomi inglesi o slug in italiano: no (spunte col nome del catalogo).
4. Slug e `_id`: n.a., l'effetto è nella libreria per `_id`; i talenti si riconoscono per nome della fonte come gli altri effetti.
5. Livello: Chierico sotto l'8° niente, risalendo torna; soglie 7° e 15° del Rinforziatore.
6. Righe inerti nel pannello situazionale: tolti 11 interruttori; di nuovo c'è solo la spunta dello Scudo di Fuoco alzato.
7. Dati calcolati non salvati: sì.
8. Desktop e mobile: stesso componente; **non verificato** nel browser.
9. Doppia applicazione: tolta la seconda strada dell'Energia; bonus di circostanza non sommati (test).
10. Report = codice: sì.
11. Regole e casi limite: description complete; scudo abbassato, rotto, non imbracciato, scelta sull'arma, ranghi.
12. Advisor: consultato prima di scrivere e prima della PR.
13. Estensione ad altri oggetti: una riga per ognuno nella tabella e nelle frasi sopra.
14. Test dell'area: sì.
15. Tutte le strade dello stesso dato: tiro salvezza, riquadro, carta e anteprima dell'effetto, Colpo, CA.
16. Collisioni e doppioni: due emblemi dello stesso tipo danno una riga sola, con la resistenza più alta.

Punto 4 (voci diverse da sopra): 1 test rossi prima, sì; 2 stringhe nelle due lingue, sì; 3 nomi italiani dalle traduzioni, portate in metri; 4 talenti riconosciuti per **slug e `_id`** (le fixture usano i talenti veri); 5 sotto il livello del talento l'offerta non c'è (13 contro 14, 16 contro 17); 6 nessuna riga inerte: Frecce e TS del paragone sono spunte vere; 8 stesso componente sul telefono, non verificato; 9 bonus di circostanza e di stato non sommati (test); 11 description complete, scudo abbassato, rotto, tolto, turno di chi offre; 13 «Living Shield» è di un mostro; 15 strade dello stesso dato: modulo, elenco delle offerte, carta del ricevente, CA, TS; 16 le chiavi del catalogo sono nuove e uniche.

Punti 5-7: 1 test rossi prima, sì (vedi sotto); 2 stringhe nelle due lingue, sì (suggerimento di Finale Furioso, tre chiavi della carta); 3 «Composizione Persistente» dalle traduzioni; 4 il talento si riconosce per slug e `_id` (`lingeringComposition.ts`); 5 sotto il livello del talento niente «−/+»; 7 `ownTurnEnded` salvato e riletto (test); 8 stesso componente sul telefono, non verificato; 9 effetto acceso e spunta del Bardo sui Colpi non si sommano (test); 11 description e manuale per ogni durata; 15 strade dello stesso dato: libreria, carta, scadenza, azzeramento, offerte, doni del GM; 16 una composizione riaccesa non fa due carte.

**Unione con la base** (`lavoro/migliorie-6` 1973dde7c, con #702, #704, #705): conflitti in `turnEffects.ts`, `useTurnEffects.ts` e `MAPPA-APP.md`, risolti come in `revisione-703.md`. `applyCombatResetEffects` tiene `clearRageTempHpLock` della #702 più le tre scadenze a un round di questa PR; a fine turno `tickBuffsAtTurnEnd`, `markActiveEffects`, poi `tickRageTempHpLock` prima di `tickRage`. Dopo l'unione: turni, offerte, Furia, composizioni, preimpostati e scheda verdi (15 file / 189 test e 13 file / 260 test).

## Test visti rossi prima del fix

- Punto 8 (voci preimpostate di «+Bonus», fuori lista del revisore): `buffPresets.test.ts` 6 rossi (4 durate, 2 nomi).

- `emblazonShield.test.ts` › i test di «Emblazon Energy: a library effect…», di «Sparkling Targe: Shield Block against magic» e di «Spellguard Shield» (14 rossi).
- `spellShieldEffects.test.ts` › tutti e 9.
- `clericSupplement.test.ts` › Emblazon Energy: riscritto sulla nuova strada (prima chiedeva gli interruttori).
- `allyShieldOffers.test.ts`: 10 rossi prima delle voci; poi altri 4 (bonus perso a fine turno, offerta che tornava rialzando lo scudo, offerta rimasta con lo scudo rotto, scudo torre al riparo a +2 invece di +4).
- Punto 5: 4 rossi (Inno Coraggioso perso alla fine del turno di chi offre, conto di 3 round, scorrimento di tutte le voci, bonus di scudo ancora presente all'inizio del turno dopo), poi 1 (offerta da 1 round rimasta dopo il combattimento).
- Punto 6: 8 rossi (bonus da 1 round perso a fine turno o all'inizio sbagliato, effetto ricevuto, composizioni, combattimento finito, Finale Furioso senza `expiry`), poi 1 (iniziativa azzerata contata come fine turno).
- Revisione B1: 1 rosso (Recupero Schermato cancellato togliendo o rompendo lo scudo).
- Punto 7: `compositionDuration.test.ts` 10 rossi contro un modulo vuoto, poi 1 (nomi degli incantesimi posseduti in minuscolo).

## Test cambiati (anche della #699)

La regola resta la stessa; cambia la strada (effetto di libreria invece degli interruttori del talento).

| Test di prima | Ora | Frase di regola |
| --- | --- | --- |
| `emblazonShield.test.ts` › «Emblazon Energy resistance: of the shield, not of the character» | «with a matching domain spell the shield (not the character) resists half the cleric's level» | «The shield also gains resistance to that damage type equal to half your level if you have a domain spell…» |
| stesso file › «the shield switches are in the panel while a shield is held» (cinque interruttori) | «no switch of the feat is left in the situational panel» | Decisione 1: una sola strada |
| stesso file › «+2 circumstance to the saves against that damage type» e «the text asks no raised shield» (con interruttore) | stessi casi con l'effetto di libreria | «The wielder gains the shield's circumstance bonus to saving throws against that damage type» (nessuno scudo alzato) |
| `clericSupplement.test.ts` › 1d4/1d6 dagli interruttori su tutti i Colpi | nessun dado di default; il dado è sul Colpo dell'arma scelta (`emblazonShield.test.ts`) | «The weapon deals an extra 1d4 damage of that type» |
| `effectSuggestions.test.ts` › conteggio dei suggerimenti | `spell 170, item 170, feat 105` | 4 voci nuove in libreria |
| `allyBuffCatalog.test.ts` › 69 voci; aure = concessione nota | 76 voci; anche `grantedByParagon` | punto 4 |
| `allyBuffCatalogL7b.test.ts` › elenco delle voci scritte a mano senza concessione | esclude le 6 offerte di scudo (provate in `allyShieldOffers.test.ts`) | punto 4 |
| `allyOffersManual.test.ts` › «rounds: 3 -> dopo 3 tickTurnEffects sparisce» | cala a 3 **inizi** turno di chi offre; la fine turno non tocca le offerte | «decreases by 1 at the start of each of the spellcaster's turns» |
| `turnEffects.test.ts` › «expires a 1-round buff…» | «counts a 1-round buff down at the next turn start…»: fine turno e poi inizio | la stessa |
| `turnEffects.test.ts` › «timed compositions count down in rounds» | la fine turno non le tocca, l'inizio sì | la stessa |
| `allyEffects.test.ts` › «roundsRemaining e tickTurnEffects» (3 casi) | stessi casi con l'inizio turno | la stessa |
| `barbarianFeatEffects.test.ts` › Finale Furioso | in più: cade a fine turno | vale per il Colpo di quell'azione |
| `allyShieldOffers.test.ts` › «an offer that only needs a held shield… goes with a broken one» (di questa PR) | tolto: sostituito da «the shield is needed only when you use it…» (revisione, B1) | «When you use Battle Medicine on an ally while wielding a shield… lasts until the start of your next turn or until they are no longer adjacent to you» |

## Righe di QA della #699 superate

In `fix-blasonare-scudo.md`, «Da ricontrollare nel browser», scheda K, **tre righe** usano gli interruttori «Blasonare l'Energia (scudo)», che non esistono più. Queste le sostituiscono (a 1440 e 375, IT ed EN); le altre righe di quel report restano valide.

| Riga della #699 | Ricetta nuova | Atteso |
| --- | --- | --- |
| S1. Interruttore «fuoco» nel pannello situazionale, TS a scudo alzato e abbassato | `SC1-chierico-blasonare-L12`: aprire il pannello situazionale; poi «+Bonus → Effetti» → «Blasonare l'Energia» (suggerito), Scudo d'Acciaio, Fuoco, Sì → Attiva; tirare un TS sui Riflessi a scudo abbassato, poi «Alza lo Scudo» e ritirare | nel pannello nessuna voce «Blasonare l'Energia»; spunta «Blasonare l'Energia» +2 di circostanza «Danni da fuoco» in tutti e due i tiri; nel riquadro dello scudo «Blocco con lo Scudo anche contro questo tipo di danno: Fuoco (Blasonare l'Energia)» e «Resistenza dello scudo: Fuoco 6…» |
| S2. Antimagia ed Energia fuoco, scudo alzato, −5 e −5 (20 → 10, rotto) | ricetta 12 qui sotto | come scritto nella 12 |
| S3. «freddo» col dominio al livello 14 | `SC2-guerriero-alleato-scudo-L5`: «+Bonus → Effetti» → «Blasonare l'Energia», Scudo d'Acciaio, Freddo, Sì, «Livello del Chierico» 14 → Attiva; riquadro dello scudo e resistenze | «Resistenza dello scudo: Freddo 7…»; nessuna resistenza al freddo tra quelle del personaggio; a 375 la riga va a capo senza scorrimento orizzontale |

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; una regola in `desktop.css`, accanto a quella di `.preset-details`, ristretta con `:not(.effect-library-row)` perché le righe del selettore degli effetti usano la stessa classe.
- Elementi toccati: `.buff-preset-card:not(.effect-library-row) .preset-details` (`flex-wrap: wrap`; «+Bonus» → «Preimpostazioni»).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .preset-details delle voci preimpostate | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Da guardare nel QA: ricetta 36.

## Da ricontrollare nel browser

Fixture nuove in `scripts/qa/fixtures`. Tutte a 1440 e 375, in italiano e in inglese. Lo scudo parte abbassato.

| # | Fixture e passi | Atteso |
| --- | --- | --- |
| 1 | `SC2-guerriero-alleato-scudo-L5` → «+Bonus → Effetti», cercare «Blasonare l'Energia» | chiede «Arma o scudo», «Tipo di danno» (Acido, Freddo, Elettricità, Fuoco, Sonoro), «Incantesimo di dominio di quel tipo» (No, Sì), «Livello del Chierico» (8-20) |
| 2 | stessa: Scudo d'Acciaio, Fuoco, Sì, livello 12 → Attiva; riquadro dello scudo | carta «Sullo scudo: Scudo d'Acciaio (il suo bonus anche ai tiri salvezza contro i danni da fuoco; resistenza dello scudo 6)»; righe «Blocco con lo Scudo anche contro questo tipo di danno: Fuoco (Blasonare l'Energia)» e «Resistenza dello scudo: Fuoco 6…»; a 375 vanno a capo senza scorrimento orizzontale; nessuna resistenza nuova del personaggio |
| 3 | stessa: tirare un TS sui Riflessi | spunta «Blasonare l'Energia» +2 di circostanza, «Danni da fuoco»; c'è a scudo alzato e abbassato |
| 4 | stessa: togliere l'effetto, rifarlo su Spada Lunga, Freddo, No | Colpo della Spada Lunga con 1d8 + 4 e in più 1d4 da freddo; Pugno e Colpo di Scudo invariati (1d4 + 4); nessuna riga nel riquadro dello scudo |
| 5 | stessa: imbracciare «Scudo Difesa Magica» | riga «Blocco con lo Scudo anche contro gli incantesimi che ti bersagliano (Scudo Difesa Magica)»; con i PF a 12 o meno la riga sparisce |
| 6 | `SC1-chierico-blasonare-L12` → effetto «Blasonare l'Energia» (suggerito) | al posto del menu del livello: «Livello del Chierico: Il numero segue il livello della scheda (12)»; pannello situazionale senza voci «Blasonare l'Energia» |
| 7 | stessa: effetto «Scudo» (suggerito) | il rango parte da 6; carta «…Durezza 15…»; CA da 28 a 29; con «Alza lo Scudo» la CA è 30 (non 31) |
| 8 | stessa: «Scudo di Vetro», rango 5 | carta «…Durezza 7… 4d4 danni perforanti… tiro salvezza base su Riflessi…»; CA 29 |
| 9 | `SC3-magus-scintillante-L7` → pannello situazionale, accendere «Cascata Arcana»; riquadro dello scudo | riga «…con Durezza 7 (Rinforziatore Scintillante in Cascata Arcana)»; spenta la posizione, sparisce |
| 10 | stessa, in Cascata, scudo abbassato: effetto «Scudo» rango 4; tirare un TS sulla Volontà | CA da 22 a 23; carta con «Durezza 10» e «In Cascata Arcana: Durezza 12…»; spunta «Scudo» +1 «Contro un incantesimo o un effetto magico» |
| 11 | stessa: togliere «Scudo», effetto «Scudo di Fuoco» rango 4 | resistenza al freddo 5; carta «Durezza 10 … 40 PF … 2d6»; CA 22, con la spunta della CA «Scudo di Fuoco alzato» diventa 23 |
| 12 | `SC1`: «Blasonare l'Antimagia» e «Blasonare l'Energia» (Fuoco, Sì) sullo Scudo d'Acciaio, «Alza lo Scudo», poi −5 e −5 sui PF dello scudo (20 → 10, rotto) | CA da 30 a 28; nessuna spunta di Blasonare sul TS; nessuna riga nel riquadro dello scudo. Con «+5» tornano le righe e la spunta dell'Energia; quella dell'Antimagia dopo «Alza lo Scudo» |

### Offerte agli alleati (punto 4)

In una sessione con due schede giocatore: il concedente (SC4-SC7) e il ricevente `SC2-guerriero-alleato-scudo-L5` (CA 20, scudo abbassato). Concedente: pannello situazionale → «Le mie offerte» → «Offri agli alleati» → «Cosa offrire» → «Offri». Ricevente: pannello situazionale → «Dagli alleati» → spuntare l'offerta. A 1440 e 375, IT ed EN. Prima di ogni riga il ricevente non ha altri effetti.

| # | Fixture e passi | Atteso |
| --- | --- | --- |
| 13 | SC4, scudo abbassato; poi «Alza lo Scudo» | prima, né «Difesa a Tappeto» né «Scudo dalle Frecce» tra le cose da offrire (la sezione può mancare); dopo ci sono tutte e due |
| 14 | SC4 alzato: offrire «Difesa a Tappeto» | nel modulo «Bonus dello scudo +2», nessuna scelta del rango; in elenco «Difesa a Tappeto · Bonus dello scudo +2 · 1 round rimasto». Ricevente: «Difesa a Tappeto — da Guardiano Difesa a Tappeto QA L14 (alleati che finiscono il turno adiacenti, a scudo alzato)», sotto «+2 Circostanza Classe armatura (CA)»; spuntata, CA 22; con «Alza lo Scudo» anche sul ricevente resta 22 |
| 15 | dopo la 14, il concedente abbassa lo scudo e poi lo rialza | l'offerta sparisce da «Le mie offerte» e l'effetto dal ricevente (CA 20); rialzando non torna |
| 16 | SC4 alzato: offrire «Scudo dalle Frecce»; il ricevente accetta | CA 20; spunta della CA «Contro l'attacco a distanza che ha innescato la reazione» +4 → 24 |
| 17 | SC5, scudo abbassato, in sessione con iniziativa: nel proprio turno offrire «Recupero Schermato»; il ricevente accetta; il concedente toglie lo scudo; il GM passa il turno fino a tornare a SC5 | CA 21 e Riflessi +1 (Volontà invariata); tolto lo scudo l'offerta resta e il ricevente tiene CA 21 (senza scudo «Recupero Schermato» non è più tra le cose da offrire); appena ricomincia il turno di SC5 l'offerta sparisce e il ricevente torna a CA 20 |
| 18 | SC6, scudo abbassato: «Offri agli alleati», offrire «Sicurezza»; il ricevente accetta | tra le cose da offrire c'è «Sicurezza», non «Scudi dello Spirito» né «Sicurezza Superiore»; «Durata: 1 minuto»; CA 21; sulla carta «+1 Stato Classe armatura (CA)» e il promemoria dei danni spirituali (1d4) |
| 19 | SC6, «Alza lo Scudo»: offrire anche «Scudi dello Spirito» e «Sicurezza Superiore»; il ricevente accetta tutto; poi il concedente abbassa lo scudo e lo rialza | CA 23 (i due +1 di stato non si sommano, più +2 di circostanza); abbassato, resta solo Sicurezza e CA 21; rialzato, in «Le mie offerte» torna «Sicurezza Superiore» (non «Scudi dello Spirito») e il ricevente la ritrova tra quelle da spuntare |
| 20 | SC7: «Alza lo Scudo», senza offrire niente; il ricevente accetta; tirare un TS sulla Volontà | «Le mie offerte» mostra l'aura «Beneficio Paragone (Scudo)» con «Sospendi aura»; CA 22; spunta +2 di stato «Contro un incantesimo o un effetto magico» |
| 21 | dopo la 20: «Sospendi aura»; riattivarla; poi abbassare lo scudo | in ognuno dei due casi di rimozione il ricevente torna a CA 20; riattivata o rialzato lo scudo, l'offerta torna tra quelle del ricevente |
| 22 | in sessione con iniziativa (SC4, un nemico, il ricevente): nel proprio turno SC4 alzato offre «Difesa a Tappeto», il ricevente accetta; il GM passa il turno fino a tornare a SC4 | durante i turni del nemico e del ricevente la CA resta 22 e l'offerta è in «Le mie offerte»; appena inizia il turno di SC4 l'offerta sparisce e il ricevente torna a CA 20 |
| 23 | stessa sessione, il Bardo `G-bardo-composizioni-L5` e il ricevente: nel proprio turno il Bardo offre «Inno Coraggioso», il ricevente accetta; il GM passa il turno fino a tornare al Bardo | in elenco «Inno Coraggioso · … · 1 round rimasto»; il ricevente tiene il +1 ai tiri per colpire durante il turno del nemico e lo perde appena inizia il turno del Bardo |
| 24 | in sessione con iniziativa, `SC6-campione-sicurezza-L8` offre «Sicurezza» (1 minuto) nel proprio turno; il GM passa il turno fino a tornare a SC6 | finito il turno di SC6 la durata resta «1 minuto rimasto»; appena SC6 ricomincia diventa «9 round rimasti» |
| 25 | come la 23, ma il GM azzera l'iniziativa prima che torni il turno del Bardo | «Inno Coraggioso» sparisce da «Le mie offerte» e il ricevente perde il +1; un'offerta in minuti (la 24) resterebbe |

### Durate sulla propria scheda (punto 6)

In sessione con iniziativa, una scheda giocatore (`SC2-guerriero-alleato-scudo-L5`) e un nemico. «+Bonus» (sul telefono «Aggiungi bonus personalizzato»). A 1440 e 375, IT ed EN.

| # | Fixture e passi | Atteso |
| --- | --- | --- |
| 26 | nel proprio turno, «Bonus personalizzato»: nome «Prova 1», +1 alla CA, durata 1 round; il GM passa il turno fino a tornare alla scheda | finito il proprio turno e durante quello del nemico il bonus c'è ancora (1 round); sparisce appena ricomincia il proprio turno |
| 27 | aggiungere «Prova 1» durante il turno del nemico (prima del proprio); il GM passa fino al proprio turno, poi avanti di un giro | c'è per tutto il proprio turno e anche dopo; sparisce all'inizio del proprio turno seguente |
| 28 | nel proprio turno aggiungere un personalizzato «Prova 3» di 3 round; tre giri di iniziativa | 3 dopo il proprio turno; 2 al primo inizio turno, 1 al secondo, sparisce al terzo |
| 29 | `FT7-barbaro-orso-animal-rage-L8`: nello slot del talento di classe di 2° livello (libero) scegliere «Finale Furioso»; in sessione, nel proprio turno entrare in Furia e premere «Finale Furioso»; chiudere il turno | il bonus ai danni sparisce alla fine del turno; il suggerimento del comando dice «fino alla fine del turno» |
| 30 | come la 26, ma il GM azzera l'iniziativa dopo il proprio turno | «Prova 1» sparisce; «Prova 3» aggiunta allo stesso modo resta |
| 31 | `G-bardo-composizioni-L5` in sessione con iniziativa: nel proprio turno «+Bonus → Effetti» → «Inno Coraggioso» → Attiva; il GM passa il turno fino a tornare al Bardo | carta «1 round rimasto», senza «−/+» e senza la riga «Durata»; il bonus c'è durante i turni nemici; la carta sparisce appena ricomincia il turno del Bardo |
| 32 | stessa scheda: attivare «Inno Coraggioso» due volte | resta una sola carta |
| 33 | `Q12-bardo-composizioni-L20` (ha «Composizione Persistente») in sessione con iniziativa: nel proprio turno attivare l'Inno, «+» due volte (3), poi tre giri di iniziativa | sotto il comando la riga «Composizione Persistente: 3 round, 4 con un successo critico»; «+» si ferma a 4; dopo il proprio turno 3, poi 2, 1, sparisce al terzo inizio turno; a 375 comando e riga non fanno scorrere la pagina in orizzontale |
| 34 | `SC2-guerriero-alleato-scudo-L5`: attivare l'Inno durante il turno del nemico; avanti fino al giro dopo | «1 round rimasto» con «−/+»; vale per tutto il proprio turno e sparisce all'inizio del proprio turno seguente |
| 35 | come la 31, ma il GM azzera l'iniziativa | la carta con 1 round sparisce |

### Voci preimpostate (punto 8)

`SC2-guerriero-alleato-scudo-L5`, «+Bonus» → «Preimpostazioni» (sul telefono «Aggiungi bonus personalizzato»). A 1440 e 375, IT ed EN.

| # | Fixture e passi | Atteso |
| --- | --- | --- |
| 36 | aprire l'elenco | «Benedire» 1 minuto, «Armatura Mistica» «Fino alle prossime preparazioni giornaliere», le due di «Eroismo» 10 minuti; nessuna voce esce dalla finestra |
| 37 | aggiungere «Armatura Mistica», «Benedire» ed «Eroismo (attacco)» | a 1440 la carta di Armatura Mistica dice «Durata: Fino alle prossime preparazioni giornaliere», senza «−/+»; Benedire 10 round, Eroismo 100 round. A 375 sotto il nome di Armatura Mistica c'è «Fino alle prossime preparazioni giornaliere», senza campo dei round (EN «Until your next daily preparations») |
| 38 | come la 37, poi «Riposo» (telefono «Riposo e recupero degli slot») → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)» | spariscono tutti e tre |

## Punto 8: voci preimpostate di «+Bonus»

Controllate le quattro voci sulle description: Benedire durava 3 round (è 1 minuto), Armatura Mistica 1 round (è fino alle prossime preparazioni giornaliere), le due di Eroismo 1 round (sono 10 minuti). Bonus e tipo erano giusti. Le voci stanno in `src/utils/buffPresets.ts`, confrontate coi dati da `buffPresets.test.ts` (durata, bonus, nome nelle due lingue); l'elenco, la carta desktop e la riga del telefono dicono la durata.

## Funzioni mancanti (da assegnare)

- **Inno di Raccolta, Canto della Forza e Tripla Velocità non hanno un effetto di libreria**: il Bardo può offrirli agli alleati ma non accenderli su di sé.
- Gli altri effetti di libreria con una durata (incantesimi e oggetti non di composizione) restano senza contatore.
- Un'offerta e la propria carta della stessa composizione hanno conti separati: chi offre l'Inno e lo vuole su di sé lo accende anche dalla libreria.

## Visto di passaggio

- Il riposo non tocca i bonus spenti dal telefono (`pausedBuffs`), nemmeno quelli a tempo: riaccesi dopo il riposo tornano. C'era già.
- I preimpostati hanno solo il bonus di rango base: Eroismo al 6°/9° e Armatura Mistica dal 4° si prendono da «Effetti».
- Le condizioni a tempo (`conditions.duration`) calano a fine turno come prima: non toccate.
- Furia, forme di battaglia, Forma Selvaggia, evocazioni, mutageni, Psiche scatenata, Sfruttare Vulnerabilità e panache sono ancora contati a fine turno: **non spostati e non controllati sulle regole** (molti sono durate in round o minuti).
- La stampa della scheda non riporta nessuna riga del Blocco.
- Altri effetti di trucchetti partono dal rango 1 nel selettore anche per chi li lancia a un rango più alto.

## Non verificato

- Browser (nessuna prova).
- Le offerte tra due schede vere in sessione (nei test: pubblicazione, validazione di rete, accettazione e riallineamento, senza Firebase).
- Il numero dei round sulla carta del ricevente (ha un margine di sicurezza in più, come le altre offerte).
- Chi offre con la scheda chiusa quando inizia il suo turno: il conto non cala (come prima per la fine del turno). Senza iniziativa di sessione le offerte non scadono da sole.
- Iniziativa azzerata durante il proprio turno al 1° round: corretto (`endedTurnKey` non la conta più come fine turno; prima il conto ripartiva dalla scheda di prima, rimetteva ciò che l'azzeramento aveva tolto e faceva saltare la prima fine turno del combattimento dopo). Provato sulla funzione, non in sessione.
- Senza l'iniziativa di sessione la carta di una composizione resta a «1 round rimasto», come le offerte: si toglie a mano.
- La frase lunga «Fino alle prossime preparazioni giornaliere» nell'elenco dei preimpostati e sulla riga del telefono a 375 (ricette 36-37).
- Effetto ricevuto con chi offre **offline** (scade dal margine di sicurezza): provato solo con i test.
- Calcolare le Minacce, Current Spell e gli amp nel browser: nessuna fixture ha quei talenti.
- Due Chierici sulla stessa scheda (un alleato che ha anche lui il talento): l'effetto segue il livello di chi lo riceve.
- «Una volta usato il Blocco l'incantesimo finisce»: lo toglie il giocatore.
- Rinforziatore Scintillante con lo scudo vero e lo Scudo di Fuoco insieme: due spunte, i bonus non si sommano nel tiro (non provato con un test).

## Lezioni

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` (istantanea del danno e `no` delle fixture QA nuove).
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` (la config isolata non accetta `--poolOptions.forks.maxForks=2`).
- Candidato hook: modifica a `effect-library.json` → promemoria di lanciare `effectSuggestions` e gli audit `loader.fidelity`, `ruleCoverage`, `ruleFields` (la lezione c'era già e l'ho saltata fino all'advisor).

## Advisor

2 consultazioni sui punti 1-3: la prima ha fatto rifare il censimento (lo script si fermava a metà) e decidere la strada unica per l'Energia; la seconda, prima della PR, ha fatto trovare i tre audit rossi e le parti del report da dire meglio (test della #699 cambiati, righe di QA superate, bonus per gli alleati mancanti). Punto 4: una sul disegno (dove va ogni effetto) una sulla durata (test sul turno di chi offre, offerta cancellata senza scudo, bonus calcolato come sulla scheda) e una dopo il primo push (Sicurezza Superiore in pausa, paragone in Dual Class, test non lanciati). La correzione della durata (punto 5) è su richiesta del coordinatore. Punto 6: due consultazioni (marcare la scadenza per bonus invece di spostare tutto; il contatore delle composizioni non è usato; bonus messi a mano).
