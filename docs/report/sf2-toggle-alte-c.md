# sf2 toggle alte C: Battle Scars, Ironblood Surge, Jotun's Heart

## Esito
Fatto. Branch `lavoro/sf2-toggle-alte-c` (da `lavoro/seguiti-finali-2`, con merge del suo avanzamento 4c), niente push. Due spunte implementate e uscite da `KNOWN_MISSING`; Jotun's Heart resta «eccezione» (decisione del coordinatore: la scheda non modella la portata).

## Correttivo dopo la revisione (1 ALTA + 1 BASSA): sostituisce le parti sotto dove in contrasto
1. **ALTA, Ironblood Surge**: il predicato era `self:effect:ironblood-stance`, derivato solo da `activeMonkStance`; il pulsante posizione del pannello armi (`setStrikeStance`) salva `stance:ironblood-stance`, quindi accendere la Surge salvava un `self:effect:…` slegato che nessuno toglieva (bonus restavano per sempre). Ora il predicato e' `stance:ironblood-stance` (lo stesso che leggono le regole della Posizione, derivato sia da `activeMonkStance` sia dal toggle salvato): la Surge e' disponibile con la posizione accesa dal pulsante, accenderla senza posizione accende la posizione vera, uscire dalla posizione (pulsante o fine di `activeMonkStance`) spegne la Surge e ritira +1 CA e resistenza. Test riscritti in `sf2ToggleAltaC.test.ts` (13 test): posizione dal pulsante → Surge disponibile (resistenza posizione 3, poi 4 con Surge e For +4); Surge accesa poi posizione spenta dal pulsante → niente +1 CA ne' resistenza, spunta spenta; accendere senza posizione porta `stance:ironblood-stance` (non `self:effect:…`) e il pulsante la toglie; via `activeMonkStance` come prima. Prova della mutazione: con il vecchio predicato 2 dei test nuovi falliscono, col nuovo passano.
2. **BASSA, nome IT**: aggiunta `"Battle Scars": "Cicatrici di Battaglia"` in `src/data/i18n/feats.it.json` (la descrizione `97zURBF7RiVcbBsQ` c'era gia') e riga in `docs/GLOSSARIO-IT.md` (sezione 6.8; distinte dalle «Cicatrici d'Acciaio» = Scars of Steel).
3. Verifiche: `tsc -b` 0 errori; eslint 0; 60 file / 604 test pertinenti verdi (audit toggle, importCycles, translation inclusi); `audit:effects` 20 file / 117 verdi; `check:delegato` VERDE.

## Frasi della description implementate
- **Battle Scars** (Hellbreaker 10, Foundry; il testo non e' nei manuali .txt): «You gain resistance to bludgeoning and slashing damage from devils and creatures allied with the Chelaxian government (as determined by the GM) equal to half your level.» Foundry la scrive come Resistance `custom` con `definition` ((`self:battle-scars` o `origin:trait:devil`) e contundente/tagliente), che la scheda mostrava come un'unica voce di testo sempre situazionale: la spunta `self:battle-scars` (le creature alleate decise dal GM) non applicava mai nulla. Ora la regola e' una Resistance normale su `bludgeoning` e `slashing` con predicato `or[self:battle-scars, origin:trait:devil]`: **spunta accesa** = resistenza applicata (floor(livello/2): 10 a L20, 5 a L10); **spenta** = le due voci restano situazionali (diavoli), come prima. Perforante mai.
- **Ironblood Surge** (Monaco 14, Player Core 2 p. 125, verificato): «You gain the benefits of your iron sweep's parry trait (a +1 circumstance bonus to AC until the start of your next turn) and your resistance from Ironblood Stance increases to your Strength modifier (if it's higher) for the same duration.» Requisito: Posizione del Sangue di Ferro. Foundry scrive il requisito come `disabledIf [{not: self:effect:ironblood-stance}]` sulla RollOption, che la scheda legge solo per i privilegi di classe. Ora e' il predicato della RollOption stessa: la spunta compare nel pannello (stesso meccanismo di Guard's Fury con l'ira), accenderla accende anche la posizione, finita la posizione la spunta si spegne da sola. Accesa: +1 circostanza alla CA e resistenza a tutti i danni pari a For; con quella della posizione (stesso tipo) vale la piu' alta (For +4 a L14: 4 invece di 3; For +0: resta 3). La parata dell'arma (tratto) non e' modellata: il +1 CA e' quello del testo.
- **Jotun's Heart** (Jotunborn 17): taglia Enorme e PF in piu' sono gia' applicati (CreatureSize / FlatModifier senza predicato). La spunta `jotuns-heart-reach` alza di 1,5 m la portata di armi/pugno in Posizione di Battaglia di Jotun: la scheda non ha un campo portata ne' legge il tratto `reach` (nemmeno la Posizione base lo applica). Nessuna implementazione (decisione del coordinatore); riga di `KNOWN_MISSING` passata a «eccezione: la scheda non modella la portata…».

## Codice
- [errataSystem.ts](../../src/data/errataSystem.ts): `FEAT_RULE_SHAPE_FIXES` per `ironblood-surge` (disabledIf -> predicato) e `battle-scars` (Resistance custom -> due tipi + predicato `or`). Il JSON Foundry non e' toccato.
- `en.ts` / `it.ts`: `situational.situation.self:battle-scars` e `situational.situation.ironblood-surge` (nomi IT gia' in uso: «Cicatrici di Battaglia», «Ondata del Sangue di Ferro», «Posizione del Sangue di Ferro»).
- [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): tolte `battle-scars` e `ironblood-surge`, `jotun's-heart` da «da implementare» a «eccezione».
- Test: [sf2ToggleAltaC.test.ts](../../src/utils/sf2ToggleAltaC.test.ts), 11 test sul valore: Battle Scars spenta (nessuna resistenza applicata, 10 situazionali), accesa (10 a L20, 5 a L10, niente perforante), gruppo del pannello; Ironblood Surge (Forza della prova +4/+0, posizione senza spunta = 3 e niente CA, For +4 = 4 e +1 CA circostanza, For +0 = 3, valori nel pannello, fine posizione spegne la spunta, accendere porta la posizione, senza talento nessun gruppo).

## Comandi eseguiti (con risultato)
- `git merge lavoro/seguiti-finali-2` (pulito), `npm run generate:pf2e-data`.
- `npx tsc -b`: 0 errori. `npx eslint` sui 5 file toccati: 0 problemi.
- `npx vitest run situational errata monk hellbreaker i18n archetypeLabels sf2 activeRules recalc defense importCycles --maxWorkers=2`: 58 file, 592 test verdi (audit toggle e importCycles inclusi).
- `npm run audit:effects`: 20 file, 117 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: ESITO VERDE (area saltata: manca `--allow`).
- Un test rigenera `docs/audit/archetype-testmatrix.md`: ripristinato con `git checkout`, non e' mio.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda Hellbreaker (archetipo) con Cicatrici di Battaglia: pannello situazionale, riga «Contro una creatura alleata del governo cheliaxiano…»; accesa, nel pannello Difesa compaiono resistenza contundente e tagliente pari a meta' livello non piu' situazionali; spenta tornano situazionali.
- Monaco L14+ con Posizione del Sangue di Ferro e Ondata del Sangue di Ferro: riga «Ondata del Sangue di Ferro nella Posizione…» con +1 circostanza CA e resistenza a tutti i danni = For; CA mostrata +1 da accesa; terminando la posizione dal modale del monaco la spunta si spegne.

## Non verificato
- Nessun browser; suite completa non lanciata.
- Ironblood Surge: «fino all'inizio del tuo prossimo turno» non e' temporizzato (la spunta e' manuale, come le altre); il tratto parata della spazzata di ferro non e' modellato.
- Battle Scars: «as determined by the GM» resta una dichiarazione del giocatore; il testo non e' nei manuali .txt (vale la description Foundry).
- Jotun's Heart: non implementato (vedi sopra).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: molte altre RollOption di talenti hanno `disabledIf [{not: <stato>}]` (spunte che esistono solo in uno stato): il pannello le legge solo per i privilegi di classe. Controllo: elencare i talenti con quel schema e verificare che abbiano un gruppo (l'audit le classifica «condizionato», quindi non le vede).
- Candidato hook: `npm run test`/vitest rigenera `docs/audit/archetype-testmatrix.md` (file sporco dopo i test) → `git checkout -- docs/audit/archetype-testmatrix.md` prima del commit.
