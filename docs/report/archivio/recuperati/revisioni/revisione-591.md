# Revisione PR #591 (claude/fix-qa-n257-creature, 2bf2fe263)

Base `c37ae8b16`. Sola lettura: niente test lanciati, niente browser. Scansione dei nomi con l'indice delle creature generato in locale (`creature-index.generated.js`, 6121 righe) e le tabelle dei nomi della PR (script nello scratchpad `t591/scan.mjs`).

## RIEPILOGO
**0 alte, 1 media, 5 basse.**

## Media

### M1 — «Primevo / Primeva» contro la decisione dell'utente «Primordiale»
- `src/data/i18n/creatures-summon.json:2093` (`"Primal": "Primevo"`) e `:2111` (`qualifiersByName` → `"Primal": "Primeva"`).
- `docs/GLOSSARIO-IT.md:67`: arcane / divine / occult / primal = arcana / divina / occulta / **primordiale**, «decisione utente 2026-11-13: mai "primeva"». In tutta l'app: `it.ts:1916` `traditions.primal` = «Primordiale», `traits.primal`, `customSpellUi.list.primal`; Primal Warden = «custode primordiale» (glossario, riga 187).
- Casi visibili: «Runa Vivente (Primeva)», «Impersonatore Noppera-bo (Primevo)».
- Fix: `"Primal": "Primordiale"` in `qualifiers` e `"Primal": "Primordiale"` in `qualifiersByName["Living Rune"]` (invariabile; restano Arcana / Divina / Occulta). Aggiornare l'atteso del test `creatureNameQualifiers.test.ts` se si aggiunge un caso Primal. Gli altri tre (Arcano/Divino/Occulto e il femminile della Runa Vivente) sono giusti: `traditions.*` = Arcano / Divino / Occulto.

## Basse

### B1 — Leaping Charge = «Carica Saltata» già in uso, non «Carica con Balzo»
- `creatures-summon.json:2097` `"Leaping Charge": "Carica con Balzo"`.
- `src/data/i18n/creatures-summon-abilities.json:276` `"Leaping Charge": "Carica Saltata"` (nome della capacità nello statblock; anche il testo della bulette dice «la sua Carica Saltata»). La variante «Scarto / Prototipo Forgiacarne (Leaping Charge)» ha proprio la capacità Leaping Charge: nome e capacità devono coincidere.
- Fix: «Carica Saltata».

### B2 — Scorched Earth clipper = «tagliatore» approvato, non «Tagliagarretti»
- `creatures-summon.json:2101` `"Clipper": "Tagliagarretti"`.
- `docs/GLOSSARIO-IT.md:200` (Tranche 2 l67-l69, approvato dal coordinatore 2026-12-05): «Scorched Earth clipper / scout / sharpshooter = **tagliatore / esploratore / tiratore scelto** della Terra Bruciata». Scout ed Sharpshooter coincidono, Clipper no. L'unico uso di Clipper nell'indice è «Scorched Earth Orc (Clipper) (5-6)/(7-8)».
- Fix: «Tagliatore».

### B3 — Heroes' Feast: nome nuovo invece del Remaster già tradotto
- `creatures-summon.json:2099` `"Heroes' Feast": "Banchetto degli Eroi"`. Non esiste in `spells.it.json` (è il nome pre-Remaster).
- Il Remaster è Fortifying Brew = «Intruglio Rinvigorente» (`spells.it.json:664`), e la descrizione italiana della stessa creatura dice già «create durante i rituali di Intruglio Rinvigorente» (`creatures-descriptions/n5c-01.it.json:68`, `spellskein-heroes-feast`). Precedente: gli incantesimi pre-Remaster delle creature prendono il nome Remaster (glossario riga 183, Dimension Door → Trasferire).
- Fix consigliato: «Matassa di Incantesimi (Intruglio Rinvigorente)». Gli altri cinque incantesimi coincidono con `spells.it.json` (Consacrare :305, Controllare il Meteo :315, Dissolvi Magia, Immolazione Divina, Esplosione dell'Eclissi). Anche Shadow Double = «Doppio d'Ombra» (:1348) e Shield = «Scudo» (:1374) coincidono.

### B4 — Leshy di Meliosa: due forme diverse nello stesso gruppo
- `creatures-summon.json:2105`: «Leshy di Bambù Dorato», «Leshy di Caprifoglio Minkaiano», ma «Leshy Menta», «Leshy Glicine».
- Il glossario (riga 199, l58-l60) ha approvato per questo gruppo «leshy di bambù dorato / di caprifoglio». Le quattro varianti di «Leshy di Meliosa (…)» vanno in una forma sola.
- Fix: «Leshy di Menta», «Leshy di Glicine». In alternativa: tutte e quattro senza «di», come le eredità («Leshy Fungo», «Leshy Zucca»), ma allora va cambiata la riga approvata del glossario.

### B5 — «PFS Intro 2» tradotto, mentre le altre sigle di fonte restano
- `creatures-summon.json:2108` `"PFS Intro 2": "PFS Introduzione 2"`. Il report del delegato dice che restano com'erano le sigle di fonte (BB, PFS Q18, One-Shot #4); «PFS Intro 2» è dello stesso tipo (scenario introduttivo della Pathfinder Society). Si vede in «Ghoul (PFS Introduzione 2)».
- Fix: togliere la voce e aggiungere `PFS Intro \d+` a `SOURCE_TAG` del test. Se invece la si vuole tradurre: decisione di nome, non un difetto.

## Punto 1 — Altri termini, controllati e coerenti
- Azioni: Breath Weapon = «Arma a Soffio» (glossario riga 364, `creatures-summon-abilities.json:5`); Reach = «Portata»; Roots = «Radici» (`creatures-bestiary-texts/lotto-1.it.json:2859`).
- Clan Pistol = «Pistola del Clan» (`equipment.it.json:1011`). I sette peccati sono quelli del lotto N2 (glossario riga 453).
- Concordanza su tutto l'indice (63 nomi con i qualificatori nuovi). I sostantivi (Testa Aggiuntiva, Cremisi, Roccia…) non hanno problemi di genere. Gli aggettivi (Artico, Eretico, Posseduto, Arcano…) cadono solo su nomi maschili: Ghast, Sciame di Vespe, Wihsaak Tonante, Impersonatore. Fa eccezione la Runa Vivente, coperta da `qualifiersByName`. «Nidiata di Vermi delle Caverne Larvali (Azzurro / Grigio)» indica la varietà del verme: accettabile.
- Nomi senza resa (Taljjae, Takatorra, Krohan…): `creatureNameIt` traduce la parentesi solo se il nome base è tradotto o lasciato in originale per scelta. Altrimenti resta tutto inglese, come prima.

## Punto 2 — Chiavi inglesi e guardie
- La PR non tocca nessuna chiave inglese: aggiunte solo in `qualifiers`, più la sezione nuova `qualifiersByName`. I testi delle creature restano indicizzati per nome inglese (`creatures: […]`). `creatureNameIt` resta l'unica via di traduzione. La firma pubblica non cambia: `qualifierIt` è interna e riceve il `base`.
- Lettori di `creatures-summon.json` controllati (`creatureNameLots.test.ts`, `creatureDragonKinds.test.ts`, `summonLocalization`, `audit/testoItLib.ts`). Nessuno elenca le sezioni di primo livello. `testoItLib` legge tutte le stringhe del file, quindi anche le nuove.
- Le guardie degli orfani si basano sulle chiavi inglesi, che non cambiano. Il delegato le ha eseguite (config isolata, 4 file verdi). Non le ho rilanciate.
- Guardia nuova `creatureNameQualifiers.test.ts`: valida. Controlla solo `qualifiers`, non `qualifiersByName`: va bene, perché ogni voce per nome ha anche la voce generica.

## Punto 3 — rawDescription dei background
- Il personaggio salva solo `backgroundId` (`types/character.ts:975`) più le scelte, mai l'oggetto `Background`. Export/import, condivisione e cloud non vedono i campi nuovi. `Background` si ricostruisce a ogni chiamata (`backgrounds.ts` `getBackgrounds` → `mapToBackground`), quindi `rawDescriptionIt` c'è sempre dopo `loadContentTranslations` (`applyItalian`, `pf2e-loader.ts:297-299`).
- Pulizia dell'HTML: `RichDescription` non usa `dangerouslySetInnerHTML`. `parseDescriptionBlocks` trasforma il testo in blocchi e li disegna come nodi React di solo testo, `strong` ed `em`. È lo stesso componente di talenti, incantesimi e oggetti (`DetailModal.tsx:110`, `BrowseItemDetailModal.tsx:41`, `FeatBrowser.tsx:1016`). Nessun HTML arriva al DOM.
- Ripieghi: in italiano `rawDescriptionIt || descriptionIt` (testo semplice: un solo paragrafo); in inglese `rawDescription`, che vale `''` se manca e allora si usa `getDescription`. Corretto.
- `rawDescription` copia per riferimento una stringa che il blob tiene già in memoria: nessun costo all'avvio.

## Da ricontrollare nel browser
1. Sfoglia → Background → Acrobata, in italiano e in inglese, a 1440 e a 375: capoversi separati, nessun tag visibile.
2. Un background con elenco puntato (es. uno con «Prerequisiti» o scelte) in Sfoglia: elenco disegnato come lista.
3. GM → Bestiario, cerca «Runa Vivente»: dopo M1, «(Primordiale)», «(Arcana)», «(Divina)», «(Occulta)».
4. GM → Bestiario, «Prototipo Forgiacarne (Carica Saltata)»: il nome della parentesi coincide con la capacità nello statblock.
5. GM → Bestiario, «Matassa di Incantesimi» (tre varianti) e «Orco della Terra Bruciata (Tagliatore) (5-6)».

## Non verificato
- Test, `tsc` e guardie non rilanciati (li riporta il delegato).
- Indice delle creature generato il 2 dicembre in questo worktree. Un nome aggiunto dopo potrebbe sfuggire alla scansione di concordanza (la guardia del delegato usa l'indice aggiornato).
