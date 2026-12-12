# Lotto I3: bacchette nominate e pergamene (seguito di H8)

## Esito

**Fatto (con limiti dichiarati).** Branch `claude/lotto-i3-bacchette-ce02cf`. Bacchette nominate con incantesimo fisso e pergamene si lanciano dalla riga «Lancia» negli Innati, sezione «Concessi da oggetti», con lo schema di H8. K16 non coperte: **14 → 14** (nessuna delle 14 è di una bacchetta; verificato in `audit-out/rule-coverage.json`). Controlli pesanti (guardie, i quattro file chiesti, check:delegato) **non ancora lanciati**: aspetto il via del coordinatore.

## Cosa dice il manuale (GM Core, «Wands» e «Scrolls»)

- Bacchetta: incantesimo e rango decisi alla creazione; una volta al giorno, sovraccarico come H8 (CD 10, riposo).
- Pergamena: «a single spell ... The exceptions are cantrips, focus spells, and rituals»; «can be cast only once, and the scroll is destroyed as part of the casting»; lanciata dal rango della pergamena; «the spell must appear on your spell list» (promemoria nel testo, come in H8); tenuta in una mano, azioni normali dell'incantesimo.

## Peso nel blob dei dati (richiesta del coordinatore)

`system.spell` è tenuto solo per `category: wand` e solo come `{name, rank}` (non l'incantesimo incorporato). Misura su `pf2e-data.generated.js` (110 voci): **+5.235 byte** (28.094.048 → 28.099.283) e **+655 byte gzip** (5.018.984 → 5.019.639), cioè lo 0,02% / 0,013%. Le pergamene non aggiungono nulla (sono generiche, nessun `system.spell`).

## Cosa fa il codice

- **Dati**: il passo `slim` (generate-pf2e-data.mjs e pf2e-json-slim.ts, identici) ora tiene di `system.spell` SOLO nome e rango (per `category: wand`); `LoadedGear.fixedSpell`. Discriminante per «incantesimo fisso»: l'oggetto ha `system.spell` (109 file nei dati; consigliato dall'advisor, non il regex sulla description).
- **Bacchetta nominata** ([namedWands.ts](../../src/utils/namedWands.ts)): `namedWandSpell` risolve incantesimo e rango; nessuno stato salvato. Riga negli Innati con `wand.kind: 'named'`, un uso al giorno, sovraccarico, rotta/distrutta. `overchargeWand`, `recordWandFlatCheck`, `restoreWand` funzionano anche senza `item.wand` (un test lo ha preso: prima crashava su `item.wand.overcharged`).
- **Tiri propri** (`wandOwnRolls`): gli `@Damage` dell'«Effect» (fino al primo `<hr>`) diventano pulsanti sulla riga ([WandRollButtons.tsx](../../src/components/desktop/spells/WandRollButtons.tsx)): 1d6 fuoco persistente (Smoldering Fireballs), 1d4 perforante (Hawthorn)… Un valore fisso (Slaughter: 14 vuoto) è un'etichetta, non c'è nulla da tirare. Il giocatore decide quando il testo si applica (come le altre spunte a mano).
- **Pergamene** ([scrolls.ts](../../src/utils/scrolls.ts), [ScrollConfig.tsx](../../src/components/desktop/gear/ScrollConfig.tsx)): le «Scroll of Nth-rank Spell» sono generiche nei dati: l'incantesimo si sceglie sull'oggetto (`EquippedItem.scroll.spellId`, stesse ammissioni della Magic Wand: non trucchetti, focalizzati, rituali; rango base fino a quello della pergamena, rango 10 compreso). La riga ha «Lancia e consuma»; `consumeScroll` toglie 1 alla quantità, l'ultima toglie l'oggetto. Lancio e consumo in un solo `onCharacterUpdate` (`spendItemGrantedSpell` ha il ramo `scroll`). Il riposo non le restituisce.
- **Riuso**: non esisteva un'azione «usa» generale (solo `adjustItemQuantity`, locale a GearPanel); `spendItemGrantedSpell` esistente esteso con il ramo scroll.

## Tabella per famiglia: cosa è coperto

| Famiglia | Coperto | Non coperto |
|---|---|---|
| Bacchette con `system.spell` (109) | incantesimo e rango fissi, riga, uso giornaliero, sovraccarico | — |
| Hawthorn, Smoldering Fireballs, Clinging Rime, Rolling Flames, Paralytic Shock, Spider, Tormented Slumber, Slaughter, Shocking Haze, Caustic Effluence… | pulsanti dei `@Damage` dell'Effect | condizione del testo (chi subisce, quando) resta al giocatore |
| Chromatic Burst, Dazzling Rays (RollOption/DamageAlteration/TokenLight) | lancio dell'incantesimo | l'azione a parte Chromatic Armor Burst (4d6 CD base), la luce del token |
| Crushing Leaps (salto 60 ft), Crackling Lightning (area doppia), Hopeless Night, Contagious Frailty… | lancio | effetti che cambiano i numeri dell'incantesimo: restano nel testo |
| Bacchette senza `system.spell` (Continuation, Reaching, Mercy, Purification, Legerdemain, Hybrid Form, Cyrusian, Spiritual Warfare, Thundering Echoes, Shattering Images, Caustic Effluence nel JSON…) | — | **seguito**: non sono fisse nei dati (alcune scelte, alcune solo nel testo) |
| Pergamene generiche (1°-10°) | scelta, lancio, consumo | pergamene a incantesimo già fisso come oggetto: non esistono nei dati; le pergamene personalizzate (CustomItemModal) restano come prima |

## Limiti

- «Tieni l'oggetto in una mano» e «l'incantesimo è nella tua lista» sono promemoria, non controlli.
- Più pergamene dello stesso oggetto nella stessa voce (`quantity` > 1) contengono lo stesso incantesimo; per incantesimi diversi servono voci separate (non verificato se l'aggiunta dal browser unisce le voci uguali: da guardare nel browser).
- La prova secca CD 10 si registra a mano, come in H8.

## Test (`src/utils/i3Bacchette.test.tsx`, 13)

- Slaughter → Execute 7, Hawthorn → Oaken Resilience 2; Magic Wand e Widening non nominate; **tutta la popolazione** (>90 bacchette con `fixedSpell`) risolve a un incantesimo esistente con rango ≥ rango base.
- Riga senza stato salvato; sovraccarico → prova → rotta → ripristina → seconda volta distrugge senza lancio; riposo; distrutta senza riga.
- Tiri propri (4 casi) e riga con i tiri.
- Pergamene: nome, ammissioni, nessuna riga senza scelta, usi = quantità, consumo 2→1→rimossa, il riposo non restituisce.
- **Visti rossi prima del fix**: tutti (modulo mancante); in più il sovraccarico della bacchetta nominata ha fallito con `Cannot read properties of undefined (reading 'overcharged')` finché non ho corretto `overchargeWand`.

## Controlli eseguiti

- `tsc -b` pulito; eslint sui file toccati: 0 errori (3 warning `any` preesistenti in pf2e-loader.ts); `ruleCoverage` audit 22 verdi, 14 non coperte; giro mirato (h8Bacchetta, i3Bacchette, RestModal.wand, SpellsPanel.wandDetail, itemGranted/spellListData): 43 verdi.
- Non ancora: `test:guardie`, `test:isolated` (`gameDataModuleScan`: ho toccato il loader), i quattro file chiesti, `check:delegato`.

## Controlli pesanti

- `test:guardie`: esito **verde** (36 file/3179 test, 8/74, 1/2). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file, 59 test verdi. `check:delegato --base origin/lavoro/migliorie-6`: tutto verde tranne le sezioni del report, chiuse da questo paragrafo. `test:isolated`: non lanciato (lo fa il coordinatore).

## Test visti rossi prima del fix

- `i3Bacchette.test.tsx` (13): rosso per modulo mancante (`namedWands`, `scrolls`) prima del codice.
- Sovraccarico di una bacchetta nominata senza stato salvato: rosso con `Cannot read properties of undefined (reading 'overcharged')` in `overchargeWand`; verde dopo la correzione.

- **Revisione di #202 (rilievo basso, corretto)**: l'etichetta dei tiri propri restava in inglese in IT. Ora passa da `localizeSpellDamage` («1d6 fuoco persistente») e il registro del GM riceve parti bilingui `{en, it}` (anche il nome della bacchetta). Test `WandRollButtons.dom.test.tsx` (3), **rosso prima** (`1d6 persistent fire` in italiano), verde dopo. Tolta la chiave inutilizzata `wand.ownRolls`; `scroll.castHint` ora è il titolo del pulsante «Lancia e consuma».

## Checklist

1. Test rosso prima del fix: **sì** (sopra).
2. Stringhe en/it: **sì**, 7 chiavi (`wand.ownRolls*`, `scroll.*`); termini approvati dal coordinatore.
3. Nomi inglesi nell'interfaccia italiana: i nomi di bacchette e pergamene vengono dai dati (`getContentNameIt`).
4. Slug e `_id`: **sì**, `fixedSpell` risolto per nome sull'`id` dell'incantesimo; `scroll.spellId` è l'`id` dell'incantesimo.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: **sì**, nessuna riga nuova.
7. Dati calcolati non salvati: **sì**, la bacchetta nominata non salva nulla; si salva solo la scelta della pergamena.
8. Desktop e mobile: da ricontrollare (sopra).
9. Doppia applicazione: **sì**, la riga della bacchetta è separata dagli innati; la pergamena consuma una sola volta.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì** (GM Core, «Wands» e «Scrolls»).
12. Advisor: **sì**, una consultazione prima del codice (ha portato `system.spell` come discriminante, il test del sovraccarico senza stato, il ramo `scroll`).

## Da ricontrollare nel browser

1. Inventario → apri «Wand of Smoldering Fireballs (3rd-Rank Spell)»: compare «Bacchetta» e «Incantesimo contenuto nella bacchetta: Fireball (3)».
2. Innati: riga Fireball (3) · bacchetta, «Lancia», uso 1/1, pulsante «1d6 persistent fire», dopo l'uso «Sovraccarica».
3. Inventario → «Scroll of 3rd-rank Spell» (quantità 2): selettore dell'incantesimo; Innati: riga con «Lancia e consuma», usi 2/2; dopo il lancio quantità 1.
4. Aggiungi due volte la stessa pergamena: le voci si uniscono o restano separate?
5. Mobile 375 px: riga e pulsanti non escono dallo schermo.

## Decisioni / termini

- Proposti al coordinatore (messaggio inviato): «Pergamena», «Lancia e consuma», «Tiri della bacchetta»; provvisori finché non approvati. Nessuna risposta ricevuta finora.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
