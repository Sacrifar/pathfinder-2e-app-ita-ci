# Counteract = «controbilanciare» nei testi di gioco (fuori creature)

## Esito

Fatto. Branch `claude/controbilanciare-340760`, commit `230d62647` (correzioni + guardia) più il commit di questo report. PR in bozza verso `lavoro/migliorie-6` (#476).

## Secondo giro: decisioni del coordinatore (2026-12-04)

Prima ho fatto il merge di `origin/lavoro/migliorie-6` (entrano le creature t05-t12): nessun conflitto.

1. **«counter» di meccanica (48 casi).** Criterio del coordinatore:
   - diventa «controbilanciare» dove la frase descrive il counteract: «attempt to counter», «counter the spell/effect», «is countered», una prova con rango o modificatore;
   - resta «contrastare» per il controincantesimo e per il senso comune.

   **Cambiati: 17.**
   - Corno della Ruggine ×2: «riesce a controbilanciare una malattia», «la malattia non viene controbilanciata». Accanto c'è il modificatore di controbilanciamento +11.
   - Catene del Vuoto: «l'effetto di teletrasporto viene controbilanciato». C'è un rango di controbilanciamento 9°.
   - Il Matrimonio ×2: «tentare di controbilanciare la condizione», «Se fallisci nel controbilanciare la condizione». La prova è la «counter check».
   - Il Carrettiere ×2: «controbilancia automaticamente la condizione», «tenta di controbilanciare la condizione, con un modificatore di controbilanciamento».
   - Il Teatro: «tenta di controbilanciare l'effetto di sfortuna». Ha un rango.
   - Maledizione Inversa: «Quando controbilanci una maledizione». L'inglese poi parla della counteract check di Contromaledizione.
   - Elemental Counter ×8: tutto il ciclo degli elementi («ne controbilancia un altro», «per controbilanciare la terra»…).
     - Il testo descrive quali incantesimi si possono controbilanciare, con «You then attempt to counteract … counteract rank».
     - Il nome «Contrasto Elementale» resta (punto 2).

   **Lasciati: 31.**
   - Controincantesimo (counterspell), 15:
     - Controincantesimo (Preparato) e (Spontaneo) ×3;
     - Pensiero di Contrasto;
     - Controincantesimo Astuto ×4, Controincantesimo del Peccato;
     - Controincantesimo del Maestro ×2, Controincantesimo Mitico;
     - Rubare la Magia ×2 (la voce parla di Mythic Counterspell e di «countered spell»);
     - Temprare (Quench, «con Controincantesimo»).
   - Senso comune, 16:
     - Munizioni Punto di Frantumazione ×3 («per contrastare gli oggetti animati»);
     - Estinzione, la runa Quenching ×4 («contrasta gli agenti corrosivi»);
     - Nodachi («contrastare i vantaggi della cavalleria»);
     - Stolen Spell («Mentre contrasti alla perfezione un incantesimo»: è un tiro salvezza critico, non una prova);
     - Contrattacco della Corrente Incrociata («Contrasti la creatura con il potere dell'acqua»);
     - Predictable!, Incantesimo Caotico, Svolazzo Elaborato («prevedere e contrastare», «identificare o contrastare»);
     - Restaurazione («contrasta gli effetti di tossine»);
     - Amuleto Contrastante ×2: «ciondoli contrastanti» e «Attivazione—Contrasta». Sono il nome dell'oggetto e quello della sua attivazione, quindi seguono la decisione sui nomi.
   - La guardia perde 6 eccezioni (Corno, Catene, Carrettiere, Teatro, Maledizione Inversa, Elemental Counter): ora quelle voci devono restare a zero «contrast…». Restano 12 eccezioni.
2. **Nomi propri:** restano tutti com'erano (decisione del coordinatore).
3. **Creature:** 9 occorrenze in 8 righe → «prova / tentativo di controbilanciamento».
   - `creatures-bestiary-texts/lotto-1.it.json:4353` ×2 (prova, tentativo);
   - `lotto-2.it.json:4358`, `:4381`;
   - `creatures-mc-texts/t02.it.json:79`, `t03.it.json:41`;
   - `t06.it.json:144`, nuova con il merge: «Se il tentativo di controbilanciamento fallisce»;
   - `creatures-summon-texts/lotto-1.it.json:119`, `:120`.

   Ricontrollo dopo il merge: zero «prova / tentativo / modificatore / rango di controbilanciare o contrast…» in tutti i `creatures-*`. Gli altri «contrast…» nelle creature si lasciano:
   - i nomi «Contrastare la Finta» e «Contrastare la Fuga»;
   - «in forte contrasto» (d01);
   - il controincantesimo del lich (t10);
   - «emozioni contrastanti» (t12).

   t13-t15 non toccati. La **regola 2 della guardia ora legge anche le creature**: un lotto che porta «prova di controbilanciare» la fa diventare rossa.
4. **Promemoria del GM:** «grado» diventa «rango» in it.ts:
   - `gmCheat.counteract.rank`: «Rango di controbilanciamento: …»;
   - `critSuccess` / `success` / `failure`: «il suo rango supera il tuo…»;
   - calc: `source` «Il tuo rango deriva da», `yourRank`, `targetSource`, `targetRank`, `missing`, `reach` «fino al rango {rank}».

   Anche i commenti e il messaggio d'errore di `gmCheatCounteract.ts`. `GMCheatSheet.test.tsx` aggiornato alle due etichette nuove: è un file fuori dall'elenco iniziale, toccato per la decisione 4.
5. **armorRunes:1014:** «identit?» → «identità». Nella stessa riga anche «Furtivit?» → «Furtività». Il file è UTF-8, con «à» = byte C3 A0, controllato con `od`.

## Terzo giro: rilievi bassi della revisione (2026-12-04)

La revisione della PR #476 ha trovato 0 alte, 0 medie e 6 basse. Sono tutte corrette.

**Guardia.** La regola 2 vieta anche:
- «(modificatore|rango) per controbilanciare»;
- «un controbilanciare»;
- «tiro di controbilanciamento»;
- «ai fini del controbilanciare».

Ha un caso di prova nuovo: «la CD per controbilanciare questi effetti» resta ammesso, perché è un verbo. **L'ho vista rossa prima delle correzioni**, con le stesse 12 occorrenze dei punti B1-B4, ed è verde dopo (9/9).

- **B1. Surging Serum ×3** (equipment.it.json:6946, 7120, 7131): «usando un controbilanciare di N° rango» → «usando un rango di controbilanciamento di N°».
- **B2.** «modificatore/rango per controbilanciare» → «… di controbilanciamento»:
  - equipment.it.json:6334, 6365, 7063 (+8, +28, +17);
  - feats.it.json:9314 (Challenge Insight ×2: «Il tuo rango di controbilanciamento è…», «come modificatore di controbilanciamento»).
- **B3.** equipment.it.json:7795 «al suo tiro di controbilanciamento» → «alla sua prova di controbilanciamento»; :7970 «Se il tuo tiro…» → «Se la tua prova di controbilanciamento sarebbe…».
- **B4.**
  - equipment.it.json:6696: «ai fini del controbilanciamento e di essere controbilanciato»;
  - feats.it.json:6730: «Ai fini del controbilanciamento, questo effetto è un incantesimo primordiale innato di 2° rango».
- **B5.** `gmCheatCounteract.ts`: «grado» nel senso di rango diventa «rango».
  - righe 13-14, 21, 25 («ranghi inferiori»), 66, 70;
  - il RangeError «rango del bersaglio non valido».
  - Restano i «grado di successo» (righe 15, 21, 58, 70, 89).
  - I titoli dei test in `gmCheatCounteract.test.ts` dicono ancora «grado» e «contrasta». Sono nomi di test, non testo a schermo: non toccati.
- **B6.** Caratteri rovinati in spells.it.json. Ho cercato «?» isolati o dentro le parole in tutti i `.it.json`, t13-t15 esclusi. Ne ho trovati 3, tutti corretti:
  - Rite of Repatriation, `w00PBRjENqJa7Vxu`: «se non lo ?.» → «se non lo è.»;
  - `rqoWAxQv4RWbwyAr`, grado Successo: «metà dei danni ed ?, a tua scelta» → «ed è, a tua scelta»;
  - riga 2784: «l'aggiustamento ?lite» → «l'aggiustamento élite», come il glossario (elite = «Élite»).

  Nessun carattere «�» nei JSON.
- **Terreno difficile maggiore** (fuori ambito, richiesto dal coordinatore). 17 «terreno difficile superiore» → «terreno difficile maggiore», con `replace_all` sulla stringa esatta, file per file:
  - actions 2, equipment 3, equipment-combat 1, feats 2, spells 8, `creatures-mc-texts/t08` 1;
  - Pave Ground (spells:2752) compreso;
  - dopo la correzione ci sono 101 «terreno difficile maggiore» e nessun «difficile superiore» in `src`, t13-t15 esclusi.

## File e comportamento

Regola: GLOSSARIO-IT riga 123, counteract = controbilanciare. Nome della prova e dei suoi numeri: «prova / modificatore / rango di controbilanciamento».

**Come ho deciso, occorrenza per occorrenza** (script nello scratchpad, mai sui file del repo):
1. Ogni «contrast…» di un `*.it.json` (fuori `creatures-*`) è abbinato alla description inglese Foundry con lo stesso `_id`.
2. I «contrast…» della voce sono allineati in ordine con le parole inglesi `counteract*` / `counter(s|ed|ing)`, quando i conteggi coincidono:
   - counteract → si corregge;
   - counter → resta.
3. I nomi della meccanica («prova / modificatore / rango / livello / grado di contrasto o contrastare») si correggono sempre, anche dove l'inglese abbrevia: per esempio «counter check» di The Marriage, che è la prova di controbilanciamento.
4. Senza nessun counter* nell'inglese → senso comune, resta.
5. 8 occorrenze da decidere a mano, lette una per una:
   - 2 corrette: Ring of Counterspells «tentare di contrastare l'incantesimo» e Remediate «tentare di contrastare un effetto divino», tutte e due counteract;
   - 6 lasciate: Blight Survivor, 2 divinità, «disegni contrastanti» dell'anello, «forze opposte» di Remediate, Awaken Curse.

Le sostituzioni sono `replace_all` di Edit su frammenti verificati: ogni occorrenza del frammento nel file era una correzione. Dopo:
- il testo è stato confrontato con quello atteso, calcolato dallo script;
- l'insieme delle annotazioni `@UUID[…]`, `@Check[…]` e `[[…]]` è identico prima e dopo in tutti e 6 i JSON;
- i JSON si leggono, con lo stesso numero di righe.

### Conteggi per file

Colonne: «contrast…» / «controbilanc…» / «X di controbilanciare» (prova, modificatore, rango).

| file | prima | dopo | «contrast…» corretti | «X di controbilanciare» corretti |
|---|---|---|---|---|
| spells.it.json | 113 / 124 / 6 | 20 / 217 / 0 | 93 | 6 |
| feats.it.json | 203 / 46 / 9 | 26 / 223 / 0 | 177 | 9 |
| equipment.it.json | 301 / 147 / 31 | 29 / 419 / 0 | 272 | 31 (20 modificatore, 8 rango, 3 prova) |
| equipment-combat.it.json | 5 / 42 / 0 | 1 / 46 / 0 | 4 | 0 |
| actions.it.json | 1 / 19 / 0 | 0 / 20 / 0 | 1 | 0 |
| backgrounds.it.json | 7 / 0 / 0 | 4 / 3 / 0 | 3 | 0 |
| deities/*.it.json | 2 / 0 / 0 | 2 / 0 / 0 | 0 | 0 |
| **totale JSON** | | | **550** | **46** |

Conteggi «contrast…» con `\bcontrast`: «incontrastata» di Uirch non conta.

- «tentativo di controbilanciare» resta un verbo: 5 voci, per esempio «tentativo di controbilanciare quell'impurità».
- Il «tentativo di contrasto» senza oggetto è diventato «tentativo di controbilanciamento».

**Moduli TS e dizionario UI:**
- `src/i18n/it.ts`:
  - `runesmith.counteract` «Grado di contrastare della runa» → «Rango di controbilanciamento della runa» (EN «Rune counteract rank»);
  - `situational.selector.counteract-check` «Prove di contrastare» → «Prove di controbilanciamento»;
  - `gmCheat.counteract.check` «prove di controbilanciare» → «prove di controbilanciamento».
- `src/data/armorRunes.ts:452` (Antimagic): «tenta di contrastarlo … modificatore di contrasto +26» → «controbilanciarlo … modificatore di controbilanciamento +26».
- `src/data/armorRunes.ts:1014` (runa del travestimento): «tenta inoltre di contrastare gli effetti che rivelano l'allineamento» → «controbilanciare» (EN «attempts to counteract»).
  - Il primo grep l'aveva perso perché tagliava le righe a 260 caratteri.
  - L'ha trovato la guardia dopo la correzione dell'advisor: chiavi `"descriptionIt":` tra virgolette.
- `src/data/gmCheatCounteract.ts:12` (commento): «prove di controbilanciare» → «prove di controbilanciamento». Lo vede la scansione del testo grezzo dei moduli.
- `src/utils/clericReminders.ts:52` (Remediate): «tenti anche di contrastare» → «controbilanciare».
- `src/utils/druidGaps.ts:165`: «tentare di contrastare una malattia» → «controbilanciare».
- `src/utils/psychicAmpData.ts:193`: «può contrastare» → «controbilanciare». Nella stessa frase «un effetto stordito» → «un effetto stupefatto»: l'inglese dice *stupefied*, che il glossario rende Stupefatto. È fuori dal brief stretto, ma era un errore nella stessa stringa.

Lasciati, perché senso comune o counter:
- armorRunes:789 (Quenching, «counters»);
- `classFeatureDescriptionsIt`: barbarian:53 «counter», druid:21, kineticist:50 «counters harm», oracle:29/34, wizard:23;
- `wizardSchoolDescriptionsIt`:19;
- heritage part4:62;
- translations.ts:78 (Druido).

La parola di ricerca `'contrastare'` di `gmCheatCounteract.ts:147` non è testo a schermo: lasciata.

Altri lettori controllati:
- glossarioVietati: legge it.ts, i JSON e i moduli `*It`;
- i test di `src/data/i18n/*.test.ts`;
- `gmCheatCounteract.test.ts`: aveva «contrasto» solo nei titoli `describe`;
- grep dei `*.test.ts(x)` per «contrastare», «Prove di contrastare», «Grado di contrastare», «stordito di durata» e le altre frasi cambiate: nessun test aspettava il testo vecchio.

### Guardia: `src/i18n/glossarioControbilanciare.test.ts`

1. **Residui.**
   - Un testo italiano con «contrast…» il cui inglese contiene «counteract» fallisce.
   - Sono esclusi i tiri inline `[[…]]` e le parti tecniche delle annotazioni.
   - L'etichetta dei collegamenti `@UUID[…]{testo}` conta: si legge a schermo.
   - Abbinamento:
     - per `_id` nei JSON non creature, con le categorie equipment / actions / spells / feats / backgrounds lette da `getGameData`;
     - per chiave tra it.ts ed en.ts;
     - nei moduli `src/data` e `src/utils`, per vicinanza: i 700 caratteri prima della chiave `*It`.
   - Lista chiusa `ECCEZIONI` con file, chiave, numero esatto e motivo: 18 voci miste.
   - Un'eccezione con un numero diverso, o senza più counteract in inglese, fa fallire il test «eccezioni ancora esatte».
2. **Nomi vietati.** «prova / modificatore / rango / livello / grado di controbilanciare» e «… di contrasto…» sono vietati:
   - nei JSON non creature, in it.ts e nei moduli `*It`;
   - nel testo grezzo di tutti i `.ts`/`.tsx` di src/data, utils, components e pages, comprese le mappe con chiave inglese come `classFeatureDescriptionsIt`.
   - «in grado di» e «tentativo di controbilanciare <oggetto>» restano ammessi.
3. Aggiunta a `scripts/test-guardie.mjs` (`GUARDIE_MAIN`).

Visto rosso sullo stato vecchio: 2 test falliti. Verde sul nuovo: 8/8.

## Lista «senso comune» lasciata

28 occorrenze: 22 classificate dallo script e 6 decise a mano. Più «incontrastata» di Uirch, che non comincia con «contrast». Le 48 «counter» e i 5 nomi stanno nelle due sezioni sotto.

Esempi per file:
- **backgrounds**:
  - Heroic Ancestry: «Il contrasto tra i successi fisici e quelli accademici»;
  - Runelord Scholar: «una fonte di contrasto»;
  - Runelord Survivor: «sentimenti contrastanti»;
  - Blight Survivor: «per contrastare la corruzione demoniaca» (EN «methods for combating the demonic corruption»).
- **deities**: Pharimia «unire parti in contrasto»; Enlightened Scholar's Path «contrastare il falso sapere»; Uirch «incontrastata».
- **equipment**:
  - Collar of Empathy «colori contrastanti»;
  - Mudlily «in netto contrasto»;
  - High-contrast Goggles «contrasto maggiore»;
  - Fire and Iceberg ×3 «sensazioni contrastanti»;
  - Ring of Counterspells «disegni geometrici contrastanti».
- **feats**:
  - First Revelation «natura contrastante»;
  - Sow Rumor «voci contrastanti»;
  - Knowledge is Power (Wizard) «che essa debba contrastare» (EN «defend against»);
  - Red-Gold Mortality «energie contrastanti»;
  - Break the Cycle «contrasto di fondo»;
  - Remediate «contrastare forze opposte» (EN «counterbalance»).
- **spells**:
  - Arcane Countermeasure «più facile da contrastare» (EN «defend against»);
  - Charm / Charming Touch «non contrastino con le sue aspettative»;
  - Dread Secret, Miracle «in contrasto con»;
  - Embodiment of Battle «contrastano con l'uso della magia»;
  - Commune with Corazal, Entangle Fate «contrastanti»;
  - Awaken Curse «gli effetti che la contrastano» (EN «disrupting effects»).

## «Counter» meccanici (primo giro; decisi nel secondo giro, sopra)

48 occorrenze, cioè 17 + 1 in equipment, 20 in feats, 10 in spells. Il «contrast…» qui traduce l'inglese «counter» o «countering» / «countered», non «counteract».

Per la regola del brief restano. In parecchi casi è però la stessa meccanica del controbilanciamento, in frasi accanto a un «modificatore di controbilanciamento» già corretto. Per esempio The Teamster: «Il Carrettiere tenta di contrastare la condizione, con un modificatore di controbilanciamento di +31».

Se il coordinatore decide che anche il counter meccanico diventa «controbilanciare», le voci sono queste. In grassetto le meccaniche; le altre sono senso comune vero.
- **equipment**:
  - **Countering Charm**: «Attivazione—Contrasta»;
  - **Horn of Rust** ×2;
  - **Void Shackles**;
  - **The Teamster** ×2;
  - **The Theater**;
  - **The Marriage** ×2;
  - Shatterpoint Ammunition ×3 «contrastare gli oggetti animati»;
  - Quenching ×4 «contrasta gli agenti corrosivi»;
  - Nodachi (equipment-combat).
- **feats**:
  - **Counterspell (Prepared)**;
  - **Counterspell (Spontaneous)** ×2;
  - **Counter Thought**;
  - **Clever Counterspell** ×4;
  - **Sin Counterspell**;
  - **Master's Counterspell** ×2;
  - **Mythic Counterspell**;
  - **Steal Magic** ×2;
  - **Stolen Spell**;
  - **Reverse Curse**;
  - **Crosscurrent Counter**;
  - Predictable!, Chaotic Spell, Elaborate Flourish.
- **spells**:
  - **Elemental Counter** ×8;
  - **Quench**;
  - Restoration «contrasta gli effetti».

## Nomi segnalati (non toccati: li approva l'utente)

- `equipment.it.json` names: «Countering Charm» (+ Greater, Major) = **«Amuleto Contrastante»**. Nella description l'oggetto è chiamato «ciondoli contrastanti»: non torna nemmeno con il nome.
- `spells.it.json` names: «Elemental Counter» = **«Contrasto Elementale»**.
- `translations.ts:1076`: «Counter Thought» = **«Pensiero di Contrasto»**.
- `translations.ts:3487`: «Fiery Retort» = **«Contrasto di Fuoco»**. Retort non è counteract: lo segnalo solo per completezza.
- «High-contrast Goggles» = «Occhiali ad Alto Contrasto» è contrasto vero: va bene.
- Nessun nome con «Contrast…» in `feats.it.json` names.

## Altre segnalazioni del primo giro (tutte risolte nel secondo giro, sopra)

- **Testi delle creature**: 8 «prova / tentativo di controbilanciare»:
  - `creatures-bestiary-texts/lotto-1.it.json:4353` ×2;
  - `creatures-bestiary-texts/lotto-2.it.json:4358`, `:4381`;
  - `creatures-mc-texts/t02.it.json:79`;
  - `creatures-mc-texts/t03.it.json:41`;
  - `creatures-summon-texts/lotto-1.it.json:119`, `:120`.

  La nuova guardia non legge i `creatures-*`, per non pestare i lotti in corso. Se si vuole la regola anche lì, va aggiunta quando i lotti creature sono chiusi.
- **«Grado» o «rango» di controbilanciamento.** `it.ts` `gmCheat.counteract.rank` e calc e `gmCheatCounteract.ts` usano «Grado di controbilanciamento». I testi di gioco usano «rango di controbilanciamento» (44 occorrenze). È da uniformare, se si vuole: non l'ho toccato.
- `src/data/armorRunes.ts:1014`: «identit?», carattere rotto preesistente nella descrizione di un'armatura.

## Comandi eseguiti (con risultato)

- `node analizza.cjs` / `piano.cjs` / `frammenti.cjs` (scratchpad, sola lettura del repo): classificazione e piano delle sostituzioni.
- `npx vitest run src/i18n/glossarioControbilanciare.test.ts --poolOptions.forks.maxForks=2`:
  - sullo stato vecchio: **2 falliti**, 4 passati;
  - dopo: **6/6 verdi**.
- `npx vitest run glossarioControbilanciare + glossarioVietati`: 36/36 verdi.
- `npx vitest run` su 16 file, 167/167 verdi:
  - i18nParity, armorRunes, druidGaps, psychicAmps, psychicAmpDamage, gmCheatCounteract;
  - in `src/data/i18n/`: nomiDuplicati, descrizioniInglesiConNomeIt, nomiOggettiInDescrizione, fixQaO3G2Testi, imbroglioneMagico, rafficaDiColpi, rapierDescriptionIt, spellheartDescriptionsIt, unitaCubicheIt, luoghiGolarion.
- `npx eslint src/i18n/glossarioControbilanciare.test.ts`: pulito.
- `npm run test:guardie` (con il PC libero, da solo): **tutto verde in 246 s**.
  - principale: 64 file, 4284 test passati e 30 saltati, 171 s;
  - audit: 12 file, 160 test, 52 s;
  - isolati: 1 file, 2 test, 23 s.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow <15 file>` (senza `--audit`): **VERDE**.
  - 15 file, tutti nell'area consentita;
  - `tsc -b` 0 errori, eslint 0 problemi su 7 file;
  - chiavi i18n en/it allineate, `src/data/pf2e/` intatto;
  - fixture QA verdi, 4 file di test dei file cambiati verdi.
- **Secondo giro:**
  - `npx vitest run` (maxForks=2) su 10 file: 114/114 verdi.
    - glossarioControbilanciare, GMCheatSheet, gmCheatCounteract;
    - i18nParity, glossarioVietati, monsterTextItScan, nomiDuplicati, descrizioniInglesiConNomeIt, scansioneIt.
  - `npx vitest run --config vitest.isolated.config.ts` (minForks=1, maxForks=2): verdi.
    - summonTexts.orphans, bestiaryTexts.orphans, monsterRowsItScan: 5/5.
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow <22 file>`: **VERDE**.
    - 22 file;
    - `tsc -b` 0 errori, eslint 0 problemi su 8 file;
    - 5 file di test verdi.
- **Terzo giro:**
  - glossarioControbilanciare sullo stato prima delle correzioni: **1 fallito** (12 occorrenze), 8 passati.
  - Dopo, `npx vitest run` (maxForks=2) su 11 file: 125/125 verdi.
    - glossarioControbilanciare, GMCheatSheet, gmCheatCounteract;
    - i18nParity, glossarioVietati, monsterTextItScan, nomiDuplicati, descrizioniInglesiConNomeIt, scansioneIt, unitaCubicheIt, scansioneArticoliIt.
  - Config isolata: summonTexts.orphans, bestiaryTexts.orphans, monsterRowsItScan, 5/5 verdi.
  - Tutti i `.it.json` si leggono.
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow <23 file>`: **VERDE**.
    - 23 file;
    - `tsc -b` 0 errori, eslint 0 problemi su 8 file;
    - 5 file di test verdi.
  - `test:guardie` non rilanciato nel secondo giro: le guardie toccate sono già tra quelle lanciate sopra.
  - Guardia vista rossa? La regola 2 estesa alle creature non è stata provata sui testi vecchi. Però la stessa regex era rossa su «prova di controbilanciare» nel primo giro, e il caso di prova della funzione la copre.

## Checklist

1. Test rosso prima del fix: sì, la guardia era rossa sui testi vecchi (2 test).
2. Stringhe in entrambe le lingue: n.a. Nessuna chiave nuova: solo testi IT corretti; l'EN è invariato.
3. Nomi inglesi nell'interfaccia italiana: n.a. Niente testo inglese introdotto.
4. Slug e `_id`: n.a. L'abbinamento della guardia è per `_id` Foundry, che è la chiave delle descriptions.
5. Livello: n.a. Solo testo.
6. Righe inerti nel pannello situazionale: n.a. Solo un'etichetta del selettore («Prove di controbilanciamento»).
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a. I testi sono gli stessi nelle due schede; ricette sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì. Conteggi ricalcolati sui file dopo il commit, rispetto a `HEAD~1`.
11. Regola dal manuale: n.a. Terminologia del glossario, non regola di gioco. La scelta per le voci miste segue la parola inglese.
12. Advisor: sì, 1 consultazione prima delle correzioni e 1 a fine lavoro (sezione «Advisor»).
13. Estensione ad altri oggetti: n.a. Correzione di testo; ogni voce è nella lista dello script e le eccezioni sono una per una nel test.
14. Test di tutta l'area: sì. Grep dei test per le frasi cambiate; lanciati tutti i test di `src/data/i18n/` e dei moduli toccati.
15. Tutte le strade dello stesso dato: sì. JSON, it.ts e moduli `*It`; i componenti non hanno «contrast…» (grep `.tsx`).
16. Collisioni e doppioni: n.a. Nessuna chiave cambiata.

## Test visti rossi prima del fix

- `src/i18n/glossarioControbilanciare.test.ts › nessun «contrast…» dove l'inglese dice «counteract» (fuori dalle eccezioni)`;
- `src/i18n/glossarioControbilanciare.test.ts › nessun «prova / modificatore / rango / livello di controbilanciare» o «… di contrasto»`.

## Da ricontrollare nel browser

Lingua italiana, a 1440 e a 375. Le ricette 1-5 sono nel browser dei contenuti e non richiedono personaggio. Nessuna fixture QA ha Dissolvi Magia o uno dei talenti toccati (controllato su `G-chierico-L5`). La 6 usa una fixture.

6. **Fabbro di Rune.** Fixture `scripts/qa/fixtures/Q42-runista-rune-ward-L7.json` (Runista QA, livello 7), scheda aperta. Pulsante della classe «Fabbro di Rune», linguetta della panoramica. Atteso:
   - la casella «Rango di controbilanciamento della runa» con valore **4**, cioè metà di 7 per eccesso;
   - prima l'etichetta era «Grado di contrastare della runa»;
   - a 375 l'etichetta, più lunga, va a capo senza uscire dalla casella.

1. **Dissolvi Magia.** `/browse/spells`, cerca «Dissolvi Magia», apri il dettaglio. Atteso: la frase «Tenta una prova di controbilanciamento contro il bersaglio.» e nessun «contrast…».
2. **Rimediare** (talento del chierico, 16°). `/browse/feats`, cerca «Rimediare», apri il dettaglio. Atteso:
   - «…usi il tuo incantesimo guarigione o danno per tentare di controbilanciare un effetto divino nell'area dell'incantesimo.»;
   - resta «per contrastare forze opposte» (senso comune, voluto).
3. **Corno della Ruggine.** `/browse/equipment`, cerca «Corno della Ruggine», apri il dettaglio. Atteso:
   - «con un modificatore di controbilanciamento di +11»;
   - «Se il Corno della Ruggine riesce a controbilanciare una malattia» e «la malattia non viene controbilanciata» (secondo giro);
   - nessun «contrast…» nella voce.
4. **Anello dei Controincantesimi.** `/browse/equipment`, cerca «Anello dei Controincantesimi». Atteso:
   - «Puoi tentare di controbilanciare l'incantesimo che ha fatto scattare l'innesco, usando il rango dell'incantesimo immagazzinato nell'anello e un modificatore di controbilanciamento di +19»;
   - resta «due disegni geometrici contrastanti».
5. **Maledizione Inversa.** `/browse/feats`, cerca «Maledizione Inversa», apri il dettaglio. Atteso:
   - «Ogni volta che hai successo alla prova di controbilanciamento per Contromaledizione, …»;
   - la prima frase è «Quando controbilanci una maledizione o un effetto di sfortuna» (secondo giro).
7. **Promemoria del GM, Controbilanciare** (vista GM, promemoria delle regole, voce «Controbilanciare»). Atteso:
   - la riga «Rango di controbilanciamento: per un incantesimo è il suo rango…»;
   - nel calcolatore «Il tuo rango di controbilanciamento: 3» e «Rango di controbilanciamento del bersaglio: 3»;
   - gli esiti dicono «se il suo rango supera il tuo…»;
   - nessun «grado» riferito al controbilanciamento: «grado di successo» non compare in queste righe.
8. **Contrasto Elementale.** `/browse/spells`, cerca «Contrasto Elementale». Atteso:
   - «Ogni elemento nel ciclo elementale ne controbilancia un altro»;
   - «Puoi perdere un incantesimo di pianta o legno per controbilanciare la terra, …»;
   - nessun «contrast…» nel testo; il titolo resta «Contrasto Elementale».

## Non verificato

- Nessun controllo nel browser: le righe sopra sono da fare.
- Senza ricetta perché non ho trovato una fixture o una via semplice:
  - l'etichetta del selettore `situational.selector.counteract-check`, «Prove di controbilanciamento». Compare solo nella descrizione di un effetto con selettore `counteract-check`, via `effectDescribe` / `selectorLabel`;
  - le descrizioni delle rune di armatura di `armorRunes.ts` (Antimagia, travestimento);
  - i promemoria di chierico (Rimediare, 16°), druido e psichico.
- La regola 1 della guardia (contrast contro counteract), nei moduli, abbina l'inglese per vicinanza: i 700 caratteri prima della chiave `*It`.
  - Un modulo con l'inglese lontano dal testo italiano sfuggirebbe.
  - Le mappe con chiave inglese (`classFeatureDescriptionsIt`…) e i ternari dei componenti non sono abbinati.
  - Quelle mappe le ho controllate a mano con grep: restano solo usi in senso comune o «counter».
  - La regola 2 (nomi vietati) legge invece il testo grezzo di tutti i moduli.
- La regola 1 (contrast contro counteract) non legge le creature: legge solo i JSON con traduzione per `_id`. La regola 2 sì, dal secondo giro.
- «tentativo di controbilanciare» senza oggetto non è nella regola 2: verbo e nome si confondono. Nelle creature l'ho cercato a mano: zero residui.
- Il Matrimonio non ha «counteract» nell'inglese, quindi la regola 1 non lo protegge: i 2 casi corretti sono protetti solo dal report.
- Le creature t13-t15 (branch a parte) non sono controllate. La regola 2 le vedrà al loro merge.

## Advisor

2 consultazioni.
1. Prima delle correzioni. Ha cambiato:
   - il confine di parola (`\bcontrast`);
   - la decisione per parola inglese (counter vs counteract), invece del conteggio per voce;
   - la guardia scritta e vista rossa prima delle correzioni;
   - le eccezioni con il numero esatto;
   - il controllo `@UUID` / `[[…]]` identico prima e dopo;
   - la lista dei TS da rileggere.
2. A fine lavoro. Ha cambiato:
   - la guardia ora legge l'etichetta dei collegamenti, le chiavi `"…It":` tra virgolette e il testo grezzo dei moduli;
   - «in grado di» è escluso, con un caso di prova;
   - la guardia è aggiunta a `scripts/test-guardie.mjs`;
   - trovato e corretto armorRunes:1014, corretto il commento di gmCheatCounteract;
   - controllo delle frasi «di controbilanciamento + oggetto»: 2 trovate, tutte e due corrette in italiano;
   - numeri del report ricalcolati;
   - aggiunta la ricetta del Fabbro di Rune.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: Edit con `old_string`/`new_string` che finiscono con uno spazio (lezione già scritta in `docs/lezioni/modificare-file.md`, 2026-11-26) → con `replace_all` su un JSON grande ha incollato 15 parole («controbilanciatocon»), riprese a mano. Un hook PreToolUse su Edit potrebbe rifiutare `new_string` o `old_string` che iniziano o finiscono con uno spazio.
- Candidato strumento: correzione terminologica di massa nei `*.it.json` → uno script di sola lettura (nello scratchpad o in `scripts/`) che produca il piano di frammenti univoci e il testo atteso, da confrontare dopo gli Edit. Qui ha evitato errori e ha visto subito i casi di spazio perso.
