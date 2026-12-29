# Secondo giro di QA del lotto E1: i fix di #317

Base: `lavoro/migliorie-6` a a30212238. Branch `claude/qa-e1-2`. Dati rigenerati, server 5181 e 5182 riavviati. Login del giocatore visto all'avvio, lato GM aperto senza richieste di accesso; nessuna credenziale inserita; nessun dato cancellato dal cloud. Larghezze emulate 1440×900 e 375×812. Solo report: nessun fix al codice.

## Esito
**I fix di #317 che ho provato funzionano.** Nella riga 2 resta un difetto sulle scelte di **Season of Ghosts**: la seconda scelta cancella la prima e mostra valori grezzi in inglese.

| Riga | Fatta? | Esito |
|---|---|---|
| 1. Animale Risvegliato | Fatta, 1440 e 375 | **OK** |
| 2. Scelte di eredità, background e talenti | Fatta, IT a 1440 e 375; EN a 1440 | **OK per chiavi «PF2E.», «Vorpal» e «Spirituale»; NON OK la seconda scelta di Season of Ghosts (D)** |
| 3. Lato GM, «haunt» | Fatta, 1440 e 375 | **OK** |
| 4. Pannello situazionale | Fatta, 1440 e 375 | **OK** |
| 5. Scheda vecchia importata | Fatta: importata a 1440, aperta a 1440 e 375 | **OK** (file costruito da me, vedi sotto) |

## 1. Animale Risvegliato
- «Della stirpe» offre **Animale Rampicante, Volante, Corridore e Nuotatore**, poi le 18 versatili (1440 e 375). A 1440 ho letto le 4 descrizioni: in italiano, distanze in metri.
- Velocità sulla scheda a 1440: Rampicante «6 m, Scalata 6 m», Volante «6 m», Corridore «9 m»; Nuotatore nella riga 4.
- Talento di stirpe al 1° livello (1440 con il Corridore, 375 con il Nuotatore): 10 voci della stirpe; «Spiccare il Volo» chiede il retaggio Animale Volante. Non ho aperto i livelli successivi.
- Con «Sei Così Carino!» preso e poi stirpe cambiata in Elfo (1440 e 375), il piano dice «**non valido: stirpe diversa, nessun effetto**». A 1440 spariscono l'addestramento in Intrattenere e il modificatore opzionale, e tornano rimettendo la stirpe.

## 2. Scelte
Ho letto le opzioni aprendo le scelte dal piano, in gran parte da script. In queste non c'era nessuna chiave «PF2E.». In più, dalla funzione delle scelte (non a schermo) ho passato tutte le eredità in italiano e in inglese: nessuna etichetta con «PF2E.».

| Scelta | Opzioni in italiano (1440) | 375 IT | EN (1440) |
|---|---|---|---|
| Nano Cuore Elementale | Acido, Freddo, Elettricità, Fuoco; «Acido» scelto compare sul piano | sì | leggibili |
| Nato dalla Vegetazione | Fungo, Pianta | sì | leggibili |
| Bambola Tsukumogami | Stoffa, Metallo, Ceramica | sì | leggibili |
| Centauro Mantello Screziato | Artico, Deserto, Foresta, Montagna, Pianura, Palude | sì | leggibili |
| Luminescenza Cristallina (da Trogloshi) | Blu, Ciano, Verde, Indaco, Magenta, Arancione, Rosso, Viola, Bianco, Giallo | sì | leggibili |
| Combattente a Distanza (Evocatore) | …Perforante, Tagliente, **Spirituale**, Vitalità, Vuoto | sì | «Spirit», leggibili |
| Fetchling delle Profondità; Umano Custode | Freddo, Vuoto; Punti Ferita, Tempra, Armature medie | no | no |
| Centauro Oratore Nascente | Divino, Primordiale; trucchetti in italiano | no | no |
| Coboldo Cuore Elementale; Scheletro Mostruoso | elementi; Artiglio, Corno, Coda, Ala | no | no |
| Sangue di Drago | draghi in italiano; «**Vorpal**», «Magma» e «Requiem» invariati | sì («Vorpal», visto a schermo) | no |
| Gnomo Kijimuna; Animale Nuotatore | Scalata, Nuoto; Acquatico, Legato all'acqua | sì (riga 4) | no |
| Monello di Willowshore, **prima** scelta | Famiglia, Trovatello, Nessuna modifica | vista dentro la finestra del difetto D | Family, Foundling, No Adjustment |

### D. Season of Ghosts: la seconda scelta cancella la prima e mostra valori grezzi
Provato su **Monello di Willowshore**, IT a 1440:
1. Scelto «Trovatello»: compaiono **due caselle** con lo stesso titolo. La prima dice «Trovatello», la seconda «**foundling**»; le opzioni della seconda sono «**foundling**, Rancoroso, Misterioso, Estroverso».
2. Scelto «Rancoroso»: resta **una sola casella**, con scritto «**bitter**». Aprendola: «bitter, Famiglia, Trovatello, Nessuna modifica». Il dato salvato è solo `backgroundChoices: { variant: "bitter" }`. Il talento Sguardo Intimidatorio viene concesso (letto nei dati).
3. Scelto «Famiglia»: seconda casella «**family**», con «Litigiosa, Molto unita, Nella norma». Scelto «Nella norma»: una sola casella «**typical**», e Bugiardo Affascinante concesso (letto nei dati).

- A 375 la finestra mostra «**typical**» come opzione e come titolo del dettaglio. In inglese tra le opzioni c'è lo stesso «typical» in minuscolo.
- I talenti concessi erano quelli giusti nei due percorsi provati; non ho provato Misterioso, Estroverso, Litigiosa e Molto unita.
- Causa (letta nei dati e nel codice): nel JSON le tre scelte hanno tutte `"flag": "variant"` e l'app salva un solo valore per flag. La stessa struttura è in **6 background** di Season of Ghosts (3 occorrenze per file); a schermo ho provato solo questo, e per gli altri 5 ho letto da script la sola prima scelta.
- Non l'ha introdotto #317, che in quella riga di `featurePlanChoices.ts` ha cambiato solo le etichette. `visibleOriginChoices` è uguale su `origin/main` (letto nel codice); il sito online non l'ho provato.

**Nella stessa finestra:** la descrizione italiana chiama le opzioni «Battibecchi / Unito / Tipico» e «Amareggiato / Misterioso / Socievole», mentre i pulsanti dicono «Litigiosa / Molto unita / Nella norma» e «Rancoroso / Misterioso / Estroverso». Contiene anche il titolo inglese «Seasonal Boon (Willowshore Urchin)». Le descrizioni degli altri 5 background non le ho lette.

## 3. Lato GM (5181)
Su «QA Goblin», controllato il nome prima di scrivere, ho messo la resistenza «haunt 5, damage from haunts 5, void and spirit damage from haunt/spirit/undead 5». La scheda mostra, a 1440 e 375:

«**infestazione 5, danni da infestazione 5, danni da vuoto e spirituali da infestazione / spirito / non morto 5**»

A 375, fuori dai campi di testo, nella pagina non c'è «haunt» e non c'è scorrimento orizzontale. Le eccezioni tra parentesi non le ho provate.

## 4. Pannello situazionale
Personaggio nuovo, senza talenti scelti da me, a 1440 e 375. «Prima» vuol dire eredità scelta e sua opzione non ancora fatta (a 375 ho controllato che nei dati non ci fosse una scelta salvata). A 375 il pannello l'ho cercato nella scheda Difesa.

| Stato | Velocità | Pannello |
|---|---|---|
| Animale Nuotatore, prima | 1,5 m | assente |
| «Acquatico» | 1,5 m, Nuoto 9 m | assente |
| «Legato all'acqua» | 6 m, Nuoto 6 m | assente |
| Gnomo Kijimuna, prima | 7,5 m | assente |
| «Scalata» | 7,5 m | **una sola riga**: «successo → un grado migliore – Atletica (Gnomo Kijimuna; solo se: Azione: Scalare)» |
| «Nuoto» | 7,5 m, **Nuoto 4,5 m** | assente |

Nessun «Water Dwelling». Gli 1,5 m di terra del Nuotatore (prima della scelta e con «Acquatico») sono la Velocità della stirpe nei dati (5 piedi): le regole dell'eredità con «Acquatico» aggiungono solo il nuoto. Con «Scalata» non c'è una Velocità di scalata, come dice la regola: dà il talento Scalatore da Combattimento (visto nei dati a 1440; passando a «Nuoto» sparisce).

## 5. Scheda vecchia importata
- **File:** non è un export della vecchia versione. L'ho costruito dall'export del Kijimuna di prova (funzione dell'app): tolta la scelta, Velocità salvata solo di terra, e aggiunta la spunta `rule:heritage:8Uw1E3L2Mgo6PxwB:BaseSpeed:zjwpdz`, calcolata con la funzione di oggi. Nella versione precedente (35abb0ccc) `manualRuleKey` ha lo stesso corpo e il motore costruisce l'origine «heritage» con la stessa riga.
- **Importazione:** dal campo di «Importa da file», con il file inserito da script (non dalla finestra di sistema). Subito dopo, nei dati: scelta `swim`, spunta rimossa.
- **Scheda:** a 1440 casella «Nuoto», «**7,5 m, Nuoto 4,5 m**», nessun pannello. A 375 ho riaperto la stessa scheda (non una seconda importazione): stessa Velocità, nessun pannello.
- Non provata la scheda vecchia già salvata nel browser o arrivata dal cloud.

## Altre cose viste (fuori lista)
- **E. Talento concesso da un talento non valido:** cambiata la stirpe da Animale Risvegliato a Elfo, «Esibizione Impressionante» (dato da «Sei Così Carino!») **resta** tra i talenti e nel piano come «Talento libero», senza avviso nel piano. Era ancora lì dopo il passaggio a Kashrishi. L'addestramento in Intrattenere invece sparisce. `getInvalidAncestryFeats` guarda solo le voci con origine «stirpe»; il file non è nel diff di #317.
- **F. A 375, elenco dei talenti:** nella riga «Spiccare il Volo», con l'avviso a fianco, il nome va su tre righe e l'icona delle azioni gli si sovrappone.

## Console
Copertura debole: il pannello ha scartato molti messaggi senza che li leggessi (2656 sul 5182). La lettura degli errori dopo l'ultima apertura della scheda sul 5182 e quella sul 5181 dopo la riga 3 non ne mostravano. Nessun errore nei log dei due server.

## Dati di prova
Sul 5182, **non cancellati** (regola di non cancellare dati dal cloud; account con sincronizzazione, cloud non controllato):
- `94a6d8b7-132b-427b-9517-86987f075033`: «**QA-E1b Scelte**», ora Nano Sangue di Drago, Evocatore di 2° livello (righe 1 e 2);
- `ffccbd01-1279-4cfc-8304-49c2ff51ffa4`: «**QA-E1b Pannello**», Gnomo Kijimuna (riga 4);
- `0e999beb-312b-4d90-b6a5-7cf06d41e1c9`: «**QA-E1b Import Kijimuna**» (riga 5);
- resta anche «QA-E1 Eredita» del giro precedente.

Sul 5181 «QA Goblin» ha di nuovo le resistenze vuote (controllato nei dati locali: 5 mostri, nessuno con «haunt»); la sua data di modifica è cambiata. Lingua rimessa in italiano e larghezze ripristinate.

## Non verificato
- Telefono vero. L'inglese a 375, e in inglese le scelte segnate «no» nella tabella.
- Le altre eredità, i background e i talenti con una scelta non elencati.
- Fedeltà delle traduzioni.
- Giri nel builder e letture fatti in gran parte da script. Nessun test né `check:delegato`: solo QA nel browser.
