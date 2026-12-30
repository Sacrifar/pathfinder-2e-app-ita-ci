# Revisione PR #641: Sacred Spells (Necromante Consacrato)

Branch `origin/claude/sacred-spells` (head `2597f4f50`), base `origin/lavoro/migliorie-6`. Ho letto codice, JSON e manuale; non ho lanciato test.

**Esito: 0 alte, 0 medie, 0 basse.**

## Regola: description completa e manuale

- **JSON** (`feats/archetype/hallowed-necromancer/sacred-spells.json`, `_id` `bJbWM6zcOeDvCOiZ`). Talento di livello 4 con `rules: []`, quindi tutto il comportamento sta nel testo.
  - Sette incantesimi entrano nella lista e «sono di necromanzia per te».
  - Si preparano o si imparano come quelli della propria lista.
  - Poi «Choose one of these two benefits»:
    - preparato: in 10 minuti si sostituisce un incantesimo preparato con un sacro dello stesso rango;
    - spontaneo con gli incantesimi firma: due sacri entrano nel repertorio e sono di firma, in aggiunta alle firme normali; si possono cambiare quando si guadagna un rango nuovo.
- **Manuale** (Book of the Dead, txt righe 1415-1449). Testo identico, con i nomi pre-Remaster. Nel JSON i nomi Remaster corrispondono:
  - chill touch → Void Warp;
  - disrupt undead → Vitality Lash;
  - disrupting weapons → Infuse Vitality.

  Gli altri quattro sono uguali: death ward, holy cascade, magic stone, sunburst. `SACRED_SPELL_NAMES` contiene esattamente questi sette.
- **«Di necromanzia per te».** Il Remaster non ha scuole: nessun effetto, come dice il delegato. È corretto.

## Effetto reale nella scheda (non solo testo)

Lo stato è calcolato da `sacredSpells.ts`; nel personaggio restano solo le due scelte, nella `choiceMap` del talento.

### Lista (ogni incantatore)
I sette incantesimi contano come propri in:
- il browser «Solo la mia tradizione», sia della classe sia della dedica (`SpellsPanel.tsx:341`). Esempio: un Druido trova Void Warp e Holy Cascade, che non sono primali;
- l'avviso di tradizione, che sparisce dalla riga e dalla voce dell'archetipo;
- bacchette e pergamene (`itemSpellAccess.ts`) e bastoni (`staves.ts`), sia per la preparazione sia per le righe.

### Preparato da libro (Mago, Magus, Strega)
- `getPreparableSpellIds` aggiunge i sacri. Il browser di uno slot li mostra anche senza «Mostra lista completa».
- `addBrowserSpellTo` (`spellsPanelState.ts:190`) li prepara **senza** scriverli nel libro (`knownSpells`). Lo scambio non lascia residui, e Maestria negli Incantesimi resta quella di prima.
- I preparati da lista (Chierico, Druido) passano dal filtro di tradizione, che ora include i sacri.

### Spontaneo con le firme
- Il beneficio vale solo se il blocco principale è spontaneo e di classe, perché la dedica non dà il privilegio delle firme. Bardo, Stregone, Oracolo, Psichico ed Evocatore lo hanno tutti.
- Le due scelte:
  - entrano nel repertorio (`getValidKnownSpellIds`) e alzano il limite del loro rango (`getSpellsKnownLimits`); un trucchetto alza il limite dei trucchetti;
  - sono di firma (`isSignatureSpell`) senza contare nel distintivo n/m: «in addition to your normal signature spells»;
  - hanno il lucchetto, e la casella della firma è nascosta (`SpellRow.tsx:138-142`).
- Le scelte offrono solo ranghi che il personaggio lancia, e la seconda tendina esclude la prima.
- Con `isSacredSignature` i ranghi superiori compaiono per gli incantesimi potenziabili (Infondere Vitalità al 2°), non per Pietra Magica, che non si potenzia.

### Approssimazione dichiarata, accettabile
Il testo prevede lo scambio in 10 minuti su un incantesimo già preparato. La scheda invece lascia mettere un sacro anche in uno slot vuoto, già alla preparazione del mattino.
- Al tavolo lo stesso risultato si raggiunge legalmente 10 minuti dopo.
- La scheda non tiene il tempo.
- Il giocatore lo sa dal testo del talento.

Per questo non lo considero un rilievo.

## Modalità builder

- Il talento è letto con `getEffectiveFeats`, quindi sotto il livello 4 non dà niente e risalendo torna.
- Una scelta di rango non ancora lanciabile resta salvata ma non conta (`getSacredPicks`).
- Cambiare scelta riscrive solo la `choiceMap` (`setFeatMap`). Togliere il talento toglie tutto, perché il resto è calcolato.
- Un sacro preparato da un Mago resta nello slot anche se poi il talento viene tolto, come qualunque scelta salvata. È coerente con la regola di non cancellare.

## IT/EN

- La chiave nuova `ui.grantedBySacredSpells` c'è in entrambe le lingue.
- Il nome «Incantesimi Sacri» esisteva già.

## Da ricontrollare nel browser

Valgono le 5 righe del report del delegato (SS1 Bardo, SS2 Mago, a 1440 e a 375). In più:

1. **Druido con Sacred Spells (375, IT).** Incantesimi → slot di rango 1 → «Solo la mia tradizione». Compare «Distorsione del Vuoto» tra i trucchetti preparabili (non è primale), senza avviso di tradizione.
2. **SS1 Bardo.** Nella stampa (pagina incantesimi) «Infondere Vitalità» e «Pietra Magica» sono nel repertorio, con la stella della firma.

## Comandi

Solo lettura: `gh pr view`, `git diff`, `git show`, `git grep`; `node` per leggere il JSON del talento; grep e lettura parziale di Book of the Dead.
