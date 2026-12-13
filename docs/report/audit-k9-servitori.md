# Audit K9 dei servitori

## Esito

C'è l'invariante K9 per compagno animale, famiglio, costrutto ed evocazione: [k9Minions.audit.test.ts](../../src/audit/k9Minions.audit.test.ts). Ha trovato due difetti veri, piccoli, corretti qui. Dopo le correzioni: 744 confronti, 0 differenze, nessuna riga nota né eccezione.

### Difetti trovati e corretti

1. **Costrutto, Potenziamento Offensivo non tirato** (Inventore dal 9° livello). Il d6 del tipo scelto si leggeva sulla finestra e sulla stampa, ma i pulsanti del danno (normale, critico, triplo) non lo tiravano. Ora la formula passa da `constructRollDamage` ([inventorConstruct.ts](../../src/utils/inventorConstruct.ts)).
2. **Evocazioni e mostri del GM, danno fisso aggiuntivo non tirato.** Un Colpo «1d8 perforante più 1 spirito» tirava solo 1d8. `attackDamageRolls` ([monsterDisplay.ts](../../src/utils/monsterDisplay.ts)) ora somma il fisso ai dadi del primo colpo (quindi il critico lo raddoppia). Nel Monster Core 1 e 2 sono 10 i Colpi fatti così.

## Che cosa confronta

Soggetti: tre compagni animali (druido scorpione, ranger lupo, cavalcatura da talento), il famiglio della strega, un costrutto (con la runa Infuocata accesa nella Chiave di Volta) e un'evocazione, gli ultimi due costruiti in memoria. Stati: a riposo; condizioni (spaventato 2, debilitato 1, maldestro 1); carte (Eroismo, Resistere all'Energia, impreparato); aure dal personaggio (Inno Coraggioso, Nimbo Termico).

| Servitore | Lati confrontati |
|---|---|
| Compagno animale | carta, finestra di classe (ranger e druido), tiro di attacco 1/2/3 e danno, stampa |
| Famiglio | carta, stampa (non tira niente) |
| Costrutto | finestra dell'Inventore, tiro di attacco 1/2/3 e danno, stampa |
| Evocazione | scheda (blocco statistiche), tiro di Percezione, TS, abilità, attacco 1/2/3 e danno, stampa |

CA, TS e Percezione di compagni e costrutto non hanno un tiro nell'app: si confrontano solo fra carta, finestra e stampa. L'eidolon resta fuori (non è un servitore).

## Dopo la revisione (B1 e B2 di `revisione-757.md`)

- **B1, àncore per stato.** La parità non vede uno stato che non arriva a nessun lato. Ora ogni stato ha i suoi scostamenti attesi rispetto a «base», letti sul lato della stampa: condizioni CA, TS, Percezione e attacco −2, danno in mischia −1; carte CA −2 (impreparato), TS, Percezione e attacco +2, fuoco 15; aure attacco e danno +1, freddo 12. La CA con le condizioni è −2 e non −3 come proposto dal revisore: spaventato 2 e maldestro 1 sono tutti e due penalità di stato e non si sommano.
- **B2, critico e triplo.** Sul primo Colpo di ogni soggetto si clicca «Critico» e «Triplo»: il totale tirato (con ogni dado a 1) deve essere il minimo del danno mostrato per due o per tre, più il dado di mortale.
- Confronti saliti da 744 a 800, 0 differenze.
- Mutazioni del revisore rifatte, nel worktree e ripristinate subito (una copia nello scratchpad non avrebbe `node_modules`): M5 (`minionNumbers.attack` a 0) rossa con 33 àncore mancate; M7 (critico che non raddoppia) rossa con 24 differenze.

## File cambiati

- `src/audit/k9Minions.audit.test.ts` (nuovo); `src/audit/k9ParityLib.ts` (famiglia `minions`).
- `src/utils/inventorConstruct.ts`, `src/components/desktop/InventorModal.tsx`: difetto 1.
- `src/utils/monsterDisplay.ts`: difetto 2.
- `src/components/desktop/InventorModal.potenziamento.dom.test.tsx` (nuovo), `src/utils/monsterDisplay.test.ts`: test delle correzioni.
- `docs/MAPPA-APP.md`: due righe sulla sezione dei servitori.

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok, nessun file cambiato.
- L'audit nuovo da solo, `maxForks=1`: 4 test verdi, circa 25 secondi (con la preparazione), quindi gira senza problemi anche in locale e nel passo «Audit degli effetti» della CI.
- Prova che distingue: staccati i lettori della stampa di compagno, famiglio ed evocazione, l'audit diventa rosso (210 differenze); poi ripristinati. Il costrutto e il danno fisso sono stati visti rossi sui difetti veri.
- Test delle correzioni visti rossi senza la correzione (il danno fisso tramite l'audit).
- Test collegati: InventorModal e costrutto 24 file, 505 test; blocco statistiche e danni 25 file, 308 test; `foundryCreatureToGMMonster` (isolato) 30 test. Tutti verdi. Dopo l'ultima stretta sul danno fisso (solo dopo un tipo di danno), rilanciati audit nuovo, `monsterDisplay`, `minionView`, `SummonCard` e blocco statistiche: 16 file, 177 test verdi.
- `npx tsc -b` e ESLint sui file toccati: puliti.

Non eseguiti sul PC: suite completa, audit completo, `test:guardie`, `check:delegato`, build.

## Non verificato

- Niente nel browser.
- `AUDIT_FULL=1`: l'audit nuovo non ha un giro completo diverso, i casi sono gli stessi.
- L'audit legge l'italiano; l'inglese non è confrontato.
- L'audit non copre: le finestre del compagno di Campione e Comandante, un'evocazione con i resti integri, il critico e il triplo dei Colpi dopo il primo e dei danni persistenti, TS e Percezione di compagni e costrutto come tiri (non esistono nell'app).
- `k9Parity.known.ts` resta vuoto. I due difetti sono B747 e B748 di `docs/BUG-REGISTRO.md`.

## Da ricontrollare nel browser

A 1440 e a 375 px, in italiano e in inglese.

1. **Costrutto.** Importa `scripts/qa/fixtures/DCP1-inventore-costrutto-L3.json`, porta il personaggio al 9° livello, apri la finestra dell'Inventore, scheda dell'innovazione, e in «Potenziamento Offensivo / Offensive Boost (tipo di danno 1d6)» scegli fuoco. Sul primo Colpo del costrutto: la riga mostra «+ 1d6» con l'icona del fuoco; il pulsante «Tiro per i danni» riporta la formula della riga più «+1d6»; il tiro nomina il fuoco. «Critico» raddoppia anche il d6. Torna a «—»: il d6 sparisce da riga e pulsante.
2. **Danno fisso** (GM, 5181). Nei mostri aggiungi dall'archivio «Soulrider (Celestial)». Colpo della coda: «1d4 contundenti più 1 spirito». «Tira danni» deve tirare 1d4+1 (risultato da 2 a 5); «Critico» da 4 a 10.

## Visto di passaggio

- Un Colpo di solo danno fisso, senza dadi («5 contundenti»), tiene i pulsanti del danno spenti. È il comportamento di prima, con un test che lo chiede; non l'ho cambiato.
- Il danno fisso **persistente** senza dadi («1 sanguinamento persistente») non ha un pulsante, per lo stesso motivo.

## Decisioni

- Il danno fisso di un altro tipo entra nella stessa formula del colpo, come già fanno i dadi di un altro tipo nel blocco statistiche. Vale solo se dopo il numero c'è un tipo di danno: «più 2 round» scritto a mano dal GM non si somma.
- Le coppie che confrontano i numeri fra carta, finestra e stampa sono dichiarate «guardia»: i due lati leggono la stessa vista.
- Registro dei bug, aree fuori dalla legenda (preesistenti, 10 righe): `build-tooling` (9 righe, difetti di test, cicli di import, build e installazione) è un'area ricorrente ed è ora nella legenda con la sua definizione; `ui-flusso` (la sola B438, editor degli effetti personalizzati) è riportata all'area `buff`, e la classe resta `ui-flusso`.

## Registro dei bug (aggiunte chieste dopo)

- Righe B747 e B748, e conteggi in testa ricontati su tutte le 748 righe.
- Test nuovo [bugRegistryAreas.test.ts](../../src/utils/bugRegistryAreas.test.ts): ogni area usata da una riga sta nella legenda. Sul registro di prima avrebbe trovato le 10 righe.
- Test che leggono il registro, verdi: `bugRegistryAreas` (2), `obsidianEsporta.audit` e `inventarioCopertura.audit` (63, due file di audit). `docs/audit/INVENTARIO-COPERTURA.md`, che è generato, non è stato rigenerato.
- Le differenze nuove vanno in `k9Parity.known.ts`, come le altre famiglie K9 (famiglia `minions`).
