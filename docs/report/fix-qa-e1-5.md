# Fix dei rilievi del QA E1-5

Base: `lavoro/migliorie-6` a 46df23baf. Branch `claude/fix-qa-e1-5`. Rilievi in [qa-e1-5.md](qa-e1-5.md): P e Q, corretti tutti e due.

(Il bastone di P ha cambiato nome nel secondo giro: qui è chiamato con quello nuovo; il QA lo chiama con il vecchio, «Bastone dei Regni del Sogno».)

## P. Il +1 del Bastone delle Terre dei Sogni non si applicava

**Causa, confermata nel codice e più larga di quella supposta.** `processEquipmentBonuses` (`recalcModifiers.ts`) dà i bonus degli oggetti in due passaggi: il primo legge solo l'equipaggiamento generico indossato o investito; il secondo, sulle regole attive, accettava gli slot `armor` e `shield`. Lo slot `weapon` non era in nessuno dei due: **nessun `FlatModifier` di un'arma impugnata diventava mai un bonus sulla scheda**, né con un interruttore né senza condizioni. La riga del pannello nasceva lo stesso, perché le regole attive le armi le leggono: prometteva un bonus che non arrivava.

**Descrizione completa del bastone:** «While wielding the staff, you gain a +1 circumstance bonus to Survival checks while in the Dreamlands and to checks to Recall Knowledge about creatures with the dream trait». Vale da impugnato e nelle Terre dei Sogni (l'interruttore). La seconda parte, il +1 a Ricordare Conoscenza sulle creature del sogno, **nei dati non c'era**: aggiunta nel secondo giro (punto 4).

**Correzione.**
- Il secondo passaggio include le armi impugnate. Restano ai Colpi dell'arma tutti i modificatori a colpire e ai danni.
- Un'arma con il tratto `invested` dà il bonus solo se è investita.
- Le **aure** delle armi restano al passaggio che le gestiva già (altrimenti conterebbero due volte).
- Alcune armi calcolano il valore dalla **runa di potenza** dell'arma stessa (`@item.system.runes.potency`), che nessuno risolveva: ora il numero è scritto dove si raccolgono le regole (`activeRules.ts`), con le rune della copia in inventario o, se mancano, quelle di base dell'arma. Un valore 0 non crea nessun bonus.
- Una condizione legata a un'azione o al bersaglio resta una **spunta sul tiro**, come prima.

### Armi che cambiano sulla scheda (13)

(Athame a Spirale: dopo il secondo giro vale anche trasportato, vedi sotto.)

| Arma | Bonus | Quando |
|---|---|---|
| Bastone delle Terre dei Sogni (3 versioni) | +1 circostanza a Sopravvivenza | riga «Nelle Terre dei Sogni» |
| Bastone del Cronomante | +1 circostanza all'iniziativa | sempre, da impugnato |
| Piccone dei Titani | +3 oggetto ad Atletica | sempre |
| Glaive dell'Artista | +2 oggetto ad Artigianato e Intrattenere | sempre |
| Arco del Crepuscolo | +1 oggetto a Furtività (+2 con runa di potenza +3) | sempre |
| Athame a Spirale | +4 circostanza a Medicina e alla Conoscenza Midwifery (l'app non ha un nome italiano) | finché è tra le cose possedute |
| Bastone del Compositore (3 versioni) | +1 o +2 oggetto a Intrattenere | riga «Strumento in uso» |
| Liuto da Battaglia | la runa di potenza a Intrattenere | riga «Strumento in uso» |
| Cacciatore Vanitoso | −1 oggetto a Inganno, Diplomazia e Intimidire | riga «Insultato» |

Prima del fix nessuno di questi arrivava alla scheda. L'elenco viene da una prova su tutto il catalogo, con le spunte spente e accese: **nessun bonus nasce da una condizione legata a un tiro**. La guardia controlla anche che lo stesso numero non sia offerto una seconda volta come spunta sul tiro.

**Le altre armi con un modificatore restano spunte sul tiro**, come devono: per esempio Doomsweeper, la lancia del comandante di cavalleria, Gravedigger's Call, Maul-spade e l'incudine di Torag (condizioni senza un interruttore). L'unico modificatore di un'arma che non diventa né bonus né spunta è quello di **Acrobat's Staff** sulla CD di Riflessi: le CD difensive non si mostrano al giocatore (decisione precedente).

## Secondo giro: effetti diversi dal testo e seguiti

Sei punti chiesti dal coordinatore su questa PR. Le correzioni ai dati sono errata in `fixKnownWeaponRules` (il JSON non cambia); la regola su dove valgono le armi è in `activeRules.ts`, da cui leggono scheda, spunte e righe del pannello.

| # | Arma | Testo | Prima | Ora |
|---|---|---|---|---|
| 1 | Arco del Giuramento | «+2 … to Survival checks to Track that creature» | con la riga accesa, +2 a tutta la Sopravvivenza | Sopravvivenza non cambia; **spunta sul tiro** di Sopravvivenza, «solo se: il bersaglio è quello giurato e Azione: Seguire Tracce». La riga della creatura giurata resta: ne dipende il d6 |
| 2 | Tagliaincantesimi, Ramo Deviante | «against the effect» / «against the triggering attack» | riga che teneva il +4 finché non la spegnevi | nessuna riga: **spunta sul tiro** (CA e tiri salvezza / CA) con la condizione scritta. Il tiro salvezza che la usa la consuma. La condizione ha un nome nuovo: una scheda salvata con la vecchia riga accesa non riceve nessun +4 |
| 3 | Athame a Spirale e altre | «in your possession», «while you carry», «carry or wield» | solo da impugnate | valgono anche trasportate, zaino compreso, **solo le regole di quella frase** (per esempio il senso vitale dell'Athame resta di chi lo impugna) |
| 4 | Bastone delle Terre dei Sogni (3) | «+1 … to checks to Recall Knowledge about creatures with the dream trait» | mancava nei dati | spunta sul tiro di abilità, «Azione: Ricordare Conoscenza, Tratto del bersaglio: Sogno», senza bisogno della riga delle Terre dei Sogni |
| 5 | Armi indossate | «While wearing», «wearing or wielding»; le fasce si indossano | mai lette | Fasce del Drago e dell'Anfisbena indossate: spunta di Atletica; riga, d6 di veleno e «Versatile P» sul Pugno. Mageslayer da indossata: la resistenza compare nelle difese, come da impugnata. Guanti Scottanti (4 versioni): la regola della nota vale anche da indossati (la nota a schermo è nel terzo giro). Un'arma da tenere in mano e solo «indossata» non dà i bonus di quando la impugni |
| 6 | Armi con il tratto `invested` | l'investitura | spunte e righe offerte anche senza | senza investitura nessuna regola: né bonus, né spunte, né righe |

**Punto 3, le armi toccate** (cercate in tutte le descrizioni delle armi con regole le frasi con *possession, carry, carrying, wearing, worn, on your person, as long as you*): Athame a Spirale, Axe of the Dwarven Lords (Artigianato), Boughshatter (radiazioni), Gravedigger's Call, Lumber Lord's Axe (penalità a Mentire, già `requiresEquipped: false` nei dati), Soulcutter e Soulcutter Eroica (tiri salvezza contro effetti mentali; l'Eroica solo da investita, e il suo +4 a un'abilità resta di chi la impugna), Staff of the Black Desert (2). **Restano di chi la impugna** Fearcutter («while you carry it unsheathed»: sguainata), Kortos Diamond e Purgatory Emissary's Staff (il bonus dice «while wielding»).

«Trasportata» è ogni voce dell'inventario attiva: l'app non ha uno stato «lasciata altrove». Un oggetto concesso inattivo non conta. Con due copie della stessa arma ogni regola vale una volta sola, e rune e scelte si leggono dalla copia in mano (poi da quella indossata).

**Per la CA nessun tiro consuma la spunta.** I tiri salvezza consumano la spunta di Tagliaincantesimi; la CA non si tira, quindi la spunta accanto alla CA (Tagliaincantesimi usata solo contro un attacco, e Ramo Deviante) **si toglie a mano**, come tutte le spunte della CA. È un interruttore che sposta davvero il numero, e il coordinatore ha deciso di lasciarla così (2026-11-27). Non si salva nella scheda: dopo un ricaricamento non c'è più. Gli effetti a tiro singolo della libreria (`spentEffects.ts`) non avrebbero risolto: anche quelli si consumano solo con un tiro.

**Condizioni scritte a mano** (non sono termini di gioco): «è contro l'incantesimo che stai assorbendo (reazione)» e «è contro l'attacco a distanza fisico che stai deviando (reazione, 1 volta al minuto)».

## Terzo giro: i seguiti chiusi

### 1. Spunte accese di qualcosa che non c'è più

**Più largo di «riporre l'oggetto».** Le spunte accese vivono fuori dalla scheda (`optionalRollStore`) e il loro identificativo finisce con la **posizione** della regola tra quelle attive. Quindi restava accesa senza casella, e si sommava al tiro seguente, anche una spunta il cui oggetto era ancora al suo posto: bastava un cambio che spostasse l'elenco (provato accendendo un effetto della libreria). E aprendo un'altra scheda le spunte restavano accese.

**Correzione** (`armedTickSync.ts`, richiamato da `useSpentEffects.ts` a ogni cambio del personaggio): ogni spunta accesa viene ricercata tra quelle che la scheda offre ora.
- C'è ancora (anche con un altro numero in fondo all'identificativo): resta accesa, con la sua casella e con il valore di adesso.
- Non c'è più (riposta, tolta, non più investita, condizione sparita): si spegne.
- Cambia la scheda aperta: si spengono tutte.
- Le spunte **sulle carte delle armi** (con il nome dell'arma davanti all'identificativo) seguono la spunta della scheda da cui vengono: restano sulla loro casella o si spengono. La finestra dell'arma, che ne aggiorna i numeri all'apertura (`syncWeaponScope`), le riconosceva solo per identificativo: dopo uno spostamento poteva spegnerle o **agganciare la spunta vicina**. Ora le riconosce anche lei per fonte, tiri e condizioni (`tickIdentity.ts`). Le spunte proprie di un'arma, che l'elenco della scheda non ha, restano alla finestra.
- Le spunte che esistono **solo nella finestra di un incantesimo** (bonus alle cure di un bastone, Potenza Magica, Impreparato al primo round e simili) ora finiscono con la finestra, come già Potenza Magica (`castBound`). La finestra degli impulsi usa solo spunte dell'elenco generale e dell'Inno, già legate alla finestra.

Si spegne e non «si mostra»: una casella per un oggetto che non hai più sarebbe una riga che non dovrebbe esistere.

### 2. «Doppio Colpo Velenoso»

Nome approvato dall'utente il 2026-11-27: riga del pannello («Fasce alle Mani dell'Anfisbena – Doppio Colpo Velenoso», nella forma degli altri interruttori delle armi), «solo se:», descrizione italiana (diceva «Colpo Doppio Velenoso») e glossario. Tolto `twin-venom-strike` dalle righe in attesa di `situationalRowNames.test.ts`.

### 3. Note delle armi

**Il posto** (`weaponNotes.ts`) usa i due modelli che l'app aveva: la nota sotto l'esito di un Colpo (`getStrikeOutcomeNotes`, già usata per le Bombe di Spore Perniciose) e, per una prova, la spunta senza bonus il cui testo passa nella descrizione del tiro (come i talenti di lotta del Lottatore). La spunta nasce dalle regole attive: serve avere l'arma dove la regola vale, e investita.

**Guanti Scottanti** (4 versioni): spunta su Atletica, «solo se: Azione: Afferrare», con CD, danni persistenti e Nauseato 1 presi dalla descrizione di ciascuna versione. Non aggiunge righe al pannello situazionale; compare tra le spunte sul tiro.

**Non sono mostrate tutte le note delle armi.** Le armi con una regola `Note` sono 113: ne mostrano il testo i Guanti Scottanti (4) e le Bombe di Spore Perniciose (4). **Ne restano 105** (75 bombe alchemiche in 20 famiglie e 30 altre voci, tra cui le versioni di Carver-cutter, Drake Rifle e Spider Gun), elencate in `weaponNotes.test.ts`: è un cricchetto, ora tra le guardie. I testi di Foundry sono quasi tutti chiavi di lingua senza testo nei dati, quindi vanno scritti a mano dalla descrizione di ciascuna arma, in italiano e in inglese: è un lotto di testi.

### 4. Shadowpiercer

**Correggo quello che avevo scritto:** la scheda le condizioni (nel gioco «Prosciugato 4» e «Infiacchito 4») le dava già a chi la **impugna**. Mancava solo quando la si **porta** senza impugnarla («while carrying or wielding»). Le due regole ora valgono anche trasportate. L'effetto dipende dalla divinità di chi la porta, che la scheda conosce, non dal bersaglio: si applica da solo. La seconda frase (Infiacchito 4 se usi un effetto di oscurità, che cala di 1 al giorno) dipende da un'azione: resta nella descrizione, e la condizione si segna a mano.

### 5. Oggetti generici tenuti in mano

**Il caso come l'avevo descritto non esiste.** Per gli oggetti che non sono armi la scheda non ha uno stato «in mano»: si impugnano solo le armi, e «Indossato» è l'unico stato «in uso» (lo dice anche `grantedConditions.ts`). Un oggetto da tenere in mano, segnato «Indossato», dà i suoi bonus (fissato da un test sulla Lente d'Ingrandimento).

**Il difetto vero era un altro:** oggetti il cui testo chiede solo di **averli con sé** davano il bonus solo se segnati «Indossato». Cercati tra tutti gli oggetti non investiti con regole, qualunque tipo, più quelli con uso «carried»:

| Oggetto | Testo | Vale anche trasportato |
|---|---|---|
| Dreamstone | «As long as you carry» | +2 ai tiri salvezza contro il sonno (spunta) |
| Fortune Cord | «As long as you carry» | +2 a Guadagnare un Reddito (spunta) |
| Nostalgic Pot | «on your person» | +1 contro effetti di emozione (spunta) |
| Redsand Hourglass | «in your possession» | immunità a Paralizzato, Rallentato, Stordito, visibili nelle difese; il +4 è il ritiro di un'attivazione e resta di chi la usa |
| Standard of the Primeval Howl | «When carrying this banner» (stessa frase sul manuale) | +1 a Intimidire e all'iniziativa, e l'aura |
| Lucky Keepsake | uso «carried» | +1 ai tiri salvezza contro la magia, con il talento |

**Decisione del coordinatore (2026-11-27):** lo Standard (lo Stendardo) si tiene in una mano, ma il testo dice «carrying»: resta «trasportato», quindi vale anche nello zaino, perché il testo specifico vince sulla regola generale. **Non applicati:** Pilgrim's Token («in your possession»: spareggio dell'iniziativa, nessun numero) e The Hollow Star (dipende dall'allineamento, che nel Remaster non c'è). Il filtro è in `gearRulesWhereItIs`, usato dai due punti che leggono gli oggetti (regole attive e bonus del ricalcolo). Nello stesso punto: un oggetto concesso inattivo ora non dà più bonus nemmeno nel primo passaggio del ricalcolo.

### Un bonus dei dati che il testo non dà: Sussurratore di Anime

I dati danno a **Whisperer of Souls** un +2 oggetto fisso ad Artigianato e Intrattenere (lo stesso del Glaive dell'Artista). La descrizione completa dell'oggetto non lo ha, e nemmeno il manuale (Treasure Vault Remastered, scheda dell'artefatto: l'unico bonus è il +4 di un'attivazione a una prova di Occultismo). Con il fix si sarebbe acceso: l'ho tolto con un'errata (`fixKnownWeaponRules`), senza toccare il JSON.

### Stati

| Stato | Esito |
|---|---|
| Impugnata | il bonus c'è (con la sua spunta, se ne ha una) |
| Nello zaino, anche con la spunta salvata accesa | non c'è |
| Con tratto `invested`, non investita | nessuna regola: né bonus, né spunte, né righe (punto 6) |
| Regola «in tuo possesso» / «mentre la porti» | vale in mano, indossata, pronta e nello zaino (punto 3) |

**Un buco che il bonus avrebbe reso visibile.** Il pulsante «riponi» del pannello Armi toglie lo stato impugnata. Il pannello Equipaggiamento no: un'arma **presa da un contenitore** conservava il segno del contenitore, restava elencata lì dentro, e spostarla di nuovo con il selettore (o trascinandola) la lasciava impugnata: con il fix il bonus l'avrebbe seguita nello zaino. Ora **mettere in un contenitore toglie lo stato impugnata** (`movedToSection`, usata dal pannello) e **impugnare toglie dal contenitore** (pannello Equipaggiamento, aggiunta e acquisto di un'arma già posseduta). Una scheda salvata con tutti e due i segni resta considerata impugnata, come la mostra il pannello Armi.

## Q. «gp» nel browser delle armi

**Perché la guardia non lo vedeva.** La regola `gp-valuta` c'era, ma `glossarioVietati.test.ts` legge dizionari e testi tradotti. Il pulsante era composto nel componente: `Compra ({price} gp)`.

**Correzione.** Nella finestra delle armi la moneta viene da `currency.*` nel prezzo del dettaglio, nel pulsante, nel suo suggerimento e nell'avviso «fondi insufficienti» (che usava `formatCurrency` senza le unità italiane). L'inglese resta «gp».

L'avviso «fondi insufficienti» scriveva «gp» anche per un'altra strada, che la scansione delle scritte non può vedere: un secondo controllo vieta ai componenti di chiamare `formatCurrency` senza le unità della lingua.

**Guardia allargata:** tutte le scritte composte in componenti e pagine (testo JSX, pezzi fissi dei template, attributi) passano dalle regole del glossario, più una regola per le sigle «sp», «cp», «pp». Salta i rami inglesi delle scelte di lingua e gli attributi che non si leggono (classi, identificatori). **Non vede** le stringhe tra apici dentro il codice (ripieghi come `t('x') || 'Buy'`) né i testi composti nei moduli `.ts`.

La guardia ha trovato **24 scritte**, tutte corrette con chiavi esistenti, quindi senza termini nuovi:
- **moneta (12):** finestra delle armi; artigianato (prezzo della formula, riduzione al giorno, avanzamento del progetto, campo del costo); modali di oggetto personalizzato (2) e scelta del grado di un materiale personalizzato;
- **altro (12):** «Rank» → «Rango» (incantesimo di retaggio, Polimath Esoterico), «HP», «AC» e le sigle delle caratteristiche nel costrutto dell'Inventore, «HP» → «PF» nella pagina «Sfoglia» (stirpi e classi). «AC» non è una regola del glossario: l'ho cambiata perché stava sulla stessa riga.

Nel campo del costo dell'artigianato la chiave diceva «Costo (pm)» («Cost (sp)») e il codice aggiungeva «(gp)». Il valore si inserisce in monete d'oro (il codice lo converte in argento): ora si legge «Costo (mo)».

## Proposte e seguiti

- **Nome, applicato** (approvato dall'utente il 2026-11-27, riferito dal coordinatore): «Bastone dei Regni del Sogno» → **«Bastone delle Terre dei Sogni»** nelle 3 versioni (`equipment.it.json`) e in due delle tre descrizioni di `equipment-combat.it.json`, compreso il nome del luogo («nelle Terre dei Sogni»; la terza era già così). Registrato nel glossario. I report precedenti e quello del QA restano com'erano.
- I seguiti del secondo giro (riga «Twin Venom Strike», Shadowpiercer, oggetti in mano) sono nel terzo giro.
- **Seguito aperto:** i testi delle note di **105 armi** (vedi terzo giro, punto 3).

## Cambia anche oltre P

- Ogni scheda con una delle armi in tabella impugnata ora riceve i bonus al primo ricalcolo.
- La formula sulla runa vale per tutti i lettori delle regole: le **spunte sul tiro** di Soulcutter (anche Eroico) e di Dragonfire Halfbow ora hanno il numero della runa di potenza (provato per Soulcutter). Nessuna riga di attacco o di danno usa quella formula, quindi sui Colpi non compaiono spunte nuove. La usa anche una regola di Draddeth's Edge su una prova che la scheda non gestisce.
- Le fixture di QA risultano invariate: il loro test è verde in `check:delegato` e in `test:guardie`.

## Misure CSS

Nessun CSS toccato.

## Test visti rossi prima del fix

- `src/utils/weaponFlatModifiers.test.ts`: **11 rossi su 15**, tra cui il caso del QA (Sopravvivenza +0 invece di +1) e la guardia sul catalogo con 23 coppie arma e statistica (due sono quelle di Whisperer of Souls, poi tolte con l'errata). Verdi già prima: riga spenta, arma nello zaino, condizione legata all'azione e Whisperer (non arrivava nessun bonus). Il controllo «non è anche una spunta sul tiro» l'ho aggiunto dopo la correzione.
- Spostamento e contenitori: **2 rossi** con `movedToSection` appena estratta (stesso comportamento del pannello di prima): l'arma restava impugnata, e impugnandola restava nel contenitore. I casi su doppio conteggio, Soulcutter (primo giro) e `formatCurrency` sono stati aggiunti dopo il fix e non li ho visti rossi.
- **Secondo giro**, stesso file, tutti scritti prima del codice: **27 rossi su 49**. Punto 1: 1 (Sopravvivenza +2 invece di 0). Punto 2: 3 (le righe c'erano ancora; nessuna spunta da consumare). Punto 3: 10 (Athame 2, le sette armi trasportate, Soulcutter Eroica). Punto 4: 3 (spunta assente). Punto 5: 5. Punto 6: 5. I 22 verdi sono i test del primo giro e i controlli di non regressione. Dopo il codice, tre aspettative erano sbagliate nel test e le ho corrette: l'Arco elenca tra le condizioni anche la creatura giurata; il nome italiano è «Ricordare Conoscenza»; il bastone ora ha, giustamente, la spunta sul sogno. Ho cambiato anche i nomi delle due condizioni delle reazioni: se iniziassero con il nome dell'arma, la spunta non li mostrerebbe.
- Nome del bastone: **4 rossi su 53** prima di cambiare le traduzioni (i tre nomi e il nome vecchio nelle descrizioni).
- **Terzo giro**, tutti scritti prima del codice (con due moduli vuoti, perché fallissero sulle asserzioni): spunte accese **8 rossi su 9** (`armedTickSync.test.ts`; verde il cambio dei soli PF), tra cui la spunta rimasta con il vecchio identificativo dopo un effetto della libreria e quella del Bastone di Guarigione dopo la finestra. Gli altri quattro punti **16 rossi** su 81 test di quattro file: Shadowpiercer 1, «Doppio Colpo Velenoso» 3 (riga e «solo se:», descrizione, righe in attesa), oggetti da portare 6, Guanti Scottanti 5, cricchetto 1. Verde già prima, ed è voluto, la Lente d'Ingrandimento. Lucky Keepsake è rimasta rossa anche dopo il codice per un errore del test (scheda umana per un talento da Leshy), corretto. Le spunte sulle carte delle armi, aggiunte dopo la revisione: **3 rossi su 12**, tra cui la finestra che agganciava la spunta vicina.
- **Test del primo giro riscritti perché è cambiato il requisito:**
  - tolte le tre righe della tabella «+N quando è impugnata, niente nello zaino» per Athame a Spirale (ora vale trasportato), Tagliaincantesimi e Ramo Deviante (non sono più bonus della scheda);
  - tolto il test «CA e tiri salvezza… Tagliaincantesimi, +4» (il +4 fisso non c'è più: il punto 2 controlla che CA e Volontà **non** cambino e che il tiro consumi la spunta);
  - nel caso del bastone, «nessuna spunta» è diventato «nessuna spunta oltre a quella sulle creature del sogno».
- `src/i18n/glossarioVietati.test.ts`, caso nuovo: rosso con 30 segnalazioni alla prima versione; 6 erano falsi positivi (rami inglesi e una classe CSS), tolti correggendo la guardia; rosso con **24** prima di correggere i componenti.

## Verifiche

Terzo giro (i numeri dei giri precedenti sono nella storia del file), in sequenza e a `maxForks=2`:
- **Test pertinenti:** 353 file trovati sui moduli toccati, 351 eseguiti (due sono esclusi dalla configurazione principale): 6860 passati, 14 saltati, nessun rosso. Lanciati prima dell'aggiunta sulle carte delle armi; dopo, i 75 file che usano il deposito delle spunte (1294 test, verdi) e la guardia sui cicli di importazione.
- **check:delegato** `--base origin/lavoro/migliorie-6` (senza `--audit`), sul codice finale: verde, `tsc -b` 0 errori, eslint 0 problemi su 34 file, 28 file di test. La base non è avanzata.
- **test:guardie**, sul codice finale: verde in 121 s: principale 61 file (con il cricchetto delle note), 3677 passati e 11 saltati; audit 9 file, 78 test, fedeltà del caricamento compresa; isolati 2 test.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati.

**Browser** (italiano, scheda di prova poi cancellata):

| Prova | Larghezza | Esito |
|---|---|---|
| P: Bastone impugnato, riga spenta → accesa | 1440 | Sopravvivenza +0 → **+1**; un solo bonus nei dati salvati |
| Q: «Aggiungi arma», dettaglio e pulsante | 1440 | «Prezzo 250 mo», «Compra (250 mo)», nessun «gp» nel testo della pagina |
| Pagina «Sfoglia», stirpi | 1440 | «PF 8», nessun «HP» |

In console, alla lettura finale, nessun errore (i messaggi più vecchi erano già stati scartati dal pannello).

**Browser, secondo giro** (italiano, 1440, scheda di prova poi cancellata):

| Prova | Esito |
|---|---|
| Tagliaincantesimi impugnata: spunta accanto alla CA e nel pannello, nessuna riga | CA 36 → 40 con la spunta (le due caselle si spuntano insieme) |
| Tiro su Volontà con la spunta | CA di nuovo 36, caselle vuote |
| Arco del Giuramento impugnato, riga accesa | Sopravvivenza +0; spunta «+2 Circostanza – Sopravvivenza … Azione: Seguire Tracce»; spunta +1d6 sull'arco |
| Athame a Spirale in un contenitore | Medicina +4 |
| Fasce del Drago indossate e investite | spunta «+4 Oggetto – Atletica … Azione: Afferrare o Azione: Spingere» |
| Fasce dell'Anfisbena indossate: non investite → investite, riga accesa | prima niente; poi riga, «Versatile P» sul Pugno e spunta +1d6 veleno |
| Bastone delle Terre dei Sogni impugnato, riga spenta (prova fatta prima della rinomina) | spunta «Tutte le abilità … Ricordare Conoscenza … Sogno» |

Dopo la prova ho riformulato le due condizioni delle reazioni (si leggevano male dopo «solo se:»).

**Browser, terzo giro** (italiano, scheda di prova poi cancellata; prima dell'aggiunta sulle carte delle armi):

| Prova | Larghezza | Esito |
|---|---|---|
| Shadowpiercer portata senza impugnarla, fedele di Zon-Kuthon | 1440 | «Prosciugato 4 (da Perforaombre)» e «Infiacchito 4» |
| Fasce dell'Anfisbena indossate | 1440 | riga «Fasce alle Mani dell'Anfisbena – Doppio Colpo Velenoso» |
| Pentola Nostalgica non indossata | 1440 | spunta «+1 … Effetto con tratto: Emozione» |
| Guanti Scottanti indossati | 1440 e 375 | spunta su Atletica con il testo della nota e la condizione riformulata di Tagliaincantesimi accanto; a 375 va a capo, nessuno scorrimento orizzontale |
| Spunta della CA di Tagliaincantesimi accesa, poi «Riponi» dal pannello Armi | 1440 | CA 40 → 36, casella sparita, nessuna spunta accesa |

## Checklist

1. **Test rosso prima del fix:** sì per i punti del secondo e del terzo giro; nel primo giro salvo i controlli dichiarati sopra.
2. **Stringhe in entrambe le lingue:** nel secondo giro due chiavi nuove in `it.ts` ed `en.ts` (le condizioni delle due reazioni) e `crafting.targetValue`. Nel terzo la nota dei Guanti Scottanti, scritta in italiano e in inglese in `weaponNotes.ts` (come le altre note sull'esito), e il nome dell'interruttore delle fasce nelle due lingue.
3. **Nomi inglesi nell'interfaccia italiana:** corrette le 24 scritte trovate dalla guardia; restano possibili le stringhe che la guardia non vede. La riga «Twin Venom Strike» è tradotta.
4. **Slug e `_id`:** armi e oggetti si riconoscono per `id` della voce in inventario; le errata per nome inglese, come quelle che c'erano.
5. **Livello:** non applicabile (oggetti).
6. **Righe inerti nel pannello:** tolte le due righe di Tagliaincantesimi e Ramo Deviante (ora sono spunte). Senza investitura o senza avere la cosa dove la regola vale, righe e spunte non compaiono. La nota dei Guanti Scottanti è una spunta senza bonus tra le spunte sul tiro, come quelle del Lottatore: accesa, mette il testo nel tiro; non è una riga solo informativa.
7. **Dati calcolati nell'inventario:** nessuno salvato; la potenza si legge dalle rune della voce. Le spunte accese restano solo in memoria.
8. **Desktop e mobile:** ricalcolo, spunte, pannello e riallineamento sono gli stessi (l'hook è sulla pagina della scheda); nel browser 1440, più a 375 il pannello con la nota.
9. **Doppia applicazione:** una sola voce per arma e statistica; provati il secondo ricalcolo, due armi con lo stesso tipo di bonus, due copie della stessa arma e l'assenza di una spunta sul tiro per lo stesso bonus; le regole «da portare» si danno una volta anche con due copie. La spunta di Tagliaincantesimi compare accanto alla CA e nel pannello: è la stessa (spuntandone una si spunta l'altra, il +4 si conta una volta). Il riallineamento non lascia due spunte con lo stesso identificativo.
10. **Il report dice quello che fa il codice:** sì. Nel secondo giro avevo scritto due cose sbagliate, corrette nel terzo: Shadowpiercer e gli oggetti in mano.
11. **Regola dal manuale:** nel primo giro la descrizione del bastone e Treasure Vault Remastered per Whisperer of Souls. Poi le descrizioni complete dei JSON delle armi toccate (Arco, Tagliaincantesimi, Ramo Deviante, Athame, i tre bastoni, fasce, Soulcutter, Fiendbreaker, Whispering Staff, Wintershot, Shadowpiercer, i quattro Guanti Scottanti, i sei oggetti da portare) e, per le altre della ricerca su «carry»/«possession», le frasi dei bonus e le regole. Sul manuale ho controllato la frase dello Standard.
12. **Advisor:** nel primo giro dopo il primo commit (spostamento nello zaino, doppio conteggio, CA e tiro salvezza, `formatCurrency`). Nel secondo prima del codice e a commit fatto. Nel terzo prima del codice (posizione negli identificativi, Shadowpiercer da non lasciare come seguito, il difetto vero degli oggetti in mano, ambito delle note) e a commit fatto: ha trovato le **spunte sulle carte delle armi**, che non avevo coperto.
13. **Estensione ad altri oggetti:** guardia su tutto il catalogo delle armi; ricerca sulle descrizioni di armi e oggetti per le frasi di trasporto; cricchetto su tutte le armi con una nota; il riallineamento vale per ogni spunta.
14. **Test di tutta l'area:** vedi «Verifiche».
15. **Tutte le strade dello stesso dato:** ricalcolo (bonus), regole attive (pannello, righe e spunte; le leggono anche resistenze, immunità, condizioni concesse e Colpi), caricamento (errata), deposito delle spunte (scheda, carte delle armi, finestre).
16. **Collisioni e doppioni:** vedi il punto 9.

## Non verificato

- Telefono vero; interfaccia inglese nel browser; a 375 ho guardato solo il pannello delle spunte.
- Nel browser non ho visto: una spunta **che resta** dopo uno spostamento dell'elenco; le spunte sulle carte delle armi dopo la loro correzione; quelle della finestra di un incantesimo; le immunità della Redsand Hourglass; la descrizione di un tiro con la nota dei Guanti Scottanti. Sono coperti dai test, non dal collegamento a schermo.
- Non ho impugnato Ramo Deviante né messo Mageslayer da indossata; delle armi del punto 3 del secondo giro ho provato solo l'Athame.
- Lo spostamento nel contenitore nel browser: è provata la funzione che il pannello usa, non il trascinamento né il selettore. L'investitura non l'ho cliccata (stato scritto nella scheda di prova).
- Con la progressione ai bonus automatici (ABP) le formule leggono comunque la runa dell'arma: non provato.
- Gli avvisi corretti di artigianato, modali e Inventore non li ho aperti nel browser.

## Da ricontrollare nel browser

- A 1440 e 375: accendere una spunta di un oggetto (accanto alla CA, nel pannello, su una carta d'arma), poi riporlo: sparisce e il tiro seguente non la somma. Accenderne una, poi attivare un effetto dalla libreria: resta spuntata. Aprire un'altra scheda: nessuna accesa.
- A 1440: incantesimo di cura con un Bastone di Guarigione: accendere la spunta, chiudere la finestra, riaprirla: è spenta.
- A 1440: Guanti Scottanti investiti: tiro di Atletica con la spunta, il testo è nella descrizione del tiro. Shadowpiercer con Zon-Kuthon nello zaino e con un'altra divinità. Redsand Hourglass nello zaino: immunità nelle difese. Standard e Pentola Nostalgica nello zaino.
- A 1440 e 375: «Bastone delle Terre dei Sogni» (nome nuovo, anche nella descrizione) impugnato, riga spenta e accesa (Sopravvivenza +1 solo accesa); in un tiro di abilità la spunta sul sogno; poi nello zaino (valore di partenza, nessuna spunta).
- A 1440 e 375: Tagliaincantesimi impugnata: nessuna riga; spunta accanto alla CA e sui tiri salvezza; un tiro salvezza con la spunta somma 4 e la toglie; con la sola CA la spunta si toglie a mano. Ramo Deviante: spunta alla CA.
- A 1440: Arco del Giuramento impugnato con la riga accesa: Sopravvivenza invariata, spunta nel tiro di Sopravvivenza, d6 sull'arco.
- A 1440: Athame a Spirale impugnato, poi nello zaino dal pannello Equipaggiamento: Medicina resta +4.
- A 1440: Fasce del Drago e dell'Anfisbena indossate: non investite niente; investite le spunte, la riga del veleno e «Versatile P» sul Pugno. Un'arma Eroica impugnata: spunte solo dopo l'investitura.
- A 1440: Piccone dei Titani impugnato (Atletica +3), poi solo «indossato» (niente).
- A 375: «Aggiungi arma», dettaglio, «Compra» e avviso con fondi insufficienti.
- A 1440: pannello artigianato con una formula e un progetto; modale oggetto personalizzato; scheda del costrutto dell'Inventore; «Sfoglia» classi.
