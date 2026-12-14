# Tranche 2, lotti l16-l18: testi delle creature

Branch `claude/tranche2-l16-l18`, creato da `origin/lavoro/migliorie-6` (a1c347eac, dopo l'unione della #494). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/497. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 365 testi di capacità (145 + 114 + 106) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l16.it.json`: Lost Omens Draconic Codex e Monsters of Myth;
  - `l17.it.json` e `l18.it.json`: Draconic Codex.
  - Li hanno tradotti tre subagenti con il brief aggiornato. Il brief contiene le regole nuove (Fiamma Stregata, Fiamma Stregata Opportuna, fuoco stregato, Naniti, bestia dei ninnoli) e le lezioni di l07-l09: «CD di Tempra», Blocco con lo Scudo, Intermezzo, e gli effetti che il parser conosce solo in parte.
  - In questi tre lotti non compaiono Witchflame, Witchfire, Nanites e Bauble Beast.
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro byte per byte, compresi «Sea Archragon» e l'apostrofo curvo di «Dragon’s Teeth».
- **Coerenza:** le capacità dei draghi riusano le frasi già approvate per le età più giovani (e05-e10, t06-t13, lotto-1/2), cambiando solo numeri e frasi diverse.
- **Testi ancora da tradurre:** 9.282, cioè 10.033 − 386 (l04-l06, già nella base) − 365. Nessun testo di l16-l18 resta nella raccolta.
- **Codice:** nessun file toccato. Gli effetti di questi lotti o sono già resi come dice il parser, oppure il parser non li conosce per niente; in quel caso il testo usa il nameIt («Effetto: Comando dell'Artefice», «Nutrito dal Metallo», «Ispirare l'Emissario», «Prosciugare il Vigore»).

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

| Inglese | Proposta consigliata | Voci |
|---|---|---|
| Spawn of Kothogaz | progenie di Kothogaz (come «progenie ululante» di l15) | l16 #13-14 |
| Elder Wyrmwraith | wyrmwraith anziano (wraith resta in originale, come da glossario) | l17 #7-13 |
| Pearl Dragonet | draghetto di perla (Dragonet = draghetto, già in uso) | l17 #79 |
| Oath Dragon / Oath Archdragon | drago / arcidrago del giuramento (già in 2 testi approvati) | l17 #66-75 |
| Time Dragon / Time Archdragon | drago / arcidrago del tempo | l18 #31-39 |
| Sea Dragon | **drago del mare**: e06, e09 e spells.it.json; lotto-2 e backgrounds hanno «drago marino» | l18 |
| Wish Dragon | **drago del desiderio**: e08 ed e10, 6 volte; lotto-1 ha una volta «drago dei desideri» | l18 |
| Ghostly Hoof | zoccolo spettrale | l16 #17 |
| dream wisps | volute di sogno | l16 #11 |
| Colpi: quarterstaff, boiling club, salt dart, toothed shredder, spike | Colpo di bastone, di clava bollente, di dardo di sale, di trinciatore dentato, di spuntone | l16 #29, #39, #40, #42, #46 |
| spectral claws / jaws / claw | artigli / fauci / artiglio spettrale (Colpo) | l17 #11-12; l18 #103 |
| Pressurized (stato dell'artiglio) | Pressurizzato (da «Pressurizzare l'Artiglio») | l16 #36-39 |
| morph (forma degli artigli) | forma | l16 #32 |
| silenced (non è una condizione) | ridotta al silenzio | l18 #76 |
| timeshifted | spostata nel tempo | l18 #34-39 |
| ectoplasmic veil | velo ectoplasmatico | l18 #104 |
| Artificer's Command, Drain Vigor (effetti) | Comando dell'Artefice, Prosciugare il Vigore (dal nameIt) | l16 #58; l18 |

Restano in originale: Somnalu, Taljjae, Tehialai, Temteki, Ulistul, Ulgrem-Axaan, Spring-Heeled Jack, Kothogaz, la Mosquito Witch, lo Spectral Devil, l'ulgrem-lurann, il wyrmwraith.

## Pre-Remaster (resi alla lettera)

- l16 #15 Rejuvenation: «essenza pura e malvagia», «una divinità buona», «Consacrare intensificato almeno al 6° rango».
- l16 #24 Flexible Counterspell: «incantesimo di rango pari o inferiore / superiore».
- Per la regola nuova del coordinatore (rango per gli incantesimi anche quando l'inglese dice «level»), #15 e #24 sono passati da «livello» a «rango». Resta «livello del drago» in l18 #84, perché è il livello della creatura.
- In l17 e l18 non ce ne sono.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l16 #65:** deciso nella revisione #497, rilievo M1. Foundry ha scambiato i due numeri, mentre il manuale (Draconic Codex) dice «50-foot cone (DC 44 basic Reflex save)». Il testo è ora «cono di 15 m (tiro salvezza base su Riflessi CD 44)»; l'inglese, che è la chiave, resta com'è.
   - Sempre dalla revisione:
     - Intimidire al posto di «Intimidazione» (l16 #43);
     - Intrattenere al posto di «Esibizione» (l17 #58, #61);
     - drago del mare e drago del desiderio allineati in lotto-1, lotto-2, backgrounds, thaumaturge.ts e classSpecializationDescriptionsIt.ts;
     - dragonKinds Oath / Time;
     - i nomi della tabella approvati, con la riga nel glossario.
2. **Refusi dell'inglese** tradotti secondo il senso:
   - Fortune Fog = Nebbia del Caso (l17 #79);
   - «possible features» = futuri possibili (l17 #76);
   - «young wailing dragon» nelle versioni Antico e Arcidrago, tradotto com'è (l18 #70, #77).
3. **Incongruenza della fonte:** con Tenebrous Breath il fallimento critico dà Infiacchito 2, meno del fallimento (l18 #43, #48). Tradotto fedelmente.
4. **Formule uniformate in questi lotti**, che differiscono da file vecchi: si possono allineare in un giro dedicato.
   - «non subisce effetti», contro «non è influenzata»;
   - «che ha attivato l'innesco», contro «che ha innescato la reazione»;
   - «drago runico» (nomi.mjs), contro «drago delle rune»;
   - «Intermezzo», contro «Tempo Libero» in e08;
   - «Fiuto», contro «Olfatto»;
   - «drago di salamoia», contro «della salamoia»;
   - Incapacitazione e Affascinato, contro «incapacitante» e «Affascinata» di testi vecchi.
5. **BT = «SR»** (l17 #49, #52): nei testi approvati ci sono sia «SR» sia «Soglia di Rottura».
6. **Bleed senza «persistent»** è reso come danni persistenti da sanguinamento (l16 #42).
7. **«40 healing Hit Points»**, resto di un'annotazione, è reso con 40 Punti Ferita (l16 #69).
8. **Altre rese:**
   - «condemned to Hell» = dannata all'Inferno (l17 #4), per non confonderlo con Condannato;
   - «dizzy» = frastornata (l16 #90), per non confonderlo con Stordito.

## Comandi

- `controlla.mjs`: 145/145, 114/114 e 106/106, tutti OK.
- Una scansione mia sui soli testi italiani non trova nessuno di questi: Metamorfosi, Inabilitante, incapacitante, gelo, «tiro salvezza di», kobold, prova piatta, ft, feet, «bonus di status», danni persistenti con l'aggettivo dopo, Witchflame, Nanites, Bauble.
- Guardie mirate, `maxForks=2`, 15 file e 156 test verdi:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- `npm run test:guardie`: esito nella sezione sotto.

### test:guardie

Tutto verde in 472 s, sulla base a1c347eac con i tre lotti:
- corsa principale: 68 file, 4.309 test passati e 30 saltati;
- corsa audit: 12 file, 160 test;
- corsa isolati: 1 file, 2 test.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM.

1. **Spawn of Kothogaz**, Decadimento Disarmonico. Atteso: «(Veleno) Quando una progenie muore, la sua putridità penetra nel terreno in un'esplosione di 30 m…».
2. **Ulistul**, Comando dell'Artefice. Atteso: «Frequenza una volta per round Effetto Ulistul dirige un costrutto entro 18 m…»; il testo finisce con «Effetto: Comando dell'Artefice».
3. **Adamantine Archdragon**, Soffio di Valanga. Atteso: «(Primordiale) Il drago erutta una massa di macigni che infligge 17d8 danni contundenti in un cono di 15 m (tiro salvezza base su Riflessi CD 44)…».
4. **Empyreal Archdragon**, Soffio Spirituale. Atteso: «(Divino, Sacro, Spirito) …19d8 danni spirituali in un cono di 18 m (tiro salvezza base su Riflessi CD 46)».
5. **Oath Archdragon**, Maledizione dello Spergiuro. Atteso: «(Maledizione, Morte, Divino) Se un compagno legato infrange volontariamente il suo giuramento…», con «Condannata 1».
6. **Rime Archdragon**, Ghiaccio Perforante. Atteso: «…8d6 danni perforanti + 4d6 danni da freddo (tiro salvezza base su Riflessi CD 40)».
7. **Time Archdragon**, Soffio dello Spostamento Temporale. Atteso: «…in un cono di 24 m… tiro salvezza su Volontà CD 46… Successo critico: la creatura non è influenzata».
8. **Wailing Archdragon**, Rubare il Suono. Atteso: «…o diventare Assordata e ridotta al silenzio per 1 round».
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

I nomi delle capacità nelle intestazioni sono quelli già in uso. Sono da guardare solo i testi.

## Decisioni richieste

- **Approvazione dei nomi** della tabella, con la proposta consigliata.
- **Sea Dragon e Wish Dragon:** i precedenti sono misti. Se si sceglie l'altra forma, si allineano i file indicati.
