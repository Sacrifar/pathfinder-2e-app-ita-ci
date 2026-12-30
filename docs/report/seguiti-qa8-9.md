# Seguiti QA 8-9 (righe 25-26 della «Coda» di HANDOFF)

## Esito
**Parziale per scelta, su tutti e sei i punti verificati.** Branch `claude/seguiti-qa8-9-aeff91` (da `lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`.
Dei sei seguiti, **tre erano già corretti** da lotti successivi alla stesura della «Coda» (verificati con i loro test, rilanciati: verdi), **uno non si riproduce** (test di guardia aggiunto), **uno** (materiali senza prezzo) aveva un residuo vero nella vendita (corretto) e **uno** (tipo dell'arma) è una decisione già presa: nessun codice, proposta sotto.

| # | Seguito | Stato | Dove |
|---|---|---|---|
| 1 | Punto decimale nel tesoro del GM | **Non riproducibile dal codice**; test di guardia aggiunto | sotto |
| 2 | Materiali senza prezzo a 0 | «Compra» già bloccato da N30 (28/11); **residuo corretto: la vendita** | sotto |
| 3 | Mutaforma senza +10 di Animal Fleetness | **Già corretto** da N32 (`b51278f7c`, 28/11) | sotto |
| 4 | Regole sul tipo dell'arma e tipo personalizzato | **Voluto** (decisione utente): nessun codice, proposta | sotto |
| 5 | Beastkin con la Dedizione: due forme ibride, una spunta | **Già corretto** da N18/C10 (lotto 1K, 29/11) | sotto |
| 6 | «Riponi» senza voce crea la voce senza `instanceId` | **Già corretto** da N33 (`fix-1e-flussi`, `DefensePanel`) | sotto |

La «Coda» di HANDOFF dava questi sei punti come aperti perché è stata scritta il 27/11, prima di N30/N32/N33/N18. Non ho modificato HANDOFF (file del coordinatore): la riga sostitutiva è proposta sotto.

## File e comportamento
- [`src/utils/sellItems.ts`](../../src/utils/sellItems.ts): nuova `hasUnlistedMaterialPrice(item)`. È vera per una voce di arma, armatura o scudo il cui materiale ufficiale è uno dei sei segnaposto con `price: 0` di `weaponMaterials.ts` (Legno di Pesco, Pietra della Rocca, Siccatite, Sorellapietra, Acciaio Sovrano, Vetro del Trono). Falsa per materiale con prezzo, `none`, materiale homebrew (anche a 0 mo: è voluto), voci personalizzate, equipaggiamento. Il prezzo unitario non cambia (il materiale non aggiunge nulla: non c'è un prezzo vero da usare, vedi sotto).
- [`GearSellSection.tsx`](../../src/components/desktop/GearSellSection.tsx): la riga di vendita di una voce così mostra «Il suo materiale non ha un prezzo indicato: il totale conta solo il resto» (classe `gear-sell-warning` già esistente, stessa riga di «In uso»). Prima il materiale valeva 0 mo in silenzio e il ricavo sembrava completo.
- `en.ts` / `it.ts`: `gear.sell.materialUnlisted` in entrambe.
- Test: `sellItems.test.ts`, `GearSellSectionGranted.test.tsx`, `GMTreasurePanel.test.tsx` (tutti con il file della propria area).
- `docs/HANDOFF.md`: **non toccato** (è del coordinatore). Riga sostitutiva proposta per le due righe dei seguiti QA8-9: «Seguiti QA8-9 chiusi (esito in `docs/report/seguiti-qa8-9.md`); resta da decidere il tipo dell'arma personalizzato per le regole (proposta nel report).»

### 1. Punto decimale nel tesoro del GM
`GMTreasurePanel` scrive gli importi con `fmtGp` = `toLocaleString('it-IT' | 'en-US')` (virgola in italiano, punto in inglese); l'altro posto che scrive monete (`SessionQueue`, avviso al giocatore) mostra solo monete intere. I campi monete sono interi per scelta (`parseCoinAmount`: «2,9» → 2, già nei test di `treasure.test.ts`). Non c'è un punto decimale da correggere: lo avevano già notato `audit-testo-it.md` e `confronto-audit-bug.md` («non riprodotta dal codice»). Aggiunto `GMTreasurePanel.test.tsx` › «prezzi con decimali»: oggetto da 1,5 mo → «Dato…: 1,5 mo» in IT e «1.5 mo» in EN (e mai l'altro separatore); «1,5» e «1.5» digitati nel campo mo → «A testa: 1 mo». **Non è mai stato rosso** (il comportamento era già giusto): è una guardia.
Differenza residua, **non toccata di proposito**: `fmtGp` raggruppa le migliaia secondo la lingua, quindi da 10.000 in su l'italiano scrive «16.500 mo» (verificato: `(16500).toLocaleString('it-IT')` = «16.500», mentre `formatAmount` del borsellino e dell'artigianato non raggruppa mai: «16500»). Quel punto è il separatore delle migliaia, corretto in italiano, non un punto decimale; sotto 10.000 le due strade scrivono lo stesso testo (1500,5). Se l'utente preferisce «16500» ovunque, basta passare `fmtGp` da `formatAmount(Math.round(v*100)/100, language)`: una riga, da decidere.

### 2. Materiali senza prezzo
- Tendine del materiale (arma, armatura, scudo): «(prezzo non indicato)» (già, `fix-qa-e1-8-scudi`).
- «Compra» con un materiale senza prezzo: spento, con nota (N30, `2cec2ffae`, `isMaterialPriceMissing`).
- **Residuo: la vendita.** `getItemUnitPriceGp` aggiunge `ALL_MATERIALS[m].price` (0): chi vende una spada d'Acciaio Sovrano vedeva «Prezzo: 1 mo» come se fosse completo. Ora la riga lo dice.
- **Perché non metto un prezzo vero:** i JSON Foundry dei pezzi di materia prima (`sovereign-steel-chunk` 700 mo, `keep-stone-chunk` 750, `siccatite-chunk` 500, `peachwood-branch` 600, `sisterstone-chunk` 20, `throneglass-shard` 10) sono prezzi della materia prima, non di un'arma di quel materiale; il commento in `weaponMaterials.ts` dice che i valori d'arma non sono nel GM Core. Usarli darebbe un numero falso. Se l'utente vuole un prezzo, serve una decisione di regola (proposta: lasciare come sta).

### 3. Animal Fleetness
Manuale: *Howl of the Wild*, archetipo Werecreature, pp. 75-76 (grep sul .txt): «While you're in animal shape, the Speeds granted by that shape increases by 10 feet», prerequisito Werecreature Dedication, livello 4: coincide con la `description` del JSON.
`description`: «While you're in animal shape, the Speeds granted by that shape increases by 10 feet.» `werecreatureArchetype.getSpeedBonuses` somma +10 a ogni Velocità della forma animale, non in forma ibrida né senza il talento o sotto il suo livello; slug e `_id`. Test (rilanciati, verdi): `werecreatureArchetype.state.test.ts` 10/10, `WerecreatureShape.dom.test.tsx` 29/29 (lupo 30→40, squalo senza Velocità di terra).

### 4. Regole sul tipo dell'arma e tipo personalizzato — **proposta, nessun codice**
Cosa succede: il tipo personalizzato (`customization.customDamageType`) vale per il tiro, la carta, la stampa, il danno extra «dello stesso tipo» e il bonus manuale (4 lettori + `damageBreakdown`, lotti E1-8/E1-9). Le **regole** che guardano il tipo (`item:damage:type:*` in `weaponPredicateFilter.ts`, predicati dei talenti, penalità sott'acqua per tagliente/contundente) leggono ancora `weapon.damageType`, il tipo dell'arma. `fix-qa-e1-9.md` r. 82 e `piano-fix-ondate.md` (C8, «voluto, decisione utente») lo dichiarano esplicitamente: non lo cambio.
Proposta, se l'utente vuole rivederla: passare al filtro un tipo «efficace» (personalizzato se presente, altrimenti dell'arma) **solo** per i predicati `item:damage:type:*` delle regole che *aggiungono* un effetto al Colpo (esempio presente nei dati: `envenomed-edge`, talento Tripkee di 13° livello), lasciando il tipo reale alle penalità sott'acqua e ai prerequisiti «arma perforante» (che parlano dell'arma, non del Colpo). Costo: `PredicateWeapon.damageType` si riempie in più punti, perché `weaponPredicateFilter` ha cinque famiglie di chiamanti (`aristocraticArms*`, `grantedCritSpec`, `grantedStrikeAlterations`, `situationalEffects`, `weaponOptionalModifiers`), quindi non un punto solo; più un test per ogni regola coinvolta. Rischio: schede esistenti con un tipo scritto a mano vedrebbero effetti nuovi. Aspetto la decisione.

### 5. Beastkin con la Dedizione
Già a posto da N18/C10 (lotto 1K, `25c203ef1`): due righe nel pannello (forma ibrida del Mutaforma e forma naturale del Beastkin, `change-shape:natural-hybrid`), una sola accesa alla volta, «umanoide» le spegne entrambe, le Fauci del lupo e del Beastkin in forma del Mutaforma. Regola (*Howl of the Wild*, pp. 75-76, Special della Dedizione, letta sul .txt): «If you're a beastkin, you can use unarmed attacks from your hybrid shape while you're in your werecreature hybrid shape. These forms are otherwise separate» (due forme distinte). Test rilanciato: `beastkin1k.test.ts` 14/14.

### 6. «Riponi» senza voce
Già a posto da N33 (`fix-1e-flussi.md`): `handleStowArmor` / `handleStowShield` passano da `keepEquippedDefenseItem`, che crea la voce con `generateInstanceId()` (e i PF dello scudo). Test rilanciato: `ShieldHpOnSlotChange.dom.test.tsx` 19/19 (armatura e scudo senza voce: «Riponi» crea una voce con instanceId proprio). Le armi non hanno il caso: «Riponi» opera su una voce già esistente.

Altri lettori controllati (grep su `src/components`, `src/utils`, `src/pages`): `getItemUnitPriceGp` / `isSellable` hanno come lettore di interfaccia solo `GearSellSection` (montata solo da `GearPanel`; nessun'altra copia della sezione di vendita in `src`, grep `GearSellSection`) più i test `baseRunes`, `customMaterials`, `sellItems`, `sellItemsConfigured`. `isSellable`: una voce con materiale senza prezzo resta vendibile al prezzo base (scelta, non la blocco). Del materiale senza prezzo: `isMaterialPriceMissing` per «Compra» in tre modali, `weaponOptions.priceNotListed` nelle tendine, `materialCost.materialPrice` e `sellItems.materialPrice`: gli unici lettori di `ALL_MATERIALS[..].price`.

## Comandi eseguiti (con risultato)
- `npx vitest run src/components/desktop/GMTreasurePanel.test.tsx` (maxForks=2): 9/9 (dopo aver corretto una mia aspettativa «Totale» → «A testa»: mode «a testa» con 3 destinatari).
- `npx vitest run src/utils/sellItems.test.ts`: rosso prima del fix («hasUnlistedMaterialPrice is not a function»), 21/21 dopo.
- `npx vitest run src/components/desktop/GearSellSectionGranted.test.tsx`: 4/4.
- Rilanciati, verdi: `werecreatureArchetype.state.test.ts` + `WerecreatureShape.dom.test.tsx` (39), `beastkin1k.test.ts` (14), `ShieldHpOnSlotChange.dom.test.tsx` (19).
- `npx tsc -b`: 0 errori. `npx eslint` sui 4 file toccati (sorgenti e test): 0.
- `npm run test:guardie`: **esito: tutto verde in 598 s** (config principale, audit e isolata).
- Prova di rosso della nota: tolta la riga JSX in `GearSellSection.tsx`, `GearSellSectionGranted.test.tsx` → 1 rosso (3 verdi); rimessa la riga: 4/4.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file toccati>"`: **VERDE** (9 file; area, residui, i18n, tsc -b 0 errori, eslint 0 su 7 file, fixture QA, 3 file di test verdi; unica NOTA «aspetto toccato»: la riga di vendita, da vedere a 1440 e 375).

## Checklist
1. Test rosso prima del fix: sì per `sellItems.test.ts` e per `GearSellSectionGranted` (visto rosso togliendo la riga JSX); **no** per `GMTreasurePanel` (guardia, il comportamento era già giusto).
2. Stringhe in entrambe le lingue: sì (`gear.sell.materialUnlisted`), non provata a schermo in italiano (vedi browser).
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome nuovo.
4. Slug e `_id`: n.a. (id di materiali del loader, non talenti).
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, la nota deriva dal materiale, non salva nulla.
8. Desktop e mobile: `GearSellSection` esiste in una sola copia, montata da `GearPanel` (grep); la scheda stretta usa lo stesso pannello: da ricontrollare a 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì (grep dei lettori sopra).
11. Regola dal manuale: nessuna regola nuova implementata; per i punti 3 e 5 le frasi sono lette sul .txt di *Howl of the Wild* (pp. 75-76) e coincidono con la `description` del JSON (citate sopra).
12. Advisor: sì, una consultazione prima della chiusura (vedi sezione «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: lanciati `sellItems.test.ts`, `GearSellSectionGranted.test.tsx`, `GMTreasurePanel.test.tsx`, i file dei punti 3, 5, 6; i test con `getItemUnitPriceGp`/`isSellable` (`baseRunes`, `customMaterials`, `sellItemsConfigured`) non lanciati a parte: rientrano nella suite del coordinatore.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori».
16. Collisioni e doppioni: nessuna chiave nuova oltre alla stringa.

## Test visti rossi prima del fix
- `src/utils/sellItems.test.ts` › «un materiale senza prezzo indicato…» (`hasUnlistedMaterialPrice is not a function`).
- `GearSellSectionGranted.test.tsx` › «seguito QA8-9…»: rosso togliendo la riga JSX della nota (poi rimessa), verde con la riga.
- `GMTreasurePanel.test.tsx` › «prezzi con decimali»: mai rosso, guardia su un comportamento già giusto (punto 1).

## Advisor
Una consultazione, a lavoro quasi chiuso. Ha cambiato: HANDOFF non toccato (proposta nel report); verificato il separatore delle migliaia del tesoro (punto 1); prova di rosso della nota; grep dei lettori e dei chiamanti di `weaponPredicateFilter` (la proposta del punto 4 non è «un solo punto»); frasi del manuale sul .txt; ricetta 4 del browser tolta.

## Da ricontrollare nel browser
Fixture: `scripts/qa/fixtures/O3S1-guerriero-armi-L8.json` (Guerriero L8, Spada Lunga 1 mo e Mazza, 15 mo, nessun materiale).
1. **Nota di vendita, 1440 e 375.** Tab «Armi» → «Spada Lunga» → «Opzioni arma» → «Materiale»: «Acciaio Sovrano (prezzo non indicato)» → «Salva senza pagare». Tab «Equipaggiamento» → «Vendita» → tendina «Aggiungi un oggetto da vendere...»: «Spada Lunga» → «Aggiungi». Atteso: nella riga «Prezzo: 1 mo · Metà Prezzo» e sotto la scritta «Il suo materiale non ha un prezzo indicato: il totale conta solo il resto»; il «Ricavo» (calcolato dal codice: metà di 1 mo) è 5 ma. A 375 la scritta va a capo senza allargare la pagina né far uscire il pulsante di rimozione dal bordo.
2. **Nessuna nota con un materiale col prezzo.** Stessa fixture, «Mazza» → «Opzioni arma» → «Materiale»: «Argento» → «Salva senza pagare» → «Vendita» → «Mazza» → «Aggiungi». Atteso: nessuna scritta sul materiale.
3. **Nessuna nota senza materiale.** Stessa fixture da zero: «Vendita» → «Spada Lunga» → «Aggiungi». Atteso: «Prezzo: 1 mo · Metà Prezzo», nessuna nota.
Nota sulle ricette 1-2: dopo aver messo il materiale il nome dell'arma nella tendina di vendita può comporsi col materiale («Spada Lunga d'Acciaio Sovrano» o simile): scegliere la voce che inizia con «Spada Lunga»; non osservato.

## Non verificato
- Nessuna schermata vista nel browser (nessun dev server avviato, il brief non lo chiedeva): la nota di vendita e la sua resa a 375 sono solo nei test DOM finti.
- Suite completa, `test:isolated`, audit, build: non lanciati (regola «controlli pesanti in CI»).
- Il «5 ma» del ricavo e l'esatta forma «Prezzo: 1 mo» nella riga sono derivati dal codice (`formatMills`/`formatAmount`), non osservati.
- Nessun CSS toccato (nessuna sezione «Misure CSS»).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: HANDOFF «Coda» con righe già chiuse (3 seguiti su 6 erano risolti da lotti successivi) → un controllo in `handoff:check` che, per ogni riga «Seguiti», cerchi nei report `fix-*` il nome del difetto, o più semplicemente una regola «quando un lotto chiude un N-xx, toglie la riga corrispondente dalla Coda».
