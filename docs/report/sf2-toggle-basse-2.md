# sf2 toggle basse 2: Execution, Spinebreaker, Submission Hold (fatti); Jousting Mount (bloccato, da decidere)

## Esito
Branch `lavoro/sf2-toggle-basse-2` (da `lavoro/seguiti-finali-2`), niente push. Fatti i punti 1 e 2; il punto 3 (Jousting Mount) **non costruito**: la verifica chiesta dice che il tratto `jousting-dN` non entra in nessun calcolo (vedi sotto), e il coordinatore e' stato avvisato prima.

## Punto 3: verifica di `jousting-dN` (nessuna costruzione)
- grep su `src` (utils, componenti, dati): `jousting` compare solo come etichetta IT in `traitLabel.ts` («Giostra») e nella riga dell'audit. Ne' `calculateWeaponDamage` (`pf2e-math.ts`) ne' `weaponOptionalModifiers.ts` ne' il pannello lo leggono; la scheda non ha un modello di cavalcatura o dei 10 piedi di movimento in sella (solo un testo nei compagni animali, `pets.ts`).
- Regola (Player Core 1, tratto jousting, p. 282): arma da combattimento in sella; se si impugna a una mano il dado diventa dN, e dopo aver mosso almeno 10 piedi in sella il Colpo ha un bonus di circostanza al danno legato al numero di dadi. Jousting Mount (Cavaliere dell'Apocalisse 14) darebbe `jousting-d(N-1)` alle armi a due mani in sella.
- Quindi Jousting Mount sarebbe solo l'aggiunta di un tratto che nessun calcolo legge. Serve prima un lotto sul tratto jousting per TUTTE le armi che lo hanno (lance, war lance: spunta sul danno con bonus pari al numero di dadi, scelta del dado a una mano); poi Jousting Mount e' una riga di tabella in `strikeTraitToggles.ts`. La riga dell'audit resta «da implementare (bassa)» con il motivo scritto.

## Correttivo dopo la revisione (2 BASSE)
1. **Execution, testo fedele**: il promemoria (EN e IT) ora dice che la morte vale solo se sono i danni dell'esecuzione a portare il bersaglio a 0 PF e solo se gli serve la testa per vivere («reduced to 0 Hit Points by the execution and requires a head to live»), che una creatura con piu' teste di solito muore solo se si recide l'ultima, e che l'immunita' e' temporanea («temporarily immune ... 1 day»). Test sulle frasi EN e IT.
2. **Terminologia**: Grapple = «Afferrare» (GLOSSARIO-IT), non «Lottare»: corretto nelle righe dell'audit di Spinebreaker e Submission Hold, nei nomi dei test e nel report (il nome «Lottatore» del archetipo Wrestler resta).
3. **Asserzione rinforzata**: dopo aver armato le due azioni, il tiro di Atletica usa solo Presa di Sottomissione (`used`), il modificatore resta 9 e la nota (nome della spunta) e' nell'etichetta del tiro, senza Spezzaschiena.

## Punto 1: Execution (Gray Gardener 14)
Description (Foundry, verificata): «Requirements You have condemned a foe with Harsh Judgment. ... Make a melee Strike against your condemned foe. If you hit, your condemned foe takes 8d6 extra precision damage with a basic Fortitude save against your class DC or spell DC, whichever is higher. If the condemned foe is reduced to 0 Hit Points by the execution and requires a head to live, they die. ... temporarily immune to your Execution for 1 day.»
- Implementazione: promemoria sul tiro di danno dei Colpi **in mischia** (`strike-execution`, `strikeActionTicks.ts`): niente dadi ne' bonus nel totale (sono danni extra con tiro salvezza a parte, come per Slay); testo EN/IT con 8d6 di precisione, TS base su Tempra contro la CD piu' alta, morte e immunita' di 1 giorno. Nome IT «Esecuzione» (`feats.it.json`).
- **Decisione (da confermare): il `disabledIf` su Harsh Judgement non puo' essere rispettato come stato**: «Giudizio Severo» non e' un effetto di libreria ne' un toggle della scheda (`effect-harsh-judgement` non e' nella libreria degli effetti: verificato; nessun codice lo legge), quindi non esiste uno stato «bersaglio condannato» da controllare. Il requisito e' la dichiarazione del giocatore quando arma la spunta (il testo comincia con «Solo contro il tuo bersaglio condannato (Giudizio Severo)»); il talento Execution richiede comunque Harsh Judgement come prerequisito. Se il coordinatore vuole lo stato, serve prima l'azione Harsh Judgement come effetto/toggle (lotto proprio).
- Test: 3 in `sf2ToggleBasse2.test.ts` (tick presente su Spada lunga con testo; non a distanza, non senza il talento, non sotto il livello 14).

## Punto 2: Spinebreaker (Lottatore 10) e Submission Hold (Lottatore 8)
Description (Foundry; Spinebreaker verificato nel Player Core 2, archetipo Wrestler, talento 10, stesso testo): «Requirements You have a creature grabbed or restrained. ... Attempt an Athletics check to Grapple a creature you have grabbed or restrained, with the following additional effects if you succeed.» Spinebreaker: successo → Maldestro 1 fino alla fine del suo prossimo turno; successo critico → Maldestro 2 fino alla fine del suo prossimo turno e Maldestro 1 per 1 minuto. Submission Hold: stesso con Infiacchito.
- Implementazione: nuovo [wrestlerGrappleTicks.ts](../../src/utils/wrestlerGrappleTicks.ts), una riga in `listOptionalRollModifiers` (`situationalEffects.ts`): tick sul tiro di **Atletica** con condizione `action:grapple` e promemoria degli esiti (EN/IT); niente numeri nel tiro (gli effetti sono sul bersaglio). Sono due azioni diverse: `exclusiveWith` (armarne una spegne l'altra). Sono presenti solo col talento al suo livello.
- Test: 3 (condizione e testi, esclusione reciproca senza cambiare il numero del tiro, non su altre prove ne' senza talento ne' sotto livello: Submission Hold a livello 8 si', Spinebreaker no).
- Nomi IT gia' in uso: «Spezzaschiena», «Presa di Sottomissione», «Maldestro», «Infiacchito».

## Codice e audit
- [strikeActionTicks.ts](../../src/utils/strikeActionTicks.ts) (Execution), [wrestlerGrappleTicks.ts](../../src/utils/wrestlerGrappleTicks.ts) (nuovo), [situationalEffects.ts](../../src/utils/situationalEffects.ts) (**file fuori dall'elenco consentito**: una sola riga che include i tick del Lottatore tra quelli del tiro; motivo: i tick sui tiri di abilita' passano tutti da `listOptionalRollModifiers`, non c'e' un altro punto), [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): execution, spinebreaker, submission-hold → «eccezione: gestito altrove»; jousting-mount resta «da implementare (bassa)» con il motivo del blocco.
- Nessuna chiave i18n nuova (testi nei campi `*It` dei tick, come Slay).

## Comandi eseguiti (un comando per blocco)
- Worktree `sf2-basse-2` gia' presente (creato dal coordinatore, branch `lavoro/sf2-toggle-basse-2`): `git merge --ff-only lavoro/seguiti-finali-2` (un commit di sola documentazione).
- `npx vitest run src/utils/sf2ToggleBasse2.test.ts --maxWorkers=2`: 4 rossi / 2 verdi prima del codice, poi 6/6.
- `npx vitest run situational weapon strike optional sf2 importCycles wrestler skill athletics --maxWorkers=2`: 94 file, 943 test verdi (audit toggle e importCycles inclusi).
- `npx tsc -b`: 0 errori. `npx eslint` sui 5 file toccati: 0 problemi.
- `npx vitest run --config vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`: 24 file, 153 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi la riga finale.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Combattente 14+ con Esecuzione: sul tiro di danno di una Spada lunga compare la spunta «Esecuzione» con il testo sul bersaglio condannato; sull'Arco corto no.
- Scheda con Spezzaschiena / Presa di Sottomissione: tirando Atletica compaiono le spunte col promemoria (condizione «Afferrare»); armandone una l'altra si spegne; il totale del tiro non cambia.

## Non verificato
- Nessun browser; suite completa non lanciata. Il tick sulle prove di abilita': non e' visto nella finestra dadi reale (i ticks di abilita' con solo nota seguono lo stesso percorso di quelli esistenti).
- Stato «bersaglio condannato» (Harsh Judgement) non modellato (vedi decisione sopra).

## File fuori dall'elenco del brief
- `src/utils/situationalEffects.ts` — una riga + un import: i tick sui tiri di abilita' passano tutti da `listOptionalRollModifiers`, non c'e' un altro punto.
- `src/utils/wrestlerGrappleTicks.ts` (nuovo) — la funzione dei tick del Lottatore in un modulo foglia (guardiano dei cicli); si poteva mettere in `strikeActionTicks.ts` (che e' consentito), ma e' un modulo di tiri di abilita', non di Colpi; si sposta in un attimo se il coordinatore preferisce.
- `src/utils/sf2ToggleBasse2.test.ts` (nuovo test del lotto).

## Advisor
Una consultazione, **alla fine** (prima di dichiarare finito; non ho consultato prima di scegliere l'approccio, come chiede DELEGA.md: scostamento). Ha cambiato: (1) dichiarare esplicitamente i file fuori elenco; (2) mettere la deroga a «rispetta il disabledIf su Harsh Judgement» come decisione richiesta al coordinatore, non nell'elenco degli esiti; (3) verificare che il promemoria compaia davvero sul tiro di Atletica: nella sezione «tiro» del pannello situazionale (`SituationalEffectsPanel.tsx`, righe 325-350) ogni tick di `listOptionalRollModifiers` e' una casella col testo di `degreeNote` e la condizione «solo se: Afferrare»; nessun filtro scarta i tick con bonus 0 (aggiunto un test: compaiono in `generalPanelModifiers`); (4) correggere il segnaposto della pagina del manuale e dichiarare il commit unico.

## Commit
Un solo commit per i punti 1 e 2 (stesso schema, stessi file di test e di audit): `8d3ac4b69`, piu' un secondo per il test aggiunto dopo l'advisor. Il punto 3 non ha commit (non costruito).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: l'audit potrebbe segnare come «bloccata: tratto non letto» le righe il cui effetto sta in un tratto di arma che nessun calcolo legge (`jousting-dN`), con un controllo che cerchi il nome del tratto nei moduli di calcolo.
