# Tranche 2, lotti l43-l45: testi delle creature (avventure, Pathfinder #182-#191)

- **Branch:** `claude/tranche2-l43-l45`, partito da `origin/lavoro/migliorie-6` (8e2573ec0). Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** [#508](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/508), verso `lavoro/migliorie-6`.
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l43.it.json`, `l44.it.json` e `l45.it.json`. Hanno lo stesso formato di l01 e il glob `creatures-*-texts` li carica senza codice.
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l43 l44 l45`;
  - tre subagenti sonnet hanno tradotto in parallelo, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md` aggiornato e le regole recenti del coordinatore;
  - io ho controllato la coerenza fra i lotti, corretto le voci elencate sotto e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l43.md`, `report-l44.md` e `report-l45.md`.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l43 | #182 Graveclaw (25), #183 Field of Maidens (63), #184 The Ghouls Hunger (50) | 138/138 | OK (1 falso positivo) | 25 righe + 2 luoghi |
| l44 | #184 (8), #185 A Taste of Ashes (70), #186 Ghost King's Rage (78) | 156/156 | OK | 27 righe + 2 luoghi |
| l45 | #186 (16), #190 The Choosing (61), #191 The Destiny War (42) | 119/119 | OK (1 falso positivo) | 21 righe + 2 luoghi |

**Falsi positivi:**
- l43 #104: «Successo critico: Harmony…», dove Harmony è il nome di un PNG.
- l45 #33: «Raggio di Gelo», il nome dell'incantesimo Ray of Frost.

**Lotti con la stessa avventura:**
- l43 e l44 hanno in comune #184. Le 8 voci di l44 non introducono nomi nuovi: vampiro, pipistrello gigante, ghoul e PNG.
- l44 e l45 hanno in comune #186, ma non condividono creature. I nomi comuni coincidono: «necromante» in l43 #16 e in l44 «truppa di necromanti».

## Regole recenti: verificate su tutte le voci

- **Sanguinamento secondo l'inglese:** «danni persistenti da sanguinamento» solo con persistent, altrimenti «danni da sanguinamento». Lo script confronta inglese e italiano voce per voce, con 0 differenze.
- **Etichette:** Requirements = **Requisiti** (nessun «Requisito»), Prerequisites = Prerequisiti.
- **Niente** «status», «ricalibrare», «Conoscenza della X», «Esibizione», «Intimidazione», «Rimuovere Maledizione», «Borsa Conservante» né «Fetore Xulgath».
- **Incantesimi «di N° rango»:** le sole «di N° livello» rimaste sono livelli di creature, in l43 #2, #12 e #101.
- **Le altre regole:**
  - tiri salvezza «su»;
  - prova semplice;
  - minuscola dopo gli esiti;
  - niente «feet» o «ft»;
  - niente «striking» né «kobold»;
  - niente tratti di allineamento in testa alle liste tra parentesi;
  - niente «Parata con lo Scudo», «copertura inferiore» né «terreno difficile superiore».
- **Correzione mia:** l43 #16, «negromante» → **necromante**, come chiede `glossarioVietati`.
- **Eccezione, non corretta:** l43 #114 contiene «Esibizioni Confusionarie». È il nome italiano già in app della capacità Confusing Display (`nameIt`), non l'abilità Performance, e la guardia non lo segnala. Se si vuole un nome senza «Esibizione», va cambiato insieme al nome in app: è un seguito fuori lotto.

## Revisione #508 (2026-12-05)

**Seconda tornata (revisione su 8846acdac: 0 alte, 0 medie, 4 basse):**
- **B1, l43 #118:** Fuoco delle Fate → **Luce Rivelatrice** (faerie fire, legacy).
- **B2, l45 #77:** Harrowheart → «nel **Cuore dell'Harrow**».
- **B3, l45 #73 e #76:** «gettone della strega» e «Pegno della Strega» → **Gettone della Strega**, il nome dell'oggetto.
- **B4, l45 #80 e #89:** **mazzo di Harrow**, **lettura dell'Harrow**, **carta Harrow**.
- **Titoli, con la regola nuova del brief:**
  - l45 #89: il Prince of Wolves → **il Principe dei Lupi**;
  - l45 #107 e #108: la Fate's Prophet → **la Profetessa del Fato**;
  - l44 #118-122: la Matron Uldrula → **la Matrona Uldrula**;
  - l45 #63 e #64: Queen Kawlinawk → **la Regina Kawlinawk**;
  - l45 #78 e #80: All-Seeing Hajeck → **Hajeck l'Onniveggente**;
  - Lady Arodeth resta.
- **Verifica:** uno script confronta i file con HEAD. `en`, `name` e `creatures` sono invariati; sono cambiate solo 1, 5 e 10 voci `it`, e non resta nessuna forma vecchia.
- **Seguiti fuori lotto, non toccati:**
  - in `creatures-bestiary-texts/lotto-1.it.json` (riga 3990) la capacità Witch Token si chiama ancora «Pegno della Strega»;
  - «Fuoco delle Fate» compare anche in altri lotti (l20, l33, l34, lotto-2) e in `criticaldeck.it.json`. Va verificato se lì è il nome dell'incantesimo.
- **Glossario:** la riga «Tranche 2 l43-l45» è aggiornata.

**Prima tornata:**

- **Nomi:** il coordinatore li ha approvati in blocco, Ratfolk = **rattoide**. La riga «Tranche 2 l43-l45» è nel glossario.
- **Incantesimi legacy**, che prendono il nome Remaster (brief, punto «incantesimo legacy rinominato»):
  - l45 #33: Spruzzo Acido / Raggio di Gelo → **Esplosione Caustica / Morso Gelido**. Non era un falso positivo;
  - l43 #8: Freccia Acida (acid arrow, `remaster: false`) → **Presa Acida**.
  - Controllo su tutte le voci dei tre lotti:
    - gli altri incantesimi citati hanno già il nome Remaster (Forma di Vapore, Cavalcatura Meravigliosa, Dissolvi Magia, Volo, Danno);
    - Imitare Non Morto non ha un equivalente Remaster e resta;
    - in l44 #139, «Destriero Fantasma» è il nome della capacità di Seldeg, già in app: resta.
- **Personality Fragments (l43 #55-58): nessuna chiave doppia, quindi le voci restano.**
  - Le quattro voci sono di Prachalla, Prince Doriel, Princess Kerinza e Restored Doll, con un testo inglese diverso da quello di lotto-2 e x04: «the donor's soul personality», contro «its donor soul's personality» delle Soulbound Doll.
  - Uno script con `normalizeSummonText` non trova nessuna chiave di l43-l45 negli altri lotti, né nei lotti l46-l48 della #507.
  - Il test `bestiaryTexts.orphans` è verde.
- **Base:** ho unito `origin/lavoro/migliorie-6` (672cba07d) senza conflitti.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi; se ne cambia una, si correggono le voci indicate. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni di creatura sono minuscoli, con l'articolo. PNG, organizzazioni e divinità restano in originale, come dice la riga 11 del glossario.

### Luoghi

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Hanging Castle | Castello Sospeso | l43 #89 |
| 2 | Kaer Maga | Kaer Maga (stessa forma, come Absalom) | l43 #55 |
| 3 | Twined Stories | Storie Intrecciate | l44 #29 |
| 4 | House of Inspiring Shadows | Casa delle Ombre Ispiratrici | l44 #29 |
| 5 | Harrow Court | Corte dell'Harrow | l45 #77, #89 |
| 6 | Harrowheart | Harrowheart (lasciato invariato: da decidere) | l45 #77 |

### l43

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Meat Guardian | guardiano di carne | #1 |
| 2 | Mechanical Laborer | manovale meccanico | #4 |
| 3 | Teaching Assistant | assistente didattico | #14, #15 |
| 4 | Virulak Necromancer / Villager | necromante virulak / paesano virulak | #16, #19 |
| 5 | Zombie Chuul | zombie chuul | #22-24 |
| 6 | Animated Tea Cart | carrello da tè animato | #27, #28 |
| 7 | Hollow Husk | guscio vuoto | #39, #40 |
| 8 | Hungering Growth | escrescenza affamata | #41 |
| 9 | Shadowforged Guardian | guardiano forgiato nell'ombra | #63-66 |
| 10 | darkness mote (Colpo) | granello d'oscurità | #62 |
| 11 | Shimmernewt | tritone scintillante (alternativa: shimmernewt in originale, per non confondersi con Triton = tritone) | #67, #68 |
| 12 | Skeletal Knight | cavaliere scheletrico | #70 |
| 13 | Wheel Archon | arconte ruota | #78, #79 |
| 14 | minion | tirapiedi (il tratto in `traitLabel.ts`) | #14 |
| 15 | Ancient Skaveling | skaveling antico | #88 |
| 16 | Bloodshroud | sudario di sangue | #92-94 |
| 17 | Ghoul Antipaladin | antipaladino ghoul | #95-97 |
| 18 | Ghoul Gnawer | rosicatore ghoul | #98-100 |
| 19 | Ghoul Razorclaw | artigliorasoio ghoul | #101-103 |
| 20 | spell delivery (famiglio) | consegna di incantesimi | #111 |
| 21 | Rotbomber | bombarolo putrido | #121-125 |
| 22 | necrotic pustule (Colpo) | pustola necrotica | #123, #125 |
| 23 | Terrorguard | guardia del terrore | #132-135 |
| 24 | dreamscythe (Colpo) | falce onirica | #133, #134 |
| 25 | nightmare realm | regno degli incubi | #133 |

In originale: sallowdrudge, pyrogeist, straugh, urglid, augnagar, aeolaeka, guloval, skaveling, vetalarana, mohrg; la Graveclaw (congrega), il Magaambya, Orgesh, Urgathoa.

### l44

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Afziaka Stalker | inseguitore afziaka | #11 |
| 2 | Afziaka Brute | bruto afziaka | #8-10 |
| 3 | Agorron Guard | guardia Agorron | #12, #14 |
| 4 | Facetbound Cascader | cascatore sfaccettato | #15-18 |
| 5 | Facetbound Nullifier | annullatore sfaccettato | #19-24 |
| 6 | Ghiasi's Double | la sosia di Ghiasi | #32-36 |
| 7 | Necrohulk Flailer / Smasher | necrocolosso flagellatore / frantumatore | #44-47 |
| 8 | hampered 10 | «la Velocità si riduce di 3 m» | #50 |
| 9 | Tenebric Giant | gigante tenebrico | #58, #59 |
| 10 | Theater Phantasm | fantasma del teatro | #60-64 |
| 11 | subtle spotlight | discreta luce di scena | #64 |
| 12 | Umbraex | umbraex (invariato) | #65-68 |
| 13 | alchemical cartridge | cartuccia alchemica | #44 |
| 14 | necromantic wellspring / wellspring orrery | sorgente necromantica / planetario della sorgente | #79, #80 |
| 15 | Drowned Mummy | mummia annegata | #88-92 |
| 16 | Ectoplasmic Amalgam | amalgama ectoplasmatico | #93-95 |
| 17 | Firebrand Bastion | bastione Firebrand | #96-100 |
| 18 | Intellect Assemblage | assemblaggio d'intelletto | #105-108 |
| 19 | thought shards / memory shard (Colpi) | schegge di pensiero / scheggia di memoria | #106, #108 |
| 20 | Kemnebi's Puppet | marionetta di Kemnebi | #116, #117 |
| 21 | Necromancer Troop / mob | truppa di necromanti / folla | #123, #124 |
| 22 | Rival Corpsekiller | uccisore di cadaveri (già in uso) | #125, #126 |
| 23 | Shabti Slayer | sterminatore shabti | #140-144 |
| 24 | Shabti Votary | devoto shabti | #145-148 |
| 25 | Shadow Leydroth | leydroth d'ombra | #149 |
| 26 | Shadow Worm | verme d'ombra | #150-154 |
| 27 | celebrant | celebrante | #155 |

In originale: Basiri, Dead Faine, Ghiono, Kemnebi, Ruby, Seldeg, Bellator Mortus, Pharasma; «la Matron Uldrula».

### l45

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Soul Slime | melma delle anime | #0-4 |
| 2 | Vampire Rival Necromancer | «la creatura vampirica» (il testo non la nomina) | #5 |
| 3 | Vanth Warrior | il vanth (già in uso) | #6-9 |
| 4 | Bhanyada Behemoth / Scavenger / Swarm | behemoth bhanyada / razziatore bhanyada / sciame di bhanyada | #20-30 |
| 5 | Blade Magus | magus della lama | #31-33 |
| 6 | Blade Mercenary | mercenario della lama | #34-36 |
| 7 | Harpy Warbird | arpia da guerra | #44, #45 |
| 8 | Mercenary Assassin | assassino mercenario | #53, #54 |
| 9 | Mivanian Soldier | soldato mivaniano | #55-57 |
| 10 | Crystal Sentinel | sentinella di cristallo | #85, #86 |
| 11 | Crystalline Sentinel | sentinella cristallina | #82, #87 |
| 12 | Blood-Pear Tree | Albero delle Pere di Sangue (creatura unica, maiuscolo) | #83, #84 |
| 13 | Demongate Colossus | Colosso della Porta Demoniaca | #89-93 |
| 14 | Abyssal link / link collapse | legame abissale / collasso del legame | #89, #91 |
| 15 | gatewarper aura | aura del distorcitore di portali | #89-91 |
| 16 | Demonic Rabble / throng | marmaglia demoniaca / la massa | #94-98 |
| 17 | Guardian Aluum | aluum guardiano | #112-114 |
| 18 | Hadi Mob | folla di hadi | #115-118 |
| 19 | chaotic / evil damage | danni del caos / danni del male | #89 |
| 20 | spike launcher | lanciatore di punte (oggetto già in uso) | #55, #57, #65, #68 |
| 21 | vine / hammer Strike | Colpo di liana / di martello | #60, #93 |

In originale: Lady Arodeth, Queen Kawlinawk, All-Seeing Hajeck, la Fate's Prophet, il Prince of Wolves.

## Pre-Remaster

- **l43:**
  - #78: tratto Good tolto, resta Sacro;
  - #120 e #137: tratto Evil tolto;
  - #36: «creatura malvagia»;
  - #120: bind soul = **Afferrare l'Anima**;
  - #65 e #79: rango di controbilanciamento «5° / 8° rango».
- **l44:**
  - #48 e #135 (Sacrilegious Aura): tratto Evil tolto, resta «(Aura, Divino)»;
  - #65: «area consacrata a una divinità buona»;
  - #31 e #36: gaseous form = **Forma di Vapore**;
  - #138: phantom steed = **Cavalcatura Meravigliosa**, «(8° rango)».
- **l45:**
  - #92, #93 e #117: tratto Evil tolto;
  - #93: «creatura non malvagia»;
  - #89: «danni del caos / danni del male»;
  - #80: allineamento della carta, tradotto fedelmente;
  - #50: ki = **qi**.

## Effetti

`creatureTextEffettiIt` è verde (0 effetti con resa diversa dal parser). Gli effetti che il parser non conosce seguono il nome italiano della capacità (`nameIt`):
- l43: Ira Celestiale (#32), «Soggetto alla Derisione (Fallimento critico)» (#127), «Stridio Fetido (Fallimento critico)» (#129);
- l45: «Prosciugare la Fortuna (Successo / Fallimento / Fallimento critico)» (#60).

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Fonti inglesi che nominano la creatura sbagliata**, rese con quella giusta:
   - l43 #98: «the cultist» → il rosicatore ghoul;
   - l43 #20: «your level» → «3 danni persistenti da veleno (pari al livello del virulak)»;
   - l44 #66: vanyver → umbraex;
   - l45 #84: corpseroot → Albero delle Pere di Sangue;
   - l45 #90: radiant warden → Colosso;
   - l45 #33: magus → magus della lama.
   - Restano invece i testi modello: l43 #0 e #2 «custode divino»; l44 Font of Death, «il gigante delle tombe» su quattro creature.
   - Resta anche l45 #89, «l'aura del distorcitore di portali del custode radiante». Racconta come il Prince of Wolves ha invaso la Corte dell'Harrow e potrebbe riferirsi al guardiano originale del luogo, quindi l'ho lasciato fedele. Se invece è l'aura del Colosso stesso, come in #90, basta «unita alla sua aura del distorcitore di portali».
2. **l45 #73:** nel testo «gettone della strega» (nome dell'oggetto); in coda «Pegno della Strega» (`nameIt` della capacità). Da unificare.
3. **l45 #117:** Ratfolk = «stirpe rattoide», come in `translations.ts`; la riga 194 del glossario dice «uomini-ratto».
4. **l45 #80:** «mazzo harrow» come nella prosa esistente; il parser dà «Mazzo di Harrow».
5. **l45 #31-36:** «Blade» è maiuscolo nell'inglese; se è un'organizzazione diventa «magus della Lama».
6. **l43:**
   - #93 «velo di sangue fluente», per non ripetere «sudario» dopo la capacità Sudario Sanguigno;
   - #14 «tirapiedi», mentre il `nameIt` della capacità è «Sacrificare un Servitore».
7. **l45 #94 e #96:** danni per numero di azioni nella forma «1 Danni 2d10 contundenti», come i precedenti già in app.

## Comandi

- `node script/scheletro.mjs l43 l44 l45` (note): 138, 156 e 119 voci.
- `controlla.mjs` (`vite-node`): l43 138/138 (1 falso positivo), l44 156/156 OK, l45 119/119 (1 falso positivo).
- Guardie mirate, `npx vitest run --poolOptions.forks.maxForks=2`:
  - la prima corsa ha fallito su `glossarioVietati` per «negromante»;
  - dopo la correzione: 15 file e 154 test verdi.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: **tutto verde in 438 s**, con exit 0:
  - corsa principale: 71 file;
  - corsa audit: 12 file;
  - corsa isolati: 1 file.

  L'ho lanciato solo quando sul PC non girava nessun altro comando pesante. Al primo controllo erano attivi `qa:lingua-layout` e un vitest di un altro worktree; uno script ha atteso il PC libero e alle 08:56 ha lanciato le guardie.
- Non eseguiti in locale, come da regola: suite completa, `tsc -b`, build. Toccano solo JSON di testo e il report, e li lancia la CI della PR.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. I nomi delle capacità nelle intestazioni sono già quelli in uso: si guardano solo i testi.

1. **Virulak Necromancer**, Necromanzia Inquietante. Atteso: «Il necromante virulak può intensificare liberamente Falsa Vitalità, Viticci Funesti e Banchetto Vampirico a qualsiasi rango…».
2. **Ghoul Gnawer**, Prosciugare il Cadavere. Atteso: «(Occulto) Frequenza una volta al giorno Innesco Il rosicatore ghoul usa Consumare la Carne…».
3. **Rotbomber**, Rallentato. Atteso: «Un bombarolo putrido è permanentemente Rallentato 1 e non può usare reazioni.»
4. **Afziaka Stalker**, Sgusciare Attraverso. Atteso: «(Concentrazione, Divino, Teletrasporto) L'inseguitore si teletrasporta in uno spazio occupato che può vedere entro 15 m…».
5. **Necrohulk Smasher**, Cartuccia Alchemica. Atteso: «(Alchemico) I colpi critici rompono la cartuccia alchemica del necrocolosso…».
6. **Shabti Slayer**, Riposo Finale. Atteso: «… con gli effetti di una runa di proprietà Tocco Spettrale e infliggono 2d10 danni da vitalità alle creature non morte.»
7. **Soul Slime**, Rigurgitare Anima. Atteso: «Innesco La melma delle anime subisce danni fisici Effetto…».
8. **Demonic Rabble**, Artigli, Zanne e Corna. Atteso: «(Empio) Frequenza una volta per round Effetto La massa squarcia e lacera ogni nemico… 1 Danni 1d10+12 taglienti più 1d6 spirituali…».
9. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tabelle**, che sono già usati nei testi. In particolare:
  - i 6 luoghi, compreso Harrowheart lasciato invariato;
  - Shimmernewt = «tritone scintillante».
  - I danni pre-Remaster «danni del caos / danni del male» (l45 #89), resi con la forma del brief (punto 13). Nei testi già uniti non ci sono precedenti; l'elenco della Rigenerazione nel glossario (riga 317) usa «male» e «caotico».
- **Seguiti fuori lotto, facoltativi:**
  - il nome della capacità «Esibizioni Confusionarie» (Confusing Display);
  - «gettone» / «Pegno» della strega;
  - Ratfolk = rattoide oppure uomini-ratto.
