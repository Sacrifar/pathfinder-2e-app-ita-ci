# Revisione #495: tranche 2, lotti l13-l15 dei testi delle creature (claude/tranche2-l13-l15)

HEAD `7e1739d5a`. Il diff contro `origin/lavoro/migliorie-6`, che ora contiene l01-l09, tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l13-l15.it.json`, 483 voci);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r495/`, nello scratchpad.

- **Campione di fedeltà: 62 voci,** una ogni 8 per lotto: l13 22, l14 22, l15 18. Ho letto per intero anche le voci dei dubbi del report: l13 #46 e #78, l14 #42, #94, #155 e #157, l15 #28.
- **Glossario: tutte le 483 voci,** con `r493/pat.mjs`. Ho aggiunto Fiamma Stregata/Fuoco di Strega, Naniti/Nanoniti, coboldo/kobold, «terreno difficile maggiore», «danni <tipo> persistenti» e Prosciugato/Infiacchito.
- **Effetti: tutte le 483 voci.** Ognuno dei 22 «Effetto: X» l'ho confrontato con il nome italiano della capacità omonima nei testi già in app.

## Esito: 0 alte, 0 medie, 1 bassa (corretto in 0/0/0 più una decisione: vedi la correzione in B1)

## Rilievi

### B1: l13 #46 (Knight, Shield Block), due nomi per la stessa reazione nella stessa voce
- Inglese: «The knight can Shield Block for an adjacent ally … **Shield Block**». Il secondo è il rimando in coda.
- Italiano: «può usare **Blocco con lo Scudo** per un alleato adiacente … **Parata con lo Scudo**».

Nell'app convivono due nomi, ed è un'incoerenza preesistente:
- «Blocco con lo Scudo» è il nome del talento (`feats.it.json:3063`) e compare 125 volte;
- «Parata con lo Scudo» compare 10 volte, nelle etichette dell'interfaccia (`it.ts:2361` `defense.shieldBlockShort`, `it.ts:7040` del GM) e in un testo di talento.

La prosa della PR usa giustamente «Blocco con lo Scudo», anche in l13 #3. Il rimando in coda, però, mostra l'altro nome nella stessa scheda, lo stesso schema della #494 B1.

**Resa consigliata:** «Blocco con lo Scudo» anche in coda alla #46.

**Correzione (2026-12-05, dopo la revisione-496): B1 non è un difetto di questa PR. L'esito diventa 0 alte, 0 medie, 0 basse, più una decisione aperta.**

Il rimando in coda «Parata con lo Scudo» coincide con l'intestazione che l'app mostra per la capacità della creatura:
- `abilityNameIt` passa al glossario dei mostri (`monsterAbilityGlossary.ts:95`);
- il glossario dà `it.ts:7040` = «Parata con lo Scudo»;
- è la decisione del 2026-11-16 in `GLOSSARIO-IT.md:250`, che qui non avevo visto.

Il problema vero è preesistente: il talento del personaggio si chiama «Blocco con lo Scudo», le creature «Parata con lo Scudo».

**Scelta consigliata: «Blocco con lo Scudo» ovunque**, cambiando anche `it.ts:7040` e il glossario. Con questa scelta il rimando in coda di l13 #46 diventa «Blocco». Le due strade sono confrontate nella revisione-496, B3.

Cambiare solo la coda senza `it.ts:7040` sarebbe sbagliato, perché la coda non coinciderebbe più con l'intestazione.
- **Seguito fuori lotto (preesistente):** scegliere un solo nome per Shield Block nell'interfaccia. Consiglio «Blocco con lo Scudo», che è il nome del talento e la forma di gran lunga più usata.

## Regole recenti: tutte rispettate
- **Fiamma Stregata, Naniti:** nei tre lotti non ci sono né witchflame né nanites, e mancano anche «Fuoco di Strega» e «Nanoniti».
- **Coboldo:** «tuffatore della terra / guardiano delle uova / trappoliere coboldo» (l13 #50-55); nessun «kobold» nel testo italiano.
- **Terreno difficile maggiore:** nessun «superiore».
- **Danni persistenti:** gli aggettivi stanno prima, per esempio «1d6 danni spirituali persistenti» (Orc Skullcrushers). Gli altri tipi sono «danni persistenti da fuoco / da veleno / da sanguinamento», per esempio l15 #139 «4 danni persistenti da fuoco».
- **Prosciugato/Infiacchito:**
  - sono accordati al soggetto, per esempio l14 #24 «una condizione Maldestro, Infiacchito, Prosciugato o Stupefatto» (nome della condizione) e l15 #19 «resta a 1 PF ed è Infiacchito 2»;
  - negli stadi delle afflizioni restano al nome base (l15 #67 «Infiacchito 1 (1 round)»);
  - in l15 #108 «diventa Prosciugato 1» il soggetto è «il bersaglio»;
  - nessun Indebolito, Debilitato o Drenato.
- **Script, altre righe segnalate:** solo il trattino lungo «–N» e le conversioni in metri (+5 piedi → +1,5 m, l15 #99), che sono falsi positivi.

## Effetti: il nome coincide con la capacità
Tutti i 22 «Effetto: X» coincidono con il nome italiano della capacità o del talento omonimo. Esempi:
- l14 #112 «Carica di Profondità»;
- l15 #99 «Riflesso Mortale»;
- l15 #28 «Individuare la Preda (penalità alla Velocità)», da «Sight Prey» = «Individuare la Preda» in `lotto-1`;
- l13 #149 «Uno per Tutti», come in `feats.it.json`.

**Caso da segnalare, non un rilievo:** l13 #70, «Effect: Owe Money», reso «Effetto: Mai Fuori dai Guai».
- È il nome della capacità «Never off the Hook» del `lotto-2`, a cui l'effetto appartiene.
- Segue la regola «Effetto: X» = nome della capacità. **Resa consigliata: tenerla.**

## Campione: fedeltà
Le 62 voci sono fedeli: niente omissioni, e dadi, CD e metri sono giusti (Velocità di volo 12 m, emanazioni 3 e 9 m, esplosione di 12 m). Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate: Spaventata, Prona, Assordate, Stordita, Afferrata/Trattenuta, Non Individuato;
- prova semplice CD 5, copertura inferiore e minore.

**I nomi delle azioni coincidono con l'app:**
- Comandare un Animale, Curare Malattia, Curare Veleno, Curare Ferite;
- Sopravvivere, Fare Buona Impressione, Raccogliere Informazioni;
- Mantenere l'Equilibrio, Nuotare, Manovrare in Volo, Perquisire, Interagire, «Riposizionarla» (dall'azione Riposizionarsi).

**Gli incantesimi citati coincidono con `spells.it.json`:** Mente Lucida, Corpo Sano e Passo Sicuro.

**Gli oggetti e i nomi coincidono con l'app:**
- Destriero Scuoiato, Borsa Generosa, Sangue Bollente;
- 1 ma per «1 sp», come «mo».

Le correzioni del delegato sulle fonti inglesi difettose sono giuste: l14 #24 guaritore impareggiabile, #62 e #161.

**Note, non rilievi:**
- **Formato delle Conoscenze.** l13 usa «Conoscenza (Legge)», «(Commercio)», «(Agricoltura)» e «(Biblioteche)», ma anche «Conoscenza della Navigazione», «della Guerra» e «delle Montagne». Anche l'app ha le due forme: «della Navigazione» compare 31 volte, «(Navigazione)» 11. Non è un rilievo del lotto. Se si vuole uniformare, la forma consigliata è quella con le parentesi, che è il formato delle abilità Conoscenza nella scheda.
- **l14 #42 e #157:** «Seguire le Tracce della preda» va bene. È il verbo con complemento, come «Cercare la preda» nella stessa frase, mentre #155 usa il nome dell'azione «Seguire Tracce».

## Nomi dubbi: rese consigliate
Le rese le scelgo su indicazione del coordinatore, perché l'utente dorme e ha dato il via alle scelte consigliate.

| Dubbio | Resa consigliata | Perché |
|---|---|---|
| Juggernaut (l13 #29-35) | **titano** | Juggernaut = Titano è già il nome della capacità in app. Lasciarlo in originale creerebbe due nomi per la stessa parola. |
| Desert's Howl (l15) | **lasciare in originale** | È un nome proprio, come Krampus, Fafnheir e Kuworsys. La scheda nell'Archivio mostra il nome inglese, e chi legge collega subito prosa e intestazione. |
| Kallas Devil, Melfesh Monster | **lasciare in originale, con l'articolo** («la Kallas Devil», «il Melfesh Monster») | C'è già il precedente «la Mosquito Witch» (3 volte nei testi delle creature). Sono titoli unici, non nomi comuni. |
| Intimidation / Performance | **Intimidire / Intrattenere** | Glossario e `it.ts`. Seguito facoltativo: uniformare i testi vecchi («Esibizione» 16 volte, «Intimidazione» 8). |
| lesser cover (l13 #78) | **copertura minore** | 29 volte in app contro 11 di «copertura inferiore». Nota: l14 #96 scrive «copertura inferiore», e uniformarla a «minore» è facoltativo. |
| «–5 status penalty to all Speeds» (l13 #55) | **–1,5 m** | L'unità mancante è evidente. |
| 1 danno persistente (l14 #147) | **singolare** | È grammatica. |
| sp (l14 #94) | **ma** | È il modello di «mo», già usato nei testi. |
| «1d4 bleed damage» (l15 #18) | **danni persistenti da sanguinamento** | Il sanguinamento è sempre persistente. |
| Shield Block (l13 #46) | **Blocco con lo Scudo** | Vedi B1. |

**Fuori lotto (preesistente):** la stessa entità ha due nomi.
- Il patrono della strega si chiama «Strega Zanzara» (`classFeatureNamesIt.ts:99`) e «Strega delle Zanzare» (`ritualTextsIt.ts:163`).
- La creatura invece è «la Mosquito Witch».

Non tocca questa PR.

## Ricontrollo (0d649c8bc): 0 alte, 0 medie, 0 basse
Il coordinatore ha scelto «Blocco con lo Scudo» ovunque. Il commit applica la scelta e la copertura minore.
- **Shield Block:**
  - coda di l13 #46;
  - `it.ts`: `defense.shieldBlockShort`, `everstandHardness`, `gmCheat.monster.shield-block.name`, cioè anche l'intestazione delle creature;
  - `fighterStanceSystem.ts` (2), `psychicAmpData.ts`, `actions.it.json` (l'etichetta del link) e `feats.it.json` (5, con gli articoli accordati: «il Blocco», «del Blocco»; aggiunto «lo» in «con Scudo»);
  - `GLOSSARIO-IT.md:251`.
- **Copertura minore:** l14 #15 e #96.
- **Nessuna «Parata con lo Scudo» rimasta** in `src` né nel glossario, cercata senza distinguere maiuscole e minuscole. La sola occorrenza è la nota storica della riga 251 («prima «Parata con lo Scudo»»). Le occorrenze nelle note `docs/audit/*` (cleric, inventor) non si vedono nell'app.
- **Nota, preesistente e fuori delta:** due etichette scrivono «Blocco Scudo» senza «con lo»:
  - `GuardianModal.tsx:655` «dal danno del Blocco Scudo»;
  - `ThaumaturgeModal.tsx:538` `'Blocco Scudo'`.

  Allinearle a «Blocco con lo Scudo» è facoltativo.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (458 s).
- Nessuna prova nel browser.
- Le 421 voci fuori dal campione le ho controllate solo con i pattern e con lo script degli effetti, senza leggerle.
