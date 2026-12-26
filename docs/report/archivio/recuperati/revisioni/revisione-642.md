# Revisione PR #642: Dedizione del Rianimatore e talenti dell'archetipo (riserva W)

Head `16ea9937b`. Delta rivisto: `845c6263e..16ea9937b`, cioè il merge della #636 escluso. Restano i due commit `575511070` e `16ea9937b`: 32 file, +1375/−29.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Regole verificate sul manuale

Fonte: `PF 2e - Book of the Dead.txt`, righe 2011-2100 (pp. 34-35).

- **Reanimator Dedication.** Prerequisito: «able to cast animate dead with a spell slot».
  - Il testo dà soltanto tre cose:
    - la firma in più per lo spontaneo;
    - la sostituzione in 10 minuti di uno slot preparato con animate dead dello stesso livello;
    - +1 di stato a tiri per colpire, CA, tiri salvezza e prove di abilità, con i resti «mostly intact».
  - **L'archetipo non dà slot, trucchetti né repertorio: confermato.** Non è un archetipo incantatore, e nessun talento dell'archetipo dà incantesimi a slot.
  - Deathly Secrets, Greater Deathly Secrets e Master of the Dead danno solo incantesimi di focalizzazione e punti focalizzazione.
- **Macabre Virtuoso.** Dà i rituali create undead. Da incantatore principale servono 4 ore invece di 1 giorno, con +2 di circostanza alla prova primaria e la possibilità di farlo senza incantatore secondario. Corrisponde a `featSupplementRules.ts` e alla chiave `situational.situation.action:create-undead`.
- **Bonds of Death.** Azione gratuita, una volta al giorno. Requisito: aver lanciato animate dead in questo turno. Poi una sola azione Sostiene entrambi, finché uno dei due incantesimi non termina. Corrisponde a `reanimatorBonds.ts`. L'«una volta al giorno» non viene contato, ma è dichiarato nel suggerimento, come per le altre frequenze dei talenti.
- **animate dead → Summon Undead.** L'alias in `prereqValidator.ts:1155` (`LEGACY_SPELL_SLUGS`) è stretto: una sola voce e solo nel ramo «with a spell slot».

## Codice controllato

- **Firma dedotta** (`reanimatorFeats.ts`).
  - Non viene scritta in `signatureSpells`. Si esclude dal conteggio del limite in `SpellsPanel` e in `canMakeSignatureSpell`.
  - Sono esclusi gli incantesimi dati da oggetti.
  - Per il modo costruttore: scendendo sotto il 2° livello o togliendo il talento la firma sparisce, e risalendo torna. `hasReanimatorFeat` controlla il livello del talento e `getActiveFeats` (Archetipo Gratuito spento).
  - Valgono anche il repertorio d'archetipo a parte (`spellListData`, `ArchetypeSpellEntry`, `printSpells`) e il selettore delle evocazioni (`summonSources.ts:298`, `:337`).
- **Sostituzione** (`reanimator.ts`).
  - Chi prepara dal libro deve avere l'incantesimo nel libro; chi prepara dalla lista deve averlo nella tradizione (chierico sì, druido no: corretto, Summon Undead non è primevo).
  - Gli slot spesi, miracolosi o con un secondo incantesimo sono esclusi. Lo slot resta del suo rango.
  - In `prepareSpellInSlot(..., 1)` il valore 1 è il rango base, usato solo per la validazione: corretto.
- **+1 dei resti intatti** (`summonModifiers.ts`).
  - Si applica a CA, TS, Colpi, attacco degli incantesimi e tutti i numeri del testo delle abilità.
  - Percezione e CD restano invariate, come vuole il testo («checks», non DC).
  - L'interruttore compare solo con la Dedizione e solo su creature di `summon-undead`. Spegnendolo si torna allo statblock originale.
  - `sanitizeSummonModifiers` e `orphanBaseStatblock` sono aggiornati in modo coerente con Thoughtform e Primal.
- **Rituale** (`applyReanimatorRitual`).
  - Un rituale imparato a mano resta: niente flag, quindi non viene tolto.
  - Il passaggio a Undead Creator del Negromante è coerente con `classSpellExtras.ts:435-445` in entrambi gli ordini: il talento del Negromante prima o dopo Macabre Virtuoso.
  - `reanimatorRitual` è preservato da `initializeSpellcastingForClass`.
- **IT/EN.**
  - 8 chiavi più una situazionale, presenti in entrambe le lingue.
  - I nomi corrispondono a `feats.it.json` e `spells.it.json`: Dedizione del Rianimatore, Virtuoso Macabro, Legami di Morte, Evoca Non Morto, Creare Non Morti.
  - «+1 di stato» segue il glossario (righe 54 e 197).
- **CSS.** Lo stile sta nei fogli esistenti. A 375 il menu occupa tutta la larghezza con altezza minima di 44 px, e il tasto dei Legami è alto 44 px.

## Rilievi

### B1 (bassa): «Ripeti ultima preparazione» salva Evoca Non Morto invece dell'incantesimo sostituito

**Dove:** `src/utils/reanimator.ts:49` e `src/utils/preparedSlots.ts:139-147`. Il delegato lo dichiara come limite noto, e il test «limite noto» in `Reanimator.dom.test.tsx` lo fissa.

**Il problema.**
- `snapshotPreparationOnFirstUse` salva la preparazione finché non ci sono slot spesi. Lo scambio la salva correttamente prima della sostituzione.
- Al primo lancio successivo, però, `castPreparedSlot` la salva di nuovo, perché nessuno slot è ancora speso. A quel punto la preparazione salvata contiene Evoca Non Morto.
- Il caso normale al tavolo è proprio questo: la contemplazione si fa prima di lanciare qualcosa.
- Il giorno dopo, «Ripeti ultima preparazione» rimette Evoca Non Morto invece della preparazione scelta. La regola è chiara: il cambio dura solo fino alla preparazione successiva.

**Correzione proposta.**
- Lo slot sostituito ricorda l'incantesimo originale, per esempio `{ spellId: undead, swappedFrom: <id di prima> }`.
- `copyVisibleSlots` (lo snapshot) scrive `swappedFrom ?? spellId`. La preparazione salvata resta così quella scelta da chi gioca, comunque cadano i lanci.
- `sanitize` e `migrateCharacter` devono accettare il campo.
- Il test «limite noto» va trasformato nel caso corretto: dopo lo scambio e un lancio, la preparazione salvata è ancora Sbarramento di Forza in entrambi gli slot.
- Si accorcia anche il testo di aiuto `reanimator.swap.hint` in it/en, togliendo «Finché non lanci altri slot».

## Note (non rilievi)

- `summonModifiers.ts` ridichiara `REANIMATOR_FEAT` invece di importare `REANIMATOR_DEDICATION_FEAT`, verosimilmente per evitare un ciclo di import. Gli id coincidono (`5Cm2TYHzoO2DbQNM`).
- Bonds of Death compare solo con **esattamente** due creature di Evoca Non Morto attive. Con tre (per esempio una da pergamena) il tasto non c'è: accettabile, perché il talento lega due lanci specifici.

## Da ricontrollare nel browser

1. **REA1** (Stregone L8), Incantesimi, rango 3: riga di Evoca Non Morto con la casella «distintivo» spuntata e bloccata, con il tooltip «Incantesimo distintivo di Dedizione del Rianimatore, oltre ai soliti». Il limite delle firme resta libero per un altro incantesimo.
2. **REA1**, Compagni:
   - si evocano due creature con Evoca Non Morto;
   - compare il tasto «Legami di Morte: Sostieni entrambi»;
   - un tocco segna entrambe come sostenute;
   - a 375 il tasto è alto almeno 44 px.
3. **REA1**, scheda di una creatura di Evoca Non Morto: interruttore «Resti intatti (Dedizione del Rianimatore)». Acceso dà CA, TS, Colpi e abilità +1, con la Percezione invariata; spento torna ai valori di prima. Ricaricando la pagina lo stato resta.
4. **REA1**, situazionali sulle prove di Arcano, Occultismo e Religione: +2 facoltativo «Rituale Creare Non Morti». Il rituale compare tra i rituali; scendendo al livello 5 sparisce, risalendo torna.
5. **REA2** (Mago L5), rango 3: il menu «Rianimatore (10 minuti)» sostituisce lo slot scelto. A 375 il menu occupa tutta la riga.

## Comandi eseguiti

- `git log` / `git diff 845c6263e 16ea9937b` (delta del solo Rianimatore).
- grep e lettura parziale di `PF 2e - Book of the Dead.txt`.
- `git grep` su `GLOSSARIO-IT.md`, `feats.it.json`, `spells.it.json` e `classSpellExtras.ts`.

**Non eseguito:** test, `tsc` e lint. Come revisore non ho lanciato comandi pesanti sul PC; restano alla CI o al controllo del coordinatore.
