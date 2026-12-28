# Oracolo: oggetti indossati e impugnati

## Esito

Fatto. Branch `claude/oracolo-oggetti-13f933`, base `lavoro/migliorie-6`. Commit `aac025961` (codice e test), `d1bf23554` (documentazione, report, prova end-to-end), `165449918` (ritocchi dopo l'advisor: Hindering, rune a danno situazionale, pagine), `4a640bc33` (correttivo 1), `875123ac7` (correttivo 2) e il commit del correttivo 3 (sotto). Il lotto prepara la parte dell'oracolo di K7: adattatore e banco non sono toccati.

## Correttivo 1

Rilievi di Codex R1-R14 e della revisione Claude M1, B1, C1 (M1 è R2). Tutti chiusi. Ogni correzione ha un test che diventa rosso se la si toglie: verificato con 12 mutazioni insieme, 17 test rossi, poi tutto ripristinato e verde.

| Rilievo | Esito | Che cosa |
|---|---|---|
| R1 Fortification | fatto | +1 per entrambi i gradi (AoN ID 2789, con le errata; il .txt della prima stampa dice 2). Test: breastplate (Forza 3) con Ruffian For 4, nessuna penalità e 25 piedi; Forza 3 con la runa ha di nuovo la penalità. |
| R2 / M1 Shadow | fatto | Ogni armatura leggera o media, anche di metallo (GMC p. 227, AoN ID 2793), in `USO_GMC`. Atteso della chain shirt corretto a 8; aggiunte breastplate (media, metallo: 6) e full plate (pesante, non si incide: 4). |
| R3 cerbottana | fatto | `dice: 1` con dado vuoto diventa `fisso: 1`. Test con `armaDaiDati('blowgun')`: danno 1, con l'Inno 2; Colpo Potente non aggiunge dadi (un dado nell'app vale 0). |
| R4 holy e unholy | fatto | Si escludono solo con la runa opposta (AoN ID 2842 e 2851); tutte e due insieme sono fuori dominio. Test: holy o unholy con flaming rendono il fuoco fuori dominio per danno situazionale. |
| R5 resistenza da talento | fatto (maschera) | `Resistance` nella maschera: `resistance:<tipo>` (tipo scelto, altrimenti tutte). Test: Hellbound Aspirant al 12° maschera la resistenza al fuoco della runa, attiva e dormiente; il freddo resta fuori dominio. |
| R6 arma prediletta | fatto (modellata) | Grado delle armi da guerra per l'arma prediletta della divinità (`system.weapons`); senza divinità, un'arma avanzata è fuori dominio. Test: falcata di Aerekostes 7, sawtooth saber 4. |
| R7 Guerrilla Weaponry | fatto (maschera) | Un predicato `item:` falso sul pugno si valuta su ogni arma impugnata; se è vero maschera solo quel Colpo. Stesso principio per `ItemAlteration` sulle armature. Test: cerbottana mascherata, pugno no. |
| R8 bardature | fatto | Categoria fuori dal PC: CA fuori dominio senza eccezione, il resto giudicato. Test con `light-barding`. |
| R9 usi divergenti | fatto | Confrontati gli usi del JSON di tutte le rune del registro con il .txt: divergono solo Shadow, Holy, Unholy, Shockwave e Vitalizing greater. Shockwave solo da mischia (AoN ID 2848); Vitalizing su ogni arma, tutti e due i gradi (ID 2852). Test: fionda con shockwave giudicata; fionda +2 con flaming e vitalizing greater. |
| R10 doppio grado | fatto | Con due gradi della stessa runa e un solo termine certo, lo stesso termine dall'indice 1 in su vale 0. Test in `oggetti.test.ts` e controprova con `confrontaBase` (lo scarto all'indice 1 è una differenza). |
| R11 wounding e shockwave | fatto | Escono solo i termini del danno (`schemiDannoAggiunto`); attacco, dadi, facce, modificatore e penalità per attacchi multipli restano giudicati. Test: spada corta con wounding, attacco 8 e danno 4. |
| R12 ordine dei gradi | fatto | Test con shadow e shadow greater, ed energy-resistant normale e greater, in tutti e due gli ordini. |
| R13 tratto sconosciuto | fatto | Test con l'arquebus (concussive, kickback): Colpo fuori dominio, pugno giudicato. Spada corta (versatile-s) riconosciuta. |
| R14 glossario | fatto | Fuggire e Infilarsi, empio e sacro, danni da schizzo, sanguinamento persistente, Colpo Potente, potenziamento, resiliente, Infiacchito, Sovraccarico: nel codice, nei commenti dei test, in `oracolo.md` e qui. Gli identificatori (`potenza`, `resilienza`) restano. |
| B1 indice 0 | fatto | Campo `altriTermini` su `Arma`: l'adattatore lo dichiara per il danno extra personalizzato o di precisione, e i termini del Colpo escono. Scritto in `oracolo.md` §4 e §7. Test. |
| C1 tratto attacco | già detto | Resta provato solo dalla funzione: «Resta fuori dominio» e «Lezione nuova» lo dicono. |

Osservazione della revisione Claude, non un rilievo: l'app può trattare flaming come danno attivabile, mentre l'oracolo lo vuole sempre a segno (GMC p. 237). È scritto nei limiti di `oracolo.md` §7, da decidere quando l'adattatore passerà le rune.

## Correttivo 2

Rilievi residui della verifica 1: Codex R6, R7, B1, R15, R16, R14; Claude B1, C1. Le tre scelte del correttivo 1 (cerbottana, holy e unholy insieme, `item:` ignoto vero) sono confermate dai revisori. Tutti chiusi, ognuno con un test nuovo in `oggetti.test.ts`. Prova negativa: tolte le 7 correzioni tutte insieme, 7 test rossi (uno per rilievo, R14 escluso perché cosmetico), poi tutto ripristinato e verde.

| Rilievo | Esito | Che cosa |
|---|---|---|
| R6 Codex, varianti dell'arma prediletta | fatto | `Arma.base` da `system.baseItem`; l'arma prediletta si riconosce dal tipo base. Test: Avenger di Ytildos all'8° con la Clockwork Macuahuitl (avanzata, base macuahuitl), attacco 16 (esperto 12 + For 4) e danno 6 (For 4 + specializzazione 2); senza la correzione 4 e 4. |
| R7 Codex, `item:base` | fatto | `item:base:` usa il tipo base, `item:slug:` l'oggetto. Test: Venomous Weapons maschera la fionda e la Whip-Tongue Sling, non il pugno. |
| B1 Codex, dormiente contro `altriTermini` | fatto | Con `altriTermini` nessuna dormiente. Test: flaming dormiente con e senza un danno extra di fuoco (0 senza, fuori dominio con). |
| R15 Codex, `item:damage` | fatto | Del danno è noto solo il tipo; `item:damage:die:…` è vero, sulle armi e sul pugno. Test: `lte` sulle facce (Powerful Lash), `item:damage:die:faces:4` sul pugno (Deadly Simplicity), il tipo resta noto. |
| R16 Codex, arma lanciata | fatto | Mischia o distanza nei predicati è il Colpo (`distanza`); gli usi delle rune guardano la natura dell'arma. Test: pugnale impugnato e lanciato; wounding si incide anche sul pugnale lanciato. |
| R14 Codex, «Sfuggire» | fatto | «Fuggire» nel commento del test e nel report. |
| B1 Claude, Infiacchito di holy e unholy | fatto (fuori dominio) | GMC p. 238-239 (righe 13822 e 13876) e AoN ID 2842 e 2851, letti: con la santificazione opposta Infiacchito 2 mentre porti o impugni l'arma; nessuna errata. Nuovo campo `Scelte.santificazione`; con quella opposta o non data, le misure che Infiacchito 2 cambia (variazioni del motore delle condizioni) sono fuori dominio con il motivo. La santificazione non è modellata oltre. Test: Ruffian (attacco, danno, Atletica fuori; Acrobazia e CA giudicate), le due rune con la santificazione opposta, stessa santificazione, nessuna, runa dormiente; Thief (attacco con la Des giudicato). Scritto nei limiti di `oracolo.md`. |
| C1 Claude, tratti delle rune | fatto | Con rune o potenziamento la famiglia `trait` non è nota (anche il pugno con fasce incise): un `item:trait:` assente è vero. Test: `item:trait:holy` su spada senza rune, con holy, con solo potenziamento; pugno con e senza fasce. |

Scelte nuove:
- **Infiacchito non applicato.** Anche con la santificazione opposta l'oracolo non sottrae 2: mette fuori dominio le misure. Modellarlo vorrebbe dire applicare una condizione nei numeri di base, fuori dal motore delle condizioni.
- **Tratti con le rune:** non nota l'intera famiglia, non solo holy e unholy, perché Foundry può aggiungere altri tratti delle rune (magical, energia). È più largo del necessario, mai una differenza falsa.

## Correttivo 3

Rilievi della verifica 2 di Codex (R15, B1 bis e C1 bis di Claude, R17). Tutti chiusi, ognuno con un test nuovo. Prova negativa: tolte le 4 correzioni insieme, 4 test rossi (uno per rilievo), poi tutto ripristinato e verde.

| Rilievo | Esito | Che cosa |
|---|---|---|
| R15, Deadly Simplicity sul pugno | fatto | `item:deity-favored` si risolve con le armi predilette della divinità nelle scelte (`OggettiPG.predilette`, da `system.weapons`, sul tipo base); senza divinità è ignoto, quindi vero, anche sul pugno. Test con il JSON completo del talento: pugno mascherato senza divinità e con Irori (fist), non con una divinità della falcata. |
| B1 bis di Claude, variazioni con Infiacchito | fatto | `Contesto.infiacchitoRune`: con holy o unholy e santificazione opposta o non data, `variazioni` calcola ogni condizione anche con Infiacchito 2 già attivo (condizione più Infiacchito 2, meno il solo Infiacchito 2); se le due variazioni differiscono, la chiave è fuori dominio. Delle penalità dello stesso tipo vale la peggiore (PC p. 10, riga 615). Test attraverso `attesiCondizione` e `confrontaVariazioni`: con Spaventato 2 Atletica è fuori dominio e Acrobazia giudicata (−2); con la stessa santificazione l'app che mostra 0 su Atletica è una differenza. |
| C1 bis di Claude, Colpo Potente | fatto | `conRune` conta anche `colpo`. Test: `item:trait:magical` vero su spada bastarda e pugno con la sola runa Colpo Potente, falso sulla spada senza rune. |
| R17, Powerful Lash | fatto | Una regola con i selettori tutti di un Colpo creato dal talento o da un suo prerequisito (`lash-damage`; regola `Strike` di Thlipit Contestant Dedication) maschera solo i Colpi del PG con quel nome. Test: lash mascherato, pugno e spada corta giudicati. |

Scelta: il riconoscimento dei Colpi «propri» guarda il talento e i prerequisiti di primo livello (nome del prerequisito → JSON del talento). Un Colpo creato più lontano (prerequisito di un prerequisito) non è riconosciuto, e la regola maschera tutti i Colpi come prima: prudente.

## File e comportamento

- `src/certificazione/oracolo/oggetti.ts` (nuovo):
  - registro delle rune di proprietà del GM Core;
  - normalizzazione degli slug di Foundry;
  - uso delle rune letto dal JSON;
  - insiemi di rune attive, con il limite del potenziamento e «vale la più alta»;
  - penalità di prova, di Velocità e d'iniziativa;
  - strati dell'armatura e dell'arma sugli esiti;
  - costruttori `armaturaDaiDati` e `armaDaiDati` dai JSON grezzi.
- `oracolo/calcola.ts`:
  - la runa resiliente va ai TS e il potenziamento alla CA;
  - lo strato dell'armatura si applica prima del contesto (la Velocità con la penalità serve a Sovraccarico);
  - propulsiva e two-hand nei Colpi, strato delle rune per ogni Colpo;
  - `Calcolo.oggetti` porta dormienti e chiavi ignote; `esitoDi` giudica 0 le dormienti;
  - il pugno ora ha `tipoDanno: 'bludgeoning'`.
- `oracolo/profili.ts`:
  - `haTratto` riconosce i tratti con valore (`thrown-10`);
  - `propulsiva`, `modificatoreDanno`;
  - `opzioniDanno` dà la For alle armi propulsive a distanza.
- `oracolo/tipi.ts`:
  - `Arma` ha `tipoDanno`, `dueMani`, `rune`, `ignoto`;
  - `Armatura` ha `slug`, la categoria `unarmored`, `penalitaProva`, `penalitaVelocita`, `forza`, `tratti`, `gruppo`, `resilienza`, `rune`, `ignoto`; i campi delle penalità sono obbligatori, così un'armatura senza penalità dichiarate non passa.
- `oracolo/datiGrezzi.ts`: `grezzo` legge anche `equipment`.
- `oracolo/situazioni.ts`: aggiornato il commento (le penalità d'armatura non hanno tipo e non cambiano le variazioni); dal correttivo 3 le variazioni con Infiacchito 2 possibile (rune holy e unholy).
- Test:
  - `oracolo/oggetti.test.ts` (nuovo, 35 test dopo il correttivo 1, 42 dopo il correttivo 2, 45 dopo il correttivo 3);
  - `oracolo/calcola.test.ts`: il test C2 è riscritto sulla regola (vedi sotto);
  - `confronto/confronto.test.ts`: il `Calcolo` finto ha il campo `oggetti`.
- `docs/certificazione/oracolo.md`: nuova §1 bis «Oggetti», tabella delle chiavi, fonti, ingresso (come l'adattatore deve costruire armi e armature) e limiti.

Altri lettori controllati:
- `confronto/confronto.ts` (`esitoDi`, `attesiCondizione` sulla Velocità di base);
- `confronto/adattatore.ts` (importa i tipi `Arma` e `Scelte`; nessun campo nuovo obbligatorio su `Arma`; `adattatore.test.ts` è verde);
- `oracolo.cert.test.ts` (legge `calc.perche`, non toccato).

## Regole e righe di manuale usate

Per ogni regola: libro, pagina e riga del .txt, poi una parafrasi breve.

**Armatura**
- **Penalità di prova** (Player Core p. 271, righe 20842-20849, frase alla 20846): si applica alle prove di abilità di For e Des, non a quelle con il tratto attacco; con la Forza richiesta non c'è.
- **Penalità di Velocità** (PC p. 271, righe 20855-20863, minimo alla 20861): si applica a tutte le Velocità, minimo 5 piedi; con la Forza cala di 5.
- **Forza** (PC p. 271, righe 20866-20877, frase alla 20872): il modificatore pari o superiore toglie la penalità di prova; quella di Velocità passa da −10 a −5 e da −5 a 0.
- **Bonus alla CA** (PC p. 271, righe 20850 e 20900): l'armatura dà un bonus d'oggetto; gli abiti da esploratore usano la competenza senza armatura e prendono il potenziamento (riga 20952).
- **Tratti:** Bulwark (PC p. 271, riga 20906) è situazionale; Flexible (PC p. 272, riga 20954) toglie la penalità ad Acrobazia e Atletica; Noisy (PC p. 272, riga 20958) la tiene su Furtività anche con la Forza.
- **Metallo** (PC p. 272, tabella dei materiali, righe 20942-20950): metallo per breastplate, chain, plate, scale e splint; cuoio e stoffa non lo sono. Anche gli abiti da esploratore (riga 20952) sono a p. 272.
- **Ponderous** (Treasure Vault Remastered p. 8, righe 374-380): −1 all'iniziativa; senza il modificatore di Forza richiesto, la penalità di prova se è peggiore.
- **Hindering** (TV Remastered p. 8, righe 396-397, con il seguito della colonna alle righe 353-357): −5 piedi a tutte le Velocità, minimo 5, in più della penalità d'armatura, anche quando la Forza la riduce o la toglie. Il testo sembrava troncato: l'impaginazione a due colonne del .txt mette il seguito più in alto.

**Rune**
- **Potenziamento dell'armatura** (GM Core p. 226, righe 12830-12836): aumenta di 1/2/3 il bonus d'oggetto alla CA e permette 1/2/3 rune di proprietà.
- **Resiliente** (GMC p. 226, righe 12853-12857): +1/+2/+3 d'oggetto ai TS.
- **Potenziamento dell'arma e Colpo Potente** (GMC p. 236, righe 13668-13686, Colpo Potente alla 13675): il bonus d'oggetto all'attacco e le rune di proprietà del potenziamento; Colpo Potente porta i dadi dell'arma a 2/3/4.
- **Limite** (GMC p. 224, riga 12736): tante rune di proprietà quanto il valore del potenziamento; Colpo Potente e resiliente non contano.
- **Dormienti** (GMC p. 225, riga 12779): trasferendo il potenziamento, le rune in più restano dormienti.
- **Stessa runa in più gradi** (GMC p. 225, riga 12797): vale solo la più alta.
- **Energy-resistant** (GMC p. 226, righe 12840-12842): resistenza 5 (greater 10) al tipo scelto; più rune devono avere tipi diversi.
- **Fortification** (GMC p. 226, riga 12846, e AoN ID 2789 con le errata): la Forza richiesta per ridurre le penalità sale di 1. Il .txt della prima stampa dice 2; vale AoN (correttivo 1, R1).
- **Shadow** (GMC p. 227, riga 12988, e AoN ID 2793): +1/+2/+3 d'oggetto a Furtività, su un'armatura leggera o media, anche di metallo. Il «non di metallo» dell'uso del JSON è del vecchio Core Rulebook (correttivo 1, R2).
- **Usi da AoN** (correttivo 1, R4 e R9): Holy su un'arma che non è unholy (ID 2842), Unholy su un'arma che non è holy (ID 2851), Shockwave su un'arma contundente da mischia (ID 2848), Vitalizing su ogni arma, con una sola riga d'uso per i due gradi (ID 2852). Il .txt dice lo stesso; il JSON diverge.
- **Rune delle armi** (GMC p. 236-239, righe 13689-13936): i danni fissi a segno sono quelli della tabella in `oggetti.ts`, `RUNE`; per le altre rune, perché non toccano le misure. Holy, unholy, brilliant e vitalizing hanno un danno che vale solo contro certe creature: sono segnate `situazionale` nel registro.

**Armi**
- **Propulsiva** (PC p. 282, righe 21697-21700): metà For se positiva, For intera se negativa.
- **Arrotondamento** (PC, riga 30704): si arrotonda per difetto.
- **Da lancio** (PC p. 283, righe 21738-21741): For al danno come in mischia.
- **Two-hand** (PC p. 283, righe 21766-21768): il dado cambia a due mani, per tutti i dadi.
- **Deadly e fatal** (PC p. 282, righe 21678-21700): solo sul critico.
- **Volley** (PC p. 283, righe 21788-21790): −2 entro la gittata, situazionale.
- **Infiacchito** (PC, Conditions Appendix, righe 34014-34019): penalità di stato ai tiri di danno basati sulla For. Con la propulsiva toglie l'intero valore.
- **Cerbottana** (PC p. 281, riga 21551): 1 perforante, senza dado (correttivo 1, R3).

Ogni regola è anche nel codice, con libro, pagina e una parafrasi breve.

## Resta fuori dominio (con motivo)

- **Rune non del GM Core:** sono 103 nei dati, tutte con `ignoto`. Le misure dell'oggetto escono dal confronto: per un'arma quelle del Colpo, per un'armatura CA, TS, Percezione, iniziativa, Velocità, abilità e resistenze.
- **Wounding e shockwave:** il sanguinamento persistente e i danni da schizzo non hanno una forma della riga definita dal banco. Escono solo i termini del danno; attacco, dadi, facce, modificatore e penalità per attacchi multipli restano giudicati (correttivo 1, R11).
- **Holy e unholy sulla stessa arma:** il GM Core non permette di inciderle insieme.
- **Colpi con `altriTermini`** (danno extra personalizzato, precisione): i termini aggiunti (correttivo 1, B1).
- **Avenger senza divinità scelta:** i Colpi con armi avanzate, che possono essere la prediletta (correttivo 1, R6).
- **Armature di categorie fuori dal PC** (bardature): la CA e le misure dell'armatura (correttivo 1, R8).
- **Forgefather's Seal:** artefatto.
- **Più termini di danno sullo stesso Colpo:** il loro ordine sulla riga è dell'app.
- **Oltre il limite con potenziamento almeno 1:** le chiavi che dipendono da quale runa agisce non si giudicano; le altre sì.
- **Energy-resistant senza tipo, uso della runa non leggibile, metallo non noto** (gruppi composite, wood e altri fuori dal PC: dopo il correttivo conta solo per le rune di altri manuali con l'uso `lm-nonmetal`, perché Shadow non lo usa più).
- **Colpi con una runa a danno situazionale** (holy, unholy, brilliant, vitalizing): tutti i `componente:<colpo>:*`, perché l'app può scrivere il danno condizionale come termine in più e spostare le posizioni. Attacco e dadi restano giudicati.
- **Esenzione del tratto attacco:** nessuna misura del banco la separa, quindi è provata solo dalla funzione.
- **Oggetti dai JSON con `system.rules`, tratti non elencati o categorie diverse:** sono armi e armature specifiche e restano `ignoto`.
- **Fuori dal lotto:** materiali preziosi (orichalcum, 4 rune), specializzazione d'armatura (Plate: resistenza ai tagli; Ladro e Bardo non la hanno), scudi, munizioni magiche, tipo del danno di base.

## Scelte fatte (da rivedere se serve)

- **Oltre il limite, quale runa agisce.** Il GM Core non lo dice. L'advisor consigliava di far agire le prime N rune della lista. Ho scelto di provare tutte le combinazioni e di giudicare solo le chiavi uguali in tutte, così non nasce una differenza falsa se l'app sceglie un'altra runa. Resta giudicato tutto ciò che non dipende dalla scelta: attacco, CA, termini di una runa sempre dormiente.
- **Termini dormienti.** Un termine di danno o una resistenza di una runa che non agisce mai, se l'app li mostra, valgono 0 (scarto). Vale a qualunque posizione nella riga, ed è lo schema già usato per dadi e facce spuri di una base fissa. Gli altri termini che l'oracolo non conosce restano fuori dominio, perché potrebbero venire da un talento.
- **Forma del termine:** `+1d6fire` (nome inglese del tipo), presa dal parser `danni()` del banco, che ho letto come nome di chiave. Se l'app scrive il tipo diversamente, la differenza compare come assenza da giudicare.
- **Le rune occupano un posto anche quando sull'oggetto non agiscono.**
- **Propulsiva con Infiacchito.** Il danno di un'arma propulsiva conta come tiro basato sulla For anche quando la metà della For è 0 (For 1): Infiacchito toglie comunque il suo valore. Il PC non tratta il caso; ho seguito la lettera della condizione, che parla dei tiri di danno basati sulla For.
- **Le chiavi dell'armatura sono obbligatorie.** I campi delle penalità sono obbligatori nel tipo, così un'armatura costruita a mano senza penalità non vale per sbaglio come «nessuna penalità».
- **Colpo Potente sulla cerbottana** (correttivo 1, R3). Il GM Core (p. 236, riga 13675) porta a due i dadi dell'arma; la cerbottana ha un danno fisso e nessun dado, quindi la runa non cambia il danno. È la lettura del testo; il talento Guerrilla Weaponry, che dà un dado alla cerbottana e allora conta Colpo Potente, è mascherato.
- **Arma prediletta modellata, non mascherata** (correttivo 1, R6). Il brief ammetteva il fuori dominio; il testo grezzo del racket è chiaro (addestrato, poi i gradi di esperto e oltre delle armi semplici o da guerra), e per il Ladro semplici e da guerra hanno sempre lo stesso grado. Resta fuori dominio solo quando la divinità non è scelta.
- **Holy e unholy insieme: fuori dominio**, non «nessuna delle due agisce». Il GM Core vieta la combinazione e non dice quale resterebbe.
- **Secondo grado della stessa runa** (correttivo 1, R10): il secondo termine uguale vale 0 dall'indice 1 in su, solo se ogni insieme di rune attive dà quel termine come unico. Con un solo grado l'indice 1 resta fuori dominio, perché lì può stare altro.

## Comandi eseguiti (con risultato)

- `npm install`: verde (worktree nuovo).
- `npm run generate:pf2e-data`: verde. Senza, i test non partono (`gameDataTestSetup`).
- Test mirati: `npx vitest --run src/certificazione/oracolo src/certificazione/confronto/confronto.test.ts src/certificazione/confronto/adattatore.test.ts --poolOptions.forks.maxForks=2`: 7 file, 137 test verdi dopo i ritocchi (Hindering, rune situazionali), 147 dopo il correttivo 1, 154 dopo il correttivo 2, 158 dopo il correttivo 3. Dentro c'è il caso end-to-end di `confronto.test.ts`: una runa dormiente mostrata dall'app diventa una differenza, una attiva che manca diventa un'assenza.
- `npx tsc -b`: pulito.
- `npx eslint src/certificazione/oracolo src/certificazione/confronto/confronto.test.ts`: pulito.
- test:guardie: verde in 610 s, senza altri processi pesanti in parallelo. Dopo il correttivo 1: verde in 626 s.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"`, senza `--audit`: VERDE (11 file nell'area, tsc, eslint, fixture QA, 4 file di test). Rilanciato dopo gli ultimi ritocchi: ancora VERDE. Dopo il correttivo 1: VERDE (12 file nell'area, 5 file di test). Dopo il correttivo 2: VERDE; `test:guardie` non rilanciato (il brief chiede test mirati e `check:delegato`). Dopo il correttivo 3: VERDE, `test:guardie` non rilanciato.
- Non lanciati, come dice il brief: giro del banco, `CERT_ORACOLO`, CI.

## Checklist

1. Test rosso prima del fix: sì. Ho tolto le regole dal codice (mutazione) e i test sono diventati rossi: 7 al primo giro (attacco, noisy, limite), 3 al secondo (resilienza, propulsiva, Ponderous). Sulla base le chiavi erano «fuori dominio» (vecchio C2) e le funzioni non esistevano.
2. Stringhe EN/IT: n.a., nessun testo dell'interfaccia.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: per le rune, sì. Lo slug del file e la forma di Foundry sono provati (`normalizzaRuna`). Per i talenti, n.a.
5. Livello: n.a. per gli oggetti; il resto dell'oracolo è invariato e i test esistenti sono verdi.
6. Righe inerti del pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a., l'oracolo non salva nulla.
8. Desktop e mobile: n.a.
9. Doppia applicazione: sì. Il potenziamento è un solo bonus d'oggetto con quello dell'armatura; di due gradi della stessa runa vale la più alta, in tutti e due gli ordini, e un secondo termine uguale è uno scarto (test, correttivo 1).
10. Il report dice quello che fa il codice: sì, conteggi e casi presi dai test.
11. Regola dal manuale: sì. Righe sopra; casi limite con un test: potenza 0, oltre il limite, stessa runa, minimo 5 piedi, Forza pari alla soglia, propulsiva con For 0 e negativa.
12. Advisor: sì, 2 consultazioni (sotto).
13. Estensione ad altri oggetti: sì. Ogni runa del GM Core ha una riga nel registro `RUNE`, con pagina e motivo. Sono provate flaming, frost, flaming greater, energy-resistant e greater, shadow e greater, fortification, wounding, bane, assisting; le altre hanno la sola riga del registro.
14. Test di tutta l'area: sì, cartella dell'oracolo, `confronto.test.ts`, `adattatore.test.ts`.
15. Tutte le strade dello stesso dato: sì. Velocità con la penalità, poi Sovraccarico (test); danno propulsivo, poi Infiacchito (test); CA, TS e abilità nella base; chiavi dormienti in `esitoDi`. Correttivo 1: le resistenze delle rune contro quelle dei talenti (maschera), i Colpi armati contro i predicati `item:` dei talenti (maschera), l'arma prediletta nel grado del Colpo.
16. Collisioni e doppioni: sì. La chiave del termine dipende dalla posizione: con più termini è fuori dominio e una runa dormiente vale a qualunque posizione.

## Test visti rossi prima del fix

Verificati togliendo la regola dal codice e rilanciando, poi rimettendola. Tutti in `src/certificazione/oracolo/oggetti.test.ts`:
- `penalità d’armatura › una prova con il tratto attacco è esente…`, rosso senza l'esenzione;
- `› flexible e noisy…`, rosso senza Noisy;
- `rune dell’armatura › energy-resistant…`, `› shadow…`, `› fortification…`, rossi senza il limite della potenza;
- `rune delle armi › una runa di proprietà oltre il limite non agisce…`, `› due rune con +1…`, rossi senza il limite;
- `penalità d’armatura › ponderous…`, rosso senza la penalità di prova come minimo;
- `rune dell’armatura › resilienza a ogni grado…`, rosso senza la resilienza;
- `tratti delle armi › propulsiva…`, rosso con la For intera.

Gli altri test (statistiche dai JSON, armatura pesante con e senza Forza, two-hand, da lancio, forma delle rune) sono nati con il codice. Sulla base non potevano passare: le chiavi delle abilità erano fuori dominio e le funzioni non c'erano.

**Correttivo 1.** 12 mutazioni insieme, una per correzione (Fortification a 2; `USO_GMC` vuoto; niente `fisso`; niente scarto del secondo grado; `ignotoDanno` come `ignoto`; niente `altriTermini`; «vale il primo» al posto di «vale la più alta»; niente guardia sui tratti; niente guardia sulla categoria; niente arma prediletta; niente Colpi armati nella maschera; `Resistance` senza maschera). Rossi 17 test, tutti quelli dei rilievi:
- `oggetti.test.ts`: bardatura (R8), energy-resistant nei due ordini (R12), shadow su ogni armatura leggera o media (R2), shadow nei due ordini (R12), fortification +1 (R1), resistenza da talento (R5), danno situazionale di holy, holy e unholy (R4), due gradi e scarto all'indice 1 (R10), `altriTermini` (B1), wounding (R11), usi divergenti (R9), arquebus (R13), cerbottana (R3), Guerrilla Weaponry (R7), Avenger (R6);
- `confronto.test.ts`: doppio grado applicato due volte dall'app (R10).
Ripristinato tutto: 147 verdi.

## Advisor

2 consultazioni.
1. Prima del codice. Ha fissato la lista di controllo:
   - lo spazio delle chiavi (una chiave non emessa non è un'assenza, quindi le dormienti si giudicano in `esitoDi`);
   - la Velocità prima del contesto;
   - Fortification, Hindering (poi trovato intero, vedi 2), la categoria `unarmored`, il tipo di energy-resistant;
   - la scelta oltre il limite (lui: le prime N; io ho scelto le combinazioni, vedi «Scelte»).
2. Prima di dichiarare finito. Le combinazioni oltre il limite vanno bene. Ha chiesto, e ho fatto:
   - pagine corrette (flexible, noisy e materiali a p. 272; Fuggire a p. 416; Ponderous riletto nel Remastered);
   - Hindering non è troncato: il seguito è nell'altra colonna, ora è modellato (test con For 4 → 20 piedi, For 1 → 15);
   - l'indice 0 è incerto con rune a danno situazionale: ora quei Colpi hanno i termini fuori dominio (test con holy e con vitalizing);
   - dichiarare la scelta della propulsiva con Infiacchito («Scelte») e il rischio dell'indice spostato da un danno di precisione («Non verificato»).

## Da ricontrollare nel browser

Nessuna voce: il lotto non tocca l'app.

## Non verificato

- Il confronto su PG veri: il banco non equipaggia ancora, e il lotto K7 aggiornerà l'adattatore.
- La forma che l'app dà ai termini di danno delle rune (`+1d6fire`) e alle chiavi `resistance:`. L'ho presa dal parser del banco, non dall'app.
- Le 103 rune di altri manuali (fuori dominio dichiarato).
- La posizione del termine della runa. L'oracolo lo mette a indice 0; se l'app mettesse prima un altro termine (danno di precisione, un talento), il sintomo sarebbe un'assenza a `:0` e un fuori dominio a `:1`. Dal correttivo 1 l'adattatore può dichiararlo con `altriTermini`; va comunque guardato al primo giro con PG equipaggiati (K7).
- Le maschere nuove (R5, R7) sono provate su Hellbound Aspirant e Guerrilla Weaponry. Non ho cercato fra tutti i talenti quelli con `Resistance` o con predicati `item:` sulle armi: la regola è generale, ma la copertura sugli altri talenti non è contata.
- Arma prediletta: provata con Aerekostes (falcata). Le divinità con più armi predilette o con un'arma senz'armi non sono provate.

## Decisioni richieste

Nessuna bloccante. Da confermare: la scelta delle combinazioni oltre il limite (sopra).

## Lezione nuova / Candidato strumento

- Candidato strumento: nessuna chiave della misura separa le prove con il tratto attacco (Fuggire con Acrobazia, manovre di Atletica). L'esenzione dalla penalità d'armatura si prova solo come funzione. Una misura `manovra:<abilità>` nel banco la renderebbe confrontabile.
