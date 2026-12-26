# Revisione #713: materiali in italiano (claude/fix-materiali-it, punta 2b54efe37)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto alla base 68b4d7653, che il ramo contiene già (#710 compresa), e description JSON inglesi. Non ho lanciato test, audit né `tsc -b`.

## Migrazione darkwood → duskwood (`migrateCharacter`)

### Cosa cambia
- Si tocca solo `EquippedItem.customization.material`, ed è l'unico campo salvato che contiene un materiale: `WeaponCustomization`, `ArmorCustomization` e `ShieldCustomization` stanno tutte in `customization`.
- `migrateLegacyMaterial` riscrive solo `darkwood` in `duskwood`. Tutti gli altri campi della personalizzazione restano com'erano (grado, nome, PF dello scudo…), e così gli altri materiali, `mithral` compreso, che resta per decisione dell'utente.
- Senza materiale legacy la funzione restituisce lo stesso oggetto.
- La riga si aggiunge solo se `customization` esiste, quindi un oggetto senza personalizzazione non riceve un campo nuovo.

### Idempotenza
- Il dizionario ha come chiave `darkwood` e come valore `duskwood`, che non è a sua volta una chiave: una seconda passata non cambia nulla.
- Lo verifica il test «seconda migrazione» in `character.test.ts`.

### Comportamento invariato
Ho controllato tutti i lettori di `darkwood` e del suo record:
- **regole:** passano già da `canonicalMaterialId` (`armorPenalties.ts`: `darkwood` → `duskwood`);
- **prezzo e livello:** `materialPrices.ts` ha `darkwood: DUSKWOOD`, e il test confronta prezzo e livello per arma, armatura e scudo, a grado standard e alto;
- **record di `weaponMaterials.ts`:** il vecchio `darkwood` (livello 3, 40 mo, `effects.bulkReduction`) non arriva ai calcoli.
  - `effects.bulkReduction` dei materiali ufficiali non lo legge nessuno: l'ingombro legge solo i materiali personalizzati.
  - `ALL_MATERIALS[...].price/level` serve solo da ripiego in `materialCost`, quando `officialMaterialPrice` non trova il materiale, e per darkwood lo trova.
- **nomi:**
  - in italiano «Legno Crepuscolare» prima e dopo;
  - in inglese «Darkwood» diventa «Duskwood», che è il nome Remaster;
- **menu:** la voce legacy compare solo per un materiale salvato (`HIDDEN_LEGACY_MATERIALS`), quindi dopo la migrazione non c'è più il doppione.

### Schede esportate
- `migrateCharacter` non modifica l'oggetto in ingresso: il test confronta il JSON prima e dopo.
- Una scheda esportata dopo la migrazione porta `duskwood`.
- Una scheda vecchia importata passa dalla stessa migrazione, e quindi diventa uguale.
- I dati che non passano da `migrateCharacter`, come gli oggetti salvati nella libreria del GM o i doni ancora non aperti, restano validi: `darkwood` è ancora risolto dall'alias e dal record legacy.

## Guardia dei materiali (`glossario-vietati.json`)
- **14 regole**, una per materiale, più quella dei materiali senza nome italiano. I test coprono un caso vietato per regola e le rese italiane, che passano.
- **«Colpitore di Skymetal»:** il pattern ha il lookbehind `(?<!\bcolpitor[ei]\s+di\s+)`, che non scatta su «Il Colpitore di Skymetal» né su «un colpitore di skymetal» (minuscolo, flag `i`). Vale anche per il plurale «Colpitori di Skymetal».
- **Nessun falso positivo:**
  - le regole lasciano passare «Mantra Adamantino» e «Colpi di Adamantio»;
  - «Lame Adamantine», dove «adamantine» è l'aggettivo italiano, è nella whitelist con il motivo;
  - i riferimenti `@UUID[...]` non sono testo visibile.
- **Whitelist di «legno scuro»:** contiene solo gli usi di colore. Ho controllato l'originale inglese: «dark wood», «dark wooden», «dark, withered wood».

## Testi corretti
- **Sostituzioni** (diff a parole): orichalcum → oricalco (11), dawnsilver → argento dell'alba (7), legno scuro → legno crepuscolare (7), skymetal → metallo celeste (2), mithral → mitral (1), «maglia di maglia» → «camicia di maglia».
- **«Legno crepuscolare» nelle Lance Scheggianti e nel Seat of Power:** l'originale inglese dice proprio «duskwood splinters» e «a duskwood longhouse». È il materiale, non un colore.
- **Articolo:** «Lo skymetal» diventa «Il metallo celeste», con l'articolo concordato.
- **Rossi della base nell'audit del testo:**
  - «Kyonin Elves» diventa «legata a Kyonin o ai suoi elfi» (`rollAtomWordsIt`);
  - «Vedi Stat Block» diventa «Vedi blocco statistiche»;
  - «Wayfinder» diventa «Trovastrada» nell'Inventore.
- **Componenti montati nell'audit:** sono 5 (Avviso della Furia, Vera Metamorfosi, Applicato a, Trovastrada e campo numerico del mobile). Ognuno ha un controllo `deveEsserci`, così un componente che non disegna niente non conta come letto.
- **`test:guardie`:** ora comprende `testoIt.audit.test.ts`. Il tempo in più (circa 127 s) è scritto nel commento e in `DELEGA.md`.

## Non verificato
- **Controlli:** test, audit (`testoIt`, glossario), `tsc -b` e `test:guardie` non li ho lanciati io.
- **Testo nell'interfaccia:** i nomi a schermo li ho controllati solo sul diff, non nel browser.
