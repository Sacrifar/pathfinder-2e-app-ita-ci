# Revisione #496: tranche 2, lotti l10-l12 dei testi delle creature (claude/tranche2-l10-l12)

HEAD `e505b4f2c`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l10-l12.it.json`, 490 voci);
- una voce in `src/data/effectNamesIt.ts` (`'Flesh Mutation': 'Mutazione della Carne'`);
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r496/`, nello scratchpad.

- **Campione di fedeltà: 61 voci a passo fisso,** una ogni 8 per lotto: l10 20, l11 22, l12 19. Ho letto per intero anche le voci dei dubbi e quelle segnalate dagli script: l10 #10, #104, #160; l11 #24, #26, #42, #57, #65, #71, #111, #121, #131, #138; l12 #102.
- **Glossario: tutte le 490 voci,** con `r493/pat.mjs`.
- **Effetti: tutte le 490 voci,** con `r496/eff.mjs`. Ognuno dei 32 «Effetto: X» l'ho confrontato con il nome italiano della capacità omonima: 8.359 nomi nei `names` dei testi già in app.

## Esito: 0 alte, 0 medie, 4 basse

La B4 è il «guardiacaccia» descritto in «Coerenza dei nomi»: in l12 va scritto «guardacaccia», come nella #495.

## Rilievi

### B1: «Effetto: Parole Guida (Guide)», con l'inglese sullo schermo (l12 #102, Guide)
- È la resa del parser per «Effect: Guiding Words (Guide)». Il parser traduce il nome, ma lascia il qualificatore tra parentesi com'è.
- «(Guide)» è la creatura, che nella prosa della PR è «la guida». È lo stesso caso della #493 B2, «Ondata di Nanoniti (Glow)».
- L'effetto esiste solo in `bestiary-effects` (`effect-guiding-words-guide.json`), che la libreria degli effetti non legge. La voce nuova tocca quindi solo questo rimando.

**Proposta:**
- aggiungere `'Guiding Words (Guide)': 'Parole Guida (Guida)'` a `EFFECT_NAME_IT_OVERRIDES`;
- scrivere la stessa resa nel testo di l12 #102.

### B2: l11 usa «Esibizione» e «Intimidazione», l10 e l12 «Intrattenere» e «Intimidire» (6 voci)
Sono l11 #42, #57, #65, #71, #131 e #138, per esempio «può usare Esibizione invece di Intimidazione per Demoralizzare». Nella stessa PR, invece, l12 #38 scrive «una prova di Intrattenere».

**Quale nome tenere:** «Intrattenere» e «Intimidire».
- Sono i nomi del glossario (`GLOSSARIO-IT.md:109-110`).
- Sono anche i nomi delle abilità nella scheda: `it.ts`, `skill.performance` e `skill.intimidation`.
- Nell'app «Intrattenere» compare 359 volte e «Intimidire» 413.
- Le forme vecchie restano quasi solo nei testi delle creature già uniti: «Esibizione» 45 volte, «Intimidazione» 11. Al tavolo il GM legge «prova di Esibizione» e sulla scheda del giocatore non trova l'abilità con quel nome.

**Correzione:**
- «abilità Intrattenere», «prova di Intrattenere», «modificatore di Intrattenere», «Intrattenere invece di Intimidire»;
- «prova di Intimidire» in #131;
- in #42, «un'Esibizione recitata» («an acting Performance») può diventare «Intrattenere recitando», oppure la scelta resta al delegato.

**Seguito fuori lotto:** uniformare i testi vecchi.

### B3: nella prosa della PR Shield Block ha due nomi (l10 #17 «Blocco con lo Scudo», l11 #26 e #91 «Parata con lo Scudo»)
Il difetto della PR è solo questo: la prosa non è uniforme. La resa giusta dipende però da una decisione che l'app non ha ancora preso.

**Cosa mostra oggi l'app:**
- **Intestazione della capacità di una creatura «Shield Block».** Mostra «**Parata con lo Scudo**».
  - `abilityNameIt` (`summonLocalization.ts:105`) non trova il nome nella tabella esatta e passa al glossario dei mostri (`monsterAbilityGlossary.ts:95`, `shield-block`).
  - Il glossario dà `gmCheat.monster.shield-block.name` = «Parata con lo Scudo» (`it.ts:7040`).
  - È la decisione del coordinatore del 2026-11-16 registrata in `GLOSSARIO-IT.md:250`.
- **Talento del personaggio.** È «**Blocco con lo Scudo**» (`feats.it.json:3063`).
  - Nei testi delle creature già uniti la prosa dice «Blocco» 11 volte e «Parata» 0.
  - Anche il rimando in coda di Totum Font (`creatures-mc-texts/t12`) dice «Blocco», quindi su quella scheda intestazione e coda già non coincidono (preesistente).

**Le due strade:**

| | Scelta | Cosa cambia |
|---|---|---|
| **A, consigliata** | «Blocco con lo Scudo» ovunque | `it.ts:7040` (l'intestazione dei mostri), `defense.shieldBlockShort` e le altre 8 occorrenze di «Parata»; `GLOSSARIO-IT.md:250`. Nelle PR: l11 #26 e #91, più il rimando in coda di l13 #46 della #495. Al tavolo è lo stesso nome del talento sulla scheda del giocatore. |
| B | «Parata con lo Scudo» nei testi delle creature, come la decisione del 2026-11-16 | Nelle PR: l10 #17 e la prosa di l13 #3 e #46. Si cambiano anche le 11 occorrenze già unite e la coda di Totum Font. Il nome resta diverso dal talento del giocatore. |

**Da fare nelle PR con qualunque scelta:** le occorrenze di prosa vanno portate tutte al nome scelto. Toccare solo le code, senza cambiare `it.ts:7040`, creerebbe una nuova differenza con l'intestazione.

## Regole recenti: rispettate
- **Fiamma Stregata, Naniti:** nei tre lotti non ci sono né witchflame né nanites.
- **Coboldo:** nei tre lotti non ci sono coboldi; nessun «kobold».
- **Terreno difficile maggiore:** l10 #4 scrive «il terreno difficile e il terreno difficile maggiore»; nessun «superiore».
- **Danni persistenti:** gli altri tipi sono «danni persistenti da» vitalità, veleno, sanguinamento, acido o vuoto; «danni spirituali» precede sempre «persistenti».
  - l10 #160 rende «taking bleed damage» con «danni persistenti da sanguinamento»: lo script lo segnala, ma è giusto.
- **Prosciugato/Infiacchito:** accordati al soggetto («la creatura … è Infiacchita 2», l12 #94); niente Indebolito, Debilitato o Drenato.
- **Script, altre righe segnalate:** solo «in piedi», «tra i piedi», «mani e piedi» e «ai piedi», che sono modi di dire, più le conversioni in metri. Sono falsi positivi.

## Effetti
Gli «Effetto: X» sono 33. Di questi, 29 coincidono con il nome della capacità, compreso Flesh Mutation con la voce nuova. Gli altri, più un falso positivo dello script:
- **l10 #10, «Effect: Rage» → «Effetto: Furia»:** coincide con il nome che il parser dà a Rage (talento, feat-effects), quindi va bene.
- **l11 #24, «Effetto: Sotto Comando» ed «Effetto: Aura di Comando»:** il secondo coincide con il nome della capacità in `lotto-1`. «Under Command» è solo in `bestiary-effects` e il parser non lo traduce, ma il testo italiano è letterale e la resa è coerente con il report.
- **l11 #39:** è un falso positivo dello script, perché «Effect» qui è l'etichetta della struttura.
- **l12 #102:** è B1.

La voce `'Flesh Mutation'` è giusta: l'effetto esiste solo in `bestiary-effects`, e il nome è quello della capacità.

## Dubbi del report: rese consigliate

| Dubbio | Resa consigliata | Perché |
|---|---|---|
| Weaver Venom, «Veleno del Tessitore» (nome in `lotto-2`) | **«Veleno della Tessitrice»**, nel `names` di `lotto-2` e in l10 #104 | La capacità ce l'ha solo la Weaver of Webs (cercato in tutti i dati pf2e), che è femminile. La prosa di l10 #104 oggi dice «esposti al Veleno del Tessitore» parlando della Tessitrice. |
| Diving Specialist, «Specialista di Picchiata» | **«Specialista di Immersione»** | La capacità ce l'ha solo il Diver: è il tuffatore subacqueo, e la picchiata è in volo. Il vicino «Tuffatore Abile» resta. |
| Wall Charge, «Carica dal Muro» | **«Carica da Muro»** | La capacità ce l'ha solo il Demolitionist. È la carica che si piazza sul muro, e la prosa di l11 #111 dice già «carica da muro». |
| Driver: Autista, Conducente, Pilota | **«conducente»** nella prosa, come fanno i lotti | Il nome della capacità resta com'è. In l11 #135 «pilota un veicolo» è un verbo e va bene. |
| Bill-Band | **«combriccola»** | Rende il senso. Lasciarlo in originale non direbbe nulla al tavolo. |
| «tratto celato» minuscolo (l10 #97) | **minuscolo** | È la maggioranza dei testi (9 a 2). |
| Juggernaut (#495) | **«titano»** | In questa PR non compare. Nella #495 è coerente con la capacità Juggernaut = Titano. |

## Coerenza dei nomi con l'app e con la #495
- **Gamekeeper (B4).** Questa PR scrive «guardi**a**caccia» (l12, 7 volte), la #495 «guardacaccia» (l13 #0, Orc Gamekeeper, 4 volte). **Resa consigliata: «guardacaccia»,** la forma principale dei dizionari; «guardiacaccia» è una variante meno comune. **Va corretto in questa PR prima dell'unione**: sono 7 sostituzioni in l12, altrimenti entrano due nomi per la stessa creatura.
- **Squadron / Squad.** Nei lotti già uniti non c'è un precedente. Le rese di queste PR sono «squadra di arresto» (l10, Arrester Squadron), «squadrone di maghi della guardia» (#495, Watchmage Squadron) e «squadra di coscritti» (l11, Conscript Squad); per City Guard Squadron la prosa dice «le guardie cittadine», come l'inglese. **Resa consigliata: Squadron = «squadrone», Squad = «squadra»,** quindi «squadrone di arresto» in l10 #130-131 (2 volte). È facoltativo: il senso non cambia.
- **Gadgeteer.** Talos Gadgeteer è «inventore talos», Gadgeteer è «inventore di congegni». **Resa consigliata: «inventore di congegni talos»** anche per il primo (l10 #19, 2 volte). «Inventore» da solo si confonde con la classe Inventore.
- **Nomi coerenti con l'app:**
  - incantesimi: Palla di Fuoco, Ammaliamento, Flora Intricante, Travestimento Illusorio, Metamorfosi Maledetta, Scrutamento;
  - oggetti: Runa di Rinforzo (Moderata), Bastone della Terra (Maggiore) +3 colpo potente superiore;
  - capacità: Racconto Ipnotico, Colpo Reattivo, Cacciare la Preda;
  - azioni (verificate in `translations.ts` e `actions.it.json`): Sopravvivere, Fare Buona Impressione, Richiedere, Raccogliere Informazioni, Seguire Tracce, Mantenere l'Equilibrio, Aggrapparsi a un Bordo, Fuggire, Demoralizzare, Impersonare.

## Campione: fedeltà
Le 61 voci, più le 13 mirate, sono fedeli: niente omissioni, e dadi, CD e metri sono giusti (36 m, 30 m, 9 m, 1,5 m). Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate: Stupefatto, Accecato, Abbagliato, Maldestro, Stordito, Controllata, Velocizzato, Affascinata, Rotta;
- tratti, «prova semplice CD N», «sfida di N° livello».

I refusi dell'inglese sono resi con il senso giusto: «driver» in l11 #122 diventa il tuffatore, e il «Fallimento» mancante in l11 #66 è rimesso.

## Ricontrollo (3e9659d21, delta da 52f48e4f3): 0 alte, 0 medie, 0 basse
- **B1:** `'Guiding Words (Guide)': 'Parole Guida (Guida)'` sta in `EFFECT_NAME_IT_OVERRIDES`, nel blocco del lotto, e l12 #102 finisce con «Effetto: Parole Guida (Guida)».
- **B2:** in l11 #42, #57, #65, #71, #131 e #138 c'è ora «Intrattenere / Intimidire», compreso «Intrattenere recitando» in #42. Nei tre lotti restano 0 «Esibizione» e 0 «Intimidazione».
- **B3:** l11 #26 e #91 dicono «Blocco con lo Scudo», con «un Blocco» accordato.
- **B4:** «guardacaccia» in tutte le voci di l12; 0 «guardiacaccia».
- **Rese consigliate, tutte applicate:**
  - «Veleno della Tessitrice», nel `names` di `lotto-2` e in l10 #104;
  - «Specialista di Immersione» (`lotto-1`) e «Carica da Muro» (`lotto-2`);
  - «inventore di congegni talos» (l10 #19);
  - «Lo squadrone di arresto» (l10 #130-131, articolo accordato).
- **Glossario:** la riga «Tranche 2 l10-l12» contiene le rese di questa revisione.
- **Regressioni:** nessuna. Il delta tocca solo le righe elencate.
- **Unione:**
  - con la #495 (`tranche2-l13-l15`) e con la #497 (`tranche2-l16-l18`), `git merge-tree` dà 0 conflitti;
  - nello stato unito con la #495 non resta nessuna «Parata con lo Scudo» in `src`, se non la nota storica del glossario;
  - sul branch da solo restano 4 «Parata» in `feats.it.json` e `actions.it.json`, che spariscono quando entra la #495.
- **Fuori delta (seguito già noto):** «Esibizione» e «Intimidazione» restano nei lotti già uniti l03 (2), l04, l06 e l09 (1 ciascuno), oltre ai testi vecchi delle creature.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (402 s).
- Nessuna prova nel browser.
- Le circa 420 voci fuori dal campione le ho controllate solo con i pattern e con lo script degli effetti, senza leggerle.
