# Banco di certificazione, lotto L3: estrazione elenchi

## Esito

Fatto. Tre estrazioni, senza cambiare il comportamento. Branch `claude/cert-l3` da `origin/lavoro/migliorie-6` (`215829230`):

| Commit | Contenuto |
|---|---|
| `409ed62b3` | le due scelte di `RogueModal` → `utils/rogueChoices.ts` |
| `30fbcd0be` | talenti offerti per posto → `utils/featOffers.ts` |
| `5e35473d3` | incantesimi offerti e posti del repertorio → `utils/spellOffers.ts` |

## File e comportamento

| File | Funzioni |
|---|---|
| `src/utils/featOffers.ts` | `getSlotFeats`, `getPrerequisiteCharacter`, `checkSlotFeatPrerequisites`, `featLevelFor`, `additionalOfferFor`, `isSlotFeatSelectable`, `getPickedFeatSource` |
| `src/utils/spellOffers.ts` | `getSpellBrowserState`, `getOfferedSpells`, `DEFAULT_SPELL_BROWSER_FILTERS`, `getRankSpellLimit`, `getEmptySpellCount` |
| `src/utils/rogueChoices.ts` | `getMastermindSkillOptions` (`null` se la scelta non c'è, come la condizione di prima), `chooseMastermindSkill`, `getEldritchArchetypeOptions`, `chooseEldritchArchetype` |
| `FeatBrowser.tsx`, `SpellsPanel.tsx`, `RogueModal.tsx` | chiamano le funzioni al posto del codice in linea |

`SpellsPanel` calcola lo stato del browser una volta (`getSpellBrowserState`) e lo passa a `getOfferedSpells` (quarto argomento, facoltativo). `getEmptySpellCount` senza blocco incantesimi conta le voci aggiunte come per un preparato, come faceva il pannello.

I limiti del repertorio per rango (`getSpellsKnownLimits`, `getCantripsKnownLimit`) erano già funzioni pure in `spellListData.ts` e restano lì.

Restano nei componenti:
- selettore dei talenti: ricerca, filtro per livello e per abilità, «Nascondi non disponibili», «Nascondi pre-Remaster», schede per tipo, ordine;
- pannello incantesimi: consumo di slot, focus e innati, rimozione di incantesimi e riti (non sono nella riga L3).

Altri lettori controllati: `ELDRITCH_TRICKSTER_ARCHETYPES` (solo `rogueEldritchTrickster` e `rogueChoices`), `mastermindSkill` (in più solo `specializationSkills`, che legge il valore scelto), il ripiego `spellSlots[rango]?.max` (solo `spellOffers`), `FeatBrowser` (le altre strade, per esempio `HeritageFeatModal`, montano lo stesso componente). L'unica copia dei filtri è nel banco (sotto, «Per L6»).

## Comandi eseguiti

| Comando | Esito |
|---|---|
| `npm run generate:pf2e-data` | dati invariati |
| vitest, `RogueModal*` e `utils/rogue*` | 14 file, 107 verdi |
| vitest, selettore talenti, `HeritageFeatModal*`, `CharacterSheetPage*`, `featAvailability*`, `rawFeatsReads.audit` | 23 file, 189 verdi |
| vitest, `SpellsPanel*`, `utils/spell*`, `components/desktop/spell*`, stampa incantesimi, `rawFeatsReads.audit` | 87 file, 1110 verdi |
| `npx tsc -b` | pulito |
| `npx eslint` sui file toccati | pulito |
| `npm run test:guardie` | esito: verde, 682 s (principale 95 file, 5872 verdi e 32 saltati; audit 14 file, 195 verdi e 3 saltati; isolati 3 file, 14 verdi) |
| `npm run lint` | 0 errori, 60 avvisi (nessuno nei file toccati) |
| `importCycles.test.ts` (dentro `test:guardie`) | 8 verdi |
| dopo `test:guardie`: `spellOffers.test.ts` con il caso Slot Sdoppiato, `tsc -b` | 9 verdi, pulito |
| dopo la revisione: i tre test a schermo con gli attesi scritti, sui componenti di prima (`215829230`) | 3 file, 36 verdi |
| dopo la revisione: gli stessi file sulla punta, più `spellOffers.test.ts` e `rogueChoices.test.ts` | 5 file, 48 verdi |
| dopo la revisione: tutti i test di selettore talenti, pannello incantesimi e `RogueModal` | 124 file, 1398 verdi |
| dopo la revisione: `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6` | verde (`tsc -b` 0 errori, eslint 0, fixture QA e 32 file di test verdi) |

`test:guardie` e `npm run lint` non sono stati rilanciati dopo le correzioni della revisione: li copre la CI.

Nessun test preesistente al lotto ha cambiato gli attesi.

## Checklist

1. Test rosso prima del fix: n.a. in senso stretto (rifattorizzazione); il rosso è stato visto rompendo la funzione, sotto.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo a schermo cambiato.
4. Slug e `_id`: n.a., nessun rilevatore nuovo; i confronti sono quelli di prima.
5. Livello: sì, i posti provati sono a livelli diversi dal livello della scheda; il blocco «sopra livello» è nel confronto.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a., nessun dato nuovo salvato.
8. Desktop e mobile: sì, i tre componenti sono gli stessi nelle due schede.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola cambiata.
12. Advisor: sì, prima del codice, prima della consegna e sui rilievi della revisione.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, le tre righe vitest sopra.
15. Tutte le strade dello stesso dato: sì, «Altri lettori controllati».
16. Collisioni e doppioni: n.a., chiavi React invariate. I memo hanno dipendenze equivalenti, non le stesse: l'elenco dei talenti non dipende più da `activeDedicationConstraint` (lo calcola `getSlotFeats` da `character` e `archetypeOnly`); l'elenco degli incantesimi dipende da `browserQuery` e `browserState` (che racchiudono personaggio, linguetta, voce, slot e Possibilità Miracolosa) invece che dai valori derivati `altMode`, `slotMode`, `browserMaxRank`, `deitySpellNames`.

## Test visti rossi prima del fix

Ordine seguito per ogni voce: funzione e test di parità con il componente **ancora intatto** (verde), poi funzione rotta apposta (rosso), poi componente ricollegato.

| Test | Rottura | Esito |
|---|---|---|
| `RogueModal.scelte.dom.test.tsx` | un archetipo in meno nell'elenco | 2 rossi su 5 |
| `FeatBrowser.offerte.dom.test.tsx` | niente archetipi nel posto di classe; «Seleziona» senza prerequisiti | 10 rossi su 14 |
| `SpellsPanel.offerte.dom.test.tsx` + `spellOffers.test.ts` | niente incantesimi della divinità; caselle vuote senza contare i noti | 6 rossi su 26 |
| i tre test a schermo con gli attesi scritti (dopo la revisione) | niente archetipi nel posto di classe; niente incantesimi della divinità; caselle vuote senza contare i noti; un archetipo in meno | 12 rossi su 36 |
| `spellOffers.test.ts`, voci aggiunte senza blocco incantesimi | prima della correzione | 3 invece di 1 |

Le prime tre righe sono dell'estrazione, coi test di allora (confronto componente ↔ funzione col componente intatto).

## Parità col componente di prima

Dopo il ricollegamento un confronto componente ↔ funzione non prova più nulla (rilievo della revisione): i tre test ora guardano solo lo schermo e confrontano con attesi scritti nel file.

**Come sono stati ricavati gli attesi.** Copia di `215829230` nello scratchpad (`git archive`, dati rigenerati, `node_modules` collegati), stessi file di test lanciati con `RILEVA=1`, valori stampati incollati nel test; poi lo stesso file è verde sulla base e sulla punta. Non importano i moduli nuovi, quindi girano su entrambe. Le opzioni del Ladro sono scritte per esteso e il salvataggio atteso è l'espressione di prima (ricalcolo col campo cambiato). Gli attesi di talenti e incantesimi cambiano con i dati pf2e e le fixture: la ricetta per rifarli è in testa ai due file.

- Talenti: 7 posti su 5 fixture (classe, abilità, stirpe, generale, archetipo con dedizione aperta). Livello per livello: nomi, prerequisiti mancanti, «sopra livello» (conteggi e impronta); «Seleziona» e provenienza su talenti fissati per nome. In questi posti non compare nessuna riga «sopra livello»: quel blocco lo coprono i test che già c'erano.
- Incantesimi: browser da «Aggiungi», da slot preparato (primo e ultimo libero, anche lista completa del libro), da voce d'archetipo, dalla seconda classe (Classe Doppia), riti, filtro del trucchetto della Furia di Sangue (totale e impronta dei primi 300 nomi per ogni serie di filtri); caselle vuote del repertorio su 4 Bardi, con tutti i ranghi aperti.
- Ladro: 4 schede (due Truffatori Mistici, un Rissoso, una resa Mente), ogni opzione scelta e confrontata col salvataggio.

## Per L6: dove il banco deve usare le funzioni

`src/certificazione/` non è toccato. In `misura/costruzione.ts`:

1. `elencoOfferto` (righe 128-143, commento 123-127) si sostituisce con:

```ts
const query: FeatSlotQuery = {
    character, category: posto.tipo, slotCategory: posto.tipo, level: posto.livello,
    ancestryId: posto.tipo === 'ancestry' ? character.ancestryId : undefined,
    heritageId: posto.tipo === 'ancestry' ? character.heritageId : undefined,
    classId: posto.tipo === 'class' ? character.classId : undefined,
};
const su = getPrerequisiteCharacter(character, posto.livello, undefined, indiceVoceNelPosto)!;
const posseduti = getOwnedFeatIds(character.feats);
return getSlotFeats(getFeats(), query).map(feat => {
    const prerequisiti = checkSlotFeatPrerequisites(feat, character, su, { archetypeOnly: query.archetypeOnly });
    const sopra = featLevelFor(character, feat, query.archetypeOnly) > posto.livello;
    return { feat, ok: isSlotFeatSelectable(feat, { ownedFeatIds: posseduti, aboveSlotLevel: sopra, prerequisitesMet: prerequisiti.met }) };
});
```

   Il posto d'archetipo è `category: 'class'`, `archetypeOnly: true`, senza `classId`; la seconda classe usa `classId: secondaryClassId` (così fa `CharacterSheetPage`, righe 736-838). `ok` deve essere «si può prendere», non solo «prerequisiti soddisfatti»: con una dedizione aperta l'elenco contiene talenti sopra il livello.

2. In `applica`, la `source` del talento è `getPickedFeatSource(feat, posto.tipo)`, non il tipo del posto.
3. Gli incantesimi del Bardo (righe 374-379) si prendono da `getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango })`, scartando `isRitual` finché il secondo difetto sotto è aperto (al 6° il rituale «Bacchanalia» sarebbe tra i primi tre per nome).
4. Mente e Truffatore Mistico: `choose…` di `rogueChoices` seguito dal salvataggio.

Differenze della copia di L0 rispetto al selettore: stirpe fissa `human`, senza retaggio né stirpe adottata; niente tratti del pacchetto personalizzato né elementi del Cineta; niente Additional Feat; niente vincolo di dedizione; prerequisiti senza il livello effettivo.

## Difetti dell'app trovati

Nessuno corretto. Da decidere:

1. **Il browser offre incantesimi di ogni rango a qualunque livello** (`src/utils/spellOffers.ts:87`, `getOfferedSpells`; prima in `SpellsPanel.tsx`; l'aggiunta è `addBrowserSpellTo`, `src/utils/spellsPanelState.ts:168`). Scenario provato montando il pannello: `QLV-04-bardo-L4`, «Aggiungi incantesimo», rango 5 (88 voci), «Aberrant Form», «+ Impara incantesimo»: finisce nel repertorio di un Bardo di 4°. L'aggiunta non guarda neppure il limite del repertorio. Può essere voluto (pianificare in anticipo), ma la proprietà del banco «nessuna opzione offerta sopra il livello» (§2.5, «Legalità») qui sarebbe rossa.
2. **«Aggiungi incantesimo» elenca anche un rituale** (`src/utils/spellOffers.ts:76`, `getOfferedSpells`: il ramo dell'incantesimo normale non scarta `isRitual`). Scenario: `QLV-04-bardo-L4`, «Aggiungi incantesimo»: tra gli incantesimi c'è «Bacchanalia» (rituale di rango 6).

## Non verificato

- Nel browser nulla.
- Nel pannello montato non sono provati Possibilità Miracolosa, Slot Sdoppiato e Combinazione di Incantesimi: c'è solo la prova della funzione (`spellOffers.test.ts`), senza confronto col componente di prima.
- Nessuna fixture del confronto ha stirpe adottata, tratti di un pacchetto personalizzato o un Cineta: quei filtri sono spostati riga per riga e coperti solo dai test che già c'erano.
- Suite completa, `test:isolated`, audit, build: CI.

## Da ricontrollare nel browser

È una rifattorizzazione: a schermo non deve cambiare nulla. Ogni ricetta vale a 1440 e a 375, in italiano e in inglese (i testi qui sono quelli italiani; i numeri sono uguali). I numeri sono stati letti montando i componenti sulle fixture, con i filtri come si aprono.

| Fixture | Passi | Atteso |
|---|---|---|
| `QFA-06-ladro-eldritch-trickster-L10` | Gestione Ladro → linguetta «Racket» | tendina «Archetipo del Truffatore Mistico» su «Mago», con 5 archetipi più la voce vuota: Magus, Necromante, Psichico, Fattucchiere, Mago (con Carisma 10 «Bardo» non c'è); scelto «Fattucchiere», la tendina resta su «Fattucchiere» alla riapertura; rimesso «Mago» |
| `QFA-06-ladro-eldritch-trickster-L10` | piano → posto vuoto «Talento di classe» di 4° livello | si apre su «Classe» con 33 righe; schede «Classe 33», «Dedizioni 204», «Talenti di archetipo 4», «Archetipi di classe 15», «Tutti 256»; in «Tutti» 256 righe; su una riga con prerequisiti mancanti «Seleziona» è spento |
| `QFA-06-ladro-eldritch-trickster-L10` | piano → posto vuoto «Talento di abilità» di 2° livello | nessuna scheda per tipo, 154 righe |
| `Q12-bardo-composizioni-L20` | Incantesimi → «Aggiungi incantesimo» | «Mostrati 300 / 756»; rango «C»: 40 voci; «1»: 104; «5»: 88 |
| `Q12-bardo-composizioni-L20` | Incantesimi → aprire tutti i gruppi di rango (1-8 si aprono chiusi) | caselle vuote: Trucchetti 5; rango 1: 1; rango 2: 3; rango 3: 2; ranghi 4-9: 3; rango 10: 2 |
| `QLV-04-bardo-L4` | Incantesimi → gruppi per rango | caselle vuote: Trucchetti 5; rango 1: 3; rango 2: 3 |

## Visto di passaggio

- In `getOfferedSpells` gli incantesimi della divinità dipendono da `getClassNameById(classId)` per la voce di classe: un Guerriero che incanta solo con la Dedizione del Chierico non passa da quel ramo. Comportamento di prima, non controllato sulle regole.
- I tre moduli nuovi sono in `docs/MAPPA-APP.md` (§2.2 e §2.9; file aggiunto al lotto dal coordinatore).

## Decisioni

Prese dal coordinatore: i due difetti in «Difetti dell'app trovati» vanno nel lotto `bug-banco-2`, non si correggono qui.

## Advisor

Tre consultazioni.

- Sui rilievi della revisione: attesi presi dai componenti di prima in una copia a parte e non dalla funzione di oggi, `null` distinto da elenco vuoto per la Mente, stato del browser calcolato una volta. Seguito.
- Prima del codice: test di parità col componente intatto prima di ricollegare, «offerto» distinto da «selezionabile», elenchi passati come argomento, niente blocco sul limite del repertorio. Seguito.
- Prima della consegna: numeri delle ricette da leggere a schermo e non calcolati a mano, caso Slot Sdoppiato mancante, difetto da provare e citare con file e riga, altri lettori e righe di L0 da ricontrollare. Fatto.
