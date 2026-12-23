# Fix dei «visto di passaggio», secondo giro (branch `claude/fix-passaggio-w2`)

Base `origin/lavoro/migliorie-6` a e99c895e4.

## Esito

| Pulsante | Prima | Dopo |
|---|---|---|
| Potenziamento Persistente (Inventore) | «… - Potenziamento Persistente (1d8 fuoco persistente)» | «… - Potenziamento Persistente» |
| Persistente e schizzo delle bombe (solo italiano) | «… - Fuoco dell'Alchimista (Inferiore): persistente» / «: schizzo» | solo il nome della bomba, come in inglese |
| Fuoco di Artokus | «… (+1d4 fuoco persistente, con quello della bomba)»; in inglese solo «Artokus's Fire» | «… (con quello della bomba)» / «(with the bomb's own)» |
| **Strumento di Strage (Campione)** | **spunta: i due dadi finivano nel tiro del danno dell'arma** | pulsante «solo su colpo critico», 2 dadi dell'arma di sanguinamento persistente, non raddoppiato |
| Riga del tiro di persistente e schizzo di una bomba | «…: Fuoco dell'Alchimista (Inferiore) - Fuoco dell'Alchimista (Inferiore)» (anche in inglese) | il nome una volta sola |
| Nota della fixture FA-08 | «Ben Addestrato» | «Esperto di Spettacoli» |

Strumento di Strage è lo stesso difetto di Forza Animale (non solo di testo). Player Core 2: «the target also takes persistent bleed damage equal to two of the weapon's damage dice», sul colpo critico di un Colpo col danno extra della reazione del campione. L'asserzione che chiedeva `dice: '2d8'` con `undoubled` descriveva il difetto: riscritta.

La condizione della reazione del campione sta nel nome della fonte («reazione del campione»), oltre che nel title del pulsante: sul telefono il title non si apre.

## File

- `src/utils/classFeatureStrikes.ts`, `bombOwnDamage.ts`, `championFeatEffects.ts`.
- `src/components/common/PersistentStrikeButtons.tsx` (riga del tiro quando la fonte è il Colpo), con `PersistentStrikeButtons.etichetta.dom.test.tsx` (nuovo).
- `src/utils/__fixtures__/qaFixturesF.ts` (nota), `qaFixturesO3S3.ts` (atteso delle bombe).
- Note di `docs/audit/overrides/` (champion, inventor, alchemist) allineate: descrivevano spunte o «non letto».
- Test: `inventorWeapon.test.ts`, `bombOwnDamage.test.ts`, `championBlessings.test.ts`, `spellDamageLocalizeScan.test.ts` (tolta la riga di `classFeatureStrikes.ts`, che non chiama più `localizeSpellDamage`), `PersistentStrikeButtons.icone.test.tsx` (la fonte di prova non finge più di essere il Potenziamento Persistente).

## Checklist

1. Test rosso prima del fix: sì (elenco sotto); la nota della fixture non è testabile.
2. Stringhe in entrambe le lingue: sì.
3. Nomi inglesi o slug nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: n.a., rilevatori non toccati.
5. Livello: sì, soglie invariate.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì.
8. Desktop e mobile: sì, viste a 1440 e 375.
9. Doppia applicazione: no, sul Colpo c'è una sola voce di Strumento di Strage (test).
10. Il report dice quello che fa il codice: sì.
11. Regola e casi limite: sì (testo del talento sul Player Core 2).
12. Advisor: sì.
13. Estensione ad altri oggetti: sì per i pulsanti; i persistenti senza pulsante sono sotto.
14. Test dell'area: mirati.
15. Tutte le strade dello stesso dato: sì (scheda, finestra del tiro, riga del tiro).
16. Collisioni e doppioni: sì, persistente e schizzo di una bomba restano distinti dal nome del pulsante.

## Test visti rossi prima del fix

5 rossi, 38 verdi:

- `inventorWeapon.test.ts` › «Megaton Strike, Persistent Boost and Boost Modulation».
- `bombOwnDamage.test.ts` › nomi italiani di ogni bomba; «Artokus's Fire: la fonte non ripete importo e tipo…».
- `championBlessings.test.ts` › «Slaughter: sanguinamento persistente a pulsante…»; «sul Colpo c'è una sola voce di Slaughter…».

Poi, a parte: `PersistentStrikeButtons.etichetta.dom.test.tsx` › «fonte uguale al Colpo: il nome una volta sola» (1 rosso, 1 verde).

## Comandi

- Mirati dopo il fix: 11 file (2786 verdi, 30 saltati) con un rosso, la fixture `O3S3-alchimista-bomba-progetti-L5` che chiedeva ancora «: persistente» / «: schizzo»: aggiornata.
- Poi `qaFixtures`, `h1ColpiNaturali`, dizionari, `championSimpleFeats.featId`: 4 file, 2800 verdi.
- `glossarioVietati` e `caratteriSospetti`: 63 verdi. Pulsanti del persistente, `persistentStrikeRolls`, bombe: 6 file, 32 verdi.
- eslint sui file toccati: pulito.
- Dopo il via del coordinatore, su aa1973c40: `check:delegato -- --base origin/lavoro/migliorie-6` verde (`tsc -b` 0 errori, eslint pulito, fixture QA, 10 file di test).
- test:guardie (completo): verde. Corsa principale 89 file (4988 verdi, 30 saltati), gruppo audit 12 file (160), isolati 3 file (14).

## Verifiche nel browser (porta 5202, senza login, 1440 e 375, IT ed EN)

- `Q17c-inventore-L20` + Potenziamento Persistente: tre pulsanti (normale, ×2, ×3) senza ripetizioni.
- `O3S3-alchimista-bomba-progetti-L5` al 6° + Fuoco di Artokus: bomba, Artokus e schizzo con i nomi nuovi.
- `Q07-campione-zelo-L16` + Strumento di Strage: pulsante su ogni Colpo; nella finestra del tiro le spunte mostrano solo lo Strumento di Zelo.
- Riga del tiro del persistente della bomba: «Danno persistente: Fuoco dell'Alchimista (Inferiore)».
- Nessuno scorrimento orizzontale; nessun testo inglese nelle righe italiane.

## Non verificato

Suite completa, build.

## Visto di passaggio, non corretto

- **Persistenti senza pulsante proprio** (il numero compare solo in una spunta o in un promemoria): Finalizzatore Sanguinante (`swashbucklerStrike.ts`, circa riga 93), Mietitura Mortale dell'Esemplare (`exemplarImmanence.ts`, circa riga 234), sanguinamento critico di Fendente della Tigre (`monkStrikeAlterations.ts`, circa riga 186). Letto nel codice, non provato.
- Strumento di Zelo: la spunta italiana aggiunge «(+ Rallentato 1)», quella inglese no (visto nel browser).
- `optionalRollStore.ts` (circa riga 396): le spunte `undoubled` entrano anche in un tiro non critico, qualunque sia `critical`. Strumento di Strage non la usa più; resta da controllare per le altre. Letto nel codice, non provato.

## Decisioni richieste

Nessuna. Nessun nome italiano nuovo.
