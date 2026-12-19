# Uniformazioni A: terminologia nei testi delle creature

Branch `claude/uniformazioni-a-b83e4e`, base `lavoro/migliorie-6` (f1d9c7b88). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/523. Ambito: solo i file delle creature (`src/data/i18n/creatures-*/**`, `creatures-summon.json`). Le chiavi (`en`, `name`, `creatures`, chiavi di `names`) non sono cambiate: solo i valori italiani.

## Esito per punto

| Punto | Esito |
|---|---|
| 2. Maiuscola dopo «Successo:»/«Fallimento:» negli evocati | Già a posto sulla base: in `creatures-summon-texts` lotti 1-4 nessuna maiuscola dopo l'esito. Le maiuscole rimaste negli altri file sono nomi propri o condizioni (convenzione). |
| 3. Engulf (Swarm Form) | Già «Inglobare (forma di sciame)» in lotto-2 ed e07. |
| 4. Timberweb Toxin | Già «Tossina della Ragnatela di Legname» (nome IT della creatura in `creatures-summon.json`). |
| 5. Heavy Aura t07 | Già allineata: t07 ed e06 usano entrambe «Sovraccarica». |
| 6. Retributive | «Colpo Punitivo» era già ovunque. Allineati gli altri nomi con Retributive alla «Runa Punitiva»: Retributive Suplex = **Proiezione Punitiva** (lotto-1), Retributive Bash = **Percossa Punitiva** (lotto-2). |
| 9. Life Sap / Drain Life | Già distinti: Life Sap = «Logorare la Vita» (lotto-2, x04, l71), Drain Life = «Prosciugare la Vita». |
| 11. Minion | Minion = **Tirapiedi** (lotto-1), Sacrifice Minion = **Sacrificare un Tirapiedi** (lotto-2), Imp Minion = **Imp Tirapiedi** (`creatures-summon.json`); nei testi «tratto servitore» → «tratto tirapiedi» (l23), «imp servitore» → «imp tirapiedi» (l75), «i suoi servitori» (minions generici) → «i suoi tirapiedi» (lotto-1 Risen Commander, l32 Mother Venom). «Servitore Fantasmatico» resta: è il nome IT dell'incantesimo Phantasmal Minion. Servant/Servitor restano «servitore». |
| 12. nameIt | Parata Aggressiva / Parata con lo Scudo: già assenti nei file creature. Fanatical Juggernaut = **Titano Fanatico**; Compact = **Compatto**; Sword Cane Duelist = **Duellante del Bastone a Spada** (lotto-2). |
| 13. Lifesense | «Percezione della Vita» → **Senso Vitale N m** (senza parentesi dopo la revisione) in 5 nomi (lotto-1 300 m e 18 m, lotto-2 12 m e 18 m; Interplanar Lifesense = Senso Vitale Interplanare). Nei testi correnti restano le forme già scritte senza parentesi («Senso Vitale 36 m»). |
| 14. t13 e altri | «Le creature che non credono all'illusione» (rovesciava «do not disbelieve») → «Le creature che continuano a credere all'illusione» (dopo la revisione; t13, t14, l62; «non credere all'illusione» è la resa di disbelieve già usata 31 volte). Braccia Contorte → **Braccia Contorcenti** (summon lotto-4, come `creatures-summon-abilities.json`). Jaul Coordination = **Coordinazione con Jaul**. |
| 15. Ray of Frost | Nessun «Raggio di Gelo» nei file creature; i «frostbite» rimasti sono la condizione, non l'incantesimo. |
| 16. Smog Wraith Spawn | **Progenie del Wraith dello Smog** (lotto-2, l42 ×2). «Parata con lo Scudo» già assente: Shield Block = «Blocco con lo Scudo» (50 occorrenze). |
| 18. Thatchling's Curse | **Maledizione del Thatchling** (lotto-1, l47 ×2, l48). |
| 19/22. Mind-Draining Kiss, Facade | **Bacio che Prosciuga la Mente** (lotto-1, l49, l54). Facade è il nome dell'eidolon di Fenton Vilorgo (resta in originale nei testi): Manifest Facade = **Manifestare Facade**. Gentle Facade (aura) resta «Facciata Gentile». |
| 20. Witch Token, allineamento | Witch Token = **Gettone della Strega**. I tratti di allineamento di l21 (Light Shatter) e l42 (Clockwork Necromancy) erano già tolti; nessun tratto Buono/Malvagio rimasto fra parentesi nei testi. |
| 21. Faerie Fire | → **Luce Rivelatrice**. Dove l'inglese elenca sia Faerie Fire sia Revealing Light (lotto-2, l33, l34, l68), resta una sola «Luce Rivelatrice»; dove c'è solo Faerie Fire (l33 Flickerwisp, l34 Dread Wisp, l20 lanterna) diventa Luce Rivelatrice. |
| 22. Velocità di scalare | → **Velocità di scalata** (8 file); anche l59 «Velocità di arrampicata» (climb Speed) → «Velocità di scalata». |
| 23. Refusi | Wingrider Trust = **Fiducia del Cavaliere Alato** (era «dei Cavalcali»); Shed Manacle = **Sganciare la Manetta** (il Principe lascia cadere la manetta; il testo parla già di «manetta»). Corretti anche gli spazi mancanti dopo «Principe» (l46 ×7, l52 ×5) e dopo «Putrida» (l54 ×5). |
| 24. Nomi | Feral Corruption = **Corruzione Ferina** (lotto-2, l55 ×3; lotto-1 già Ferina); Wooden Stake Pick = **Piccone con Paletto di Legno**; Vampiric Panache = **Panache Vampirico** (panache = panache, glossario); Battle-Grapple Innovation = **Innovazione del Rampino da Battaglia** (nome e l57 ×5). |
| 25. Tanglebriar, snare | Tanglebriar Dependent = **Dipendente da Tanglebriar**. «Purificare Tanglebriar» non compare nei file creature. lotto-2 Leng Spider: Warning Snare → **Trappola d'Avvertimento** (come `equipment.it.json`); le altre «Trappola d'Allarme» (l14, l40, l71) traducono davvero Alarm Snare e restano. |
| 26. Greatsword, Red Mantis | Greatsword Critical Specialization = **Specializzazione Critica con lo Spadone**. Red Mantis: nei testi già sempre «Mantide Rossa» (come `feats.it.json`); nessun «Red Mantis» rimasto nell'italiano. |
| 27. Warshard, ley, polearm, goggles | Warshard = **Frammento di Guerra**: Sacrifice Warshard = Sacrificare il Frammento di Guerra, Forge Warshard Weapon = Forgiare un'Arma di Frammento di Guerra, l74 ×2. Ley line = **linea ley** (senza «di»): 4 nomi in lotto-1/lotto-2, l66 ×2. «Arma in Asta»: nei file creature sempre «arma in asta», lasciato. Stalk Goggles Specialist = **Specialista degli Occhiali da Osservazione** (come `equipment.it.json`). |
| 28. Nomi IT | Vulnerable to Stone to Flesh = **Vulnerabile all'incantesimo Da Pietra a Carne** (dopo la revisione); Alchemist Goggles = **Occhiali dell'Alchimista**. «Performance Versatile» assente. «Soffio del Kobold» è il nameIt di `translations.ts` (Kobold Breath): lasciato com'è. |
| 31. Tail Lash, Snapdrake | `creatures-summon.json`: Tail Lash = **Frustata di Coda**; t12 Thrash (mukradi): «la sferzata di coda» → «la frustata di coda». Tail Swipe (lotto-1) resta «Sferzata di Coda» (è un'altra capacità). Marshy Snapdrake Pollen = **Polline di Drake Schioccante delle Paludi** (lotto-1, l75). |
| 32. Greater striking | Controllo sistematico di tutte le voci (conteggio greater/major nell'inglese contro superiore/maggiore nell'italiano): corretti l56 Moon-Blessed Hoplite e l64 Faithful Weapon (greater → superiore). l25:68, l39:57, t15 dicono davvero «major»: giusti. |

### Aggiunte del coordinatore (approvate dall'utente)

- **Death Gasp = «Ultimo Rantolo»** (era «Rantolo di Morte»): nome in lotto-1 e testi/effetti in l04 (×2 voci), l05 (×2), l07, l08 (×3 voci, anche «Espirare pone fine a Ultimo Rantolo»), l61, l66. Death Rattle resta «Rantolo di Morte» (l21 Shroudwing).
- **Summon Fiend = «Evoca Immondo»** (era «Evoca Demone») nei rimandi: lotto-1 (demonologo), t14 (katpaskir ×2), l26 (Barushak), l73 (×2), l75. «evocare un demone» in lotto-1 traduce «to summon a demon» e resta. `spells.it.json` e `translations.ts` li fa il lotto B.
- Dopo queste modifiche: 8 file di test pertinenti (88 test) verdi, `creatureTextEffettiIt` con 0 effetti di resa diversa; JSON validi. `test:guardie` non rilanciato per queste sole sostituzioni.
- Ricetta: **Gurgist Mauler** (Death Gasp): nome «Ultimo Rantolo», testo «…Ultimo Rantolo dura finché il gurgist trattiene il respiro… Effetto: Ultimo Rantolo»; **Barushak Il-Varashma**: «…gli incantesimi Evoca Immondo come incantesimi arcani».

### Seconde aggiunte (dal lotto B, PR #524)

- Occhialoni da Pedinamento → «Occhiali da Osservazione»: già fatto sopra (punto 27).
- l14 Swarm Voice: «uomini-ratto» (ratfolk) → **rattoidi**.
- dimension door (incantesimo legacy) → **Trasferire** (nome Remaster) nella capacità degli arconti che inseguono chi si teletrasporta: l03 Star Archon, lotto-1 e lotto-2 (l'inglese dice «dimension door» e «Translocate»: ora entrambi Trasferire, forma «il proprio Trasferire»). Nessun'altra «porta dimensionale» nei file creature. Nota: il glossario (riga 170, Tranche 2 l01-l03) dice ancora «dimension door = Porta Dimensionale».
- l62 Red Mantis: l'italiano dice già «Mantide Rossa» (i «Red Mantis» restano solo nel campo `en`).
- Conoscenze: Vogorond Lore = **Conoscenza (Vogorond)** (lotto-2); nei testi le Conoscenze sono già nella forma «Conoscenza (Navigazione)». «Conoscenza dell'Illusione» è Knowledge of Delusion, non un'abilità, e resta.
- Controlli: JSON validi, 8 file di test pertinenti (88 test) verdi; `test:guardie` non rilanciato.

### Revisione #523 (4 basse e 2 facoltativi, corretti)

- B1 lotto-2: Muster Minions = **Radunare i Tirapiedi**; Spider Minions = **Tirapiedi Ragno**; To Me, My Minions = **A Me, Miei Tirapiedi**. Ora nessun nome con Minion resta «Servitore».
- B2: lotto-1 Vulnerable to Stone to Flesh = **Vulnerabile all'incantesimo Da Pietra a Carne**; lotto-2 Vulnerable to Flesh to Stone = **Vulnerabile a Pietrificare** (l'inglese della voce dice «Casting a Petrify spell…», il testo IT dice già Pietrificare).
- B3 lotto-1: Resistance 5 to Physical Near a Ley Line = «Resistenza 5 al Fisico Vicino a una **Linea Ley**».
- B4: Senso Vitale senza parentesi, come gli altri sensi: «Senso Vitale 300 m / 18 m» (lotto-1), «Senso Vitale 12 m / 18 m» (lotto-2). La riga del punto 13 sopra va letta così.
- Facoltativi: Wooden Stake Pick = **Piccone con Paletto di Legno**; t13, t14, l62: «Le creature che **continuano a credere** all'illusione trattano…» (inglese: «Creatures that do not disbelieve the illusion treat…»: senso giusto, niente doppia negazione).
- Aggiunta: «arma inastata» → **arma in asta** (forma del lotto B) in lotto-1 (Vanishing Death), l58, l59 (×3, anche Manifest Runelord's Polearm). Nei file creature non resta «inastata».
- Controlli: JSON validi; `test:guardie -- --skip-audit` lanciato da solo sullo stato finale, dopo la fine delle guardie del lotto B: tutto verde in 247 s.

## Fuori ambito (non toccati)

- `src/data/i18n/spells.it.json`: «Faerie Fire» = «Fuoco delle Fate» e «Ray of Frost» = «Raggio di Gelo» come nomi degli incantesimi legacy (file dell'altro delegato).
- `src/data/i18n/equipment.it.json`: «Juggernaut Mutagen» = «Mutageno Juggernaut»; nei testi creature (l07, l27) resta così per coerenza con l'oggetto. Se l'altro lotto lo cambia in «Titano», vanno allineati l07 e l27.
- `src/data/translations.ts`: Kobold Breath = «Soffio del Kobold» mentre il glossario dice kobold = coboldo.
- `docs/GLOSSARIO-IT.md` riga 57: dice che «servitore» traduce minion/servant, in contrasto con minion = Tirapiedi (riga 156).
- Altre reazioni «Block» delle creature restano «Parata …» (Quick Block, Hammer Block, Shell Block, Carapace Block, Frill Block, Unyielding Block): da decidere se diventano «Blocco …» come Shield Block.
- l68 Urkhas: «incantesimi con il tratto buono» traduce il testo («good trait»); nel Remaster sarebbe sacro.
- `feats.it.json`: Aggressive Block = «Parata Aggressiva» (il punto 12 vuole «Blocco Aggressivo»); «Scheggia di Guerra» in Warshard Rune / Warshard Warrior Dedication e nei testi di feats, actions, equipment, spells (il punto 27 vuole «Frammento di Guerra»).
- «Velocità di scalare» resta in `actions.it.json`, `equipment.it.json` (8), `equipment-combat.it.json` (2), `feats.it.json` (6), `spells.it.json` (2), `src/data/classFeatureDescriptionsIt/inventor.ts`; anche i test `src/utils/activeEffects.test.ts` (righe 644 e 771) si aspettano quella forma.
- «Fuoco delle Fate» resta in `criticaldeck.it.json`, `equipment-combat.it.json`, `feats.it.json`, `spells.it.json`.
- «arma ad asta» / «arma in asta» / «arma inasta» mescolati in equipment, equipment-combat, feats, actions, spells; «linea di ley» / «linee di ley» in backgrounds e feats (i file creature ora dicono «linea ley»).
- `spells.it.json` riga 2868: «le creature che non credono all'illusione» (da controllare con l'inglese, potrebbe essere giusto lì).
- `src/i18n/formeTestiIt.test.ts` riga 101: elenca «Percossa Retributiva» fra le forme accettate dalla guardia (non la richiede nei dati, il test resta verde). Se «Percossa Retributiva» era una scelta voluta, basta ripristinare la voce in lotto-2.
- `creatures-summon.json`: mappa degli allineamenti legacy («Legale Buono», «Caotico Malvagio»…), non toccata: non sono tratti.
- «terreno difficile maggiore» (greater difficult terrain) in 171 punti fra creature e dati: non toccato (il punto 32 riguarda solo colpo potente).

## DA DIRE (nomi nuovi, scelti con l'opzione consigliata)

- Retributive Suplex = Proiezione Punitiva; Retributive Bash = Percossa Punitiva
- Imp Minion = Imp Tirapiedi
- Wingrider Trust = Fiducia del Cavaliere Alato
- Shed Manacle = Sganciare la Manetta
- Wooden Stake Pick = Piccone con Paletto di Legno
- Battle-Grapple Innovation = Innovazione del Rampino da Battaglia
- Feral Corruption = Corruzione Ferina
- Manifest Facade = Manifestare Facade
- Forge Warshard Weapon = Forgiare un'Arma di Frammento di Guerra
- ley line = linea ley (senza «di») nei nomi delle capacità
- Vulnerable to Stone to Flesh = Vulnerabile all'incantesimo Da Pietra a Carne; Vulnerable to Flesh to Stone = Vulnerabile a Pietrificare
- «do not disbelieve the illusion» = «continuano a credere all'illusione»
- minions generici = tirapiedi (non più «servitori»)

## Da ricontrollare nel browser

Percorso: GM → Archivio creature, app in italiano; si cerca il nome inglese della creatura e si apre la scheda (se non c'è, bestiario del GM). Dev server riavviato dopo il pull (cambiano file JSON). Tra parentesi il nome inglese della capacità.

1. **Zashathal Head-Taker** (Fanatical Juggernaut): nome «Titano Fanatico».
2. **Smog Wraith** (Smog Wraith Spawn): nome «Progenie del Wraith dello Smog»; nel testo «…ottiene Progenie del Wraith dello Smog e Smog Nocivo…».
3. **Keketar** (Reshape Reality): «Le creature che continuano a credere all'illusione trattano le strutture…».
4. **Thatchling** o **Red-Hooded Thatchling** (Thatchling's Curse): nome «Maledizione del Thatchling».
5. **Fungus Tyrant** (Mind-Draining Kiss): nome «Bacio che Prosciuga la Mente».
6. **Fenton Vilorgo** (Manifest Facade): nome «Manifestare Facade».
7. **Uniila** (Witch Token): nome «Gettone della Strega».
8. **Prince of Propaganda** (Shed Manacle): nome «Sganciare la Manetta»; testo «Innesco Il Principe ha afferrato…» (con lo spazio).
9. **Zovi** (Battle-Grapple Innovation): nome «Innovazione del Rampino da Battaglia»; nel testo «innovazione del rampino da battaglia».
10. **Ancient Wisp** (Magic Immunity, lotto-2) o **Sacuishu**: «immune a tutti gli incantesimi tranne Luce Rivelatrice, Sbarramento di Forza e Dilemma».
11. **Briargeist** (Tanglebriar Dependent): nome «Dipendente da Tanglebriar».
12. **Leng Spider** (Lay Web Trap): «…una Trappola Stordente o una Trappola d'Avvertimento».
13. **Anvaca** (Moon-Blessed Hoplite): «armi +2 colpo potente superiore».
14. **Arskuva the Gnasher** (Minion): nome «Tirapiedi».
15. **Myroga** (Ley Line Rupture): nome «Rottura della Linea Ley».
16. **Giant Octopus** (evocazione, Writhing Arms): «…che ha colpito con Braccia Contorcenti».
17. **Larghezza 375**: le stesse schede senza sforamenti orizzontali (nomi più lunghi: «Bacio che Prosciuga la Mente», «Innovazione del Rampino da Battaglia»).

## File cambiati

Solo valori italiani, 32 file di dati più questo report: `creatures-bestiary-texts/lotto-1.it.json`, `lotto-2.it.json`; `creatures-mc-texts/t11`, `t12`, `t13`, `t14`; `creatures-summon-texts/lotto-4`; `creatures-summon.json`; `creatures-tranche-texts/l20`, `l23`, `l26`, `l32`, `l33`, `l34`, `l35`, `l42`, `l46`, `l47`, `l48`, `l49`, `l52`, `l54`, `l55`, `l56`, `l57`, `l59`, `l62`, `l64`, `l66`, `l68`, `l74`, `l75`; questo report.

## Comandi

- `npm ci` + `npm run generate:pf2e-data` (worktree senza node_modules): ok.
- Controllo JSON di tutti i file cambiati (parse): ok.
- `npx vitest run` (maxForks=2) su `formeTestiIt`, `glossarioVietati`, `creatureNames.unique`, `creatureTextEffettiIt`, `summonLocalization`, `summonTexts`, `summonTexts.caricamento`, `creatureChunks` (+ `luoghiGolarion` al primo giro): 8 file, 88 test verdi.
- test:guardie: `npm run test:guardie -- --skip-audit`: tutto verde in 231 s. Alcune modifiche piccole (Senso Vitale tra parentesi, l59, t12, l32, lotto-1 tirapiedi) sono arrivate durante la corsa: dopo ho rilanciato i file di test che leggono i testi creature (riga sopra), verdi.
- `npm run check:delegato` (con tsc: 0 errori) e `-- --base origin/lavoro/migliorie-6 --no-tsc --allow "src/data/i18n/creatures-*/**,src/data/i18n/creatures-summon.json,docs/report/uniformazioni-a.md"`: VERDE, tutti i file nell'area.

## Checklist

1. Test rosso prima del fix: n.a., solo traduzioni, nessun test nuovo.
2. Stringhe in entrambe le lingue: sì, cambiati solo valori italiani di voci che hanno già l'inglese.
3. Nomi inglesi nell'interfaccia italiana: sì, tolti «Warshard» e simili; restano in originale solo nomi propri (Facade, Tanglebriar, Jaul).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: testi condivisi; schede in «Da ricontrollare nel browser» a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi e file presi da grep e `git diff`.
11. Regola dal manuale: n.a. (terminologia); i sensi controllati sull'inglese della voce (disbelieve, greater/major, warning snare).
12. Advisor: sì, consultato prima di chiudere; da lì i ricontrolli case-insensitive, quelli per inglese e la sezione fuori ambito.
13. Estensione ad altri oggetti: le estensioni oltre il brief (spazi dopo «Principe»/«Putrida», l59, t12, minions generici) sono elencate una per una.
14. Test di tutta l'area: sì, grep delle vecchie stringhe in `src`, `scripts`, `docs/audit`: nessun test sui testi creature le usa (le occorrenze in `activeEffects.test.ts` e `formeTestiIt.test.ts` riguardano file fuori ambito, sopra).
15. Tutte le strade dello stesso dato: i nomi delle capacità vivono in `names` dei file bestiario e nei testi; controllati entrambi.
16. Collisioni e doppioni: chiavi invariate; `creatureNames.unique` verde.

## Non verificato

- Nessun controllo nel browser (ricette sopra).
- Suite completa, `test:isolated` e audit non lanciati (in CI / coordinatore); `test:guardie` lanciato con `--skip-audit`.

## Decisioni richieste

- Approvazione dei nomi «DA DIRE».
- Se allineare anche le reazioni «Block» delle creature a «Blocco …» e «terreno difficile maggiore» → «superiore».

## Candidato hook

- `sed -n <riga>p file | grep -oiE …` (sola lettura) bloccato dall'hook B6 come se fosse `sed -i`: probabilmente legge il `-i` di `grep -oiE` sulla stessa riga → l'hook dovrebbe guardare solo le opzioni di `sed`.
