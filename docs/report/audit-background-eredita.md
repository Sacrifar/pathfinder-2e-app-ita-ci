# Audit «background ed eredità»

Branch `claude/audit-background-eredita` da `origin/lavoro/migliorie-6`. Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Nessun codice dell'app è stato corretto.

## Esito
L'audit trova **25 difetti (per causa): 4 alti, 14 medi, 7 bassi**, per 354 casi. Altre 43 righe (47 casi) sono eccezioni volute, ognuna col motivo. È un cricchetto in due direzioni, sulle righe e sul **numero di casi** di ogni riga.

**Il più grave, nuovo (BE-27):** un bonus **sempre attivo** di un background o di un'eredità a iniziativa o tiri salvezza non arriva ai numeri. Nei dati i `FlatModifier` senza condizione di background ed eredità sono 10: 6 sulla Velocità (li applica il passo della Velocità, funzionano), 1 su una CD difensiva (eccezione), e **i 3 rimasti si perdono tutti**. Iniziativa di Salvato dall'Orologeria (+2) e dell'Umano Addestrato in Battaglia (+1), Riflessi del Centauro Andatura da Pony (+1). Provato sulla scheda (Mago di 1°: numeri identici con e senza) e nel codice: in `recalcModifiers.ts`, `processFeatFlatModifiers`, il ciclo principale prende solo i talenti (`source.kind !== 'feat'` → salta), e il secondo ciclo prende i background solo se la regola ha una condizione.

**Ritratto la prima consegna interna** (commit `1a0239009`: «24 difetti, 374 rilievi, 880 s, 4 test su 4 verdi») e il giro successivo. La fotografia degli stati col Mago cambiava da sola: il libro degli incantesimi scrive l'ora di aggiunta (`dateAdded`) quando si sceglie la scuola. In quegli stati **qualunque regola sembrava avere effetto**. BE-27, BE-28, BE-29 e altre righe erano nascoste, e due righe dell'Androide guerriero che avevo dato per risolte «con lo stato Mago» non erano state provate. Corretto (le date non entrano nella foto) e la controprova ora prova ogni tipo di scheda: senza la correzione diventa rossa (`Acolyte 20 mago umano/scheda`, visto).

## Due modalità, due file
La struttura è in `backgroundHeritageSuite.ts`; `backgroundHeritage.audit.test.ts` e `backgroundHeritageParte2.audit.test.ts` ne eseguono metà ciascuno, in parallelo. Un elenco di noti solo.

| | Normale (`audit:effects`) | Completa (`AUDIT_FULL=1`, a mano) |
|---|---|---|
| Voci con tutti i controlli | 76 (43 eredità, 33 background) | 904 (357 eredità, 547 background) |
| Nome e descrizione italiana | tutte le 904 | tutte le 904 |
| Regole provate una per una | 234 | 937 |
| Stati della scheda | 396 | 2.085 |
| Coppie sull'ordine di scelta | 4 | 205 |
| Righe trovate / casi | 114 / 118 | 397 / 401 (tutto l'elenco dei noti) |
| Difetti visti (su 25) | **tutti e 25, almeno una riga ciascuno** | tutti, con tutte le righe |
| Durata, 2 processi (codice consegnato) | 155 s con 1 test altrui all'avvio e 0 alla fine; **131 s a PC scarico** (misurata prima delle proiezioni) | **421 s** (782 s di CPU) con 1 test altrui, senza l'elenco `soloScheda` |

Le righe sono contate unendo i due file: tre rilievi su nome e descrizione compaiono in entrambi in modalità normale.

Comando del giro completo (servono **entrambi** i file, il filtro per nome li prende tutti e due):

```
AUDIT_FULL=1 npx vitest run --config vitest.audit.config.ts backgroundHeritage
```

**Il campione normale** (`backgroundHeritageSample.ts`, deterministico: dipende da dati ed elenco dei noti):
- una voce per ogni riga di difetto o di eccezione dei noti (33);
- una per ogni **forma di regola** non ancora coperta, per background ed eredità (24);
- una per ogni **forma di scelta** (16);
- 3 dei background che fanno scegliere solo l'abilità.

**Deviazione dalla richiesta «tutte le eredità o i background che hanno scelte»:** restano fuori **17 gemelle** (stesse forme di regola, stesse caselle e stesso numero di opzioni di una voce presente: per esempio cinque dei sei background di Season of Ghosts) e gli altri background a sola scelta dell'abilità (40 in tutto dai file dati, meno quelli già nel campione). Con tutte le voci il tempo era 435 s in un file solo.

**Righe che il campione vede:** in normale il cricchetto giudica solo le voci eseguite (per una coppia: il background nel file e l'eredità nel campione) e, nel primo file, nome e descrizione di tutte le voci. Un controllo in entrambe le modalità segnala le righe note di voci che non esistono più.

## Il cricchetto sui casi
`KNOWN_CASES` dà il numero di casi di una riga, confrontato con `!==`; una riga che non c'è ha **un** caso. Un caso è uno stato della scheda, una casella, un'opzione, una regola, una frase, un'occorrenza o un talento che differisce. Quasi ogni chiave vale già un solo caso (un caso nuovo in un'altra voce è una chiave nuova, quindi rosso): oggi superano 1 solo tre righe, le descrizioni con più «the». **Prova sui dati veri:** aggiunto un «the» alla descrizione italiana di Nuovo Arrivato → `background:newcomer:italiano:descrizione-con-inglese:the: 2 casi, noti 1`, rosso; descrizione ripristinata. Ci sono anche le prove con dati finti (un caso in più, uno in meno, due rilievi con la stessa chiave, un numero rimasto senza riga).

## Cosa controlla
**Dati:** tutte le 357 eredità (versatili comprese) e i 547 background caricati, 937 regole.

**Come costruisce la scheda:** con le funzioni dell'interfaccia (`applyBackgroundSelection`, la logica di scelta dell'eredità, le caselle di `getFeaturePlanChoices` con le etichette italiane e il loro salvataggio). I dati vengono ricaricati **dopo** le traduzioni, come fa l'app: senza questo passo ogni background risulta in inglese.

**Cosa guarda:** i campi **visibili** della scheda (sotto), numeri (abilità, CA, tiri salvezza, Percezione, iniziativa, taglia, danno persistente, limiti di Ingombro), elenco delle Azioni, stirpi per cui il PG conta, offerte agli alleati, lingue automatiche e posti lingua, caselle di scelta, modificatori opzionali, pannello situazionale, Colpi.

### La sezione «scheda» (corretta dopo la revisione di #341)
Prima era la fotografia di **tutto** il personaggio salvato: bastava che cambiasse un registro interno perché la regola risultasse «con effetto», senza niente a schermo. Ora conta solo (`visibleSheet` in `backgroundHeritageLib.ts`):
- i campi di `VISIBLE_FIELDS`: caratteristiche e aumenti, Punti Ferita, Punti Eroe, abilità, salvezze, Percezione, CA, competenze nelle armature, CD di classe, Velocità (anche condizionate), sensi, lingue, resistenze, immunità, debolezze, guarigione rapida e rigenerazione, statistiche generali, incantesimi, equipaggiamento, scudo, monete, condizioni, compagni, risorse;
- di ogni talento: talento, livello, casella e scelte (`grantedBy` e `choiceMap` no);
- i quattro gradi della **barra delle competenze nelle armi** (`WeaponsPanel`).

**Dentro cinque di quei campi si conta solo ciò che una schermata legge** (`SHOWN_OF`, seconda revisione di #341):

| Campo | Cosa si confronta | Cosa resta fuori |
|---|---|---|
| equipaggiamento | id, nome, quantità, indossato, impugnato, investito, rune, contenitore, **l'etichetta** «Concesso da …» (`GrantedItemBadge`) e il segno «inattivo» | la chiave `grantedBy` (si vede solo la fonte che l'etichetta ne ricava), `releasedFromSlot`, `baseRunesApplied`, `temporaryOf` e il resto |
| incantesimi | tradizione, tipo, caratteristica, competenza, slot (anche riservati), noti, preparati, innalzati, firma, di focalizzazione, riserva (attuali e massimo), rituali, le voci d'archetipo e dell'Animista; di ogni innato incantesimo, usi, tradizione, rango, caratteristica, copia da oggetto, e la fonte solo dove è scritta (copie da oggetto, riga delle statistiche con caratteristica diversa da Carisma) | i registri di cosa è stato aggiunto (`grantedSpells`, `itemGrantedSpells`, `archetypeFocusSpells`, `devotionFocusSpells`, `customFocusSpells`), gli slot messi da parte (`dormant…`), `lastPreparedSlots`, `archetypeBaseline`, `builtForClassId` |
| CA | competenza, bonus di oggetto, limite di Destrezza (pannello Difese) | `base` e `acBonus`: entrano solo nel valore della CA, misurato nei «numeri» |
| compagni | id, nome, tipo, dati, note | nient'altro: nessuna fonte di questo audit li scrive |
| `generalStats` | **intero**: tutti e sette i valori hanno un lettore | niente |

Lettori di `generalStats`: morte a Morente (`ActiveConditions`); CD di recupero, con e senza il valore di Morente (`ActiveConditions` tramite `getRecoveryCheckDC`); moltiplicatore e aggiunta delle cure del riposo (`RestModal`); limite di investitura (`GearPanel`); guarigione negativa (testata dei Punti Ferita e scheda mobile).

Restano fuori `unassignedLanguageSlots` (nessuna schermata lo legge: i posti che il giocatore vede li conta `getLanguageChoices` dalle regole, ed è in un'altra sezione), `grantedItemLedger`, `encumberedByBulk`, il resto di `weaponProficiencies` (i gradi per gruppo o arma si vedono nei Colpi), `buffs` (il loro effetto si misura in numeri e Colpi), `manualSkillTraining`, gli identificativi delle scelte. La scelta è stata fatta campo per campo da chi li legge in componenti e pagine, anche attraverso una funzione.

**Colpi:** per i tipi di regola che l'app non legge dal vivo per i Colpi la sezione si salta, per velocità. Ora, prima di dire «senza effetto» di una regola che **scrive qualcosa** nel personaggio, i Colpi si leggono comunque (prima bastava la foto intera, ora no).

**Cosa è uscito.** Il primo giro con i soli campi visibili ha dato 4 righe nuove, e **tutte e 4 erano superfici che la foto non guardava**, non difetti: tre «una lingua in più» (Halfling Nomade, Automa Appena Coniato, Recuperatore Isgeri: i posti si vedono nel piano e nel selettore delle lingue, aggiunti alla foto) e il grado marziale dell'Androide guerriero (si vede nei Colpi e nella barra delle competenze). Dopo le due correzioni il giro completo dà **le stesse 397 righe e 401 casi** di prima: nessuna regola vera dei background e delle eredità scrive solo campi interni al posto di un effetto, quindi `KNOWN_BUGS`, `EXCEPTIONS` e `KNOWN_CASES` **non cambiano**. Ogni rilievo `regola` e `opzione-senza-effetto` porta ora nel grezzo (`info`) cosa scrive («scrive solo: …» oppure «non scrive niente»).

**Regole viste SOLO da «scheda»: l'elenco è facoltativo.** Con `BH_SOLO_SCHEDA=1` il grezzo contiene `soloScheda` (stato e percorsi dei campi cambiati sull'intero personaggio). Per farlo ogni altra superficie viene provata prima, in tutti gli stati: stessi rilievi, più tempo. Senza la variabile il giro completo è veloce.

**Quando lanciarla:** dopo aver cambiato cosa confronta la fotografia della scheda (`VISIBLE_FIELDS`, `visibleSheet`, `SHOWN_OF`) o le altre superfici, e poi leggere l'elenco:

```
AUDIT_FULL=1 BH_SOLO_SCHEDA=1 npx vitest run --config vitest.audit.config.ts backgroundHeritage
```

Funziona anche su poche voci (`BH_ONLY="nome|altro nome"`, tutte nel primo file).

**L'elenco intero qui sotto è di PRIMA delle proiezioni dei cinque campi** e non è stato rigenerato: **222 regole, 23 gruppi di percorsi**, letti per gruppo. Il giro completo dopo le proiezioni dà le stesse righe, quindi nessuna di quelle regole ha smesso di avere un effetto. **Dopo le proiezioni ho riletto una per una le 16 regole che passano dai campi proiettati** (6 di equipaggiamento, 10 di `generalStats`; da incantesimi, compagni e CA non passa nessuna regola vista solo da «scheda»), con il valore che il giocatore legge con e senza la regola: 6 aggiungono una voce all'inventario con «Concesso da …»; 4 «Diehard» portano la morte da Morente 4 a 5; Tenacia (2) e Nove Vite (1) portano la CD di recupero da 11 a 10; 2 accendono la guarigione negativa; l'Halfling delle Colline aggiunge 20 alle cure del riposo (al 20°).

Gruppi dell'elenco intero, ognuno con almeno un campo che il giocatore vede:

| Percorsi (regole) | Dove si vede |
|---|---|
| talenti (68), talenti + gradi di Sicurezza (8 + 1), talenti + Morente / CD di recupero / Punti Ferita / Velocità (4 + 2 + 1) | elenco talenti; Sicurezza nella scheda mobile; condizioni (morte e CD di recupero) |
| resistenze (37), debolezze (1 + 1: nel secondo, il Fantoccio Tsukumogami nello stato «stoffa», cambiano solo fonte e identificativo perché è la debolezza che la stirpe ha già, e la riga mostra la fonte; con «metallo» o «ceramica» cambia il tipo, visto sulla scheda) | pannello Difese |
| sensi (21 + 14 + 14) | sensi della scheda |
| Velocità: nuoto (15), terra (9), scalata (2) | Velocità |
| Punti Ferita (13) | Punti Ferita |
| equipaggiamento (4 + 1 + 1) | inventario |
| `generalStats`: guarigione negativa (2), cure del riposo (1), CD di recupero senza Morente (1) | testata dei Punti Ferita, finestra del riposo, condizioni |
| competenze nelle armi (1) | barra delle competenze (Androide guerriero, grado marziale) |

Il campione normale non cambia (dipende dai dati e dai noti, rimasti uguali).

**Stati per ogni voce:** nessuna scelta; ogni abilità del background; prime scelte; ogni opzione di ogni casella della voce, comprese quelle che si aprono dopo una scelta (le caselle indipendenti non si incrociano); delle caselle di ciò che la voce concede, **un campione di 4 opzioni**; gli stessi stati con le spunte accese, dove ce n'è una da accendere; solo quando una regola lo richiede: livello 1 (Guerriero e Mago), mani libere, Mago (poche competenze), Elfo (visione crepuscolare già dalla stirpe), l'arma nominata dalla regola (Spada da duello Aldori), l'effetto della libreria che la regola alza (Distogli lo Sguardo). Scheda base: Guerriero di 20° con spada lunga, arco corto, cotta di maglia e scudo.

| # | Controllo | Come |
|---|---|---|
| 1 | Ogni regola ha un effetto osservabile | si toglie **una regola alla volta** e deve cambiare qualcosa in almeno uno stato |
| 2 | Ogni scelta ha la casella e ogni opzione arriva | casella presente; per le opzioni che qualche regola legge, la scheda cambia; ogni eredità è offerta dal selettore della sua stirpe |
| 3 | Concessi una volta sola e al livello giusto | conteggio dei talenti attesi dai dati; al livello 1; ricalcolo stabile; talento già posseduto (e resta togliendo la voce); i due ordini di scelta; abilità addestrate; Conoscenze, comprese quelle nominate nel testo inglese |
| 4 | Italiano | nome, descrizione (parole inglesi), etichette, domande e voci delle caselle, Conoscenze, nome della fonte nei modificatori |
| 5 | Prima della scelta non agisce niente | le regole che aspettano una scelta della voce, tolte, non devono cambiare nulla; nessuna casella annidata già aperta |

Per il talento già posseduto vale la nozione dell'app (`isRepeatableFeat`, decisione «M» di fix-qa-e1-4): un talento ripetibile tiene una copia per fonte, uno non ripetibile non si raddoppia mai.

**Quattro controprove dentro l'audit.** La quarta: una «regola» che cambia **solo** la chiave `grantedBy` di un oggetto concesso, con la stessa etichetta, risulta senza effetto. La chiave è `tipo:id` e un talento si può nominare con lo slug o con il suo `_id`: chiave diversa, stesso nome a schermo (il test verifica che le chiavi differiscano, che l'etichetta sia la stessa e che l'unica differenza sul personaggio intero sia `equipment[].grantedBy`). Nessuna regola dei dati può fare solo questo, quindi la chiave la scrive lo scenario secondo che la regola finta ci sia o no, con la stessa ablazione e le stesse superfici. **Una chiave che cambia l'etichetta invece si vede**, perché «Concesso da …» è a schermo: anche questo è nella prova, con l'oggetto non più concesso, `releasedFromSlot` e `baseRunesApplied` che non si vedono, i registri degli incantesimi che non si vedono e un uso speso di un innato che si vede. Tolta la proiezione dell'equipaggiamento il test è rosso sul confronto delle due fotografie con la sola chiave diversa; tolta quella degli incantesimi è rosso sul registro (visti). *Una prima versione di questa prova, nel commit `017577ab0`, non cambiava affatto la chiave (la sostituzione cercava un `|` che la chiave non ha) e passava solo per gli altri due campi.* Le altre tre: lo stesso stato rifatto dà la stessa fotografia, e una regola finta che nessuno legge risulta senza effetto, per ogni tipo di scheda (Guerriero e Mago, 1° e 20°, mani libere, Elfo). La terza: una regola finta che cambia **solo un campo interno** risulta senza effetto (un grado in un gruppo di armi che nessuna arma di prova ha: il ricalcolo scrive `weaponProficiencies[]`, la foto intera cambia, la scheda visibile e i Colpi no); con la vecchia foto è rossa (`expected 'senza-scelte/scheda' to be undefined`, visto). Le prime due hanno trovato due errori dell'audit che rendevano vuoto il controllo (1): la posizione della regola dentro gli identificativi delle righe, e l'ora nel libro del Mago.

**Eccezioni per forma di regola** (in `backgroundHeritageChecks.ts`, col motivo): luce del token e note, etichette interne e testo aggiunto alle descrizioni (`ruleCoverage.json`), tratti della creatura, segno «eredità versatile», CD difensive (decisione dell'utente: le vede il GM), opzioni di regola che nessun'altra regola della voce legge, liste di talenti chieste dal selettore dell'eredità, pugno d6 dato per nome (`fistStrike.ts`). Le regole dei background che il caricatore trasforma in campi propri si verificano in (2) e (3). Le eccezioni per singolo caso sono in `EXCEPTIONS` del file dei noti; nuove rispetto alla prima consegna: i «the» dentro nomi propri e titoli (letti uno per uno), la Velocità 20 di due Animali risvegliati (la stirpe la dà già: visto sulla scheda), le armi semplici dell'Androide guerriero (ogni classe è già addestrata), il trucchetto di Nato dagli Elementi (casella del registro innato, vista sulla scheda).

## Difetti trovati
I casi uno per uno sono in `backgroundHeritage.known.ts`.

### Alti
| ID | Difetto | Casi |
|---|---|---|
| BE-27 | Bonus sempre attivi di background ed eredità mai applicati: iniziativa e Riflessi (vedi sopra) | 3 |
| BE-01 | **Nobile di Brevic**: l'abilità del casato non viene mai addestrata; la Conoscenza è sempre «Architecture», già prima di scegliere il casato, e le altre cinque non si possono avere | 11 |
| BE-02 | **The Hunted**: il dato ha `rulesselections` tutto minuscolo; il talento scelto non arriva mai | 6 |
| BE-03 | **Child of Notoriety**: con Intimidazione la Conoscenza resta Genealogy invece di Underworld (caso noto) | 1 |

### Medi
| ID | Difetto | Casi |
|---|---|---|
| BE-04 | Il testo fa scegliere tra più Conoscenze e l'app non apre la casella: nessuna si può avere | 26 |
| BE-06 | Background ed eredità con lo stesso talento non ripetibile: scegliendo **prima il background** resta una copia in più (143 coppie 2→1, 9 coppie 3→2 col Nano dell'Incudine) | 152 |
| BE-07 | Talento non ripetibile duplicato se il giocatore lo aveva già | 40 |
| BE-08 | **Season of Ghosts**: prima di scegliere la variante la scheda dà già il talento del ramo «Nessuna modifica» | 6 |
| BE-10 | Sarangay della Luna Calante: l'abilità scelta viene salvata ma non addestrata | 4 |
| BE-11 | Studente di Tiro con l'Arco: la scelta dell'arma non ha casella, quindi neanche competenza e specializzazione critica | 4 |
| BE-12 | Mutaforma bestiale: le fauci in forma ibrida e i tratti di Change Shape non arrivano | 3 |
| BE-13 | Anadi Intrappolatrice: le zanne non ricevono Afferrare e Sbilanciare | 2 |
| BE-14 | Animali risvegliati: l'«Animal Attack» concesso dall'eredità non arriva | 4 |
| BE-15 | **Azioni concesse da un background** assenti dalle Azioni della scheda, Doni Stagionali compresi: `getCharacterActions` aggiunge quelle di talenti, stirpe ed eredità, non del background | 41 |
| BE-16 | Azioni concesse dalle eredità Surki assenti dalle Azioni | 4 |
| BE-24 | Umano Custode (BB): le scelte «armatura» e «Tempra» non cambiano niente | 4 |
| BE-28 | **Azarketi senza velocità di nuoto**: la capacità di stirpe «Swim» è una `BaseSpeed` e `activeRules.ts` dalle capacità di stirpe legge solo resistenze, debolezze, immunità e guarigione rapida. Manca quindi anche la velocità ridotta dell'Azarketi Respiro di Nebbia. **La causa è della stirpe, fuori dalla zona di questo audit** | 1 |
| BE-29 | Marchiato dalla Maledizione: manca la spunta «sono maledetto»; il −2 al posto del +2 non si può avere | 2 |

### Bassi
| ID | Difetto | Casi |
|---|---|---|
| BE-05 | Il testo offre «X Lore **o** una Conoscenza a tua scelta» e l'app fissa X senza casella | 13 |
| BE-17 | Surki: le evoluzioni aggiunte dall'eredità, e l'azione che le aspetta, non si vedono (non provato col talento di evoluzione) | 10 |
| BE-18 | Nano Cuore Elementale: il tipo di danno scelto non cambia niente a schermo | 5 |
| BE-19 | Animale Nuotatore: aria trattenuta e penalità acquatica da sopprimere non lette | 2 |
| BE-21 | «Persona Trait» delle campagne non offerto | 8 |
| BE-23 | Un modificatore opzionale ha il nome della fonte in inglese (Il Ritornato) | 1 |
| BE-26 | **Da verificare:** Lucertoloide Makari, il trucchetto innato dovrebbe perdere il tratto Manipolazione; l'audit non fotografa le righe degli incantesimi | 1 |

I numeri BE-09, BE-20, BE-22 e BE-25 sono stati tolti: erano limiti dell'audit o casi voluti (BE-09: Velocità nascosta dalla penalità dell'armatura, o già data dalla stirpe; BE-22: «the» in nomi propri e titoli).

### Quanto sono provati
- **Provati sulla scheda con una sonda:** BE-01, BE-06 (conteggio delle copie), BE-08, BE-10, BE-24, BE-27, BE-28, BE-29.
- **Dal codice o dal dato:** BE-02 (dato), BE-15 (codice), BE-27 (anche codice), BE-28 (anche codice).
- **Dal testo di un campione:** BE-03, BE-04, BE-05.
- **Dall'audit più la lettura della regola nel dato, senza una prova a parte:** gli altri.

## Prove che l'audit diventa rosso
Ogni prova è una modifica temporanea, poi il ripristino; `git diff` fuori da `src/audit` e dai documenti è vuoto.

**Sul percorso consegnato** (modalità normale, due file, campione e filtro del cricchetto attuali), un solo giro con due guasti insieme:

| Guasto | Esito |
|---|---|
| **B131** reintrodotto: tolta la traduzione di «Cavern Elf» (voce **fuori** dal campione) | primo file rosso, difetti nuovi: `heritage:cavern-elf:italiano:nome-mancante` |
| riga finta tra i noti: `background:brevic-noble:regola:Finta` | primo file rosso, non più trovati: la riga finta; secondo file verde |

**Prove per controllo.** Le prime sei righe sono state fatte sulla **prima versione** dell'audit, in un file solo con `BH_ONLY`, e **non sono state ripetute** sulla versione consegnata, che nel frattempo ha cambiato la fotografia (date, Ingombro), aggiunto stati (arma nominata, effetto della libreria, livello 1) e tolto stati doppi. Le ultime due sono sulla versione attuale.

| Controllo | Guasto reintrodotto | Rosso con |
|---|---|---|
| 4 | **B131** (retaggi senza nome italiano): tolta la traduzione di «Cavern Elf» | `cavern-elf:italiano:nome-mancante` |
| 1 | i sensi delle eredità non vengono più letti | `cavern-elf:regola:Sense(darkvision)` |
| 2 | tolte le caselle di scelta dei background | `magical-experiment:regola:…` (7 righe e oltre) |
| 3 | le concessioni delle eredità non arrivano | `ambitious-human:concesso:volte-0:fleet`, `assente-al-livello-1` |
| 5 | una concessione che aspetta il casato vale anche senza | `brevic-noble:senza-scelta:GrantItem(Specialty Crafting)` |
| 2 | difetto A del primo QA E1 (Animale Risvegliato senza eredità, non è nel registro) | `running-animal:scelta:eredita-non-offerta` |
| casi | un «the» in più in una descrizione con una riga nota | `newcomer:italiano:descrizione-con-inglese:the: 2 casi, noti 1` |
| controprova | foto che tiene l'ora | `Acolyte 20 mago umano/scheda` |
| controprova (versione consegnata) | «scheda» torna la foto di tutto il personaggio | `expected 'senza-scelte/scheda' to be undefined` sulla regola finta solo interna |
| controprova (versione consegnata) | l'equipaggiamento confrontato per intero (rosso con la sola chiave diversa); a parte, gli incantesimi per intero (rosso sul registro) | rosso il test «solo grantedBy» |

Le due righe sul percorso consegnato (B131 e riga finta) sono precedenti alla correzione della sezione «scheda»; campione, divisione in due e filtro del cricchetto non sono cambiati da allora.

Una prova fallita, da sapere: una voce concessa **due volte nello stesso punto** del codice non diventa rossa, perché un passaggio successivo del ricalcolo la toglie (a schermo non c'è doppione).

## Quali bug avrebbe visto
Dal registro: **B131** (230 retaggi senza nome italiano, provato), **B154** (nomi di retaggi in inglese: stesso controllo), **B708** (Conoscenze in inglese nel background Guardia: controllo sulle Conoscenze, non reintrodotto). **B160** solo in parte (vede le parole inglesi in una descrizione, non una descrizione superata). **B111** (trucchetto scelto solo nel testo) **no**: l'audit parte dalle regole e dalle Conoscenze del testo, non da ogni «choose».

Difetti dei QA del lotto E1 (non numerati nel registro): eredità non offerte dell'Animale Risvegliato (provato), chiavi `PF2E.` nelle opzioni, seconda scelta di Season of Ghosts irraggiungibile, talento concesso perso con un'altra fonte dello stesso talento (qui: i due ordini), nome della fonte in inglese nei modificatori, Conoscenze in inglese. Di questi, solo il primo è stato reintrodotto.

## Limiti e non verificato
- Non guarda lo **schermo**: usa le funzioni che i componenti chiamano. Testi composti dentro un componente, impaginazione e ricaricamento della pagina restano ai QA.
- Non fotografa le **righe degli incantesimi** (BE-26) né le finestre delle classi. Un effetto che vive solo in una superficie non fotografata risulta «senza effetto»: è già successo (Ingombro, arma nominata, effetto della libreria, posti lingua, barra delle competenze nelle armi), e va controllato prima di correggere un difetto trovato solo da (1).
- Un grado per un **gruppo** di armi, o per un'arma che la scheda di prova non impugna, risulta «senza effetto»: se i dati ne aggiungono uno, la riga nuova è un limite della scheda di prova, non un difetto.
- All'inverso, gli altri campi di `VISIBLE_FIELDS` (oltre ai cinque proiettati e ai talenti) contano **per intero**, per esempio l'identificativo interno di una resistenza: se una regola vi cambia solo un sottocampo che nessuno mostra, passa per «con effetto». L'elenco `soloScheda` serve a controllarlo.
- Le proiezioni dicono cosa leggono le schermate **oggi** (lette nel codice, non nel browser): se una schermata comincia a mostrare un sottocampo escluso, va aggiunto a `SHOWN_OF`. L'errore in questo senso produce una riga nuova da leggere.
- **(3)** conta come attesi i talenti sempre concessi, quelli dell'opzione scelta e quelli dell'abilità del background; quelli concessi solo sotto una condizione scritta nella regola sono controllati da (1) e (2), non contati.
- **Caselle di ciò che la voce concede:** 4 opzioni ciascuna. Negli stati col Mago vengono riempite anche le caselle di classe del Mago.
- **(4)** cerca in italiano solo un breve elenco di parole inglesi sicure (the, you, your, with, their, gain, from, when, feet, foot).
- **«Talento già posseduto»:** se al posto del doppione l'app debba offrire un altro talento è una questione di regole non risolta qui.
- Una classe e una stirpe per voce (più le varianti dette).
- Il manuale non è stato aperto: le regole vengono dalle descrizioni nei JSON.
- Nessun browser, nessuna suite completa, niente build; `npm run audit:effects` per intero non lanciato (solo i due file di questo audit).

## Durata
| Misura (2 processi, i due file di questo audit) | Altri processi pesanti sul PC | Orologio |
|---|---|---|
| Normale, prima della divisione, un file solo, prime versioni | 2 | 435 s, poi 358 s |
| Normale, un file solo, con le accelerazioni | 3 | 284 s |
| Normale, due file, prima della correzione di «scheda» | 1, poi 2 | 160 s, poi 183 s |
| **Normale, due file, PC SCARICO** (prima delle proiezioni dei cinque campi) | **0** (all'inizio e alla fine) | **131 s** (128 s di test, 201 s di CPU) |
| Normale, due file, prima delle proiezioni | 0 all'avvio, 3 alla fine | 202 s |
| **Normale, due file, codice consegnato** | 1 all'avvio, 0 alla fine | **155 s** (152 s di test, 241 s di CPU) |
| Normale, le due metà nello **stesso processo** (`--poolOptions.forks.singleFork`) | 3 all'avvio, 0 alla fine | 229 s, 6 test su 6: parte 1 poi parte 2, stessi rilievi, nessun errore di memoria |
| Completa, due file, prima della correzione | 1 | 437 s |
| Completa con l'elenco `soloScheda` (prima delle proiezioni) | 2 | 687 s (1.219 s di CPU) |
| **Completa senza l'elenco, codice consegnato** | 1 | **421 s** (782 s di CPU) |

**La modalità normale sta sotto i 3 minuti** a PC scarico (131 s) e con un processo altrui (155 s); con tre li supera (202 s). La divisione in due file accorcia l'orologio, non il lavoro: il tempo di CPU è di 3-5 minuti. L'elenco `soloScheda` costa circa 4 minuti di orologio in più nel giro completo: per questo è dietro `BH_SOLO_SCHEDA=1`. Il giro completo a PC scarico non è misurato.

Cosa ha ridotto il tempo senza cambiare i rilievi: niente stati «+spunte» dove non c'è una spunta da accendere (sono lo stesso stato), ogni stato-opzione costruito una volta sola, per ogni regola provati per primi gli stati delle scelte che la regola nomina. La parte lenta è la lettura dei Colpi (circa 200 ms contro i 5-30 delle altre) nelle voci con scelte.

**Per `test:guardie`:** no, dura troppo.

Per lavorarci: `BH_ONLY=<pezzi di nome, separati da `|`>` o `BH_EVERY=<n>` girano una parte, tutta nel primo file, col cricchetto sulla sola parte.

## Comandi eseguiti
- Solo i file di questo audit (`npx vitest run --config vitest.audit.config.ts backgroundHeritage`, 2 processi al massimo), più giri parziali e sonde temporanee in `src/audit/zzProbe*`, tutte cancellate.
- **Convivenza** del `vi.resetModules` con altri audit nello stesso processo: il **primo** file di questo audit (`BH_ONLY=acolyte`) più `classgrants`, `featSlugUnknown`, `totmRollOption` e `featLevelGate` con `singleFork`, in due ordini (seme 1: due audit prima e due dopo; seme 5: il mio per primo): 17 test su 17 in entrambi. **Le due metà nello stesso processo**, sul codice prima delle proiezioni dei cinque campi (non ripetuto: struttura dei file invariata): `npx vitest run --config vitest.audit.config.ts backgroundHeritage --poolOptions.forks.singleFork` → 2 file e 6 test verdi (229 s).
- **Come girano:** `audit:effects` è `vitest --run` con le impostazioni normali dei processi, quindi i due file possono andare in parallelo; nei miei giri a due processi l'hanno fatto. Dentro `audit:effects` intero, con tutti gli altri file, la durata non è misurata. `test:guardie` usa un elenco fisso che non comprende i due file.
- `src/utils/testResetModulesScan.test.ts` (guardia sul `vi.resetModules`): 7 test su 7.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 9 file>"` (senza `--audit`): VERDE (`tsc -b` 0 errori, eslint 0 sui 7 file, `qaFixtures`). `npm run lint`: 0 errori, 62 avvisi (il tetto).
- **`test:guardie` per intero, a PC libero, sul codice prima delle proiezioni (che toccano solo `src/audit/backgroundHeritage*`, fuori dall'elenco delle guardie): verde** in 200 s (principale 63 file, 3.694 test verdi e 11 saltati; audit 9 file, 78; isolati 1 file, 2).

## Checklist (DELEGA)
Il lavoro non tocca il codice dell'app. 1. Test rosso: sì, le prove qui sopra. 2-3. Stringhe a schermo: non applicabile. 4. Slug e `_id`: sì, i talenti concessi si contano con `getFeatById`, che accetta entrambi. 5. Livello: sì, stato al livello 1. 6-9. Pannello, inventario, mobile, doppia applicazione: non applicabile. 10. Il report dice quello che fa il codice: sì, conteggi dai giri. 11. Regole: descrizioni lette nei JSON; il manuale non è stato aperto. 12. Advisor: sì. 13. Estensioni: non applicabile. 14. Test di tutta l'area: non applicabile (nessun codice dell'app). 15-16. Letture e doppioni: non applicabile.

## Test visti rossi prima del fix
Non ci sono fix. L'audit è stato visto rosso nelle prove sopra e col cricchetto.

## Da ricontrollare nel browser
Niente per questa consegna. Per quando si correggeranno i difetti: BE-27, BE-28, BE-29, BE-01, BE-02, BE-08, BE-10, BE-15.

## Follow-up fuori zona
- **Stirpi:** le capacità di stirpe con `BaseSpeed` non sono lette (BE-28, Azarketi). Vale la pena controllare le altre regole non difensive di tutte le capacità di stirpe.
- **Altri audit che confrontano schede di un Mago:** controllino che l'ora del libro degli incantesimi non entri nel confronto.

## Advisor
Consultazioni: **8**.
1. **Prima di scrivere:** ha fissato l'impostazione (una regola tolta alla volta, la scheda costruita dai punti d'ingresso dell'interfaccia, il controllo 5 rovesciato, le controprove, una prova di rosso per ogni controllo).
2. **Dopo il primo commit:** ha trovato due falsi positivi (BE-09, Velocità nascosta dall'armatura; la nozione di talento ripetibile in BE-06 e BE-07) e ha chiesto lo stato al 1° livello, il controllo sui nomi propri, la convivenza con gli altri audit e le guardie.
3. **Sul tempo della modalità normale:** commit di lavoro subito, due accelerazioni che non cambiano i rilievi, tempo diviso per motivo d'ingresso, prova sui dati veri per il cricchetto sui casi, un solo giro completo dopo le modifiche, ritrattare il giro da 374 rilievi.
4. **A lavoro committato, prima di pubblicare:** un rosso sul percorso consegnato (le prove erano della prima versione), controllare come `audit:effects` e `test:guardie` scelgono i file, correggere tre frasi del report (convivenza con un file solo, ampiezza di BE-27, frase sulle vecchie prove).
5. **Sulla revisione di #341, prima di scrivere:** campi visibili decisi dai lettori e non a memoria, nel dubbio interni; percorsi cambiati scritti nei rilievi; nessuna riga nuova nei noti senza averla letta con una sonda; stessa sezione letta anche dai controlli (2) e (5). La lettura riga per riga ha mostrato che le 4 righe nuove erano limiti dell'audit.
6. **A correzione committata:** nessun altro giro di test; ha trovato tre testi incoerenti prima del push (tempi nella tabella in testa, corpo della PR superato, conteggio delle consultazioni).
7. **Sui sottocampi, prima di scrivere:** l'etichetta «Concesso da …» è a schermo, quindi si confronta l'etichetta e non la chiave; i sottocampi senza lettori diretti vanno cercati nelle funzioni (CD di recupero); `generalStats` resta intero; prova al contrario per la controprova nuova; la variabile slegata da `AUDIT_FULL`; un solo giro completo senza variabile.
8. **A lavoro committato:** ha visto che la controprova `grantedBy` con tutta probabilità non cambiava la chiave. Era vero: rifatta. Ha anche segnalato una CD di recupero «100» per Fortuna Schermata: era la riga «10» del file della sonda seguita dallo 0 del comando successivo (riletto il file: «11 → 10»), nessun difetto.

## Candidato strumento
Candidato strumento: il metodo «togli una regola alla volta e guarda cosa cambia» (`observedAt`) vale anche per talenti e oggetti; serve solo cambiare come si costruisce la scheda.
Lezione nuova: `docs/lezioni/test-tipi-lint.md` — gli audit che confrontano fotografie devono togliere posizione delle regole e ore, con la controprova «regola finta» su ogni tipo di scheda, e le traduzioni vanno caricate prima dei dati.
