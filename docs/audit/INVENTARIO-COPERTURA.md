# Inventario della copertura

File **generato** da `node scripts/audit/inventario-copertura.mjs` (non modificarlo a mano). Fonti: generatore dei dati e blob generato, `ruleCoverage.json`, elenco di `test-guardie.mjs`, i `*.test.ts(x)` di `src` esclusi i `*.cert.test.ts(x)` del banco, script di `scripts/qa`, `docs/BUG-REGISTRO.md`.

**Come gira un controllo:** `guardia` = in `test:guardie` (prima di ogni PR) · `audit:effects` = solo lanciando tutti gli audit · `suite` = solo con la suite completa · `a mano` = script da lanciare. La CI parte solo a mano. Il flusso notturno è programmato, ma al momento dell'analisi GitHub Actions non ne avviava i job: da controllare prima di contarci.

**Limiti dell'euristica** (valgono per tutte le tabelle): «controllato» vuol dire che esiste un controllo di quel genere, non che sia corretto o completo.

## Banco di certificazione

Il [giro del banco](../COMANDI.md#giro-intero-del-banco-nella-ci-pubblica) usa il piano di Ladro e Bardo con seme 1, oggi 57 PG più 8 di origini diverse, dal 1° al 20° livello. La guardia `banco/piano.test.ts` verifica inventario e piano. Il workflow [Giro banco](../../.github/workflows/giro-banco.yml) verifica le otto righe di [strati](../../src/certificazione/strati) e la ripetizione in Chromium. Il perimetro è quello dei copioni e delle [eccezioni dichiarate](../../src/certificazione/eccezioni.json). Il verde richiede ogni PG una volta per riga e nessuno scarto residuo.

| Riga | Che cosa verifica |
|---|---|
| `numeri` | Valori ricalcolati e stampati rispetto alle tabelle e alle formule attese, anche dopo aumenti e concessioni. |
| `situazioni` | Condizioni, spunte e modificatori offerti sui tiri, con i relativi effetti sui valori. |
| `scelte` | Posti, prerequisiti, opzioni offerte, concessioni, risposte effettive e varianti tra parti diverse. |
| `proprieta` | Discesa e risalita di livello, salti, ordine, rimozione e ripresa, copie, esportazione e importazione. |
| `scheda` | Nomi e numeri della scheda e della stampa in italiano e inglese. |
| `comandi` | Scheda montata, piano, classe, selettori e dettagli in entrambe le lingue a 1440 e 375 px. |
| `pannelli` | Linguette e comandi di armi, fabbricazione, magia, compagni e azioni di abilità nelle stesse quattro viste. |
| `salvataggio` | Formato, migrazione, ricalcolo e riapertura di ogni archivio, copioni e copertura dei tipi di gesto. |
| `browser` | [Chromium](../../scripts/qa/certificazione.mjs) ripete i gesti sulla build di produzione in inglese a 1440 × 900. Confronta i 20 salvataggi reali e la riapertura con il test. |

Il browser copre il percorso desktop di costruzione. Per il layout mobile, gli altri flussi e la sessione GM restano i controlli QA dedicati. Il banco è descritto a parte e non entra nel calcolo del rischio delle tabelle seguenti.

## Zone per rischio

Rischio = bug storici della zona × **righe senza controllo** (una riga = una categoria o tabella di dati senza alcun test, una coppia categoria×tipo di regola senza verifica per occorrenza, una schermata senza test in italiano né QA di lingua; per la zona layout, senza QA di layout né test sul CSS). Si contano righe e non voci, altrimenti poche categorie enormi decidono tutto. Le zone si sovrappongono (un bug può stare in più zone). «Bug senza controllo» = nessun controllo di quella specie oggi (tabella d); «né test che nomina il bug» = fra quelli, anche nessun test ne cita l'identificativo (nemmeno una regressione fissata);«buco» = trovato a mano dopo che un controllo di quella specie esisteva.

| # | Zona | Bug | senza controllo | senza controllo né test che nomina il bug | senza controllo prima di una PR | buchi (da–a) | Dati scoperti (solo suite) | Regole×categoria senza verifica (occorrenze) | Schermate scoperte | Righe scoperte | Rischio |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Difese, condizioni, buff ed effetti | 73 | 39 | 26 | 39 | 5–8 | 1/7 (3) | 21/44 (315) | 0/9 | 22 | 1606 |
| 2 | Talenti e archetipi | 103 | 40 | 35 | 62 | 4–21 | 0/11 (5) | 14/35 (1495) | 0/8 | 14 | 1442 |
| 3 | Testo italiano a schermo | 136 | 6 | 4 | 6 | 1–99 | 0/17 (0) | 0/0 (0) | 10/156 | 10 | 1360 |
| 4 | Privilegi e sistemi di classe | 34 | 19 | 15 | 19 | 1–4 | 5/24 (8) | 30/30 (2277) | 2/32 | 37 | 1258 |
| 5 | Layout desktop e mobile | 91 | 28 | 20 | 89 | 33–34 | 0/0 (0) | 0/0 (0) | 11/156 | 11 | 1001 |
| 6 | Builder, livelli, ricalcolo, abilità | 47 | 21 | 19 | 21 | 1–10 | 2/12 (6) | 15/15 (163) | 1/12 | 18 | 846 |
| 7 | Background, eredità, stirpi | 19 | 6 | 6 | 9 | 2–9 | 3/9 (1) | 33/55 (387) | 2/7 | 38 | 722 |
| 8 | Compagni, famigli, eidolon, forme di battaglia | 23 | 8 | 6 | 10 | 2–9 | 3/9 (4) | 28/28 (300) | 0/12 | 31 | 713 |
| 9 | Incantesimi | 52 | 29 | 20 | 30 | 3–9 | 2/15 (9) | 5/5 (25) | 1/6 | 8 | 416 |
| 10 | Equipaggiamento e oggetti | 27 | 15 | 11 | 15 | 0–4 | 3/14 (5) | 10/30 (535) | 1/9 | 14 | 378 |
| 11 | Armi, danni, dadi, impulsi | 75 | 46 | 27 | 46 | 7–14 | 0/0 (0) | 0/0 (0) | 1/6 | 1 | 75 |
| 12 | Salvataggio, importazione, cloud | 58 | 13 | 11 | 13 | 1–28 | 0/0 (0) | 0/0 (0) | 0/2 | 0 | 0 |
| 13 | Lato GM (bestiario, editor, difese, sessione) | 35 | 15 | 11 | 18 | 4–14 | 0/8 (5) | 0/0 (0) | 0/17 | 0 | 0 |
| 14 | Dati e strumenti | 24 | 8 | 4 | 8 | 0–2 | 0/0 (0) | 0/0 (0) | 0/0 | 0 | 0 |

Bug in nessuna zona: B438.

Esempi di ciò che è scoperto nelle prime zone:

- **Difese, condizioni, buff ed effetti:** auraEffects
- **Talenti e archetipi:** nessun dato o schermata scoperti (il rischio viene dalle regole)
- **Testo italiano a schermo:** BackgroundBoostModal, ClassSpecializationBrowser, CustomMaterialGradePicker, HeritageSpellModal, KineticistImpulseBrowser, KineticistJunctionBrowser, MagicalItemsPanel, SkillOverlapBonusModal
- **Privilegi e sistemi di classe:** classProgressionsBuilder, classSpecializationRules, customClassRegistry, focusOnlyClassCasting, wizardSchoolDescriptionsIt, KineticistImpulseBrowser, KineticistJunctionBrowser
- **Layout desktop e mobile:** BackgroundBoostModal, ClassSpecializationBrowser, CustomMaterialGradePicker, HeritageSpellModal, KineticistImpulseBrowser, KineticistJunctionBrowser, MagicalItemsPanel, PlanChoiceModal
- **Builder, livelli, ricalcolo, abilità:** classProgressionsBuilder, skills, SkillOverlapBonusModal
- **Background, eredità, stirpi:** ancestryDescriptionsIt, backgrounds, customAncestryLoaded, BackgroundBoostModal, HeritageSpellModal
- **Compagni, famigli, eidolon, forme di battaglia:** familiarAbilitiesIt, familiarCatalog, summonItemSources

### Seconda classifica: bug senza alcun controllo di quella specie

Serve per le zone dove il rischio sopra è basso o zero solo perché non hanno righe da contare (salvataggio, danni e dadi).

| # | Zona | Bug senza controllo | senza controllo prima di una PR | su bug | buchi (da–a) |
|---|---|---|---|---|---|
| 1 | Armi, danni, dadi, impulsi | 46 | 46 | 75 | 7–14 |
| 2 | Talenti e archetipi | 40 | 62 | 103 | 4–21 |
| 3 | Difese, condizioni, buff ed effetti | 39 | 39 | 73 | 5–8 |
| 4 | Incantesimi | 29 | 30 | 52 | 3–9 |
| 5 | Layout desktop e mobile | 28 | 89 | 91 | 33–34 |
| 6 | Builder, livelli, ricalcolo, abilità | 21 | 21 | 47 | 1–10 |
| 7 | Privilegi e sistemi di classe | 19 | 19 | 34 | 1–4 |
| 8 | Lato GM (bestiario, editor, difese, sessione) | 15 | 18 | 35 | 4–14 |
| 9 | Equipaggiamento e oggetti | 15 | 15 | 27 | 0–4 |
| 10 | Salvataggio, importazione, cloud | 13 | 13 | 58 | 1–28 |
| 11 | Compagni, famigli, eidolon, forme di battaglia | 8 | 10 | 23 | 2–9 |
| 12 | Dati e strumenti | 8 | 8 | 24 | 0–2 |
| 13 | Testo italiano a schermo | 6 | 6 | 136 | 1–99 |
| 14 | Background, eredità, stirpi | 6 | 9 | 19 | 2–9 |

## Proposte di audit (non costruite)

Giudizio scritto nello script (`PROPOSALS`). «Bug dello stesso difetto» è una stima letta sul sintomo del registro, non una prova che il controllo li avrebbe visti. Costo in lotti (una sessione delegata).

| Id | Zone | Cosa controlla | Su quali dati | Bug dello stesso difetto | Lotti | Nota |
|---|---|---|---|---|---|---|
| P1 | privilegi-classi, background-eredita, compagni-forme | **Campi delle regole che nessuno legge:** per ogni tipo di regola, i campi presenti nei dati (`force`, `value` di partenza, `priority`, `mode`, `predicate`…) confrontati con quelli che il codice del lettore nomina; un campo non letto va registrato con il motivo (ratchet) | tutte le categorie della tabella (b) | B739 (privilegi) | 1 | è il difetto trovato nella revisione di #333 (`force`, e le sedie accese di partenza nei dati): K16 guarda il tipo, non i campi |
| P2 | privilegi-classi, background-eredita, compagni-forme | **K16 per occorrenza dove oggi non guarda:** per ogni regola di privilegi di classe, privilegi di stirpe e forme di battaglia: personaggio che ha la fonte al livello giusto, ricalcolo, e la regola deve cambiare qualcosa (numero, riga, Colpo) o stare in un elenco col motivo | class-features, ancestry-features, battleForms (le righe «nessuna» della tabella b) | B303 (privilegi), B288 (buff) | 2-3 | le `Strike` dei privilegi di stirpe concessi sono lette dall'app: farle contare lette a K16 (voce `ancestryfeatures`) è nel lotto di P1 (#343), per tipo e non per forma |
| P3 | testo-italiano, gm | **Tutte le schermate montate in italiano:** ogni schermata della tabella (c) senza test in italiano si monta con le fixture; testo visibile, `title`, `aria-label` e segnaposto passano le regole di `scripts/qa/lingua-regole.mjs` più i nomi dei dati rimasti inglesi; ratchet | schermate «niente» in tabella (c), fixture di `scripts/qa/fixtures` | B718 (traduzioni), B721 (traduzioni), B733 (armi-danni), B714 (armi-danni) | 2 | le guardie di oggi leggono dizionari e sorgenti, non ciò che si compone a schermo |
| P4 | layout, gm | **QA di lingua e layout lanciato davvero, e più largo:** un comando locale unico (lingua + layout a 1440 e 375) da lanciare prima di ogni deploy finché Actions è ferma; aggiungere le schermate mancanti, a partire dal lato GM (nessuna nell'elenco) con la sessione finta già usata in `docs/gm-dashboard/layout/harness` | `layout-schermate.mjs` e schermate senza controllo di layout in tabella (c) | B565 (layout-desktop), B566 (layout-desktop), B685 (layout-mobile), B700 (layout-mobile) | 1 (comando) + 1 (schermate GM) | il comando da solo non costa codice nuovo se non il lanciatore |
| P5 | difese-condizioni-buff, armi-danni-dadi, incantesimi | **K10: modificatori × tipi di tiro:** tabella di verità: righe = tipi di tiro, colonne = fonti di modificatore; ogni cella «applicato» o «non applicabile», calcolata col percorso vero di ciascun componente | funzioni dei tiri (armi, incantesimi, impulsi, abilità, TS, Percezione, CA, cura) | B243 (dadi), B729 (buff), B734 (armi-danni) | 3-4 | richiede di estrarre funzioni pure dai pannelli che ricalcolano per conto proprio |
| P6 | armi-danni-dadi, difese-condizioni-buff, builder-ricalcolo, incantesimi | **K9: stesso numero mostrato e usato (compresi attacco e CD degli incantesimi):** coppie dichiarate «valore mostrato» ↔ «valore usato o esportato»: carta e tiro, intestazione e finestra, stampa e blocco statistiche e scheda, Velocità e CA nelle viste desktop e mobile | fixture di `scripts/qa/fixtures`, componenti montati | B737 (persistenza), B735 (armi-danni), B302 (privilegi), B586 (buff) | 3 | il primo lotto utile è carta ↔ tiro ↔ stampa delle armi |
| P7 | background-eredita | **Sweep di background ed eredità:** ognuno applicato a un personaggio: ogni regola e ogni scelta produce un effetto visibile o una riga col nome italiano (estende `backgroundToggleNames`) | backgrounds, heritages, ancestries (le righe «solo il tipo» della tabella b) | B288 (buff), B019 (incantesimi) | 1 | K16 su queste categorie sa solo che il tipo è gestito |
| P8 | talenti, builder-ricalcolo, persistenza | **K14: pochi flussi interi automatici:** 3-4 percorsi (crea e sali di livello; importa ed esporta; riposo e slot; tracker GM) con attese su avvisi, focus e titoli | app in sviluppo, fixture | B694 (builder-livelli), B704 (builder-livelli), B473 (gm-sessione), B680 (persistenza) | 4 | resa bassa per costo: da fare dopo P1-P6 |
| P9 | equipaggiamento | **Oggetti specifici e flussi dell'inventario:** ogni arma, armatura e scudo specifico del catalogo, posseduto e in uso: rune incorporate e aumento apice si vedono nei numeri o la voce sta in un elenco col motivo; più l'invariante di «Compra», «Regala» e «salva opzioni» sulle tre specie: le monete calano se e solo se l'oggetto entra o cambia, e il comando dice quello che fa | getWeapons / getArmor / getShields (voci specifiche), pannelli di armi e difesa e le loro finestre delle opzioni | B164 (equipaggiamento), B493 (equipaggiamento), B731 (equipaggiamento), B681 (equipaggiamento) | 2 | i flussi vanno provati sulle tre specie: B731 era anche in Difesa |
| P10 | dati-tooling | **Controlli incrociati su dati, testi ed elenchi a mano:** tre ratchet: nessuna description caricata conserva markup (`{…}`, `@…[`, `@Embed`); gli elenchi scritti a mano che ripetono i dati (talenti di un archetipo) coincidono con ciò che i dati o le description dicono; ogni ripiego del loader per un valore mancante o sconosciuto è contato, così un caso nuovo si vede | tutte le categorie dopo il loader, elenchi di `src/data/*.ts` | B255 (dati), B221 (dati), B069 (dati) | 1-2 | non cercherebbe i difetti di avvio e di gestione degli errori (B567, B569, B575) |

## Controlli K9, K10, K12, K14 (`ANALISI-BUCHI-AUDIT-2.md`)

| K | Definizione | Esiste oggi? | File | Nota |
|---|---|---|---|---|
| K9 | parità: lo stesso numero calcolato in due posti | non esiste come controllo generale | utils/printSpellsPanelParity, utils/statBlock, utils/specificWeaponCardName, utils/armedTickSync | ci sono casi singoli (per esempio stampa e pannello degli incantesimi, blocco statistiche e scheda), non una tabella dichiarata di coppie «valore mostrato» e «valore usato» per CD, attacco, impulsi, scudo, titolo dei dadi |
| K10 | matrice modificatori × tipi di tiro | non esiste | — | nessun file di test per righe = tipi di tiro e colonne = fonti di modificatore |
| K12 | livello su opzioni e scelte | parziale | audit/featLevelGate.audit, utils/grantedFeatLevels.audit | copre i rilevatori has* e i talenti concessi; non «l'opzione o la scelta compare solo dal livello che la concede». `sweep.audit` è solo un rapporto: non diventa mai rosso per un rilievo |
| K14 | percorsi E2E con Playwright | parziale | scripts/qa/certificazione.mjs, scripts/qa/flussi.mjs | Il giro del banco si avvia a mano. Chromium verifica la costruzione desktop in inglese, i 20 salvataggi e la riapertura di Ladro e Bardo. La costruzione mobile e la sincronizzazione cloud restano fuori dal giro. `qa:flussi` prova separatamente altri percorsi, tra cui riposo e tracker GM con sessione simulata. |

## (a) Categorie di dati

Per le categorie pf2e «controlla» = il test percorre **tutta** la categoria (getter seguito da `filter`/`map`/`forEach`…, ciclo, spread, assegnazione intera, o la cartella letta per intero): un test che cerca una voce sola non conta. Per le tabelle a mano e i JSON italiani è più debole (il test che li importa o li nomina).

| Tipo | Categoria | Voci | Guardie | Audit (audit:effects) | Solo suite | Esito |
|---|---|---|---|---|---|---|
| pf2e | actions | 600 | data/magusItalianNames | — | 4 file | guardia |
| pf2e | ancestries | 54 | components/desktop/backgroundSourceNames, components/desktop/situationalRowNames, utils/italianLiteralPropsScan | audit/ancestry.audit, audit/sweep.audit | 5 file | guardia |
| pf2e | ancestry-features | 55 | audit/ruleCoverage.audit | audit/k16Occorrenze.audit, audit/ruleFields.audit, audit/totmRollOption.audit | 1 file | guardia |
| pf2e | auraEffects | 41 | — | — | — | **niente** |
| pf2e | backgrounds | 547 | components/desktop/backgroundSourceNames, components/desktop/backgroundToggleNames, components/desktop/situationalRowNames +5 | audit/general.audit, audit/situational.audit, audit/sweep.audit +1 | 6 file | guardia |
| pf2e | battleForms | 74 | — | audit/k16Occorrenze.audit | 4 file | audit |
| pf2e | class-features | 882 | audit/featSlugClassFeature.audit, utils/spellDamageLocalizeScan | audit/class.audit | 1 file | guardia |
| pf2e | classes | 29 | audit/classIdText.audit, components/desktop/situationalRowNames, gameDataModuleScan +2 | audit/class.audit, audit/classfeats.audit, audit/classgrants.audit +3 | 8 file | guardia |
| pf2e | conditions | 43 | audit/loader.fidelity.audit | — | 4 file | guardia |
| pf2e | deities | 483 | — | — | 6 file | solo suite |
| pf2e | effects | 408 | audit/loader.fidelity.audit, audit/ruleCoverage.audit, components/desktop/situationalRowNames +1 | audit/totmRollOption.audit | 16 file | guardia |
| pf2e | equipment | 6005 | audit/ruleCoverage.audit, components/desktop/backgroundSourceNames, components/desktop/situationalRowNames +9 | audit/archetype-testmatrix.audit, audit/equipment.audit, audit/k9Names.audit +7 | 50 file | guardia |
| pf2e | familiar-abilities | 101 | — | — | 2 file | solo suite |
| pf2e | feats | 6486 | audit/featLevelGate.audit, audit/featSlugConstants.audit, audit/featSlugOnly.audit +10 | audit/ancestry.audit, audit/archetype-testmatrix.audit, audit/archetype.audit +9 | 78 file | guardia |
| pf2e | heritages | 357 | components/desktop/situationalRowNames, data/heritageDescriptionsIt, utils/originChoiceVariants +1 | audit/ancestry.audit, audit/situational.audit, audit/sweep.audit +1 | 13 file | guardia |
| pf2e | spells | 2036 | data/innateSpellSourcesOrphans, utils/printSpellsPanelParity | audit/formulas.audit | 29 file | guardia |
| pf2e | creature-index | 6121 | data/monsterAbilityGlossary, utils/monsterTextItScan | — | 20 file | guardia |
| custom-items | custom-items/equipment | 2 | audit/classIdText.audit, audit/featSlugOnly.audit, components/desktop/rollAtomChoiceNames +3 | — | 2 file | guardia |
| i18n | actions.it.json | 600 | data/i18n/descrizioniInglesiConNomeIt, data/i18n/nomiDuplicati, data/magusItalianNames +3 | — | 1 file | guardia |
| i18n | backgrounds.it.json | 547 | data/i18n/nomiDuplicati, i18n/distanzeInMetriIt, i18n/glossarioVietati +1 | — | — | guardia |
| i18n | conditions.it.json | 43 | data/i18n/nomiDuplicati, i18n/distanzeInMetriIt, i18n/glossarioVietati +1 | — | — | guardia |
| i18n | creatures-summon-abilities.json | 591 | i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | creatures-summon.json | 614 | i18n/tipoDannoIncollatoIt | — | 1 file | guardia |
| i18n | deities/000-079.it.json | 80 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | deities/080-159.it.json | 80 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | deities/160-239.it.json | 80 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | deities/240-319.it.json | 80 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | deities/320-399.it.json | 79 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | deities/400-480.it.json | 83 | i18n/glossarioVietati, i18n/tipoDannoIncollatoIt | — | — | guardia |
| i18n | equipment-combat.it.json | 1082 | data/i18n/nomiDuplicati, i18n/distanzeInMetriIt, i18n/glossarioVietati +2 | — | 3 file | guardia |
| i18n | equipment.it.json | 6005 | data/i18n/nomiDuplicati, data/runeGradeNamesIt, data/weaponMaterialNames +4 | audit/tabelleMano.audit | 10 file | guardia |
| i18n | feats.it.json | 6485 | data/i18n/descrizioniInglesiConNomeIt, data/i18n/nomiDuplicati, i18n/distanzeInMetriIt +3 | — | 7 file | guardia |
| i18n | spells.it.json | 2033 | data/i18n/descrizioniInglesiConNomeIt, data/i18n/nomiDuplicati, i18n/distanzeInMetriIt +3 | — | 1 file | guardia |
| i18n | creatures-bestiary-texts/ | 2 | i18n/tipoDannoIncollatoIt | — | 2 file | guardia |
| i18n | creatures-summon-texts/ | 4 | i18n/tipoDannoIncollatoIt | — | 4 file | guardia |
| tabella a mano | allyBuffCatalog | 7 | — | — | 20 file | solo suite |
| tabella a mano | ancestryDescriptionsIt | 1 | — | — | — | **niente** |
| tabella a mano | archetypeAdditionalFeats | 4 | — | — | 1 file | solo suite |
| tabella a mano | armorRunes | 6 | data/runeGradeNamesIt | audit/tabelleMano.audit | 4 file | guardia |
| tabella a mano | auraEffects | 1 | — | — | 1 file | solo suite |
| tabella a mano | backgrounds | 3 | — | — | — | **niente** |
| tabella a mano | battleFormMinRank | 1 | — | — | 2 file | solo suite |
| tabella a mano | battleForms | 8 | — | audit/k16Occorrenze.audit | 14 file | audit |
| tabella a mano | classAbilityProgressions | 8 | — | — | 2 file | solo suite |
| tabella a mano | classFeatureFiles | 5 | — | — | 2 file | solo suite |
| tabella a mano | classFeatureNamesIt | 2 | data/i18n/descrizioniInglesiConNomeIt | — | 12 file | guardia |
| tabella a mano | classFeatures | 13 | audit/ruleCoverage.audit, data/i18n/descrizioniInglesiConNomeIt, utils/descriptionResidualMarkupScan +2 | audit/k16ConcessioniPossessori.audit, audit/k16Occorrenze.audit, audit/ruleFields.audit +1 | 32 file | guardia |
| tabella a mano | classGrantedFeats | 6 | data/gameRuleValidator.ratchet, utils/grantedFeatLevels.audit | — | 5 file | guardia |
| tabella a mano | classGrantedSpells | 8 | data/gameRuleValidator.ratchet | — | 2 file | guardia |
| tabella a mano | classMetadata | 11 | utils/grantedFeatLevels.audit, utils/printSpellsPanelParity, utils/recalcIdempotent | audit/k9Shield.audit | 357 file | guardia |
| tabella a mano | classProgressions | 18 | data/gameRuleValidator.ratchet | — | 7 file | guardia |
| tabella a mano | classProgressionsBuilder | 5 | — | — | — | **niente** |
| tabella a mano | classResourceTemplates | 3 | — | — | 2 file | solo suite |
| tabella a mano | classSpecializationDescriptionsIt | 5 | utils/seguiti3ItalianResidue | — | 1 file | guardia |
| tabella a mano | classSpecializationRules | 7 | — | — | — | **niente** |
| tabella a mano | classSpecializations | 10 | components/desktop/situationalRowNames, i18n/distanzeInMetriIt, utils/grantedFeatLevels.audit +1 | audit/k9ParityLib.audit, audit/sweep.audit | 65 file | guardia |
| tabella a mano | creatureIndex | 2 | data/monsterAbilityGlossary, utils/monsterTextItScan | — | 20 file | guardia |
| tabella a mano | customAncestryLoaded | 3 | — | — | — | **niente** |
| tabella a mano | customClassLoaded | 6 | — | — | 1 file | solo suite |
| tabella a mano | customClassRegistry | 1 | — | — | — | **niente** |
| tabella a mano | customGearLoaded | 6 | — | — | — | **niente** |
| tabella a mano | customPackLoaded | 10 | — | — | 1 file | solo suite |
| tabella a mano | customSpellsLoaded | 3 | — | — | — | **niente** |
| tabella a mano | damageTypes | 15 | audit/tipiDanno.audit | — | 3 file | guardia |
| tabella a mano | dataValidator | 6 | data/gameRuleValidator.ratchet | — | — | guardia |
| tabella a mano | dedicationRuleExceptions | 2 | — | — | 1 file | solo suite |
| tabella a mano | deities | 3 | utils/weaponFlatModifiers | — | 22 file | guardia |
| tabella a mano | deityTranslations | 7 | — | — | 4 file | solo suite |
| tabella a mano | devValidation | 1 | data/gameRuleValidator.ratchet | — | — | guardia |
| tabella a mano | devotionSpellSources | 7 | — | audit/textchoices.audit | 4 file | audit |
| tabella a mano | effectLibrary | 9 | audit/loader.fidelity.audit, audit/ruleCoverage.audit, components/desktop/situationalRowNames +1 | audit/totmRollOption.audit | 74 file | guardia |
| tabella a mano | effectNamesIt | 1 | — | — | 1 file | solo suite |
| tabella a mano | eidolonTemplates | 1 | — | — | 2 file | solo suite |
| tabella a mano | errataSystem | 28 | — | — | 7 file | solo suite |
| tabella a mano | familiarAbilitiesIt | 1 | — | — | — | **niente** |
| tabella a mano | familiarCatalog | 1 | — | — | — | **niente** |
| tabella a mano | featSkillGrants | 5 | — | audit/archetype-testmatrix.audit | 2 file | audit |
| tabella a mano | featSupplementRules | 4 | — | audit/textchoices.audit | 2 file | audit |
| tabella a mano | focusOnlyClassCasting | 1 | — | — | — | **niente** |
| tabella a mano | gameDataLoader | 2 | — | — | 1 file | solo suite |
| tabella a mano | gameDataPrefetch | 5 | — | — | 1 file | solo suite |
| tabella a mano | gameDataStore | 7 | gameDataModuleScan | — | 8 file | guardia |
| tabella a mano | gameRuleValidator | 3 | data/gameRuleValidator.ratchet | — | 1 file | guardia |
| tabella a mano | gmCheatCombat | 13 | — | — | 2 file | solo suite |
| tabella a mano | gmCheatCounteract | 10 | — | — | 1 file | solo suite |
| tabella a mano | gmCheatMonsters | 13 | — | — | 2 file | solo suite |
| tabella a mano | gmCheatSheet | 57 | — | — | 4 file | solo suite |
| tabella a mano | gmMonsters | 8 | — | — | 24 file | solo suite |
| tabella a mano | heritageDescriptionsIt | 2 | data/heritageDescriptionsIt, data/i18n/descrizioniInglesiConNomeIt, i18n/glossarioVietati +1 | — | — | guardia |
| tabella a mano | innateSpellSources | 27 | data/innateSpellSourcesOrphans | audit/ancestry.audit, audit/archetype-testmatrix.audit, audit/textchoices.audit | 22 file | guardia |
| tabella a mano | innateSpellSourcesAncestry | 1 | — | — | 2 file | solo suite |
| tabella a mano | innateSpellSourcesArchetype | 1 | — | — | 1 file | solo suite |
| tabella a mano | innateSpellSourcesArchetype2 | 1 | — | — | 1 file | solo suite |
| tabella a mano | innateSpellSourcesClass | 1 | — | — | 1 file | solo suite |
| tabella a mano | innateSpellSourcesFeybound | 1 | — | — | 1 file | solo suite |
| tabella a mano | languages | 9 | — | — | 3 file | solo suite |
| tabella a mano | monsterAbilityGlossary | 12 | data/monsterAbilityGlossary | — | 4 file | guardia |
| tabella a mano | necromancerData | 14 | — | — | 6 file | solo suite |
| tabella a mano | pets | 34 | — | — | 16 file | solo suite |
| tabella a mano | pf2e-loader | 45 | audit/classIdText.audit, audit/featLevelGate.audit, audit/featSlugClassFeature.audit +35 | audit/ancestry.audit, audit/archetype-testmatrix.audit, audit/archetype.audit +25 | 687 file | guardia |
| tabella a mano | remasterAliases.generated | 1 | — | — | 1 file | solo suite |
| tabella a mano | remasterAliases | 2 | — | — | 1 file | solo suite |
| tabella a mano | runesmithRunes | 5 | — | — | 6 file | solo suite |
| tabella a mano | runesmithRunesIt | 3 | — | — | 2 file | solo suite |
| tabella a mano | shieldRunes | 6 | data/runeGradeNamesIt | audit/tabelleMano.audit | 6 file | guardia |
| tabella a mano | skills | 1 | — | — | — | **niente** |
| tabella a mano | spellGrantingItems | 9 | — | — | 4 file | solo suite |
| tabella a mano | spellGrantingItemsFixed | 1 | — | — | 1 file | solo suite |
| tabella a mano | spellPersistentFromText | 7 | — | — | 2 file | solo suite |
| tabella a mano | spellSlotProgression | 12 | — | — | 18 file | solo suite |
| tabella a mano | summonItemSources | 2 | — | — | — | **niente** |
| tabella a mano | tactics | 5 | — | — | 3 file | solo suite |
| tabella a mano | terrainLores | 2 | — | — | — | **niente** |
| tabella a mano | thaumaturgeImplementBenefitsIt | 1 | i18n/distanzeInMetriIt | — | 1 file | guardia |
| tabella a mano | translationChecker | 4 | — | — | — | **niente** |
| tabella a mano | translations | 25 | components/desktop/backgroundSourceNames, components/desktop/rollAtomChoiceNames, data/i18n/descrizioniInglesiConNomeIt +3 | — | 51 file | guardia |
| tabella a mano | treasureByLevel | 2 | — | — | 1 file | solo suite |
| tabella a mano | weaponCriticalSpecialization | 2 | — | — | 1 file | solo suite |
| tabella a mano | weaponMaterials | 10 | data/weaponMaterialNames | audit/tabelleMano.audit | 7 file | guardia |
| tabella a mano | weaponRangeFallback | 1 | — | — | — | **niente** |
| tabella a mano | weaponRunes | 7 | data/runeGradeNamesIt | audit/tabelleMano.audit | 4 file | guardia |
| tabella a mano | wizardSchoolDescriptionsIt | 2 | — | — | — | **niente** |

Riepilogo: con guardia 57 · niente 18 · solo audit 5 · solo suite 42.

## (b) Regole Foundry per categoria

Conteggi dal blob e da `ancestry-features` **senza** errata e regole aggiunte dall'app (K16 conta le regole come le carica il loader: i numeri possono differire). «Verifica K16»: `ogni occorrenza` = tipo parziale con rilevatore in una categoria letta; `solo il tipo` = K16 sa solo che il tipo è gestito, nessuna prova per questa categoria; `nessuna` = lettore dedicato, categoria non letta o tipo non gestito.

**Compagni ed eidolon non hanno regole Foundry in questa tabella:** i loro dati sono scritti a mano (`src/data/pets.ts`, `src/data/eidolonTemplates.ts` e le tabelle nei moduli `src/utils/*Companion*`, `*eidolon*`; la tabella (a) elenca solo quelle di `src/data`). Le abilità del famiglio vengono invece dai dati Foundry (`familiar-abilities`), lette da codice dedicato (`src/utils/familiarEffects.ts`).

### Riepilogo (occorrenze)

| Categoria | ogni occorrenza | solo il tipo | nessuna | ignorata (motivo scritto) | Totale |
|---|---|---|---|---|---|
| actions | 0 | 0 | 163 | 0 | 163 |
| ancestries | 17 | 16 | 0 | 0 | 33 |
| ancestry-features | 0 | 3 | 66 | 0 | 69 |
| auraEffects | 50 | 14 | 0 | 0 | 64 |
| backgrounds | 234 | 111 | 0 | 2 | 347 |
| battleForms | 0 | 0 | 252 | 0 | 252 |
| class-features | 0 | 0 | 2263 | 0 | 2263 |
| classes | 0 | 0 | 14 | 0 | 14 |
| conditions | 0 | 0 | 49 | 0 | 49 |
| effects | 414 | 252 | 0 | 20 | 686 |
| equipment | 1549 | 535 | 0 | 341 | 2425 |
| familiar-abilities | 0 | 0 | 48 | 0 | 48 |
| feats | 3695 | 1495 | 0 | 288 | 5478 |
| heritages | 370 | 191 | 0 | 23 | 584 |
| spells | 0 | 0 | 25 | 0 | 25 |

Chiavi chieste esplicitamente a `getClassFeatureRules` per i privilegi di classe: ActiveEffectLike, AdjustDegreeOfSuccess, AdjustModifier, DamageAlteration, DamageDice, FlatModifier, GrantItem, MultipleAttackPenalty, RollOption.

### Dettaglio

| Categoria | Regola | N | Il motore | Verifica K16 | Altri audit che la nominano |
|---|---|---|---|---|---|
| actions | ActiveEffectLike | 1 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| actions | AdjustDegreeOfSuccess | 3 | categoria non letta dai lettori generici | nessuna | audit/loader.fidelity.audit |
| actions | AdjustModifier | 7 | categoria non letta dai lettori generici | nessuna | audit/rangeRulesLib.audit |
| actions | AdjustStrike | 2 | categoria non letta dai lettori generici | nessuna | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| actions | ChoiceSet | 3 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| actions | CraftingAbility | 2 | categoria non letta dai lettori generici | nessuna | — |
| actions | CreatureSize | 1 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/situational.audit |
| actions | DamageAlteration | 12 | categoria non letta dai lettori generici | nessuna | — |
| actions | DamageDice | 10 | categoria non letta dai lettori generici | nessuna | audit/compagni.audit, audit/rangeRulesLib.audit |
| actions | EphemeralEffect | 1 | categoria non letta dai lettori generici | nessuna | — |
| actions | FlatModifier | 29 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| actions | ItemAlteration | 18 | categoria non letta dai lettori generici | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| actions | Note | 14 | categoria non letta dai lettori generici | nessuna | audit/ruleFieldsLib.audit |
| actions | Resistance | 5 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| actions | RollOption | 55 | categoria non letta dai lettori generici | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| ancestries | ActiveEffectLike | 5 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| ancestries | BaseSpeed | 3 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| ancestries | ChoiceSet | 3 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| ancestries | CreatureSize | 3 | gestita | solo il tipo | audit/ancestry.audit, audit/situational.audit |
| ancestries | GrantItem | 3 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| ancestries | ItemAlteration | 9 | parziale | ogni occorrenza | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| ancestries | RollOption | 5 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| ancestries | Strike | 2 | gestita | solo il tipo | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| ancestry-features | ActiveEffectLike | 4 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| ancestry-features | AdjustDegreeOfSuccess | 2 | categoria non letta dai lettori generici | nessuna | audit/loader.fidelity.audit |
| ancestry-features | AdjustStrike | 1 | categoria non letta dai lettori generici | nessuna | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| ancestry-features | BaseSpeed | 1 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| ancestry-features | ChoiceSet | 5 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| ancestry-features | FlatModifier | 12 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| ancestry-features | GrantItem | 6 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| ancestry-features | Immunity | 1 | gestita | solo il tipo | audit/situational.audit |
| ancestry-features | ItemAlteration | 4 | categoria non letta dai lettori generici | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| ancestry-features | Resistance | 1 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| ancestry-features | RollOption | 9 | categoria non letta dai lettori generici | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| ancestry-features | Sense | 1 | categoria non letta dai lettori generici | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| ancestry-features | Strike | 20 | categoria non letta dai lettori generici | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| ancestry-features | TokenLight | 1 | categoria non letta dai lettori generici | nessuna | audit/ruleFieldsLib.audit |
| ancestry-features | Weakness | 1 | gestita | solo il tipo | audit/situational.audit |
| auraEffects | ActiveEffectLike | 1 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| auraEffects | AdjustModifier | 5 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| auraEffects | AdjustStrike | 2 | parziale | ogni occorrenza | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| auraEffects | DamageAlteration | 4 | parziale | ogni occorrenza | — |
| auraEffects | DamageDice | 2 | parziale | ogni occorrenza | audit/compagni.audit, audit/rangeRulesLib.audit |
| auraEffects | FlatModifier | 34 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| auraEffects | GrantItem | 1 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| auraEffects | Resistance | 9 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| auraEffects | RollOption | 4 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| auraEffects | TempHP | 1 | parziale | ogni occorrenza | — |
| auraEffects | Weakness | 1 | gestita | solo il tipo | audit/situational.audit |
| backgrounds | ActiveEffectLike | 60 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| backgrounds | AdjustDegreeOfSuccess | 1 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| backgrounds | AdjustModifier | 2 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| backgrounds | ChoiceSet | 87 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| backgrounds | CriticalSpecialization | 1 | parziale | ogni occorrenza | — |
| backgrounds | FlatModifier | 27 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| backgrounds | GrantItem | 143 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| backgrounds | MartialProficiency | 3 | gestita | solo il tipo | audit/archetype-testmatrix.audit |
| backgrounds | Note | 2 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| backgrounds | Resistance | 3 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| backgrounds | RollOption | 9 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| backgrounds | Sense | 9 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| battleForms | AdjustModifier | 1 | lettore dedicato | nessuna | audit/rangeRulesLib.audit |
| battleForms | AdjustStrike | 2 | lettore dedicato | nessuna | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| battleForms | Aura | 8 | lettore dedicato | nessuna | — |
| battleForms | BaseSpeed | 3 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| battleForms | BattleForm | 105 | lettore dedicato | nessuna | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| battleForms | ChoiceSet | 15 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| battleForms | CreatureSize | 1 | lettore dedicato | nessuna | audit/ancestry.audit, audit/situational.audit |
| battleForms | DamageAlteration | 2 | lettore dedicato | nessuna | — |
| battleForms | DamageDice | 57 | lettore dedicato | nessuna | audit/compagni.audit, audit/rangeRulesLib.audit |
| battleForms | FlatModifier | 14 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| battleForms | GrantItem | 9 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| battleForms | ItemAlteration | 3 | lettore dedicato | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| battleForms | Note | 22 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| battleForms | Resistance | 5 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| battleForms | RollOption | 4 | lettore dedicato | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| battleForms | Strike | 1 | lettore dedicato | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| class-features | ActiveEffectLike | 496 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| class-features | ActorTraits | 4 | lettore dedicato | nessuna | audit/compagni.audit |
| class-features | AdjustDegreeOfSuccess | 70 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/loader.fidelity.audit |
| class-features | AdjustModifier | 80 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/rangeRulesLib.audit |
| class-features | AdjustStrike | 13 | lettore dedicato | nessuna | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| class-features | Aura | 16 | lettore dedicato | nessuna | — |
| class-features | ChoiceSet | 197 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| class-features | CraftingAbility | 3 | lettore dedicato | nessuna | — |
| class-features | CriticalSpecialization | 32 | lettore dedicato | nessuna | — |
| class-features | DamageAlteration | 20 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | — |
| class-features | DamageDice | 16 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/compagni.audit, audit/rangeRulesLib.audit |
| class-features | EphemeralEffect | 2 | lettore dedicato | nessuna | — |
| class-features | FlatModifier | 80 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| class-features | GrantItem | 395 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| class-features | Immunity | 7 | lettore dedicato | nessuna | audit/situational.audit |
| class-features | ItemAlteration | 422 | lettore dedicato | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| class-features | MartialProficiency | 14 | lettore dedicato | nessuna | audit/archetype-testmatrix.audit |
| class-features | MultipleAttackPenalty | 4 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | — |
| class-features | Note | 75 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| class-features | Resistance | 72 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| class-features | RollOption | 193 | lettore dedicato (chiave chiesta a getClassFeatureRules) | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| class-features | SpecialResource | 2 | lettore dedicato | nessuna | — |
| class-features | SpecialStatistic | 7 | lettore dedicato | nessuna | — |
| class-features | Strike | 35 | lettore dedicato | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| class-features | TokenLight | 1 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| class-features | Weakness | 7 | lettore dedicato | nessuna | audit/situational.audit |
| classes | ActiveEffectLike | 6 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| classes | ChoiceSet | 2 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| classes | MartialProficiency | 3 | lettore dedicato | nessuna | audit/archetype-testmatrix.audit |
| classes | Note | 3 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| conditions | ActiveEffectLike | 3 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| conditions | AdjustDegreeOfSuccess | 1 | lettore dedicato | nessuna | audit/loader.fidelity.audit |
| conditions | FlatModifier | 15 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| conditions | GrantItem | 12 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| conditions | Immunity | 2 | lettore dedicato | nessuna | audit/situational.audit |
| conditions | ItemAlteration | 11 | lettore dedicato | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| conditions | LoseHitPoints | 1 | lettore dedicato | nessuna | — |
| conditions | Note | 2 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| conditions | RollOption | 2 | lettore dedicato | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| effects | ActiveEffectLike | 4 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| effects | AdjustDegreeOfSuccess | 28 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| effects | AdjustModifier | 7 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| effects | AdjustStrike | 1 | parziale | ogni occorrenza | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| effects | Aura | 1 | parziale | ogni occorrenza | — |
| effects | BaseSpeed | 52 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| effects | ChoiceSet | 54 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| effects | CreatureSize | 1 | gestita | solo il tipo | audit/ancestry.audit, audit/situational.audit |
| effects | DamageAlteration | 1 | parziale | ogni occorrenza | — |
| effects | DamageDice | 2 | parziale | ogni occorrenza | audit/compagni.audit, audit/rangeRulesLib.audit |
| effects | FastHealing | 13 | gestita | solo il tipo | audit/situational.audit |
| effects | FlatModifier | 305 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| effects | GrantItem | 4 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| effects | Immunity | 3 | gestita | solo il tipo | audit/situational.audit |
| effects | ItemAlteration | 3 | parziale | ogni occorrenza | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| effects | Note | 10 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| effects | Resistance | 86 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| effects | RollOption | 8 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| effects | RollTwice | 29 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| effects | Sense | 18 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| effects | TempHP | 29 | parziale | ogni occorrenza | — |
| effects | TokenLight | 4 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| effects | TokenMark | 6 | ignorata di proposito | ignorata (motivo scritto) | — |
| effects | Weakness | 17 | gestita | solo il tipo | audit/situational.audit |
| equipment | ActiveEffectLike | 41 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| equipment | ActorTraits | 4 | parziale | ogni occorrenza | audit/compagni.audit |
| equipment | AdjustDegreeOfSuccess | 11 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| equipment | AdjustModifier | 54 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| equipment | AdjustStrike | 30 | parziale | ogni occorrenza | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| equipment | Aura | 86 | parziale | ogni occorrenza | — |
| equipment | BaseSpeed | 19 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| equipment | ChoiceSet | 27 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| equipment | CriticalSpecialization | 8 | parziale | ogni occorrenza | — |
| equipment | DamageAlteration | 16 | parziale | ogni occorrenza | — |
| equipment | DamageDice | 106 | parziale | ogni occorrenza | audit/compagni.audit, audit/rangeRulesLib.audit |
| equipment | DexterityModifierCap | 6 | gestita | solo il tipo | — |
| equipment | EphemeralEffect | 4 | parziale | ogni occorrenza | — |
| equipment | FastHealing | 1 | gestita | solo il tipo | audit/situational.audit |
| equipment | FlatModifier | 1074 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| equipment | GrantItem | 15 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| equipment | Immunity | 7 | gestita | solo il tipo | audit/situational.audit |
| equipment | ItemAlteration | 96 | parziale | ogni occorrenza | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| equipment | Note | 196 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| equipment | Resistance | 104 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| equipment | RollOption | 326 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| equipment | RollTwice | 1 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| equipment | Sense | 19 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| equipment | SpecialStatistic | 3 | ignorata di proposito | ignorata (motivo scritto) | — |
| equipment | Strike | 24 | gestita | solo il tipo | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| equipment | SubstituteRoll | 2 | parziale | ogni occorrenza | — |
| equipment | TempHP | 1 | parziale | ogni occorrenza | — |
| equipment | TokenEffectIcon | 52 | ignorata di proposito | ignorata (motivo scritto) | — |
| equipment | TokenLight | 90 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| equipment | Weakness | 2 | gestita | solo il tipo | audit/situational.audit |
| familiar-abilities | ActiveEffectLike | 2 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| familiar-abilities | ActorTraits | 12 | lettore dedicato | nessuna | audit/compagni.audit |
| familiar-abilities | BaseSpeed | 7 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| familiar-abilities | ChoiceSet | 6 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +7 |
| familiar-abilities | FlatModifier | 2 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype.audit +8 |
| familiar-abilities | GrantItem | 1 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| familiar-abilities | Immunity | 1 | lettore dedicato | nessuna | audit/situational.audit |
| familiar-abilities | Note | 1 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| familiar-abilities | Resistance | 7 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| familiar-abilities | RollOption | 1 | lettore dedicato | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| familiar-abilities | Sense | 6 | lettore dedicato | nessuna | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| familiar-abilities | TokenLight | 2 | lettore dedicato | nessuna | audit/ruleFieldsLib.audit |
| feats | ActiveEffectLike | 792 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| feats | ActorTraits | 41 | parziale | ogni occorrenza | audit/compagni.audit |
| feats | AdjustDegreeOfSuccess | 140 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| feats | AdjustModifier | 94 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| feats | AdjustStrike | 51 | parziale | ogni occorrenza | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| feats | Aura | 23 | parziale | ogni occorrenza | — |
| feats | BaseSpeed | 135 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| feats | ChoiceSet | 332 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| feats | CraftingAbility | 19 | gestita | solo il tipo | — |
| feats | CreatureSize | 11 | gestita | solo il tipo | audit/ancestry.audit, audit/situational.audit |
| feats | CriticalSpecialization | 60 | parziale | ogni occorrenza | — |
| feats | DamageAlteration | 54 | parziale | ogni occorrenza | — |
| feats | DamageDice | 137 | parziale | ogni occorrenza | audit/compagni.audit, audit/rangeRulesLib.audit |
| feats | DexterityModifierCap | 6 | gestita | solo il tipo | — |
| feats | EphemeralEffect | 22 | parziale | ogni occorrenza | — |
| feats | FastHealing | 5 | gestita | solo il tipo | audit/situational.audit |
| feats | FlatModifier | 619 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| feats | GrantItem | 653 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| feats | Immunity | 7 | gestita | solo il tipo | audit/situational.audit |
| feats | ItemAlteration | 996 | parziale | ogni occorrenza | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| feats | MartialProficiency | 94 | gestita | solo il tipo | audit/archetype-testmatrix.audit |
| feats | MultipleAttackPenalty | 5 | gestita | solo il tipo | — |
| feats | Note | 273 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| feats | Resistance | 135 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| feats | RollOption | 581 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| feats | RollTwice | 6 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| feats | Sense | 41 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| feats | SpecialResource | 4 | ignorata di proposito | ignorata (motivo scritto) | — |
| feats | SpecialStatistic | 2 | ignorata di proposito | ignorata (motivo scritto) | — |
| feats | Strike | 114 | gestita | solo il tipo | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| feats | SubstituteRoll | 6 | parziale | ogni occorrenza | — |
| feats | TempHP | 1 | parziale | ogni occorrenza | — |
| feats | TokenEffectIcon | 3 | ignorata di proposito | ignorata (motivo scritto) | — |
| feats | TokenLight | 6 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| feats | Weakness | 10 | gestita | solo il tipo | audit/situational.audit |
| heritages | ActiveEffectLike | 77 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| heritages | ActorTraits | 12 | parziale | ogni occorrenza | audit/compagni.audit |
| heritages | AdjustDegreeOfSuccess | 30 | parziale | ogni occorrenza | audit/loader.fidelity.audit |
| heritages | AdjustModifier | 2 | parziale | ogni occorrenza | audit/rangeRulesLib.audit |
| heritages | AdjustStrike | 1 | parziale | ogni occorrenza | audit/rangeRules.audit, audit/rangeRulesLib.audit |
| heritages | Aura | 1 | parziale | ogni occorrenza | — |
| heritages | BaseSpeed | 26 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +4 |
| heritages | ChoiceSet | 22 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype.audit +7 |
| heritages | CreatureSize | 12 | gestita | solo il tipo | audit/ancestry.audit, audit/situational.audit |
| heritages | DamageDice | 2 | parziale | ogni occorrenza | audit/compagni.audit, audit/rangeRulesLib.audit |
| heritages | FlatModifier | 107 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype.audit +8 |
| heritages | GrantItem | 92 | parziale | ogni occorrenza | audit/ancestry.audit, audit/archetype-testmatrix.audit +3 |
| heritages | ItemAlteration | 46 | parziale | ogni occorrenza | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| heritages | Note | 17 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| heritages | Resistance | 34 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +2 |
| heritages | RollOption | 28 | gestita | solo il tipo | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |
| heritages | Sense | 40 | gestita | solo il tipo | audit/ancestry.audit, audit/archetype-testmatrix.audit +1 |
| heritages | Strike | 27 | gestita | solo il tipo | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| heritages | TokenLight | 6 | ignorata di proposito | ignorata (motivo scritto) | audit/ruleFieldsLib.audit |
| heritages | Weakness | 2 | gestita | solo il tipo | audit/situational.audit |
| spells | DamageAlteration | 13 | categoria non letta dai lettori generici | nessuna | — |
| spells | DamageDice | 8 | categoria non letta dai lettori generici | nessuna | audit/compagni.audit, audit/rangeRulesLib.audit |
| spells | EphemeralEffect | 1 | categoria non letta dai lettori generici | nessuna | — |
| spells | ItemAlteration | 2 | categoria non letta dai lettori generici | nessuna | audit/rangeRulesLib.audit, audit/ruleFieldsLib.audit |
| spells | RollOption | 1 | categoria non letta dai lettori generici | nessuna | audit/auditLib.audit, audit/ordineRicalcolo.audit +5 |

## (c) Pagine, finestre e pannelli

Elenco: `src/pages` e i componenti con nome `*Modal/Panel/Tab/Page/View/Sheet/Browser/Layout/Header/Column/Sidebar/Tracker/Picker/Dialog/Dashboard/Editor` o `GM*`. «Test in italiano» = un test importa il componente, lo renderizza, contiene `'it'` e usa il contesto della lingua (o il dizionario `it`); non prova che il test guardi tutti i testi, e per 6 dei «sì» l'italiano non è impostato in modo riconoscibile (può essere solo un tipo `'en' | 'it'`). Un componente montato solo **dentro** un altro non risulta. «Layout»: un test con happy-dom non misura il layout; contano il QA a mano (`scripts/qa/layout.mjs` e `npm run qa:lingua-layout`, 1440 e 375) e i test che leggono il CSS del componente. «QA lingua» e «QA a mano» contano anche i componenti dichiarati in `CATALOGO[].copre` di `qa:lingua-layout`: è un elenco scritto a mano (la prova automatica dice che la schermata si è aperta, non che ogni componente sia a schermo).

| Lato | Totale | con test in italiano | solo QA lingua | senza niente sull'italiano | nel QA di layout | senza alcun controllo di layout |
|---|---|---|---|---|---|---|
| giocatore | 139 | 65 | 64 | 10 | 128 | 11 |
| GM | 17 | 9 | 8 | 0 | 17 | 0 |

| Lato | Componente | Test in italiano | Altri test che lo importano | Lingua (DOM, a mano) | Layout 1440/375 |
|---|---|---|---|---|---|
| giocatore | components/browse/BrowseItemDetailModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/browse/ContentBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/common/RichTextEditor.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/common/ShareQrModal.tsx | components/common/ShareQrModal.dom | — | sì | QA a mano |
| giocatore | components/desktop/AbilityBoostModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ActionsPanel.tsx | components/desktop/ActionsPanel.search.dom | — | sì | QA a mano |
| giocatore | components/desktop/AlchemistModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/AncestryBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/AnimistModal.tsx | components/desktop/AnimistModal.bozza.dom, components/desktop/AnimistModal.enhancement.dom +1 | 1 file | sì | QA a mano |
| giocatore | components/desktop/ArmorOptionsModal.tsx | audit/tabelleMano.audit, components/desktop/EquipmentOptions +2 | 2 file | sì | QA a mano |
| giocatore | components/desktop/BackgroundBoostModal.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/BackgroundBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/BarbarianModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/BattleFormTab.tsx | components/desktop/BattleFormTab.n09.dom, components/desktop/BattleFormTab | 2 file | sì | QA a mano |
| giocatore | components/desktop/BeastLordModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/BiographyPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/BuffBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ChampionModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CharacterChoiceModal.tsx | utils/planChoices | — | sì | QA a mano |
| giocatore | components/desktop/ClassBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ClassCompanionPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ClassSpecializationBrowser.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/ClericModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CombatColumn.tsx | components/desktop/touchTargets.dom | — | sì | QA a mano |
| giocatore | components/desktop/CombatantStatsEditor.tsx | **niente** | 2 file | sì | QA a mano |
| giocatore | components/desktop/CommanderModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ConditionBrowser.tsx | components/desktop/ConditionBrowser | — | sì | QA a mano |
| giocatore | components/desktop/CraftingPanel.tsx | components/desktop/CraftingPanel | — | sì | QA a mano |
| giocatore | components/desktop/CurrencyEditor.tsx | **niente** | 1 file | sì | QA a mano |
| giocatore | components/desktop/CustomAncestryEditor.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomBuffModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomClassEditor.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomEffectEditor.tsx | components/desktop/CustomPackModal | 1 file | sì | QA a mano |
| giocatore | components/desktop/CustomGearModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomItemModal.tsx | components/desktop/CustomItemModal | — | sì | QA a mano |
| giocatore | components/desktop/CustomMaterialEditor.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomMaterialGradePicker.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/CustomPackModal.tsx | components/desktop/CustomPackModal | 1 file | sì | QA a mano |
| giocatore | components/desktop/CustomPetEditor.tsx | components/desktop/CustomPetEditorLabels | — | sì | QA a mano |
| giocatore | components/desktop/CustomSlotsModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/CustomSpellEditor.tsx | components/desktop/CustomSpellEditor | — | sì | QA a mano |
| giocatore | components/desktop/DeepLoreModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/DefensePanel.tsx | components/desktop/DefensePanelStoredName | 4 file | sì | QA a mano |
| giocatore | components/desktop/DeityBrowser.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/DesktopCharacterLayout.tsx | components/desktop/DesktopCharacterLayout.level.dom | 2 file | sì | QA a mano |
| giocatore | components/desktop/DetailModal.tsx | components/desktop/DetailModal.actionSkill.dom, components/desktop/keyboardControls.dom | 1 file | sì | QA a mano |
| giocatore | components/desktop/DragonDiscipleModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/DruidModal.tsx | **niente** | 1 file | sì | QA a mano |
| giocatore | components/desktop/EffectLibraryPicker.tsx | components/desktop/EffectLibraryPicker.choiceFacts.dom, components/desktop/EffectLibraryPickerDuration.dom +1 | — | sì | QA a mano |
| giocatore | components/desktop/EquipmentBrowser.tsx | components/desktop/ShopWindowsIt.dom | — | sì | QA a mano |
| giocatore | components/desktop/EsotericPolymathModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ExemplarModal.tsx | components/desktop/ExemplarModal.dom, components/desktop/ExemplarModal.ikonCount.dom +1 | — | sì | QA a mano |
| giocatore | components/desktop/FeatBrowser.tsx | audit/sceltaTalentiSelettore.audit, components/desktop/FeatBrowserSelectorsL4 +2 | 8 file | sì | QA a mano |
| giocatore | components/desktop/FeatsPanel.tsx | components/desktop/FeatsPanel.originFixed, components/desktop/keyboardControls.dom +1 | 3 file | sì | QA a mano |
| giocatore | components/desktop/FighterModal.tsx | components/desktop/FighterModal.stanceButton.dom | — | sì | QA a mano |
| GM | components/desktop/GMAddCreaturePopover.tsx | components/desktop/GMAddCreaturePopover | — | sì | QA a mano |
| GM | components/desktop/GMCheatSheet.tsx | components/desktop/GMCheatSheet | — | sì | QA a mano |
| GM | components/desktop/GMCreatureBrowser.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMEffectApplyPopover.tsx | **niente** | 1 file | sì | QA a mano |
| GM | components/desktop/GMEncounterDifficulty.tsx | components/desktop/GMEncounterDifficulty | — | sì | QA a mano |
| GM | components/desktop/GMEncounterLibrary.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMEncounterLibraryBackup.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMEncounterNotes.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMItemLibrary.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMMobileBar.tsx | components/desktop/GMMobileBar | — | sì | QA a mano |
| GM | components/desktop/GMMonsterEditor.tsx | components/desktop/GMMonsterEditor.nameLabel.dom | 1 file | sì | QA a mano |
| GM | components/desktop/GMMonsterStatBlock.tsx | components/desktop/GMMonsterStatBlock.archiveAdjust.dom, components/desktop/GMMonsterStatBlock.damageIcon.dom +4 | 3 file | sì | QA a mano |
| GM | components/desktop/GMQuickLookup.tsx | **niente** | — | sì | QA a mano |
| GM | components/desktop/GMSessionManager.tsx | components/desktop/GMSessionManager.memberActions, layouts/authLoadingState | — | sì | QA a mano |
| GM | components/desktop/GMTreasurePanel.tsx | components/desktop/GMTreasurePanel | — | sì | QA a mano |
| giocatore | components/desktop/GearPanel.tsx | components/desktop/GearPanelGranted, components/desktop/GearPanelGrantedWeapon | 3 file | sì | QA a mano |
| giocatore | components/desktop/GhostModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/GuardianModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/GunslingerArchetypeModal.tsx | components/desktop/ArchetypeModals.it.dom | — | sì | QA a mano |
| giocatore | components/desktop/GunslingerModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/HPManageModal.tsx | components/desktop/HPManageModal.dom, components/desktop/HPManageModal | 1 file | sì | QA a mano |
| giocatore | components/desktop/HeritageBrowser.tsx | components/desktop/HeritageBrowserGroups | — | sì | QA a mano |
| giocatore | components/desktop/HeritageFeatModal.tsx | **niente** | 2 file | sì | QA a mano |
| giocatore | components/desktop/HeritageSpellModal.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/ImpulsePanel.tsx | components/desktop/ImpulsePanel.infusionDamageType.dom, components/desktop/ImpulsePanel | 3 file | sì | QA a mano |
| giocatore | components/desktop/IntBonusSkillModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/InventorModal.tsx | components/desktop/ClassModalsCr13Texts, components/desktop/InventorInvestigatorModals +4 | 1 file | sì | QA a mano |
| giocatore | components/desktop/InvestigatorModal.tsx | components/desktop/InventorInvestigatorModals | — | sì | QA a mano |
| giocatore | components/desktop/KineticistImpulseBrowser.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/KineticistJunctionBrowser.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/KineticistModal.tsx | components/mobile/MobileCharacterSheet | 1 file | sì | QA a mano |
| giocatore | components/desktop/LanguagePickerModal.tsx | components/desktop/LanguagePickerModal | 1 file | sì | QA a mano |
| giocatore | components/desktop/LevelSidebar.tsx | components/common/ActionNotice.dom, components/desktop/LevelSidebar.pending.dom | 3 file | sì | QA a mano |
| giocatore | components/desktop/LevelUpBoostModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/MagicalItemsPanel.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/MagusModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/MonkModal.tsx | components/desktop/MonkModal.ironblood.dom | — | sì | QA a mano |
| giocatore | components/desktop/NecromancerModal.tsx | components/desktop/NecromancerModal | 1 file | sì | QA a mano |
| giocatore | components/desktop/OracleModal.tsx | **niente** | 1 file | sì | QA a mano |
| giocatore | components/desktop/PetsPanel.tsx | components/desktop/PetsPanelCompanionFeats, components/desktop/PetsPanelEdit +6 | 1 file | sì | QA a mano |
| giocatore | components/desktop/PlanChoiceModal.tsx | components/desktop/PlanChoiceModal | — | — | **niente** |
| giocatore | components/desktop/PsycheActionsPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/PsychicAmpPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/PsychicArchetypeModal.tsx | components/desktop/ArchetypeModals.it.dom | — | sì | QA a mano |
| giocatore | components/desktop/PsychicBlastsPanel.tsx | components/desktop/DamageFormula.pannelli | — | sì | QA a mano |
| giocatore | components/desktop/PsychicModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/RangerModal.tsx | components/desktop/ClassModalsCr13Texts, components/desktop/RangerModalCompanionPrey | — | sì | QA a mano |
| giocatore | components/desktop/ResourcesPanel.tsx | components/desktop/ArchetypeModals.it.dom | — | sì | QA a mano |
| giocatore | components/desktop/RestModal.tsx | **niente** | 4 file | sì | QA a mano |
| giocatore | components/desktop/RitualsPanel.tsx | components/desktop/RitualsPanel.it.dom | — | sì | QA a mano |
| giocatore | components/desktop/RogueModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/RunesmithModal.tsx | components/desktop/ClassModalsCr13Texts | 1 file | sì | QA a mano |
| giocatore | components/desktop/SessionPanel.tsx | components/desktop/CombatantConditions, components/desktop/CombatantStatsEditor +4 | 4 file | sì | QA a mano |
| giocatore | components/desktop/SheetInitiativePanel.tsx | components/desktop/SheetInitiativePanel.closed.dom | — | sì | QA a mano |
| giocatore | components/desktop/ShieldOptionsModal.tsx | audit/tabelleMano.audit, components/desktop/EquipmentOptions +2 | 2 file | sì | QA a mano |
| giocatore | components/desktop/SituationalEffectsPanel.tsx | components/desktop/AllyOffersSection, components/desktop/SituationalBackgroundBickering +14 | 4 file | sì | QA a mano |
| giocatore | components/desktop/SkillActionsModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/SkillIncreaseModal.tsx | **niente** | 1 file | sì | QA a mano |
| giocatore | components/desktop/SkillOverlapBonusModal.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/SkillTrainingModal.tsx | components/desktop/skillTrainingOverLimit.dom, utils/planChoices | — | sì | QA a mano |
| giocatore | components/desktop/SorcererModal.tsx | components/desktop/SorcererModalBloodMagic | — | sì | QA a mano |
| giocatore | components/desktop/SpellsPanel.tsx | components/common/ActionNotice.dom, components/desktop/SpellsPanel.castigation.dom +9 | 9 file | sì | QA a mano |
| giocatore | components/desktop/StatsHeader.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/SummonModifiersPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/SummonPickerModal.tsx | components/desktop/SummonPickerModal, components/desktop/SummonPickerSources +1 | 1 file | sì | QA a mano |
| giocatore | components/desktop/SummonerModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/SurvivalHeader.tsx | components/desktop/keyboardControls.dom | — | sì | QA a mano |
| giocatore | components/desktop/SwashbucklerArchetypeModal.tsx | components/desktop/SF2Qa1eModals.dom | — | sì | QA a mano |
| giocatore | components/desktop/SwashbucklerModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/TacticBrowser.tsx | components/desktop/TacticBrowser.dom | — | sì | QA a mano |
| giocatore | components/desktop/TacticsPanel.tsx | components/desktop/TacticsPanel.localized.dom | — | sì | QA a mano |
| giocatore | components/desktop/ThaumaturgeArchetypeModal.tsx | components/desktop/ArchetypeModals.it.dom | — | sì | QA a mano |
| giocatore | components/desktop/ThaumaturgeModal.tsx | components/desktop/SF2Qa1eModals.dom | — | sì | QA a mano |
| giocatore | components/desktop/VariantRulesPanel.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/WeaponOptionsModal.tsx | audit/tabelleMano.audit, components/desktop/EquipmentOptions +6 | 2 file | sì | QA a mano |
| giocatore | components/desktop/WeaponsPanel.tsx | components/desktop/ShopWindowsIt.dom, components/desktop/WeaponCustomDamageType.dom +4 | 8 file | sì | QA a mano |
| giocatore | components/desktop/WerecreatureArchetypeModal.tsx | audit/tabelleMano.audit, components/desktop/WerecreatureNoType +1 | — | sì | QA a mano |
| giocatore | components/desktop/WitchModal.tsx | components/desktop/WitchModal.cauldron.dom | — | sì | QA a mano |
| giocatore | components/desktop/WizardModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/ZodiacSignModal.tsx | **niente** | — | — | **niente** |
| giocatore | components/desktop/gear/BulkTracker.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/impulses/ImpulseDetailModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/impulses/ImpulseProficiencyHeader.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/pets/CompanionView.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/pets/EidolonView.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/pets/FamiliarAbilitiesModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/pets/PetAddModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/spells/FocusSpellsTab.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/spells/InnateSpellsTab.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/spells/RitualsTab.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/desktop/spells/SpellBrowserModal.tsx | **niente** | — | sì | QA a mano |
| giocatore | components/mobile/MobileCharacterSheet.tsx | components/mobile/MobileCharacterSheet.nav.dom, components/mobile/MobileCharacterSheet | 1 file | sì | QA a mano |
| giocatore | components/mobile/MobileInitiativePanel.tsx | components/mobile/MobileInitiativePanel.tiebreak.dom | — | sì | QA a mano |
| giocatore | components/print/PrintSheet.tsx | components/print/PrintSheet.customDamageType.dom, components/print/PrintSheet | — | sì | QA a mano |
| giocatore | pages/BrowsePage.tsx | **niente** | 1 file | sì | QA a mano |
| giocatore | pages/CharacterListPage.tsx | pages/CharacterListPage.import.dom | 1 file | sì | QA a mano |
| giocatore | pages/CharacterSheetPage.tsx | **niente** | 1 file | sì | QA a mano |
| GM | pages/GMMonstersPage.tsx | pages/GMMonstersPage.saveError.dom | — | sì | QA a mano |
| GM | pages/GMSessionPage.tsx | **niente** | — | sì | QA a mano |
| giocatore | pages/HomePage.tsx | **niente** | — | sì | QA a mano |
| giocatore | pages/NotFoundPage.tsx | **niente** | — | sì | QA a mano |

## (d) Registro dei bug

740 bug. **363 non hanno nessun controllo della loro specie che giri prima di una PR** (`test:guardie`); 279 non ne hanno nessuno, in nessun modo. La colonna «Controllo di oggi» dice che **esiste un controllo di quella specie** (per classe, area e, dove scritto, parole della riga): **non** che avrebbe visto quel bug. «Calibrazione» dal registro stesso: 112 sono stati trovati da un audit o da un test; fra 55 e 233 sono stati trovati a mano (qa, utente, revisione) quando un controllo di quella specie esisteva già (limite basso: c'erano tutti i suoi file; alto: ce n'era almeno il primo; confronto per data, non per versione). «Test che nomina il bug» = un test cita l'identificativo (regressione fissata, non un controllo della specie).

### Controlli della mappa

| Id | Cosa | Forza | Classi | Gira | Dal | Ambito |
|---|---|---|---|---|---|---|
| testi-it | scansioni dei testi italiani (parità, glossario, inglese, nomi duplicati, unità, markup) | parziale | traduzione | guardia | 2026-11-09,2026-11-24 | dizionario, JSON delle traduzioni e letterali nel codice; non ciò che si compone a schermo |
| righe-pannello-it | nomi italiani delle righe del pannello situazionale | diretto | traduzione (aree: buff, talenti, traduzioni) | guardia | 2026-11-26,2026-11-27 | solo le righe con interruttore |
| k16 | K16 copertura delle regole Foundry | parziale | regola-sbagliata, calcolato-non-mostrato, interazione-sistemi | guardia | 2026-11-16,2026-11-16 | vede una regola che nessuno legge; non una regola letta male |
| scelte-testo | scelte nel testo senza ChoiceSet | parziale | testo-non-regole | audit:effects | 2026-11-13,2026-11-13 | solo le scelte; durata, frequenza e condizioni scritte nel testo no |
| prerequisiti | prerequisiti dei talenti (ratchet) | diretto | prerequisiti | audit:effects | 2026-11-13,2026-11-13 | prerequisiti di testo non riconosciuti |
| spunte | spunte e sotto-opzioni nel pannello | parziale | suboptions-ui | audit:effects, guardia | 2026-11-13,2026-11-18 | che la spunta o la scelta esista, non che ogni opzione cambi qualcosa |
| id-slug | integrità di id e slug scritti a mano | diretto | id-slug | guardia | 2026-11-06,2026-11-19 | costanti, rilevatori e registri di talenti |
| livello | livello dei talenti (rilevatori, concessi, su e giù) | parziale | livello-builder | guardia | 2026-11-14,2026-11-24 | rilevatori has*, talenti concessi e personaggi di riferimento; non le opzioni offerte sotto livello (K12) |
| stato | stato salvato: ricalcolo ripetuto, andata e ritorno, scritture | parziale | stato-persistenza | guardia, suite | 2026-11-13,2026-11-19 | campi coperti dalla fixture e scritture su storage; non il cloud |
| formule | corpus delle formule e personaggi di riferimento | parziale | formula, dato-a-mano | audit:effects, guardia | 2026-11-13,2026-11-14 | formule dei dati e numeri dei personaggi di riferimento; le tabelle a mano solo dove toccano quei numeri |
| condizioni | fedeltà del loader sulle condizioni | parziale | regola-sbagliata, formula, calcolato-non-mostrato (aree: condizioni) | guardia | 2026-11-13,2026-11-13 | condizioni caricate contro Foundry |
| build | cicli di import, avvio, smoke della build | diretto | build-tooling | a mano, guardia | 2026-11-13,2026-11-22 | cicli, chiusura di avvio; la build vera solo con smoke:build (a mano) |
| layout | layout a 1440 e 375 (Playwright) | parziale | layout | a mano | 2026-11-13,2026-11-13 | a mano: le schermate di layout-schermate.mjs e il catalogo di qa:lingua-layout |
| parita-stampa | parità stampa/pannello degli incantesimi | parziale | calcolato-non-mostrato (aree: incantesimi) | guardia | 2026-11-16,2026-11-16 | un solo caso di parità (K9 non esiste come controllo generale) |

### Incongruenze del registro

10 righe usano valori fuori dalla legenda (contano lo stesso): B434: area fuori legenda «build-tooling»; B438: area fuori legenda «ui-flusso»; B441: area fuori legenda «build-tooling»; B447: area fuori legenda «build-tooling»; B456: area fuori legenda «build-tooling»; B468: area fuori legenda «build-tooling»; B469: area fuori legenda «build-tooling»; B505: area fuori legenda «build-tooling»; B511: area fuori legenda «build-tooling»; B543: area fuori legenda «build-tooling».

### Per area

| Area | Bug | controllo diretto | solo parziale | nessuno | nessuno che gira prima di una PR | trovati a mano con il controllo già presente (da–a) |
|---|---|---|---|---|---|---|
| abilità | 7 | 0 | 5 | 2 | 2 | 0–2 |
| armi-danni | 25 | 1 | 8 | 16 | 16 | 3–6 |
| buff | 33 | 2 | 8 | 23 | 23 | 2–4 |
| build-tooling | 9 | 9 | 0 | 0 | 0 | 0–0 |
| builder-livelli | 35 | 0 | 17 | 18 | 18 | 0–6 |
| compagni | 6 | 0 | 1 | 5 | 5 | 0–0 |
| condizioni | 26 | 2 | 19 | 5 | 5 | 2–3 |
| dadi | 28 | 3 | 8 | 17 | 17 | 2–4 |
| dati | 15 | 6 | 1 | 8 | 8 | 0–2 |
| difese | 14 | 0 | 3 | 11 | 11 | 1–1 |
| equipaggiamento | 27 | 1 | 11 | 15 | 15 | 0–4 |
| gm-sessione | 17 | 2 | 6 | 9 | 9 | 0–4 |
| impulsi | 22 | 0 | 9 | 13 | 13 | 2–4 |
| incantesimi | 52 | 2 | 21 | 29 | 30 | 3–9 |
| layout-desktop | 37 | 1 | 26 | 10 | 36 | 12–12 |
| layout-mobile | 54 | 0 | 36 | 18 | 53 | 21–22 |
| persistenza | 58 | 8 | 37 | 13 | 13 | 1–28 |
| privilegi | 34 | 4 | 11 | 19 | 19 | 1–4 |
| ricalcolo | 5 | 1 | 3 | 1 | 1 | 1–2 |
| talenti | 103 | 23 | 40 | 40 | 62 | 4–21 |
| traduzioni | 132 | 8 | 118 | 6 | 6 | 0–95 |
| ui-flusso | 1 | 0 | 0 | 1 | 1 | 0–0 |

### Per classe

| Classe | Bug | controllo diretto | solo parziale | nessuno | nessuno che gira prima di una PR | trovati a mano con il controllo già presente (da–a) |
|---|---|---|---|---|---|---|
| altro | 21 | 0 | 0 | 21 | 21 | 0–0 |
| build-tooling | 37 | 37 | 0 | 0 | 0 | 0–7 |
| calcolato-non-mostrato | 48 | 0 | 11 | 37 | 37 | 3–3 |
| dato-a-mano | 10 | 0 | 10 | 0 | 0 | 2–6 |
| formula | 28 | 0 | 28 | 0 | 0 | 4–6 |
| id-slug | 16 | 16 | 0 | 0 | 0 | 2–14 |
| interazione-sistemi | 58 | 0 | 4 | 54 | 54 | 1–1 |
| layout | 62 | 0 | 62 | 0 | 62 | 34–34 |
| livello-builder | 34 | 0 | 34 | 0 | 0 | 0–17 |
| prerequisiti | 14 | 14 | 0 | 0 | 14 | 1–1 |
| regola-sbagliata | 98 | 0 | 27 | 71 | 71 | 4–4 |
| stato-persistenza | 67 | 0 | 67 | 0 | 0 | 3–40 |
| suboptions-ui | 17 | 0 | 17 | 0 | 0 | 0–2 |
| testo-non-regole | 26 | 0 | 8 | 18 | 26 | 0–0 |
| traduzione | 126 | 6 | 120 | 0 | 0 | 1–98 |
| ui-flusso | 78 | 0 | 0 | 78 | 78 | 0–0 |

### Voce per voce

| Bug | Area | Classe | Fonte | Audit (al tempo) | Controllo di oggi (specie) | Livello | Gira prima di una PR | Test che nomina il bug |
|---|---|---|---|---|---|---|---|---|
| B001 | persistenza | stato-persistenza | qa | fuori | stato | parziale | sì | sì |
| B002 | persistenza | stato-persistenza | qa | fuori | stato | parziale | sì | sì |
| B003 | equipaggiamento | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B004 | dadi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B005 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B006 | ricalcolo | livello-builder | audit | visto | livello | parziale | sì | — |
| B007 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B008 | dadi | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B009 | condizioni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B010 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B011 | dadi | formula | revisione | fuori | formule | parziale | sì | sì |
| B012 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B013 | incantesimi | formula | revisione | fuori | formule | parziale | sì | — |
| B014 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B015 | impulsi | regola-sbagliata | revisione | mancato | **nessuno** | nessuno | **no** | — |
| B016 | impulsi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B017 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B018 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B019 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B020 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B021 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B022 | condizioni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B023 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B024 | impulsi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B025 | dadi | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B026 | impulsi | regola-sbagliata | revisione | mancato | **nessuno** | nessuno | **no** | — |
| B027 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B028 | impulsi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B029 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B030 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B031 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B032 | incantesimi | calcolato-non-mostrato | revisione | fuori | parita-stampa | parziale | sì | sì |
| B033 | condizioni | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B034 | incantesimi | formula | qa | fuori | formule | parziale | sì | — |
| B035 | dadi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B036 | condizioni | calcolato-non-mostrato | qa | fuori | condizioni | parziale | sì | — |
| B037 | incantesimi | calcolato-non-mostrato | qa | fuori | parita-stampa | parziale | sì | sì |
| B038 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B039 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B040 | dadi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B041 | armi-danni | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B042 | dadi | formula | revisione | fuori | formule | parziale | sì | — |
| B043 | dadi | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B044 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B045 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B046 | condizioni | calcolato-non-mostrato | revisione | fuori | k16, condizioni | parziale | sì | — |
| B047 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B048 | impulsi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B049 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | — |
| B050 | impulsi | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | — |
| B051 | buff | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B052 | buff | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B053 | buff | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B054 | buff | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B055 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B056 | impulsi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B057 | buff | formula | revisione | fuori | formule | parziale | sì | — |
| B058 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B059 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B060 | compagni | regola-sbagliata | revisione | mancato | **nessuno** | nessuno | **no** | — |
| B061 | incantesimi | calcolato-non-mostrato | revisione | fuori | parita-stampa | parziale | sì | sì |
| B062 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B063 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B064 | privilegi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B065 | buff | regola-sbagliata | revisione | fuori | k16 | parziale | sì | — |
| B066 | condizioni | regola-sbagliata | revisione | fuori | k16, condizioni | parziale | sì | — |
| B067 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B068 | buff | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B069 | dati | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B070 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | sì |
| B071 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B072 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B073 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B074 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B075 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B076 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B077 | talenti | suboptions-ui | qa | mancato | spunte | parziale | sì | — |
| B078 | persistenza | stato-persistenza | qa | fuori | stato | parziale | sì | sì |
| B079 | talenti | suboptions-ui | qa | mancato | spunte | parziale | sì | — |
| B080 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B081 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B082 | talenti | suboptions-ui | qa | mancato | spunte | parziale | sì | — |
| B083 | equipaggiamento | suboptions-ui | qa | visto | spunte | parziale | sì | — |
| B084 | talenti | suboptions-ui | qa | mancato | spunte | parziale | sì | — |
| B085 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B086 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | — |
| B087 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B088 | talenti | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B089 | talenti | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B090 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B091 | talenti | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B092 | incantesimi | regola-sbagliata | revisione | visto | **nessuno** | nessuno | **no** | sì |
| B093 | equipaggiamento | interazione-sistemi | revisione | visto | **nessuno** | nessuno | **no** | — |
| B094 | talenti | testo-non-regole | revisione | fuori | scelte-testo | parziale | **no** | — |
| B095 | dadi | interazione-sistemi | qa | visto | **nessuno** | nessuno | **no** | — |
| B096 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B097 | talenti | prerequisiti | qa | fuori | prerequisiti | diretto | **no** | — |
| B098 | equipaggiamento | suboptions-ui | qa | fuori | spunte | parziale | sì | — |
| B099 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B100 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B101 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B102 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B103 | talenti | dato-a-mano | qa | fuori | formule | parziale | sì | — |
| B104 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B105 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B106 | traduzioni | build-tooling | test | fuori | build | diretto | sì | — |
| B107 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B108 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B109 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B110 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | sì |
| B111 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | — |
| B112 | talenti | testo-non-regole | audit | visto | **nessuno** | nessuno | **no** | — |
| B113 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | — |
| B114 | talenti | testo-non-regole | audit | visto | **nessuno** | nessuno | **no** | — |
| B115 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | — |
| B116 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B117 | equipaggiamento | regola-sbagliata | revisione | mancato | k16 | parziale | sì | — |
| B118 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | — |
| B119 | talenti | testo-non-regole | audit | visto | scelte-testo | parziale | **no** | — |
| B120 | equipaggiamento | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B121 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | — |
| B122 | talenti | testo-non-regole | revisione | visto | **nessuno** | nessuno | **no** | sì |
| B123 | talenti | suboptions-ui | utente | mancato | spunte | parziale | sì | — |
| B124 | talenti | testo-non-regole | utente | mancato | scelte-testo | parziale | **no** | — |
| B125 | talenti | regola-sbagliata | utente | mancato | **nessuno** | nessuno | **no** | — |
| B126 | layout-mobile | calcolato-non-mostrato | utente | mancato | **nessuno** | nessuno | **no** | sì |
| B127 | layout-desktop | layout | utente | fuori | layout | parziale | **no** | — |
| B128 | builder-livelli | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B129 | dati | build-tooling | qa | fuori | build | diretto | sì | sì |
| B130 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B131 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B132 | builder-livelli | livello-builder | qa | fuori | livello | parziale | sì | — |
| B133 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B134 | persistenza | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B135 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B136 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B137 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B138 | persistenza | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B139 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B140 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | sì |
| B141 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | — |
| B142 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B143 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B144 | equipaggiamento | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B145 | incantesimi | id-slug | qa | fuori | id-slug | diretto | sì | — |
| B146 | talenti | testo-non-regole | qa | fuori | **nessuno** | nessuno | **no** | — |
| B147 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B148 | difese | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B149 | talenti | prerequisiti | utente | fuori | prerequisiti | diretto | **no** | — |
| B150 | difese | formula | qa | fuori | formule | parziale | sì | sì |
| B151 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B152 | difese | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B153 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B154 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B155 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B156 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B157 | incantesimi | id-slug | qa | fuori | id-slug | diretto | sì | — |
| B158 | compagni | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B159 | talenti | regola-sbagliata | qa | visto | **nessuno** | nessuno | **no** | — |
| B160 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B161 | talenti | regola-sbagliata | qa | mancato | **nessuno** | nessuno | **no** | — |
| B162 | compagni | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B163 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B164 | equipaggiamento | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B165 | equipaggiamento | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B166 | equipaggiamento | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B167 | persistenza | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B168 | equipaggiamento | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B169 | equipaggiamento | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B170 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B171 | buff | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | — |
| B172 | talenti | prerequisiti | qa | fuori | prerequisiti | diretto | **no** | — |
| B173 | persistenza | build-tooling | qa | fuori | build | diretto | sì | — |
| B174 | compagni | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B175 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B176 | dati | build-tooling | test | fuori | build | diretto | sì | sì |
| B177 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B178 | persistenza | stato-persistenza | test | fuori | stato | parziale | sì | — |
| B179 | talenti | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B180 | buff | regola-sbagliata | utente | mancato | **nessuno** | nessuno | **no** | — |
| B181 | talenti | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B182 | ricalcolo | regola-sbagliata | test | fuori | **nessuno** | nessuno | **no** | — |
| B183 | privilegi | id-slug | qa | fuori | id-slug | diretto | sì | — |
| B184 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B185 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B186 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B187 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B188 | privilegi | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B189 | privilegi | dato-a-mano | qa | fuori | formule | parziale | sì | — |
| B190 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B191 | privilegi | id-slug | qa | fuori | id-slug | diretto | sì | — |
| B192 | gm-sessione | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B193 | gm-sessione | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B194 | equipaggiamento | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B195 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B196 | builder-livelli | regola-sbagliata | utente | fuori | **nessuno** | nessuno | **no** | — |
| B197 | difese | calcolato-non-mostrato | utente | fuori | **nessuno** | nessuno | **no** | — |
| B198 | talenti | prerequisiti | utente | fuori | prerequisiti | diretto | **no** | sì |
| B199 | traduzioni | calcolato-non-mostrato | utente | fuori | **nessuno** | nessuno | **no** | — |
| B200 | talenti | calcolato-non-mostrato | utente | fuori | k16 | parziale | sì | — |
| B201 | talenti | prerequisiti | audit | visto | prerequisiti | diretto | **no** | — |
| B202 | buff | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B203 | condizioni | regola-sbagliata | revisione | fuori | condizioni | parziale | sì | — |
| B204 | dati | dato-a-mano | revisione | fuori | formule | parziale | sì | — |
| B205 | talenti | prerequisiti | revisione | fuori | prerequisiti | diretto | **no** | sì |
| B206 | privilegi | dato-a-mano | audit | visto | formule | parziale | sì | — |
| B207 | talenti | formula | audit | visto | formule | parziale | sì | — |
| B208 | privilegi | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B209 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B210 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B211 | impulsi | livello-builder | qa | mancato | livello | parziale | sì | — |
| B212 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B213 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B214 | privilegi | testo-non-regole | audit | visto | **nessuno** | nessuno | **no** | — |
| B215 | privilegi | ui-flusso | qa | mancato | **nessuno** | nessuno | **no** | — |
| B216 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B217 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B218 | privilegi | calcolato-non-mostrato | qa | mancato | **nessuno** | nessuno | **no** | sì |
| B219 | talenti | livello-builder | qa | fuori | livello | parziale | sì | — |
| B220 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B221 | dati | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B222 | talenti | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B223 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B224 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B225 | talenti | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B226 | talenti | prerequisiti | qa | fuori | prerequisiti | diretto | **no** | sì |
| B227 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B228 | builder-livelli | regola-sbagliata | utente | fuori | **nessuno** | nessuno | **no** | — |
| B229 | privilegi | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B230 | talenti | prerequisiti | audit | visto | prerequisiti | diretto | **no** | — |
| B231 | builder-livelli | regola-sbagliata | utente | fuori | **nessuno** | nessuno | **no** | — |
| B232 | builder-livelli | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B233 | talenti | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B234 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B235 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B236 | talenti | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B237 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B238 | privilegi | regola-sbagliata | qa | visto | **nessuno** | nessuno | **no** | — |
| B239 | privilegi | testo-non-regole | qa | visto | **nessuno** | nessuno | **no** | — |
| B240 | privilegi | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B241 | privilegi | testo-non-regole | qa | fuori | **nessuno** | nessuno | **no** | — |
| B242 | layout-desktop | build-tooling | qa | fuori | build | diretto | sì | — |
| B243 | dadi | interazione-sistemi | qa | mancato | **nessuno** | nessuno | **no** | — |
| B244 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B245 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B246 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B247 | privilegi | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B248 | privilegi | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B249 | incantesimi | formula | qa | fuori | formule | parziale | sì | — |
| B250 | incantesimi | testo-non-regole | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B251 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B252 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B253 | privilegi | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B254 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B255 | dati | testo-non-regole | qa | fuori | **nessuno** | nessuno | **no** | — |
| B256 | traduzioni | traduzione | test | visto | testi-it | parziale | sì | — |
| B257 | traduzioni | traduzione | audit | fuori | testi-it | parziale | sì | — |
| B258 | dadi | formula | qa | fuori | formule | parziale | sì | — |
| B259 | traduzioni | formula | qa | fuori | formule | parziale | sì | — |
| B260 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B261 | privilegi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B262 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B263 | persistenza | build-tooling | qa | fuori | build | diretto | sì | sì |
| B264 | talenti | prerequisiti | utente | fuori | prerequisiti | diretto | **no** | sì |
| B265 | builder-livelli | altro | utente | fuori | **nessuno** | nessuno | **no** | — |
| B266 | builder-livelli | altro | utente | fuori | **nessuno** | nessuno | **no** | — |
| B267 | talenti | livello-builder | qa | fuori | livello | parziale | sì | — |
| B268 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B269 | talenti | suboptions-ui | qa | fuori | spunte | parziale | sì | — |
| B270 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B271 | builder-livelli | altro | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B272 | equipaggiamento | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B273 | armi-danni | id-slug | revisione | fuori | id-slug | diretto | sì | sì |
| B274 | equipaggiamento | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B275 | talenti | prerequisiti | utente | fuori | prerequisiti | diretto | **no** | — |
| B276 | buff | interazione-sistemi | utente | mancato | **nessuno** | nessuno | **no** | — |
| B277 | talenti | livello-builder | utente | fuori | livello | parziale | sì | — |
| B278 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B279 | condizioni | calcolato-non-mostrato | revisione | fuori | condizioni | parziale | sì | — |
| B280 | talenti | prerequisiti | utente | fuori | prerequisiti | diretto | **no** | — |
| B281 | layout-desktop | layout | utente | fuori | layout | parziale | **no** | — |
| B282 | incantesimi | stato-persistenza | utente | fuori | stato | parziale | sì | — |
| B283 | persistenza | stato-persistenza | utente | fuori | stato | parziale | sì | — |
| B284 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B285 | builder-livelli | livello-builder | utente | fuori | livello | parziale | sì | — |
| B286 | builder-livelli | regola-sbagliata | utente | fuori | **nessuno** | nessuno | **no** | — |
| B287 | talenti | testo-non-regole | utente | fuori | **nessuno** | nessuno | **no** | — |
| B288 | buff | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B289 | layout-mobile | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B290 | talenti | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | — |
| B291 | buff | altro | qa | mancato | **nessuno** | nessuno | **no** | — |
| B292 | impulsi | formula | qa | fuori | formule | parziale | sì | — |
| B293 | gm-sessione | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | — |
| B294 | gm-sessione | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B295 | equipaggiamento | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B296 | gm-sessione | altro | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B297 | talenti | build-tooling | test | fuori | build | diretto | sì | sì |
| B298 | buff | interazione-sistemi | revisione | fuori | k16 | parziale | sì | — |
| B299 | buff | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B300 | impulsi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B301 | incantesimi | interazione-sistemi | revisione | fuori | k16 | parziale | sì | — |
| B302 | privilegi | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B303 | privilegi | testo-non-regole | revisione | mancato | **nessuno** | nessuno | **no** | — |
| B304 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B305 | dadi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B306 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B307 | buff | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B308 | privilegi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B309 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B310 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B311 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B312 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B313 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B314 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B315 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B316 | condizioni | regola-sbagliata | test | visto | condizioni | parziale | sì | — |
| B317 | condizioni | regola-sbagliata | test | visto | condizioni | parziale | sì | — |
| B318 | condizioni | regola-sbagliata | test | visto | condizioni | parziale | sì | — |
| B319 | condizioni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B320 | condizioni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B321 | impulsi | formula | test | visto | formule | parziale | sì | — |
| B322 | incantesimi | formula | test | visto | formule | parziale | sì | — |
| B323 | impulsi | formula | test | visto | formule | parziale | sì | — |
| B324 | armi-danni | formula | test | visto | formule | parziale | sì | — |
| B325 | incantesimi | formula | revisione | fuori | formule | parziale | sì | sì |
| B326 | dadi | formula | revisione | fuori | formule | parziale | sì | sì |
| B327 | talenti | suboptions-ui | audit | visto | spunte | parziale | sì | sì |
| B328 | talenti | prerequisiti | audit | visto | prerequisiti | diretto | **no** | — |
| B329 | persistenza | stato-persistenza | test | visto | stato | parziale | sì | — |
| B330 | builder-livelli | livello-builder | test | visto | livello | parziale | sì | — |
| B331 | builder-livelli | livello-builder | test | visto | livello | parziale | sì | — |
| B332 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B333 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B334 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B335 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | sì |
| B336 | persistenza | id-slug | revisione | fuori | id-slug | diretto | sì | sì |
| B337 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | sì |
| B338 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | sì |
| B339 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | sì |
| B340 | traduzioni | traduzione | audit | visto | testi-it | parziale | sì | — |
| B341 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B342 | layout-mobile | layout | audit | visto | layout | parziale | **no** | — |
| B343 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B344 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B345 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B346 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B347 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B348 | layout-mobile | layout | audit | visto | layout | parziale | **no** | — |
| B349 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B350 | layout-desktop | layout | audit | visto | layout | parziale | **no** | — |
| B351 | layout-mobile | layout | audit | visto | layout | parziale | **no** | — |
| B352 | buff | interazione-sistemi | audit | visto | k16 | parziale | sì | sì |
| B353 | traduzioni | traduzione | qa | mancato | testi-it | parziale | sì | — |
| B354 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B355 | traduzioni | traduzione | qa | mancato | testi-it | parziale | sì | — |
| B356 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B357 | traduzioni | traduzione | test | visto | testi-it | parziale | sì | sì |
| B358 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B359 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B360 | builder-livelli | livello-builder | qa | fuori | livello | parziale | sì | sì |
| B361 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B362 | talenti | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B363 | builder-livelli | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B364 | incantesimi | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | — |
| B365 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B366 | gm-sessione | build-tooling | test | fuori | build | diretto | sì | — |
| B367 | incantesimi | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B368 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B369 | privilegi | build-tooling | test | fuori | build | diretto | sì | — |
| B370 | armi-danni | formula | revisione | fuori | formule | parziale | sì | — |
| B371 | abilità | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B372 | difese | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B373 | abilità | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B374 | difese | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B375 | difese | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B376 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B377 | abilità | regola-sbagliata | test | fuori | k16 | parziale | sì | sì |
| B378 | incantesimi | livello-builder | test | fuori | livello | parziale | sì | — |
| B381 | abilità | formula | test | fuori | formule | parziale | sì | sì |
| B382 | difese | formula | test | fuori | formule | parziale | sì | sì |
| B379 | incantesimi | formula | test | fuori | formule | parziale | sì | sì |
| B380 | incantesimi | formula | test | fuori | formule | parziale | sì | sì |
| B383 | incantesimi | formula | revisione | fuori | formule | parziale | sì | sì |
| B384 | abilità | dato-a-mano | revisione | fuori | formule | parziale | sì | sì |
| B385 | difese | interazione-sistemi | test | fuori | **nessuno** | nessuno | **no** | sì |
| B386 | talenti | prerequisiti | test | fuori | prerequisiti | diretto | **no** | sì |
| B387 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B388 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B389 | incantesimi | dato-a-mano | revisione | fuori | formule | parziale | sì | — |
| B390 | incantesimi | dato-a-mano | revisione | fuori | formule | parziale | sì | — |
| B391 | abilità | regola-sbagliata | revisione | fuori | k16 | parziale | sì | sì |
| B392 | incantesimi | dato-a-mano | revisione | fuori | formule | parziale | sì | — |
| B393 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | sì |
| B394 | difese | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B395 | abilità | stato-persistenza | revisione | fuori | stato | parziale | sì | sì |
| B396 | incantesimi | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B397 | armi-danni | regola-sbagliata | test | fuori | k16 | parziale | sì | sì |
| B398 | armi-danni | regola-sbagliata | test | fuori | **nessuno** | nessuno | **no** | sì |
| B399 | armi-danni | regola-sbagliata | test | fuori | **nessuno** | nessuno | **no** | sì |
| B400 | armi-danni | interazione-sistemi | test | fuori | **nessuno** | nessuno | **no** | sì |
| B401 | armi-danni | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B402 | armi-danni | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B403 | armi-danni | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B404 | armi-danni | testo-non-regole | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B405 | difese | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B406 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B407 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B408 | armi-danni | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B409 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B410 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B411 | traduzioni | traduzione | utente | fuori | testi-it | parziale | sì | — |
| B412 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B413 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B414 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B415 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B416 | dadi | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B417 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B419 | incantesimi | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B420 | impulsi | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B421 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B418 | equipaggiamento | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B422 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B423 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B424 | talenti | altro | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B425 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B426 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B427 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B428 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B429 | traduzioni | traduzione | utente | fuori | testi-it | parziale | sì | — |
| B430 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B431 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B432 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B433 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B434 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B435 | incantesimi | calcolato-non-mostrato | qa | fuori | parita-stampa | parziale | sì | — |
| B436 | incantesimi | layout | qa | fuori | layout | parziale | **no** | — |
| B437 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B438 | ui-flusso | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B439 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B440 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B441 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B442 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B443 | layout-mobile | layout | revisione | fuori | layout | parziale | **no** | — |
| B444 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B445 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B446 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B447 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B448 | dadi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B449 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B450 | gm-sessione | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B451 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B452 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B453 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B454 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B455 | dadi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B456 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B457 | dadi | formula | revisione | fuori | formule | parziale | sì | — |
| B458 | buff | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B459 | buff | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B460 | buff | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B461 | gm-sessione | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B462 | gm-sessione | altro | qa | fuori | **nessuno** | nessuno | **no** | — |
| B463 | dadi | interazione-sistemi | qa | fuori | **nessuno** | nessuno | **no** | — |
| B464 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B465 | dadi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B466 | buff | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B467 | gm-sessione | testo-non-regole | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B468 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B469 | build-tooling | build-tooling | test | fuori | build | diretto | sì | sì |
| B470 | gm-sessione | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B471 | buff | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B472 | gm-sessione | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B473 | gm-sessione | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B474 | gm-sessione | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B475 | condizioni | regola-sbagliata | utente | fuori | condizioni | parziale | sì | sì |
| B476 | condizioni | regola-sbagliata | utente | fuori | condizioni | parziale | sì | sì |
| B477 | persistenza | build-tooling | test | fuori | build | diretto | sì | sì |
| B478 | dadi | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B479 | traduzioni | build-tooling | test | fuori | build | diretto | sì | — |
| B480 | dati | build-tooling | test | fuori | build | diretto | sì | — |
| B481 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B482 | impulsi | regola-sbagliata | utente | fuori | k16 | parziale | sì | — |
| B483 | dati | build-tooling | test | fuori | build | diretto | sì | — |
| B484 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B485 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B486 | dadi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B487 | compagni | ui-flusso | utente | fuori | **nessuno** | nessuno | **no** | — |
| B488 | buff | regola-sbagliata | audit | fuori | k16 | parziale | sì | — |
| B489 | buff | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B490 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | sì |
| B491 | equipaggiamento | regola-sbagliata | audit | visto | k16 | parziale | sì | — |
| B492 | talenti | regola-sbagliata | audit | visto | **nessuno** | nessuno | **no** | — |
| B493 | equipaggiamento | regola-sbagliata | audit | visto | **nessuno** | nessuno | **no** | — |
| B494 | difese | regola-sbagliata | audit | visto | **nessuno** | nessuno | **no** | — |
| B495 | equipaggiamento | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B496 | difese | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B497 | equipaggiamento | livello-builder | qa | fuori | livello | parziale | sì | — |
| B498 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B499 | talenti | prerequisiti | qa | fuori | prerequisiti | diretto | **no** | sì |
| B500 | equipaggiamento | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B501 | armi-danni | regola-sbagliata | revisione | fuori | k16 | parziale | sì | sì |
| B502 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B503 | equipaggiamento | livello-builder | qa | fuori | livello | parziale | sì | sì |
| B504 | incantesimi | interazione-sistemi | test | fuori | **nessuno** | nessuno | **no** | — |
| B505 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B506 | buff | build-tooling | test | fuori | build | diretto | sì | — |
| B507 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B508 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B509 | compagni | altro | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B510 | dadi | interazione-sistemi | utente | fuori | **nessuno** | nessuno | **no** | — |
| B511 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B512 | privilegi | formula | test | fuori | formule | parziale | sì | — |
| B513 | impulsi | livello-builder | utente | fuori | livello | parziale | sì | — |
| B514 | impulsi | calcolato-non-mostrato | utente | fuori | **nessuno** | nessuno | **no** | — |
| B515 | impulsi | regola-sbagliata | utente | fuori | **nessuno** | nessuno | **no** | — |
| B516 | buff | altro | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B517 | armi-danni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B518 | dadi | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B519 | traduzioni | testo-non-regole | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B520 | impulsi | formula | revisione | fuori | formule | parziale | sì | — |
| B521 | impulsi | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B522 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B523 | buff | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B524 | ricalcolo | formula | revisione | fuori | formule | parziale | sì | — |
| B525 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B526 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B527 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B528 | impulsi | formula | qa | fuori | formule | parziale | sì | — |
| B529 | buff | dato-a-mano | qa | fuori | formule | parziale | sì | — |
| B530 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B531 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | sì |
| B532 | traduzioni | traduzione | qa | fuori | testi-it, righe-pannello-it | diretto | sì | sì |
| B533 | layout-desktop | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B534 | buff | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B535 | ricalcolo | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B536 | traduzioni | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B537 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B538 | builder-livelli | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B539 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B540 | traduzioni | testo-non-regole | test | fuori | **nessuno** | nessuno | **no** | — |
| B541 | buff | testo-non-regole | test | fuori | **nessuno** | nessuno | **no** | — |
| B542 | impulsi | regola-sbagliata | utente | mancato | **nessuno** | nessuno | **no** | — |
| B543 | build-tooling | build-tooling | test | fuori | build | diretto | sì | — |
| B544 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B545 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B546 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B547 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B548 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B549 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B550 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B551 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B552 | persistenza | build-tooling | revisione | fuori | build | diretto | sì | sì |
| B553 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B554 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B555 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B556 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B557 | persistenza | altro | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B558 | persistenza | build-tooling | test | fuori | build | diretto | sì | sì |
| B559 | condizioni | build-tooling | test | fuori | build | diretto | sì | — |
| B560 | persistenza | build-tooling | test | fuori | build | diretto | sì | — |
| B561 | layout-desktop | layout | revisione | fuori | layout | parziale | **no** | — |
| B562 | layout-desktop | layout | revisione | fuori | layout | parziale | **no** | — |
| B563 | layout-desktop | layout | revisione | fuori | layout | parziale | **no** | — |
| B564 | layout-desktop | layout | revisione | fuori | layout | parziale | **no** | — |
| B565 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | sì |
| B566 | layout-desktop | layout | qa | fuori | layout | parziale | **no** | — |
| B567 | dati | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B568 | gm-sessione | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B569 | dati | altro | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B570 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B571 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B572 | dati | build-tooling | revisione | fuori | build | diretto | sì | sì |
| B573 | dati | build-tooling | revisione | fuori | build | diretto | sì | sì |
| B574 | dati | altro | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B575 | dati | altro | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B576 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B577 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B578 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B579 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B580 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B581 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B582 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B583 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B584 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B585 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B586 | buff | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B587 | dadi | build-tooling | revisione | fuori | build | diretto | sì | — |
| B588 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B589 | talenti | regola-sbagliata | revisione | fuori | k16 | parziale | sì | — |
| B590 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B591 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B592 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B593 | ricalcolo | build-tooling | test | fuori | build | diretto | sì | — |
| B594 | layout-desktop | altro | test | fuori | **nessuno** | nessuno | **no** | — |
| B595 | traduzioni | traduzione | test | fuori | testi-it | parziale | sì | — |
| B596 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B597 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B598 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | sì |
| B599 | builder-livelli | livello-builder | revisione | fuori | livello | parziale | sì | sì |
| B600 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B601 | talenti | suboptions-ui | revisione | fuori | spunte | parziale | sì | sì |
| B602 | talenti | suboptions-ui | revisione | fuori | spunte | parziale | sì | sì |
| B603 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B604 | dadi | build-tooling | revisione | fuori | build | diretto | sì | — |
| B605 | dadi | build-tooling | test | fuori | build | diretto | sì | — |
| B606 | gm-sessione | stato-persistenza | test | fuori | stato | parziale | sì | sì |
| B607 | persistenza | stato-persistenza | test | fuori | stato | parziale | sì | sì |
| B608 | persistenza | stato-persistenza | test | fuori | stato | parziale | sì | sì |
| B609 | layout-desktop | ui-flusso | test | fuori | **nessuno** | nessuno | **no** | sì |
| B610 | layout-desktop | ui-flusso | test | fuori | **nessuno** | nessuno | **no** | sì |
| B611 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B612 | persistenza | build-tooling | test | fuori | build | diretto | sì | — |
| B613 | gm-sessione | build-tooling | test | fuori | build | diretto | sì | — |
| B614 | talenti | altro | test | fuori | **nessuno** | nessuno | **no** | sì |
| B615 | talenti | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B616 | talenti | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B617 | talenti | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B618 | talenti | livello-builder | revisione | visto | livello | parziale | sì | — |
| B619 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B620 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B621 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B622 | privilegi | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B623 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B624 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B625 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B626 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | — |
| B627 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B628 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B629 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B630 | layout-desktop | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B631 | privilegi | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B632 | talenti | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B633 | privilegi | livello-builder | revisione | fuori | livello | parziale | sì | — |
| B634 | talenti | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B635 | talenti | build-tooling | revisione | fuori | build | diretto | sì | — |
| B636 | talenti | build-tooling | revisione | fuori | build | diretto | sì | — |
| B637 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B638 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B639 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B640 | persistenza | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B641 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B642 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B643 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B644 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B645 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B646 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B647 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B648 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B649 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B650 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B651 | persistenza | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B652 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B653 | talenti | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B654 | layout-mobile | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B655 | layout-mobile | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B656 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B657 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B658 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B659 | layout-mobile | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B660 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B661 | layout-mobile | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B662 | builder-livelli | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B663 | builder-livelli | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B664 | builder-livelli | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B665 | builder-livelli | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B666 | builder-livelli | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B667 | builder-livelli | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B668 | layout-mobile | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B669 | incantesimi | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B670 | incantesimi | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B671 | incantesimi | calcolato-non-mostrato | revisione | fuori | parita-stampa | parziale | sì | — |
| B672 | incantesimi | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B673 | dadi | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B674 | traduzioni | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B675 | talenti | stato-persistenza | revisione | fuori | stato | parziale | sì | — |
| B676 | talenti | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B677 | layout-mobile | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B678 | layout-mobile | layout | revisione | fuori | layout | parziale | **no** | — |
| B679 | traduzioni | regola-sbagliata | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B680 | persistenza | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B681 | equipaggiamento | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B682 | armi-danni | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B683 | armi-danni | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B684 | incantesimi | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B685 | layout-mobile | layout | revisione | fuori | layout | parziale | **no** | — |
| B686 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B687 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B688 | traduzioni | traduzione | test | fuori | testi-it | parziale | sì | — |
| B689 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B690 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B691 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | — |
| B692 | persistenza | calcolato-non-mostrato | revisione | fuori | **nessuno** | nessuno | **no** | — |
| B693 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B694 | builder-livelli | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B695 | incantesimi | calcolato-non-mostrato | qa | fuori | parita-stampa | parziale | sì | — |
| B696 | incantesimi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B697 | equipaggiamento | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B698 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B699 | condizioni | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B700 | layout-mobile | layout | qa | fuori | layout | parziale | **no** | — |
| B701 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B702 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B703 | incantesimi | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B704 | builder-livelli | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B705 | persistenza | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B706 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B707 | talenti | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B708 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B709 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B710 | builder-livelli | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B711 | armi-danni | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B712 | layout-mobile | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B713 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B714 | armi-danni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B715 | builder-livelli | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B716 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B717 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | — |
| B718 | traduzioni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B719 | dati | testo-non-regole | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B720 | talenti | dato-a-mano | revisione | fuori | formule | parziale | sì | — |
| B721 | traduzioni | traduzione | revisione | fuori | testi-it | parziale | sì | sì |
| B722 | armi-danni | regola-sbagliata | revisione | fuori | k16 | parziale | sì | — |
| B723 | persistenza | stato-persistenza | qa | fuori | stato | parziale | sì | sì |
| B724 | talenti | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | — |
| B725 | talenti | id-slug | revisione | fuori | id-slug | diretto | sì | sì |
| B726 | dadi | calcolato-non-mostrato | qa | fuori | k16 | parziale | sì | — |
| B727 | armi-danni | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B728 | traduzioni | ui-flusso | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B729 | buff | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B730 | buff | interazione-sistemi | revisione | fuori | k16 | parziale | sì | sì |
| B731 | equipaggiamento | ui-flusso | qa | fuori | **nessuno** | nessuno | **no** | — |
| B732 | difese | stato-persistenza | qa | fuori | stato | parziale | sì | — |
| B733 | armi-danni | traduzione | qa | fuori | testi-it | parziale | sì | sì |
| B734 | armi-danni | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |
| B735 | armi-danni | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B736 | privilegi | id-slug | qa | fuori | id-slug | diretto | sì | sì |
| B737 | persistenza | calcolato-non-mostrato | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B738 | armi-danni | testo-non-regole | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B739 | privilegi | regola-sbagliata | qa | fuori | **nessuno** | nessuno | **no** | sì |
| B740 | equipaggiamento | interazione-sistemi | revisione | fuori | **nessuno** | nessuno | **no** | sì |

