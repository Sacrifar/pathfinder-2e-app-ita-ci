# Revisione PR #570: le creature uniche non ostili partono come PNG

- **Branch:** `claude/png-unici-8505d8`, 6 commit, testa `8944c8c42`, base comune `299ee1d3a`.
- **Destinazione:** PR in bozza verso `lavoro/migliorie-6` (`46cab8390`, contiene #565-#569).
- **Modo:** solo lettura, nessun test lanciato.
- **Script nello scratchpad:** ho unito i TSV, li ho confrontati con l'elenco e ho estratto un campione di nemici con seme fisso. Ho letto anche le note dei dati generati.

**Esito: 0 alte, 0 medie, 1 bassa.** Il merge con `lavoro/migliorie-6` è pulito (`git merge-tree --write-tree`, nessun conflitto).

## Bassa

### B1. `avathrael-realmshaper`: neutrale, ma il motivo stesso dice che si può combattere

Il file `src/data/creatureNpcDefaults.ts:14` lo mette nell'elenco come neutrale. La riga del TSV dice che è un «drago tiranno», un alleato possibile per il rituale che i PG possono tradire e combattere. La prova è solo la pagina del mostro sull'AoN, e la creatura nei dati non ha `publicNotes`.

Con la regola «nel dubbio nemico» è il caso più debole dei 47: una creatura di livello alto con la scheda di combattimento, per cui lo scontro è un esito previsto.

**Correzione proposta:** riportarla a `nemico`, a meno che il libro (Pathfinder #202) non dica che la via normale è l'accordo.

## Classificazione

L'insieme dei TSV è coerente:
- 1.296 righe nel primo giro, ogni slug una volta sola;
- la seconda passata sostituisce le righe del primo giro;
- il totale è 25 alleati, 22 neutrali e 1.249 nemici.

Le 47 non ostili coincidono esattamente con `NPC_DEFAULT_SLUGS`: nessuna in più e nessuna in meno. Nessuna ha prova «deduzione» o certezza «bassa».

Ho controllato tutti e 47 gli alleati e neutrali.
- **Ruoli verificati con le mie conoscenze delle avventure o le note dei dati:** Augrael, Otari Ilvashti e Wrin Sivinxi (Abomination Vaults); Renali e Warbal (Hellknight Hill); Nketiah e Nolly Peltry (Age of Ashes); Yoh Souran; Alyce Quinley ed Emorga (Pactbreaker); Liralarue; Zellara; Edgrin Galesong; i tre PNG del blog di Otari; Mpondo, Nkiruka e Takulu Ot (Strength of Thousands).
- **Quara Orshendiel:** il motivo («probabile alleata») sembra debole, ma le `publicNotes` dei dati dicono che diventerà probabilmente alleata dei PG e li mette sulla pista delle lenti. Resta ostile solo se i PG attaccano Yldaris, quindi la classe è giusta.
- **Neshkefru e Temteki:** sono ostili solo se la prova fallisce o se vengono attaccate. Neutrali è giusto.
- **Varianti:** nessuna creatura dell'elenco ha una variante, cioè un altro slug con lo stesso nome o lo stesso prefisso, rimasta fuori dall'elenco. Ho controllato su tutto l'indice creature, 6.121 righe.

Ho poi guardato 25 nemici scelti a caso, uno per avventura, tra cui Akrida, Belimarius, Diskrasia, Otis, i Leadbuster, Koto Zekora, Opkherab e Little Zura. Sono tutti avversari da combattere.

**Nota, non un rilievo:** alcuni nemici a certezza bassa potrebbero essere amici nell'avventura, per esempio Shalelu Andosana (#211), Jahsi (#146) e Wynsal Starborn (#160). La regola «nel dubbio nemico» li tiene giustamente fuori. Se l'utente vuole, si possono recuperare in un giro successivo con il manuale.

## Codice

- **Default di `isNpc` in tutte le strade di aggiunta.**
  - **Copia dall'archivio:** l'unica che parte dall'indice creature. `GMCreatureBrowser.tsx:128` applica `withNpcDefault` al mostro mostrato nel dettaglio, quindi sia «Copia nel bestiario» sia Élite/Debole (`onSaveAdjusted={handleCopy}`) partono dallo stesso mostro. `appendMonsterCopy` (`gmMonstersLogic.ts:15`) copia con lo spread e `cleanGMMonster` (`gmMonsterStorage.ts:66`) conserva solo `true`.
  - **Aggiunta rapida:** il popover non usa l'indice. Scrive un nome libero e ha già la sua casella PNG.
  - **Aggiunta di copie dal bestiario e dalla libreria degli incontri:** passano `m.isNpc` (`GMSessionManager.tsx:302`, `GMEncounterLibrary.tsx:120`).
  - **Evocazioni:** non toccano le creature uniche.
  - **Modificabile:** la casella dell'editor (`GMMonsterEditor.tsx:589-591`) mette `true` o cancella la chiave.
- **Formato.** `withNpcDefault` scrive solo `isNpc: true` e non cambia un `isNpc` già presente. Fuori dall'elenco restituisce lo stesso oggetto, senza la chiave. Lo coprono il test unitario e il test DOM (`'isNpc' in monster` falso).
- **Chunk iniziale.** `creatureNpcDefaults.ts` è un modulo foglia con 47 stringhe e nessun import di dati. Lo importa solo `GMCreatureBrowser`, che `GMMonstersPage.tsx:38` carica con `lazy`. Il chunk iniziale non cambia.
- **Test di coerenza degli slug.** Controlla esistenza nell'indice, rarità `unique`, assenza di doppioni e ordine alfabetico. Il test non verifica che l'elenco corrisponda ai TSV; io l'ho controllato a mano e oggi coincide.

## Sorgenti

- I motivi dei TSV sono frasi brevi in italiano, parole nostre: la più lunga ha 129 caratteri.
- Nelle colonne non ho trovato frasi inglesi copiate, né testo copiato nel report o nel codice. Le prove sono solo URL e titoli di manuali.

## Non verificato

- Non ho eseguito suite, `tsc`, guardie né il test DOM.
- Ho valutato i ruoli in parte a memoria. Nei manuali in `.txt` non ci sono le avventure: ho controllato solo le `publicNotes` dei dati.
- Non ho fatto una prova nel browser della copia dall'archivio.
