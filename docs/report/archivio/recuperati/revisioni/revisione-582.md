# Revisione PR #582: fix QA n254 sui testi di gioco

- Commit verificati: b20a45b71 e 8a34c0caa, sulla base dd6892af8 (`lavoro/migliorie-6`).
- Si unisce senza conflitti alla base attuale: tree d6f2ed5da.
- Revisione in sola lettura, senza test pesanti.

## Esito

**0 alte, 0 medie, 3 basse.**

## Verifiche richieste

### 1. Script «su Tempra/Riflessi/Volontà»

Ho analizzato tutti i 688 cambi con un word-diff riga per riga.

- **Solo la preposizione:** cambiano 491 «sulla», 194 «sui» e 3 «sul», tutti in «su». Nessun'altra parola è toccata.
- **Sempre davanti a una delle tre parole:** in tutti i 688 casi la parola seguente è Tempra, Riflessi o Volontà, eventualmente seguita da punteggiatura o tag.
- **Contesto precedente:** 682 casi seguono «tiro/tiri salvezza», con o senza «base», «iniziale» o «aggiuntivo». Ho guardato a uno a uno i 6 casi rimanenti:
  - «Scegli tiri salvezza su Tempra, su Riflessi, su Volontà o la Percezione» (feats, Canny Acumen): corretto.
  - «ai tiri salvezza su Tempra e su Riflessi contro…» (spells:2882): corretto.
  - «tiro salvezza @Check[will|…] su Volontà» (spells:2338): corretto.
  - «tiro salvezza su @Check[fortitude|dc:24] su Tempra» (equipment:6416, Thundering): il parser toglie «su Tempra» dopo l'annotazione (`pf2eAnnotationParser.ts:948` accetta «su», non «sulla»). Con «su» la doppia parola sparisce dal testo mostrato; con «sulla» restava. Quindi il cambio è un miglioramento.
  - «usando la CD su Volontà di osservazione» (equipment:10279, Tattletale Orb): è un falso positivo, vedi **B1**.
- **Falsi positivi del tipo «bonus sulla Volontà» detto del valore:** nessuno. Non ce ne sono né tra i cambi né nel testo che resta.
- **Grammatica:** «su Riflessi» e «su Volontà» sono corretti e coerenti con la decisione dell'utente.
- **Testo che resta:** nei 6 JSON toccati restano 0 «sulla/sui/sul + Tempra/Riflessi/Volontà» e 0 «tiro salvezza di/della/dei + Tempra/Riflessi/Volontà».
- **Test:** `salvezzaSu.test.ts` copre anche conditions e criticaldeck. La regex accetta l'apostrofo tipografico. Va bene.

### 2. Nomi uniformati

Tutti coincidono con le fonti:

| Termine | Fonte |
|---|---|
| «Kit da Ladro» | `equipment.it.json:5235` (Thieves' Toolkit) |
| «Chiave Universale» | `equipment.it.json:4519` (Skeleton Key) |
| «Disabilitare un Dispositivo» | `translations.ts:4375` (Disable Device / Disable a Device) |
| «Scassinare una Serratura» | `translations.ts:4376` |

Il brief del coordinatore parla di «Disattivare un Congegno», ma il nome ufficiale nel repo è «Disabilitare un Dispositivo». Il delegato ha scelto quello giusto.

Non resta nessun «Disattivare un Congegno», «kit/arnesi da scasso», «set da ladro» o «chiave scheletrica». Le forme coniugate dentro i link ({Disabilitare}, {Disattivi}, {Scassinare la Serratura}) vanno bene così. Per i due «Scassinare Serrature» rimasti vedi **B2**.

### 3. CD corretta a mano

Slime Ducts (Living Tar), `NgW2dKSgieYqrMw1`, `equipment.it.json:10719`: «alla tua CD sui Riflessi» è diventato «alla tua CD di Riflessi». In inglese è «Reflex DC», quindi la correzione è giusta.

### Altre modifiche

Tutte verificate sull'inglese o sul glossario:

- **Maldestro:** «Goffo 1» è diventato «Maldestro 1». Nei feats non resta nessun «Goffo».
- **Monete:** «3 sp» è diventato «3 ma», come prevede il glossario (`GLOSSARIO-IT.md:115`).
- **Glosse inglesi:** tolte (doomed) ×2 e (off-guard) ×1. Non ne restano altre.
- **Hit and Run:** «Inosservato o Non Individuato» corrisponde a «unnoticed or undetected».
- **Rete e pozioni dei tentacoli:** la CD resta scritta e il «([[/act escape dc=NN]])» è stato tolto.
- **Effetti:** tolti tre paragrafi `@UUID[…Effect: …]` (Urto Chirurgico, Catarsi, Mutageno Braccio Strangolatore Inferiore).
- **Unione:** nessun residuo da unire.

## Rilievi

### Alte
Nessuno.

### Medie
Nessuno.

### Basse

**B1: falso positivo dello script, la CD resta con la preposizione sbagliata.**
- Dove: `src/data/i18n/equipment.it.json:10279` (Tattletale Orb (Selenite), `dgwgVWUvXGurnsQD`).
- Testo attuale: «usando la CD su Volontà di osservazione di una sfera di cristallo».
- Inglese: «using the scrying Will DC of a crystal ball».
- Prima della PR c'era «la CD sulla Volontà», già sbagliato. È lo stesso tipo di errore della CD corretta a mano, che il report del delegato dà come unico caso.
- Correzione: «usando la CD di Volontà di osservazione di una sfera di cristallo».

**B2: nomi uniformati solo a metà nella stessa frase.**
- Dove: `src/data/i18n/equipment.it.json:7193` (`zvLyCVD8g2PdHJAc`) e `:8645`.
- Testo attuale: «@UUID[…Pick a Lock]{Scassinare Serrature} o @UUID[…Disable a Device]{Disabilitare un Dispositivo}».
- Il secondo nome è stato uniformato, il primo no. Nel resto del diff «Scassinare Serrature» è diventato «Scassinare una Serratura».
- Correzione: {Scassinare una Serratura} in entrambe le righe.

**B3: tolti tre collegamenti «Effetto: …» su circa 1.830.**
- Il delegato ha tolto tre paragrafi `<p>@UUID[…Effect: X]{Effetto: X}</p>`. Gli altri circa 1.830, identici, restano. Il delegato lo segnala già tra i casi dubbi.
- Le tre voci ora si comportano diversamente dalle altre, e i paragrafi tolti esistono anche nel testo inglese.
- Proposta: decidere una sola strada, cioè filtrarli nel parser per tutte le voci (come fa `criticalDeck.ts`). Le tre rimozioni restano compatibili con quella scelta. Non blocca la PR.

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 0 |
| Basse | 3 |

- **Script:** le 688 sostituzioni sono corrette e cambiano solo la preposizione. C'è un solo falso positivo, una CD con la preposizione sbagliata già da prima (B1).
- **Nomi:** coincidono con equipment.it.json e translations.ts. Restano due «Scassinare Serrature» (B2).
- **CD corretta a mano:** giusta.
