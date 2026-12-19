# SR4b — distanze in metri nei JSON italiani (B432)

Decisione utente 2026-11-15: in italiano le distanze sono in metri, metri = piedi × 0,3, un decimale, virgola decimale, niente «,0».

## Esito

3225 stringhe (valori, mai chiavi) cambiate in 7 file `src/data/i18n/*.it.json`; il resto dei file è identico byte per byte (fine riga CRLF, indentazione, ordine chiavi, UTF-8 senza BOM; stesso numero di righe).

| file | stringhe cambiate |
|---|---|
| actions | 124 |
| backgrounds | 4 |
| conditions | 1 |
| equipment-combat | 267 |
| equipment | 1096 |
| feats | 1081 |
| spells | 652 |

## Cosa c'è

- `scripts/convert-feet-it-json.mjs`: funzioni pure `convertFeetInItalianText`, `feetToMetersText`, `convertJsonText`; CLI `node scripts/convert-feet-it-json.mjs [--dry] [cartella]` (idempotente: rilanciato non cambia più nulla). Il nome della funzione è quello atteso da SR4a, ma NON è una copia: `src/utils/formatDistance.ts` non era ancora sul branch `claude/s3-dadi-8fb26e` (non esisteva), quindi la regola è scritta da zero secondo il brief. Da riallineare con SR4a se le due regole divergono (vedi sotto: superfici/volumi, parentesi duplicate).
- `scripts/convert-feet-it-json.d.mts`: tipi per il test (file accompagnatore richiesto da LEZIONI «vitest» riga 27; va aggiunto a `--allow`).
- `src/utils/convertFeetItJson.test.ts`: 30 test (ingresso→uscita), es. «a 30 ft da te» → «a 9 m da te», «10 o 15 ft» → «3 o 4,5 m», «9 m (30 ft)» → «9 m», elenchi/intervalli, «-foot», «piedi», 1.000 ft → 300 m, «ft.» a fine frase, NBSP, HTML intatto, @UUID/@Template protetti, miglia/ID/dadi non toccati.

## Regole applicate

- Numero (anche elenco/intervallo: «5, 10, 15 o 20 ft», «da 5 a 10 ft», «10-15 ft») + unità `ft | piedi | feet | foot` (anche con trattino «20-foot», NBSP o `\u00a0`). Segno (+/–/-) e punto finale restano. Ogni numero del gruppo è convertito, l'unità diventa « m».
- Migliaia col punto o la virgola inglese («1.000», «2,000») = migliaia; «2,5» = decimale.
- Duplicati: «9 metri (30 ft)» → «9 metri» (la parola «metri» già presente non è normalizzata in «m»); «30 ft (9 m)» → «9 m».
- **Superfici e volumi** («10 ft quadrati», «5 ft cubi», «1 piede cubo») NON sono distanze: ×0,09 → m² e ×0,027 → m³ (es. 10 ft quadrati → 0,9 m²; 10.000 ft quadrati → 900 m²; 1 piede cubo → 0,027 m³). Decisione mia: un fattore lineare sarebbe stato sbagliato (2.000 ft² ≠ 600 m²). SR4a deve usare la stessa regola.
- Protetti (non toccati): chiavi JSON, `@UUID[…]`, `@Template[…]`, `@Damage[…]`, `@Check[…]` (solo l'etichetta `{…}` si converte, non `distance:N`), tiri in linea `[[…]]`, miglia, la parola «piedi» del corpo («ai piedi di», «in piedi»), «ft» senza numero, ID (lookbehind su lettere/cifre).

## Verifiche

- `JSON.parse` prima/dopo: stesse chiavi e stesso ordine su tutto l'albero; unica differenza = 3225 valori stringa, ognuno contenente una distanza in piedi (controllo: 0 anomalie).
- `grep -cE "[0-9][-  ]*(ft|piedi|feet|foot)\b"` (conteggio righe: actions 0, backgrounds 0, conditions 0, equipment-combat 0, equipment 2, feats 2, spells 1). Residui voluti:
  - `equipment.it.json`: chiavi `"Chain (10 feet)"` e `"Ladder (10-foot)"` (nome inglese originale; i valori sono «Catena (3 m)», «Scala (3 m)»).
  - `feats.it.json`: `@UUID[…Ladder (10-foot)]` (riferimento funzionale) e la chiave ID `"oOicdaf3WvT1i5ft"` (falso positivo: «5ft» dentro un ID).
  - `spells.it.json`: etichetta `[[/r 1d4#Additional 5-foot bursts]]` di un tiro in linea, testo inglese interno al tiro, non toccato.
- Altri «ft»/«piede» senza numero, lasciati (non convertibili in modo meccanico, **decisione del coordinatore**):
  1. `feats.it.json`: «([[/r 10+(5*@actor.abilities.str.mod)]] ft)» — il numero è il risultato di una formula in piedi. Convertibile riscrivendo la formula in `3+(1,5*…)`/`[[/r 3+(1.5*@actor.abilities.str.mod)]] m`, ma tocca un tiro in linea: non fatto.
  2. «un numero di ft pari al suo incremento» (×2 in `feats`/`equipment`) e «diversi ft» (barba, 1 occorrenza): testo senza numero.
  3. Numeri scritti a parole: «dieci piedi di corda», «sette piedi», «un piede», «due a tre piedi», «cinque piedi»…: narrativa, non toccata.
- Fuori dal mio ambito (segnalo): `src/utils/alchemistElixirs.ts`, `animistApparitions.ts`, `championBlessingSystem.ts` («+1,5 m (5 ft)»), `classSpecializations.ts`, `pets.ts` hanno ancora «ft» in stringhe italiane nei sorgenti `.ts`.
- `npm run validate:data`: verde (17084 id univoci, 0 errori/warning).
- `npx vitest run src/utils/convertFeetItJson.test.ts`: 30/30 verdi.

## Campione di 20 righe del diff (valore cambiato, contesto)

- `actions`: «…3 se si trovano entro 30 ft da te.</p> <p>@UUID[Comp…» → «…3 se si trovano entro 9 m da te.</p> <p>@UUID[Co…»
- `equipment-combat`: «… una luce fioca entro 5 ft.</p> <p>Con un colpo anda…» → «… una luce fioca entro 1,5 m.</p> <p>Con un colpo…»
- `equipment`: «…ong> Un alleato entro 30 ft sta per effettuare un ti…» → «…ong> Un alleato entro 9 m sta per effettuare un …»
- `equipment`: «…remento di gittata di 120 ft.</p>…» → «…remento di gittata di 36 m.</p>…»
- `equipment`: «…reatura vivente entro 60 ft morirebbe</p> <p><strong…» → «…reatura vivente entro 18 m morirebbe</p> <p><str…»
- `equipment`: «…uscolo si trova entro 15 ft da un oggetto di sorella…» → «…uscolo si trova entro 4,5 m da un oggetto di sor…»
- `equipment`: «…e un'area quadrata di 30 ft per 30 ft. Pallido e dia…» → «…e un'area quadrata di 9 m per 9 m. Pallido e dia…»
- `equipment`: «…e un raggio minimo di 5 ft e un raggio massimo pari …» → «…e un raggio minimo di 1,5 m e un raggio massimo …»
- `equipment`: «…ieci cubi contigui di 10 ft entro 1.000 ft dallo sca…» → «…ieci cubi contigui di 3 m entro 300 m dallo scal…»
- `feats`: «… Velocità di scavo di 15 ft.</p>…» → «… Velocità di scavo di 4,5 m.</p>…»
- `feats`: «…e], gli alleati entro 20 ft da te che stanno effettu…» → «…e], gli alleati entro 6 m da te che stanno effet…»
- `feats`: «…ene disattivato entro 60 ft da te</p> <hr /> <p>Osse…» → «…ene disattivato entro 18 m da te</p> <hr /> <p>O…»
- `feats`: «…so con una portata di 30 ft.</p>…» → «…so con una portata di 9 m.</p>…»
- `feats`: «…manation|distance:15]{15 ft} da te subisce 14d6 dann…» → «…manation|distance:15]{4,5 m} da te subisce 14d6 …»
- `feats`: «… superficie ad almeno 10 ft sopra il tuo bersaglio.<…» → «… superficie ad almeno 3 m sopra il tuo bersaglio…»
- `feats`: «…un bonus di stato di +20 ft alla sua Velocità e i su…» → «…un bonus di stato di +6 m alla sua Velocità e i …»
- `spells`: «…n siano spessi più di 2 ft</p> <p>@UUID[Compendium.p…» → «…n siano spessi più di 0,6 m</p> <p>@UUID[Compend…»
- `spells`: «…cca alle piante entro 30 ft e ti collega ai loro app…» → «…cca alle piante entro 9 m e ti collega ai loro a…»
- `spells`: «…una linea retta larga 5 ft. Può sostenere tutte le c…» → «…una linea retta larga 1,5 m. Può sostenere tutte…»
- `spells`: «…ura fungina aumenta a 10 ft. Persiste finché la male…» → «…ura fungina aumenta a 3 m. Persiste finché la ma…»

## Verifiche aggiuntive

- 101 file di test che leggono `src/data/i18n` o citano distanze/descrizioni IT (elenco ricavato con grep): 101/101 verdi, 2208 test (1 skipped preesistente).
- Idempotenza: `node scripts/convert-feet-it-json.mjs --dry` dopo l'esecuzione = 0 stringhe.
- `npx tsc -b` e `npx eslint src/utils/convertFeetItJson.test.ts`: puliti.
- Non verificato: suite completa (la lancia il coordinatore); nessun controllo nel browser.

## Da ricontrollare nel browser

- Scheda → apri un incantesimo/talento/oggetto con distanza (es. «Velocità 30 ft» → 9 m, «@Template…{emanazione di 15 ft}» → 4,5 m): il testo italiano mostra metri e il modello dell'area (`distance:N`) resta in piedi come prima.

## Aggiunta: tratto «Celato» (decisione utente 2026-11-15)

Il tratto subtle si chiama «Celato». Convertite 11 occorrenze nei JSON (modifiche con Edit, righe invariate: 11 righe cambiate, fine riga CRLF intatti):
- «tratto sottile» → «tratto celato»: `feats.it.json` ×5 (talenti righe ~5044 ×2 su stessa riga, 5488, 6215, 8942 Mutamento Sottile id j4PinERsGdcAnIET), `spells.it.json` ×2 (righe 3325, 3584), `equipment-combat.it.json` ×1 (1003).
- «il tratto subtle» (inglese rimasto) → «il tratto celato»: `equipment.it.json` riga 7685.
- Liste di tratti: «(concentrazione, manipolare, sottile)» → «…celato)» (riga 8312) e «(illusione, manipolare, occulto, sottile)» → «…celato)» (riga 9085), `equipment.it.json`.
- «a meno che il suo incantesimo non sia sottile» → «…non sia celato» (`spells.it.json` riga 3516).
- Restano invariati i nomi propri: «Mutamento Sottile», «Furto Sottile» (Subtle Theft), «Armatura Discreta», «Oggetti Sottili» (tabelle) e gli aggettivi comuni «sottile» (fili, strisce, ecc.). Lasciato anche `feats.it.json` riga 8507 («La magia dell'incantesimo è Nascosto e sottile», Corone dell'Harrow): aggettivo generico con accordo di genere, non un rimando al tratto. Decisione tua se va in «celata».
- Fuori ambito, da convertire: `src/utils/druidGaps.ts:138` («il prossimo incantesimo ottiene il tratto sottile»). Il parametro `traits:…subtle` dentro `@Check[…]` è funzionale e non va toccato.
