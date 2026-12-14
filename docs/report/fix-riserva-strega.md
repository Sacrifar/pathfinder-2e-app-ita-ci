# Riserva di Focalizzazione della Strega (fuori lista QA FL2)

## Esito
Fatti FL2 (Strega, qui sotto), FL3 (tradizione qi del Monaco) e FL6 (talento inattivo nel piano), in fondo. Branch `claude/fix-riserva-strega` da `origin/lavoro/migliorie-6` (b21625187): commit 0d8686126 e 3210f93b3 (FL2), 92c245527 (FL3), e8cd26719 (FL6), poi report, guardie e fixture; nel secondo giro i 3 rossi del Campione, gli incantesimi qi dall'archetipo (0d3fd1426) e la stampa. `check:delegato` verde. `test:guardie` (audit compresi) lanciato col via del coordinatore su ee56c2244: **tutto verde** in 495 s (85 + 12 + 3 file; 4981 test, 30 saltati). Dove sotto è scritto «non lanciato / aspetta il via», vale quest'esito.

**Causa:** `classExtraFocusPoints` ([focusCalculator.ts](../../src/utils/focusCalculator.ts)) non aveva il ramo della Strega: il massimo era sempre 1 punto di classe. Gli incantesimi (Lezioni, Risata Sguaiata) arrivavano già nella linguetta, ma nessuno li contava. `updateFocusPool`, `dormantMax` e `spentBeyondMax` erano corretti e non sono toccati.

**Regola:** Player Core, Strega, «Hex Spells» (testo circa a riga 14110 del .txt): la riserva tiene tanti punti quanti gli incantesimi di focalizzazione, mai più di 3. Player Core p. 298: contano solo quelli che costano un punto (i trucchetti di maleficio no). Description: Cackle «You learn the Cackle hex»; Basic / Greater / Major Lesson «You gain its associated hex».

## File e comportamento
- `src/utils/focusCalculator.ts`: Strega = 1 punto per ogni maleficio di focalizzazione di `getWitchSpells()` (Hex Spells, Cackle, hex delle Lezioni), tetto 3. Vale anche come seconda classe (Classe Doppia). Le schede salvate ferme a 1 si correggono al primo ricalcolo (1/1 → 2/2, 0/1 → 1/2).
- `src/utils/witchFocusPool.test.ts`: 24 test a tabella.
- `src/utils/__fixtures__/qaFixturesStrega.ts` (+ registro) e `scripts/qa/fixtures/STR1-strega-riserva-L12.json`: scheda per il QA.
- `scripts/qa/fixtures/Q14-strega-calderone-L20.json`: rigenerata, Riserva 1/1 → 2/2 (ha Cackle; la sua Basic Lesson non ha una lezione scelta).
- `docs/MAPPA-APP.md`: riga della Riserva.

Strade dei malefici controllate: Hex Spells (Marionetta del Patrono o Famiglio di Fase), Cackle, Lezione base / superiore / maggiore. Hex Master cita Cackle ma non lo concede. Il maleficio del patrono di 1° è un trucchetto: non conta.

Altri lettori controllati: `FocusSpellsTab` / `SpellRow` (desktop e mobile, visti nel browser), `witchHexes.ts` (legge `focusPool.max`), `secondaryClassSpellcasting` (Classe Doppia, nei test). Stampa e `RestModal` leggono lo stesso `focusPool`: non riaperti.

## Divergenze nelle altre classi (NON corrette, decide il coordinatore)
Trovate con una sonda temporanea (poi cancellata): massimo della riserva contro il numero di incantesimi di focalizzazione elencati.
1. **Convocatore**: Extend Boost, Unfetter Eidolon, Lifelink Surge, Eidolon's Wrath aggiungono l'incantesimo di legame ma la Riserva resta 1 (stesso difetto della Strega). Description di Extend Boost: «You learn the Extend Boost link spell».
2. **Druido** di un ordine diverso dal Selvaggio con il talento Untamed Form: 2 incantesimi, 1 punto (`pool: 'none'` in `archetypeSpellFeats.ts`, pensato per l'ordine Selvaggio). «You gain the Untamed Form order spell».
3. **Bardo** con Lingering Composition: 2 incantesimi, 1 punto. È voluto da `focusCalculator.test.ts` («non raddoppia il punto di classe»), ma la regola di p. 298 darebbe 2: serve una decisione, test non toccato.
4. **Archetipo Strega** (Guerriero con Witch Dedication + Basic Witchcraft → Cackle o Basic Lesson): nessun maleficio e nessuna Riserva. È una funzione mancante, non un conteggio sbagliato.
5. Minore: Monaco con Qi Spells senza incantesimo scelto ha già 1 punto.

Coerenti nella sonda: Stregone e Oracolo (avanzato / maggiore), Campione, Magus, Negromante, Ranger, Bardo e Druido con gli altri talenti. **Non provati** (la sonda non aveva scelte valide): Mago (Advanced School Spell), Chierico (domini), Animista, Oracolo con Domain Acumen / Diverse Mystery.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/witchFocusPool.test.ts`: prima del fix 21 rossi su 24; dopo 24 verdi.
- Tutti i 75 file di test che citano Riserva, Strega o `focusCalculator`: 2174 verdi, 3 rossi in `stateRoundTrip.test.ts` (vedi sotto).
- `src/utils/__reference__`: 18 file, 1619 verdi.
- `src/utils/qaFixtures.test.ts`: 2535 verdi.

**Rossi già sulla base** (stesso risultato disattivando la mia riga): `stateRoundTrip.test.ts` › «champion-no-deity: dopo la ricarica…», «champion-no-deity: ricalcolare senza ricaricare…», «B002 — Campione senza divinità: la riserva 0/1 resta 0/1…». Riguardano la Riserva del Campione senza divinità: risolti nel secondo giro (in fondo).

## Checklist
1. Test rosso prima del fix: sì (21 su 24; i 3 verdi sono i casi «resta 1»).
2. Stringhe in entrambe le lingue: n.a. (nessun testo nuovo).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, test con entrambi.
5. Livello: sì (talento sopra il livello, giù e su).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, visti a 1440 e 375.
9. Doppia applicazione: sì; Cackle e Lezioni non stanno in `FOCUS_FEAT_NAMES` né in `ARCHETYPE_SPELL_FEATS`.
10. Report coerente col codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a. (le altre classi sono solo elencate).
14. Test di tutta l'area: sì (75 file).
15. Tutte le strade dello stesso dato: sì (lettori sopra).
16. Collisioni e doppioni: sì; `focusSpells` senza doppioni nei test.

## Test visti rossi prima del fix
`src/utils/witchFocusPool.test.ts` › «'2° con Lezione della Vita'», «'12° con Cackle e Lezione della Vita'», le prove di Classe Doppia, del percorso giù e su e delle schede salvate (21 in tutto).

## Da ricontrollare nel browser
Fatto da me a 1440 e 375, IT ed EN. Ricetta per il QA: fixture `STR1-strega-riserva-L12` → Incantesimi → Incantesimi di focalizzazione: 1 incantesimo, 1 punto. Nel piano, 2° livello: Lezione di Base → Lezione della Vita: 2 incantesimi, 2 punti. 4° livello: Risata Sguaiata: 3 e 3. Lanciare un incantesimo (2/3), scendere al 3° (2 incantesimi, 2/2), risalire al 12° (2/3).

## Non verificato
Stampa, Riposo e vista GM con la Riserva nuova; CI (non lanciata).

## Advisor
1 consultazione prima del fix: ramo in `classExtraFocusPoints` senza toccare `updateFocusPool`, divergenze solo elencate, artefatti della sonda esclusi.

---

# Aggiunte dopo il QA finale 7ac4e79cd: FL3 e FL6

## FL3 — tradizione degli incantesimi qi del Monaco
**Regola:** Player Core 2, riquadro «Qi Spells» (p. 119): col primo incantesimo qi si decide se sono divini o occulti; caratteristica Saggezza. La description JSON del talento non lo dice.

**Comportamento:** nuovo campo `monkQiTradition`; riga «Incantesimi del Qi — Tradizione» nel piano, sotto il primo talento qi, anche col Monaco come seconda classe; la finestra del Monaco la riporta. Vale per intestazione, avvisi di tradizione e fonte (CD e attacco non cambiano di valore). Senza scelta restano divini, quindi le schede già salvate mostrano «Scelta richiesta» finché non si sceglie.

**File:** `types/character.ts`, `data/focusOnlyClassCasting.ts` (`getFocusOnlyClassCasting`), `utils/recalcSpells.ts` (anche accanto a una dedica di devozione, dove il blocco non veniva riscritto), `utils/spellSources.ts`, `utils/featurePlanChoices.ts`, `MonkModal.tsx`, `i18n` (`monk.qiTraditionHint`), `utils/monkQiTradition.test.ts` (13 test).

## FL6 — talento inattivo nel piano
**Causa:** `levelSections` metteva la voce senza slot fra i «Talenti aggiunti» senza guardare se era attiva, e le sue sotto-scelte restavano richieste.

**Comportamento:** riga «Talento inattivo» col motivo (Classe Doppia o Archetipo Gratuito disattivati), sotto-scelte non richieste e fuori dal conteggio; le scelte fatte restano. Stesso trattamento per un talento gratuito rimasto inattivo.

**File:** `utils/featSlotUsage.ts` (`inactiveFeatNoteKey`), `FeatsPanel.tsx`, `levelSections.ts`, `i18n` (`builder.inactiveFeat`), `levelSections.inactiveFeat.test.ts` (4 test). **Test cambiato:** `secondaryClassFeatSlots.test.ts` fissava l'etichetta `builder.addedFeat` per il talento a variante spenta, cioè il comportamento segnalato: ora aspetta `builder.inactiveFeat` col motivo (la riga resta visibile, come prima).

## Secondo giro (richiesto dal coordinatore)

### I 3 rossi di `stateRoundTrip` (Campione senza divinità)
Introdotti da **b01a92e5c** (con il `focusCalculator` di prima i 34 test sono verdi). **Ha ragione il codice**, non il test: Player Core 2, «Champion → Devotion Spells» (circa riga 5560-5600 del .txt): l'incantesimo si sceglie fra Scudi dello Spirito e quello della **fonte divina della divinità**, non dalla causa (le cause danno solo la reazione); «When you gain your first devotion spell, you also gain a focus pool of 1 Focus Point». Senza divinità né scelta non c'è incantesimo e quindi nessun punto. La fixture `champion-no-deity` (`maxState.ts`) dava un punto senza incantesimo: ora sceglie Scudi dello Spirito, lo scopo di B002 (0/1 resta 0/1) è invariato, e un test nuovo copre la scheda salvata a 0/1 senza scelta (riserva a 0, scegliendo torna 0/1: niente ricarica gratis). 35 verdi.

### Incantesimi qi dall'archetipo (non Monaco)
Player Core 2, riquadro «Qi Spells»: vale per chiunque abbia il primo incantesimo qi. Ora hanno la loro fonte (divina od occulta a scelta, Saggezza, addestrato), la riga di scelta nel piano e, per chi non lancia altro, anche il blocco della linguetta. Student of Perfection resta occulto senza scelta. File: `archetypeSpellFeats.ts` (`getNonMonkQiTradition`), `spellSources.ts`, `recalcSpells.ts`, `featurePlanChoices.ts`, `levelSections.ts` (le sotto-scelte di un talento concesso da un altro, es. Kata di Base → Incantesimi del Qi, finivano sotto «Talento di abilità»: ora stanno sotto la scelta che l'ha dato). **Test cambiato:** il mio «nessuna scelta per chi non è Monaco» diceva il contrario del requisito nuovo. 8 test nuovi, visti rossi sui sorgenti di prima.

### Stampa
Il talento di una variante spenta è barrato, col motivo della scheda, su una riga propria (`printLevels.ts`, `printLayoutPages.ts`, `PrintPage2.tsx`). 1 test nuovo, visto rosso.

### Browser (secondo giro, server poi fermato)
- Fixture `FL3-guerriero-archetipo-qi-L6`, 1440 IT: sotto Kata di Base «Incantesimo qi» e «Tradizione»; «Incantesimi di focalizzazione (Divino)», Sag +2, attacco +10, CD 20. 375 EN: stesso ordine, scelta Occult dalla finestra, salvata (blocco occulto, Saggezza).
- Stampa di `FL6-guerriero-ladro-doppia-L6` a variante spenta, IT: riga barrata col motivo al 3° livello, non tagliata. Non vista in inglese.

### Da ricontrollare nel browser (secondo giro)
1. `FL3-guerriero-archetipo-qi-L6` → Creazione, 4° livello: sotto Kata di Base, in quest'ordine, «Incantesimo qi» (Sconvolgimento Interiore) e «Tradizione» (Scelta richiesta); Incantesimi: «(Divino)», Sag +2, attacco +10, CD 20. Occulto → «(Occulto)», numeri invariati. A 1440 e 375.
2. `FL6-guerriero-ladro-doppia-L6` → spegnere la Classe Doppia → Stampa, IT ed EN: 3° livello, «Assicurazione» barrata, «(Inattivo: Classe Doppia disattivata)».

Il caso del Mago con l'archetipo (qi su Saggezza, il resto invariato) è provato solo dai test: non c'è una fixture.

### Comandi (secondo giro)
- File di test collegati ai moduli cambiati (110): 3088 verdi, 1 saltato. Altri 4 che nominano gli incantesimi qi: 48 verdi.
- 17 guardie che scandiscono il codice: 1328 verdi; `gameDataModuleScan` verde; `qaFixtures` 2568 verdi.
- `check:delegato`: rosso una volta per un errore di tipo nel mio test, corretto, poi verde. L'elenco `--allow` è ricavato dal diff, quindi il controllo «area» qui non prova niente.
- File toccati oltre il primo brief, per le richieste del secondo giro: `__fixtures__/maxState.ts`, `stateRoundTrip.test.ts`, `archetypeSpellFeats.ts`, `printLevels.ts`, `printLayoutPages.ts`, `PrintPage2.tsx` e i loro test.

### Da sapere
- La modifica di `levelSections` sposta le sotto-scelte di **ogni** talento concesso dalla scelta di un altro, non solo di Kata di Base; nel browser ho visto solo quel caso.
- La pagina di stampa è un A4 fisso: guardata a 1440, non a 375.
- Non lanciati: `test:guardie`, il resto di `test:isolated`, gli audit (anche `sceltaTalentiSelettore`, che nomina gli incantesimi qi), CI.

## Browser (fatto, server poi fermato)
Porta 5198. Nel primo giro ho sostituito `pf2e-characters` di `localhost:5198` con personaggi di prova **senza leggerne prima il contenuto** (nello stesso indirizzo c'è la chiave di QA `qa-b-tpl-f10`, non toccata): le schede che c'erano prima, se ce n'erano, vanno ricaricate dalle fixture.
- FL3 e FL6 rifatti dalle fixture nuove a 1440 EN: Monaco «Choice required» → Occult, intestazione «(Divine)» → «(Occult)», CD 20 e attacco +10 invariati; Guerriero/Ladro a variante spenta «Inactive Feat», sotto-scelta senza richiesta.
- FL3, 1440 IT: Monaco 5° con Incantesimi del Qi: «Scelta richiesta», intestazione «(Divino)» → Occulto → «(Occulto)», attacco +7 e CD 17 invariati. 1440 EN: Mago + Monaco, linguetta Focus Spells da «(Divine)» a «(Occult)».
- FL3, 375 EN e IT: scelta dalla finestra del piano, intestazione «(Occulto)», finestra del Monaco «Tradizione: Occulto».
- FL6: Guerriero + Ladro 6° con Sicurezza al 3°, variante spenta: 1440 IT, 375 IT ed EN come atteso.

## Checklist FL3 e FL6
1. Test rosso prima del fix: vedi «Comandi».
2. Due lingue: sì. 3. Nomi inglesi in italiano: nessuno visto. 4. Slug e `_id`: il talento si riconosce con `getFeatById`.
5. Livello: sì. 6-7. n.a. 8. Desktop e mobile: sì. 9. Doppia applicazione: due ricalcoli uguali.
10-11. Sì. 12. Advisor: sì. 13. n.a. 14-15. Test dell'area e lettori: sì. 16. Una sola riga anche con Qi Spells preso due volte.

## Comandi (FL3 e FL6)
- Test dell'area (150 file, `maxForks=2`): 1841 verdi, 3 rossi, i soliti di `stateRoundTrip.test.ts` già sulla base.
- Altri 79 file collegati (piano, Monaco, `FeatsPanel`, fixture QA): 4871 verdi, 1 rosso nella guardia `featLevelReaders` (nuova lettura di `getActiveFeats` in `featurePlanChoices`): registrata come «piano», poi 9 su 9 verdi.
- Test visti rossi prima del fix (sorgenti di 3210f93b3): 15 su 17 fra `monkQiTradition.test.ts` e `levelSections.inactiveFeat.test.ts`; i 2 verdi sono i casi che già valevano (blocco del Mago arcano, riga con la variante accesa).

- 23 file di test che scandiscono il codice: 1 rosso (`archetypeFixtureScan`: il mio test nominava lo slot `archetype` senza usarlo), corretto, poi verdi. `gameDataModuleScan` (config isolata) verde.
- Fixture: `qaFixtures.test.ts` 2557 verdi. `check:delegato --base origin/lavoro/migliorie-6`: verde.

## Da ricontrollare nel browser (FL3 e FL6)
1. Fixture `FL3-monaco-qi-L5` → Creazione, 1° livello, sotto Incantesimi del Qi: «Tradizione», «Scelta richiesta»; Incantesimi: «(Divino)», attacco +10, CD 20. Scegliere Occulto: «(Occulto)», numeri invariati, una scelta in meno da fare.
2. Fixture `FL6-guerriero-ladro-doppia-L6` (Classe Doppia accesa): 3° livello, «Talento di abilità» Sicurezza con «Scelta richiesta». Spegnere la Classe Doppia nelle regole varianti: «Talento inattivo», «Inattivo: Classe Doppia disattivata», nessuna richiesta. Riaccendere: torna come prima. A 1440 e 375.

## Non verificato (FL3 e FL6)
Stampa col Monaco occulto; vista GM; `test:guardie` (aspetta il via); il resto di `test:isolated`; CI. Lo spegnimento della Classe Doppia dalle impostazioni l'ho simulato nel salvataggio, non cliccato.
