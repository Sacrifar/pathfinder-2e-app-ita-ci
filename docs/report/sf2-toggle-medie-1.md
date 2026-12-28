# sf2 toggle medie 1: analisi delle 15 voci «media», fatte 3

## Esito
Fatto. Branch `lavoro/sf2-toggle-medie-1` (da `lavoro/seguiti-finali-2`), niente push. Delle 15 voci «da implementare (media)» dell'audit toggle ne ho implementate 3 (Opportune Opening, Tumble Behind (Ladro), We Are One: stesso schema «bersaglio Impreparato contro il Colpo»). Le altre 12 restano nell'audit come sono, classificate qui sotto. Un quarto punto non l'ho preso: vedi «Perche' solo 3».

## Correttivo dopo la revisione (1 MEDIA + 1 BASSA + riclassificazione): sostituisce le parti sotto dove in contrasto
1. **MEDIA, somma delle tre spunte**: avendo id diversi e tipo senza tipo, armare insieme (es. Capriola alle Spalle + Siamo Uno) dava +4. Ora le tre sono alternative: nell'helper `offGuard` (`strikeActionTicks.ts`) ognuna ha `exclusiveWith` verso le altre due, e `weaponOptionalModifiers.ts` riscrive anche `exclusiveWith` con gli id dell'arma (`scopedModifierId`): senza questo il nome base non coincideva mai con l'id del tick sulla scheda e l'esclusione non scattava (pre-esistente: nessun altro tick d'arma usava `exclusiveWith`). Test: armarne tre ne lascia una sola, totale +2; riarmarne un'altra sostituisce la precedente.
2. **BASSA, nome**: l'id/nome del tick di Ladro e' ora `Tumble Behind (Rogue)` (nome IT «Capriola alle Spalle (Ladro)» via `localizeSourceName`); test sulle tre etichette italiane («Apertura Opportuna», «Capriola alle Spalle (Ladro)», «Siamo Uno»).
3. **Audit**: riclassificate come «eccezione» con motivo cringe, spirits-interference, divine-rebuttal, sheltering-slab, crystal-luminescence, soul-warden/undead-nearby e ascended-celestial-nimbus (7 righe: il nimbo era il settimo della lista); restano «da implementare (media)» le 4 bloccate (protective-sheath, triangulate, ascended-celestial-will, divine-castigation) e undersea-privateer.
4. Modello «+2 senza tipo» confermato dal coordinatore.
5. Verifiche (con `--maxWorkers=2`, un comando alla volta): `tsc -b` 0 errori; eslint 0; 114 file / 1116 test pertinenti verdi (audit toggle, importCycles inclusi); `audit:effects` 22 file / 134 verdi; `check:delegato` VERDE. Nota: `--maxWorkers=2` con `vitest.audit.config.ts` da' «options.minThreads and options.maxThreads must not conflict» (nessun test): per l'audit uso `npx vitest run --config vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

## Passo 0: le 15 medie
Verificato nel JSON (description + regole) e nel codice. Nessuna era gia' gestita altrove.

| Voce (chiave audit) | Che cos'e' | Esito |
|---|---|---|
| opportune-opening (Blackjacket 10, reazione) | Colpo in mischia contro la creatura appena colpita in critico dall'alleato: il bersaglio e' Impreparato contro questo Colpo (EphemeralEffect Off-Guard) | **FATTA** (spunta sul tiro) |
| tumble-behind-rogue / tumble-behind (Ladro 1) | Dopo una Capriola (Tumble Through) riuscita il nemico e' Impreparato contro il prossimo attacco del turno | **FATTA** (spunta sul tiro) |
| we-are-one (Beast Lord 14) | Condividendo lo spazio con il compagno unito, il bersaglio e' Impreparato contro il primo Colpo di ogni round | **FATTA** (spunta sul tiro) |
| protective-sheath (Nano 5) | Con il fodero del pugnale del clan il bonus di parata alla CA sale da +1 a +2 (AdjustModifier `add`, slug `parry-bonus`, sull'Effetto Parry) | **BLOCCATA**: l'AdjustModifier agisce sul FlatModifier di un altro oggetto (l'Effetto di libreria «Parry», con una ChoiceSet `weapon-parry`), non sul talento stesso; servono modifiche a `recalcEffects.ts` e a `featAdjustModifiers.ts`. Lotto proprio |
| triangulate (Sniping Duo 4) | Niente penalita' al secondo incremento di gittata con balestra/arma da fuoco; -3 al terzo ecc. | **BLOCCATA**: la scheda non modella la penalita' di incremento di gittata (nessuna scelta dell'incremento sul tiro a distanza). Prima il modello degli incrementi |
| undersea-privateer / undersea-privateer (Corsaro Sottomarino 2) | Se esperto nell'arma, in acqua o sott'acqua ottieni la specializzazione critica | **DA FARE (UI)**: stesso schema dello switch «Specializzazione critica» di Ranger/Bardo in `WeaponsPanel.tsx` (checkbox per Colpo, `critSpecEffect` in `strikeData.ts`) con controllo «esperto nell'arma»; richiede una riga nella scheda armi, quindi un controllo nel browser. Non preso (vedi sotto) |
| ascended-celestial-will (Celestiale Asceso 12) | Una volta all'ora tiri due volte il TS Volonta' e usi il migliore (RollTwice) | **BLOCCATA**: la scheda non ha il «tira due volte» (nessun supporto a fortuna/sfortuna nel tirare) |
| divine-castigation (Chierico) | Harm/Heal con il tratto sacro/empio: danno spirituale ai nemici del tratto opposto | **BLOCCATA**: e' una scelta al lancio (`placement: spellcasting`) che altera tratti e tipo di danno dell'incantesimo; nessuna barra di lancio la legge (famiglia `spellshape`) |
| divine-rebuttal (Chierico 6, reazione) | Colpo con l'arma preferita della divinita' (+tratto sacro/empio); se colpisce gli alleati ottengono +2/+3 al TS | **ECCEZIONE**: il beneficio e' degli alleati; sul PG resta solo il tratto sull'arma (AdjustStrike), nessun numero sul suo tiro: testo |
| cringe (Coboldo 1, reazione) | Penalita' al danno del Colpo del nemico (livello+2), applicata a lui (`affects: origin`) | **ECCEZIONE**: l'effetto e' sul tiro dell'avversario, non sulla scheda: testo |
| spirits-interference (Barbaro 6) | Finche' dura l'ira i Colpi a distanza contro di te richiedono prova piatta CD 5 (`affects: origin`) | **ECCEZIONE**: effetto sul tiro dell'attaccante: testo |
| sheltering-slab (Nano 5) | Non sei Impreparato per l'accerchiamento (flanking) quando sei contro un muro di pietra | **ECCEZIONE**: la scheda non modella l'accerchiamento ne' lo stato Impreparato derivato |
| crystal-luminescence (Kashrishi 1) | Il corno emette luce (raggio 20/40 piedi) | **ECCEZIONE**: solo luce del token (ActiveEffectLike su flags di luce) |
| soul-warden-dedication / undead-nearby | Luce del simbolo di Pharasma con non morti vicini | **ECCEZIONE**: solo luce del token |
| ascended-celestial-dedication / ascended-celestial-nimbus | Alone di luce 9 m + effetto agli alleati (Aura) | **ECCEZIONE**: luce e aura sugli alleati (token e GM), non sulla scheda del PG |

Quindi: 3 fatte, 1 da fare solo con interfaccia (Undersea Privateer), 4 bloccate da modelli che mancano (parata come effetto con AdjustModifier incrociato, incrementi di gittata, tirare due volte, scelte di lancio), 6 eccezioni (effetto sull'avversario, sugli alleati o sulla luce del token).

## Perche' solo 3
Il brief ammetteva fino a 4. Le tre fatte condividono la stessa spunta; la quarta candidata, Undersea Privateer, aggiunge una riga alla scheda armi (`WeaponsPanel.tsx`, con testo i18n e un controllo visivo nel browser): l'ho lasciata in coda per non mescolare un cambio di interfaccia nello stesso lotto, e perche' al coordinatore va deciso se la nuova riga stia accanto a quelle di Ranger e Bardo.

## Frasi implementate
- **Opportune Opening** (Blackjacket 10, reazione; Foundry): «Trigger An ally lands a critical hit on a creature within your melee reach. ... You make a melee Strike against the same creature your ally just hit. The creature is Off-Guard against this Strike.» Spunta sul tiro per colpire dei Colpi **in mischia** (non a distanza).
- **Tumble Behind** (Ladro 1; Player Core): «When you successfully Tumble Through, the foe whose space you passed through is Off-Guard against the next attack you make before the end of your turn.» Spunta sul tiro per colpire di ogni Colpo (mischia e distanza: «next attack»).
- **We Are One** (Beast Lord 14; Foundry): «A target is automatically Off-Guard against the first Strike each round each of you and your united companion make while sharing one another's spaces...» Spunta sul tiro per colpire dei Colpi.
Rappresentazione (decisione del delegato, da confermare): Impreparato e' -2 alla CA del **bersaglio** (la scheda non ha la CA del bersaglio): la spunta e' l'equivalente **+2 al tiro per colpire**, di tipo senza tipo cosi' non compete con i bonus di circostanza dell'attaccante; stesse soglie di colpo e critico. Il promemoria sotto la spunta lo dichiara e avvisa che non si cumula con altri Impreparato (il giocatore non la arma se il bersaglio lo e' gia', per esempio accerchiato). Mai sempre attiva: dipende dal bersaglio e dal momento.

Codice: [strikeActionTicks.ts](../../src/utils/strikeActionTicks.ts) (`getStrikeActionTicks`, file del lotto D, esteso: ora le tre spunte Impreparato escono prima del ritorno anticipato per le armi a distanza), richiamato dal solito punto di `weaponOptionalModifiers.ts`. Audit: le tre righe passano a «eccezione: gestito altrove (strikeActionTicks.ts)». Nomi IT gia' in uso: «Apertura Opportuna», «Capriola alle Spalle (Ladro)», «Siamo Uno», «Impreparato» (off-guard). Nessuna chiave i18n nuova (testi nei campi `*It` del modificatore).

Test: [sf2ToggleMedie1.test.ts](../../src/utils/sf2ToggleMedie1.test.ts), 4 test scritti prima del codice (3 rossi): Opportune Opening (+2 senza tipo sul tiro `attack` su Spada corta e pugno, assente sull'Arco corto), Tumble Behind (Spada corta e Arco corto), We Are One, e nessuna delle tre senza il talento.

## Comandi eseguiti (con risultato)
- Pulizia: `sf2-alte-c` gia' rimosso; `sf2-alte-d` rimosso a mano (`rmdir`): era staccato dal registro ma la cartella era rimasta (la mia shell vi stava dentro).
- `git worktree add -b lavoro/sf2-toggle-medie-1 …`, `npm install`, `npm run generate:pf2e-data`.
- `npx vitest run src/utils/sf2ToggleMedie1.test.ts`: 3 rossi / 1 verde prima del codice; poi 4/4.
- `npx tsc -b`: 0 errori. `npx eslint` sui 3 file toccati: 0 problemi.
- `npx vitest run situational weapon strike monk optional sf2 i18n importCycles damage fighter rogue --maxWorkers=2`: 128 file, 1226 test verdi (audit toggle e importCycles inclusi).
- `npm run audit:effects`: 22 file, 134 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: ESITO VERDE (area saltata: manca `--allow`).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda con Apertura Opportuna / Capriola alle Spalle / Siamo Uno: sul tiro per colpire di un Colpo compare la spunta col nome del talento e il promemoria «Impreparato (−2 alla CA)…», con «+2» quando armata; Apertura Opportuna non compare su un'arma a distanza.

## Non verificato
- Nessun browser; suite completa non lanciata.
- La rappresentazione «+2 al tiro» al posto di «−2 alla CA del bersaglio» e' una scelta di modello (vedi sopra): da confermare.
- Tumble Behind: la condizione «dopo una Capriola riuscita» e «prossimo attacco del turno» e' una dichiarazione del giocatore (la spunta); We Are One: «primo Colpo del round» idem.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: 6 delle 15 medie sono effetti che riguardano l'avversario, gli alleati o la luce del token (EphemeralEffect `affects: origin`, Aura, TokenLight): un controllo dell'audit che li classifichi da soli come «eccezione: non riguarda la scheda» (per `affects`, `TokenLight`, `Aura`) li toglierebbe dalla lista dei «da implementare».
- Candidato hook: `cd <dir> && cmd` in Bash sposta la cartella di lavoro anche dopo: la mia shell dentro `sf2-alte-d` ha impedito `git worktree remove` («Permission denied») → portarsi fuori dal worktree prima di rimuoverlo.
