# Lotto «uniformazioni testi» (2026-12-04)

Sessione delegata dal coordinatore, branch `claude/uniformazioni-testi` (base `origin/lavoro/migliorie-6`, 19073861b). Otto punti, tutti sui testi italiani; nessun cambiamento di comportamento dell'app oltre alle stringhe.

## Esito per punto (conteggi prima → dopo)

| # | Punto | Prima | Dopo | Guardia |
|---|-------|-------|------|---------|
| 1 | Nomi di incantesimo in corsivo con le maiuscole di `spells.it.json` (`<em>guarigione</em>` → `<em>Guarigione</em>`) | 914 minuscoli + 19 con le maiuscole a metà («Forma selvaggia», «Passaggio sicuro»…) | 0 (944 corsivi già giusti) | cricchetto `LIMITE 394` di `formeTestiIt.test.ts` sostituito da un divieto: ogni `<em>…</em>` che coincide (senza badare alle maiuscole) con un nome di `spells.it.json` deve averne le maiuscole esatte, in tutti i JSON italiani, `it.ts` e i moduli `.ts` |
| 2 | Runa Striking nella prosa: «<arma> +N colpo potente» senza preposizione | 215 (`+2 con colpo potente`, `+1 a colpo potente`, `+4 con Colpo Potente (Superiore)`…) | 0 (341 forme giuste) | regola VIETATI «colpo potente con preposizione» in `formeTestiIt.test.ts` |
| 3 | Evocati lotti 1-4 (e bestiario lotti 1-2): minuscola dopo «Successo critico:», «Successo:», «Fallimento:», «Fallimento critico:» | 129 negli evocati + 25 nel bestiario | 0 | `CAPITAL_AFTER_OUTCOME` in `creatureTextGuards.ts` (articoli e parole comuni che aprono la frase; condizioni e nomi propri restano maiuscoli) |
| 4 | Engulf → Inglobare (dove era reso Inghiottire) | vedi elenco sotto | 0 | — (Swallow Whole resta «Inghiottire Intero») |
| 5 | Timberweb Toxin segue «Ragnatela di Legname» | 1 | 0 | — |
| 6 | Heavy Aura (t07, Sarglagon): encumbered = Sovraccarico | 2 «Ingombrata» + 4 altri «Ingombrato/a» + 1 «sovraccarica» minuscolo (e08) | 0 | — |
| 7 | Retributive Strike = «Colpo Punitivo» (decisione utente 2026-12-04, dopo la prima consegna) | 24 «Colpo Retributivo» | 0 | regola VIETATI «Colpo Retributivo» in `formeTestiIt.test.ts` (JSON, it.ts e moduli); in `creatureTextIssues` divieto più «Retributive Strike» nell'inglese → «Colpo Punitivo» nell'italiano |
| 8 | Life Sap ≠ Drain Life | 1 nome («Prosciugare la Vita») | «Logorare la Vita» (approvato dall'utente 2026-12-04) | — |

### Dettaglio dei punti

**1. Corsivi.** File: `classFeatureDescriptionsIt/_comuni.ts, animist.ts, cleric.ts, druid.ts, psychic.ts, summoner.ts`, `actions.it.json`, `backgrounds.it.json`, `equipment-combat.it.json`, `feats.it.json` (72 coppie), `equipment.it.json` (90), `spells.it.json` (216). Le 19 forme con le maiuscole a metà: «Controllare l'acqua» (equipment) e, in spells, Teletrasporto interplanare, Forma selvaggia, Contraccolpo magico, Mente nascosta, Passaggio magico, Velo di riservatezza, Passaggio sicuro, Triplice aspetto, Sfida dell'eroe, Zona elementale, Aggressione protettiva, Egida del guardiano, Saccheggiare la notte, Sollevamento aereo, luce di Dawnflower, Muro cromatico, Ostruzione rituale, Labirinto astrale. Il test confronta con la forma di `spells.it.json`, quindi un nome nuovo scritto diverso dal file degli incantesimi fa fallire la guardia.

**2. Striking.** `equipment-combat.it.json`, `equipment.it.json`, `creatures-mc-texts/t05, t06, t13, t15`, `creatures-bestiary-texts/lotto-2`, `creatures-summon.json` («+1 Staff of Striking» = «Bastone +1 Colpo Potente», nome proprio dell'oggetto: maiuscole tenute). Nei nomi di oggetto in corsivo il resto dopo la cifra è minuscolo: «<em>Guanti Chiodati +3 colpo potente superiore e infuocati superiori</em>», «Pugnale +1 colpo potente e ferente».

**3. Esito in minuscolo.** `creatures-summon-texts/lotto-1..4.it.json`, `creatures-bestiary-texts/lotto-1,2.it.json`. Restano maiuscole le condizioni in apertura («Fallimento: Nauseata 2.», «Fallimento critico: Impreparato…») e i nomi propri.

**4. Engulf.** `translations.ts` (2 voci «Flowing Engulf» → «Inglobare Fluente»), `actions.it.json` (Flowing Engulf: inglobata/inglobare/Inglobare Fluente), `classFeatureDescriptionsIt/summoner.ts` (idem), bestiario lotto-2 («Inglobare (solo forma di melma)», «Inglobare (forma di sciame)»), `equipment.it.json` (Pucker Pickle «ti Inglobi o ti Inghiotta Intero», Bitter «ti Ingloba o ti Inghiotte Intero»), `equipment-combat.it.json` (Hippopotamus Klar: «Fauci Inglobanti»), `feats.it.json` (Oozemorph Dedication: «Inglobato» ×2), `armorRunes.ts` («ti Ingloba o ti Inghiotte Intero», «anche inglobato o inghiottito» ×3, «Se ti sta inghiottendo o inglobando» ×3). `eidolonTemplates.ts` diceva già «Inglobare Fluente».

**5.** Bestiario lotto-1: `"Timberweb Toxin": "Tossina della Ragnatela di Legname"`.

**6.** t07 Heavy Aura: «Ingombrata» → «Sovraccarica» (×2); allineati anche evocati lotto-2 (Haul Away dell'armata di formiche giganti: «è Sovraccarica» ×2) `equipment.it.json` (link Encumbered `{Ingombrato}` → `{Sovraccarico}`) e t07 Hefty Helper del golem («prima di diventare Sovraccarico»). Nei JSON italiani non resta nessun «Ingombrat…»; restano solo messaggi interni degli audit (`src/audit/k9*`, `k10*`) e un titolo di test, fuori ambito.

**7.** Prima consegna: «Colpo Retributivo» ovunque, con guardia. Poi l'utente ha deciso il contrario (2026-12-04): Retributive Strike = **«Colpo Punitivo»** ovunque, Retributive Rune resta «Runa Punitiva». Sostituiti 24 punti: `actions.it.json` (nome dell'azione), `classSpecializationDescriptionsIt.ts`, `championReactionSystem.ts` (`nameIt`), `feats.it.json`, `equipment-combat.it.json` (Piereta), `it.ts` (`gmCheat.monster.retributive-strike.name` e la voce situazionale «Contrattacco Benedetto / Colpo Punitivo»), bestiario lotto-1 («Colpo Punitivo Esaltato»), evocazioni e01/e03/e05/e07/e10; aggiornata l'attesa di `prerequisitesT1It.test.ts` (la resa del prerequisito viene dal nome dell'azione). Ora «Colpo Punitivo» vale sia per Retributive sia per Punishing Strike; «Percossa Retributiva» e «Proiezione Retributiva» (altre capacità) restano. La riga del glossario la aggiorna il coordinatore.

**8. Life Sap** (Gray Death di *Night of the Gray Death*, The Scourge of Woodsedge di PFS 7-10: Colpo con la mano che rende Prosciugato 1, Paralizzato con il fallimento critico). «Prosciugare la Vita» resta a Drain Life (capacità; l'incantesimo è «Risucchio Vitale»).

| Inglese | Proposta | Note |
|---------|----------|------|
| Life Sap | **Logorare la Vita** (consigliata, già applicata nel bestiario lotto-2) | «sap» = consumare a poco a poco; resta distinto da Prosciugare (Drain) e da Risucchio (Drain Life incantesimo) |
| Life Sap | Fiaccare la Vita | più letterario |
| Life Sap | Svuotare la Vita | vicino a «drain», rischio di confusione |
| Life Sap | Sottrarre la Vita | neutro, meno evocativo |

Approvata dall'utente la proposta consigliata «Logorare la Vita» (2026-12-04); `docs/GLOSSARIO-IT.md` riga 343 la aggiorna il coordinatore.

## Aggiunte dal giro completo del coordinatore (su 19073861b)

Fatto prima il merge di `origin/lavoro/migliorie-6` (entrava solo `docs/GLOSSARIO-IT.md`, senza conflitti).

1. **Chiave doppia** (`bestiaryTexts.orphans`, isolati): «Mechanical Vulnerability» del Dig-Widget (PFS 4-07) stava sia in `creatures-evoc-texts/e03.it.json` sia in `creatures-extra-texts/x03.it.json`, con lo stesso italiano salvo «riesce» / «ha successo». Tenuta la copia di e03, tolta quella di x03.
2. **Danni persistenti**: «N danni da <tipo> persistenti» → «N danni persistenti da <tipo>» (glossario riga 65), 10 casi con il numero davanti: e07 (Acrid Bites, acido; Azure Swarm Breath, veleno), e10 (Azure Swarm Breath), `classSpecializationDescriptionsIt.ts` (4: fuoco ×2, sanguinamento, veleno), `pets.ts` (sanguinamento), `thaumaturgeImplementBenefitsIt.ts` (veleno), `it.ts` (fuoco). Ora 0 nello schema di `creatureTextEffettiIt`.
   Poi, su richiesta del coordinatore, anche le frasi senza numero: **47 → 0** («i danni da fuoco persistenti» → «i danni persistenti da fuoco», «danno da veleno persistente» → «danno persistente da veleno»; acido, elettricità, freddo, fuoco, sanguinamento, veleno, vuoto). File: `spells.it.json` (14), `feats.it.json` (12, compresa l'etichetta del link `{Danni Persistenti da Fuoco}`), `equipment.it.json` (4), `equipment-combat.it.json` (3), `backgrounds.it.json` (1), `classSpecializationDescriptionsIt.ts` (6), `classFeatureDescriptionsIt/summoner.ts` (4), `barbarian.ts` (1), `psychic.ts` (1), `alchemistBombs.ts` (1). La stima di «circa 120» del primo giro contava anche le forme con aggettivo («danni mentali persistenti»), che sono già giuste. Non toccati: «danni da schizzo o persistenti» (feats, bomba: splash o persistent, non un tipo) e «danni da aree o danni persistenti» (bestiario). Guardia: regola VIETATI «danni da <tipo> persistenti» in `formeTestiIt.test.ts`, con o senza numero, su JSON, it.ts e moduli.
3. **Whirlwind Form**: aggiunto `'Whirlwind Form': 'Forma di Turbine'` a `EFFECT_NAME_IT_OVERRIDES` (`src/data/effectNamesIt.ts`), così il rimando «Effect: Whirlwind Form» esce «Effetto: Forma di Turbine» come nel testo.

## Revisione #483 (0 alte, 0 medie, 3 basse), corrette

- **B1**: `equipment-combat.it.json`, 8 «+N con runa di colpo potente» sfuggiti al primo giro (la regola cercava «con colpo potente» e «con la runa colpo potente», non «con runa di», e non ammetteva un aggettivo tra cifra e preposizione). Ora «pugnale +1 colpo potente», «pugnale +2 colpo potente superiore», «guisarme +2 colpo potente superiore e infuocate», «spade lunghe +2 colpo potente superiore e vitalizzanti», ecc. (8 → 0). Regola «colpo potente con preposizione» estesa a «runa di/del», «una runa» e un aggettivo tra la cifra e la preposizione; casi aggiunti alle stringhe di prova.
- **B2**: Swallow-Spike (tre gradi) «engulfed or swallowed» / «swallowing or engulfing you»: «venendo inghiottito o avvolto» / «avvolto o inghiottito» / «avvolto o ingoiato» → «venendo inglobato o inghiottito»; «ti sta inghiottendo/ingoiando o avvolgendo» → «ti sta inghiottendo o inglobando» (6 punti). Nella stessa ricerca anche Wand of Hawthorn (2° rango): «che ha inghiottito o ingurgitato il bersaglio» → «che ha inglobato o inghiottito il bersaglio».
- **B3**: Stellar Dance Stance (`actions.it.json`): «Non sei ingombrato» → «Non sei Sovraccarico». Nessun altro «ingombrat…» nei testi italiani.
- Test: `npx vitest run src/i18n/formeTestiIt.test.ts src/i18n/glossarioVietati.test.ts --poolOptions.forks.maxForks=2`: 2 file, 38 test verdi (test:guardie non rilanciato, come indicato dal coordinatore: toccati solo questi JSON e la regola).

## Errore mio durante il lavoro

Al punto 3 le prime sostituzioni avevano `old_string` «Successo: La » e `new_string` «Successo: la »: lo strumento Edit ha tolto lo spazio finale e sono nati 154 casi incollati («Successo: lacreatura», «ilbersaglio», «nessuneffetto», «comeil», «comecon», «ildamibwa», «lopteranodonte», «ilpachicefalosauro», «lamente», «per1 round»). Corretti tutti con sostituzioni che finiscono su una lettera (`: lacreatura` → `: la creatura`); controllo finale: `git diff --word-diff=porcelain` senza nessuna coppia in cui sparisce solo uno spazio, grep degli esiti a 0, `GLUED_ARTICLE_AFTER_OUTCOME` (guardia già esistente) l'avrebbe preso.

Candidato hook: Edit con `new_string` che finisce con uno spazio → avviso (la lezione è già in `docs/lezioni/modificare-file.md` riga 16, errore ripetuto).

Candidato hook: `npx vitest run --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` senza `minForks=1` → RangeError «minThreads and maxThreads must not conflict» (lezione già in `docs/lezioni/test-tipi-lint.md` riga 125); rimedio: aggiungere `--poolOptions.forks.minForks=1`.

## Checklist

- [x] 8 punti fatti, conteggi sopra.
- [x] Guardie: divieto corsivi, divieto preposizione Striking, maiuscola dopo l'esito, divieto di «Colpo Retributivo»; test unitari dei casi giusti/sbagliati.
- [x] Tutti i JSON modificati passano `JSON.parse`.
- [x] Glossario non toccato (Life Sap e Retributive Strike: lo aggiorna il coordinatore).

## Test visti rossi prima del fix

- `formeTestiIt.test.ts` «nomi di incantesimo in corsivo…»: il caso di prova in linea (`<em>guarigione</em>`, `<em>Forma selvaggia</em>`) dà le due voci attese; sui dati prima del fix sarebbero state 933 voci (conteggio dello script di analisi `em1.js`, non dal test).
- `creatureTextGuards.test.ts` «maiuscola dopo l'etichetta dell'esito»: i 5 casi sbagliati in linea falliscono la regola; «Retributive Strike è sempre Colpo Punitivo»: i casi «Colpo Retributivo» danno l'errore; in `formeTestiIt` la regola «Colpo Retributivo» trova le 2 forme della stringa di prova, e sui dati prima della seconda passata avrebbe trovato i 24 punti.

## Comandi

test:guardie: esito verde (prima consegna 184 s; dopo Colpo Punitivo 172 s; dopo merge e aggiunte del coordinatore: verde in 168 s; stato finale, dopo i danni persistenti senza numero: verde in 168 s).

- Danni persistenti senza numero: `npx vitest run src/i18n/formeTestiIt.test.ts src/utils/creatureTextEffettiIt.test.ts src/utils/creatureTextGuards.test.ts src/utils/spellDamageLocalizeScan.test.ts --poolOptions.forks.maxForks=2`: 4 file, 29 test verdi.

- Dopo le aggiunte del coordinatore: `npx vitest run src/utils/creatureTextEffettiIt.test.ts src/i18n/formeTestiIt.test.ts src/utils/creatureTextGuards.test.ts src/utils/summonTexts.test.ts --poolOptions.forks.maxForks=2`: 4 file, 28 test verdi; `npx vitest run --config vitest.isolated.config.ts src/utils/bestiaryTexts.orphans.test.ts src/utils/summonTexts.orphans.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`: 2 file, 3 test verdi.
- Dopo Colpo Punitivo: `formeTestiIt`, `creatureTextGuards`, `prerequisitesT1It`, `championReactionSystem`, `nomiFocalizzazione`, `championSimpleFeats.featId`: 6 file, 273 test verdi.

- `npx vitest run src/i18n/formeTestiIt.test.ts src/utils/creatureTextGuards.test.ts src/utils/summonTexts.test.ts --poolOptions.forks.maxForks=2`: 3 file, 25 test verdi.
- `npm run check:delegato -- --allow "src/**,docs/report/uniformazioni-testi.md" --base origin/lavoro/migliorie-6` (senza `--audit`): area, residui, chiavi i18n, `tsc -b` 0 errori, eslint 0 problemi, fixture QA, test dei file cambiati: tutto OK.
- `JSON.parse` su tutti i JSON modificati: OK.
- Test che citano «colpo potente», corsivi o Inghiottire, non toccati ma letti dai dati cambiati: `npx vitest run src/data/runeGradeNamesIt.test.ts src/utils/bombNoRunes.test.ts src/utils/spellDamageLocalizeScan.test.ts src/utils/pf2eAnnotationParser.test.ts src/utils/pf2e-math.test.ts src/utils/creatureTextGuards.test.ts src/utils/bestiaryFamilies.test.ts --poolOptions.forks.maxForks=2`: 7 file, 208 test verdi.
- Controlli indipendenti dalle liste usate per correggere (script nello scratchpad):
  - tutte le parole maiuscole dopo un'etichetta d'esito in evocati, bestiario e MC: restano solo «Nauseata» (21, condizione) e «Tocco Beffardo» (nome di capacità); nessuna parola comune sfuggita alla lista di `CAPITAL_AFTER_OUTCOME`;
  - coppie `en`/`it` di tutti i `creatures-*`: Engulf senza Swallow mai con «Inghiott», Life Sap/Timberweb/Retributive Strike sempre con la resa giusta, «encumbered» sempre con «Sovraccaric»: trovato e corretto un «diventare sovraccarica» minuscolo in `creatures-evoc-texts/e08` (Pressurized Pool del drago di salamoia).
  - corsivi su parole comuni (Scudo, Sonno, Silenzio, Oscurità, Comando): tutti nomi di incantesimo nel contesto.
- `git fetch`: `origin/lavoro/migliorie-6` non è andato avanti dalla base, quindi i due divieti nuovi (corsivi, preposizione) sono verdi sullo stato di base; se nel frattempo entrano testi nuovi con `<em>nome minuscolo</em>` o «+N con colpo potente», la guardia diventa rossa al merge (voluto).

## Cosa NON è verificato

- Nessun controllo nel browser (solo test e grep).
- Suite completa, `test:isolated`, audit, build e `tsc -b` completo: in CI sulla PR in bozza, come da regole.

## Da ricontrollare nel browser

1. **Corsivi** — scheda in italiano, talenti: apri Castigazione Divina (Divine Castigation, feat `142QRyK2aPIrJu48`) → nel testo «<em>Guarigione</em>» con la G maiuscola. Incantesimi: apri un incantesimo che cita *Forma Selvaggia* → «Forma Selvaggia», non «Forma selvaggia».
2. **Striking** — Sfoglia → Equipaggiamento, Diamante Azlanti (`SmTUq7RUlZAQQHzD`) → «spada lunga +2 colpo potente superiore» (niente «con»).
3. **Esito minuscolo** — in italiano, evoca un Orsogufo (Summon Animal) → carta «Stridio Raggelante»: «Successo: la creatura…», «Fallimento: …» in minuscolo; condizioni ancora maiuscole (Spaventata).
4. **Engulf** — Evocatore con eidolon melma (ooze): capacità «Inglobare Fluente» (feat/azione Flowing Engulf), testo «inglobata/inglobare». Nel GM, Sciame di Nanoschegge (Rage of Elements): «Inglobare (forma di sciame)»; Oozeshard (PFS 6-07, nome in originale): «Inglobare (solo forma di melma)».
5. **Timberweb** — GM, Ragnatela di Legname (Wardens of Wildwood): capacità «Tossina della Ragnatela di Legname».
6. **Heavy Aura** — GM, Sarglagon (Monster Core, nome in originale): Aura Pesante «… è Sovraccarica». Evocazione Armata di Formiche Giganti: Haul Away «è Sovraccarica». Golem (t07) Hefty Helper: «prima di diventare Sovraccarico».
7. **Colpo Punitivo** — evocazione Arconte Lanterna (e01; anche la variante Gestalt in e05): «Colpo Punitivo». Scheda di un Campione della causa Giustizia: la reazione del Campione si chiama «Colpo Punitivo»; GM, promemoria dei mostri: «Colpo Punitivo».
8. **Life Sap** — GM, Gray Death (Night of the Gray Death, nome in originale) o The Scourge of Woodsedge (PFS 7-10): capacità «Logorare la Vita»; una creatura con Drain Life resta «Prosciugare la Vita».

9. **Danni persistenti** — evocazione Pest Drake Swarm (e07; cercala con il nome inglese o con quello italiano della lista): Acrid Bites «2d6 danni persistenti da acido»; Drago della Foresta giovane (e07) o adulto (e10): Azure Swarm Breath «… danni persistenti da veleno». Scheda di un Taumaturgo con l'implemento che dà il fumo: «1d6 danni persistenti da veleno». Sfoglia → Incantesimi, Blood Runs Cold (`Oj36W4SwlVBMMdiX`): «i danni persistenti da freddo» (5 volte); talento Incantesimo Ardente (Burning Spell, `bVng7Mkrj4UnQzLo`): link «Danni Persistenti da Fuoco» e «danni persistenti da fuoco».
10. **Forma di Turbine** — evocazione Uthul (e10): nel testo di Whirlwind Form il rimando all'effetto si legge «Effetto: Forma di Turbine», non «Effetto: Turbine».
11. **Chiave doppia** — GM, Dig-Widget (PFS 4-07): Mechanical Vulnerability ancora tradotta («Se la prova riesce, il congegno scavatore subisce 20 danni senza tipo»).

## Decisioni richieste

- Nessuna. Life Sap = «Logorare la Vita» e Retributive Strike = «Colpo Punitivo» approvati dall'utente (2026-12-04); Retributive Rune resta «Runa Punitiva».
