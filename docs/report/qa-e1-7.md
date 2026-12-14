# QA E1, settimo giro: fix #327

Base: `origin/lavoro/migliorie-6` a `8ad758dc3`, dati rigenerati, server riavviati. Server 5182 (giocatore, login valido); sul 5181 (GM) ho controllato solo che il login fosse valido. Interfaccia in italiano, pannello browser con finestra emulata a 1440×900 e 375×812.

## Esito

**Gli otto punti passano nelle prove fatte, a 1440 e a 375.** Fuori lista c'è un difetto serio, precedente a #327: **comprare un'arma che si ha già toglie i soldi e non aggiunge niente**.

| # | Punto | 1440 | 375 |
|---|---|---|---|
| 1 | «Ricordare Conoscenza» nelle descrizioni | OK | OK (i tre bastoni) |
| 2 | Spunte delle carte spente dopo «Riponi» e reimpugnatura | OK | OK |
| 3 | Distanze in metri (Sfoglia, Negromante, Mutaforma) | OK | OK |
| 4 | Nomi italiani nel titolo del tiro | OK | OK |
| 5 | Pulsante intero nello zaino | OK | OK |
| 6 | Resto in monete piccole | OK | OK (due casi) |
| 7 | Rune: scendere costa 0, salire costa la differenza | OK | OK |
| 8 | Ricontrollo del giro 6: bastone e bonus fissi | OK | OK |

## Dettaglio

### 1. «Ricordare Conoscenza»
- Bastone base, Superiore e Maggiore: descrizioni aperte dall'elenco dell'equipaggiamento della scheda, a 1440 e 375: «Ricordare Conoscenza» in tutte e tre, anche per le copie aggiunte prima del fix.
- A 1440 in Sfoglia: talento Instructive Strike (Colpo Istruttivo), incantesimi Join Pasts e Pocket Library, Bastone Maggiore: tutti «Ricordare Conoscenza». Nelle pagine aperte nessuna forma «Richiamare», «Rievocare», «Recuperare» o plurale.
- «Nessuna dice»: **ricerca sui file**, non a schermo. In `src` (esclusi i dati Foundry) resta una sola occorrenza, in `translations.ts`: è la frase «recuperare conoscenze dimenticate», non il nome dell'azione.

### 2. Spunte sulle carte
Nella stessa vita della pagina (nessun ricaricamento), a 1440 e a 375: «+1 Colpo di ritorno» sul Ramo Deviante e «+1d6 Arco del Giuramento» sull'Arco, con la riga del bersaglio accesa. Accese, le due carte riposte, reimpugnate da «+ Aggiungi arma» → «Aggiungi gratis»: **tutte e due spente**. Nessuna copia doppia dell'arma. Riaccesa, la spunta del Ramo entra nel tiro seguente e poi si spegne.

### 3. Distanze in metri
- **Sfoglia → Stirpi:** a 1440 Anadi 7,5 m, Nano 6, Elfo 9, Catfolk 7,5, Carnedeforme 7,5, Marinide 1,5, Strix 7,5, Centauro 9, Spiritello 6; a 375 Anadi, Nano, Elfo, Umano. La pagina non scorre in orizzontale.
- **Negromante** (PG di prova): «Crea Schiavo … 4,5 m», gittate 9 m, «Velocità 4,5 m» nella scheda Schiavi; a 375 nessun «ft» o «piedi» nelle schede aperte.
- **Mutaforma:** dodici velocità nelle carte del tipo («+3 m terra», «+4,5 m volo», «+7,5 m nuoto»…), a 1440 e 375. Anche le righe del pannello situazionale sono in metri.

### 4. Titolo del tiro
| Titolo visto | 1440 | 375 |
|---|---|---|
| «Attacco: Ramo Deviante (+1 Colpo di ritorno)» | sì | sì |
| «Tiro del danno: Taglia-Cani (…) (+1 Pugnalata alle spalle)» | sì | sì |
| «Tiro del danno: Scimitarra (…) (+1 Vigorosa (2° attacco))» | sì | sì |
| «Tiro del danno: Lancia da Cavaliere (…) (+1 Giostra)» | sì | sì |
| «Attacco: Pugno (Tocco Spettrale)» | sì | sì |
| «Tiro del danno: Pugno (Tocco Spettrale) (…)» | sì | non tirato |

«(…)» è l'icona del tipo di danno. Per il Tocco Spettrale ho usato un barbaro con Istinto dello Spirito, in Furia, con «Furia spirituale» spuntata (scheda Azioni). «(Ghost Touch)» non è comparso.

### 5. Zaino
Fasce da Pugno di Drago dentro lo zaino, «Rimuovi dal Contenitore»:

| | Riga: dal bordo destro del riquadro | Pulsante: dal bordo destro della riga | Misura del pulsante | Scorrimento orizzontale |
|---|---|---|---|---|
| 1440 | 10 px dentro | dentro (79 px) | 24×24 | no |
| 375 | 9–10 px dentro (due misure) | dentro (46–48 px) | 44×44 | no |

A 375 do solo le distanze interne: nel pannello browser nascosto lo scorrimento tra le schede del telefono resta a metà e le coordinate assolute cambiano da una misura all'altra (box con bordo destro a 395 e poi a 375). In una schermata a riquadro fermo il pulsante si vede intero.

### 6. Monete
Il Pugnale era già posseduto in tutte le prove; l'Arco Lungo era nuovo a 1440 e già posseduto a 375 (vedi «Fuori lista»). Il conto delle monete resta valido.

| Borsellino | Acquisto | Dopo | 1440 | 375 |
|---|---|---|---|---|
| 15 mo | Pugnale 0,2 mo | 14 mo, 8 ma, 0 mp | sì | sì |
| 2 mp, 15 mo | Pugnale 0,2 mo | 2 mp, 14 mo, 8 ma (platino intatto) | sì | — |
| 2 mp, 3 mo | Arco Lungo 6 mo | 1 mp, 7 mo (cambiata una sola mp) | sì | sì |
| 2 mp | Corda 0,5 mo, da «+ Aggiungi equip.» | 1 mp, 9 mo, 5 ma | sì | — |
| 1 ma, 9 mr | Pugnale 0,2 mo | «Compra» spento, monete invariate | sì | — |

### 7. Rune
Borsellino pieno (20.000 o 10.000 mo), quindi «Compra» non era spento per mancanza di soldi. Nell'app la runa si chiama «Runa Grande Resiliente» (nel brief «Resiliente Maggiore»).

| Prova | 1440 | 375 |
|---|---|---|
| Armatura, Grande Resiliente → Resiliente | «Compra (0 mo)» spento; «Salva senza pagare» salva; monete invariate | uguale |
| Armatura, Resiliente → Grande Resiliente | «Compra (3100 mo)», tolte 3100 mo | uguale |
| Scudo, scendere | Maggiore → Minore: 0 mo spento, monete invariate | Inferiore → Minore: uguale |
| Scudo, salire | Minore → Inferiore: 225 mo, tolte 225 | Minore → Moderata: 825 mo, tolte 825 |

A 1440 anche: da nessuna runa il prezzo è intero (armatura 3440, scudo 2500); scudo, scegliere «Nessuno»: «Compra (0 mo)» spento.

### 8. Ricontrollo del giro 6
La scheda è sovraccarica; i valori sono uguali a 1440 e 375:

| Arma impugnata | Prima | Impugnata |
|---|---|---|
| Piccone dei Titani | Atletica +4 | +7 |
| Bastone del Cronomante | Iniziativa +5 | +6 |
| Glaive dell'Artista | Artigianato +5, Intrattenere −1 | +7, +1 |
| Bastone delle Terre dei Sogni (base), riga accesa | Sopravvivenza +1 | +2 |

Riga «Nelle Terre dei Sogni» spenta: Sopravvivenza torna +1. Riposto: la riga sparisce. A 1440 ho controllato dopo ogni «Riponi» che i valori tornassero a quelli di partenza. La spunta facoltativa «Ricordare Conoscenza e Tratto bersaglio: Sogno» c'è (non tirata in questo giro).

## Controllo in più (riscritto `armedTickSync`)
A 1440, tutto OK:
- «+1d6 Veleno» sul Pugno, poi riga «Doppio Colpo Velenoso» spenta: la spunta sparisce, il titolo del danno non la riporta; riaccendendo la riga torna **spenta**;
- spunta di carta (Veleno) e spunta della scheda (+4 Tagliaincantesimi) accese, passaggio a un'altra scheda e ritorno **senza ricaricare**: spente tutte e due.

## Fuori lista

Per le voci 1 e 2 ho controllato che il codice non è cambiato in #327; per le voci 3-6 non l'ho controllato.

1. **Alta: «Compra» su un'arma già posseduta prende i soldi e non aggiunge niente.** Provato con arma impugnata (Pugnale, Arco Lungo) e riposta (Scimitarra, che viene solo impugnata). Prima e dopo: stesso numero di oggetti (26), una sola copia con quantità 1, monete diminuite del prezzo (0,2, 1 e 6 mo). In `WeaponsPanel.tsx`, `handleBuyWeapon` scala il prezzo e, se `wieldActiveWeaponCopy` trova una copia, la impugna soltanto. L'addebito è del 2026-01-23; il ramo «copia già presente: impugnala» è stato scritto il 2026-11-10 e il 2026-11-16 (`git blame`). In `docs/BUG-REGISTRO.md` la ricerca su questo caso non trova niente. Per l'utente sono soldi persi; atteso: una seconda copia (o quantità 2), oppure nessun addebito.
2. **Media-bassa: il materiale «Cold Iron» si chiama «Freddo»** nelle «Opzioni armatura» e «Opzioni scudo» (`weaponMaterials.ts`, `nameIt: 'Freddo'`, riga del 2026-01-23). Altrove l'app dice «Ferro freddo». La finestra delle opzioni delle armi non l'ho aperta.
3. **Bassa:** «Opzioni scudo», il campo «Nome personalizzato» suggerisce «Steel Shield» in inglese.
4. **Da decidere:** nomi composti dalle rune. Lo scudo con la runa Rinforzo Moderata si salva come «+3 Steel Shield» (mostrato «+3 Scudo d'Acciaio» nell'elenco); la Catena Lunare, che ha potenza +1, con la Grande Resiliente diventa «Runa Grande Resiliente Catena Lunare», senza il +1. Non ho cercato l'origine.
5. **Bassa:** nelle «Opzioni armatura» e scudo il materiale offre sia «Nessuno» sia «Standard (Acciaio/Ferro) (Standard)», con lo stesso valore.
6. **Minime:** carte del Mutaforma «Animale:Pipistrello» senza spazio. Con la Dedicazione senza tipo scelto, il pannello situazionale elenca le velocità di tutti i tipi, compresa «Velocità Terra 0 m».

## Console e server
Console del 5182, solo errori, letta a fine giro: nessuno, ma il pannello conserva solo i messaggi recenti (2303 più vecchi scartati senza lettura): copertura debole. Log del server 5182: nessun errore.

## Dati di prova (5182)
Nessun PG nuovo, niente cancellato dal cloud, nessuna credenziale inserita. Sincronizzazione cloud non controllata. Ho riusato tre PG di prova:

- **«QA-E1c Sfondi»** (`00b73e18-…`): aggiunti Taglia-Cani, Scimitarra, Lancia da Cavaliere, Arco Lungo, una Corda, Armatura di Cuoio, Scudo d'Acciaio (equipaggiato, Rinforzo Moderata); Catena Lunare ora con Grande Resiliente. Monete: **6066 mo, 8 ma** (caricate per le prove). Interruttori accesi: `target:oathbow`, `twin-venom-strike`, `terrain:dreamlands` e i due di prima. Resta sovraccarica.
- **«QA-E1b Pannello»** (`ffccbd01-…`): era senza classe al 1° livello; ora Barbaro (Istinto dello Spirito) di 2° con la Dedizione della Creatura Mutaforma. Furia terminata.
- **«QA-E1b Import Kijimuna»** (`0e999beb-…`): era senza classe; ora Necromante di 1°.

I personaggi dell'utente non sono stati aperti.

## Non verificato
- Telefono vero; interfaccia inglese.
- A 375: tre casi di monete (platino intatto, Corda, totale insufficiente), il controllo in più su `armedTickSync`, il tiro del danno col Tocco Spettrale; le descrizioni di talento e incantesimi in Sfoglia.
- Versioni Superiore e Maggiore del bastone: bonus non rimisurati in questo giro. Ricordare Conoscenza: spunta non tirata.
- Rune dello scudo oltre i passaggi in tabella; runa Resiliente Suprema e Mitica.
- Scendere di runa comprando insieme un materiale; rune pagate con borsellini che non avessero solo oro.
- Armi reimpugnate dopo «Riponi» solo con «Aggiungi gratis».
- Nessun test lanciato, nessun codice cambiato.
