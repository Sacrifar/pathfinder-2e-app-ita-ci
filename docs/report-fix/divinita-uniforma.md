# Divinità: uniformazione tra i blocchi

Script di controllo/applicazione nello scratchpad (sola lettura sui dati originali; scrittura solo nei sei JSON). Sostituzioni per file: 000-079: 10, 080-159: 17, 160-239: 15, 240-319: 11, 320-399: 9, 400-480: 3 (65 totali). Ogni file riletto con `JSON.parse`.

Divergenze trovate: 46 (con split per virgola a pari numero di elementi). Dopo: 0. `deityTranslations.test.ts` verde (4/4).

| Voce inglese | Resa scelta |
|---|---|
| the moon / the sun / the sea / the sky | luna / sole / mare / cielo (senza articolo) |
| weather, leadership, rulership | clima, comando, governo |
| fate, trickery, mischief | fato, inganno, malizia |
| retribution, hibernation, self-improvement | retribuzione, letargo, miglioramento di sé |
| ape, rat, raven, ram, mockingbird | scimmia, ratto, corvo, montone, mimo poliglotta |
| tan | marrone chiaro |
| seek and allow redemption | cercare e permettere la redenzione |
| cower from fights / combat | tirarsi indietro dai combattimenti / dal combattimento |
| desecrate a corpse | profanare un cadavere |
| harm the innocent / knowingly harm an innocent | nuocere agli innocenti / nuocere consapevolmente a un innocente |
| altre ~25 frasi (rivendicare, affronto, carne marcia, raccolti e vegetazione, predire il futuro, vendicare i torti subiti, ecc.) | forma più frequente o più naturale; elenco nello script |

## Punto 3: sospetti nel blocco 320-399
Falsi allarmi: "creare nuova tecnologia, magia o vita senza uno scopo distruttivo" e "osservare i movimenti della luna, dei pianeti e delle stelle" sono elenchi di un solo campo tradotti correttamente (nessun elemento scambiato).
Le 58 righe a numero di elementi diverso sono differenze di punteggiatura (inglese con "and"/punto e virgola/virgole interne alla frase, es. isis "magic motherhood" senza virgola nell'originale): nessun elemento perso o aggiunto.

## Voci lasciate diverse
Nessuna tra quelle rilevate dallo script.

## Glossario
Aggiunte quattro righe alla sezione "Divinità" di `docs/GLOSSARIO-IT.md` (animali/colori, aree, frasi, termini fuori glossario: dio eroe, uomini serpente, Ferita del Mondo, pharasmita, caprimulgo, ghiottone).
