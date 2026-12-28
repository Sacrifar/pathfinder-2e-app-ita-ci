# QA testi T1, T2 e T3 (verifica di #270, #273 e #276)

Base: `origin/lavoro/migliorie-6` a 2e7e95ed2. Branch `claude/qa-testi-t`. Server 5181 e 5182 riavviati dopo il checkout, dati rigenerati (invariati). IT salvo la riga 6. 1440 = emulazione 1024 di larghezza (la Sfoglia anche col pannello a 656); 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

PG seminati nel localStorage del GM (5181): `qa0v-chierico` (Chierico L12 dal fixture Q13, con Benedizione del Guaritore fra i focus), `qa0v-oracolo`, `qa0v-mago` (con Dardo di Forza fra i focus).

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1 | Spellheart in italiano | OK | 1440 e 375 | Bilanciere Cerebrale: «Questo minuscolo bilanciere metallico è stranamente pesante per le sue dimensioni. Il modificatore di attacco con incantesimo di qualsiasi incantesimo lanciato Attivando questo oggetto è +7. Armatura Ottieni resistenza 2 alla forza. Arma Dopo che lanci un incantesimo Attivando il bilanciere cerebrale, i tuoi Colpi con l'arma infliggono 2 danni da forza aggiuntivi…». Calice Assetato: «…aiuta a ristorare chi lo porta, a volte a spese dei suoi nemici. Armatura Dopo che lanci un incantesimo Attivando il calice, sei circondato da una nebbiolina fine. Sei Occultato…». Nessuna parola inglese; tratti «Magico / Cuore incantato» |
| 2a | «Living Hair» | OK | 1440 e 375 | Capelli Letali di Syu Tak-nwa: «Prerequisiti: Capelli Viventi» |
| 2b | Nefilim con Pitborn | OK | 1440 e 375 | Magia Immonda: «Prerequisiti: Generato dall'Ombra, Nato nell'Abisso, Generato dall'Inferno o un altro talento di lignaggio associato agli immondi» (anche Scivolare di Lato: «…Nato nell'Abisso…») |
| 2c | «Demagogue's Calling» | OK | 1440 e 375 | Rimprovero Tagliente: «Prerequisiti: Vocazione del Demagogo o Vocazione dell'Attore» |
| 2d | «…use Rend» | OK | 1440 e 375 | Imitazione dello Squarcio: «Prerequisiti: Dedizione del Mimo Selvaggio; Hai visto una creatura usare Squarciare o hai identificato in combattimento una creatura con Squarciare.» |
| 2e | Limite «8 + Costituzione» | OK | 1440 e 375 | Resilienza del Guerriero: «Prerequisiti: Dedizione del Guerriero; classe che concede non più di 8 Punti Ferita + il tuo modificatore di Costituzione per livello» |
| 3 | Nomi approvati | OK | 1440 e 375 | «Pugno Stordente» come prerequisito di Posizione che Manipola la Vitalità («Prerequisiti: Pugno Stordente»; non esiste una voce a sé fra i talenti); «Visione dell'Anima (Bardo)» (e Stregone); «Apparizione Sconcertante (Carnedeformata)» |
| 4a | Pulsante «Lancia incantesimo di focalizzazione» | OK sul Chierico, non visto su Mago e Oracolo | 1440 e 375 | Chierico: tab Incantesimi → «Incantesimi di focalizzazione» → riga «Benedizione del Guaritore · 9 m · Lancia» con il pulsante «Lancia incantesimo di focalizzazione». Mago: la riga c'è («Dardo di Forza», un trucchetto) ma senza punto focus (tooltip «Nessun Punto Focalizzazione disponibile») e non ho visto il pulsante; Oracolo: nessuna riga (la rivelazione si ricostruisce dal mistero, che il PG non ha) |
| 4b | Modale della classe | OK sul Mago, non sul Chierico | 1440 | Modale del Mago, tab Scuola: «…incantesimi della scuola sono gli incantesimi di focalizzazione elementali dell'elemento scelto…». Modale del Chierico: «Rifocalizzare riempie tutta la Riserva di Focalizzazione» e «Focus Dominio» (anche come titolo in maiuscolo), ma nessuna frase «incantesimi di focalizzazione» (anomalia 1) |
| 4c | Parole vietate | OK | 1440 e 375 | Sulla scheda del Chierico (tab Incantesimi e modale) e nel modale del Mago nessuna occorrenza di «incantesimo focus», «incantesimi focus», «focalizzato/a/i/e» o «di concentrazione» |
| 5 | Statblock GM | OK | 1440 | GM → Archivio creature → Lawbringer Warpriest: «Incantesimi divini di focalizzazione CD 20, attacco +12, Punti Focalizzazione: 1»; nessuna parola vietata |
| 6 | Inglese invariato | OK | 1440 | Prerequisiti in EN: «Living Hair», «Grimspawn, Pitborn, Hellspawn, or another lineage feat associated with fiends», «Demagogue's Calling or Thespian's Calling», «you have seen a creature use Rend or have identified a creature that has Rend in combat», «class granting no more Hit Points per level than 8 + your Constitution modifier», «Stunning fist». Scheda del Chierico: «Focus Spells» e pulsante «Cast focus spell» |

Nessun overflow orizzontale (scrollWidth 1024, 656 e 375).

## Anomalie fuori lista (una riga l'una, non indagate)
1. Modale del Chierico: la voce «Focus Dominio» resta con «Focus» in inglese (anche «FOCUS DOMINIO» come titolo); non è una delle parole vietate dell'elenco ma è un termine inglese accanto a «Riserva di Focalizzazione».
2. Nella riga 4a il Mago non mostra un pulsante di lancio focus perché la Riserva è a 0 (il fixture non ha punti): la resa del pulsante per Mago e Oracolo resta non vista.

## Dati di prova (da cancellare)
Nuovi (localStorage GM, 5181): `qa0v-chierico`, `qa0v-oracolo`, `qa0v-mago`. Restano quelli dei giri precedenti (`qa0k-*`…`qa0u-*`, il mostro «QA Goblin», tiri nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Pulsante di lancio dei focus per Mago e Oracolo (Riserva a 0 / nessuna rivelazione). Nessun `check:delegato`, nessun test: solo QA nel browser.
