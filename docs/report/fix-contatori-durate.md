# Contatori e durate

Branch `claude/fix-contatori-durate`, da `lavoro/migliorie-6` (d0b4d1654), con la base riunita prima della PR (d08747ae3).

## Esito

Fatti i sette punti. `tsc -b`, `check:delegato` e `test:guardie` **non lanciati**: il brief li mette dopo la revisione, al via del coordinatore.

| Punto | Commit |
| --- | --- |
| 5. Bonus in pausa al riposo | c959f35e4 |
| 7. Righe del Blocco nella stampa | 9b341c659 |
| 1. Contatori all'inizio del turno | 2efe1f6f0 |
| 6. Rango iniziale dei trucchetti nel selettore | c33653e71 |
| 2. Inno di Raccolta, Canto della Forza, Tempo Triplo in libreria | 4df2b40c7 |
| 4. Offerta e carta propria: un solo lancio | 482f16018 |
| 3. Contatore agli altri effetti di libreria | ecede5c8a, aa293252b |

L'unione della base ha dato un conflitto in `DesktopCharacterLayout.tsx` (import): accensione con `activateEffectFromItem` della base (che chiama `activateLibraryEffect`), spegnimento con `removeLibraryEffect` di questo lotto.

## Punto 1: censimento dei contatori

Regola: Player Core p. 435, «Iniziare il tuo turno» (le durate in round create da te calano di 1 all'inizio del tuo turno); p. 436, «Finire il tuo turno» (ciò che dura fino a fine turno finisce lì).

| Contatore | Durata secondo la regola | Prima | Ora |
| --- | --- | --- | --- |
| Furia (round rimasti) | 1 minuto | fine turno | inizio |
| Furia: attesa di 1 minuto dei PF temporanei | 1 minuto | fine | inizio |
| Furia Rivitalizzante: il turno intero | «un turno intero» | fine | fine (giusto) |
| Furia Putrescente: danno persistente | si applica a fine turno | fine | fine (giusto) |
| Forme di battaglia e Forma Selvaggia | 1 minuto o più | fine | inizio |
| Evocazioni: round rimasti | sostenuto fino a 1 minuto | fine | inizio |
| Evocazioni: controllo di Sostenere | entro la fine del tuo turno | fine | fine (giusto) |
| Mutageni | 1 minuto e oltre | fine | inizio |
| Psiche Scatenata (2 round e 2 di recupero) | in round | fine | inizio |
| Sfruttare Vulnerabilità | finché non lo rifai | contava i turni | non conta turni |
| Panache | «fino alla fine del tuo prossimo turno» | fine | fine (giusto) |
| Oggetti accesi «fino a fine turno» | fine turno | fine | fine (giusto) |
| Spaventato e `conditions.duration` | spaventato cala a fine turno | fine | fine (giusto; nessuna schermata scrive `duration`) |
| Sempre Pronto, Ferro Inesorabile | inizio turno | inizio | inizio |

L'azzeramento dell'iniziativa chiude ciò che aveva un solo round (`applyCombatResetEffects`). La Psiche Scatenata lì torna del tutto a riposo, anche con 2 round o in recupero (revisione #709, B1: prima il recupero restava fermo fino al combattimento successivo).

## Punto 3: effetti di libreria col contatore

Un effetto acceso a mano ha il contatore se la durata nei dati è in round, o in minuti fino a 10. Player Core, «Durations» (p. 302 e p. 435).

- **Fine turno**: «fino alla fine di questo turno» (0 round, `turn-end`) e «del prossimo» (1 round, `turn-end`) cadono a fine turno; la carta tiene la durata scritta, senza − e +.
- **Senza contatore, la durata resta scritta**: ore, giorni, incontro, illimitata, oltre 10 minuti; le durate **sostenute** (segnate nell'effetto o nell'incantesimo), tranne quelle di un round per ogni Sostenere; le durate che un grado più alto allunga: Angelic Wings, Canopy Crawler, Dragon Wings, Fly, Gecko Grip, Musical Accompaniment.
- **Tre durate dei dati corrette** (`fixKnownEffectDuration`):

| Effetto | Dati | Testo di chi lo dà | Ora |
| --- | --- | --- | --- |
| Serrate | 1 round, `turn-end` | «until the start of your next turn» | 1 round, inizio turno |
| Flamboyant Cruelty | 1 round, `turn-start` | «until the end of your turn» | 0 round, fine turno |
| Staggering Fire | 1 round, `turn-start` | «until the end of its turn» | 0 round, fine turno |

- Lo stesso effetto si può accendere due volte (due Resistere all'Energia di tipo diverso); solo una composizione riaccesa rinnova la carta.
- Il riposo lungo toglie gli effetti col contatore accesi a mano e le offerte a round (`endTimedEffectsOnRest`).

## File e comportamento

- `turnEffects.ts`, `summonedCreatures.ts`: conteggi spostati (punto 1); `activeEffects.expiry` (punto 3). Rimossa `decrementExploitationRounds`.
- `compositionDuration.ts`: `libraryEffectCounter`, `activateLibraryEffect`, `removeLibraryEffect`, `maxActiveEffectRounds`, `endTimedEffectsOnRest`.
- `allyOffers.ts`: offrire una composizione accende la carta di chi lancia (`offer:<chiave>`).
- `effectLibrary.ts`, `errataSystem.ts`, `effect-library.json` e tre JSON in `spell-effects/`: tre effetti nuovi, `endsAtTurnEnd`, `sustained`, tre durate corrette.
- `character.ts`: `ActiveEffect.expiry`, aggiunto anche all'elenco dei campi salvati.
- `effectPickerRank.ts`: chi ha il trucchetto parte da metà livello per eccesso.
- `RestModal.tsx`: scadono i bonus in pausa, gli effetti a contatore e le offerte a round.
- `printSheet.ts`, `PrintSheet.tsx`: righe del Blocco con lo Scudo nella stampa.
- `ActiveConditions.tsx`: contatore e − / + sulle carte a tempo; l'avviso di Composizione Persistente solo sulle composizioni che prolunga.
- `docs/MAPPA-APP.md`: righe «Durata delle offerte manuali» e «Quando cala una durata in round».

### Test cambiati perché si aspettavano la vecchia regola

| File | Perché |
| --- | --- |
| `turnEffects.test.ts`, `summonedCreatures.test.ts`, `SummonCard.test.tsx`, `barbarianRageEnd.test.ts`, `barbarianRageTempHp.test.ts`, `battleFormState.test.ts`, `situationalToggles.orphans.test.ts`, `trueShapeshift.test.ts`, `TrueShapeshiftPicker.dom.test.tsx` | le durate in round calano all'inizio del turno (p. 435) |
| `compositionDuration.test.ts` | Eroismo ora ha il contatore (10 minuti) |
| `effectSuggestions.test.ts` | gli effetti di incantesimo sono 173 (+3) |
| `audit/loader.fidelity.audit.test.ts` | dichiarata ignorata la sola `RollOption` «firma di chi lancia» dei tre effetti nuovi |

## Comandi eseguiti

- `npx vitest run … --poolOptions.forks.maxForks=2` sui file pertinenti a ogni punto. Dopo l'unione della base, filtro `Effect effect turn summon rage Rage battleForm shapeshift RestModal itemSpells allyOffers`: **194 file, 2875 test, verdi**; i file di test del ramo: 21 file, 303 test, verdi.
- Audit (`vitest.audit.config.ts`: `loader.fidelity`, `ruleCoverage`, `ruleFields`, `ruleFieldsLib`), rilanciati dopo l'unione della base: 4 file, 117 test, verdi.
- `importCycles` e `chunkCycles` dopo l'unione: 2 file, 12 test, verdi.
- ESLint sui file toccati: 0 errori; due avvisi preesistenti (`errataSystem.ts`, `DesktopCharacterLayout.tsx`).
- test:guardie: **non lanciato** (brief: al via del coordinatore dopo la revisione).

## Checklist

1. Test rosso prima del fix: **sì** (sezione sotto); per i casi DOM della carta di Eroismo e di fine turno **no**, scritti dopo il codice.
2. Stringhe EN e IT: **n.a.** per le chiavi (nessuna nuova); i tre effetti nuovi usano i nomi già in `translations.ts`.
3. Nomi inglesi nell'interfaccia italiana: **sì**, le carte usano le etichette già tradotte.
4. Slug e `_id`: **n.a.**, nessun rilevatore nuovo di talento o oggetto.
5. Livello: **sì** per il rango dei trucchetti (chi ce l'ha e chi no).
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati in inventario: **n.a.**
8. Desktop e mobile: **sì** per costruzione (stessa carta `ActiveConditions`); da guardare nel browser a 1440 e 375.
9. Doppia applicazione: **sì**, offerta e carta propria non sommano il bonus (test in `compositionDuration.test.ts`).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì**, pagine e frasi sopra.
12. Advisor: **sì** (sezione sotto).
13. Estensione ad altri oggetti: **in parte**: il contatore (punto 3) è una regola sui dati, non una riga per effetto; confrontati in blocco con i testi (tre errori corretti, elenco delle durate che salgono col grado fissato da un test, sostenute escluse). Le altre durate **non** sono state rilette una a una. Il confronto effetto per effetto (durata dei dati accanto alla frase di chi lo dà) è fuori dal repo: `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d\W-confronto-durate.txt`. Nessun effetto ha 0 round con una scadenza diversa da `turn-end` o `turn-start`.
14. Test di tutta l'area: **sì** (2875 test).
15. Tutte le strade dello stesso dato: **sì**, sezione «Altri lettori controllati».
16. Collisioni e doppioni: **sì**: carta dell'offerta con id fisso `offer:<chiave>`, riaccenderla la sostituisce.

## Altri lettori controllati

- **Chi accende un effetto**: la libreria («+Bonus → Effetti», anche dagli oggetti) passa da `activateLibraryEffect` e ha il contatore. Doni del GM (`sessionGift`), offerte accettate (`allyEffects`, con i loro round), barre delle posture e di Terrain Attunement restano su `activateEffect`, senza il contatore nuovo. `spentEffects` e `SpellshapeBars` spengono soltanto.
- **Chi ricostruisce un effetto campo per campo**: la normalizzazione in `character.ts` (aggiunto `expiry`); il dono del GM in `gmSession.ts` manda solo id, rango e scelte (non porta durate).
- **Chi legge `EffectDef.duration`**: la riga «Durata» sulla carta e nel selettore, e il contatore. Le tre correzioni cambiano la riga di Flamboyant Cruelty e Staggering Fire in «fino alla fine del turno».

## Test visti rossi prima del fix

- `RestModal.durate.dom.test.tsx` › «quelli a tempo o fino alle preparazioni giornaliere scadono come gli accesi» e «gli effetti col contatore accesi a mano e le offerte a round finiscono».
- `PrintSheet.blocco.test.tsx` › «Scudo Difesa Magica: la riga del Blocco contro gli incantesimi».
- `turnEffects.test.ts` › 10 test sui conteggi spostati.
- `effectPickerRank.test.ts` › «chi ha il trucchetto parte dal rango a cui lo lancia».
- `compositionDuration.test.ts` › 8 test su «le altre composizioni del Bardo accese su sé stesso», 9 su «composizione offerta agli alleati e carta propria».
- `libraryEffectCounter.test.ts` › 11 test del contatore, poi «sostenuti».
- `turnEffects.test.ts` › «combattimento finito: la Psiche Scatenata torna a riposo» (revisione #709, B1). Dopo la correzione: i 14 file di test che usano la Psiche o l'azzeramento, 320 test verdi.

## Decisioni

1. **Riposo**: solo il riposo fa scadere i bonus in pausa; i turni li lasciano fermi come prima.
2. **Rango nel selettore**: parte più alto solo per i trucchetti che il personaggio ha; gli incantesimi di focalizzazione non trucchetti restano al minimo.
3. **«Tempo Triplo»**: è il nome già nell'app (il brief diceva «Tripla Velocità»).
4. **Offerta e carta propria sono una cosa sola**: offrire accende la carta; ritirare o togliere la carta chiude entrambe; − / + muove entrambe; riaccendere dalla libreria rinnova entrambe; le carte di altre composizioni accese a mano e quelle ricevute restano.
5. **Sostenute senza contatore**: finiscono a fine del turno successivo se non le Sostieni, quindi «10 round rimasti» direbbe troppo.
6. **Durate che salgono col grado senza contatore**: la scheda non sa a che grado sono state lanciate.
7. **− / + sulle carte non di composizione**: fino alla durata intera, un round per volta; da 10 round in su si legge in minuti come per le offerte («9,9 minuti rimasti»).
8. **Oltre 10 minuti niente contatore**: al tavolo nessuno conta centinaia di round.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese (in inglese: «N rounds left», «N minutes left», «Duration»). «Turno» richiede una sessione con iniziativa (la scheda e un nemico). «+Bonus» sul telefono è «Aggiungi bonus personalizzato».

| # | Fixture e passi | Atteso |
| --- | --- | --- |
| 1 | `G-bardo-composizioni-L5` → «+Bonus → Effetti» → «Inno di Raccolta» (suggerito) | il rango parte da 3; carta «+1 Stato Classe armatura (CA)», «+1 Stato Tutti i tiri salvezza», «Resistenza: Fisico 1», «1 round rimasto», senza riga «Durata»; CA +1 |
| 2 | stessa: cercare «Tempo Triplo» → Attiva | carta «+3 m Stato tutte le velocità», «1 round rimasto»; Velocità da 7,5 m a 10,5 m |
| 3 | stessa: cercare «Canto della Forza» → Attiva | carta «+1 Stato Atletica», «1 round rimasto» |
| 4 | stessa: cercare «Eroismo» → Attiva | «10 minuti rimasti» con − e +, nessun avviso «Composizione Persistente»; dopo «−»: «9,9 minuti rimasti»; il «+» torna a 10 e si spegne |
| 5 | stessa: «Benedire» due volte | due carte, ognuna «1 minuto rimasto» |
| 6 | stessa: cercare «Potenziamento Fisico» → Attiva | carta con la riga «Durata», senza − e + e senza «round rimasti» |
| 7 | stessa, in sessione: nel proprio turno cercare «Piedi Agili» → Attiva, poi fine turno | Velocità 9 m finché la carta c'è; finito il turno la carta sparisce e torna 7,5 m |
| 8 | stessa, in sessione: nel proprio turno «Benedire»; il GM passa il turno fino a tornare al Bardo | durante i turni altrui «1 minuto rimasto»; appena ricomincia il turno del Bardo «9 round rimasti» |
| 9 | stessa, dopo la 4: «Riposo» → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)» | la carta di Eroismo non c'è più |
| 10 | stessa, in sessione: «Le mie offerte» → «Offri agli alleati» → «Inno Coraggioso» → «Offri» | accanto all'offerta compare la carta «Inno Coraggioso» sulla scheda del Bardo con «1 round rimasto»; il +1 non si somma se lo si riaccende dalla libreria (una carta sola) |
| 11 | dopo la 10: togliere la carta con la X; poi offrire di nuovo e premere «Ritira» | in entrambi i casi spariscono carta e offerta |
| 12 | `STR1-strega-riserva-L12` → «+Bonus → Effetti» → «Riaccendere il Cuore» | il rango parte da 6; attivato, la carta ha la riga «Durata» e nessun contatore (sostenuto) |
| 13 | `Q04-barbaro-guardia-ulfen-L18`, in sessione: nel proprio turno «Entra in Furia»; fine turno; il GM torna al Barbaro | «10 round rimasti» anche dopo la fine del turno; «9 round rimasti» all'inizio del turno successivo |
| 14 | `SC2-guerriero-alleato-scudo-L5` → imbracciare «Scudo Difesa Magica» → stampa della scheda | nel riquadro CA e scudo c'è «Blocco con lo Scudo anche contro gli incantesimi che ti bersagliano (Scudo Difesa Magica)»; non va fuori pagina |

### Righe di altri report cambiate da questo lotto

| Report e riga | Cosa cambia | Atteso |
| --- | --- | --- |
| `fix-oggetti-altri.md`, ricetta 7 (Mantello del Pipistrello, `OA1-mago-oggetti-altri-L12`) | l'effetto delle ali dura 10 minuti: ora ha il contatore | dopo «Attiva» la carta dice «10 minuti rimasti» con − e +; il riposo lungo toglie la carta e ridà l'uso |

| `fix-innati-4.md`, ricette 2 e 4 (Trance dei Sogni, Trance Spirituale) | arrivate con la base: durano 1 minuto, quindi hanno il contatore | la carta dice anche «1 minuto rimasto» con − e + |

Seconda unione della base (conflitti risolti tenendo entrambe le parti): il riposo chiude sia gli effetti a contatore sia l'anima consumata; gli effetti in libreria sono 173 incantesimi, 170 oggetti, 108 talenti. Dopo l'unione: 189 file di test dell'area (2628 test) e i quattro audit (117) verdi.

Terza unione (la #715 portava un suo contatore per le voci `countdown` e `partOf`): una sola `activateLibraryEffect`. I round vengono da `libraryEffectCounter`; `countdown` e `partOf` rinnovano la carta; `partOf` prende i round dell'effetto padre (senza padre niente contatore) e finisce con lui anche a fine turno, a iniziativa azzerata e col riposo. Gli effetti totali in libreria: 173 incantesimi, 170 oggetti, 113 talenti. Dopo l'unione: 196 file di test (2741) e i quattro audit (117) verdi. La revisione della #709 non ha visto questa risoluzione: da guardare `compositionDuration.ts` e `turnEffects.ts`.

Ricontrollo della #709, B2: la guardia «ogni voce `countdown` parte davvero col contatore» (`maelstromRivethunEffects.test.ts`) ora chiama `libraryEffectCounter`, cioè il contatore vero: una voce `countdown` da 20 minuti o sostenuta la fa fallire. `durationRounds` non aveva più lettori ed è tolta. `countdown` oggi vuol dire solo «riaccesa rinnova la carta» (commento in `effectLibrary.ts`). Test: 4 file (123) ed ESLint verdi. Ho lanciato per errore anche `npx tsc --noEmit -p tsconfig.json` prima del via (nessun errore): `tsc -b`, `check:delegato` e `test:guardie` restano da fare al via.

Controlli finali (al via del coordinatore, 2026-12-12), sull'unione `8eb907b1f` con la base che contiene la #720 (conflitto solo in `docs/MAPPA-APP.md`, tenute le due aggiunte): dati rigenerati; `tsc -b` pulito; `check:delegato --base origin/lavoro/migliorie-6` VERDE (41 file, eslint 0 su 38, 45 file di test); `test:guardie` con gli audit tutto verde in 484 s. La nota «aspetto toccato» (1 file) va coperta dal QA a 1440 e 375 px.

Visto di passaggio: quando finisce la Trance Spirituale (a mano o col contatore) i suoi PF temporanei restano, mentre il testo dice che si perdono; vale per ogni effetto che dà PF temporanei.

## Non verificato

- `tsc -b`, `check:delegato`, `test:guardie`, suite completa, `test:isolated`, build.
- Nessuna verifica nel browser (brief).
- Le durate degli effetti non sono state rilette una per una sui manuali (riga 13 della checklist).
- La ricetta 13 e le altre in sessione vengono dai test delle funzioni, non da una prova a schermo.

## Lezione nuova / Candidato hook / Candidato strumento

Nessuna.

## Advisor

Consultato tre volte. Prima del codice: ordine dei punti, un commit per punto, trappole del punto 3. Dopo il punto 3: cinque buchi (sostenute, tipi da rileggere, test non coperti dal filtro, carta non provata a schermo, altre strade di accensione), tutti chiusi sopra. A report scritto: ricette rese vecchie dall'unione della base (Mantello del Pipistrello), controllo degli effetti a 0 round, audit e cicli rilanciati dopo l'unione.

## Visto di passaggio

- `applyMutagen` non è chiamata da nessuna schermata, e i suoi tipi hanno 600 round fissi mentre i mutageni veri durano 1 minuto, 10 minuti o 1 ora secondo il grado.
- `exploitVulnerability()` non è chiamata da nessuna schermata.
- Il riposo lungo non chiude le forme di battaglia che non vengono dalla Furia.
- L'attesa di Furia Rivitalizzante dura un turno in più se la Furia finisce fuori dal proprio turno.
- Le offerte non di composizione che comprendono chi lancia (Benedire) non accendono la carta propria.
- Anche gli incantesimi di focalizzazione si potenziano da soli, ma il selettore parte dal minimo.
- La libreria non impone una sola composizione per volta.
- I doni del GM e le offerte di posture e impulsi non hanno il contatore nuovo.
