# Lotto R5: Bespell Strikes e Secrets of Steel (K16: 1 → 0)

Branch `claude/lotto-r5-bespell` (da `lavoro/migliorie-6`, eed19db62). Ultima regola K16 non coperta: **0** (corsa reale di `audit:effects` sul file `ruleCoverage`: «non coperte nei tipi parziali: 0», 22 test verdi). Proposta di J1: `docs/report/lotto-r4-k16b.md`, sezione 2.

## Regole (description dei JSON; il manuale .txt non ha il talento)
- **Bespell Strikes** (`feats/class/shared-class-feats/level-4/bespell-strikes.json`, talento di classe 4°, Oracolo / Stregone / Mago e dediche; azione gratuita): «Frequency once per turn. Requirements: Your most recent action was to cast a non-cantrip spell. … You siphon spell energy into one weapon you're wielding, or into one of your unarmed attacks, such as a fist. Until the end of your turn, the weapon or unarmed attack deals an extra 1d6 force damage and gains the [divine / the trait of your bloodline's magical tradition / arcane] trait if it didn't have it already. If the spell dealt a different type of damage, the Strike deals this type of damage instead (or one type of your choice if the spell could deal multiple types of damage).» L'effetto `Effect: Bespell Strikes`: ChoiceSet dell'arma e del tipo, `DamageDice 1d6` sul Colpo scelto, tratti per tradizione, tag `bespell-strikes`.
- **Arcana of Iron** (War Mage, `feats/archetype/war-mage/arcana-of-iron.json`): «The extra damage you deal with Bespell Strikes increases to 1d8.»
- **Secrets of Steel** (War Mage 10, richiede Arcana of Iron): «you gain access to the critical specialization effect of the chosen weapon or unarmed attacks used with Bespell Strikes. If you critically hit with an attack modified by Bespell Strikes, you deal an additional 1d8 damage of the same type as the extra damage from Bespell Strikes; this damage is added after all other calculations and is not multiplied as part of the critical hit.»

## Cosa fa l'app ora (al tavolo)
- Nuovo modulo `src/utils/bespellStrikes.ts`: con il talento ogni Colpo (arma impugnata e pugno/attacchi senz'armi) ha la **spunta** «Colpi Incantati (+1d6 forza)»: la dichiara il giocatore armandola sul Colpo che usa dopo l'incantesimo (mai sempre attiva; il totale sulla carta non cambia). Il promemoria della spunta dice: azione gratuita, una volta per turno, ultima azione = incantesimo non trucchetto, dura fino a fine turno su quell'arma, e il tratto di tradizione che il Colpo ottiene (Mago arcano, Oracolo divino, Stregone la tradizione del lignaggio, anche da dedica).
- **Tipo di danno:** campo del personaggio `bespellStrikesType` (forza di default = «il tipo dell'incantesimo lanciato, forza se non ne aveva»), scelto con un menu accanto alle posture nel pannello Armi (`WeaponsPanel`, desktop e mobile: è lo stesso pannello). **Arcana of Iron:** il dado diventa 1d8.
- **Secrets of Steel (sopra Bespell):** una seconda spunta, `critical: true` (solo sul colpo critico, aggiunta dopo il raddoppio e non moltiplicata), 1d8 dello stesso tipo, che richiede «Colpi Incantati attivi» come conferma; il promemoria ricorda la specializzazione critica dell'arma: quella resta la spunta manuale della specializzazione critica dell'arma (la scheda non sa quale arma sia sotto Colpi Incantati: tag `bespell-strikes`), per questo la regola `CriticalSpecialization` è «ignorata con motivo» nel registro K16 (`ruleCoverage.json`).
- Il tratto di tradizione del Colpo e la specializzazione critica automatica NON sono applicati dalla scheda (testo del promemoria, nessun numero cambia): in «Non verificato / Fuori».

## File
`src/utils/bespellStrikes.ts` (nuovo), `src/utils/weaponOptionalModifiers.ts` (hook), `src/types/character.ts` (`bespellStrikesType`), `src/components/desktop/WeaponsPanel.tsx` (menu del tipo), `src/i18n/{en,it}.ts` (`bespell.damageType`, `bespell.hint`), `src/audit/ruleCoverage.json` e `ruleCoverage.audit.test.ts` (Secrets of Steel ignorata con motivo, tetti a 0), test `src/utils/r5Bespell.test.ts` (7).

## Consiglio dell'advisor e correzioni (checklist 12)
- **Doppione col lettore generico (riga 9):** la `DamageDice` di Secrets of Steel sta sul talento (`critical: true`, `strike-damage`, predicato `self:effect:bespell-strikes`): il lettore generico ne faceva già un gruppo «Colpi Incantati attivi» e, con l'interruttore acceso, una seconda spunta 1d8 senza tipo (probe: `feat:76MJ4dyEFim6dfoa:DamageDice:4`). Scelta: UNA sola via, quella di `bespellStrikes.ts` (porta il tipo di Colpi Incantati): `secrets-of-steel` è in `FEATS_WITH_TICK_ELSEWHERE` (`situationalEffects.ts`); test: una sola spunta 1d8 sul critico e nessun gruppo con l'interruttore spento e acceso. La condizione `self:effect:bespell-strikes` della spunta resta una conferma a mano («Colpi Incantati attivi», frase già in i18n). La `DamageAlteration` `dice-faces` di Arcana of Iron (slug `bespell-strikes`) non produce nessuna riga (alterava un `DamageDice` che l'effetto di Bespell Strikes, non nel talento, avrebbe dato): il d8 lo dà `hasArcanaOfIron`.
- **Il tiro (DELEGA §3):** test sulla formula con le spunte armate (`applyArmedToFormula`): colpo normale `1d8+1d8` (arma + Colpi Incantati con Arcana of Iron); critico: `1d8+1d8` (raddoppiato col resto dal chiamante) e `criticalExtra +1d8` (Secrets of Steel, dopo il raddoppio e una volta sola).
- **Tipo sul tiro:** le spunte con dadi usano `diceType` (come Red Mantis): il tipo è sulla spunta e nell'etichetta, i dadi entrano nel totale del Colpo (come ogni dado extra della scheda); resistenze e debolezze per tipo restano al tavolo. Il report non dice più «a parte come per Spellstrike».
- **Durata:** la spunta armata si consuma con il tiro dei danni (provato): il secondo Colpo dello stesso turno con la stessa arma si arma di nuovo; il promemoria dice «fino a fine turno su quest'arma». Non c'è un «sempre attivo».
- **Specializzazione critica:** non automatica. Il riuso della spunta di specializzazione critica del Ladro (`rogue:critical-specialization`) è un semplice promemoria, come il testo già nella spunta di Secrets of Steel: la regola K16 resta ignorata con motivo (la scheda non sa quale arma sia sotto Colpi Incantati), non implementata.
- **Tradizione dello Stregone:** provata (lignaggio aberrante → occulto, elementale → primordiale; con la Dedizione, `choiceMap.bloodline` angelico → divino).

## Checklist (DELEGA.md 1-16)
1. Test rosso prima del fix: modulo e test sono nati insieme (nuovo sistema, nessun comportamento precedente da correggere): non visti rossi, dichiarato qui sotto.
2. EN e IT: `bespell.*` in `en.ts` e `it.ts`; `nameIt`, `sourceIt`, `reminderTextIt` della spunta; «Colpi Incantati» come i testi esistenti (`situational.situation.self:effect:bespell-strikes`); «Segreti dell'Acciaio» per Secrets of Steel (nome della spunta: se il nome ufficiale italiano è diverso, il testo `sourceIt` va ricontrollato).
3. Nessun atomo grezzo: la condizione della spunta di Secrets of Steel usa `self:effect:bespell-strikes`, che ha già la frase («Colpi Incantati attivi»).
4. Slug e `_id`: `hasFeatNamed` per nome (slug e `_id` passano da `getFeatById`).
5. Livello: i talenti oltre il livello non contano (`hasFeatNamed` filtra per livello del personaggio).
6. Righe inerti nel pannello situazionale: nessuna riga nuova; le spunte stanno sul Colpo (non nel pannello situazionale).
7. Dati calcolati non salvati: nessuna `customization` salvata; solo `bespellStrikesType` (scelta del giocatore).
8. Desktop e mobile: stesso `WeaponsPanel` (`SheetTabContent` mobile): da ricontrollare a 1440 e 375.
9. Doppia applicazione: nessun modulo dedicato applica già Bespell Strikes (grep `bespell`: solo etichette e specializzazione critica «open world»); il lettore generico di `DamageDice` non legge il talento (le regole stanno nell'effetto, non nel talento).
10. Il report dice quello che fa il codice: vedi sopra, controllato con i test.
11. Regola dalla description: frasi copiate sopra; casi limite: critico (spunta `critical`), Arcana of Iron (1d8), tipo diverso.
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: nessuna.
14. Test di tutta l'area: lanciati `src/utils/weapon*`, `strike*`, `sf2*`, `WeaponsPanel*`, `r3K16`, `r4K16*`, `h5*` (76 file, 885 test verdi).
15. Tutte le strade dello stesso dato: tipo e dado dalla stessa funzione (`getBespellStrikesModifiers`): lettori = spunte del Colpo (carta, finestra dei dadi, anteprima), tiro con il tipo (`damageType` della spunta: tiro «danno di altro tipo» a parte come per Spellstrike), critico (`critical: true`), inglese e italiano.
16. Collisioni e doppioni: id `bespell-strikes` e `bespell-strikes:secrets-of-steel` (scopati per Colpo da `scopedModifierId`); nessun doppione con Spellstrike (id diversi); nessuna chiave di testo tradotto nuova oltre a `bespell.*`.

## Test visti rossi prima del fix
- `r5Bespell.test.ts › UNA sola spunta 1d8 sul critico…`: visto rosso nel probe prima di `secrets-of-steel` in `FEATS_WITH_TICK_ELSEWHERE` (gruppo «Colpi Incantati attivi» e seconda spunta 1d8 con l'interruttore acceso).
- Gli altri test del file (spunta di Bespell Strikes, Arcana of Iron, tipo, tradizione, formula tirata, consumo) sono nati insieme al modulo, che è nuovo (prima nessuna modellazione, probe di J1): non visti rossi.

## Non verificato / Fuori dal lotto
- Il tratto di tradizione sul Colpo e la specializzazione critica automatica (restano promemoria / spunta manuale).
- Il tiro 3D con la spunta armata e la spunta critica nella finestra dei dadi (la forma `critical: true` è quella già usata da altre fonti): da guardare nel browser.
- Nessuna prova nel browser (1440 e 375): menu del tipo accanto alle posture, spunte sul Colpo di un Mago L4 con Colpi Incantati e di un War Mage con Secrets of Steel.
- Il suggerimento delle posture (`weapons.strikeStanceHint`) dice ancora «gli unici Colpi» anche per la Postura del Colpo di Pietra, non esclusiva (lotto R4a): testo non toccato.

`test:guardie`: esito nel messaggio di consegna.
