# Lotto V02-b: bonus da un tiro e Sovraccarico da fuoco

Branch `claude/fix-v02-b`, base `origin/lavoro/migliorie-6` (`1f1ba1e14`). Dal triage [triage-3d-v02.md](triage-3d-v02.md), righe 14 e 9.

## Esito

Fatto.

1. **`FlatModifier.removeAfterRoll` (media).** Decisione utente: «Sì, si spengono da soli». I bonus di un solo tiro non sono più sommati ai numeri della scheda: sono una spunta sul tiro, e il tiro che la usa spegne l'effetto, come Colpo Sicuro (`spentEffects.ts`, nessun meccanismo nuovo).
2. **Sovraccarico da fuoco (bassa).** Con Innovazione Arma e un esito di Sovraccarico acceso, il pannello ha la riga «Sovraccarico: danno extra di fuoco».

## Tutti i bonus passati al nuovo comportamento (13 effetti, 14 regole)

Numeri e tipi sono quelli di prima: li fissa la tabella di parità in `singleRollModifiers.test.ts`.

| Effetto | Bonus | Tiri | Prima |
|---|---|---|---|
| Aid (Aiutare) | −1 / +1…+4 circostanza (scelta) | attacchi (anche incantesimi e impulsi), abilità | sommato |
| Mythic Allies (Circumstance Bonus) | +4 circostanza | attacchi (anche incantesimi e impulsi) | sommato |
| Hand Chords (Zampogna a Mantice) | +1 status, una spunta sola | attacchi (idem), Percezione, tiri salvezza, abilità | sommato |
| Tempt Fate | +1 status (+2 dal rango 8) | tiri salvezza | sommato |
| Vanguard's Shield | +2 circostanza | tiri salvezza | sommato |
| You're an Embarrassment (Sei una Vergogna!) | +1 circostanza | Volontà | sommato |
| Saoc Astrology | da −1 a +2 circostanza (contatore dell'effetto) | abilità | sommato |
| Cutting Eye | +2 circostanza | il tiro salvezza scelto | sommato |
| Scout (Esplorare) | +1 circostanza (+2 con Dedizione dell'Esploratore) | iniziativa | sommato |
| Treat Poison (Curare Veleno) | +4 / +2 / −2 | tiri salvezza contro il veleno | spunta, restava acceso |
| Treat Disease (Curare Malattia) | +4 / +2 / −2 | tiri salvezza contro la malattia | spunta, restava acceso |
| Vision of Weakness | +2 status, due spunte | attacco (anche incantesimi e impulsi, **novità**) o abilità contro il bersaglio (una spegne l'effetto) | spunte dei soli Colpi e abilità, restava acceso |
| Ride Them Down! | +1 circostanza | attacco contro il bersaglio (anche incantesimi e impulsi, **novità**) | spunta dei soli Colpi, restava acceso |

**Eccezione:** Cutting Eye con la scelta **CA** resta un bonus della scheda. La CA non si tira: nessun tiro potrebbe spegnerlo.

## Come si comporta

- La spunta sta dove stanno le altre: pannello situazionale, scheda del Colpo, finestre di incantesimi e impulsi, tiro di iniziativa.
- L'effetto si spegne **solo quando un tiro usa la spunta**. Spunta tolta, finestra chiusa o tiro senza spunta: resta acceso. Con i dadi veri si spegne a mano (con l'iniziativa inserita a mano la spunta viene consumata).
- La riga dell'effetto acceso dice «(si spegne dopo quel tiro)».
- `true`, `"if-enabled"` e il predicato di Scout si leggono allo stesso modo. In Foundry `true` toglie l'effetto anche se il bonus non è stato usato.
- **Limite:** una spunta armata ma annullata dal cumulo (per esempio Hand Chords +1 status con Eroismo già nel numero) è consumata lo stesso, perché il giocatore l'ha spuntata. Foundry con `"if-enabled"` la terrebbe.
- **Tempt Fate:** il +1 è la spunta; la regola dei gradi (successo → successo critico) resta automatica finché l'effetto è acceso, come prima. Con la spunta entrano tutti e due nel tiro e poi l'effetto si spegne. Un tiro salvezza fatto senza spunta riceve la regola dei gradi senza il bonus. Nota dell'effetto aggiornata (testo inglese in `errataSystem.ts`, chiavi `effects.note.temptFateOneSave`).
- «Tiro per colpire»: le spunte di un solo tiro hanno `everyAttackRoll`. Per gli effetti che erano bonus sommati è parità (ci arrivava anche il bonus). Per Vision of Weakness e Ride Them Down!, già spunte dei soli Colpi, è un **allargamento** agli attacchi con incantesimo e impulso: il testo dice «tiro per colpire», e un incantesimo con tiro per colpire lo è.
- **Tempt Fate nel tiro vero:** `SurvivalHeader.tsx` (desktop) e `MobileCharacterSheet.tsx` chiamano `buildSaveRollDegree` con il personaggio del disegno in corso, anche se il consumo della spunta è appena avvenuto, e il tiro conserva `saveRoll` (`useDiceRoller.tsx`): l'esito contro la CD scritta dopo usa quella copia. Letto nel codice, non provato nel browser.
- **Offerte degli alleati:** nessuno dei 13 id è in `allyBuffCatalog.ts`.

## Cambio di numeri

Le schede salvate con uno di questi effetti acceso, all'apertura perdono il bonus da: colonna dei Colpi, attacco con incantesimo, tiri salvezza, abilità, Percezione, iniziativa, e quindi anche da stampa e numeri pubblicati al GM. Il bonus torna spuntandolo sul tiro. Effetti, scelte e talenti non cambiano.

## Sovraccarico da fuoco

- Testo (Guns & Gears, innovazione arma): con Sovraccarico puoi scegliere di rendere da fuoco il danno aggiuntivo. Verificato nel triage sul manuale.
- La riga c'è solo con Innovazione Arma **e** successo o successo critico accesi. Con la spunta il danno di Sovraccarico diventa un valore di fuoco a parte (stessa cifra); se l'arma fa già danno da fuoco resta nel totale.
- Lettore: `getClassFeatureStrikeDamage` (`classFeatureStrikes.ts`), da cui passano scheda del Colpo, tiro del danno e dettaglio.
- L'opzione salvata resta fra un Sovraccarico e l'altro: vale solo finché le condizioni sopra sono vere.
- Testi nuovi con termini già nell'app (Sovraccarico, danno di fuoco): nessun nome nuovo.

## File

- `utils/recalcEffects.ts`: `isSingleRollRule` / `isSingleRollModifier`, un solo giudizio per i due lettori (buff esclusi, spunte ammesse).
- `utils/situationalEffects.ts`: spunta con `endsEffect` / `fromEffect`, scelta dell'effetto risolta, AdjustModifier applicato, riga di Sovraccarico.
- `utils/effectDescribe.ts`: «si spegne dopo quel tiro».
- `utils/classFeatureStrikes.ts`, `utils/inventorWeapon.ts`: fuoco di Sovraccarico.
- `data/errataSystem.ts`, `i18n/en.ts`, `i18n/it.ts`: nota di Tempt Fate, nome della riga.
- Test: `singleRollModifiers.test.ts` (nuovo), `inventorOverdriveFire.test.ts` (nuovo), `useSpentEffects.dom.test.tsx` (percorso dell'hook), `activeEffects.test.ts`.
- **Test cambiato di significato:** «Esplorare (Scout)» in `activeEffects.test.ts` pretendeva il +1 sommato all'iniziativa. La decisione utente cambia il requisito; ora controlla la spunta e tiene il controllo sul cumulo.

## Chiavi dell'elenco noto (`ruleFields.known.ts`)

| Chiave | Prima → dopo |
|---|---|
| `FlatModifier.removeAfterRoll` | «da verificare (media)», 14 casi → **tolta** da `UNREAD_FIELDS` e `KNOWN_CASES`. Il campo ora è letto; l'audit non lega al tipo un filtro in forma negata, quindi c'è la prova in `READ_PROOFS` (riga di `recalcEffects.ts`) |
| `AdjustModifier.damageType` | «da verificare (media)», 7 casi → **«eccezione: …»** (codice dedicato: istinti ed Evolution in `barbarianRage.ts`, Sovraccarico in `classFeatureStrikes.ts`, Aquatic Combat sopprime). La riga e i 7 casi restano: nessun lettore generico |

Unica modifica sotto `src/audit`: `ruleFields.known.ts`. Nessuna fotografia riscritta (`situationalNoChange.baseline.json`, base K16, fixture QA invariate). `testoIt*.known.ts` non toccati.

## Comandi eseguiti

Tutti in locale, uno alla volta, a PC libero, `maxForks=2` dove si può.

- Test dell'area (121 file: tutti quelli che nominano effetti attivi, libreria, `endsEffect`, innovazione e Strike di classe): 120 verdi, 1 rosso (`effectAdjustModifiers.test.ts`, 6 test di Esplorare che leggevano il buff). Adeguato il lettore del test; rilancio dei 7 file delle spunte, dopo la correzione dei nomi italiani: **403 passati**.

- **Sullo stato finale (HEAD prima del commit di chiusura):** i 121 file dell'area, `situationalNoChange` compreso (nessuna fotografia riscritta), **verdi: 2197 test**; `test:guardie` verde (sotto).

test:guardie: esito verde in 247 s (63, 12 e 1 file), sullo stato finale.

- `npm run audit:effects`: 63 file su 64, 678 passati e 5 saltati, nessun test rosso; `k9Invariants` senza esito per il timeout `onTaskUpdate` (lezione già scritta in `docs/lezioni/test-tipi-lint.md`). Rilanciati da soli `k9Invariants` e `ruleFields` (dopo la riga tolta): **43 passati**.
- `npm run check:delegato` (senza `--audit`): il primo giro rosso (un errore di tipo in `recalcEffects.ts`, e la riga delle guardie non ancora nel report); corretto, secondo giro **VERDE** (`tsc -b` 0 errori, eslint 0 problemi, fixture QA e 9 file di test cambiati verdi).
- `npm run lint`: 0 errori, 62 avvisi (il tetto).

## Checklist (DELEGA)

1 test rossi prima: sì (sotto). 2-3 stringhe EN/IT e nomi: sì, nessun nome nuovo. 4 slug e `_id`: n.a. (effetti della libreria per istanza). 5 livello: nessun dato cancellato; rango di Tempt Fate dalla parità. 6 righe inerti: la riga di Sovraccarico c'è solo quando c'è danno da cambiare; le spunte nuove si armano. 7 dati calcolati salvati: i buff `effect:` sono ricostruiti a ogni ricalcolo. 8 desktop e mobile: stesso codice, non provato nel browser. 9 doppia applicazione: un solo predicato per buff e spunte; `classFeatureStrikes` somma da solo solo regole di effetto con `@weapon.*` (nessuna delle 14). 10 report = codice: sì. 11 manuale: Overdrive e Tempt Fate (triage); per gli altri description e decisione utente. 12 advisor: sì. 13 estensioni in blocco: no, solo le 13 fonti col campo nei dati, elencate. 14 test dell'area: sì. 15 strade del dato: spunte lette da pannello, scheda del Colpo, incantesimi, impulsi, iniziativa; numeri (stampa, GM) dai buff ricostruiti; regali del GM: la ricevuta impedisce di riaccendere un effetto speso (`sessionGift.ts`, letto). 16 collisioni: due Aid accesi = due spunte, ognuna spegne la sua.

## Test visti rossi prima del fix

- `singleRollModifiers.test.ts` e `useSpentEffects.dom.test.tsx`: 39 rossi (buff presenti, spunte assenti o senza `endsEffect`, effetto non spento).
- `inventorOverdriveFire.test.ts`: 5 rossi (riga assente, danno non da fuoco, etichetta assente). Il sesto («le altre innovazioni non l'hanno») era già verde: è una guardia.
- Nome italiano delle spunte: rosso con «Scout: Perlustrare invece di Esplorare» (il nome da solo trova un'altra voce). Ora le spunte di un solo tiro prendono il nome dell'effetto nella libreria.
- In `effectAdjustModifiers.test.ts` è cambiato solo da dove si legge il numero (spunta invece di buff): le attese +1 / +2 sono le stesse.

## Da ricontrollare nel browser (1440 e 375)

- Guerriero con Aiutare +2: colonna dei Colpi senza il +2; nella scheda del Colpo c'è la spunta; dopo un attacco con la spunta l'effetto sparisce dalla lista.
- Tiro salvezza con Vanguard's Shield spuntato: l'effetto si spegne.
- Tempt Fate: tiro salvezza con la spunta, poi scrivere la CD nella finestra dei dadi: un successo deve diventare successo critico anche se l'effetto è già spento.
- Esplorare: numero di iniziativa senza +1, spunta nel pannello, il tiro di iniziativa spegne l'effetto.
- Incantesimo con tiro per colpire con Mythic Allies: la spunta è offerta nella finestra dei dadi.
- Lista degli effetti attivi: «(si spegne dopo quel tiro)» a 375 senza sbordare.
- Inventore con Innovazione Arma, Sovraccarico (successo): riga «Sovraccarico: danno extra di fuoco»; con la spunta il Colpo mostra il fuoco a parte.
- Nessuna voce LL attesa risolta.

## Non verificato

- Niente browser.
- Suite completa, `test:isolated`, build: non lanciate in locale.
- Rodare le finestre di incantesimi e impulsi nell'interfaccia: provato solo il filtro delle spunte e lo store.
- Mythic Allies, Hand Chords, Vanguard's Shield, Cutting Eye, Saoc Astrology: manuali non letti (solo description e dato). Saoc Astrology: la description non dice «un tiro», lo dice il dato `true`.

## Decisioni richieste

1. **Quattro effetti che a parole valgono per un tiro, senza il campo nei dati**, restano come prima (fuori dal triage): Physical Boost (+2 al «prossimo» tiro di Acrobazia, Atletica, Tempra o Riflessi: oggi sommato), Battlefield Persistence (+2 al tiro salvezza che l'ha innescato: oggi sommato), Orchestral Brooch e Skinstitch Salve (bonus e regola dei gradi; la loro nota dice già di spegnerli o che valgono per quel tiro). **Consiglio:** estendere il nuovo comportamento con un'errata che aggiunge il campo, come già fatto per i tiri doppi (`singleRollTwice`), dopo aver letto la description delle quattro fonti.

## Follow-up (non corretti)

- I bonus alla CA «contro l'attacco che l'ha innescato» (Guardian's Deflection, Repel Metal, Defense of Liberty) restano da spegnere a mano: la CA non si tira.

## Advisor

Due consultazioni.

1. Prima del codice: un solo predicato per escludere i buff e ammettere le spunte; i punti dove una regola senza predicato veniva scartata; le trappole di Cutting Eye (scelta e CA), Scout (AdjustModifier), attacchi con incantesimo, Tempt Fate; solo i 13 effetti col campo.
2. Dopo il primo commit: l'impianto regge. Fatti: controlli rilanciati sullo stato finale e riga `situationalNoChange`; Tempt Fate verificato sul percorso vero del tiro (copia `saveRoll`) e riga nel browser; Vision of Weakness e Ride Them Down! dichiarati come allargamento, non parità; test del +2 al rango 8; offerte degli alleati controllate (nessuno dei 13 id nel catalogo).

## Online

Su richiesta dell'utente: nessuna errata trovata per Ancestral Form; il testo di Archives of Nethys esclude forza e spirito, come il manuale (le pagine Paizo rifiutano le letture automatiche). Va nel lotto V02-c, già deciso.
