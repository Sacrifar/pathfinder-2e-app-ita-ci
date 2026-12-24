# Atteso calcolato (oracolo indipendente)

Lotto `atteso-calcolato`, 2026-12-20, base `lavoro/migliorie-6`. Idea approvata dall'utente: un calcolatore delle regole base scritto **senza guardare l'app**, che faccia da oracolo per il banco (come la specifica eseguibile di un compilatore verificato). Il banco oggi confronta l'app con tabelle scritte a mano (`src/certificazione/atteso/`); i `delta` delle situazioni aggiunti dalla #818 sono ancora da compilare e non si possono copiare dall'app.

## 1. Ambito della prima versione

**Personaggi:** quelli del banco, cioè Ladro e Bardo, Umano con retaggio Umano Versatile, background Tomb Born, senza equipaggiamento (Colpo col pugno, senza armatura). Il calcolatore accetta anche armature, armi e rune (§1 bis, lotto `oracolo-oggetti`), provate solo nei test sintetici finché il banco non equipaggia i PG (K7).

**Misure di base, a ogni livello** (stesse chiavi della `misura()` del banco, così il confronto non traduce nulla):

| Chiave | Regola |
|---|---|
| modificatori | aumenti di stirpe, background, classe, liberi e ai livelli 5/10/15/20; oltre +4 servono due aumenti |
| `proficiency:<categoria>`, `training:<abilità>` | gradi dalla tabella di classe scritta dal manuale; abilità da classe, sottoclasse, background, scelte iniziali, Int e aumenti |
| `fortitude`, `reflex`, `will`, `perception`, `initiative` | bonus di competenza (grado × 2 + livello, 0 se non addestrato) + caratteristica; runa resiliente ai TS; Ponderous all'iniziativa |
| `classDC`, `spellAttack`, `spellDC` | 10 + chiave + competenza; incantesimi del Bardo con Carisma |
| `skill:<abilità>` | competenza + caratteristica; Conoscenze comprese; penalità di prova dell'armatura e Shadow |
| `ac` | 10 + Des (con limite dell'armatura) + competenza della categoria + bonus d'oggetto (armatura + potenziamento) |
| `maxHP` | PF della stirpe + (PF di classe + Cos) × livello |
| `attack:<colpo>`, `map:<colpo>:<i>` | competenza + For o Des (accurata; Des a distanza), potenziamento; arma prediletta dell'Avenger; penalità per attacchi multipli −5/−10, −4/−8 con agile |
| `dice:`, `faces:`, `damage:<colpo>` | dadi dell'arma (Poderosa, two-hand; base fissa della cerbottana), For (o Des per il Ladro Thief con arma accurata da mischia; For intera da lancio, metà con propulsiva), specializzazione con l'arma |
| `componente:<colpo>:<i>:<termine>` | termine di danno di una runa di proprietà (`+1d6fire`) all'indice 0, solo se è l'unico; 0 se la runa dorme o se è il secondo grado della stessa runa (indice 1 e oltre) |
| `resistance:<tipo>` | rune energy-resistant |
| `speed`, `sneakAttack` | Velocità della stirpe con la penalità dell'armatura; dadi dell'Attacco Furtivo del Ladro |

**Situazioni (primo pezzo da costruire):** le 43 condizioni dei dati (valore 2 dove ha un valore, come fa il banco) sul PG al 20°, con un motore dei bonus tipizzati: per ogni statistica conta solo il bonus più alto e la penalità peggiore di ogni tipo (stato, circostanza, oggetto); le penalità senza tipo si sommano. Si confronta la **variazione** dell'app (`dopo − base`) con quella dell'oracolo, quindi la maschera dei talenti sulla base al 20° non pesa sulle condizioni. Ogni chiave ha uno di tre esiti:

- **giudicata**: l'oracolo dà la variazione (anche 0, per esempio dadi, tipi e competenze che nessuna condizione cambia);
- **mascherata**: una misura che un talento non modellato può toccare (solo nei numeri di base, §5);
- **fuori dominio**: una chiave che l'oracolo non sa classificare (slot, magie, Colpi diversi dal pugno, chiavi della #818). Non vale come «invariata».

La parte giudicata ha la forma di `situationDeltas` della #818 (`condizione/<slug>` → `{chiave: delta}`), ma è esaustiva solo sulle chiavi giudicate.

**Fuori dalla prima versione:** incantesimi (slot, repertorio, trucchetti, focus), lingue, sensi, Ingombro, resistenze (salvo quelle delle rune, §1 bis); composizioni, stati di classe, debilitazioni, effetti suggeriti, iniziativa con un'abilità; le chiavi aggiunte dalla #818 (`windowDC`, `spellDamage`, `buffDamage`, `statusDamage`, `contro:`); gli effetti dei talenti che il calcolatore non modella (sotto).

## 1 bis. Oggetti (lotto `oracolo-oggetti`, 2026-12-21)

Codice in `oracolo/oggetti.ts`, test in `oracolo/oggetti.test.ts`. Le statistiche di armi e armature e l'uso delle rune vengono dai JSON grezzi di `equipment/`. Gli effetti delle rune di proprietà sono scritti dal GM Core, perché nei JSON le rune non hanno `system.rules`. Report: `docs/report/oracolo-oggetti.md` (con il correttivo 1).

Dove il .txt o il JSON divergono dal GM Core con le errata decide Archives of Nethys, e il codice cita l'ID: Fortification (2789), Shadow (2793), Holy (2842), Unholy (2851), Shockwave (2848), Vitalizing (2852). Gli usi corretti stanno in `USO_GMC`.

**Armatura (Player Core p. 271-272; Treasure Vault p. 8):**
- **Penalità di prova** sulle abilità di For e Des. Non vale sulle prove con il tratto attacco (`penalitaProva(…, { attacco: true })`), ma nessuna misura del banco oggi le separa: l'esenzione è provata solo dalla funzione.
- **Forza** pari o superiore a quella dell'armatura: toglie la penalità di prova e riduce di 5 piedi quella di Velocità (−10 → −5, −5 → 0). La Velocità non scende sotto 5 piedi; Sovraccarico parte da quella con la penalità.
- **Tratti:**
  - Flexible: niente penalità ad Acrobazia e Atletica.
  - Noisy: Furtività penalizzata anche con la Forza.
  - Ponderous: −1 all'iniziativa; senza la Forza, la penalità di prova se è peggiore.
  - Hindering: −5 piedi a tutte le Velocità in più della penalità d'armatura, anche quando la Forza la riduce o la toglie (minimo 5 piedi).
  - Bulwark, laminar, entrench, aquadynamic e comfort non toccano misure a riposo.
- **Fondamentali:** il potenziamento aumenta il bonus d'oggetto alla CA, anche sugli abiti da esploratore (categoria `unarmored`). La runa resiliente dà +1/+2/+3 d'oggetto ai TS, non alla Percezione.
- **Categorie fuori dal Player Core** (bardature, `light-barding`): l'armatura è `ignoto` e la CA è fuori dominio; il resto del PG resta giudicato.

**Rune di proprietà (GM Core p. 224-227, 236-239):**
- Il limite è il valore del potenziamento.
  - Entro il limite agiscono tutte.
  - Con potenziamento 0 nessuna agisce.
  - Oltre il limite il manuale non dice quale resta attiva. L'oracolo prova ogni scelta possibile e giudica solo le chiavi uguali in tutte; le altre sono fuori dominio.
- Di più gradi della stessa runa vale il più alto, in qualunque ordine siano incisi. Energy-resistant è distinta per tipo d'energia, e il tipo va scelto in ingresso.
- Una runa che sull'oggetto non si può incidere non agisce: per esempio Shadow su un'armatura pesante, wounding o shockwave su una fionda, holy su un'arma con unholy. L'uso viene dal JSON, salvo le voci di `USO_GMC`: Shadow su ogni armatura leggera o media, anche di metallo; Shockwave solo da mischia; Vitalizing su ogni arma, anche il grado superiore. Holy e unholy insieme sono fuori dominio.
- **Giudicate:**
  - danno a segno: `componente:<colpo>:0:+1d6fire` (flaming, frost, shock, corrosive, thundering, astral, decaying), solo quando il termine è l'unico e nessuna runa attiva ha un danno situazionale;
  - `resistance:<tipo>` di energy-resistant, salvo che un talento non modellato dia una resistenza (maschera, §5);
  - +1/+2/+3 a `skill:stealth` di Shadow;
  - Forza richiesta +1 di Fortification (errata, AoN ID 2789; il .txt della prima stampa dice 2).
- **Dormienti:** il termine o la resistenza di una runa incisa che non agisce, se l'app lo produce, è giudicato 0 (`esitoDi`). Lo stesso vale per un secondo termine uguale (indice 1 o oltre) quando due gradi della stessa runa ne danno uno solo.
- **Senza effetto sulle misure a riposo:** rune con un'attivazione, rune che agiscono solo sul critico e rune situazionali che non aggiungono danno (antimagic, slick, ghost touch).
- **Danno situazionale** (holy, unholy, brilliant, vitalizing e i gradi maggiori): l'app può scrivere il danno condizionale come termine in più, quindi le posizioni dei termini non sono certe e `componente:<colpo>:*` è fuori dominio; attacco e il resto del Colpo restano giudicati.
- **Fuori dominio, con motivo:**
  - le rune di altri manuali (tutte le misure dell'oggetto);
  - i soli termini del danno di wounding (sanguinamento persistente) e shockwave (danni da schizzo), perché il banco non definisce la forma della riga: attacco, dadi, facce, modificatore e penalità per attacchi multipli restano giudicati;
  - Forgefather's Seal (artefatto);
  - più termini aggiunti sullo stesso Colpo, perché l'ordine sulla riga è dell'app;
  - i termini di un Colpo con `altriTermini` (danno extra personalizzato, precisione), che sposterebbero l'indice; lì una runa dormiente non dichiara scarti, perché lo stesso termine può venire dal danno personalizzato;
  - con holy o unholy che può agire (GMC p. 238-239; AoN ID 2842 e 2851), chi ha la santificazione opposta è Infiacchito 2 mentre porta l'arma. L'oracolo non applica la condizione: se `Scelte.santificazione` è opposta o non è data, le misure che Infiacchito 2 cambia (Atletica, attacchi e danni con la For, CD di classe di For) sono fuori dominio. Lo stesso per le variazioni delle condizioni (`Contesto.infiacchitoRune`): ognuna si calcola anche con Infiacchito 2 già attivo, e quelle che cambiano non si giudicano (delle penalità di stato vale la peggiore, PC p. 10: Spaventato 2 non cambia Atletica).

**Armi (Player Core p. 280-283):**
- **Base fissa:** la cerbottana (1 perforante, PC p. 281) ha nel JSON `dice: 1` con il dado vuoto: è una base fissa, non l'assenza di danno. Poderosa porta a due i dadi dell'arma (GMC p. 236): la cerbottana non ne ha, quindi dadi e facce nell'app sono uno scarto.
- **Arma prediletta dell'Avenger:** il grado delle armi da guerra (racket Avenger, War of Immortals, dalla descrizione grezza; per il Ladro semplici e da guerra hanno sempre lo stesso grado). Conta il tipo base (`system.baseItem`, campo `Arma.base`): la Clockwork Macuahuitl è una macuahuitl, prediletta di Ytildos. Senza divinità scelta un'arma avanzata può essere la prediletta: il suo Colpo è fuori dominio.
- **Propulsiva:** metà For al danno se positiva (per difetto), For intera se negativa. Infiacchito toglie l'intero valore.
- **Da lancio:** For intera a distanza, anche per il Thief, che usa la Des solo in mischia.
- **Two-hand:** il dado cambia impugnata a due mani (`dueMani`).
- **Senza effetto a riposo:** deadly e fatal (solo sul critico), volley (secondo la distanza), versatile, backstabber, forceful, sweep, twin, parry e gli altri tratti di manovra.
- **Tratti fuori elenco:** un'arma o un'armatura dai JSON con un tratto fuori da questi elenchi, con `system.rules` o con una categoria diversa esce dal confronto (`ignoto`).

**Fuori da questo lotto:** materiali preziosi (l'orichalcum porta 4 rune), specializzazioni d'armatura (il Ladro e il Bardo non le hanno), scudi, armi e armature specifiche, munizioni magiche, il tipo del danno di base (`tipo:`).

## 2. Fonti

- Manuali .txt (`AGENTS.md`), grep e lettura parziale: Player Core (tabelle di Ladro e Bardo, aumenti, competenza, CA, PF, Colpi, condizioni, regola del cumulo, armature e tratti delle armi), Book of the Dead (Tomb Born), GM Core (rune), Treasure Vault Remastered (tratti d'armatura ponderous e hindering). Nel codice solo i riferimenti (libro e pagina) e una parafrasi breve, mai il testo.
- Archives of Nethys solo dove manuale e dati divergono (errata); l'ID della pagina sta nel codice.
- `src/data/pf2e/` in sola lettura per i dati grezzi: elenco delle condizioni, dati di armi e armature, e i `system.rules` / la descrizione dei talenti **solo per decidere quali misure un talento non modellato può toccare** (maschera), mai per calcolarne l'effetto.

## 3. Cecità

- Il codice sta in `src/certificazione/oracolo/` e importa solo da sé stesso; i dati grezzi li legge con `node:fs` da `src/data/pf2e/` (un solo file, `datiGrezzi.ts`, con la radice fissa). Non importa `src/utils`, `src/components`, `src/hooks`, `src/types` (neppure `import type`), `src/data/index` (il loader dell'app), il resto del banco né le tabelle dell'atteso.
- Guardia `oracolo/cecita.test.ts`: legge ogni file della cartella e fallisce per un import (statico, dinamico, `import type`, `require`, `import.meta.glob`) fuori dalla cartella; `vitest` solo nei file di test; `node:fs` e `node:path` solo in `datiGrezzi.ts`.
- Chi scrive l'oracolo non legge il codice delle regole dell'app né i valori delle tabelle dell'atteso. Ha letto il banco (copioni, chiavi della misura e, prima di iniziare, `modificatori()` e `verificaPenalita` di `strati/numeri.ts` e `strati/situazioni.ts`, che sono attesi scritti a mano da altri) e i nomi dei campi di scelta di `Character`. Aumenti e condizioni sono comunque ricavati dal manuale e dalla descrizione del JSON, con la pagina accanto.
- Nessun valore copiato da risultati dell'app: i test dell'oracolo hanno attesi calcolati a mano dal manuale, con la pagina accanto.

## 4. Ingresso: le scelte, non i risultati

L'oracolo riceve un oggetto neutro `Scelte`, definito nella sua cartella: classe, sottoclasse, livello, aumenti per gruppo e livello, abilità addestrate al 1°, abilità da Int per livello, aumenti di abilità per livello, scelte di abilità delle concessioni, talenti presi (slug, livello, valori scelti), equipaggiamento.

L'adattatore `src/certificazione/confronto/adattatore.ts` (fuori dalla cartella cieca, lato app) le costruisce così:

- **dal copione**, ciò che è esplicito: `classe`, `specializzazione`, l'ultima azione `aumenti iniziali` (il Truffatore Mistico ne ha due), `aumenti` ai livelli 5/10/15/20, `talento` (posto e nome), `addestramento.nomi`, `abilità` con nome e grado;
- **dal PG costruito**, solo ciò che il copione lascia aperto: `skillIncreases` dei livelli con `abilità` senza nome (il livello 0 è l'abilità sostitutiva della sovrapposizione fra background e classe), `intBonusSkills` (azione `intelligenza`), `manualSkillTraining` oltre ai nomi del copione, `mastermindSkill` del Mastermind, `deityId` e `deitySkillChoice` dell'Avenger, i talenti con le loro scelte (`feats[]` con `featId`, `level`, `choiceMap`), i Colpi della scheda (per ora solo il pugno: gli altri diventano un avviso).
- L'abilità della divinità non la dice l'adattatore: l'oracolo riceve il nome della divinità e legge `system.skill` dal JSON grezzo.

Dove copione e PG dicono entrambi qualcosa (aumenti, abilità con nome, talenti dei posti) l'adattatore li confronta. Una scelta che l'app salva male è una **discordanza**, che fa fallire la modalità severa. Gli **avvisi** restano per i limiti dichiarati (Colpo non descritto, equipaggiamento) e non fanno fallire. Il controllo dei talenti conta le copie per nome; esclude i talenti concessi (`grantedBy`) e quelli dati dalla casella di un altro talento (`choiceParentId`), che il copione non elenca.

- Le scelte dei talenti arrivano all'oracolo **per flag**, come le nominano le regole grezze (`skill` → `arcana`). Il banco e l'app salvano la chiave come `flag` o come `${feat.id}_${flag}_${posizione}`, e l'adattatore la riduce al flag.
- Il pugno c'è sempre, perché ogni PG lo ha. Se l'app non ne mostra la riga, la chiave risulta assente (§6) e c'è una discordanza.

Non legge gradi, PF, CA, `skills[].proficiency` né altro campo derivato.

**Equipaggiamento (§1 bis), da fare nel lotto che equipaggia i PG:** l'adattatore non costruisce `Armatura` e `Arma` a mano. Passa a `armaturaDaiDati(slug, { potenza, resilienza, rune })` e `armaDaiDati(slug, { potenza, colpo, rune, dueMani, distanza })` lo slug del file JSON dell'oggetto e le rune salvate. `normalizzaRuna` accetta anche la forma di Foundry (`greaterFlaming`, `greaterFireResistant`). Per le fasce il pugno è `{ ...PUGNO, potenza, colpo, rune }`. Le rune vanno nell'ordine dell'oggetto; il tipo d'energia di energy-resistant va passato. Un `Arma` senza `rune` (`undefined`) non giudica i termini aggiunti. Se il Colpo ha termini di danno che l'oracolo non conosce (danno extra personalizzato, precisione), l'adattatore li segnala con `altriTermini` e il motivo, altrimenti un termine prima di quello della runa darebbe una differenza falsa all'indice 0 e un'assenza all'indice 1. `armaDaiDati` legge anche il tipo base (`system.baseItem` → `Arma.base`); un'arma costruita a mano senza `base` usa il nome. La santificazione del PG va in `Scelte.santificazione` (`holy`, `unholy`, `none`).

## 5. Talenti non modellati: la maschera

L'oracolo modella un registro chiuso di talenti con effetto numerico di base (dal manuale; per esempio Toughness, Canny Acumen, Incredible Initiative, Untrained Improvisation). Per ogni altro talento del PG, dal suo livello in poi, le misure che può toccare **non si giudicano**: quelle nominate dai selettori delle sue `system.rules` grezze e dalle parole chiave della descrizione (abilità nominate, «trained», «Hit Points», «AC», «saving throw», incantesimi). Il confronto conta e riporta le misure mascherate, così la copertura è dichiarata e non silenziosa.

La maschera deve evitare due errori opposti.
- **Troppo stretta:** una regola che vale a riposo resta giudicata senza il suo effetto. Se l'app la dimentica, app e oracolo sbagliano insieme (falso uguale). Dove la maschera non sa leggere una regola, maschera.
- **Troppo larga:** misure non toccate escono dal confronto senza motivo.

Regole, dopo il primo confronto e il correttivo 1 della #819:

- **Scelte:** un `ChoiceSet` da solo non maschera nulla. Maschera la regola che ne consuma la scelta (`{item|flags.system.rulesSelections.x}`): con la scelta salvata si risolve (Skill Training → l'abilità scelta, Canny Acumen → il TS scelto), senza scelta si maschera l'intera famiglia nominata dal percorso, o tutto se il percorso è la sola scelta. Un `GrantItem` risolto maschera ciò che tocca l'oggetto concesso; uno non risolto maschera tutto. Una condizione concessa (Quickened di Eternal Composition) vale solo nella situazione dell'effetto.
- **Concessioni a scelta** (`GrantItem` che è tutto e solo la risposta a un `ChoiceSet`: le Dedizioni multiclasse). Gli oggetti possibili si leggono dal filtro del `ChoiceSet`, mai da un elenco di talenti:
  - con le etichette (`item:tag:sorcerer-bloodline`, le alternative `or`, le esclusioni `not`) l'elenco è chiuso. La scelta salvata si cerca lì per `_id`, nome o nome breve. Senza scelta la maschera è la **somma** di tutti gli oggetti possibili. Una scelta che nell'elenco non c'è resta non risolta, e maschera tutto: non si cerca altrove per nome;
  - una divinità non ha regole: maschera abilità e magia, e anche armi e Colpi (l'arma prediletta), salvo che il testo escluda le altre capacità della divinità (Cleric Dedication, PC righe 16859-16880);
  - un filtro senza etichette non è un elenco chiuso (Multitalented senza scelta): maschera tutto;
  - più `ChoiceSet` con lo stesso flag (elenchi alternativi, con predicati opposti) si sommano, e la scelta salvata si cerca in tutti. Se uno non è chiuso, non lo è nemmeno la concessione;
  - un talento concesso che il PG ha già come voce propria (Multitalented → la Dedizione) ha la sua maschera, con le sue scelte: dalla concessione non se ne aggiunge una seconda. Fanno eccezione due casi in cui la copia concessa può valere altro, e la concessione si legge comunque: il talento si prende più volte (`maxTakable` o il testo: Skill Training), oppure è modellato e ha una scelta (Canny Acumen da Shiny Button Eyes: il modello applica solo la scelta della copia del PG). Non si contano le copie, perché non si sa da dove arrivi ognuna.
- **Stato del PG** (`StatoPG`: livello, gradi della classe e dei talenti modellati, talenti già presi). Serve a non mascherare un effetto che non cambia niente; senza, ogni addestramento conta come nuovo.
  - Un `upgrade` numerico a un grado che il PG ha già non maschera (Magus Dedication: armi semplici, che Ladro e Bardo hanno dal 1°).
  - Una regola con `{gte: [self:level, n]}` fra le condizioni dirette non vale sotto il livello n (Weapon Proficiency: esperto dall'11°).
  - Le competenze nelle armi scritte nel testo mascherano solo le categorie nominate che possono ancora salire, e i loro Colpi (Weapon Proficiency per chi ha le armi da guerra: un'arma avanzata). Se il testo parla di competenza in generale mascherano tutto.
- **Predicati** (`FlatModifier`, `AdjustModifier`, `DamageDice`, `DamageAlteration`, `ItemAlteration`): la regola si salta solo se il predicato è falso a riposo (`predicatoARiposo`).
  - Sono false le opzioni di situazione: azione, bersaglio, origine, sostituzione, `self:effect`, terreno.
  - Un'opzione senza prefisso viene dal tiro (`curse`, `trap`) oppure da un `RollOption` del talento: un interruttore è spento, un'opzione fissa è accesa.
  - `item:` vale come pugno solo sulle regole dei Colpi. Se è falso sul pugno, si valuta su ogni arma impugnata con le sue opzioni (slug, base, categoria, gruppo, tratti, mischia o distanza, tipo del danno): se è vero, si maschera solo quel Colpo (Guerrilla Weaponry sulla cerbottana). Un'opzione `item:` di famiglia ignota (rune, mani) conta come vera. Dal correttivo 2 della #823:
    - `item:base:` è il tipo base del JSON (la Whip-Tongue Sling è una `sling`), `item:slug:` l'oggetto;
    - mischia o distanza è il Colpo: il pugnale lanciato è `item:ranged` (gli usi delle rune guardano invece la natura dell'arma);
    - del danno è noto solo il tipo: `item:damage:die:…` (Deadly Simplicity, Powerful Lash) è vero, anche sul pugno;
    - con rune, potenziamento o la sola runa Poderosa (anche fasce sul pugno) i tratti non sono noti: holy e unholy danno il loro tratto ai Colpi, Poderosa il tratto magical, e un `item:trait:` assente è vero;
    - `item:deity-favored` (Deadly Simplicity) si risolve con le armi predilette della divinità nelle scelte (`OggettiPG.predilette`, dal tipo base); senza divinità è vero, anche sul pugno (Irori).
  - Una regola i cui selettori nominano tutti un Colpo creato dal talento o da un suo prerequisito (`lash-damage`: il lash di Thlipit Contestant Dedication, prerequisito di Powerful Lash) maschera solo quel Colpo, anche con un predicato che non si sa leggere.
  - Un `ItemAlteration` sulle armature con un predicato `item:` maschera CA, Velocità e abilità se il PG indossa un'armatura.
  - `class:X` è vero solo se X è la classe del PG (le tattiche dalla terza in poi di Commander Dedication sono del solo Commander); senza la classe conta come vero.
  - Sulle regole dei Colpi i tratti nudi del pugno (`unarmed`, `agile`, `finesse`, `nonlethal`, `melee`) sono veri, come le opzioni che Foundry aggiunge al tiro.
  - Un prefisso di stato del PG (`proficiency:`, `skill:…:rank`, `self:level`) o sconosciuto conta come vero, quindi la regola maschera.
  - Lo stesso vale per un `GrantItem` con predicato: con il predicato falso a riposo la concessione non arriva.
- **Altre regole:**
  - `ItemAlteration` che cambia solo testo o etichette (`description`, `other-tags`, `frequency-max`, gittata) non maschera; le altre sulle armi mascherano i Colpi. Con `itemId: {item|id}` l'oggetto cambiato è quello che porta la regola (Manifest Eidolon dà a sé un tratto): non maschera, salvo che il talento crei un Colpo, che ha lo stesso id (Bestial Manifestation).
  - `AdjustStrike`, `Striking`, `WeaponPotency` e `MultipleAttackPenalty` mascherano i Colpi; uno `Strike` solo se sostituisce il pugno.
  - `Resistance` maschera `resistance:<tipo>` (il tipo scelto; senza, tutte le resistenze), così una runa della stessa resistenza non resta giudicata da sola (Hellbound Aspirant).
  - Un selettore che non si sa leggere maschera tutto. Quelli che nessuna misura legge (`climb`, `swim`, `healing-received`, `travel-speed`) non mascherano.
- **Percorsi** che nessuna misura legge (`dying`, `flanking`, `familiarAbilities`, `flags.*`) non mascherano. Lingue e Ingombro mascherano solo `language` e `bulk`; una competenza in un'arma base precisa non maschera il pugno. `proficiencies.aliases.*` (patrono della Strega) è un nome, non un grado: maschera solo la magia.
- **Testo:**
  - Le abilità del testo contano solo se nessuna regola del talento cambia già i gradi delle abilità, cioè un ChoiceSet sulle abilità o un percorso `system.skills`. Per esempio Bardic Lore nomina Occultism come prerequisito, e Assurance ha «a skill», che è la scelta del suo ChoiceSet. Un semplice modificatore su un'abilità non basta: Kitharodian Actor e Blackjacket addestrano nel solo testo.
  - Una soglia scritta come condizione («If you're a master in Acrobatics», Nimble Crawl e i talenti di abilità) nomina l'abilità senza addestrarla e non maschera.
  - Le frasi generiche («a skill», «Lore skill», «apparition skills» di Animist Dedication) si leggono una frase alla volta. Se la frase parla di Conoscenze, mascherano solo `skill:*-lore`, e nemmeno quelle se le regole nominano già la Conoscenza (Bardic Lore).
  - Una frase il cui soggetto è una creatura del PG («Your eidolon is trained in unarmed attacks…») non parla dei gradi del PG. Se contiene «you», o se la creatura dà qualcosa, conta come del PG. Se a metà il soggetto diventa una cosa del PG («…, and your Speed increases»), conta la parte da lì in poi.
  - Più copie dello stesso talento (Skill Training) sommano le maschere.
  - Percezione, TS, armi e armature contano solo in una frase con una parola di grado. I TS vanno nominati con la maiuscola e seguiti da «save», in una frase senza «DC»: così il Will DC del bersaglio e il verbo «will» non contano.
  - Armi e armature contano solo con la loro categoria («martial weapons», «light armor», «unarmed») e mascherano le sole competenze di quella famiglia.

`Calcolo.concesse` dà, per talento, la parte di maschera che viene dagli oggetti concessi: il contratto degli oggetti (K7) la usa per sapere se una concessione può alzare un grado o aggiungere danno.

Limite noto: un oggetto d'equipaggiamento concesso (`equipment-srd`) si cerca per nome fra i talenti, i privilegi e le azioni. Se ha il nome del talento che lo dà (Reinforced Chassis) la maschera non vede il suo effetto sulla CA. Nessuno dei 57 PG lo prende.

Il riepilogo dà la copertura per famiglia di misura (`famiglie`) e i talenti che mascherano di più (`mascheranti`).

## 6. Integrazione

- `src/certificazione/confronto/oracolo.cert.test.ts`, **spento di default**: senza `CERT_ORACOLO=1` il test è saltato. Sta fuori da `strati/` perché `scripts/giro-banco/matrice.mjs` rifiuta ogni `.cert.test.ts` di `strati/` senza pacchetto: il giro intero non cambia e nessuna CI lo esegue.
- Esegue i copioni della parte (`CERT_PARTE`/`CERT_PARTI`, oppure `CERT_ORACOLO_PG=rogue-01,bard-01`) con la `Sessione` del banco; a ogni `salva` confronta `misura(c)` con l'oracolo sulle chiavi giudicate; al 20° accende le 43 condizioni come `confrontaSituazioni` e confronta le variazioni. `CERT_ORACOLO_USCITA=<file>` scrive il riepilogo. `CERT_ORACOLO_SEVERO=1` fallisce se resta una differenza, un'assenza o una discordanza copione/PG; gli avvisi non lo fanno fallire.
- **Assenze:** una chiave che l'oracolo giudica e l'app non produce (o, in una variazione, manca da uno dei due lati) non vale 0. Si conta a parte, per chiave, ed è un rosso nella modalità severa, mai un uguale.
- Le funzioni del confronto sono pure, in `confronto/confronto.ts`, con un test della suite ordinaria (`confronto.test.ts`).
- Controprova, come nel banco: sul primo PG una chiave giudicata messa al valore dell'oracolo tace e alterata di 1 risulta; nella suite ordinaria la stessa prova sintetica, più mascherate e fuori dominio che non giudicano.
- Le variazioni delle condizioni non passano dalla maschera (un talento cambia i numeri di base, quasi mai l'effetto di una condizione). Eccezioni:
  - una variazione della Velocità diversa da zero (Sovraccarico, −10 piedi) dipende dalla Velocità di base: se questa non è giudicata non lo è nemmeno la variazione; una variazione nulla resta giudicata (`attesiCondizione`);
  - i talenti che cambiano l'effetto di una condizione, letti dal `Contesto` (`talenti`): con Oracle Dedication Vincolato dalla Maledizione non si giudica (la maledizione del mistero non è modellata); con Nimble Crawl e Acrobazia leggendaria Prono non rende Impreparato (se il grado di Acrobazia non è giudicato, le chiavi che ne dipendono sono mascherate).
- Una condizione che fissa un valore (Petrified, CA 9) si confronta in valore assoluto, senza passare dalla base.
- **Controlli sul banco che diventano discordanze** (rossi nel severo): copione interrotto o con meno di 20 livelli salvati; condizioni dell'app e dei JSON non biunivoche (doppioni, mancanti, «ha un valore» diverso); una condizione che, dopo `prepareCharacterUpdate`, non sta fra le condizioni effettive (`getEffectiveConditions`, come il banco) col valore chiesto; un talento salvato in più copie di quelle del copione. Un PG di `CERT_ORACOLO_PG` che il piano non ha fa fallire subito.
- **Sei modificatori:** a ogni livello `readSheet(c).mods` si confronta con i modificatori dell'oracolo (chiavi `mod:str`…, famiglia `mod`), così un aumento perso si vede anche se le misure che lo usano sono mascherate.
- **Perché un talento maschera tutto:** il riepilogo (`tuttoMascherato`) dà per ogni talento «JSON del talento assente», le regole che la maschera non sa leggere (`regola sconosciuta: X`, `GrantItem non risolto: …`) oppure «testo o selettore che nomina tutto».
- Uscita: un elenco di differenze `PG/livello/chiave (oracolo → app)` con il riferimento di regola, raggruppato per causa, da far giudicare. Non è un rosso del banco: un rilievo può essere un errore dell'oracolo.
- **Dove nasce l'elenco:** in locale, su pochi PG mirati (`CERT_ORACOLO=1 CERT_PARTI=57 CERT_PARTE=n`, un fork): almeno un Ladro, un Bardo e un Truffatore Mistico. Gli altri PG vanno in «Non verificato» del report; nessun giro del banco per questo.
- Quando l'elenco sarà giudicato e vuoto, si potrà accendere nel giro (con un pacchetto in `matrice.mjs`) e usare le variazioni dell'oracolo per compilare i `situationDeltas` della #818.
- Ogni correzione dell'oracolo fatta dopo aver visto una differenza porta libro e pagina; il report le elenca a parte, distinte dalle differenze in cui l'oracolo resta in piedi.

## 7. Limiti

- Il registro dei talenti è piccolo: la maschera riduce la copertura dei livelli alti (molti talenti). Il report dà la percentuale di misure giudicate.
- La tabella di classe è scritta a mano dal manuale: un errore di lettura dell'oracolo compare come differenza e va giudicato col manuale, non dando ragione all'app per principio.
- Le chiavi della #818 non sono coperte finché la #818 non è unita.
- Oggetti (§1 bis):
  - i termini aggiunti si giudicano solo uno per Colpo;
  - l'esenzione del tratto attacco non ha una misura nel banco;
  - le rune di altri manuali e i termini di un Colpo con una runa a danno situazionale sono fuori dominio;
  - un termine che l'app mettesse prima di quello della runa (per esempio un danno di precisione) sposterebbe l'indice 0: l'adattatore deve dichiararlo con `altriTermini`; se non lo fa, il sintomo è un'assenza a `:0` e un fuori dominio a `:1`;
  - la santificazione del PG (`Scelte.santificazione`) l'adattatore non la passa ancora: con holy o unholy le misure di For di chi impugna l'arma restano fuori dominio finché non la passa; con quella opposta l'oracolo non applica Infiacchito 2, la segnala soltanto;
  - l'app può trattare flaming come danno attivabile (spento, il termine manca): l'oracolo lo vuole sempre a segno (GMC p. 237), e la scelta va decisa quando l'adattatore passerà le rune;
  - la forma dei termini (`+1d6fire`, tipi in inglese) è quella del parser `danni()` del banco: una scrittura diversa dell'app compare come assenza da giudicare.
