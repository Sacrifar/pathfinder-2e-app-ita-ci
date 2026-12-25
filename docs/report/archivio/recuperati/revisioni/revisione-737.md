# Revisione #737: l'inglese tra parentesi nei testi (claude/fix-testi-inglese, punta a85fb5f0b)

## Ricontrollo dei 7 commit dopo a85fb5f0b (punta 8325ca432)

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere (una parola in `characterChoices.ts`).**

Ho letto in sola lettura il diff `a85fb5f0b..8325ca432` (14 file). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (0e09d5eec). Non ho lanciato test.

### B1 della prima revisione e glossario: chiusi ✓

- **Eccezioni.** Le due righe sono tolte da `GLOSSE_VOLUTE`. La regola `glossa-inglese-tra-parentesi` ora contiene anche `summon` e `incarnate`, con due casi nuovi nel test («il tratto evocazione (summon)», «incarnazione (incarnate)»).
- **Glossario.** Le righe nuove (summon = Convocazione, summoned = Evocato, incarnate = Incarnato; i tratti col nome di un'azione) coincidono con `TRAIT_IT`: disarm Disarmo, grapple Lotta, shove Spinta, trip Sgambetto, sweep Spazzata, parry Parata.

### Colpo Potente, accurata, pugnalata alle spalle, disarmo, Serbatoio Magico ✓

- **Colpo Potente.** «runa di Colpo Potente» e «<em>Colpo Potente</em>» seguono il glossario (riga 88).
- **Serbatoio Magico.** È il nome della runa spell reservoir già in uso nell'app.
- **Accurata/accurato.** finezza → accurata o accurato in 18 testi, più `classSpecializations.ts` (Canaglia, Ladro) e `monkStances.ts` (Posizione della Gru). L'accordo è giusto ovunque: «armi agili o accurate», «arma accurata», «attacco senz'armi accurato».
- **Pugnalata alle spalle.** Corregge «attaccare alle spalle» (backstabber), che era la resa sbagliata.
- **Regola `finezza-tratto`.** Il test prova 6 forme vietate e 3 usi comuni lasciati liberi («naturale finezza», «finezza e astuzia», «finezza fisica»).

### 1. Le azioni vere non sono state toccate ✓

- **Le 62 sostituzioni.** Le ho estratte tutte dal diff parola per parola dei dati: sono tutte in minuscolo e tutte in un elenco di tratti («il tratto…», «i tratti… e…», o le parentesi dei Colpi delle creature).
- **Azioni rimaste.** Le azioni con la maiuscola restano: «puoi usare l'azione…», «per scegliere Afferrare, la tua arma deve avere il tratto lotta», «un tratto di catena, che aiuta a disarmare».
- **Regola `tratto-col-verbo`.** Colpisce solo il verbo dentro un elenco di tratti o tra parentesi. Il caso negativo del test copre «tentativo di Spingere», «aiuta a disarmare», «può usare Afferrare».
- **Eidolon.** Le tre etichette dei tratti in `it.ts` (`eidolon.trait.disarm/shove/trip`) ora sono sostantivi, come `TRAIT_IT`. Sono etichette di tratti, non azioni: giusto.

### 2. grapple = «lotta» e brawling = «Lotta»: sì, è ambiguo

- **Il problema.** Il tratto grapple «lotta» è giusto: è `TRAIT_IT` ed è approvato. L'ambiguità nasce da `WEAPON_GROUP_NAMES_IT.brawling = 'Lotta'` in `src/utils/characterChoices.ts:20`, i gruppi di armi di Weapon Mastery e Weapon Legend del Guerriero.
- **Perché va corretta lì.** Il glossario (riga 238) e tutti i testi chiamano il gruppo brawling «rissa» («gruppo rissa», «gruppo di armi rissa»). Quindi «Lotta» come gruppo è la resa sbagliata, e la riga nuova del glossario ora lo rende evidente: chi sceglie il gruppo «Lotta» lo leggerebbe come il tratto.

#### B1 (bassa, preesistente ma in contrasto con la riga nuova del glossario)

- **Correzione.** In `characterChoices.ts:20` va scritto `brawling: 'Rissa'`, come gli altri gruppi al plurale o col nome del gruppo.
- **Controllo prima di cambiare.** Va guardato se qualche test fissa «Lotta» per quel gruppo.

### 3. Otto testi a campione (sui 37 del commit 7b780bac7) ✓

1. **Forcone da tigre:** «con i tratti disarmo e lotta». ✓
2. **Arma mentale** (due talenti): «Scegli due dei seguenti tratti di arma: lotta, modulare (C, P o T), non letale, spinta o sgambetto». ✓
3. **Lingua flagello:** «ha i tratti disarmo, spazzata e sgambetto» (correggiato). ✓
4. **Charthagnion:** «Armi con il tratto disarmo o parata». ✓
5. **Scudo:** «ottiene il tratto spinta. Quando…Spingi», con il tratto distinto dall'azione. ✓
6. **Creature l23 / tranche:** «frusta (disarmo, accurata, non letale, portata 6 m)», «catena chiodata (disarmo, sgambetto, portata 4,5 m)», «fauci (lotta)». ✓
7. **Pugno incatenato:** «con i tratti disarmo, accurato, portata e sgambetto». ✓
8. **Zanne:** «È un attacco senz'armi con i tratti accurata e lotta». ✓

Senso e accordo sono giusti in tutti e otto.

### Note (non rilievi)

- **Maiuscole.** `feats.it.json:4203` ora scrive «i tratti Agile, Accurata, Non letale e Senz'armi», con le maiuscole nel mezzo della frase. Le voci gemelle (righe 6386 e l65) già lo facevano, quindi è uno stile preesistente. Se si vuole uniformare al minuscolo degli altri testi, è un giro a parte.
- **«gruppo di armi da rissa».** Compare nel testo del pugno di pietra, mentre gli altri scrivono «gruppo di armi rissa»: preesistente, già segnalato.

---

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere (una riga di eccezioni).**

Ho rivisto in sola lettura il diff `367af126b..a85fb5f0b` (2 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (ef6598026). Non ho lanciato test.

## 1. «convocazione» e «incarnato»

- **Termine del tratto.** Nell'app il tratto summon si legge già «Convocazione» (`TRAIT_IT` in `src/utils/traitLabel.ts`, riga 45), e incarnate «Incarnato» (riga 133). Sono le etichette che compaiono sulle chip dei tratti, quindi «con il tratto convocazione o incarnato» nei testi è coerente con quello che il giocatore vede sulla voce. ✓
- **Perché «evocazione» era sbagliata.** «evocazione» è la vecchia scuola conjuration (`TRAIT_IT.conjuration = 'Evocazione'`): con la glossa la frase nominava il tratto sbagliato. La correzione è giusta.
- **«Evoca Immondo» non contraddice.** È il nome di un incantesimo (verbo all'imperativo, come Evoca Non Morto), non il nome del tratto.
- **Due lacune preesistenti, fuori ambito.**
  - Il glossario non registra il tratto summon. `docs/GLOSSARIO-IT.md` riga 220 elenca alcuni tratti di `TRAIT_IT`, ma non summon né incarnate.
  - Il tratto summoned si legge «Evocato» (riga 143), quindi la famiglia è mista: tratto «Convocazione», creatura «Evocata», incantesimi «Evoca».

  Propongo una riga di glossario che fissi summon = Convocazione, summoned = Evocato, incarnate = Incarnato. Se si preferisce un'unica famiglia (summon = «Evocazione» non si può, è conjuration), la scelta va all'utente.

## 2. Dieci descrizioni a campione (una ogni 8 delle 81, confrontate con l'inglese)

1. **Tangled Forest Stance.** «gruppo di armi rissa» al posto di «gruppo di lotta (brawling)»: corretto. Nella stessa frase resta però «finezza» (vedi fuori ambito).
2. **Sense Holiness.** «tratto sacro» senza «(holy)»: la frase regge. ✓
3. **Fused Staff.** «tratto manipolare»: ✓. Resta «runa striking», inglese senza parentesi (vedi fuori ambito).
4. **Spell Crash.** «tratto spinta / sgambetto» senza glossa: corrisponde a shove/trip. ✓
5. **Hidden Thorn.** «tratti accurato e senz'armi»: ✓
6. **Retractable Claws.** «gruppo da rissa», «agile, accurato e senz'armi»: ✓. «gruppo da rissa» e «gruppo di armi rissa» convivono, ma il senso è lo stesso.
7. **Howling Aspect.** «finezza» → «accurato», «gruppo di lotta» → «gruppo di armi rissa»: correzioni giuste (finesse non è un'azione di lotta). ✓
8. **Zip! Zoom!** Take Wing → «Prendere il Volo»: è il nome di `translations.ts` (riga 1348; Take Flight = Spiccare il Volo, riga 1230). La glossa nascondeva proprio lo scambio. ✓
9. **Lavasoul.** «agile, accurato nel gruppo di armi rissa»: ✓
10. **Emerald Boughs Hideaway.** envision → «componente di visualizzazione», due volte. È la resa più usata nell'app (51 volte in `equipment-combat.it.json` e nei glifi delle azioni). ✓

In tutti e dieci i casi, senza glossa la frase resta grammaticale e il senso coincide con l'inglese.

## 3. La regola non tocca le glosse volute del 27/11

- **Nessuna sovrapposizione.** L'elenco chiuso della regola `glossa-inglese-tra-parentesi` non contiene nessuno dei termini inglesi di `GLOSSE_VOLUTE` (`testoIt.eccezioni.ts`): Outwit, Precision, Flurry, Vindicator, Quickened, Stride, summon, incarnate, spellshaping. «summoned» è nell'elenco, «summon» no. «Muoversi (Stride)», «Veloce (Quickened)», «Superare in Astuzia (Outwit)» e simili restano liberi. ✓
- **Unica sovrapposizione: `lore`.** Le due etichette di `it.ts` con «Conoscenza (Lore)» sono in whitelist, con motivo e rimando a `INGLESE_VOLUTO`. Il resto di «(Lore)» nella prosa viene giustamente segnalato: lì tra parentesi va il sottotipo («Conoscenza (Navigazione)»). ✓
- **Test della regola.** Ha un caso positivo e uno negativo, e la guardia, secondo il report, è verde sull'intera base dopo la correzione.

### B1 (bassa): due righe ormai sbagliate in `GLOSSE_VOLUTE`

- **Problema.** `['evocazione', 'summon', …]` e `['incarnazione', 'incarnate', …]` dichiarano ancora «evocazione (summon)» e «incarnazione (incarnate)» come glosse volute. Ora nessun testo le usa, ma l'eccezione autorizzerebbe di nuovo proprio la resa sbagliata (conjuration al posto di summon) se un lotto futuro la reintroducesse.
- **Correzione proposta.** Toglierle, oppure sostituirle con `['convocazione', 'summon', …]` e `['incarnato', 'incarnate', …]` se si vuole tenere la glossa riconoscibile. W lo dichiara nel report come decisione aperta; consiglio di toglierle.

## Fuori ambito, preesistenti (da assegnare, non rilievi di questa PR)

- **«finezza».** Resta in testi senza glossa, per esempio Tangled Forest Stance, «tratti agile, finezza, non letale e senz'armi». Il tratto finesse nell'app è «Accurata/accurato».
- **«runa striking».** Inglese senza parentesi in Fused Staff; il glossario (riga 88) vuole «colpo potente».
- **Già elencati da W:** «senso del tremore» e «percezione delle vibrazioni», Lifesense a tre rese, brawling «Lotta» in `characterChoices.ts`, «Cervo-topo».

## Non verificato

- **Controlli:** test, guardie e build non li ho lanciati.
- **Browser:** le ricette restano al QA.
