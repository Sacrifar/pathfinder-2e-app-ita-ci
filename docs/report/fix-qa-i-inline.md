# Fix QA giro I: tiri in linea dei talenti (6a, 6b)

## Esito
Fatto in codice e test. PR in bozza verso `lavoro/migliorie-6`. Non verificato nel browser (vedi sotto).

## 6a. Pummeling Whirlpool: pulsante di tiro
**Nessun pulsante creato, per decisione del coordinatore («se nessun dettaglio di talento ha pulsanti di tiro in linea, non inventarne uno»).**
Verificato: né `RichDescription`, né `DetailModal`, né `FeatsPanel`, né `FeatBrowser`, né il pannello Azioni usano il dado 3D (`openDiceBox*` / `useDiceRoller`) per i `@Damage` di un talento: la description di un talento è solo testo, per tutti i talenti (l'unico riferimento al lancio in quei file è un test di FeatsPanel sulla frequenza).
I tiri dei talenti vivono oggi in carte dedicate, scritte a mano per il singolo meccanismo: `DragonetBreathCard`, `BarbarianBlastCards`, `ItemActivationsSection` (attivazioni degli oggetti), `PersistentDamageReminder`, `BattleFormTab` (forme da battaglia), più i tiri delle armi/incantesimi del pannello Attacchi. Un tiro in linea di Pummeling Whirlpool richiederebbe quindi una carta nuova (o un pulsante generico su tutti i `@Damage` dei talenti): è un lavoro a parte, non un'anomalia di questo talento. Il numero di dadi mostrato (11d6 dal 17°) è già giusto (lotto I2).

## 6b. Kobold Breath: dadi a formula
Prima: «(metà del tuo livello (arrotondato per eccesso))d4». Ora il numero di dadi che dipende solo dal livello si **scrive già calcolato** al livello della scheda: Kobold Breath al 9° legge «5d4» (con Breath Unleashed acceso «5d8»), in EN e IT, senza parentesi.
Dove: `descriptionWithLevelDamage` ([featInlineDamage.ts](../../src/utils/featInlineDamage.ts)), quindi tutti i punti già coperti da I2 (dettaglio in FeatsPanel / FeatBrowser / scheda mobile, riga azione). Vale solo per un talento che il personaggio **ha**; un talento non posseduto mostra ancora la formula in parole. Le formule ammesse sono solo quelle del livello dell'attore (`floor`, `ceil`, `max`, `min`, `ternary`, `gte`…): niente `@item`, `@actor.conditions` o flag.
Percorso in comune: lo stesso dei talenti con un conteggio a formula di livello. Provati nel test tutti quelli nei dati (talenti con `@Damage[(…@actor.level…)dN…]`): Kobold Breath, Aerial Boomerang, Tremor (dadi dentro le parentesi esterne), Rouse the Forest's Fury (con bonus fisso `+9`), Burning Demand e gli altri con `ternary`. Al 9° (o al livello del talento, se più alto) e al 20° nessuno ha più la formula nel conteggio.
**Restano in parole**: Rotten Slurry (un tiro dentro un altro: «((…)d4[splash])[poison]»), le guarigioni con forma propria (Fresh Produce: «(…)d4+(…)») e i tiri senza dadi («(@actor.level)[fire]»). Non toccati di proposito (forma diversa, nessun conteggio di dadi semplice).

## Correzioni dopo la revisione di #207
- **Burning Demand**: il conteggio è un numero intero per difetto (`Math.floor`): `((@actor.level/2)+2)d6` al 13° è 8d6, non «8.5d6» (la regola del talento conta +1d6 ogni 2 livelli, per difetto).
- **«ogni N livelli» ripetuto**: quando un tiro è calcolato, la frase che lo segue («danni ogni 2 livelli che possiedi» / «damage for every 2 levels you have») si toglie: Vine Lash al 10° legge «5d6 danni» (non 25d6), Rotten Slurry (primo tiro) 5d4 al 10°. **Life's Blood**: la formula Foundry `max(3, floor((livello-4)/2))` contiene già l'aumento oltre il 10° (3 al 10°, +1 ogni 2 livelli), quindi si toglie anche «più 1d6 … ogni 2 livelli oltre il 10°» (EN e IT): 4d6 al 12°. **Nessun tiro con un'etichetta `{…}` si calcola** (seconda revisione, scelta del coordinatore): l'etichetta è il testo letto e riscrivendo il tiro andrebbe persa (in IT sparivano parole: Disperse Into Petals, Unleash the Blight, Irradiate). Restano come prima della PR; test su quei tre, EN e IT, visto rosso prima. Life's Blood: la frase «più 1d6 … oltre il 10°» si prova per prima, su tutta la coda del testo (non dipende più dal limite di 60 caratteri).
- Test visti rossi prima (4): Burning Demand 12-19, Vine Lash, Rotten Slurry, Life's Blood. Ora 30 verdi con `featFrequencyDescription` e `lottoH4Varie`; eslint pulito. `tsc -b` non rilanciato (controlli pesanti sospesi dal coordinatore: il cambio è solo in `featInlineDamage.ts`).

## Test
`src/utils/featInlineDamageRoll.test.ts` (14 test): Kobold Breath a 1/8/9/20, EN e IT, senza parentesi annidate e non posseduto invariato; ogni talento con conteggio a formula di livello. **Visti rossi** prima del fix (2 rossi: formula ancora nel testo). Il test I2 «Kobold Breath con Breath Unleashed» ora aspetta `5d4` / `5d8`. Insieme a `featFrequencyDescription` e `lottoH4Varie`: 26 verdi; `tsc -b` pulito.

## Da ricontrollare nel browser
- Q22k Coboldo L9 con Kobold Breath: il dettaglio dice «5d4» (spento) e «5d8» con Soffio Scatenato acceso, senza «metà del tuo livello».
- Un talento con formula a `ternary` (es. Aerial Boomerang o Tremor) al livello della scheda: il numero dei dadi è quello giusto.
- Pummeling Whirlpool: ancora senza pulsante di tiro (voluto).

## Non verificato
`test:guardie`, suite completa, browser.
