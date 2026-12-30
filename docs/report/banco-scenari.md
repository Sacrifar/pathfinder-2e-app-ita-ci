# Banco, passo 5: scenari per le regole mai toccate

## Esito

Completo, con i limiti scritti in «Non coperto» e «Non verificato». Ramo `claude/banco-scenari` da `c5b9c926b`, nessun push. Solo banco e prove: nessuna correzione all'app.

- **8 PG nuovi**, scelti dalla misura: 4 Ladri e 4 Bardi, ognuno con stirpe, retaggio, background e sottoclasse diversi. Nei 57 copioni precedenti cambia solo il campo `giro` del comando `repertorio` dei 20 Bardi, che varia gli incantesimi imparati. Senza quel campo l’impronta resta identica. Una prova separata verifica il giro di tutti i 24 Bardi a ogni livello.
- **Meccanismi toccati: da 194 a 320 su 892** (tabella sotto). Quelli mai toccati con probabilità di almeno il 20% scendono da 78 a 47.
- **Incantesimi nei repertori: da 44 a 424 diversi**; quelli con varianti da 1 a 18 (gli occulti comuni con varianti sono 19).
- **Errori veri dell'app: 11.** Restano rossi, senza eccezioni.

### Errori veri

| # | errore | gravità | probabilità giocando | caso minimo |
|---|---|---|---|---|
| 1 | Familiarità con le Armi Elfiche (Elven Weapon Familiarity) ignora l'arco lungo e l'arco corto **compositi** | media: attacco troppo basso, e manca la specializzazione critica | alta per un elfo arciere | Mago elfo col talento: arco corto grado 2 + livello, arco corto composito grado 0. Oppure bard-22 dall'11°: la specializzazione critica c'è per l'arco corto e non per il composito |
| 2 | Il Nano non riceve il pugnale del clan gratuito | bassa: un oggetto da aggiungere a mano | certa per ogni Nano | crea un Nano di 1°: nell'inventario non c'è. rogue-39, 1°-6° (poi prende Clan Pistol, che lo sostituisce) |
| 3 | Sensi Animali (Animal Senses, Ferino) offre e dà la scurovisione a chi non ha la visione crepuscolare | bassa/media: un senso che non spetta | media per un Ferino | rogue-41, 1°: Tanuki senza visione crepuscolare, risposta «scurovisione» accettata |
| 4 | Goblin Pancia di Ferro (Irongut): il successo diventa critico su **ogni** tiro salvezza contro ciò che si ingerisce, non solo su Tempra | bassa: quasi tutti quei tiri sono già di Tempra | bassa | bard-21, qualsiasi livello: tiro su Volontà con «ingerito» e «dà Nauseato» accesi |
| 5 | Lifeblood's Call (orco, 13°): con Ferito 2 o Condannato 2 davvero attivi il pannello mostra anche una riga per quel valore che, accesa, non cambia nulla | bassa: riga inerte, il numero è già giusto | bassa | rogue-40 al 13° con Ferito 2: la spunta dà già +4; la riga in più non fa niente |
| 6 | Elemental Wrath (elfo, 1°): fra gli effetti situazionali compare «Il tipo di danno diventa {item\|flags.system.rulesSelections.element}» | bassa: testo grezzo di Foundry a schermo, in tutte e due le lingue; il danno è giusto | certa per chi ha il talento e ha scelto l'elemento | bard-22 al 1°, elemento «acido»: tab Difesa |
| 7 | Pannello Piano in italiano: la **descrizione dei privilegi di stirpe** è sempre in inglese (il nome è tradotto) | media: testi interi in inglese | alta: 50 privilegi di 36 stirpi, fra cui le comuni Nano, Halfling e Leshy | bard-24 al 1° (Animal Attack, Awakened Form, Awakened Mind) |
| 8 | Background Student of Archery in italiano: il testo dice «Wintershot», l'oggetto nel catalogo si chiama «Colpo d'Inverno» | bassa: nome incoerente in una frase | bassa | bard-24 al 1°, descrizione del background |
| 9 | Finestra del talento in italiano, «Talenti concessi»: un **oggetto** concesso ha il nome inglese | bassa: un nome in inglese, sotto un titolo che parla di talenti | media: fino a 27 talenti danno un oggetto fisso | rogue-39 al 7°: Pistola del Clan mostra «Clan Pistol» |
| 10 | Dono del Crepuscolo (Gift of Dusk) in italiano: le creature citate restano in inglese, «crei una Greater Shadow» | bassa: due nomi in inglese | bassa | bard-21 al 7°, dettaglio dell'incantesimo |
| 11 | Con Forza −1 l'armatura leggera a Forza richiesta +0 non dà la **penalità di prova −1** | media: Acrobazia, Atletica, Furtività e Ladrocinio più alte di 1 | alta per chi ha Forza 8 (stirpi con difetto di Forza, molti incantatori) con Leather Armor, Leaf Weave, Leather Lamellar o Rattan Armor | bard-23 (Gnomo, Forza 8) con Leather Armor al 4°: Acrobazia 9 invece di 8 |

1. La description nomina «Composite Longbows» e «Composite Shortbows»; la regola grezza di Foundry elenca solo `item:base:longbow` e `item:base:shortbow`, e l'app la segue alla lettera. Nel Player Core i compositi sono armi base a sé.
2. `ancestry-features/dwarf/clan-dagger.json` dà l'oggetto con un `GrantItem` che dipende da una scelta mai posta. `docs/report/sf2-dinamo-sterling.md` lo aveva già visto e lasciato com'era; non è fra le decisioni dell'utente.
3. Il testo del talento: «You must have low-light vision before you can gain darkvision with this feat». La regola grezza non ha quella condizione.
4. La description dice «a success on a Fortitude save»; la regola grezza agisce su `saving-throw`.
5. `src/utils/situationalEffects.ts`, circa r. 1255-1275: il gruppo nasce per ogni spunta richiesta da un `AdjustModifier`, anche se è una condizione già attiva. È contro la decisione «nel pannello solo voci che lì si attivano davvero».
6. `src/utils/situationalEffects.ts`: a r. 1154 la guardia risolve il segnaposto con la scelta fatta e lascia passare la riga, ma `describe` (r. 671) ci scrive `rule.value` grezzo. La riga è anche un doppione: il tipo scelto lo applica già `src/utils/elementalWrath.ts` sul trucchetto innato.
7. `levelFeatures` (`src/data/index.ts`, r. 114-130) ha `nameIt` ma nessun `descriptionIt`, e `levelSections.ts` (circa r. 882-893) passa sempre `feature.description`. Servono i 50 testi tradotti e la lettura del campo. I nomi erano stati corretti con B709, le descrizioni no.
8. `src/data/i18n/backgrounds.it.json`, voce Student of Archery; il nome dell'oggetto è in `equipment.it.json`.
9. `src/components/desktop/FeatBrowser.tsx`, r. 907-921: il nome si traduce solo per talenti e azioni (`resolveGrantedFeat`, `findGrantedAction`); per un `equipment-srd` resta quello dell'uuid.
10. Il testo italiano cita la creatura con un collegamento senza etichetta (`@UUID[….Actor.Greater Shadow]`) e il nome mostrato è quello inglese, anche se «Ombra Superiore» esiste già fra i nomi delle creature. In `spells.it.json` i collegamenti di questo tipo sono 27: altri incantesimi possono avere lo stesso difetto (non controllati uno per uno).
11. `getArmorPenalties` in `src/utils/armorPenalties.ts`: `strengthMet = requirement <= 0 || strMod >= requirement` legge «+0» come «nessun requisito». Player Core p. 271 (r. 20868-20880): la penalità cade se il modificatore è pari o superiore al valore indicato, e −1 non lo è. Va distinto il valore 0 dal valore assente. Nessuna decisione dell'utente lo riguarda.

Causa comune di 1, 3 e 4: il testo e la regola grezza di Foundry non dicono la stessa cosa, e l'app legge la regola. Si correggono in `fixKnown*` (`errataSystem.ts`), non in `src/data/pf2e/`.

**Osservazione, non un errore**: Fey Fellowship permette di Fare Impressione subito con −5; la scheda lo dice solo nel testo.

**Dove il giro in CI sarà rosso per questi errori**

| riga del giro | PG | errori |
|---|---|---|
| numeri | rogue-39, rogue-41, bard-21, bard-22 | 2, 3, 4, 1 |
| situazioni | rogue-40 | 5 |
| oggetti | bard-23 | 11 |
| comandi | rogue-38, rogue-39, bard-21, bard-22, bard-24 | 7; 7 e 9; 10; 6; 7 e 8 |
| comandi, attesi e non provati | bard-06, bard-20 | 10: hanno lo stesso incantesimo |
| comandi, da decidere | bard-14 | «focus telecinetico» in Trasporto Telecinetico: vedi «Decisioni richieste» |

Attesi di `comandi` sui Bardi vecchi: ho passato allo stesso rilevatore i testi italiani di tutti i 424 incantesimi dei repertori, e segnala solo Dono del Crepuscolo e Trasporto Telecinetico.

**Rossi già noti, non contati qui**: i 19 di `claude/codex-offerta`. I 2 di `docs/report/banco-sequenze.md` sono già corretti nella base: le sequenze sono tutte verdi.

## La misura

La misura di partenza è stata consegnata a parte. Meccanismo = tipo di regola più ciò su cui agisce, o una proprietà del dato (`banco/varieta.ts`), sui soli JSON grezzi.

| categoria | voci usate prima → dopo (esistenti) | meccanismi toccati prima → dopo (esistenti) |
|---|---|---|
| stirpe | 1 → 9 (54) | 7 → 26 (33) |
| retaggio | 1 → 9 (357) | 2 → 27 (71) |
| background | 1 → 9 (547) | 5 → 19 (47) |
| talento di stirpe | 27 → 67 (1696) | 24 → 64 (126) |
| talento generale o di abilità | 220 → 220 (387) | 40 → 40 (55) |
| talento di Ladro o Bardo | 204 → 204 (204) | 33 → 33 (33) |
| talento di archetipo | 15 → 15 (2097) | 8 → 8 (119) |
| incantesimo | 69 → 449 (2036) | 35 → 43 (45) |
| oggetto | 18 → 31 (6003) | 30 → 44 (197) |
| effetto da attivare | 3 → 7 (1969) | 10 → 16 (166) |
| **totale** | | **194 → 320 (892)** |

La colonna «incantesimo» conta anche quelli delle dedizioni e dei talenti, perciò è più alta dei soli repertori. «Toccato» vuol dire che un PG ha quella voce e i suoi numeri passano negli strati; non che ogni suo ramo sia provato.

### I PG nuovi

| PG | sottoclasse | stirpe | retaggio | background |
|---|---|---|---|---|
| rogue-38 | Thief | Leshy | Aiuvarin | Animal Whisperer |
| rogue-39 | Scoundrel | Nano | Strong-Blooded | Acolyte |
| rogue-40 | Mastermind | Orco | Battle-Ready | Artisan |
| rogue-41 | Avenger | Tanuki | Ferino | Curse-Marked |
| bard-21 | Polymath | Goblin | Irongut | Martial Disciple |
| bard-22 | Trickster | Elfo | Seer | Acrobat |
| bard-23 | Zoophonia | Gnomo | Sensate | Artist |
| bard-24 | Warrior | Animale Risvegliato | animale nuotatore | Student of Archery |

`scegliOrigini` prende ogni volta l'origine che aggiunge più meccanismi non ancora toccati, pesati per probabilità. I talenti di stirpe si scelgono allo stesso modo. Nessun nome è scritto a mano.

### Repertori

Ogni Bardo parte da un punto diverso dell'elenco: bard-N comincia N−1 giri più avanti, sempre lo stesso a ogni lancio.

| | prima | dopo |
|---|---|---|
| incantesimi diversi, 20 Bardi del piano | 44 | 403 |
| incantesimi diversi, tutti i Bardi | 44 | 424 (24 Bardi) |
| di cui con varianti | 1 | 18 |

## File e comportamento

- `banco/varieta.ts` (nuovo): il catalogo dei meccanismi e le probabilità. `banco/vari.ts` (nuovo): scelta delle origini e `pianoCompleto`, che mette gli 8 PG in coda alla loro classe.
- `banco/{piano,azioni,inventario,sessione,copioneBrowser}.ts`: il copione sa scegliere stirpe, retaggio, background, le loro domande e il giro del repertorio.
- `oracolo/origine.ts` (nuovo): che cosa danno le origini, scritto a mano dalle descrizioni. Una fonte senza voce lancia un errore. `strati/origine.ts` (nuovo) legge la scheda e confronta; il confronto gira dentro lo strato numeri.
- `strati/sequenzeOggetti.ts` (nuovo): rune di arma e armatura, effetti su Velocità, taglia e condizioni, bacchetta, pergamena, bastone. Due righe nuove in `PARTITE`: rogue-41 al 9° e bard-23 all'8°.
- Strati e contratti già esistenti: usano `pianoCompleto` e hanno perso le ipotesi «è un Umano» (pugno, sensi, copie dei talenti dati dal retaggio, ordine delle voci date dall'origine, competenza senza addestramento).
- Tre controlli troppo stretti, corretti con una prova ciascuno; non sono eccezioni:
  - `strati/salvataggio.ts` ammette `slotType: 'bonus'` solo con `source: 'bonus'`: è il formato voluto da B723, che il tipo TypeScript non elenca;
  - `strati/volatiliJson.ts` tratta l'id del talento dentro un bonus o una difesa come quello del talento, che l'apertura riscrive in slug;
  - `src/audit/testoIt.eccezioni.ts`: «alternative» e «designate» sono anche parole italiane.
- `scripts/giro-banco/matrice.mjs`, `prove.json`, `docs/COMANDI.md`, `docs/audit/INVENTARIO-COPERTURA.md` e il suo generatore: 65 PG, 8 parti di sequenze.

**Tempo in CI**: stima 30-31 minuti contro i 27 di oggi (il 14% di PG in più e 2 parti di sequenze, sulle stesse 36 macchine). I PG nuovi costano quanto i vecchi: nella riga più lenta, comandi, 520-800 secondi contro gli 844 di bard-01 sullo stesso PC. È una stima, non un giro fatto.

Altri lettori controllati: chi usa il piano (`strati/*`, `contratti/*`, `banco/copioneBrowser.ts`, `scripts/qa/certificazione.mjs`, `scripts/giro-banco/*`).

### Valori attesi nuovi, da controllare

| regola | valore atteso | fonte |
|---|---|---|
| PF, Velocità, taglia, visione della stirpe | dal JSON grezzo della stirpe | `ancestries/*.json` |
| pugnale del clan | uno gratis, o la pistola con Clan Pistol | Player Core p. 43; `clan-dagger.json` |
| scurovisione | comprende la visione crepuscolare | Player Core p. 433 |
| Goffo dalla taglia aumentata | tiri e CD di Destrezza −1 | Player Core p. 442 |
| rune fondamentali | potenziamento +1/+2 all'attacco o alla CA; striking 2 o 3 dadi; resilienza +1 ai tiri salvezza; bonus di oggetto, non si sommano | GM Core p. 224 e 236 |
| bastone | cariche pari al rango dello slot più alto; uno slot aggiunge il suo rango; nuove ogni giorno | GM Core r. 16698-16718 |
| bacchetta | una volta al giorno; il secondo lancio la rompe o la distrugge | GM Core r. 17070-17085 |
| pergamena | si consuma | `scroll-of-1st-rank-spell.json` |
| ogni retaggio, background e talento di stirpe dei PG nuovi | la sua voce in `oracolo/origine.ts` | la description del suo JSON |

## Non coperto, e perché

- **Archetipi**: 111 meccanismi su 119. I PG ne prendono 15 su 2097; servirebbero PG costruiti sugli archetipi. È il buco più grande rimasto fra le scelte del personaggio.
- **Oggetti**: 153 su 197. Restano fuori talismani, bombe, veleni comprati, elisir (tranne tre mutageni), trappole portatili, spellheart, materiali preziosi, armi e armature magiche specifiche, oggetti maledetti. Il banco sa equipaggiare, incidere e lanciare; per questi servono gesti e attesi uno per uno.
- **Effetti da attivare**: 150 su 166, fra cui forme di battaglia, aure e quasi tutte le resistenze date da un incantesimo.
- **Rituali**: nessuno. Il PG non li «impara» e il copione non ha un gesto per lanciarli.
- **Background fuori portata** (`fuoriPortata`): quelli con aumenti diversi da «due a scelta più uno libero» e quelli il cui talento dipende da un'altra scelta.
- **Una sola risposta** per le domande che apre solo un'origine nuova (Sensi Animali, Animal Swiftness, Elemental Wrath, Awakened Magic, abilità del background). La prova 13 di `scelte.cert.test.ts`, che pretende due risposte diverse per ogni domanda, per queste non vale.
- **Talenti con risposta scritta a mano dal giocatore**: non scelti per i PG nuovi.
- **Solo testo, senza un numero da confrontare**: Solar Rejuvenation, Vivacious Conduit, Sheltering Slab, Awakened Stride, Learn by Watching, i PF temporanei di Heroes' Call, lo stadio ridotto di Strong-Blooded, Grasping Reach, parlare con gli animali della propria specie, i PF non curabili del Mutageno di Mercurio.
- **Bacchetta sovraccaricata**: provato il caso «rotta», non «distrutta».
- **Misure non giudicate**. Nel contratto oggetti l'oracolo generale lascia senza giudizio tutte le misure di bard-24 dal 1° al 20° per Awakened Animal e Swimming Animal. Restano i confronti indipendenti del contratto e le formule di numeri. Per bard-22 il vuoto dal 9° dovuto a Elven Instincts è affrontato nella revisione in fondo. Restano anche Colpi di alcuni PG nuovi e, nelle sequenze, il Colpo col bastone e Acrobazia di bard-23 e Furtività di rogue-41.

## Comandi eseguiti

- `npx tsc --noEmit -p tsconfig.json`: 0 errori. `eslint` sui file toccati: 0 errori.
- `npx vitest run src/certificazione`: 1000 prove, tutte verdi dopo aver corretto un import di `oracolo/origine.ts` che la guardia della cecità aveva fermato.
- `node --test scripts/giro-banco/*.test.mjs`: 170 prove, 168 al primo giro; i due conteggi da 15 a 17 PG corretti e `finale.test.mjs` ripetuto per intero (163 su 163).
- `src/audit/testoItLib.audit.test.ts`: 66 verdi.
- Difetti sintetici e prove «minimo» di situazioni, sequenze, origine, oggetti, volatili, salvataggio, scheda: verdi.
- `test:guardie`: esito tutto verde, in 533 secondi.
- Strati e contratti, un PG per volta (`CERT_PARTI=65`):

| riga | PG nuovi provati | PG vecchi provati |
|---|---|---|
| numeri, situazioni | tutti e 8 | bard-01, bard-12 |
| scelte | tutti e 8 | rogue-01 |
| scheda, comandi e pannelli | tutti e 8 | comandi: bard-01 |
| proprieta | rogue-38, rogue-39, rogue-40, rogue-41, bard-21, bard-22, bard-23, bard-24 | rogue-01 |
| salvataggio (senza Chromium) | tutti e 8 | |
| oggetti | tutti e 8 | |
| apertura | rogue-39, rogue-40, bard-22, bard-23, bard-24 | bard-01 |
| copie | rogue-39, rogue-41, bard-22, bard-24 | bard-01 |
| stato | rogue-38, rogue-40, bard-21, bard-22, bard-24 | bard-12 |
| rimozione | rogue-40, rogue-41, bard-21, bard-23 | bard-12 |
| offerta | rogue-40, bard-21, bard-24 | |
| sequenze | rogue-41 al 9° (30 scenari, 224 passi), bard-23 all'8° (24 scenari, 153 passi) | le sei righe di prima |

I rossi rimasti sono quelli della tabella «Dove il giro in CI sarà rosso».

## Checklist

1. Test rosso prima del fix: sì, sui difetti sintetici; elenco sotto.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa dell'app.
3. Nomi inglesi nell'interfaccia: n.a. per il codice consegnato; il banco ne ha trovati cinque nell'app (6-10).
4. Slug e `_id`: sì, `volatiliJson.ts` riconduce allo slug anche gli id dei bonus `feat:<id>:…`; l'oracolo legge per nome e slug.
5. Livello: sì, i PG nuovi passano dal 1° al 20° e i contratti salgono e scendono.
6. Righe inerti nel pannello: n.a.; trovata una nell'app (5).
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, lo strato comandi li apre entrambi sui PG provati.
9. Doppia applicazione: n.a. per l'app; rune, talismani ed effetti dello stesso tipo sono provati insieme nelle sequenze.
10. Il report dice quello che fa il codice: sì, conteggi rifatti sul codice finale con lo script della misura.
11. Regola dal manuale: sì, tabella «Valori attesi nuovi».
12. Giro di critica: sì. Rotte e corrette: l'ipotesi «ogni PG ha il pugno», l'ordine delle voci date dall'origine, il conto dei talenti dati dal retaggio.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i test ordinari di `src/certificazione` e quelli di `scripts/giro-banco`; gli strati pesanti solo a campione.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: sì, un test controlla che id e origini dei PG nuovi siano distinti.

## Test visti rossi prima del fix

Nessuna correzione all'app. Ogni meccanismo nuovo ha una prova che inserisce l'errore e pretende il rosso:

- `strati/origine.cert.test.ts` › «ogni fonte dell'origine tolta dalla scheda fa diventare rosso il confronto» (uno per PG); «taglia, Velocità, PF, colpi, resistenze…»; «due Bardi in fila imparano incantesimi diversi…»: con lo stesso giro il repertorio torna uguale.
- `strati/sequenze.cert.test.ts` › quattro prove «minimo …»: rune sommate a un altro bonus di oggetto, dadi di striking, Goffo e Velocità, bacchetta/pergamena/bastone.
- `strati/situazioni.cert.test.ts` › 17c e 17d; `strati/situazioni.test.ts` › danno dopo il lancio.
- `contratti/oggetti.cert.test.ts` › «origini: Martial Experience persa, e il pugno dato a un Animale Risvegliato».
- `strati/scelte.cert.test.ts` 13 e `strati/proprieta.cert.test.ts` 01: estese ai talenti dati dal retaggio.
- `banco/vari.test.ts`: cambia la misura e pretende un'altra scelta.
- `strati/volatili.cert.test.ts` (id del talento nelle difese), `strati/salvataggio.cert.test.ts` (`slotType`), `strati/scheda.cert.test.ts` (parole italiane uguali all'inglese): ognuna ha anche il caso che deve restare rosso.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: nessuna modifica all'app. Per vedere gli errori: 1, 2 e 5 a scheda aperta con i casi minimi della tabella.

## Non verificato

- **Il giro intero** non è stato lanciato: tocca alla CI. Il tempo è una stima.
- **Strati provati a campione** (tabella in «Comandi eseguiti»). Dei 20 Bardi vecchi col repertorio nuovo sono passati solo bard-01 e bard-12: altri possono dare rossi nuovi, soprattutto in `comandi`.
- **Ripetizione in Chromium** dei PG nuovi: mai lanciata.
- `offerta` con `CERT_PARTI=65` ha un rosso che dipende solo da quel numero di parti («talenti dei dati» 0 > 0); in CI le parti sono 6.
- Le regole sono lette da JSON e manuali .txt; per l'errore 1 il testo del JSON basta, Archives of Nethys non è stato consultato.

## Decisioni richieste

1. Se correggere gli undici errori, e con quale priorità (consiglio: 11, 1 e 7, poi 6 e 3, poi gli altri).
2. «focus telecinetico» in Trasporto Telecinetico: tradurlo («fulcro telecinetico», consigliato) oppure ammettere «focus» come parola italiana nel rilevatore. Finché non si decide, bard-14 è rosso in comandi.

## Revisione del banco dopo `b65e43dfd`

Il giro CI `bancoscen1` sulla punta `e7246ce38` precede le correzioni dell'app. Oltre agli scarti dell'app, ho riprodotto i due rossi del banco e verificato le correzioni sulla stessa prova che falliva.

- **Rimozione**. Prima l'impronta iniziava con `554f058e22b5`. Omettendo solo `giro` dai comandi `repertorio`, i 57 copioni tornano all'impronta storica `a4b2abf5b46a…`. Il controllo separato richiede un comando per livello e i giri 0–23 in ordine di Bardo.
- **Apertura**. Il caso di `tipiDiVoce.cert.test.ts` si fermava sostituendo Ambitious Human. Nessun altro retaggio umano è privo di regole. Se manca un'alternativa senza regole, `altraOrigine` accetta anche sole resistenze passive, sempre senza talento associato. Wintertouched Human soddisfa il requisito. Le asserzioni su Fleet e sul ripristino delle concessioni sono invariate.
- **Origine**. Prima del fix la nuova prova su bard-23 non vedeva nessuna delle sei aggiunte alla scheda. Ora scalata, volo, innato, immunità, Clan Dagger e oggetto col nome del retaggio danno ciascuno lo scarto previsto. Si contano anche i doppioni. Per rogue-39 il copione prevede Atletica leggendaria e l'oracolo applica Quick Climb e Quick Swim alla Velocità sul terreno (Player Core, righe 20091–20102 e rispettivi JSON). Per rogue-40 Bullhorn e Daze vengono da un altro talento, Minor Magic. Gli innati attribuibili a un talento estraneo all'origine restano fuori dal suo elenco. `NOTI` e l'eccezione di Animal Senses erano già stati rimossi in `b65e43dfd`.
- **Flaming**. Prima del fix la sequenza restava verde togliendo il solo `+1d6 fire` dalla formula. Ora spunta la runa sulla spada e confronta i dadi aggiuntivi e i tipi letti dalle icone con i termini dell'oracolo, anche al cambio di striking e alla rimozione. Il guasto dà rosso al passo 4. La prova copre il Colpo a segno (GM Core p. 237, `equipment/flaming.json`). Il persistente sul critico resta fuori.
- **Elven Instincts**. Dal 9° di bard-22 l'oracolo generale applica il +2 di circostanza solo all'iniziativa con Percezione. La prova verifica che la Percezione ordinaria resti invariata e che il bonus non si sommi a Incredible Initiative. La precedenza a parità di tiro descritta in `elven-instincts.json` non cambia il modificatore e resta fuori.
- **Tempi**. `bancoscen1` (giro `52556813336`) era rosso. I 15 strati con avanzamento riportano 65/65 PG distinti e tutte le 282 durate sono positive. La matrice e i costi di partenza coincidevano con la punta del giro. Poiché `costi.mjs` accetta solo un giro verde, ho eseguito in memoria la sua parte di calcolo sulle `durateMs` originali, senza modificare lo strumento né l'esito. In `costi.json` ci sono 262 costi normalizzati su 36 macchine, con fattori da 0,72 a 1,48. Browser e salvataggio sono separati. Sono stime per distribuire il lavoro, da aggiornare dopo un giro verde.

### Verifiche della revisione

Un comando alla volta, un solo processo Vitest per il banco. Per i pacchetti «difetti» ho usato i file e i filtri di `matrice.mjs`, parte 0 di 42 come in CI.

- `piano.test.ts`, `vari.test.ts`, `calcola.test.ts` insieme, 209/209 verdi. Matrice (`finale`, `inventario`, `workflow`), 176/176 verdi. Le tre prove nuove sono in `prove.json`.
- `numeri` con `CERT_PARTI=65`, parti 37–40 e 61–64, un PG per volta. Verdi rogue-38…41 e bard-21…24 dal 1° al 20°.
- `sequenze` con 65 parti, indici 6 e 7. Verdi rogue-41 al 9° in inglese (30 scenari, 224 passi) e bard-23 all'8° in italiano (24 scenari, 153 passi). La spada è giudicata in entrambi. Nel corso delle sequenze restano senza giudizio per rogue-41 Furtività, Occultismo e le Sapienze di Absalom e Biblioteca. Per bard-23 restano il Colpo col Bastone del Bibliotecario, Acrobazia, Atletica, Artigianato, Sopravvivenza e le Sapienze di Absalom e Arte.
- `oggetti` su bard-22, parte 62 di 65. Verdi 80 prove di armatura e 80 d'arma. L'oracolo generale giudica grado, CA e Velocità per tutte le armature. Restano mascherate 292 misure di abilità e 96 Colpi per Martial Experience, 60 dei quali anche per Elven Weapon Familiarity. I confronti indipendenti restano attivi.
- Pacchetti «difetti» verdi. Apertura con tipi di voce 23/23, rimozione 26/26, numeri con origine, situazioni e volatili 94/94, sequenze 16/16, oggetti 31/31. Anche `proprieta.cert.test.ts` è verde, 14/14.
- Come da brief non ho eseguito `test:guardie`, audit, suite completa, build o giro integrale. Nessuna prova nel browser in questa revisione.
- `npm.cmd run check:delegato -- --base HEAD --allow "<elenco esplicito>"` senza `--audit` né `--cert`. Zero errori TypeScript e lint, nessun avviso nuovo, fixture QA e test vicino verdi. I quattro file indicati dall'avviso sono rimozione, origine, proprieta e sequenze, provati separatamente come sopra.
- Per lasciare intatte le cache preesistenti ho disattivato la cache nelle due configurazioni Vitest e diretto la cache incrementale TypeScript nello scratchpad solo durante il controllo. L'elenco includeva i 13 file consegnati e queste tre configurazioni temporanee. Ho ripristinato le configurazioni (per `tsconfig.json` senza newline finale, scrittura dei byte originali tramite API di file, senza shell), eliminato la cache temporanea e verificato `git status` e `git diff --check`. Nessun commit.

```text
ESITO: VERDE, NON lanciate: 4 del banco
```

- **Sensi Animali, 29 dicembre.** L’atteso di `listeInterne` richiede visione crepuscolare prima di offrire scurovisione (Ancestry Guide p. 80). Contano la stirpe e le copie precedenti. Il difetto sintetico, visto rosso prima della correzione, rileva sia l’offerta indebita all’Umano sia l’omissione per l’Elfo o la seconda copia. Nessuna eccezione.
- Verdi `offertaVersi` (indice 1 di 4, 10/10), `catalogo` (indice 0 di 2, 12/12) e i tre controlli di classificazione in `prove.json`. `check:delegato` senza `--audit` segnala `offertaVersi`, eseguito separatamente. `ESITO: VERDE, NON lanciate: 1 del banco`
