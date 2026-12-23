# Revisione #716: tiro dei danni dei compagni (claude/fix-danni-compagni)

## Ricontrollo del delta 712cf3ef1 → 012f560c2 (terza parte)

**Esito: 0 alte, 0 medie, 1 bassa (B1, il nome «Sasso»).** Approvabile dopo B1, o dopo che l'utente abbia confermato «Sasso».

Revisione in sola lettura: commit propri del ramo, unione con `--remerge-diff`, Player Core. `git merge-tree --write-tree origin/lavoro/migliorie-6 012f560c2` è pulito. Non ho lanciato test né `tsc -b`.

### Unione con la #715 (b13faf38d)
- **Unione:** `--remerge-diff` non mostra conflitti risolti a mano. L'unione è pulita.
- **Test del dado:** quello della cavalcatura (2d8+7) prova il tiro col dado alzato dall'Apocalypse Rider.

### Finestra del Ranger (e04535326)
`ClassCompanionPanel` ora passa `flurry` e `preyPrecision` da `getPetPreyView(character, combat)`, la stessa funzione della linguetta Compagni, solo per il compagno del Ranger. Il rilievo «da assegnare» della mia prima revisione è chiuso.

### Lanciatore propulsivo (f6ee387f8)
- **Regola** (Player Core, propulsive): si aggiunge metà del modificatore di Forza se è positivo, tutto il modificatore se è negativo.
- **Codice:** `str > 0 ? floor(str/2) : str`. Giusto, ed è chiuso anche il secondo «da assegnare».

### Lancio di Roccia dell'alberello (76528ed72, 2f6288cde)
- **Testo** (Player Core): «throws it with a ranged rock Strike that deals a base of 1d6 bludgeoning damage with a range increment of 30 feet. The damage is 2d6 for a mature arboreal sapling and 3d6 for a specialized one».
- **Dadi:** la manovra avanzata arriva solo da agile o selvaggio (`knowsTypeManeuver`, mai all'animale dell'Addestratore), quando il compagno è già maturo. Quindi 2d6, o 3d6 da specializzato, è giusto; l'1d6 di base non capita mai.
- **Tiro:** Destrezza più competenza, come ogni Colpo a distanza. Giusto.
- **Magico:** «Its attacks become magical for the purpose of ignoring resistances» vale per tutti gli attacchi, quindi anche per il Sasso. Il bonus fisso dello stadio («additional damage with its unarmed attacks») vale invece solo per gli attacchi senz'armi, e giustamente non c'è.
- **(a) Forza al danno: va bene.** Il sasso è un oggetto lanciato, e per la regola generale un'arma da lancio aggiunge tutta la Forza al danno; il testo della manovra non dice di toglierla. È la lettura coerente con i Colpi da lancio. Suggerimento facoltativo, non un rilievo: mostrare il tratto «da lancio» sul Sasso spiegherebbe al giocatore perché la Forza c'è.
- **(b) Reazione senza attivatore: va bene.** Nel Player Core Throw Rock è stampato come `[reaction]` senza «Trigger». Il Colpo senza costo d'azione rispecchia il libro, e il quando lo decide il tavolo; un attivatore inventato sarebbe peggio.
- **Audit `checkStatBlocks`:** controlla che il Colpo ci sia da agile o selvaggio, con i dadi del testo. Va bene.

### +1 fuoco dell'eidolon elementale (bd77c3c3c)
- **Testo:** «Your eidolon and all their unarmed attacks gain the trait of the chosen element». L'attacco di Ranged Combatant è un attacco senz'armi, quindi prende il tratto, e il +1 fuoco segue il tratto (`petStrikeExtras`). Giusto.
- **Carta:** ora la riga dell'attacco mostra il +1 come lo mostra il tiro.

### «Incremento di gittata 9 m» (9f17359f1)
- **Testo:** `range-increment-N` diventa «Incremento di gittata» più la distanza nell'unità della lingua (metri in italiano), oppure «Range Increment 30 feet» in inglese. «Incremento di gittata» è già il termine dell'app (21 occorrenze).
- **Altri lettori:** lo slug non ha un'altra traduzione, quindi il ramo nuovo di `localizeTrait` non ne cambia nessuna.

### B1 (bassa): «Sasso» non è coerente con i nomi che ci sono già
- **Nomi già presenti:**
  - il Colpo «Rock» delle creature è già tradotto «Roccia» (`src/data/i18n/creatures-summon.json:2117`);
  - la manovra che lo crea, sulla stessa carta, si chiama «Lancio di Roccia» (`pets.ts`, e `gmCheat.monster.throw-rock.name`).
- **Il problema:** con «Sasso», sulla stessa carta il giocatore leggerebbe «Lancio di Roccia» e accanto il Colpo «Sasso».
- **Proposta:** chiamare il Colpo «Roccia». Se l'utente preferisce «Sasso», andrebbero cambiati anche il nome della manovra e il Colpo delle creature, quindi è meglio di no.

### Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette T1-T9 con le fixture DCP10-DCP14 restano al QA.
- **Non ancora vista:** la scelta contundente o perforante del Lanciatore, nel commit che arriverà dopo.

---

## Ricontrollo del delta ff2f7a892 → 712cf3ef1 (spunte delle capacità)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff, `petStrikeOptions.ts` letto per intero, Player Core, Impossible Magic e description JSON. Non ho lanciato test né `tsc -b`.

### Le spunte, confrontate col testo
| Capacità | Testo | Codice |
|---|---|---|
| Gatto | «Your cat deals 1d4 extra precision damage against off-guard targets» (Player Core) | 1d4 di precisione, su tutti i Colpi, finché la spegni: giusto |
| Furia del Tasso | «4 additional damage with its bite attacks and 2 additional damage with its claw attacks», 1 minuto | +4 fauci, +2 artiglio, finché la spegni; solo da agile o selvaggio (manovra avanzata): giusto |
| Carica del Cinghiale | tusk Strike, «+2 circumstance bonus to its attack roll» se si è mosso di almeno 6 m | +2 alla zanna, per un Colpo, al tiro per colpire: giusto |
| Avvitamento Mortale | jaws Strike «with a +2 circumstance bonus to the attack roll against the grabbed creature» | +2 alle fauci, per un Colpo: giusto |
| Carica del Rinoceronte | +2d8 perforanti col corno (testo della carta) | dadi in più, per un Colpo, al tiro dei danni: coerente con la carta |
| Colpi Consacrati / Demoniaci | «1 extra spirit damage to unholy creatures…» (Impossible Magic) | +1 spirituale fuori dal totale, finché la spegni: giusto |
| Tocco Spirituale | +1 vuoto contro i viventi, +1 vitale contro i non morti | due spunte che si escludono: giusto |
| Colpo Furioso | «an extra die of weapon damage and … +1 circumstance bonus to the damage roll», 2 e +2 dal 10°, 3 e +3 dal 18°, solo in mischia | dadi dell'arma e fisso, per un Colpo, niente spunta a distanza: giusto |
| Carica della Bestia | «+1 circumstance bonus to this attack roll» dopo 6 m in linea retta | +1, per un Colpo: giusto |

- **Somma:** i bonus al tiro per colpire sono tutti di circostanza, quindi vale il più alto. Dadi, fissi e danni di altro tipo si sommano. Va bene: sono fonti diverse di danno e non bonus dello stesso tipo.
- **Critico e ×3:** moltiplicano dadi e fissi delle spunte, compresa la precisione, e i danni di altro tipo, come per il personaggio (Player Core, «Critical Hits»).
- **Durata:** una spunta da un solo Colpo si spegne col tiro che la usa: il tiro per colpire per i bonus al tiro, il tiro dei danni per i dadi. Se il Colpo manca, si spegne al tiro per colpire seguente, perché il danno non arriva mai. Le altre restano finché le spegne il giocatore. Corrisponde al testo: le cariche e il Colpo Furioso valgono per un Colpo, Furia e precisione per la durata.
- **Spunte del compagno, non della riga:** sono le stesse nella linguetta Compagni e nella finestra di classe (stessa chiave `card.id`). Sono solo di sessione, come quelle del personaggio.

Nota senza rilievo: il Colpo Furioso «counts as two attacks when calculating your multiple attack penalty». Questo il pulsante non lo fa, ma il giocatore sceglie da sé il pulsante del colpo seguente (il 3°), come per ogni altro Colpo dei compagni.

### (a) Dilaniare dello squalo come pulsante a parte: giusto
- Shred è un'azione a sé (`[one-action]`) con il requisito di aver colpito con le fauci nell'azione precedente: «The target … takes 1d8 slashing damage (2d8 … or 3d8 for a specialized companion)». Non è parte del Colpo, quindi il critico del Colpo non lo raddoppia, e il pulsante a parte è la forma giusta.
- I dadi sono 2d8, o 3d8 da specializzato. È una manovra avanzata, quindi lo squalo che ce l'ha è almeno agile o selvaggio, il caso del 2d8.

### (b) Le due regole sempre attive: giuste
- **Eidolon elementale del fuoco:** con il tratto fuoco sugli attacchi senz'armi (Nucleo Elementale) c'è +1 fuoco, fuori dal totale e moltiplicato dal critico. Gli altri elementi non hanno il danno in più, e il test lo prova con l'acqua.
- **Nimble Form:** «Your multiple attack penalty from your eidolon's agile unarmed attacks becomes –3 for a second attack and –6 for subsequent attacks». Prima era solo una nota; ora entra nei pulsanti del 2° e 3° attacco dei soli attacchi agili.

### Capacità lasciate fuori: i motivi reggono
- **Benefici di supporto:** cambiano i Colpi del personaggio, non quelli del compagno. È un altro sistema, ed è giusto che non stia qui. È una funzione mancante da assegnare.
- **Soffi ed esplosioni:** sono tiri d'area con un tiro salvezza, non Colpi. Anche questa è una funzione mancante da assegnare (un pulsante dei danni d'area del compagno).
- **Throw Rock:** è un attacco nuovo da aggiungere alla lista degli attacchi; ora che la #715 è unita si può fare.
- **Constrict e Drain Life:** sono danni fissi decisi da un tiro salvezza, quindi non c'è niente da tirare.
- **Manovre con condizioni e Reazioni:** sono Colpi normali.
- **Bloodletting Claws:** è un danno persistente, cioè una condizione del bersaglio.
- **Hobbling Criticals e Spirit-blessed:** non hanno numeri sul tiro.
- **CA della Furia:** la carta non la cambia. Riguarda la CA, non il tiro, quindi è fuori dallo scopo delle spunte.
- **Seething Frenzy:** consiglio di non aggiungere la spunta «in frenesia». Il 3 per dado vale solo con Boost Eidolon lanciato dalla frenesia, cioè un caso stretto, e il giocatore lo vede già nella descrizione.

### Non verificato
- **Controlli:** test, `tsc -b` completo (S ha fatto solo un controllo dei tipi limitato), lint e guardie non li ho lanciati io.
- **Browser:** le ricette DCP3-DCP9 restano al QA.

---

## Revisione della punta ff2f7a892

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto a 2f4321006 e Player Core in txt (Critical Hits, Hunter's Edge, Masterful Hunter, Masterful Companion, scorpione). Non ho lanciato test né `tsc -b`.

**Unione:** la base attuale (14e7623f7, con la #711) non contiene il merge-base 2f4321006. `git merge-tree --write-tree origin/lavoro/migliorie-6 ff2f7a892` è pulito.

## Critico e ×3, confrontati con la regola e con i tiri del personaggio
- **Critico:** il Player Core («Critical Hits») raddoppia tutti i danni del colpo, compresi i dadi di un altro tipo e i danni di precisione. `planPetDamageRoll` passa a `planMultipliedRoll` la formula della carta, più i dadi in più (il veleno dello scorpione, 1d4, o 2d4 da specializzato: corrisponde al testo e non è persistente) e la precisione contro la preda, e moltiplica tutto. È giusto.
- **Letale e fatale:** passano da `criticalDamage`, la stessa regola delle evocazioni. Il fatale cambia il dado dell'arma; il dado di letale o fatale si aggiunge *dopo* la moltiplicazione e non si moltiplica nemmeno col ×3. È la stessa strada dei Colpi del personaggio: `weaponCriticalDamage.ts` usa `planMultipliedRoll(base, factor, extra)`.
- **×3:** è il tasto delle carte del critico del gruppo, che vale sui critici con tiro per colpire. I Colpi dei compagni ne hanno uno, quindi il tasto è al suo posto, come per il personaggio e per i danni persistenti dei Colpi (`persistentStrikeRolls`).
- **Formula:** è `attack.damage` della carta, quindi i dadi dello stadio e della specializzazione, la Forza, il veleno e il dado di Apocalypse Rider sono già dentro, senza un secondo calcolo che possa divergere. Una formula che non si può tirare non mostra la riga.
- **Etichetta:** porta tipo, dadi in più e precisione con i nomi italiani dei tipi di danno; l'icona del tipo arriva da `damage: true`.

## Precisione del Ranger con Masterful Companion
- **Regola (Player Core):**
  - Precision dice «The first time you hit your hunted prey in a round … 1d8 precision damage», 2d8 dall'11° e 3d8 dal 19° livello;
  - Masterful Hunter (17°) aggiunge «The second time in a round you hit your hunted prey, you also deal 1d8 … At 19th level, your second hit … deals 2d8 … and your third hit … deals 1d8»;
  - Masterful Companion (18°) dà al compagno «the masterful hunter benefit associated with your hunter's edge».
- **App:** i dadi vengono da `getCompanionPreyBenefit` e `getMasterfulCompanionBenefit`, che c'erano già e sono giusti:
  - primo colpo: 1d8, 2d8 o 3d8 secondo il livello;
  - con Masterful Companion, secondo colpo: 1d8, o 2d8 dal 19°;
  - terzo colpo: 1d8 solo dal 19°.
- **Righe:** una per colpo a segno, ognuna con danno, ×2 e ×3. La precisione si somma ai dadi e si moltiplica col critico, come per il personaggio.
- **Su quali Colpi:** tutti i Colpi del compagno contro la preda. Il testo non li limita, e il compagno non ha armi da distinguere.
- **Nomi delle righe:** «1° / 2° / 3° colpo a segno» compare solo quando le righe sono più d'una. Con la sola riga del primo colpo il titolo è «Contro la preda (+Nd8)», e il limite «al primo colpo del round» lo dice già la voce sulla carta (`pets.prey.precision`).

## Il testo «1° / 2° / 3° colpo a segno»
- Va bene. «Colpo a segno» è il «hit» del testo e non si confonde con l'azione Colpo, che va maiuscola.
- L'EN «1st / 2nd / 3rd hit» corrisponde. Gli altri testi della precisione dicono «del round» o «in un round»; nelle righe lo dice già il contesto («Contro la preda»), quindi non serve aggiungerlo.

## Altri punti
- **Evocazioni:** tirano già dallo statblock. Il test nuovo lo prova senza cambiare codice.
- **Costrutto dell'Inventore:** `damage` ha lo stesso formato («2d8+2»), quindi le sue righe funzionano.

  Visto di passaggio, preesistente e senza rilievo per questa PR: il Lanciatore propulsivo non aggiunge metà della Forza.

  Il compagno animale sul telefono usa lo stesso `PetsPanel`.

## Da assegnare (preesistente, non di questa PR)
- **Finestra del compagno di classe** (`ClassCompanionPanel`, riga 144): `PetAttackRolls` non riceve né `flurry` né `preyPrecision`, quindi lì mancano gli attacchi e i danni contro la preda. Nella linguetta Compagni (`PetsPanel`) ci sono.

  Prima mancavano già gli attacchi di Raffica; ora mancano anche le righe della precisione. Basta passare gli stessi due dati di `PetsPanel`.
- **Lanciatore del costrutto** (`inventorConstruct.ts`, riga 153): con il tratto propulsivo aggiunge solo `extra`, senza metà della Forza positiva. È da verificare sul testo del Lanciatore prima di correggere.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette con DCP1 e DCP2 restano al QA.
