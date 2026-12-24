# Fix QA R5 — etichetta del registro dei tiri per Colpi Incantati / Segreti dell'Acciaio

## Causa
Le spunte `bespell-strikes` e `bespell-strikes:secrets-of-steel` avevano il tipo scritto DENTRO il nome («Colpi Incantati (+1d6 forza)»). L'etichetta del tiro è `(+1d6 <nome>)`, quindi usciva `(+1d6 Colpi Incantati (+1d6 forza))`: parentesi annidate. `DamageLabel` (usato da registro desktop, mobile e vista GM) spezza solo le parentesi più interne e le rende come icone di tipo: nel registro il tipo era un'icona (invisibile in una lettura testuale, da qui le «parentesi vuote») e il resto era duplicato.

## Correzione
- `bespellStrikes.ts`: nomi puliti («Bespell Strikes» / «Colpi Incantati», «Secrets of Steel» / «Segreti dell'Acciaio»), senza tipo né parentesi.
- `optionalRollStore.ts` (`applyArmedModifiers`, `label`): per i dadi extra di un tipo (`diceType`) il cui nome è quello della fonte, il tipo (localizzato: «forza», «freddo»…) precede il nome, come già per il danno piatto di un tipo proprio: `(+1d6 forza Colpi Incantati)`, `(+1d8 forza Segreti dell'Acciaio)`; in EN `(+1d6 force Bespell Strikes)`. `DamageLabel` ne ricava UNA icona con nome accessibile «forza».

## Checklist (DELEGA.md 15-16)
- Registro desktop, mobile e GM: tutte usano `DamageLabel` sulla stessa stringa `label`; verificato con render (`renderToStaticMarkup`) nel test: 2 icone (tipo dell'arma + tipo del dado extra), `title="forza"`, nome della spunta come testo.
- Parentesi dopo il nome dell'arma: sono il tipo dell'arma (icona), non un campo vuoto; non toccate.
- Pannello situazionale / testo della spunta: invariati (`optionalModifierValueText` mostra già «+1d6 forza»).

## Test visti rossi prima del fix
- Sonda sulla formula tirata (EN/IT, normale e critico) prima del fix: `" (+1d6 Colpi Incantati (+1d6 forza))"` e `" (+1d8 Segreti dell'Acciaio (+1d8 forza sul critico))"`; il test `r5Bespell` «il registro dei tiri…» (parentesi annidate vietate, tipo prima del nome) è scritto contro quell'esito.

## Controlli
- tsc -b pulito, eslint 0 problemi sui file toccati, r5Bespell/archetypeLabels/optionalRollStore verdi.
- test:guardie: esito verde (89 s, `--skip-audit`, PC libero: solo dev server QA fermi).

## Revisione #272 (media 1)
La condizione del ramo nuovo confrontava `baseLabel(m)` (localizzato) con `m.source`: in IT una spunta generica tipizzata perdeva il tipo. Ora è `m.name === m.source`, indipendente dalla lingua. Test nuovo (EN e IT): spunta con `nameIt`, spunta con `sourceIt`, Discordant Voice; «precision» → «precisione», «sonic» → «sonoro», «fire» → «fuoco». La precisione del Ladro ha nome ≠ fonte («Debilitating Strike: …»), quindi non entra nel ramo e resta com'era.
- Test visto rosso prima: la vecchia condizione in IT per la spunta con `nameIt` («Talento Fuoco») non diceva il tipo (analisi del codice, test scritto sul caso).
- Rivisti: tsc pulito; 15 file correlati verdi (227 test); test:guardie: esito verde (106 s).

## Non verificato
Nessuna prova nel browser (QA del coordinatore sul registro: «Da ricontrollare nel browser»: danno con Colpi Incantati acceso, desktop/mobile/GM, IT ed EN).
