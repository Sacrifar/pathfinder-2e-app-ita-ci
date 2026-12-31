# Fix QA L-2 · residuo 4: danni non persistenti con il tipo ripetuto

## Esito
Fatto. Branch `claude/fix-qa-l2-danni` (da `origin/lavoro/migliorie-6`), PR in bozza (link nel messaggio al coordinatore). I `@Damage` normali seguono la stessa logica dei persistenti, in parser e loader, con una funzione comune.

## Causa
`italianPersistentDamage` sistemava solo i persistenti. Per gli altri `@Damage` il parser dava «<dadi> <tipo>» e il testo dopo l'annotazione restava com'era: «6d6 fuoco danni da fuoco» (tipo detto due volte), «1d8 contundente danni» (ordine sbagliato).

## Cosa è cambiato
- `src/data/damageTypes.ts`: nuova `damageIt(dadi, slug)` (accanto a `persistentDamageIt`, unico chiamante `italianPlainDamage`). Forma del glossario e dei testi (revisione #240):
  - aggettivo plurale per **contundente, perforante, tagliente, mentale, spirituale, sonoro**: «1d8 danni contundenti», «2d6 danni mentali», «danni sonori», singolare con 1 («1 danno contundente»). Nei testi italiani: contundenti 420, perforanti 417, taglienti 193, mentali 269, spirituali 244, sonori 100; le forme con «da» per questi sei: 0;
  - «da <tipo>» per fuoco, freddo, acido, elettricità, forza, veleno, vitalità, vuoto, sanguinamento: «6d6 danni da fuoco» (nei testi «danni da acido» 187 contro 0 aggettivo, «danni da elettricità» 119 contro 4);
  - «danni senza tipo». Nessun tipo che nei testi usi davvero entrambe le forme: nessuna decisione da prendere nei manuali.
- `src/utils/pf2eAnnotationParser.ts`: nuova `italianPlainDamage`, chiamata da `italianPersistentDamage` quando il `@Damage` non è persistente. È la funzione che usano sia `processAnnotations` (scheda) sia `cleanDamageReferences` del loader (Sfoglia): nessun secondo percorso.
  - il testo dopo dice già lo STESSO tipo («danni da fuoco», «danni mentali», «danni senza tipo»): restano i soli dadi; se dice un tipo diverso («@Damage[2d6[cold]] danni da fuoco») il testo resta com'è e il freddo non sparisce;
  - c'è solo «danni»: «1d8 danni contundenti», «6d6 danni da fuoco» (anche prima di «da una fonte…», «dal calore…»);
  - senza «danni» dopo l'annotazione, con un tipo che non è di danno (healing, splash…), con più tipi nella stessa parentesi o con tipo `@actor…`: invariato.
  - **più istanze in un'annotazione** («@Damage[5[fire],5[mental]] danni», circa 30 casi, anche nel parser in inglese): `parseDamageAnnotation` prendeva solo l'ultima istanza («5[fire],5 mentale danni»); ora separa le istanze (`splitDamageInstances`, virgole fuori da parentesi) e le rende una a una, unite da « + » («5 fire + 5 mental»). In italiano diventano «5 danni da fuoco e 5 danni mentali»; con un'istanza persistente «4d6 danni da acido e 2d6 danni persistenti da acido»; se il testo dopo nomina già tutti i tipi («danni contundenti e da fuoco») restano i dadi «1d6 + 2d6». La ricerca dei tipi nel testo dopo si ferma alla fine della frase (. ; : , o «<»). Se una istanza è persistente la scorciatoia dei soli dadi non vale: si consuma «danni (da) <tipo>» e ogni istanza è resa per intero («5d6 danni da acido e 2d6 danni persistenti da acido», caso reale di actions.it.json). Seconda revisione #240.
- `src/data/i18n/feats.it.json`: Irradiate aveva l'etichetta scritta a mano `{1d4 veleno} danni aggiuntivi`; ora `{1d4} danni da veleno aggiuntivi`.
- Test aggiornati che fissavano la forma sbagliata: `pf2eAnnotationParser.test.ts` («3d8 danni da freddo», niente «gelo»), `pf2e-loader.stripHtml.test.ts` («2d6 danni da fuoco»).

## Scansione permanente e conteggi
`src/utils/danniTipoRipetutoItResidui.test.ts`: tutte le categorie del loader (talenti, incantesimi, oggetti, armi, armature, scudi, azioni, condizioni, stirpi, eredità, classi, background) non hanno più «<dadi> <tipo> danni» né «<dadi> <tipo> danni da <tipo>»; più i due casi del QA (Grilletto d'Alicorno «6d6 danni da fuoco», Mani della Marea «1d8 danni contundenti») e che nessuna descrizione abbia «danni da» davanti a uno dei sei tipi con aggettivo.
- Prima: **1447** (talenti 261, incantesimi 282, oggetti 650, armi 157, armature 29, scudi 18, azioni 50).
- Dopo: **0**.

## Comandi
- `vitest` (maxForks=2): `danniTipoRipetutoItResidui`, `pf2eAnnotationParser`, `persistentiItResidui`, `monsterTextIt`, `pf2e-loader.stripHtml`, più 12 file che citano tipi di danno (OracleModal, characterExport, classIdChecks, ensureGrantedFeat, monsterConditionRolls, rangeEffetti, spellModifications, spellsPanelState, richDescription, pf2e-loader, effectNamesIt, spellText): verdi.
- `vitest -c vitest.isolated.config.ts src/gameDataModuleScan.test.ts`: verde.
- `tsc -b` e `eslint` sui file toccati: puliti.

## Chiavi dei lotti di bestiario ed evocazioni (test:isolated)
Causa verificata: le chiavi dei lotti sono il testo inglese reso dai dati. Prima, `@Damage[1d4[piercing],1[void]]` rendeva solo l'ultima istanza («1 void damage»), quindi 7 testi avevano la chiave senza la prima istanza (e la traduzione la ometteva). Con le istanze multiple ora rese per intero («1d4 piercing + 1 void damage») la chiave cambia: 5 orfane in `summonTexts.orphans`, 2 in `bestiaryTexts.orphans`. Riallineate le chiavi e adattate le traduzioni con «più» (stessa forma dei Colpi dei mostri): Blood Feast, Jaws and Claws (3 righe), Reef Rake, Spit Venom (2 voci, DC 23 e 25), Breathe Shrapnel, Karumzek Venom (stadi 2 e 3: veleno più spirituale, danno che la vecchia resa perdeva). Controllo: `npx vitest run --config vitest.isolated.config.ts src/utils/summonTexts.orphans.test.ts src/utils/bestiaryTexts.orphans.test.ts` verde (3 test).

## Checklist (DELEGA)
13. Estensione ad altri oggetti: stesso percorso di scheda, Sfoglia e GM (parser e loader condividono `italianPlainDamage`); i testi creature/GM non passano di qui (già coperti da L1). 14. Test di tutta l'area: sì (elenco sopra). Stringhe in entrambe le lingue n.a. (solo resa italiana, l'inglese non cambia); slug/_id n.a.; livello n.a.; pannello situazionale n.a.; dati calcolati salvati n.a.; doppia applicazione no (il tipo si toglie dal testo o dalla resa, mai da entrambi); regola dal manuale n.a.

## Test visto rosso prima
Il caso «@Damage[1d8[bludgeoning]] danni» → «1d8 danni contundenti» era rosso sul parser vecchio («1d8 contundente danni»); la scansione dava 1447 prima.

## Da ricontrollare nel browser
- Sfoglia → Grilletto d'Alicorno: «6d6 danni da fuoco»; Mani della Marea: «1d8 danni contundenti»; un'azione con più istanze (es. Goblin Jubilee: danni da fuoco e sonori); Irradiate: «1d4 danni da veleno aggiuntivi».
- Scheda di un incantesimo con danno tipato (es. Palla di Fuoco): «6d6 danni da fuoco». 1440 e 375 px.

## Non verificato
- Browser; suite completa, audit, `test:guardie` (serve il via). Le formule con tipi composti o `@actor…` non sono toccate.
