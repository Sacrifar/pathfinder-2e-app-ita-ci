# Ultimo ritocco dell'unione 35 · base 092fbaf3f

**B2012 su 2f2546a6d** · Le prove della finestra montata in IT ed EN confermano che solo il posto vuoto risulta senza scelta e che il talento mostra il nome o, se manca la definizione, l’avviso con l’ID completo (resta nei seguiti il limite preesistente delle vecchie schede con un solo posto Custom rimasto).

**B2012 mantenuto e corretto.** I posti aggiunti hanno un identificativo locale anche quando sono vuoti. Il talento conserva il riferimento al suo posto. Le nuove proprietà della scheda sono facoltative. Prima di cambiare o svuotare una scelta fra più posti uguali, il piano fissa la posizione mostrata delle vecchie scelte. La finestra di rimozione indica numero, livello, tipo e talento, anche sopra il livello attuale. Le scelte già sospese dalla Dedizione imposta restano fuori posto. Nessuna modifica al codice di sincronizzazione fra dispositivi.

Il controllo del Giustiziere sul testo di Viaggio Senza Tracce cerca anche il beneficio di Coprire Tracce senza dimezzare la Velocità (WoI 64), indipendentemente dal testo tradotto usato dal piano. Restano aperti i seguiti 1 e 2 sul Druido della revisione 156b.

### Checklist

- **Test visti rossi prima del fix** in `levelSections.test.ts`. Dal clic del piano, sostituire il secondo talento scambiava Fleet e Diehard. Riempire solo il secondo o svuotare il primo compattava le scelte. Anche con Avenger Dedication il secondo talento saliva nel primo posto libero. Ora le quattro prove sono verdi con riapertura JSON e discesa al 1° seguita dalla risalita. Verificata anche la rimozione del posto vuoto e la conservazione dell'identificativo superstite.
- Prove mirate, 454 verdi in nove file, inclusi il caso M12 e il controllo positivo e negativo del testo del Giustiziere in entrambe le lingue.
- **test:guardie** limitato ai cinque file pertinenti su cicli di importazione, testi e scritture sullo storage. 45 verdi in 46 secondi.
- `check:delegato` verde sulla base 092fbaf3f con --no-tsc, senza --audit. Fixture QA e 10 file ordinari verdi. ESLint senza errori o nuovi avvisi, nessuna diagnostica TypeScript sui 13 file modificati nel controllo mirato in memoria. Nessuna suite completa, build, tsc -b o giro.
- Audit in modalità normale, solo `backgroundHeritage`, `backgroundHeritageParte2` e `testoIt`. Rimossa la voce superata child-of-the-puddles. In `testoItComponenti.ts` montati il menu libero e quello bloccato su Parata. La prima verifica con :enabled non trovava il menu. Verificati direttamente valore e stato. Esito finale 18 verdi, 3 saltati dalla configurazione normale.

---

# Rossi del giro 35c · c3f7744e6 rispetto a 285a72e0f

**Nessuna nuova regressione dell'unione 35 dimostrata fra le cause ancora da assegnare.** Il rischio maggiore emerso è anteriore, S10 con Conrasu Weapon Expertise perde 2 al tiro e al danno. I blocchi dei tre Stregoni dipendono dal banco. Restano da riprovare gli strati che non hanno ricevuto il PG.

Ho contato una volta ciascuna delle **1.629 righe** di `banco35/tutti-i-rossi.txt`. Sono 478 del banco, 12 di meccaniche o comandi dell'app anteriori, 232 di testi anteriori (incluse 8 da confermare editorialmente) e 907 già assegnate o note. Una riga può ripetere lo stesso errore su più livelli, lingue, larghezze o prove. Il contatore per strato di `finale.txt` ha unità diverse e somma 1.575 scarti. Il confronto L8 finale segnala anche una variante del secondo trucchetto assente dall'estratto.

## App, casi anteriori da assegnare

Il confronto riguarda la regola e il percorso di codice interessato in 285a72e0f e c3f7744e6. Nessuna modifica dell'app. Il dettaglio per il coordinatore è in `qa-codex/rossi-35c-difetti-app.md`.

| PG e righe | Caso minimo, atteso e riscontro | Gravità e probabilità |
| --- | --- | --- |
| S10 · 6 | K7, Conrasu Weapon Expertise al 13°, glaive. The Mwangi Expanse, description e sei ActiveEffectLike. Con la classe esperta senza armi si attendono attacco 17 e danno 2, letti 15 e 0. Anche longsword e shortbow. Stessa formula per composite shortbow, longspear e spear. In featProficiencies il lettore della formula tratta il grado di attacco come 0. Il cambiamento del file riguarda la difesa senza armatura. | Alta, sistematico con la combinazione, rara in assoluto |
| W08 · 1 | L8, scuola di Teoria Magica Unificata, Counterspell → Familiar → Counterspell. PC e GrantItem di Familiar. Cambiando l'ultima fonte deve uscire anche Pet. Rimane grantedBy familiar. Riprodotto sui soli comandi della scuola. setUmtFeat filtra il genitore anche nella base. | Media, ripetibile cambiando il talento, raro |
| W11, W12 · 2 | K4, posto Custom e normale di classe al 20°. Mettere Conceal Spell nel Custom poi Cunning Trickster Mask nell'altro e togliere il primo. La Maschera resta marcata customSlot anche dopo riapertura. Il contratto customSlotRemoval lega al posto solo il suo talento. featSlotRows e featActions invariati. | Media, bassa, due posti dello stesso tipo e livello |
| S06 · 1 | Energy Ward, dopo magia di energia non trucchetto. PC2 e feat-effects/effect-energy-ward. Una volta per turno scegliere fra otto tipi per resistenza 4 + rango fino al turno seguente. Mancano menu ed effetto nella libreria. | Media, ricorrente in combattimento col talento |
| S07 · 1 | Divine Emissary, preparazione del famiglio. Knights of Lastwall e description. Un posto aggiuntivo riservato a Erudite, Luminous, Medic o Radiant. Mancano menu e posto. Emissary Familiar è un altro talento. | Media, quotidiana col talento |
| B16 · 1 | Spelldrinker dopo Harvest Blood. WoI e description, magia per al massimo 24 ore fra nove righe, scelta se più tratti. Esempio umanoide, Crisis of Faith al 3°. Mancano selezione e aggiunta temporanea anche per i ranghi successivi. | Media, frequente col talento |

### Testi anteriori

Impatto basso, visibili ad ogni apertura della voce indicata. Confronto con description, testi di scheda e cataloghi italiani, in particolare `translations.ts`. I controlli restano attivi.

| PG e righe | Campo, fonte e difetto |
| --- | --- |
| B10, B21 · 72 | Dal 9°, difesa e stampa, resistenza in Ira. barbarianRagingResistance conserva «non-weapon» e «non-weapon damage» in italiano. |
| R08, R12 · 38 | Compagno Animale Adulto (Ranger) dal 6° o 10°. Il riconoscitore di chiavi grezze trova due frasi unite. Manca davvero lo spazio fra «indipendenza.Durante» e in EN «independence.During», già nella description del talento. |
| B06 · 27 | Ululato dal 10°, nell'immunità rimane Terrifying Howl nel talento e nell'azione. |
| B16 · 26 | Rising ed Exultant Blood Magic dal 4° e 18°, riferimento all'archetipo bloodrager in inglese. |
| B19 · 19 | Voce Ventriloqua dal 5°, Songbird Strix al posto di Strix Uccello Canoro. |
| S11 · 18 + 8 | Temere il Sole dal 3°, Light Blindness per la cecità alla luce. Tiro dal 1°, Elemental Fury non localizzato. |
| S07 · 14 | Elenco delle capacità di Divine Emissary dal 10°, Radiant in inglese. |
| B25 · 2, B19, B17, B16, S17 · 8 | Background al 1°. Crimson Reclaimers ha già una resa, Recuperatori Cremisi. Da confermare per i nomi propri the Puddles, Whispering Tyrant, Runelords e Laws of Mortality. La coincidenza con l'inglese da sola non basta. |

## Banco corretto

Per questi casi la gravità è riferita alla misura. La ripetizione è deterministica nelle condizioni indicate e non risulta una perdita di gioco. PC e PC2 indicano Player Core e Player Core 2, WoI indica War of Immortals.

| PG e righe | Regola, causa e verifica |
| --- | --- |
| S04, S05, S15 · 39 | **Bloccante**, 13 righe ciascuno. Fey e Demonic al 19° con dono di rango 10, Fenice al 7° con Cleanse Affliction al 4°. PC2, Incantesimi Distintivi e doni, B1900. L'offerta usava il rango appreso, la verifica quello minimo. Ora si assegna una firma distinta per rango anche con più gradi appresi, verificando totale e conflitti. |
| S16 · 20 | Alta, dal 1° al 20°. Campo lore di Gladiator privo di una i. Description di Gladiator e Ruby Phoenix Enthusiast, cleanLore. Si cerca Gladiatorial Lore solo con riscontro nella description. Resta obbligatorio il grado 1. |
| W05 · 38 | Alta, dal 2° al 20°, preparati e pagina 4 davano 6/8. PC, Cantrip Expansion. Due nuove preparazioni dopo il primo salvataggio richiedono gesti sul menu. Il banco riempie e rilegge gli slot, anche nel copione browser. |
| R10 · 62, R04 · 2 | Alta, Heal Companion al 4° senza ChoiceSet. PC, Warden Spells e tabella focusSpellFeats. Contare anche le concessioni dirette per grado 1/2/3 ai livelli 4/9/17. Verificare anche la variazione di attacco e CD con Saggezza per Initiate Warden. |
| B16 · 14 | Alta, Rising al 4°, Surging al 12°, Exultant al 18°. WoI, B1901. Confrontare i posti prima e dopo, un solo noto per nuovo rango, posti raddoppiati all'ultima tappa e +2 al passaggio a maestro. |
| R07–09 · 6 | Media, K1. Scegliere divinità poi cambiare vantaggio al 1°. BiographyPanel permette il culto a tutti. Atteso lo stesso deityId e nessuna concessione del vantaggio tolto. |
| R07–09 · 12 | Media, riga Trackless Journey del 5° nel piano. WoI 64 e B1933. Il Giustiziere ha il testo con scelta di terreno, verificato per intero in entrambe le lingue. |
| R08, R12 · 2 + 4 | Media, Incredible Companion al 10° o 12°. PC e B1930. Il requisito Mature Animal Companion omette il suffisso di classe. Nel titolo mobile a 375 px il punto finale manca nella riga. Verificati nome completo della domanda e risposta. |
| B16, B17 · 2 + 2 | Media, dedizione Bloodrager. WoI. Le due tradizioni sono codificate da Arcana o Religion, distinto il secondo menu di sostituzione. Per Harvest Blood «its» è possessivo. Verificare +1 di circostanza sui tre TS con la spunta attiva. |
| B04 · 1 | Media, Follow-Up Assault. PC2, istinto elementale. Se il tipo è unico si ricava dalla tabella, qui fuoco +6. Controllo anche del danno tipizzato. |
| B16 · 3, S16 · 1 | Media, confronto L8. Bloodrager ai livelli 6/12/18 ha un solo noto per rango. Per cambiare firma il banco cambia prima la magia nel repertorio. Awakened Jewel ha una scelta generata solo nel copione. Contate le azioni effettive. In più il finale segnala B16/B17 con lo stesso secondo trucchetto. Riprovare la scelta a tradizione fissa e confrontare gli id salvati. |
| S01 · 1 | Bassa, cambio classe con innati da Arcane Sense. stripClassSpellcasting conserva gli innati, marca la classe di arrivo e rende esplicito l'elenco rituali. K1 confronta anche quei valori nel passaggio a non incantatore. |
| S09 · 213 | Alta, K7. Samsaran, Cryptomnesia (Tian Xia Character Guide), +1 di circostanza alle sole abilità non addestrate, anche provando armature. |
| B17 · 54 | Media, K7. Sprite (Ancestry Guide), tratto magical su tutti i Colpi, anche con una seconda arma. |
| B02 · 2 | Media, K7. Animal Skin (PC2) al 6° e 7°, almeno esperto senza armatura anche fuori Ira. |

## Già assegnati o noti

Non riaperti. Le quantità includono le ripetizioni, senza attribuire una seconda volta i sei scarti delle armi di S10 a S18.

- 506 nomi risorse W01/03/04/11/12 e S02/03/12, 108 unità B01/05/07/13. Impatto di lettura, visibili aprendo la voce italiana.
- 160 risorsa della tesi W02/03 dal 1°, 3 Familiar futuro W02/03 e scenario di sottoclasse. Controlli di risorse e copie. W01/02/03 non hanno altre cause, W11/12 anche il caso Custom.
- 103 Breath Control S18 dal 1°, conseguenze su apertura, copie, oggetti e salvataggio. Una scelta Animalistic Brutality B02.
- 26 scuola del Runelord W09/10, 13 ciascuno. Costruzione bloccata dal 1°.

## Copertura e verifiche

- In locale ci sono 34 registri macchina su 36 e 4 di salvataggio. Il finale ha ricevuto anche i pacchetti di 5 e 10. Numeri, situazioni e salvataggio contano 156/156, inclusi gli errori. Gli altri strati a 151/156 perdono W09/10 e S04/05/15. Salvataggio senza comandi validi anche per S18. Browser 0/156, pacchetti assenti. Occorre la CI per verificare la copertura recuperata e vedere eventuali altri rossi.
- S04, parte 141, fino al 20°, numeri 7.153 verifiche, 0 scarti, 3 mancanti, situazioni 89.070, 0, 46. W05, parte 91, numeri 6.223, 0, 0, situazioni 42.840, 0, 45. Sono i soli due PG pesanti locali.
- Eccezioni da 62 a 64, nessuna aggiunta al registro in questo intervento. Verificato il diff di 1cd9360cc. Le due voci K3 per wizard e sorcerer riguardano il solo Pet cancellato artificialmente sotto Familiar manuale, senza altra copia da cui ricostruirlo. Non coprono il cambio della scuola W08. Verdi piano 298, eccezioni 170 e regoleClasse 34, inclusi i controlli negativi sui menu.
- Limite del solo lavoro `prove` da 40 a 20 minuti. Verdi i 57 test di scripts/ci-matrice, compresa la lettura del workflow. Sintassi dello script browser verificata con node --check. Nessuna suite, build, tsc -b, audit o giro intero.

### Checklist del 35c

- **Test visti rossi prima del fix** nei registri del giro per i casi sopra, e in CI ordinaria per il conteggio 62/64. Conferma locale limitata ai due PG indicati, agli esempi unitari e ai controlli degli script.
- **test:guardie** limitato alla guardia pertinente sul piano. Nessun nuovo permesso nel registro delle eccezioni.
- **check:delegato** verde sulla base c3f7744e6 con --no-tsc, senza --audit. Sei file di prove ordinarie e fixture QA verdi. ESLint senza errori o nuovi avvisi. Nessuna diagnostica sintattica o semantica sui 16 file TS modificati nel controllo mirato in memoria. Gli otto file di certificazione pesanti non sono stati lanciati dal delegato.

---

# Unione 35 nel banco a 156 · 375d1ddf5 su 1cd9360cc

## Risoluzione

Ho risolto i tre conflitti nel worktree. L'indice conserva UU per numeri.ts, numeri.cert.test.ts e scheda.ts fino a git add del coordinatore. Nessun intervento sul codice dell'app o sull'indice.

- **Quarta pagina**. Il libro del Mago di classe conserva nomi, curriculum, preparazioni, posti e conteggio principale. Per Mago, Magus, Fattucchiere e Necromante da Dedizione la sessione registra i nomi prima della scrittura. Il confronto verifica le scelte salvate, le due intestazioni, i nomi nei due gruppi e la preparazione iniziale, vuota per il Necromante. Il controllo si accorge anche di un preparato sostituito da un altro noto. Conservati la verifica dei focalizzati, i gradi delle capacità d'archetipo e l'isolamento degli errori fra PG.
- **Fusioni automatiche**. Ricontrollati sessione, stato, catalogo e manifesto. La definizione dei libri delle Dedizioni è comune ai lettori. rageHealingRounds rimane fra le spese controllate in K5. La controprova del catalogo sulla scuola troncata e quella sul preparato scambiato convivono con 23b e 31c nel manifesto.
- **Registro delle eccezioni**. Nessuna voce di eccezioni.json autorizzava gli errori corretti dai tre lotti. Restano le lacune di piano per contenuti non selezionabili o non coperti e le sole perdite artificiali già documentate in K3. Nessuna nuova esenzione. I conteggi della sezione banco156b qui sotto sono storici.

## Attese dopo le correzioni dell'app

Verificati il [registro B](../BUG-REGISTRO.md) e i report di [Barbaro](difetti-barbaro-codex.md), [Stregone](difetti-stregone-codex.md) e [lotto 156](difetti-156-codex.md).

- **Barbaro**. B1884 e B1887, il Pugno resta disponibile in Ira bestiale con il danno base, il danno specializzato riguarda i Colpi dell'animale. La Ragnatela è a distanza e non infligge danni. B1886, il secondo elemento richiede il talento a livello. B1931, il delta di competenza senza armatura ora cambia anche la CA del piano senza armature, con il solo incremento effettivo del grado. Restano rigidi i requisiti di Scouring Rage e l'addestramento di Bloodrager.
- **Repertorio dello Stregone**. B1900, B1903 e B1916. La sessione sceglie i posti e le firme ai ranghi del pannello. La scheda distingue il rango assegnato dalle versioni aggiuntive. Nei numeri, il rango atteso viene dalle tabelle e dalle scelte. Il confronto richiede sia la versione appresa sia la riga di stampa, anche se il dono esisteva a un altro rango. I doni secondari crescono con il massimo, i trucchetti restano tali. Prestiti occulti e innati di stirpe aggiungono un posto solo quando non duplicano un dono.
- **Stregone**. B1902, B1907, B1913, B1917 e B1925, il tiro verifica la fonte della riga, distingue i doni dalle altre magie da slot, passa la riga innata completa e richiede il rango automatico dei focalizzati. B1926, la prima posizione della domanda ripetuta deve restare vuota se nascosta, anche in mappa e già alla scelta del senso. I buchi serializzabili come null ora falliscono esplicitamente per Bloodline Mutation. B1912 è ancora aperto nel registro.
- **Lotto 156**. B1933, il Giustiziere risponde al 5° sulla Dedizione e il controllo richiede esattamente i valori natural e urban. B1940 corregge la classificazione del giro precedente. Per la Dedizione del Mago era davvero incompleto il testo inglese. Ora il banco esige il curriculum completo. La sola scuola di classe conserva il lettore introduttivo. Nessuna deroga sui compagni, sulle spese dormienti o sulla fonte di Pain Tolerance.

## Test visti rossi prima del fix

- Il primo `check:delegato` ha rilevato tre casi sintetici del Giustiziere senza la scelta del terreno. Aggiunto alla prova del culto l'ingresso testuale del piano, con verifica di entrambe le alternative sulla Dedizione e del livello. Tre riprove verdi.
- S02, L20, il confronto sulla mappa di Bloodline Mutation falliva già scegliendo darkvision. Corretta la posizione riservata, salvataggi e riaperture dal 1° al 20° verdi.
- B02, Pelle Animale al 6°, il banco aspettava ancora CA 21 nel confronto con e senza talento. Il grado esperto porta a 23. Alla riprova 4.517 confronti numerici e 9.188 situazioni senza scarti. Restano un atteso mancante su Unstoppable Juggernaut e 48 nelle situazioni.

## Checklist

Due soli PG del piano in locale, in processi separati. Verdi le otto prove mirate sui gesti del piano e le due prove sintetiche sulle fonti di Magia del Sangue e sui ranghi dei doni. Dopo le prove su B02 e S02 ho affinato il lettore del repertorio. La verifica su copione di questo ultimo passaggio resta alla CI. `node --test --test-concurrency=1` ha eseguito tutti i file `scripts/giro-banco/*.test.mjs` con 187 prove superate e nessun salto. `prove.json` combacia con i titoli dei sorgenti dopo la fusione automatica. Il giro dei 156, il browser e i casi pesanti rimanenti spettano alla CI. Nessuna suite completa, build, tsc -b, audit o commit.

`test:guardie --skip-audit` verde in una sola esecuzione sui dati già generati. Nella corsa principale 6.454 prove superate e 33 saltate. Le 15 prove isolate sono verdi. Controllo TypeScript in memoria sui 16 file del banco modificati senza diagnostiche.

`check:delegato` verde alla riprova con `--base 1cd9360cc --shared --no-tsc`, senza audit. Verdi sei file di test e le fixture QA, nessun errore o avviso nuovo di ESLint. I 137 file fuori area della fusione restano esclusi. Alla CI restano gli otto file pesanti di sessione, catalogo, rimozione, stato, numeri, scelte, scheda e situazioni. In fase di integrazione includere anche il nuovo `src/certificazione/strati/doniStregone.ts`, ancora fuori indice.

---


# Banco156b · smistamento del giro 52762758645

Punta 2eceb7bd1, prima delle unioni Stregone, Barbaro e lotto 156. Le quantità seguenti sono osservate su questa punta. Per sapere quante restano dopo le correzioni serve il giro in CI. M, R, B, S indicano Mago, Ranger, Barbaro e Stregone. Il numero è il suffisso del PG. Le ripetizioni per livello, vista, lingua e seme contano separatamente.

## Nuovi rilievi app

In ordine di impatto. Casi ridotti dai registri e dalla lettura del codice. Le probabilità sono qualitative. Esclusi gli interventi di ebd2ec16a, 519148cb2 e B1930–B1933. PC e PC2 indicano Player Core e Player Core 2. K3 e K4 sono in docs/certificazione/contratti.md.

1. **Familiar futuro oscura la concessione della tesi**. Gravità alta, raro (piano anticipato o importazione). M02, mettere Familiar manuale al 20° e selezionare Improved Familiar Attunement al 1°. PC p. 198 e description della tesi concedono Familiar subito. La copia futura deve restare nel piano e la concessione deve funzionare al 1°. L8 rileva la perdita della concessione nei due ordini di presa. Controllare il filtro di possesso in wizardThesisTools.ts, anche invertendo l'ordine. Una tesi osservata.
2. **Animalistic Brutality senza scelta all'uso**. Gravità media, frequente per chi lo prende. B02, Barbaro animale in Ira, usare il talento. PC2, sezione Animalistic Brutality e animalistic-brutality.json prevedono una scelta per Ira fra backswing, forceful, parry, razing e sweep fino a fine Ira. Nessun selettore trovato in scelte, nessuna applicazione individuata in strikePropertyRules.ts. Una definizione. Verificare anche la cessazione con l'Ira.
3. **La copia cambia il posto di un altro talento**. Gravità media, rara. M12 al 20°, posto extra di classe e posto ordinario allo stesso livello, Conceal Spell manuale nell'extra, Cunning Trickster Mask nell'altro. Togliere la copia manuale. K4 richiede che rimanga la stessa voce ordinaria con la sua concessione. Differisce feats[cunning-trickster-mask].customSlot. Controllare la compattazione dei posti (featsForSlots) e la rimozione successiva. Una combinazione osservata, meccanismo comune ai posti della stessa categoria. Nessuna perdita definitiva dimostrata.
4. **Risorsa della tesi con nome dell'oggetto**. Gravità media per l'indicazione errata, sistematica. M02 al 1°, Improved Familiar Attunement, aprire Risorse. PC p. 198 e description sostituiscono Drain Bonded Item con Drain Familiar. L'azione cambia, Risorse continua a presentare il legame con l'oggetto (wizardBond.ts, 80 confronti su 20 livelli e due lingue). Verificare titolo e descrizione. Non risulta dimostrato un uso extra.
5. **Breath Control cambia alla riapertura**. Gravità bassa, ripetibile. S18 al 1°, lucertoloide Wetlander, Aquatic Adaptation. La concessione è prevista dalla description e deve sopravvivere intatta a salva → apri (K3). La voce nasce senza slotType in featChoiceMigration.ts, la migrazione in types/character.ts lo valorizza dalla source. Differenza anche ai passi successivi. Una catena osservata, verificare gli altri grant di ascendenza creati dallo stesso percorso. Il registro non dimostra la perdita del beneficio.

### Testi in italiano

Gravità bassa, sistematici sulla relativa voce. Con lingua IT, i contratti di presentazione richiedono nome, unità e descrizione localizzati anche nella vista secondaria. B06 Terrifying Howl, B19 Songbird Strix e the Puddles (le Pozzanghere nel glossario), B25 Crimson Reclaimers (cfr. Recuperatori Cremisi nelle traduzioni), S17 Laws of Mortality, S11 Light Blindness, S04/15 Push, S05 Large, B05/07/13 cono o emanazione in ft. Verificare nel piano, nelle schede e nei comandi. Rientrano nei seguiti già segnalati non-weapon, Elemental Fury e risorse in inglese (Linked Focus, Infinite Possibilities, Scroll Adept, Occult Evolution, Bloodline Conduit, Greater Vital Evolution, Greater Physical Evolution).

### Da verificare separatamente

M08, cambiare Counterspell (prepared) e riprenderlo. L8 richiede stessi talenti e stesso ordine dei superstiti. La differenza a cascata nell'elenco dopo la ripresa è compatibile con una concessione annidata rimasta, da identificare prima di attribuirla all'app. Probabilità bassa, impatto potenzialmente medio. Già segnalati altrove Runelord M09/10, Energy Ward S06 e il cambio classe di S01. Questi tre restano aperti.

## Perché mancavano 91 PG

Numeri, situazioni e oggetti hanno misurato i primi 65 PG (Ladro e Bardo) e registrato zero scarti. **Zero non copre gli altri 91**. Nei dieci lavori dei numeri la prima eccezione imprevista interrompeva il ciclo condiviso con situazioni. In oggetti, che isola già le eccezioni per PG, si vedono direttamente 78 errori di origine e 13 arresti di costruzione.

La rotazione di stirpe e background era diventata visibile a origineDi anche per i PG senza azione esplicita di origine. ingressoOrigine chiedeva quindi la matrice supplementare FATTI a combinazioni che non la prevedono. Il banco ora attiva quella matrice al passo di origine. Una combinazione esplicita sconosciuta continua a fallire. K7, PF, abilità e maschere dei dati continuano a leggere la rotazione. Numeri e situazioni usano perPersonaggio anche durante la misura. L'errore con ID e stack resta rosso a fine parte, il successivo viene eseguito. La simulazione 31c interrompe il secondo di tre e verifica entrambe le cose. Nessuna protezione da arresto del processo o timeout dell'intero file.

### Costruzioni interrotte anche negli altri strati

| PG | Causa al primo arresto | Destinazione |
|---|---|---|
| M07 | Improved Familiar Attunement al 1° e acquisto di Familiar al 2° | Piano incompatibile. Distribuite le tesi fra M03 e M07 conservando il campione e gli acquisti. |
| M11 | Al 13° Athletics è già addestrata per l'ordine della Dedizione del Druido | La scelta libera dell'ordine riserva le abilità programmate. L'atteso legge il nome dell'ordine e ricava separatamente l'abilità. |
| R09 | Express Rider all'8° richiede Natura. Il Giustiziere ha Religione al posto di Natura | Il piano contava Natura due volte fra base e sottoclasse. Ora la prevede a parte quando serve. |
| M09/10 | Runelord non selezionabile al 1° | App, percorso MR4 già aperto. |
| R08/12, R10 | Mature Animal Companion al 6°/10° e Stealthy Companion al 14° | B1930. |
| B01, S07 | Scouring Rage all'8° e Bloodline Mutation al 20° | B1880. |
| B16/17 | Bloodrager, Medicine esperto al 17°/5° senza addestramento | B1883. |
| S02 | Bloodline Mutation al 20°, seconda risposta nella posizione sbagliata | B1926. |

I 13 arresti spiegano 143 completamenti su 156 in offerta (zero scarti), scelte, proprietà, scheda, pannelli, comandi, stato, apertura, rimozione e copie. **Salvataggio** conta tutti i 156 tentativi e 14 errori, i 13 sopra più S18 alla prima apertura. Il browser dipende dalla consegna dei salvataggi e risulta saltato. La copertura nuova può far emergere altri rossi.

## I 1.870 scarti per causa

### Comandi, 1.524

| N | Gruppo | Esito |
|---:|---|---|
| 400 | R03–07, scheda Compagno senza il talento | Banco. Verifica disabilitazione e inattività. Col talento deve rispondere al clic. |
| 356 | Ladri 164 e Bardi 192, Rogue's Racket e Muses | Banco. Testo ed elenchi della sottoclasse scelta. |
| 52 | Ladri 30/31, Dedizione del Mago | Banco. 48 confronti e 4 anteprime delle scuole. Anche 12 letture nel catalogo fuori dal totale per PG. |
| 4 | M02, finestra dell'azione della tesi | Banco. Verificare espressamente Scaricare Famiglio e la sua descrizione. |
| 80 | M02, risorsa dell'oggetto rimasta in entrambe le lingue | App, vedi sopra. |
| 6 | M04, Scroll Adept in più in entrambe le lingue | Banco. Contare 2/3/4 usi secondo la competenza, anche quando il nome in IT è errato. |
| 30 | B02, Unarmored | B1931. |
| 52 | Omografi in contesto italiano | Banco. 35 innate, 6 remote, 4 code, 2 star e 5 create. La scansione resta sul resto della frase. |
| 378 | Risorse in inglese | App. Linked Focus 238, Infinite Possibilities 21, Scroll Adept 15, Occult Evolution 68, Bloodline Conduit 4, Greater Vital Evolution 20, Greater Physical Evolution 12. |
| 166 | Altri testi | App. B19 the Puddles 2 e Songbird 3, B25 Crimson Reclaimers 2, S17 Laws of Mortality 2, B06 Terrifying Howl 5, S11 Light Blindness 18, S04/15 Push 4, S05 Large 4, B10/21 non-weapon 48 e B05/07/13 unità 78. |

**Pannelli, 68**. S11 Elemental Fury in inglese. B1925 riguarda il rango. **Scheda, 97**. B02 15 B1931, M02 e R07 20 omografi, B10/21 24 non-weapon, B06 22 Terrifying Howl e B19 16 Songbird.

**Scelte, 52**. 48 Scouring Rage su B02/11/14/15/22/23 (B1880), un Trackless Journey R07 (B1933), Animalistic Brutality B02 ed Energy Ward S06 già distinti sopra. Il banco ora risponde alla casella spell di Awakened Jewel anche se il talento arriva dal riempimento (S16).

### Fuori dai totali per PG

- Aggregazione delle scelte, sei posizioni con un solo valore. Verificato nel piano il secondo copione per ciascuna. Mancano R08 (tre formule di Snare Specialist rispetto a R07), S02 e S07 (abilità di Occult e Arcane Evolution rispetto a S12 e S03) e M11 (ordine druidico rispetto a M12). Il controllo resta a due valori effettivi. La sola presenza del secondo copione non li garantisce.
- L'impronta di K1 era già diversa nel giro. Riprodotta l'impronta originaria col generatore di ade88cbb1 sul piano attuale e confrontate le azioni prima di aggiornarla. Solo Ladri 13 e 14, sonda di sostituzione con minimo zero e abilità riservate alla Dedizione del Druido e all'ordine. La verifica sui 57 copioni ora passa.
- K2 richiedeva una coppia di genitori della sottoclasse per ogni classe. Per il Mago ora enumera anche le tesi e richiede una coppia per Familiar. Per lo Stregone prova in positivo ogni scelta di linea e verifica che non conceda talenti. Una nuova concessione farebbe fallire questa verifica. Per tutte le classi restano le coppie GrantItem, entrambi gli ordini e la copia manuale. Esecuzione K2 in CI.

### Stato, persistenza e proprietà

- **Proprietà, 17**. M02 e M08 vedi sopra. M12 una collisione nel campione importato, ora le due prese allo stesso livello non si sovrascrivono. K4 conserva la prova dei posti reali. M06 tre segnalazioni sulla rimozione di Reach Spell dalla tesi, R07 due sulla sorgente comune della Dedizione e di Deadly Simplicity. S01/04/05 tre riprese ora ripetono le scelte di Blessed Blood e Greater Crossblooded Evolution. S12 una risorsa ricreata in coda, riallineata solo se è tornata identica e l'ordine degli altri ID è invariato. S18 cinque segnalazioni sulla concessione di stirpe. Il banco passa dalla vera sorgente e ripristina le decisioni. Resta il problema di migrazione.
- **Stato, 33**. M01–06/12, 14 sulle spese (B1932), 14 sul curriculum. Al cambio livello si confrontano sempre le risposte. La sola riga derivata del rango non ancora disponibile viene separata se corrisponde esattamente alla casella e all'incantesimo scelto. A pari livello si confronta tutto. Altri cinque sui gesti M06, R07 e S18 (2, 1, 2).
- **Apertura, 40**. S18 36 sul ciclo con la concessione e i gesti della fonte, M06 uno e R07 due sui gesti. S08 uno su Pet cancellato artificialmente dal salvataggio minimo. K3 distingue ora esclusivamente Pet di Familiar manuale, anche nel Mago dove prima ricadeva nel tipo generico. Non vale per riapertura normale, altra copia o Familiar a sua volta concesso.
- **Rimozione, 24**. Otto cambi di classe M01–06/08/12 con libro vuoto, cinque liste vuote di focalizzati per R04/11 e R07. Il banco distingue liste vuote da contenuti residui, confronta ancora qualsiasi libro del Mago e ogni campo aggiuntivo. Sette scenari K2 di Ranger fuori dal totale per PG, da ricontrollare insieme. Nove cambi condizionali S01/03/04/05/06/09 (B1926), un cambio classe S01 ancora aperto. Ladro 13 una prova condizionale pretesa anche quando la sonda di sostituzione con minimo zero non aveva risposto. Resta obbligatoria se il piano richiede una sostituzione o se la sonda ha scritto la risposta.
- **Copie, 1**. M12, posto extra in K4. **Salvataggio, 14**. Dettaglio nella sezione sulle costruzioni.

### Riscontri locali

Solo M11 e R09, in sequenza. M11 ha fatto emergere due letture di Thievery da riallineare all'ordine scelto. Alla riprova 6.227 numeri e 40.407 situazioni senza scarti (21 e 46 attesi mancanti), oggetti verde nel processo dedicato. L'esecuzione di oggetti nello stesso processo dopo numeri aveva trovato fetch assente dopo lo smontaggio di happy-dom. Mantenere separati i processi come in CI. R09 ha raggiunto il 20° e mostrato 20 letture del pugnale con la regola del Vendicatore. Separati il beneficio del Giustiziere e il grado effettivo dell'arma, 4.984 numeri e 10.648 situazioni senza scarti (1 e 48 attesi mancanti). Nessun altro PG locale. Niente giro, suite completa, build, tsc -b o audit. Nessun intervento sull'app.

Le prove mirate sui piani, sulla rotazione e sull'isolamento 31–31c sono verdi. Sono verdi anche le 187 prove degli script in serie, compreso l'allineamento di prove.json. test:guardie eseguito una volta senza audit sui dati già generati, 6.454 superate e 33 saltate nella corsa principale, 15 superate negli isolati. Le ultime modifiche a K1 e K2 sono successive a guardie. Controllo TypeScript senza emissione sui 20 file modificati senza diagnostiche.

check:delegato verde rispetto a 2eceb7bd1, senza audit e con --no-tsc. Tutti i 24 file nel perimetro, ESLint senza errori o nuovi avvisi, fixture QA e cinque file di test verdi. Dieci file pesanti non eseguiti integralmente. Ripetere in CI dopo le tre unioni, verificando copertura per ID, aggregazione delle scelte, K2 e accesso al browser.

---

# Rossi del giro 52731392827 e preparazione della fusione

## Fusione di 1c86e252a su 53cffa46b · preparazione del giro successivo

**Esito della fusione nel worktree.** Risolti i tre conflitti nei file. L'indice conserva le tre voci UU perché la consegna esclude git add e commit. Non ho modificato il codice dell'app, i file in generali o il workflow. Le quantità della sezione storica più sotto descrivono il primo giro su ade88cbb1 e non sono una lista di difetti ancora aperti.

### Risoluzioni e verifiche mantenute

- In comandi e mostrato resta un solo lettore del badge della fonte divina, fonteDivinaAttesa. Il Credo ha precedenza su Versatile, la scelta fra guarire e ferire conta solo se la divinità le consente entrambe. Conservati i lettori della scuola e del compagno, le schede variabili del Barbaro e il confronto dei dadi di Life's Blood.
- In numeri il calcolo di Robustezza usa deltaTalenti anche alla rimozione. Il bonus di PF si perde con l'ultima copia. I posti limitati devono sparire insieme alla fonte e sono controllati separatamente dai posti ordinari. Rimangono le misure di Stregone e Barbaro.
- La fusione automatica di sessione aveva lasciato un ramo del Vindicator che restituiva il dato grezzo senza source. Ora doniDovuti produce la stessa forma di voce per tutte le fonti. Rimangono il vincolo sul dado del Vindicator, la condizione del Chierico e la conservazione del Colpo Reattivo sotto il 9° solo dopo l'acquisizione. K1 riusa la stessa tabella anche sul PG speso. I posti senza risposta del Credo sono equivalenti per il confronto delle scelte, con indici conservati. Lo schema continua a rifiutare i null invalidi.
- Ho ricontrollato il registro delle eccezioni. Le lacune dei copioni opzionali e le concessioni non rigenerabili di K3 non sono le vecchie anomalie delle tre classi. Non ho ampliato il registro né introdotto esclusioni per PG. Nessuna rimozione di controlli sulle altre classi.

### Attese aggiornate e prove viste rosse

- M02 al 1° ha riprodotto prima l'assenza del lettore per wizard-curriculum-0-0, poi il salvataggio inatteso di preparato.0.0. Player Core pp. 195–198 e B1850, B1860, B1870–72. Il copione sceglie dal menu un trucchetto, due magie distinte di 1° e una per nuovo rango fino al 9°. Teoria Unificata mantiene i propri gesti. Si controllano scuola, ramo, opzioni residue, risposte e livelli. Il libro non deve duplicare una magia durante l'apprendimento libero.
- Noti e preparati hanno intestazioni, conteggi ed elenchi distinti. La lettura della prima voce in pagina quattro usa la sua sezione, senza prendere le righe dell'archetipo. La prova 23b ora guasta entrambi i conteggi della Dedizione del Mago e mantiene il controllo del grado di focalizzazione. Restano separati i controlli del Necromante. Conservare un trucchetto già pronto imparandone un altro non richiede un secondo comando del browser. K1 prova anche i posti di rango zero e, al cambio del primo trucchetto di curriculum, attende il precedente fino al riposo e la nuova formula nel posto libero.
- Preda Prescelta usa la casella favoredPrey. Il confronto richiede tutte e sole le quattro categorie, compresa quella congiunta. Le due scuole d'archetipo non sono dovute senza la rispettiva Dedizione. **Il percorso Runelord non è stato implementato dalla fusione**, come indicato nel [report dell'app](difetti-mago-ranger-codex.md). Il banco continua a chiedere il percorso ai PG che lo prevedono. Rimangono da misurare anche le cause residue del compagno e le scelte di terreno. Nessun verde presunto.
- I nuovi controlli mirati su offerta, progressione delle caselle e riproduzione dei gesti sono stati scritti con l'adeguamento. Non sono stati tutti osservati rossi prima delle modifiche. I casi sui PG hanno verificato la costruzione e il salvataggio, non tutti i contratti.

### Verifiche della fusione

- Salvataggi con filtro “certifica i salvataggi”, CERT_PARTI=156. M02 parte 88, R07 parte 105, C04 parte 68, in processi successivi. Tutti e tre verdi dal 1° al 20° con produzione dei comandi in memoria. Nessun altro PG pesante.
- scripts/giro-banco/prove.json conserva i due titoli entrati con la fusione per Robustezza e per il dono del Credo. Allineato il titolo 23b alla prova aggiornata. Eseguiti con node --test --test-concurrency=1 tutti e quattro i file browser, finale, inventario e workflow. **187 prove verdi, zero saltate**, inclusi confronto dei titoli, classificazione per parte e controllo del workflow. Nessuna prova Chromium reale.
- Verifica TypeScript mirata senza emissione sui 18 file TypeScript cambiati in banco, contratti e strati rispetto a HEAD. Nessuna diagnostica. Perimetro della fusione verificato senza aggiungere file all'indice.
- test:guardie: una sola esecuzione con --skip-audit e --ignore-scripts sui dati già disponibili. Rosso in 681 s, principale 6452 verdi, 33 saltati e due rossi, isolati 15 verdi. **itDictionaryEnglishScan.test.ts è verde in tutte e quattro le prove**, inclusa la chiave cleric.fontVersatile ora documentata tra le identità volute.
- I due rossi erano in piano.test.ts, sulle scelte dipendenti del Barbaro e sulle 30 combinazioni dello Stregone. La fusione aveva introdotto una seconda definizione di Reactive Strike con lo stesso slug e ID, rilevata da componiAtteso. Confrontata la description completa di NMWXHGWUcZGoLDKb. Conservata la definizione più completa in barbarian-1-8.json con rarità, inneschi, interruzione al critico e ambedue le regole sulla penalità da attacchi multipli. Eliminato il doppione in archetipi-chierico-guerriero.json e il richiamo ridondante nel perimetro di talenti.test.ts. La concessione del Credo resta al 9° e il talento al 6°. Dopo il fix sono passate le due prove prima rosse e tre verifiche mirate di unicità, dati e livello del Credo. Nessuna seconda esecuzione delle guardie.

- Altre 14 prove mirate verdi in atteso.test.ts e strati/regoleClasse.test.ts sulle progressioni, le concessioni delle dottrine e le attese di Mago e Ranger.
- **check:delegato verde** rispetto a 53cffa46b con --shared --no-tsc, senza audit. ESLint su 19 file senza errori o nuovi avvisi, fixture QA e cinque file di test verdi. Il controllo segnala i 119 file esterni al perimetro del banco nella fusione e lascia alla CI otto file di prove pesanti.

**Resta alla CI** il giro completo per misurare quanti PG raggiungono ogni strato, inclusi i contratti di rimozione e il browser. Nessuna suite completa, build, tsc -b, audit o giro locale.

---

## Primo giro storico su ade88cbb1

## Difetti nuovi dell’app e rischi da confermare

Da assegnare in ordine di impatto. I numeri sono osservazioni ripetute, i casi minimi sono riduzioni dei registri e del codice. Non comprendono i rilievi già assegnati.

1. **Ranger con compagno, grave e frequente.** Animal Companion (Ranger) già preso, posto al 6° o successivo per Mature Animal Companion (Ranger). R12 al 10° e R10 con Camouflage e Stealthy Companion al 14° ricevono Requires Animal Companion. PC pp. 156–162, le tre description e prerequisiti. prereqValidator cerca il talento omonimo senza suffisso. Otto requisiti letterali nel catalogo, due rifiuti verificati. Blocca costruzione, numeri, situazioni e salvataggio.
2. **Animal Skin, grave e sistematico L6–12.** B02 Animale con il talento al 6°, senza armatura né Ira. PC2 p. 81 e animal-skin.json danno esperto anche senza Ira. Grado 1 invece di 2, CA 21 invece di 23. 22 numeri. Un talento con questo testo. Il bonus di oggetto richiede invece l’Ira.
3. **Slot spesi del Mago, medio, cambio di livello con riapertura.** M01/03/04/05/12, consumare tutti e quattro i posti di 1°, scendere al 1°, riaprire, risalire. K5 e dormantSlots.ts richiedono 0/4 disponibili. Cambia dormantSlotsUsed.1 e torna 1/4, 10 scarti. Cinque specialisti, nessun altro percorso misurato con la stessa perdita. Verificare anche la spesa da UI.
4. **Magia del sangue su focalizzati, medio e frequente sulle linee interessate.** S10/11/15/16, focalizzato di base 1 al 20°, buildSpellRollData usa 1 invece di 10 per la spunta. 194 situazioni. PC pp. 298–299 e PC2 pp. 149–153. Il ramo di Elemental Fury usa lo stesso calcolo. Sei linee con danno secondo il censimento BS, quattro osservate. È distinto dal trucchetto già assegnato.
5. **Bloodline Mutation, medio e raro L20.** S02 Aberrante, tratto unico, senso poi amphibious. Non si può riusare l’indice di una casella nascosta come seconda risposta. choices.1 contiene amphibious. S01/03/04/05/06/09, 9 K1, cambiare beneficio o numero di tratti lascia damageType o traitTwo nella mappa e nell’array. PC2 e bloodline-mutation.json, contratto K1. Un talento, due dipendenze. Da verificare se il dato rimasto produce anche effetti.
6. **Focalizzati residui, medio se utilizzabili, occasionale.** M01/12 Advanced School Spell, R11 Initiate Warden. Togli e Svuota al passo, anche a risorse spese per i Maghi. K1 rileva spellcasting.focusSpells diverso da prima (10 misure). Due fonti osservate. PC pp. 155, 198, 203. Verificare l’elenco attivo e l’ordine prima di concludere che la magia sia lanciabile.

7. **Vindicator, medio e sistematico dal 5°.** Ranger con la Dedizione, ottenere Trackless Journey. War of Immortals, sezione Vindicator e vindicator.json prevedono l'alternativa fra terreno urbano e naturale. Non trovo la casella della scelta nel piano. Una variante in catalogo, R07/08/09. Nessuna misura al 5° nel giro originario. Il nuovo controllo in scelte richiede entrambe le alternative e la risposta. La verifica del solo salvataggio di R07 non prova il selettore.
8. **Energy Ward, medio, vincolato a un uso.** S06, un errore in scelte. Dopo una magia di energia diversa da un trucchetto scegliere uno degli otto tipi per la resistenza 4 + rango fino all'inizio del prossimo turno, una volta per turno (energy-ward.json). Il lettore cerca anche fra le scelte degli effetti situazionali, zero menu. Una sola definizione, riutilizzata anche fra i talenti aggiuntivi d'archetipo. Serve la scelta all'uso. Non va imposta una risposta definitiva quando si prende il talento.
9. **Cambio di classe, basso se resta solo in archivio, raro.** S01 al 1°, cambiare classe e tornare. K1 richiede che, dopo riapertura, il PG coincida con quello iniziale. Differiscono builtForClassId, focusSpells e rituals. Un caso al di fuori dei Maghi, da riprodurre separatamente dal libro di MR1. Non è dimostrata una perdita di accesso a una magia.
10. **Scelte con buchi, basso se la mappa è integra.** S03/04 al 20°, scegliere il beneficio di Bloodline Mutation e riaprire subito. K3 vede cambiare feats.29.choices.2, due misure. La serializzazione di un indice vuoto produce null. Controllare insieme al punto 5. Il caso è distinto dal talento del Credo. Un talento osservato qui, stessa famiglia di array condizionali.

Le priorità tengono conto del blocco del PG prima di ogni altra misura. I punti 5–10 includono rischi da confermare in UI. La differenza fra due archivi da sola non prova un effetto di gioco. Le fonti dei contratti sono locali. PC indica Player Core, PC2 Player Core 2. Non ho modificato l'app.

## Copertura prima delle correzioni

Giro 52731392827, punta privata ade88cbb1. Ho incrociato gli ID dei progressi di bancobs2 con le eccezioni dei singoli lavori e con il piano. Nel vecchio bancomr1 erano già presenti Familiar e il requisito del compagno. Le misure sono quelle del giro, non una previsione di quante diventeranno verdi. M, R, B, S e C abbreviano wizard, ranger, barbarian, sorcerer e cleric. I numeri degli scarti sommano livelli, viste, semi o chiavi a seconda dello strato. Le stesse cause attraversano più strati.

| Strato | PG su 156 | Scarti | Spiegazione |
|---|---:|---:|---|
| Scheda | 0 | nessuna misura | Sulle macchine 3, 9, 7, 21, 35 falliscono rispettivamente S02, M02, M06, M10, M09 durante la costruzione del campione. Il titolo Viking Shieldbearer identifica la prova contenitore. Nessuna delle cinque raggiunge il ciclo di verifica. |
| Browser | 0 | nessuna misura | Il workflow richiede la matrice salvataggio verde, con tutti i copioni completi e rigenerabili. Lavoro saltato. |
| Salvataggio | 156 | 24 | 24 copioni interrotti su dieci parti, spiegati sotto. |
| Numeri, situazioni | 156 ciascuno | 1017, 529 | Per i venti PG interrotti conta un errore iniziale per strato. Non hanno venti livelli misurati. |
| Pannelli, rimozione, copie, apertura | 136 ciascuno | 8324, 37, 6, 23 | Mancano gli stessi venti PG. |
| Comandi | 132 | 4809 | I venti più M01/04/05/08. Attesa di una finestra sul pulsante di plasmaggio. |
| Stato | 130 | 112 | I venti più S03/10/11/12/16/17 in coda alle parti interrotte. |
| Oggetti | 119 | 840 | I venti più M01/03/04/05/08/12 con adattatore senza sottoclasse e S03–06/09–13/16–17 in coda. |
| Offerta, proprietà | 108 ciascuno | 0, 13 | I venti più 28 rimasti dietro una costruzione fallita. |
| Scelte | 103 | 18 | Come offerta più M03 con Spell Mastery e R06, B09/24 e S12 nella sua stessa parte. |

I 28 aggiuntivi di offerta, proprietà e scelte sono R05, B02/06/07/08/10/11/12/13/15/21/22/23/25/26/27, S01/03/04/05/09/10/11/13/14/15/16/17. Le liste indicano l'unione degli assenti. Se nella stessa parte ci sono due PG guasti può emergere solo il primo. La differenza fra gli insiemi si spiega con le eccezioni e la posizione nella parte. Nessun timeout globale necessario per spiegarla.

### Le venti costruzioni interrotte, per prima causa nota

| PG | Causa minima | Attribuzione |
|---|---|---|
| M02/07 | L1 Improved Familiar Attunement dà Familiar, poi Pet interno. L'atteso omette la catena. | Banco |
| M06, S07/08 | Familiar al 10°, 8°, 2°. Il banco cerca le domande di un Pet acquistato per conto suo. | Banco |
| M09/10 | L1 Runelord non acquisito. | App MR4 |
| M11 | Druid Dedication al 2° insegna Nature. Al 7° il piano chiede ancora addestrato. | Banco |
| R03/04 | Favored Prey non offre il ramo. | App MR8 |
| R07/08/09 | Il banco cerca una divinità chiamata “variante 0/1/2”. | Banco |
| R10/12 | Requisito Animal Companion. | App, nuovo |
| B01 | Scouring Rage all'8°. | App BS18 |
| B16/17 | Bloodrager senza l'addestramento di partenza. Medicine esperto al 17° o al 5° non è offerto. | App BS3 |
| S02 | L20 Bloodline Mutation, posizione di una domanda nascosta. | Vedi analisi delle scelte |
| S18 | L1 Aquatic Adaptation dà Breath Control, assente dall'atteso. | Banco |

**Salvataggio.** Non c'è una causa sola. Alle venti costruzioni si aggiungono M03/04/05 e C04 (null già assegnato). Per M06 il primo errore nel salvataggio è invece il gesto del ramo. Quindi 19 arresti di costruzione, quattro rami di Rooted Wisdom senza gesto e uno schema JSON. Il controllo si ferma prima della pubblicazione della parte. Nessuna modifica alle condizioni di successo, alla verifica della punta o alla rigenerazione dei copioni.

**Correzione dell'isolamento.** Un'eccezione di costruzione conserva ID e stack. Il caso guasto non chiama la funzione di completamento. Le prove continuano con gli altri PG e falliscono sull'elenco degli interrotti, oltre che sugli scarti reali. Lo stesso criterio vale per un'eccezione durante la misura. Il recupero non trasforma in copertura una costruzione fallita e non protegge da un processo ucciso o da un timeout Vitest dell'intero file.

## Lettura degli scarti

Rinvii ai rilievi già assegnati del [primo rapporto MR](banco-mago-ranger-codex.md) e del [primo rapporto BS](banco-barbaro-stregone-codex.md). Restano nei rispettivi lavori MR1–10, BS1–18, le scelte nulle del Credo, Colpo Reattivo sotto il 9° e i testi già in seguito. Le altre regole di riferimento sono [Mago](https://2e.aonprd.com/Classes.aspx?ID=39), [Ranger](https://2e.aonprd.com/Classes.aspx?ID=36), [Barbaro](https://2e.aonprd.com/Classes.aspx?ID=57) e [Stregone](https://2e.aonprd.com/Classes.aspx?ID=62). Per la persistenza e la presentazione valgono [contratti](../certificazione/contratti.md) e gli effettivi controlli della UI.

### Pannelli e comandi

| Scarti | Causa, esempio minimo e responsabile |
|---:|---|
| 3920 | Banco. Sui 49 nuovi PG arrivati ai pannelli, venti livelli per due lingue, la riga Classe era attesa vuota. Ogni coppia mancante/in più vale due. Ora sono richiesti tutti e quattro i nomi localizzati. |
| 2640 | Banco. Sei Maghi, da uno a dieci ranghi. Lo stato di ogni preparazione è nella casella sulla sua riga. Intestazione senza caselle, controllo separato della Sorgente divina e contatore aggregato ancora richiesto per gli spontanei. |
| 720 | Banco. Split Slot e Spell Combination, 656 e 64. La seconda riga ha un comando per aggiungere o lanciare, senza tiro proprio. L'assenza del comando rimane errore. |
| 240 | Banco. Ranger con animale, carta di classe distinta da pets[], titolo con input e segnaposto localizzato. |
| 712 | Banco. S03, Blur scelto con Arcane Evolution è distintivo per il giorno. Controllare anche ogni rango pubblicato. |
| 24 | Banco. Heal, Harm e Summon negli slot ristretti, rango in h5 anziché nell'ID del gruppo. |
| 68 | Testi. Elemental Fury in italiano. |

Nei 4809 scarti comandi, 3600 riguardano il registro delle finestre. Il Mago ha cinque schede, Ranger e Stregone quattro, Barbaro quattro più una con le esplosioni. Altri 396 riguardano il badge del Chierico, 320 Battaglia e 76 Versatile. In entrambi i casi era sempre attesa Guarigione. Altri 172 sono risorse non previste, per esempio Drain Bonded Item con uno o due usi, Linked Focus e Greater Vital Evolution. Distinguere il periodo giornaliero da Bloodline Conduit per incontro. Sei titoli del compagno differiscono per i due punti finali.

I rimanenti 635 si distribuiscono tra piano 359, tab 159, Equipaggiamento 60, Incantesimi 26, scheda 15, Talenti 6, Azioni 6 e Actions 4. Del piano, 256 letture riguardano il testo del privilegio contenitore (112 Bloodline, 96 Instinct, 40 Hunter’s Edge, 8 Arcane School), 48 il repertorio di descrizioni della casella wizard-school. Ora si cerca la descrizione della scuola nella lista delle scuole e quella della sottoclasse per il contenitore. Restano sotto controllo il lessico, i paragrafi e gli elenchi. “Non hai scelto di diventare un incantatore” è italiano anche se classificato come inglese. “Danni non-weapon”, “Unarmored” e i nomi inglesi nelle risorse non si risolvono cambiando il lettore delle frequenze. Nessuna nuova eccezione di testo.

### Numeri

- Dei 1017 scarti, 20 sono le interruzioni, 614 sono dei sei Maghi arrivati in fondo. Il controllo del libro distingue fonte, appartenenza al curriculum della scuola o del ramo, quantità per rango e assenza di anticipazioni. Entrano un trucchetto, due magie di primo rango e poi una per nuovo rango fino al 9°. Teoria Unificata ha la propria magia libera in più. Il lettore dei preparati controlla separatamente numero, appartenenza al libro, unicità e posto di scuola. Le scelte libere possono appartenere allo stesso menu. MR1/2/3/5/9 restano errori, inclusi i focalizzati mancanti. M12 non deve sommare i due trucchetti della Dedizione al limite della voce di classe. I 20 Riflessi di M12 appartengono al retaggio.
- Ranger, 157 misure. 40 MR10 al 13°–20°. R11 ha 76 letture dei gradi più quattro delta perché il primo incantesimo del custode attiva la progressione. R05 ha 35 misure di Sopravvivenza dopo Greenwatch Initiate e due di Superior Sight. Verificare anche la competenza e l'iniziativa.
- Barbaro, 97 misure. B02 Animal Skin 22, B07 Invulnerable Rager 15 per l'armatura pesante che segue la media, B12 Ponygait Centaur 20 ai Riflessi, B23 Android 40 fra Diplomazia ed Esibizione. Queste ultime tre cause sono del banco.
- Stregone, 129 misure. S15 Fenice 42 e S04/05 doni secondari 56 riguardano il repertorio e i ranghi di BS5. I 6 ranghi di Divine e Primal Evolution sono BS12. Cinque delta di Bloodline Mutation richiedono resistenza 20 al tipo scelto in S03/04/05/06/09. New Moon Sarangay di S16 modifica i PF di stirpe per tutti i venti livelli. I totali per classe comprendono solo PG completi.

### Situazioni

529 in tutto. Detratte 20 interruzioni, rimangono 509 misure.

- Banco, 276. Dragon’s Rage Wings di B07/19/20 (206) e Titan’s Stature di B11 (70). La medesima regola richiede due condizioni congiunte e appare sotto ognuna. Si risale al predicato di una sola regola per tipo nei dati integrati. Due occorrenze nello stesso gruppo continuano a fallire.
- Banco, 27. I 21 scarti legati all'attivazione dell'Ira comprendono cinque di B02 (anche Unstoppable Juggernaut porta la resistenza da 3 + Cos a 8 + Cos), il cambio di Colpi dell'Animale, i danni di classe, i tipi, il +2 di Ingombro di Adrenaline Rush e i tre TS di Draconic Arrogance che valgono solo contro emozioni. Comprendono anche l'attivazione indiretta da Follow-Up Assault di B04. Altre cinque letture di B11 richiedono Goffo 1 da Giant's Stature. S04 ha Conductive Weapon, attacco 5 → 6 sulla sola copia scelta.
- App, 194 modificatori sui focalizzati (51 S10, 50 S11, 45 S15, 48 S16), sei trucchetti di S06/09/10/11/15/16 già in BS7 e sei resistenze di B03/04/06/08/09/13 già in BS8.

### Contratti, scelte e proprietà

- **Oggetti K7, 840.** C04 vale 65 riaperture con null già in carico. Le altre 775 misure di abilità o Velocità sono di B02–15, B18–21, B23–27 e S01/14/15. Si riproducono anche con una semplice armatura che non dà bonus all'abilità. Il banco assumeva una stirpe e un retaggio fissi anziché la coppia del copione. Ora l'adattatore usa l'origine effettivamente pianificata. Il Mago usa la casella della scuola anche per montare la scheda iniziale. Questo non completa l'intero oracolo indipendente di classe.
- **Stato K5, 112.** I 96 di C03/04/07/10 sono nel seguito del Credo. Dieci riguardano gli slot spesi sopra. M03 perde una misura dei posti riservati riprendendo Spell Mastery senza rifare le quattro scelte. M12 perde la maschera quando si toglie l'ultima Dedizione valida. B10/21 danno quattro esiti per il comando rifiutato e il talento mai tolto. Sudden Charge e Acute Vision dipendono da Fury, si modifica la fonte. Le ultime sei misure riguardano azioni del banco.
- **Apertura K3, 23.** C04 vale 14. Quattro B10/21 come in K5. Due S03/04 riguardano il buco nelle scelte al 20°. M12 dà anche una ripresa impossibile senza chiudere. Due misure su salvataggi mutilati dal banco sono Experienced Tracker di Greenwatch Initiate (R05) e Conceal Spell di Cunning Trickster Mask (M12). Sono concessioni scritte alla presa. K3 documenta già lo stesso limite per Ladro e Bardo. Registro aggiornato da 60 a 62, esclusivamente per la perdita artificiale del tipo talento senza percorso di rigenerazione. Non si applica al salvataggio normale, alle altre copie o alle voci RIDATE. Nessuna deroga per PG.
- **Copie K4, 6.** M01/08 quattro misure. Il posto di talento scelto da chi ha Teoria Unificata o Experimental Spellshaping vive nel salvataggio anche se ha grantedBy. M12 due differenze di customSlot sulla maschera, sia a posto vuoto sia dopo aver tolto la copia. Per il gesto a mano si cerca un posto realmente libero. Se il secondo scarto resta, verificare l'identità della copia rimossa prima di attribuirlo all'app.
- **Rimozione K1, 37.** Nove di Bloodline Mutation, dieci dei focalizzati, una di S01. Sei Maghi al cambio di classe conservano una differenza su wizardSpellbook, cinque al cambio di scuola su magie del libro e focalizzati. Da ricontrollare con MR1. Altre sei sono la mancata prova di sottoclasse per M01/03/04/05/08/12. K1 e gli scenari K2 ora usano wizard-school per la scuola invece di chiedere una classSpecialization inesistente. Restano obbligatori il confronto delle risposte e quello dei derivati.
- **Proprietà, 13.** Otto del Credo. M03 e S12 perdono le scelte di Spell Mastery e Occult Evolution perché il banco riprende il talento senza ripristinare il menu dedicato. M12 ha due casi di dipendenza e copia. Cunning Trickster Mask richiede Druid Dedication oppure Wizard Dedication. Il banco verifica che nessuna alternativa sia rimasta prima di accettare la rimozione dipendente. Una differenza di ordine di M08 con Counterspell resta da controllare dopo la correzione della fonte. Non ho escluso le differenze di ordine dal confronto.
- **Scelte, 18.** Otto di B14 sul requisito di Scouring Rage (BS18), una di S06 su Energy Ward. Cinque sulle scuole di M01/04/05/08/12 con elemental-school non riconosciuta (MR4), due su Teoria Unificata M08 (MR2) e due risposte ancora aperte di Druid Dedication M12. Per queste ultime il banco prenota Nature, sceglie dopo la presa effettiva e considera le sostituzioni. Spell Mastery si misura dalle scelte sulla voce. Offerta non ha scarti registrati nei PG completati.

### Ripresa e prossima esecuzione

Il primo intervento utile è un nuovo giro. Le parti di scheda devono mostrare un avanzamento anche quando il primo PG si interrompe. Le misure mai raggiunte potrebbero dare altri rossi. Per il browser occorre prima risolvere anche tutti i blocchi di salvataggio dell'app. Il giro usa un ingresso in scripts/giro-banco che riusa il kit QA e aggiunge ramo, maestria e specialità. Per questi gesti ripete anche i confronti a ogni salvataggio e le due riaperture. Il comando autonomo di scripts/qa non è stato modificato e non esegue questi gesti nuovi. Non ci sono dati inventati per chi non arriva al 20°.

La [ricetta](../certificazione/aggiungere-una-classe.md) include i controlli di isolamento, scelte alla fonte, risorse, lettori e copioni. Sul Mago la fonte è Player Core, pp. 195–198. Il banco verifica la regola del curriculum scelto. L'automazione della futura UI per selezionare le magie del libro e i trucchetti preparati richiederà i nuovi comandi dell'app. Nessuna concessione automatica dell'intero menu è considerata corretta.

## Test visti rossi prima del fix

- Giro 52731392827, in particolare scheda.cert.test.ts nella prova Viking Shieldbearer, salvataggio.cert.test.ts nella certificazione dei salvataggi, gli strati e i contratti nelle tabelle sopra. Ho usato i registri del giro come riproduzione iniziale, senza rilanciare il giro sul PC.
- In locale le nuove asserzioni di regoleClasse.test.ts (fra cui “K7 legge scuola e origine della rotazione”) e stampato.test.ts (“il Mago stampa il nome e le caselle per preparazione”) su scuola in K7, PF del Sarangay e nome Mago hanno fallito prima della modifica. Per parte.test.ts e libro.test.ts il primo errore era il modulo ancora assente, quindi non una prova di regressione sul comportamento. I casi su Pet, voto, congiunzione e ingresso browser sono stati aggiunti insieme al codice.
- salvataggio.cert.test.ts, prova “certifica i salvataggi” con una sola parte su 156 alla volta. M02 ha esposto prima Pet figlio, poi il posto di nono rango al 17° per Detonate Magic del corso dei Cascade Bearers. Dopo le correzioni M02 e R07 arrivano al 20°, una prova verde per esecuzione e undici fuori filtro. Nessun altro PG pesante eseguito per estendere la copertura.
- Prove mirate di parte, regoleClasse e stampato, 51 verdi. Node su browser.test.mjs e finale.test.mjs in sequenza, uscita zero. Verifica TypeScript senza emissione sui file modificati del banco con programma in memoria, nessuna diagnostica prima dell'aggiornamento del contatore del registro. Controllo completo riservato alla CI.

- test:guardie: rosso in 754 s. Una sola esecuzione con --skip-audit e --ignore-scripts per usare i dati già presenti senza rigenerarli. Principale 6453 verdi, 33 saltati e un errore in src/i18n/itDictionaryEnglishScan.test.ts, controllo dei valori italiani brevi identici all'inglese. cleric.fontVersatile è “Versatile” in en.ts e it.ts alla riga 181 già in ade88cbb1, verificato con git grep. Nessuna modifica in src/i18n. Isolati 15 verdi.
- check:delegato verde rispetto ad ade88cbb1, con --no-tsc e senza audit. 44 file nel perimetro, 11 file di test vicini verdi, fixture QA verde, ESLint senza errori o nuovi avvisi su 37 file. Quindici prove pesanti del banco rinviate al giro CI. git diff --check pulito.

## Altri lettori controllati

Piano e caselle figlie, azioni della sessione, copione, traduttore dei gesti, menu di classe, comandi di pannello, scheda, stampa, pagina quattro, tiri, risorse e salvataggio. Per i nomi ho confrontato i due ruoli della riga, pulsante e intestazione. Per le magie ho distinto concessione, libro, voce d'archetipo, preparazione e disponibilità del posto. Per gli effetti con più condizioni ho controllato il predicato della regola e il gruppo mostrato.

## Checklist

1. Rossi e prove nate insieme al codice distinti sopra.
2. Nessuna nuova stringa dell'app. Attese IT e EN per intestazioni e comandi.
3. I testi misti restano segnalati, senza escludere i nomi inglesi in blocco.
4. Risoluzione tramite catalogo o slug della voce. Non provate tutte le coppie slug e ID.
5. Soglia e anticipazione nel libro, salvataggi fino al 20°. Salti e ritorni completi da rimisurare in CI.
6. Verifiche sulle situazioni attivate e sulle condizioni congiunte. Nessuna nuova voce situazionale dell'app.
7. Nessun valore derivato scritto nell'inventario.
8. Lettori per desktop e mobile. Nessuna verifica visiva reale a 1440 e 375.
9. Controllo dei duplicati per gruppo e dei trucchetti distinti. Restano separati seconda riga e tiro.
10. Somma dei dodici conteggi non nulli verificata, 15 752. Le quantità misurano scarti e non difetti indipendenti.
11. Description complete e riscontro nei manuali disponibili, fonti richiamate sopra. Nessun testo di manuale trasferito nel repo.
12. Il secondo esame di M02 ha rivelato due ostacoli dopo il primo. Il controllo dei salvataggi distingue interruzioni, gesto mancante e schema.
13. Casi omologhi e portata osservata elencati per causa. Le corrispondenze testuali nel catalogo sono candidati.
14. Test mirati locali. Suite, build, audit, tsc -b e giro completo omessi come richiesto.
15. Lettori elencati nella sezione precedente. L'ingresso browser è limitato al giro CI.
16. Verificati distinzione delle fonti, posti di copie e chiavi delle condizioni. Nessuna modifica a localStorage dell'utente o a chiavi React.

## Non verificato

Servono la CI a 156 PG, il browser reale, il nuovo flusso di selezione del Mago, i contratti sotto i blocchi e una verifica di gioco degli effetti residui. Lo schema K7 indipendente di classe rimane parziale. Nessuna percentuale di successo dopo il fix è ricavabile da due riproduzioni locali. Nessun commit.
