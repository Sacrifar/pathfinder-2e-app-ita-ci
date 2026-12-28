# Tranche 2, lotti l67-l69: testi delle creature

Branch `claude/tranche2-l67-l69`, creato da `origin/lavoro/migliorie-6` (a641d342a). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/515. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 453 testi di capacità (152 + 146 + 155) degli scenari della Pathfinder Society, in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l67.it.json` (scenari #2-03 – #2-16);
  - `l68.it.json`;
  - `l69.it.json`.
- **Brief e scheletri:** tre subagenti hanno tradotto con il brief comune, che contiene le regole delle revisioni #504, #507 e #511:
  - incantesimi legacy con il nome Remaster;
  - Conoscenze fra parentesi e Arcano;
  - titoli tradotti, salvo i soprannomi inglesi già presenti nell'app;
  - «assaltatore» per striker, mai «colpitore»;
  - esclusione dei testi già presenti in altri file.

  `scheletro.mjs` non ha escluso nessuna voce.
- **Correzione mia:** l69 #99 (Aspis Striker, Surprise Attack): «l'assalitore dell'Aspis» → «l'assaltatore dell'Aspis», come la resa di l10 (imboscatore / assaltatore / bruto mitico).
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro: `controlla.mjs` non segnala nessuna chiave fuori elenco.
- **Testi ancora da tradurre:** 2.999 sulla base a641d342a con i tre lotti. Senza l55-l57 della #511, che non è ancora unita, erano 3.452.
- **`src/data/effectNamesIt.ts`:** nessuna voce nuova. Prepare Fangs (l68) non è noto al parser; «Preparare le Zanne» è facoltativo.

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

### l67

| Inglese | Proposta | Voci |
|---|---|---|
| Frost Troll Hunter | cacciatore troll del gelo (come gigante del gelo) | #9-10 |
| Frostbitten Trollhound | segugio dei troll assiderato | #12 |
| Ash Skeleton | scheletro di cenere | #20-22 |
| Fire-Eye (Cyclops) Zombie / Flaming Eye | zombie (ciclope) dall'occhio di fuoco / occhio fiammeggiante | #23-28 |
| spiked club | clava chiodata | #26 |
| Storm Bear | orso della tempesta | #31-33 |
| Zombie Grindylow | grindylow zombie | #36, #58 |
| Sea Devil Impaler / barbed trident | impalatore diavolo marino / tridente uncinato | #41-43 |
| The Saboteur (titolo) | il Sabotatore | #49 |
| The Scholar of Sorts (titolo) | lo Studioso | #74-81 |
| Scorched Earth clipper / scout / sharpshooter | tagliatore / esploratore / tiratore scelto Scorched Earth (clan in originale) | #82-86 |
| Aspis Guard / Aspis Veteran Guard | guardia / guardia veterana dell'Aspis | #97-101 |
| Giant Worker Ant | formica operaia gigante | #104 |
| Mercenary Trapper / mechanical jaws trap | trappolatore mercenario / tagliola meccanica | #109-110 |
| Corrupted Wildfire | incendio selvaggio corrotto | #111-113 |
| blighted (leshy, alberi, funghi) | leshy fungo / foglia corrotto dalla piaga; albero, funghi, alberelli corrotti dalla piaga | #118-128 |
| Demonplague Zombie | zombie della piaga demoniaca | #125 |
| thorn spike | spuntone di spine | #127 |
| Ragewight | wight della furia | #129-134 |
| Burned-Out Efreet | efreeti esaurito (efreeti come in l01) | #135-136 |
| Planar Nixie | nixie planare | #138-151 |
| Mephit Swarm | sciame di mefit | #140, #142 |
| noble genie / wishcraft | genio nobile / arte del desiderio | #147, #150 |

### l68

| Inglese | Proposta | Voci |
|---|---|---|
| (Tough) Leaded Skeleton | scheletro impiombato | #9-12 |
| (Insidious) Dragon Forest Rot | marciume della foresta (draconico) | #13-19 |
| (Reinforced) Animated Guardian (Warrior) | guardiano animato | #20-23 |
| Duergar Raider | predone duergar | #22 |
| Scorched Earth Mephit | mefit della terra bruciata | #24-25 |
| Yeth Warbeast | bestia da guerra yeth | #34-36 |
| Cyclops Bodak | bodak ciclope | #47-50 |
| Disciple / Hand of Urxehl | discepolo / mano di Urxehl | #51-52, #95-100 |
| Daughter of Cocytus Enforcer / Grunt / Tough | esecutrice / sgherro / dura delle Daughters of Cocytus (organizzazione in originale; «dura» dopo la revisione, come tough = duro in l31-l33) | #63-69 |
| Mother Forsythe / Uncle Jeb | Madre Forsythe / Zio Jeb | #70-72, #121 |
| (Deep) Shadow Guardian | guardiano d'ombra | #122-127 |
| Umbral Drake | drake umbrale | #128-131 |
| Monastic Bodyguard | guardia del corpo monastica | #135-138 |
| Enduring Zombie Hulk | zombie colosso tenace | #144-145 |

### l69

| Inglese | Proposta | Voci |
|---|---|---|
| Bloody Beetle Exoskeleton | esoscheletro di scarabeo insanguinato (nei testi, in breve, «l'esoscheletro di scarabeo») | #1-2 |
| Sulfuric Slime | melma sulfurea | #4-5 |
| Scalding Mephit | mefit ustionante | #21-22 |
| Cobbled Bruiser / Brutalizer | picchiatore / massacratore di ciottoli | #54-59 |
| Ninth Army Operative / Soldier | agente / soldato della Ninth Army | #60-65 |
| Woodsedge Lodge (luogo) | Loggia di Woodsedge | testo di l69 |
| lesser warped wave | onda distorta inferiore | #72-80 |
| Aspis Warden e Bulwark / Enforcer / Oppressor / Usurper / Striker | custode / esecutore / oppressore / usurpatore / assaltatore dell'Aspis | #95-100 |
| Duergar Crusher | schiacciatore duergar | #101-102 |
| Bergworm (Tyrant) | verme degli iceberg | #112-115 |
| Pup of Tindalos | cucciolo di Tindalos | #131-134 |
| Shobhad Hunter | cacciatore shobhad | #139-142 |
| Temporal Echoes | echi temporali (nei testi, al singolare, «l'eco temporale») | #143-146 |
| Skeletal Pathfinder | Pathfinder scheletrico | #154 |

## Pre-Remaster (resi alla lettera)

- l67:
  - livelli degli incantesimi diventati ranghi (#139, #144, #149, #151);
  - «probabilità caotiche» (#75), che non è allineamento.
- l68: «creatura Buona» (#36), «tratto buono» (#76), scuola Evocazione.
- l69: plane shift = Teletrasporto Interplanare, ammaliamento, livelli → ranghi.

## Dubbi (da decidere solo se si vuole)

1. **Ravener Husk:** l68 #80-83 usano «guscio di ravener», come il nameIt della creatura nell'app («Guscio di Ravener»). Il glossario, t15, l39 e l44 dicevano invece «involucro di ravener». **Deciso dal coordinatore:** «guscio di ravener» ovunque; in questa PR ho allineato la riga T13-T15 del glossario, t15 (Soul Ward), l39 (Failed Ravener) e l44 (Soul Ward).
2. **Attack of Opportunity** (l67 #39, l69 #33 e #154): resta «Attacco di Opportunità», il nome legacy che l'app usa già per questa capacità delle creature (it.ts, l15, l44). Non è la reazione Remaster Colpo Reattivo.
3. **Rese da confermare:**
   - l67 Ash Form: Immobile → condizione Immobilizzato;
   - l67 Gory Hydration: «1d4 bleed» → «danni da sanguinamento»;
   - l67 Tangling Kelp: «-10» senza unità → –3 m;
   - l67: Minion = tirapiedi, come traitLabel, mentre nomi.mjs dà «Servitore»;
   - l67: Scorched Earth in originale come nome di clan. translations.ts ha «Terra Riarsa» come nome di capacità;
   - l68: Clouded Quartz in originale; Quickened = Velocizzato.
4. **Refusi dell'inglese** tradotti secondo il senso (l67: Terrifying Charge, Swipe, Rage, Acrid Cloud).

Falsi positivi di `controlla.mjs` rimasti:
- l67 #9-10 «troll del gelo», che è un nome e non il danno cold;
- l69 #48 Metamorfosi Maledetta;
- l69 #135 Fiala di Gelo.

## Comandi

- `controlla.mjs`: l67 152/152, l68 146/146 OK, l69 155/155. Restano solo i falsi positivi elencati sopra.
- Una scansione mia sui testi italiani cercava:
  - colpitore, «di status», gelo, Requisito/Prerequisito, allineamento, positivo/negativo, piedi/ft;
  - nomi legacy di incantesimi rinominati.

  Ha trovato solo usi corretti: condizioni (Stordito), malattie («senza effetti negativi»), tirapiedi, centopiedi, il pre-Remaster già elencato e i nomi con «gelo».
- Guardie mirate, `maxForks=2`, 19 file:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist, creatureSkillNamesItScan.

  Tutte verdi: 96 + 73 test.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- `npm run test:guardie`: **non eseguito**, su indicazione del coordinatore (niente comandi pesanti finché il suo controllo completo non è finito). Lo copre il controllo completo prima del merge.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda; se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM. Tra parentesi c'è il nome inglese della capacità. Quello che conta è il testo.

1. **Frost Troll Hunter** (Ice Stride). Atteso: «Un cacciatore troll del gelo non è ostacolato dal terreno difficile causato da neve o ghiaccio…».
2. **Ash Skeleton** (Ash Form). Atteso: «Lo scheletro di cenere si sgretola in cenere o si ricompone in posizione eretta…».
3. **Perizia (5-6)** (Improvised Wishcraft). Atteso: «(Linguistico, Mentale) Effetto Perizia spinge una creatura a esprimere un desiderio…».
4. **Yeth Warbeast** (Sinister Bite). Atteso: «Una creatura Buona morsa da un segugio yeth deve effettuare un tiro salvezza su Volontà CD 25…».
5. **Brittle Ravener Husk** (Boneshatter). Atteso: «Innesco Il guscio di ravener subisce danni contundenti…».
6. **Aspis Striker** (Surprise Attack). Atteso: «Nel primo round di combattimento, se l'assaltatore dell'Aspis tira Inganno o Furtività per l'iniziativa…».
7. **Skeletal Pathfinder** (Set Defense). Atteso: «Il Pathfinder scheletrico predispone la sua glaive (o un'altra arma con portata)…».
8. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

Nessuna. I nomi sono stati approvati con la proposta consigliata. La revisione ha chiesto B1 (Daughter of Cocytus Tough = «la dura») e gli allineamenti su ravener: tutto fatto.
