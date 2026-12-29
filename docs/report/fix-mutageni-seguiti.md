# Fix: seguiti dei mutageni (#727)

## Esito

Fatti i cinque punti del brief. Branch `claude/fix-mutageni-seguiti` (da `origin/lavoro/migliorie-6`, `71555552f`). La libreria degli effetti passa da 488 a 504 voci: Cognitivo, Argento Vivo, Bestiale e Cuore di Drake, quattro gradi ciascuno. `check:delegato`, `test:guardie` e suite completa **non eseguiti**: il brief li riserva al coordinatore.

Una nota sul punto 2: `alchemistMutagens.ts` non leggeva più `activeMutagen`. Restavano l'elenco dei mutageni pre-Remaster e `getMutagenActionCost`, senza chiamanti nella scheda, che dava Rigurgita Mutageno come azione gratuita (nel JSON del talento è 1 azione, e il pulsante sulla carta lo era già).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `data/translations.ts` | descrizione italiana di Mutageno Rivitalizzante riscritta dalla description inglese |
| `utils/alchemistMutagens.ts` | via il codice morto; restano i rilevatori dei talenti, Mutageno Perfetto e la resistenza di Fisico Mutante |
| `components/desktop/AlchemistModal.tsx` | linguetta Mutageni: via la riga informativa su Rivitalizzante, il «Bonus oggetto» inventato e il contatore sulla linguetta |
| `data/effect-library.json` | 16 voci nuove |
| `data/errataSystem.ts` | Cognitivo: scelta dell'abilità (Superiore, Maggiore) e correzione dell'Ingombro del Maggiore; Bestiale Maggiore: tolta la specializzazione scritta su `{item\|id}-damage`; Cuore di Drake: segno «non si somma all'armatura» |
| `utils/effectActivation.ts` | i PF persi (`LoseHitPoints`) si pagano una volta, all'accensione |
| `utils/alchemistPhysicalMutagens.ts` | artigli e fauci anche dalla sola carta, col suo grado; una bevuta sola fra interruttore e carta |
| `utils/pf2e-math.ts`, `data/pf2e-loader.ts` | specializzazione di artigli e fauci del Bestiale Maggiore |
| `utils/sheetStats.ts`, `utils/recalcEffects.ts`, `types/character.ts` | il bonus alla CA del Cuore di Drake non si somma a quello dell'armatura, né a Posizione della Montagna o Pelle Animale |
| `docs/MAPPA-APP.md`, `audit/ruleCoverage.json`, `audit/ruleFields.known.ts` | riga «Mutageni»; la specializzazione del Bestiale Maggiore registrata come calcolata nel codice; 4 conteggi di campi aggiornati alle voci nuove |
| `utils/equipmentRules.ts` | il limite di Destrezza vale anche se viene da un effetto acceso; l'ingombro accetta le penalità |
| `utils/mutagenActions.ts` | pulsante «Ultima Ondata» sulla carta del Cuore di Drake |
| `utils/mutagenRules.ts` | svantaggi nuovi (PF persi, ingombro) tolti da Mutageno Perfetto e fiala di campo; Fisico Mutante sulla carta dell'Argento Vivo |
| `utils/effectDescribe.ts`, `utils/recalcModifiers.ts`, `utils/effectInstances.ts`, `utils/effectChoiceLabels.ts` | selettore `dex-attack` letto; righe delle carte senza slug |
| `i18n/it.ts`, `i18n/en.ts` | stringhe nuove; nota della linguetta aggiornata; «Argentovivo» → «Argento Vivo» nella nota degli interruttori |
| `docs/audit/alchemist.md`, `INDEX.md`, `overrides/alchemist.json` | output di `node scripts/audit-class.mjs alchemist` (A 22, B 67, C 25, P 17); corrette due note superate |

### Cosa fa ogni mutageno (dalle description di Foundry)

| Mutageno | Calcolato | Frase |
|---|---|---|
| Cognitivo | bonus alle abilità mentali, -2 ad Atletica, Acrobazia e Colpi, Ingombro, scelta dell'abilità addestrata, spunta per Rievocare Conoscenze | effetto `effect-cognitive-mutagen-*` |
| Argento Vivo | bonus di oggetto (anche ai tiri per colpire basati su Destrezza), Velocità, -2 a Tempra, danni pari al doppio del livello | oggetto: «damage equal to twice your level» |
| Bestiale | Atletica e attacchi senz'armi, -2, artigli e fauci, Fisico Mutante, specializzazione (Maggiore) | «or greater weapon specialization if you already have weapon specialization» |
| Cuore di Drake | CA, Percezione, Destrezza +2 massimo, -1, spunta per Rievocare Conoscenze, Ultima Ondata | «You Stride twice. The drakeheart mutagen's duration ends.» |

Il Player Core 2 (p. 288-289) coincide con i dati Foundry per i quattro mutageni.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok, 504 effetti.
- `npx tsc -b`: pulito.
- `eslint` sui file toccati: 0 errori, 4 avvisi già presenti in `errataSystem.ts` e `pf2e-loader.ts`.
- Vitest (`maxForks=2`), test correlati (effetti, armature, CA, ingombro, specializzazione, i18n, errata, modale): 117 file, 1933 verdi e 1 rosso (conteggio di `effectSuggestions.test.ts`), aggiornato e rilanciato verde.
- Audit: `testoIt` e `testoItEn` 17 verdi (4 saltati); `loader.fidelity` e `rangeRules*` 55 verdi.
- `startupClosure`, `gameDataModuleScan` (config isolata), `importCycles` e `chunkCycles`: verdi.
- Rosso della CI sulla #738, `allyExtraRules.test.ts` (Cognitivo, due `ActiveEffectLike` in più del vecchio filtro): **sono volute**, è la penalità all'Ingombro che il filtro lascia passare apposta (`isBulkLimitRule`), letta solo da `getBulkLimitAddends` e solo dalle 4 voci del Cognitivo. Filtro invariato, caso aggiunto come noto nel test. Non l'avevo lanciato: avevo scelto i file per nome (`*effect*`) e non per chi legge la libreria.
- Dopo il secondo consulto: `src/i18n` 180 verdi; `ruleFields*`, `ruleCoverage`, `totmRollOption`, `testoIt` verdi (le prime due erano rosse per le voci nuove).

## Test cambiati o tolti

- `residuiQa.test.ts`: tolto il test su `drawbackValue` (codice rimosso).
- `alchemistFixes.test.ts`: tolti `getMutantPhysiqueVision` e la cura di Rivitalizzante del vecchio helper (codice rimosso).
- `activeEffects.test.ts`: tetto delle voci della libreria da 500 a 600.
- `effectSuggestions.test.ts`: effetti da oggetto da 172 a 188 (i 16 gradi si suggeriscono dal loro elisir).
- `loader.fidelity.audit.test.ts`: riconosce le regole sull'ingombro; 12 voci in `INTENTIONALLY_IGNORED` (Strike e ItemAlteration del Bestiale, GrantItem del Cuore di Drake), lette da codice dedicato.

## Checklist

| # | Riga | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | in parte: vedi sotto |
| 2 | Stringhe in entrambe le lingue | sì |
| 3 | Niente nomi inglesi in italiano | sì: test sulle righe di tutte le carte dei mutageni |
| 4 | Slug e `_id` | n.a.: nessun rilevatore di talento nuovo |
| 5 | Livello | sì: specializzazione a 12 e 17; gli altri riusano i rilevatori esistenti |
| 6 | Righe inerti nel pannello | sì: le spunte nuove cambiano un numero |
| 7 | Niente dati calcolati nell'inventario | sì; i PF persi sono stato della scheda, scritti una volta |
| 8 | Desktop e mobile | non verificato nel browser |
| 9 | Doppia applicazione | sì: interruttore e carta provati in entrambi gli ordini (Argento Vivo), artigli unici (Bestiale) |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal manuale | sì: PC2 p. 288-289 e description |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | sì: la non somma alla CA è solo del Cuore di Drake (vedi «Visto di passaggio») |
| 14 | Test di tutta l'area | sì |
| 15 | Tutte le strade | sì: carta, scelta, tiro, modale; per il dono del GM vedi sotto |
| 16 | Collisioni | sì: id dei Colpi invariati, niente doppi fra le due vie |

## Test visti rossi prima del fix

- Linguetta Mutageni (`AlchemistModal.dailyHint.dom.test.tsx`): rosso prima della correzione.
- Argento Vivo, Bestiale, Cuore di Drake: i test sono stati scritti prima del codice ma non lanciati prima. Verificati dopo spegnendo quattro correzioni (`dex-attack`, PF persi, specializzazione, non somma alla CA): 5 test rossi; ripristinate, 48 su 48 verdi.
- Gli altri test nuovi (Cognitivo, carte senza slug) non hanno una prova a parte.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano. Fixture: Alchimista mutagenista di 8°, poi con Fisico Mutante.

1. Modale Alchimista, linguetta «Mutageni»: nessuna riga informativa su Rivitalizzante, nessun «Bonus oggetto», nessun numero sulla linguetta; la nota in fondo cita «+Bonus → Effetti».
2. `+Bonus` → Effetti: si trovano i quattro gradi di «Mutageno Cognitivo», «Mutageno di Argento Vivo», «Mutageno Bestiale», «Mutageno Cuore di Drake».
3. Argento Vivo (Moderato), PG di 10°: PF correnti -20; carta «Hai perso 20 PF: non si recuperano finché dura»; Riflessi +2, Tempra -2, Velocità +3 m.
4. Bestiale (Moderato): in Armi «Artiglio (Mutageno Bestiale)» 2d6 e «Fauci» 2d8; con Fisico Mutante 2d8 e 2d10, letale d10. Atletica +2, Riflessi -2.
5. Cuore di Drake (Inferiore), Destrezza +4, senza armatura: CA +2, Percezione +1, Riflessi e Volontà -1; il pulsante «Ultima Ondata (1 azione): ti muovi due volte, il mutageno finisce» toglie la carta.
6. Cognitivo (Superiore): la scelta «Abilità in cui diventi addestrato» ha i nomi italiani; Atletica e Acrobazia -2.

## Non verificato

- Niente nel browser (il brief lo tiene per il layout).
- `test:guardie`, `check:delegato`, suite completa: li lancia il coordinatore.

## Visto di passaggio

- `getAC`: gli altri bonus di oggetto alla CA da effetti si confrontano con la runa di potenza ma si sommano al bonus dell'armatura indossata. Corretto solo per il Cuore di Drake.
- Il dono del GM (`sessionGift.ts`) accende con `activateEffect`, non con `drinkMutagen`: i PF temporanei del Mutagenista non arrivano da quella via (i danni dell'Argento Vivo sì). Il commento di `mutagenDrink.ts` dice il contrario.
- Mutant Innervation (14°): con la carta del Cognitivo non applica i suoi benefici.
- Gradi mancanti in libreria per altri mutageni: Colosso, Sanguigno, Sereno, Teatrale (Superiore e Maggiore), Energetico (dal Moderato).
- Inutilizzati dopo il punto 3: `.mutagen-feat` in `alchemist-modal.css`, chiavi `alchemist.itemBonus` e `alchemist.endMutagenEarly`.

## Decisioni (opzione consigliata)

1. PF dell'Argento Vivo: pagati all'accensione da qualunque via, non con Mutageno Perfetto né se l'interruttore del modale li ha già pagati.
2. Interruttore e carta del Bestiale insieme: gli artigli e le fauci seguono il grado della carta; fra i bonus di oggetto conta il più alto dei due. La specializzazione del Maggiore vale anche col solo interruttore (dal 17°).
3. Non somma alla CA: solo Cuore di Drake, senza cambiare gli altri bonus.
4. Ultima Ondata: pulsante sulla carta, non una voce nelle azioni.
5. Nessun nome di gioco nuovo. Stringhe nuove da approvare: «Destrezza alla CA: al massimo +{value}», «Hai perso {value} PF: non si recuperano finché dura», «Tiri per colpire basati su Destrezza», «Abilità in cui diventi addestrato», «Ultima Ondata (1 azione): ti muovi due volte, il mutageno finisce».

## Altri lettori controllati

`getGrantedUnarmedStrikes` (artigli), `getWeaponDamageParts` (tiro e riepilogo dei danni), `getItemDexCap`/`getAcDexCap` (CA, stampa, ripartizione), `getBulkLimitAddends`, `describeActiveEffect`, `effectSuggestions`. `DefensePanel.tsx` legge `getItemDexCap`, quindi vede anche il limite dell'effetto.

## Advisor

Due consulti. Il primo ha cambiato l'ordine (Cognitivo, Argento Vivo, Bestiale, Cuore di Drake) e ha segnalato `dex-attack`, i PF pagati una volta, gli artigli da interruttore o carta e la non somma alla CA. Il secondo ha fatto trovare due audit rossi (`ruleFields`, `ruleCoverage`), la somma con Posizione della Montagna e la carta che taceva il limite di Destrezza.
