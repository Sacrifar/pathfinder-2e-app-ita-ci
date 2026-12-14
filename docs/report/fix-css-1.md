# Lotto css-1: tre ritocchi di aspetto

## Esito

Fatto, tutti e tre. Branch `claude/fix-css-1`, base `origin/lavoro/migliorie-6` (`50f8cb198`). PR in bozza.

## File e comportamento

| File | Cambia |
|---|---|
| `src/styles/rogue-modal.css` | `padding-block: 0.375rem` sulle label con casella: le voci di «Colpo Debilitante» a due righe passano da 48 a 60 px e restano staccate. Quelle a una riga restano di 44 px. |
| `src/styles/gm-cheat-sheet.css` | Triangolino delle carte del Bigino largo fisso `0.8em`; titolo con `max-width` = riga meno triangolino e stacco. Un titolo lungo va a capo accanto al triangolino. |
| `src/styles/desktop.css` | `.dragonet-breath-buttons > button`: `min-height: 44px`, `padding: 8px 16px`, `border-radius: 4px`. |
| `src/styles/ritocchiAspetto.css.test.ts` | 4 casi, uno o due per correzione. |
| `scripts/qa/fixtures/css1/CSS1-*.json` + `recipes/css1-*.json` | Due fixture derivate con `derive-fixture.mjs` per le ricette sotto. Stanno in una sottocartella: l'istantanea di `strikeDamageCaratterizzazione.test.ts` legge tutti i `.json` in cima a `fixtures/` (la prima CI della PR è andata rossa per questo). |

Note sul secondo punto: il difetto non era solo di «Cambiare Formazione» né solo del telefono. Il triangolino restava solo in 11 carte a 375, 10 a 768 e 9 a 1440; ora in nessuna.

Note sul terzo: il tasto basso è il `.btn-primary` senza `.btn` (non ha forma propria). La regola sta sulla riga di tasti, quindi vale anche per le altre carte sotto un'azione con lo stesso markup: Soffio del Draghetto, Frammenti Mentali, Sputo. Lì i secondari salgono da circa 37 a 44 px.

Altri lettori controllati: `.dragonet-breath-buttons` è disegnata solo da `CryHavocCard`, `DragonetBreathCard`, `MindShardsCard`, `SpitAmbientMagicCard`; `.gm-cheat-card-name` solo da `GMCheatSheet` (schede d'azione e abilità dei mostri); `.debilitations` solo da `RogueModal`.

## Comandi eseguiti (con risultato)

- `npx vitest run src/styles/ritocchiAspetto.css.test.ts`: rosso prima, poi 4/4.
- `npx vitest run` di `classiCondiviseModali`, `soglieMedia`, `variabiliCss`, `contrastoCss`, `tabletTouch`, `ritocchiAspetto`, `TacticsPanel.use.dom`, `CryHavocCard`, `GMCheatSheet`: 208/208.
- `npx vitest run src/utils/qaFixtures.test.ts src/utils/deriveFixture.test.ts`: 3484 passati, 32 saltati.
- `npx tsc -b`: pulito.
- Dopo la CI rossa (un test: l'istantanea di `strikeDamageCaratterizzazione`, per le due fixture in cima a `fixtures/`): fixture spostate in `fixtures/css1/`, istantanea non toccata; `CI=true npx vitest run` di `strikeDamageCaratterizzazione`, `qaFixtures`, `deriveFixture`, `ritocchiAspetto`: 3492 passati, 32 saltati.
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — una fixture nuova in cima a `fixtures/` rompe l'istantanea dei Colpi.
- `npm run lint`: 0 errori, 60 avvisi, nessuno nei file del lotto.
- `test:guardie` e `check:delegato`: **non eseguiti** (il brief li vieta sul PC; li fa la CI).

## Checklist

| # | Riga | | Nota |
|---|---|---|---|
| 1 | Test rosso prima del fix | sì | 4 casi su 4. |
| 2 | Stringhe in due lingue | n.a. | Nessun testo nuovo. |
| 3 | Nomi inglesi in italiano | n.a. | |
| 4 | Slug e `_id` | n.a. | |
| 5 | Livello | n.a. | Solo aspetto. |
| 6 | Righe inerti | n.a. | |
| 7 | Dati calcolati salvati | n.a. | |
| 8 | Desktop e mobile | sì | Misurate 375 e 1440 (Bigino anche 768). |
| 9 | Doppia applicazione | n.a. | |
| 10 | Il report dice quello che fa il codice | sì | Lettori cercati con grep. |
| 11 | Regola dal manuale | n.a. | Nessuna regola di gioco. |
| 12 | Advisor | sì | Vedi sotto. |
| 13 | Estensione ad altri oggetti | sì | Carte sotto un'azione: Cry Havoc (test e browser), Soffio del Draghetto (browser, fixture Q22g). Frammenti Mentali e Sputo: stesso markup, non aperte. |
| 14 | Test di tutta l'area | sì | Test di tattiche, Cry Havoc, Bigino e guardie CSS. |
| 15 | Tutte le strade dello stesso dato | n.a. | |
| 16 | Collisioni e doppioni | n.a. | |

## Test visti rossi prima del fix

Tutti in `src/styles/ritocchiAspetto.css.test.ts`:

- «Colpo Debilitante… › la label ha imbottitura sopra e sotto e resta un bersaglio di almeno 44 px»
- «Bigino del GM… › il titolo lascia sulla riga il posto del triangolino, e solo quello»
- «Carte sotto un'azione… › .btn-primary ha altezza e imbottitura proprie»
- «Carte sotto un'azione… › .btn-secondary ha altezza e imbottitura proprie»

Leggono le dichiarazioni CSS: il layout non si misura in happy-dom. Le misure vere sono qui sotto.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole nei file delle rispettive aree: `rogue-modal.css` (solo la finestra del Ladro), `gm-cheat-sheet.css` (regola base, perché il difetto c'è a ogni larghezza), `desktop.css` accanto a `.dragonet-breath-buttons` (il tasto si vede sia nell'elenco Azioni sia nella scheda della tattica: `tactics-panel.css` ne coprirebbe uno solo).
- Elementi toccati: `.debilitations label` (finestra Gestione Ladro), `.gm-cheat-card-summary` / `.gm-cheat-card-name` (Bigino), `.dragonet-breath-buttons > button` (carte sotto un'azione).
- Misure con `getBoundingClientRect()` nel browser integrato, dev server sulla 5191, IT salvo dove scritto.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| debilitazione su una riga | 718×44 | 718×44 | 311×44 | 311×44 |
| debilitazione su due righe | non ce ne sono | non ce ne sono | 311×48 | 311×60 |
| stacco fra il testo di due voci a due righe | non ce ne sono | non ce ne sono | 4,8 | 16,8 |
| carta «Cambiare Formazione» (summary) | 354×68 | 354×64 | 342×92 | 342×64 |
| carte col triangolino solo (su 78) | 9 | 0 | 11 | 0 |
| «Tira il danno», scheda tattica | 76×16 | 108×44 | 111×44 | 127×44 |
| «Tira il danno», elenco Azioni | 93×19 | 125×44 | 111×44 | 127×44 |

- Bigino a 768: triangolino solo in 10 carte prima, 0 dopo. A tutte e tre le larghezze cambiano altezza solo le carte che avevano il triangolino solo.
- EN: debilitazioni misurate (375: solo la quarta voce è su due righe, 48 → 60; 1440 tutte 718×44). Bigino e Cry Havoc in inglese non misurati.
- Soffio del Draghetto: il «prima» a 1440 è di un markup di prova inserito nella pagina (primario da solo sulla riga 19 px, secondari 37). Il «dopo» è sulla carta vera: tutti 44 a 1440; a 375 44, 44, 44 e 66 (l'ultimo ha il testo su due righe).

## Da ricontrollare nel browser

1. **Debilitazioni.** Fixture `css1/CSS1-ladro-debilitazioni-L10.json`. Aprire la finestra del Ladro (a 375 «Privilegi e scelte di classe», in inglese «Class features and choices», nella linguetta Creazione; a 1440 il nome della classe sotto il nome del PG) → «Attacco Furtivo» (EN «Sneak Attack») → scorrere a «Colpo Debilitante» (EN «Debilitating Strike»). Atteso a 375 IT: quattro caselle, le prime due alte 44 px, «Non può fiancheggiare né contribuire al fiancheggiamento» e «Niente bonus CA da Alzare lo Scudo o copertura lieve/standard» 60 px, con uno stacco visibile (circa 17 px) fra le due. A 375 EN: a due righe solo la quarta, «No AC bonus from Raise a Shield or lesser/standard cover» (60 px), le altre 44. A 1440 IT ed EN: quattro righe da 44 px, come prima.
2. **Bigino.** `/gm/monsters`; a 375 scheda «Cerca», poi «Promemoria»; scorrere a «Cambiare Formazione (Change Formation)». Atteso a 375 e 1440 IT: triangolino sulla riga di «Cambiare Formazione», titolo a capo accanto e allineato; carta chiusa alta 64 px. Nessuna carta con il triangolino da solo (per esempio «Scurovisione Superiore», «Sgambettare Migliorato»). Aprendo la carta il triangolino gira e il testo sta sotto. In EN («Cheat sheet», «Change Formation»): nessuna carta con il triangolino da solo.
3. **Cry Havoc.** Fixture `css1/CSS1-comandante-cry-havoc-L19.json`. Linguetta «Azioni» (EN «Actions»): carta sotto «Dare il Segnale di Strage!» (EN «Cry Havoc!») e, più in basso, scheda della tattica. Atteso a 1440 e 375: in entrambi i posti il tasto «Tira il danno» (EN «Roll damage») è alto 44 px; sopra, IT «Dare il Segnale di Strage!: 4d6 Contundente + 4d6 Sonoro», EN «Cry Havoc!: 4d6 Bludgeoning + 4d6 Sonic».
4. **Soffio del Draghetto** (stessa regola). Fixture `Q22g-dragonet-soffio-L5.json`. Linguetta «Azioni», carta «Soffio del Draghetto». Atteso: quattro tasti tutti di almeno 44 px; a 1440 i primi tre sulla stessa riga e il quarto sotto; a 375 uno per riga, l'ultimo più alto (66 px) perché ha il testo su due righe.

## Non verificato

- Nessun dado lanciato.
- Frammenti Mentali e Sputo non aperti.
- Tablet 768 solo per il Bigino.
- Solo Chromium.
- La regola di `rogue-modal.css` prende ogni label con casella della finestra del Ladro; oggi `RogueModal.tsx` ne ha una sola (le debilitazioni), quindi nessun'altra linguetta è toccata.

## Visto di passaggio

- A 375, carta «Soffio del Draghetto»: la casella «Inspira, Espira!» appare minuscola (pochi px). È in `.dragonet-breath-inhale`, non toccata da questo lotto. Gravità bassa.

## Decisioni

- Altezza del tasto: 44 px, come «Usa» e gli altri tasti della scheda della tattica.
- La regola vale per tutta la riga di tasti delle carte sotto un'azione, non solo per Cry Havoc: il primario basso era lo stesso difetto latente appena andava a capo da solo.
- Bigino corretto a ogni larghezza, non solo a 375.
- A 375 il tasto «Tira il danno» era già alto 44 px; la regola lo allarga di 16 px (111 → 127) perché ora ha l'imbottitura degli altri tasti della riga. Vale anche per le altre carte sotto un'azione. Il 66 px del Soffio a 375 non dipende dall'imbottitura (i secondari avevano già 8×16): è il testo che va a capo.

## Advisor

Due consultazioni. La prima (prima del codice): posto della regola del tasto in `desktop.css` e non in `tactics-panel.css` o `components.css`; misurare il Draghetto prima di scegliere il selettore; `max-width` sul titolo e non `flex: 1`; prendere le misure «prima». La seconda (prima della consegna): ricette con i testi inglesi esatti e senza attesi non provati (tiro, «nessun cambiamento» in EN), più le note su allargamento del tasto e portata della regola del Ladro.

## Candidato hook

- Il dev server Vite nel worktree ha servito due volte il CSS vecchio dopo un Edit, e `TaskStop` ha lasciato vivo il `node.exe` sulla porta (lezioni già scritte, ripetute): dopo un Edit su `.css` con un server acceso, avviso «riavvia il server e controlla con curl».

## Candidato strumento

Un tasto alto 16 px a 1440 non lo vede nessun controllo: `scripts/qa/layout.mjs` controlla i bersagli solo a 768 e 375 → aggiungere a 1440 la soglia di 24 px di altezza per i `button` visibili.
