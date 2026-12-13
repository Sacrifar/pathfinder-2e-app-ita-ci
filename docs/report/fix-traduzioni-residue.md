# Lotto piccolo di traduzioni residue

Branch `claude/fix-traduzioni-residue` da `origin/lavoro/migliorie-6` (89b0b88fa).

## 1. Danno persistente: «danni spirituali persistenti»
**Come lo scrivono i testi e il glossario** (conteggio su `src/data/i18n/*.it.json`, descrizioni italiane, `translations.ts`, `it.ts`):
- aggettivi (contundente, perforante, tagliente, mentale, spirituale, sonoro): prevale «danni **mentali/spirituali persistenti**»; l'ordine «danni persistenti spirituali/mentali/perforanti» era in 14 punti;
- tipi con complemento: prevale «danni **persistenti da** fuoco/veleno/acido/sanguinamento/vuoto/freddo/elettricità/vitalità», la forma del glossario e dei test. Vitalità e vuoto non sono aggettivi: restano «da vitalità», «da vuoto» (come `damageIt`).

**Difetti trovati in `persistentDamageIt`** (descrizioni e Colpi dei mostri):
- «danni persistenti da spirituale / mentale / contundente…»;
- dalle descrizioni anche «da sonico» e «da vitale» (le parole del parser) e «da untyped»;
- «danni persistenti da senza tipo» con la parola italiana.

**Correzione** (`src/data/damageTypes.ts`): la funzione riconosce il tipo dalla parola italiana o dallo slug; aggettivi prima di «persistente» (singolare e plurale), «senza tipo» in coda, gli altri «da <tipo>». Nel parser il «già detto dopo l'annotazione» riconosce ora anche l'ordine nuovo, per non ripetere.

**Tutti i percorsi** (riga 15):
| percorso | esito |
|---|---|
| descrizioni con `@Damage[…persistent…]` (carte, browser) | passano da `persistentDamageIt` |
| Colpi dei mostri (`monsterDamageTextIt`) | passano da `persistentDamageIt` |
| note dei Colpi: armi (`weaponOptionalModifiers`), Monaco, Esemplare | componevano la frase da sole: ora usano la funzione; con valore 1 anche «subito… non fa parte» |
| carte e registro dei tiri (`localizeSpellDamage`) | forma compatta «1d4 sanguinamento persistente», «1d4 mentale persistente»: italiano corretto, **invariata** |
| GM, fine turno (`gmTurnEnd`, promemoria) | non compone la frase: mostra «{formula} {type}» e «{total} danni ({type})»; non usa `persistentDamageIt` |
| testi fissi con l'aggettivo dopo «persistenti» | 14 punti riordinati in 8 file JSON (azioni, talenti, incantesimi, equipaggiamento, testi di bestiario ed evocazioni) |

**Non toccato** (confermato dal coordinatore): la forma compatta delle carte e la prosa «danni da fuoco persistenti» / «danno da veleno persistente» scritta a mano (circa 60 punti).

### 1 bis. «sonico» e «vitale» in tutti i percorsi (richiesta del coordinatore)
- **Causa**: il parser aveva un elenco di parole suo (`sonic` «sonico», `vitality` «vitale», niente «senza tipo» né «precisione»). Ora `ITALIAN_TRANSLATIONS` prende i tipi di danno dalla tabella unica (`...DAMAGE_TYPE_IT_MAP`, la stessa di `damageIt`): «2d6 sonoro», «2d6 vitalità», «danni sonori», «danni da vitalità», anche «senza tipo» e «precisione». Il riconoscimento del «già detto» accetta anche «sonori».
- **Difese**: `defense.adj.vitality` componeva «Danni vitali»: ora «Danni da vitalità» (per il vuoto vedi 1 ter). Colpi dei mostri e note usavano già la tabella.
- **Testi fissi**: corretti gli usi come tipo di danno o tratto in 5 file (`spells`, `feats`, `equipment`, `equipment-combat` `.it.json`, `translations.ts`): «danni sonori», «o sonori/sonoro», negli elenchi di tratti «(uditivo, sonoro)», «resistenza ai danni sonori», «danni da vitalità». Il tratto è «Sonoro» come l'etichetta (`traitLabel`).
- **Restano** gli aggettivi comuni e i nomi: «Scatto Sonico», «Schianti Sonici», «boom sonico», «urlo sonico», «energia sonica» / «fuoco o sonica» (energia), «esplosioni soniche», «onda d'urto sonica».
- **Guardie**: regola `danno-sonico-vitale` in `glossario-vietati.json` (gira in `test:guardie`; segnala la prima occorrenza di ogni voce e non coglie ogni costruzione, per esempio «dei quali sonici», corretta a mano); test in `damageTypes.test.ts` che confronta la tabella del parser con `damageIt` tipo per tipo. Visti rossi prima della correzione: sonic, vitality e precision nella tabella, i percorsi di sonic/vitality, e la regola del glossario (24 testi).
- Verifiche di questo giro: 121 file di test che toccano parser, difese e testi (2049 verdi).

### 1 ter. Revisione di #312
- **M1 (media)**: in 4 punti la sostituzione aveva perso lo spazio dopo la parola («sonoro,vitalità», «sonoroda un incantesimo», due «(sonoro)<em>…»): `Edit` aveva troncato lo spazio finale delle stringhe di sostituzione. Rimessi. Guardia nuova `src/i18n/tipoDannoIncollatoIt.test.ts` (in `test:guardie`): legge i file grezzi (quella del glossario toglie i tag e non li vedrebbe) e vieta un tipo di danno seguito senza spazio da lettere dopo la punteggiatura, da una parola di collegamento o da un tag in linea. Confronto degli spazi riga per riga rispetto alla base: nessun altro spazio perso (le sole differenze sono le frasi diventate più lunghe).
- **B1**: `defense.adj.void` «del vuoto» → «da vuoto»; allineata anche `defense.custom.voidZonKuthonFollowers` («Danni da vuoto dai seguaci di Zon-Kuthon»). «Guarigione del vuoto», «effetto del vuoto» ed «energia del vuoto» restano, come `necromancer.void` e le frasi del Sifone/Infondere il Vuoto (prosa).
- **B2**: la descrizione generata degli incantesimi personalizzati usa `damageIt` («2d6 danni mentali», «1 danno spirituale»); un tipo che la tabella non conosce resta «danni da <tipo>». I soffi di `bestiaryFamilies` restano come sono (indicazione del coordinatore).
- **B3**: «2d6 danni vitalità persistenti extra» → «2d6 danni persistenti da vitalità extra»; la regola `danno-sonico-vitale` vieta ora anche «danni vitalità» senza preposizione.
- **Candidato hook** (la lezione era già in `docs/lezioni/modificare-file.md`, scritta in questo stesso filone, e l'errore si è ripetuto): un `Edit` il cui `old_string` e `new_string` finiscono entrambi con uno spazio → rimedio: chiudere le due stringhe su un carattere diverso, o un hook che avvisi in quel caso.
- **Residuo preesistente aggiunto dal coordinatore**: «danni/danno del vuoto» usato per il danno → «da vuoto». Erano **28** occorrenze (non 17): testi dei dati in `actions`, `equipment`, `equipment-combat`, `feats`, `spells` `.it.json`, `weaponRunes.ts`, `graveSpellEffects.ts` e `it.ts` (Sifone del Vuoto: «resistenza {n} ai danni da vuoto»; Infondere il Vuoto); «danni persistenti del vuoto» e «danni del vuoto persistenti» → «danni persistenti da vuoto». `necromancer.void` («{dadi}d12 del vuoto», Bomba Necrotica) → «da vuoto». «Energia del vuoto», «effetti del vuoto», «guarigione del vuoto» e «Sifone del Vuoto» restano. Regola nuova `danno-del-vuoto` nel glossario vietato, vista rossa su 26 voci prima della correzione; legge `it.ts`, `translations.ts` e i JSON, non gli altri `.ts` (i due casi lì sono stati corretti a mano; ora una ricerca su `src` non ne trova). La descrizione degli incantesimi personalizzati passa a `damageIt` il tipo in minuscolo (caso «Mental» aggiunto al test insieme alla correzione, non visto rosso).
- Visti rossi prima della correzione: la guardia delle parole incollate (esattamente i 4 punti), la regola del glossario (B3), 4 casi della descrizione personalizzata e le difese «vuoto / vitalità».

## 2. Posizione di Battaglia del Jotun
La voce di `feats.it.json` era «Posizione **da** Battaglia del Jotun» (non la forma doppia riportata nel messaggio); ora è «Posizione di Battaglia del Jotun», come `translations.ts`. Nessun'altra occorrenza della forma vecchia.

## 3. Distanze in piedi: l'app le converte già
`src/utils/formatDistance.ts` (`convertFeetInItalianText`) converte **quando il testo viene prodotto**: privilegi di classe (`getClassFeatureDescriptionIt`, il caso dell'Inventore), specializzazioni, giunzioni del Cinetista, ascendenze, eredità, scuole e tesi del Mago, benefici del Taumaturgo, famiglie e testi dei mostri. I `ft` in `classFeatureDescriptionsIt/*` e nelle altre tabelle sono quindi sorgenti, non testo a schermo. Cercate le letture dirette di quelle tabelle: tutte passano dal convertitore. I campi italiani dei testi delle creature non hanno piedi; le poche corrispondenze in `feats/spells/equipment.it.json` sono nomi inglesi usati come chiavi o riferimenti.

**Browser** (dev server, scheda dell'Inventore QA con Innovazione Armatura, italiano): «bonus di stato di **+1,5 m** alla Velocità, che diventa **+3 m**»; nessuna distanza in piedi nel testo della pagina. Il personaggio di prova è stato rimosso. Nessun testo sorgente convertito.

**Guardia** `src/i18n/distanzeInMetriIt.test.ts`: guarda ciò che l'app produce (annotazioni risolte, tag tolti), non i file: privilegi, specializzazioni e giunzioni, scuole e tesi, benefici del Taumaturgo, ascendenze ed eredità, tutti i talenti, incantesimi, oggetti, azioni, background e condizioni tradotti, testi delle creature. Controlla anche di saper vedere i piedi (sui sorgenti non convertiti ne trova). **Eccezione motivata**: «Mischia 1 piede» nelle forme di battaglia è il Colpo con il piede, dove «1» è il simbolo dell'azione. Non coperti dalla guardia: i testi del Cinetista dentro le scelte del piano e le stringhe che `bestiaryFamilies`, `monsterDisplay` e `summonLocalization` compongono al momento (usano lo stesso convertitore e hanno test propri).

## 4. Glossario
«approvato dall'utente 2026-11-26» per Volontà dei Venti, Esplosione d'Aria, Tuono Fragoroso; Concussiva, Contraccolpo, Vincolata, Ostacolante; Traboccante. Aggiunte le voci che mancavano: «Legacy» (in inglese) e «Fiala di Gelo». **Lacerante** (Tearing), sulla stessa riga di Vincolata e Ostacolante: approvato dall'utente 2026-11-26 (approvazione di tutta la riga, riferita dal coordinatore). Le altre voci «da confermare» non sono toccate. Aggiornato anche il motivo «da confermare» di «Legacy» nella whitelist di `itDictionaryEnglishScan.test.ts`. Per «Fiala di Gelo» non c'era una voce provvisoria scritta: la frase sulle varianti e la nota «il tipo di danno resta freddo» sono parole mie. Aggiunta al glossario la riga con la regola del danno persistente per tipo.

**Dove gira la guardia**: è in `test:guardie` (`scripts/test-guardie.mjs`) oltre che nella suite principale. Non dipende dall'ordine dei file: `testSetup.ts` carica le traduzioni prima di ogni file. Controlla anche i `nameIt`.

## Test visti rossi prima del fix
`src/data/damageTypes.test.ts`, 14 casi rossi prima della correzione (aggettivi, senza tipo, «sonico», «vitale», «da untyped», ripetizione con l'ordine nuovo). `weaponFormulaRules.test.ts` è diventato rosso dopo la correzione perché fissava «+1 danni persistenti»: aggiornato al singolare. `exemplarImmanence.test.ts`: aspettativa aggiornata all'ordine nuovo. La guardia delle distanze non nasce da un difetto: al primo giro le uniche segnalazioni sono state le quattro del Colpo con il piede.

## Checklist
1. **Test rosso prima del fix**: sì per il punto 1 (vedi sopra).
2. **Stringhe in entrambe le lingue**: sì (nessuna chiave nuova; solo testi italiani).
3. **Nomi inglesi nell'interfaccia italiana**: sì (nessuno aggiunto).
4. **Slug e `_id`**: n.a.
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: n.a.
7. **Dati calcolati non salvati**: sì.
8. **Desktop e mobile**: sì (solo testi).
9. **Doppia applicazione**: sì: il parser non ripete il tipo né «persistenti» quando il testo dopo li dice già.
10. **Il report dice quello che fa il codice**: sì.
11. **Regola dal manuale**: n.a. (nessuna regola cambiata).
12. **Advisor**: sì, a lavoro finito: ha chiesto di rileggere le tre corrispondenze non mostrate dal censimento (due nomi italiani già in metri, «Catena (3 m)» e «Scala (3 m)», e un id), di controllare i `nameIt` nella guardia e di registrarla in `test:guardie`, di cercare il vecchio marcatore di «Legacy» e di scrivere nel glossario la regola degli aggettivi.
13. **Estensione ad altri oggetti**: sì: tutti i tipi di danno nel test.
14. **Test di tutta l'area**: sì: 135 file che toccano danno persistente, parser, mostri, Jotun e testi (4325 verdi; il solo rosso era l'aspettativa al plurale, poi corretta e rieseguita); orfani dei testi delle creature (config isolata).
15. **Tutte le strade dello stesso testo**: sì (tabella al punto 1; elenco al punto 3).
16. **Collisioni e doppioni**: sì: `ADJECTIVE_THEN_PERSISTENT` è accanto a `PERSISTENT_TYPE_ADJECTIVE` (ordine opposto); nessuna chiave o voce di glossario duplicata (guardie).

test:guardie: esito verde sul codice finale (47 file con le due guardie nuove, poi 9 e 1 file).

## Da ricontrollare nel browser
- Un incantesimo o un oggetto con danno persistente mentale o spirituale (descrizione in italiano): «N danni mentali/spirituali persistenti», senza «da».
- Un mostro del bestiario con un Colpo a danno persistente (sanguinamento): «N danni persistenti da sanguinamento»; con spirituale, «danni spirituali persistenti».
- Fang Sharpener con arma a 1 dado: nota «+1 danno persistente da sanguinamento…, subito… non fa parte».
- Talento «Jotun's Battle Stance»: nome «Posizione di Battaglia del Jotun» nel browser dei talenti e sulla scheda.
- Armatura d'Innovazione e un'eredità con distanze: metri, nessun «ft».
- Un incantesimo a danno sonoro o di vitalità: nella riga e nella descrizione «sonoro / vitalità», «danni sonori», «danni da vitalità»; nel filtro o nelle difese con resistenza alla vitalità «Danni da vitalità».
