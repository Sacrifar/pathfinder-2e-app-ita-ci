# Lotto H8: lancio da bacchetta e Wand of Widening (L11 del triage 251)

## Esito

**Fatto (con limiti dichiarati).** Branch `claude/lotto-h8-bacchetta` da `origin/lavoro/migliorie-6` (411e7c7b4). K16 non coperte **32 → 14** (−18: le 9 bacchette × 2 regole), base misurata dopo H7 e dati rigenerati. Le stringhe italiane nuove sono **provvisorie** finché il coordinatore non approva i termini.

## Cosa dice il manuale (GM Core, «Wands» e «Wand of Widening»)

- «Each wand holds a spell of a certain rank, determined when the wand is created. Cantrips, focus spells, and rituals can't be placed in wands.» Una volta al giorno, tenendo la bacchetta in una mano, con «a Cast a Spell activity using the normal number of actions for the spell»; l'incantesimo deve essere nella tua lista; si usano il tuo attacco e la tua CD.
- Sovraccarico: lanciare ancora, poi prova secca CD 10: successo = bacchetta rotta, fallimento = distrutta; sovraccaricare una bacchetta già sovraccaricata quel giorno la distrugge e non lancia.
- Wand of Widening: attivazione 2 azioni se l'incantesimo ne prende 1, 3 se ne prende 2; +5 ft al raggio di un'esplosione di almeno 10 ft, +5 ft a un cono o una linea fino a 15 ft, +10 ft a uno più lungo. Craft Requirements: lancio di 1 o 2 azioni, nessuna durata, area di esplosione (10 ft o più), cono o linea.
- Conseguenza sul design: l'ampliamento vale solo per l'incantesimo lanciato dalla bacchetta, quindi **nessuna spunta nel pannello situazionale** (come diceva il brief): il lancio dalla bacchetta è l'attivazione. Nei dati la regola del 1° rango ha `item:rank:1`, le altre `item:rank` ≤ N (ogni incantesimo che la bacchetta può contenere).

## Cosa fa il codice

- **Scelta dell'incantesimo contenuto**: sulla scheda dell'oggetto (`WandConfig`), tra gli incantesimi che il manuale ammette (non trucchetti, focalizzati o rituali; rango base fino a quello della bacchetta; per la Widening 1 o 2 azioni, nessuna durata, area valida). Stato in `EquippedItem.wand`.
- **Lancio** (schema degli oggetti con incantesimo, nessun flusso nuovo): una riga nella sezione «da oggetti» della scheda Innati, con «Lancia», uso giornaliero e rango della bacchetta; l'uso speso è `grantedSpellCasts`, azzerato dal riposo lungo (insieme al sovraccarico del giorno; rotta e distrutta restano). La riga esiste anche se lo stesso incantesimo c'è tra gli innati.
- **Widening**: la riga mostra l'area allargata (es. Fireball 20 → 25 ft, con il nome della bacchetta nel titolo) e il costo +1 azione; il lancio da slot resta di 20 ft.
- **Sovraccarico**: pulsante «Sovraccarica» dopo l'uso del giorno: lancia ancora, poi «Prova secca CD 10» (tiro) e i due esiti «Successo: rotta» / «Fallimento: distrutta»; una seconda volta nel giorno distrugge senza lancio.
- **K16**: `wideningRuleRead` (wands.ts) descrive le due regole che `wideningBonus` implementa davvero; `spellAreaRuleRead` la usa. Test sul percorso reale: le 9 bacchette × 2 regole coperte, una forma uguale di un'altra fonte non coperta.

## Non fatto / limiti

- Il dettaglio aperto dalla riga della Widening mostra l'area ampliata con il nome della bacchetta (test DOM `SpellsPanel.wandDetail.dom.test.tsx`, rosso prima della correzione: area normale senza «↑»). Il dettaglio aperto da altri punti resta normale.
- Le **bacchette nominate** con incantesimo fisso (Wand of Hawthorn, Wand of Slaying, …) e gli **scroll** non sono toccati: seguito.
- «Tieni la bacchetta in una mano» e «l'incantesimo è nella tua lista» sono promemoria nel testo, non controlli.
- La prova secca CD 10 si tira con il pulsante e l'esito si registra a mano (due pulsanti), non in automatico.

## Test (`src/utils/h8Bacchetta.test.tsx`, 17)

- Area: 8 casi (cono 15→20, 30→40, linea 60→70 e 10→15, esplosione 5 invariata, 10→15, 20→25, emanazione invariata).
- Costo in azioni; riconoscimento del nome; incantesimi ammessi (Fireball sì, durata e 3 azioni no).
- Riga di lancio: rango, un uso al giorno, spesa, riposo, sovraccarico; nessuna riga senza incantesimo o rotta/distrutta; sovraccarico due volte; esito della prova.
- Area mostrata dalla riga (25 ft con la bacchetta, 20 ft da slot); nessuna riga della bacchetta nel pannello situazionale.
- K16: le 9 bacchette; **visto rosso** prima di `wideningRuleRead` (il rilevatore dava `property:area-size`). Gli altri test sono su codice nuovo (nessun comportamento precedente da vedere rosso).

## Controlli eseguiti

- `tsc -b` pulito; eslint sui file toccati pulito; audit `ruleCoverage` (22 test) verde, 14; giro mirato (innate, itemGranted, RestModal, spellList, spellArea, spellshape, i18n, GearPanel, Wand, maxState: 46 file) verde.
- Non ancora: `test:guardie` e i quattro file chiesti (allyExtraRules, effectSuggestions, featOptionPicks, damageDiceOwnRules): dopo il via del coordinatore.

## Test visti rossi prima del fix

- `h8Bacchetta.test.tsx` › K16 delle 9 bacchette: rosso (`property:area-size`) prima di `wideningRuleRead`; verde dopo (anche con la forma `lte item:rank` dei ranghi 2-9).
- `SpellsPanel.wandDetail.dom.test.tsx` (it e en): rosso (area normale, nessun «↑») prima di passare la bacchetta al dettaglio; verde dopo.
- Gli altri test di `h8Bacchetta` sono su codice nuovo (nessun comportamento precedente da vedere rosso).

## Revisione di #179 (corretta)

- **Rituali**: il filtro guardava un tratto `ritual` che nei dati non esiste; ora `LoadedSpell.isRitual`. Test: né la Magic Wand né la Widening di rango 9 offrono un rituale (rosso prima).
- **Bacchetta riparata**: «Ripristina» toglie solo rotta, distrutta e prova in attesa; il sovraccarico del giorno resta fino al riposo (campo nuovo `checkPending` per la prova da registrare). Una bacchetta riparata già sovraccaricata mostra «Sovraccarica», che la distrugge senza lancio. Test: sovraccarica → rotta → ripristina → sovraccarica → distrutta, nessun lancio; il riposo azzera (rosso prima).
- **K16**: `wideningRuleRead` prende N dallo slug e vuole `item:rank:1` per il rango 1, `lte item:rank N` con lo stesso N per gli altri; test con il rango sbagliato non coperto (rosso prima). Conteggio invariato (14).

## Controlli pesanti

- `test:guardie`: esito **verde** (125 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules` + i test H8: 6 file verdi. `check:delegato --base`: tutto verde (tsc 0 errori, eslint 0, i18n allineata, 20 file di test) tranne la sezione di consegna del report, che questo paragrafo chiude; nota «aspetto toccato»: controllare a 1440 e 375 px (sotto).

## Da ricontrollare nel browser

1. Inventario → apri una «Wand of Widening (3rd-Rank Spell)»: compare «Bacchetta», il selettore dell'incantesimo contenuto e la regola; scegli Fireball.
2. Scheda Incantesimi → Innati: riga «Fireball (3) · Wand of Widening…» con area «25-foot burst ↑» (in italiano in metri), 2 azioni (3 per un incantesimo da 2), usi 1/1; «Lancia» consuma l'uso.
3. Dopo l'uso: «Sovraccarica» lancia ancora; compaiono «Prova secca CD 10», «Successo: rotta», «Fallimento: distrutta»; riposo lungo: uso e sovraccarico tornano.
4. Mobile 375 px: la riga e i pulsanti non escono dallo schermo.

## Checklist

1. Test rosso prima del fix: **sì** per il rilevatore K16; il resto è codice nuovo.
2. Stringhe en/it: **sì**, 12 chiavi `wand.*`; i termini italiani sono **provvisori** (richiesta al coordinatore).
3. Nomi inglesi nell'interfaccia italiana: i nomi delle bacchette vengono dai dati (`getContentNameIt`).
4. Slug e `_id`: **sì**, `wand.spellId` è l'`id` dell'incantesimo.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: **sì**, nessuna riga (test).
7. Dati calcolati non salvati nell'inventario: **sì**; si salva solo la scelta dell'incantesimo e lo stato (sovraccarico, rotta, distrutta).
8. Desktop e mobile: da ricontrollare (sopra).
9. Doppia applicazione: **sì**: l'area si allarga solo per il lancio dalla bacchetta.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì** (GM Core).
12. Advisor: **sì**, una consultazione prima del codice (sotto).

## Decisioni richieste

- Nessuna aperta. Termini italiani approvati dal coordinatore (Sovraccarica, Sovraccaricata, Rotta, Distrutta, Incantesimo contenuto) e scritti in docs/GLOSSARIO-IT.md.

## Advisor

- Una consultazione prima del codice. Ha cambiato: nessuna spunta (il lancio è l'attivazione) dopo la lettura del GM Core; schema degli oggetti con incantesimo riusato; una sola funzione per il lettore e per il rilevatore K16; test sui nove oggetti; confronti sull'area di partenza (il cono da 15 ft non prende +5 e poi +10); nessuna riga nel pannello.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
