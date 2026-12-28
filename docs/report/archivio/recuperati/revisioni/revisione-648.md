# Revisione PR #648 (V): Evocatore Maestro, slot d'evocazione e menu dello slot sacrificato (QA n273 M1 e B1)

- **Branch:** `claude/fix-evocatore-maestro` → `lavoro/migliorie-6`, testa `d022b3050`, 2 commit.
- **Codice:**
  - `src/utils/restrictedSlotSpells.ts` (condizione di `castableFromRepertoire`);
  - `src/components/desktop/SummonerModal.tsx` (riquadro anche senza eidolon).
- **Test e documenti:** 3 file di test (4 casi nuovi, 1 riscritto, 1 file nuovo con 3 casi), `MAPPA-APP.md`, report del delegato.

**Esito: 0 alte, 0 medie, 0 basse.**

## Regola, verificata su Impossible Magic (.txt)
- **Signature Spells** (Evocatore, 3°, riga 4546): sono i distintivi normali, uno per rango, che si intensificano liberamente. Non è «Unlimited Signature Spells», che era il privilegio legacy. Il vecchio commento («L'Evocatore (Unlimited Signature Spells, 3°) potenzia liberamente tutto il repertorio») era quindi sbagliato, e con lui la condizione `slot.source === 'master-summoner'` che lasciava passare ogni evocazione del repertorio.
- **Master Summoner** (talento 6, riga 5500): «designate one of your spell slots to become two summoning slots of the same spell rank, from which you can cast only spells with the summon or incarnate trait». Restringe gli incantesimi lanciabili e non concede nessuna esenzione dalle regole del repertorio. Uno spontaneo lancia a un rango solo ciò che conosce a quel rango o un distintivo.
- **Legendary Summoner** (talento 20, riga 5829): «you can use those slots to cast summon or incarnate spells heightened to 10th rank… you don't count as having 10th-rank spell slots for other abilities or rules».
  - Nessun requisito di distintivo o di versione imparata, che al 10° sarebbe impossibile, perché non si hanno slot di 10°.
  - Quindi ogni summon o incarnate del repertorio va bene. La lettura del delegato è corretta.

## Codice
- **`castableFromRepertoire`.** Ora passa ciò che è conosciuto al rango dello slot (`spell.rank === slot.rank`), lo slot di 10° di Master Summoner (Legendary), i distintivi (`isSignatureSpell`) e le versioni imparate a quel rango (`heightenedSpells`, con `resolve` sullo slug).
  - Conscious Spell Specialization usa la stessa funzione e non cambia: per lei la prima condizione non c'era.
  - Lo slot di 10° esiste solo se `applyMasterSummoner` lo crea con Legendary (`rank === 9 && level >= 20 && hasEvolutionFeat('legendary-summoner')`), quindi la sola condizione `slot.rank === 10` è sufficiente.
- **Altri lettori.** `RestrictedSlots` (righe del gruppo) e `summonSources` («Evoca…») passano da `getRestrictedSlotSpells`. Le righe del repertorio ai ranghi superiori (`getSpontaneousHeightenedSpells`) usano già la regola «distintivo o versione imparata», quindi gruppo e repertorio sono coerenti.
- **`SummonerModal`.**
  - Il riquadro compare con `eidolon || hasEvolutionFeat(character, 'master-summoner')`. Nome, descrizione, tradizione e scelta del drago restano dentro `eidolon &&` o `eidolon?.id === 'dragon'`, quindi niente accessi a `eidolon` nullo.
  - `hasEvolutionFeat` (`eidolonFeats.ts`) passa da `getEffectiveFeats`, quindi dipende dal livello. In modalità builder, sotto il livello del talento il menu sparisce, come le righe, che `applyMasterSummoner` non crea sotto il 6° o senza talento.
  - Con l'eidolon il menu resta uno solo (c'è un test).

## Test
- `restrictedRows`: il caso riscritto si aspettava, secondo la regola sbagliata, due evocazioni di rango 1 non distintive in uno slot di 3°. Ora lo slot di 3° contiene:
  - Summon Animal (distintivo) e Summon Fey (imparato al 3°): dentro;
  - Summon Undead (rango 1, né distintivo né imparato al 3°): fuori;
  - Summon Dragon (fuori repertorio): fuori.
- `summonerSignature`: 4 casi (imparata al rango 1 non distintiva, imparata al 3 contro slot di 4, distintiva, rango base uguale). I due Legendary esistenti restano verdi.
- `SummonerModal.slotEvocazione`: menu senza eidolon, con eidolon (uno solo), senza talento. Visto rosso prima del fix.

## Note (non rilievi)
- `isSignatureSpell` legge `signatureSpells` salvati per intero, compresi quelli in conflitto della #640 (due dello stesso rango). Un Evocatore con due evocazioni di 1° rango segnate come distintive (con l'avviso di conflitto) le vede entrambe nello slot d'evocazione finché non ne toglie una. È lo stesso comportamento delle righe del repertorio ai ranghi superiori e dipende dalla scelta della #640 (mai riscrivere le scelte salvate), non da questa PR.
- Le due segnalazioni «fuori ambito» del delegato sono preesistenti; secondo la regola dei fuori lista vanno assegnate:
  - il menu offre i ranghi 1-9 anche senza slot a quel rango (la scelta non produce nulla);
  - un gruppo senza evocazioni lanciabili mostra solo icone ed elenco: manca un promemoria, cioè un testo nuovo da approvare.
- Il report dichiara test:guardie, check:delegato e `tsc -b` ancora da fare.

## Comandi eseguiti
- `gh pr view 648`, `git diff origin/lavoro/migliorie-6...origin/claude/fix-evocatore-maestro`.
- `git show` di `restrictedSlotSpells.ts`, `summonerSpells.ts` (`applyMasterSummoner`), `eidolonFeats.ts`, `spellHeightening.ts` (`isSignatureSpell`), `SummonerModal.tsx` e del report.
- Grep su Impossible Magic (Signature Spells, Master Summoner, Legendary Summoner).
- Tutto in sola lettura; nessun test lanciato.

## Da ricontrollare nel browser (1440 e 375, italiano)
1. EVF2: nel gruppo «Evocatore Maestro» di 4° rango ci sono 2 icone e nessuna riga di Evoca Animale; «Evoca…» dalla riga di 1° rango offre solo il rango 1.
2. EVF2: Evoca Animale segnato come distintivo compare nel gruppo e «Evoca…» si apre al 4°; tolta la spunta e scelta la versione di 4° rango dal menu delle versioni, torna nel gruppo.
3. EVF2: modale Evocatore, linguetta Panoramica: c'è solo il menu «rango dello slot sacrificato» (4), senza «Tuo Eidolon». Con «Nessuno» il gruppo sparisce, con 4 torna.
4. Un Evocatore con eidolon: il riquadro ha nome, descrizione, tradizione e un solo menu.
5. EVF2 portato sotto il 6° in modalità builder: il menu sparisce dal modale e il gruppo sparisce dal pannello.

---

## Delta `d022b3050` → `dfe3f9313`: le due segnalazioni fuori ambito

**Esito: 0 alte, 0 medie, 0 basse.**

### Menu del rango sacrificato
- **Da dove vengono i ranghi.** `getMasterSummonerRanks(level)` legge la tabella degli slot dell'Evocatore (`calculateSpellSlots(getClassIdByName('Summoner'), level)`), non gli slot della scheda. Così il rango già sacrificato resta nell'elenco, anche se il suo slot normale ora vale 0. `applyMasterSummoner` è chiamato da `processClassSpellExtras` sulla stessa tabella (`calculateSpellSlots(character.classId, lvl)` nel ramo Summoner), quindi menu e calcolo concordano.
- **Evocatore come seconda classe.** I ranghi sono quelli dell'Evocatore, perché nella vista della seconda classe `classId` è l'Evocatore. C'è un test che lo prova.
- **Builder-mode.** Un rango salvato e non più disponibile (scheda scesa di livello) non viene cancellato. Resta come opzione disabilitata «9 (nessuno slot a questo livello)», selezionata, e `applyMasterSummoner` non crea slot finché manca lo slot di quel rango. Risalendo di livello torna da solo (test 20 → 14 → 20). È l'invariante «mai cancellare scelte per il livello».
- **Testi.** Le chiavi nuove `summoner.masterSummonerUnavailable` e `spells.*` ci sono in IT ed EN; il segnaposto `{rank}` si sostituisce con `replace`.

### Gruppo d'evocazione senza righe
- **Etichetta del gruppo.** `restrictedSlotAllowedLabels` per Master Summoner restituisce i tratti, al posto dell'elenco di tutte le evocazioni del gioco: «incantesimi con il tratto Convocazione o Incarnato». Sono i nomi di `traitLabel.ts` (`summon: 'Convocazione'`, `incarnate: 'Incarnato'`) e del glossario (riga 219: summon = Convocazione, per evitare la collisione con la scuola). La stampa (`printSpellPage`) usa la stessa funzione, quindi anche lì non c'è più l'elenco lungo. Gli altri slot ristretti non cambiano.
- **Promemoria.** `getEmptySummonSlotHint` scatta solo per Master Summoner e solo quando il gruppo non ha righe. Distingue due casi:
  - c'è un'evocazione (tratto summon/incarnate, rango tra 1 e quello dello slot) ma non è lanciabile: «rendine una distintiva o imparane la versione di questo rango»;
  - non c'è nessuna evocazione: «Nel repertorio non hai evocazioni…».
  
  Il testo segue la regola verificata sopra («Impossible Magic», Signature Spells e Master Summoner), e i nomi sono coerenti col glossario («distintiva», «evocazione»).

### Nota (non un rilievo)
- Il test di DOM sul testo del gruppo confronta la frase intera. Cambiare la formulazione vorrà dire aggiornarlo, ma è voluto.

### Comandi eseguiti
- `git show dfe3f9313`; `git show` di `classSpellExtras.ts` (ramo Summoner), `traitLabel.ts`, del glossario e del test del modale; grep delle chiavi in `it.ts`/`en.ts`. Tutto in sola lettura; nessun test lanciato.

### Da ricontrollare nel browser (1440 e 375, IT ed EN)
1. EVF2: il menu del rango sacrificato offre 1-4 (e «Nessuno»), non 1-9.
2. EVF2 portato al 5° in modalità builder e poi di nuovo al 7°: al 5° il menu sparisce perché manca il talento; al 7° torna con 4.
3. Evocatore di 20° con rango 9, sceso al 14°: nel menu «9 (nessuno slot a questo livello)», selezionato e grigio, e nessun gruppo d'evocazione; risalito al 20° il gruppo torna.
4. EVF2 senza distintivi: il gruppo dice «incantesimi con il tratto Convocazione o Incarnato» e, sotto, «Nessuna evocazione lanciabile…».
5. Stampa di EVF2: la riga degli slot d'evocazione mostra i tratti, non l'elenco delle evocazioni.
