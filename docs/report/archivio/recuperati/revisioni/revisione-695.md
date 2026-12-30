# Revisione PR #695 — `claude/fix-linguetta-forma-talenti` (e5762ed0f)

Merge-base 11489d0c2. Diff dal merge-base: 9 file in `src`, più fixture QA e report. Il confronto con 2b185ba39 indicato nel brief mostra al contrario la #691, che il branch non contiene.

## Verdetto
**Da correggere: 0 alte, 0 medie, 2 basse, più un conflitto da risolvere con la #693.**

## Conflitto con la base attuale (01d2d02e1, che contiene la #693)
`git merge-tree --write-tree origin/lavoro/migliorie-6 <branch>` dà **CONFLICT (content)** in `src/utils/__fixtures__/qaFixtures.ts`.
- **Causa.** La #693 aggiunge `QA_SPECS_SACRED_FORM` (import e voce di `BASE_SPECS`); la #695 aggiunge `QA_SPECS_FORME_TALENTI` sulla stessa riga di `BASE_SPECS`.
- **Risoluzione.** Tenere entrambi gli import e tutte e due le voci della lista.
- Gli altri file si uniscono da soli: `MAPPA-APP.md`, `fixtures/README.md` e `battleForms.ts`, dove la #695 tocca solo `NAME_IT`.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — Elemental Transformation offre tutti gli elementi, non quello del cancello cinetico.**
- **Regola.** Description: «You're affected by an elemental form spell with the same trait as your kinetic element».
- **Cosa fa la PR.** Il report del delegato dice che la scelta dell'elemento resta al giocatore: la linguetta propone aria, terra, fuoco, acqua, metallo e legno.
- **Correzione possibile.** L'elemento è noto alla scheda: `getKineticistElements(character)` in `utils/kineticistElements.ts`. Le opzioni della scelta di Elemental Form (`spellEffectElementalForm`) vanno ristrette a quegli elementi quando la fonte è il talento; con il cancello doppio restano i due. Serve un test.
- La regola dice esattamente cosa offrire e il dato c'è: è una funzione che manca, non una scelta di design.

**B2 — Animal Shape: «can use your humanoid form's AC if it's higher» non applicato.**
- **Regola.** Description di Animal Shape: «can use your humanoid form's AC if it's higher than what the animal form grants».
- **Cosa fa la PR.** Il commento in `featBattleForms.ts` lo dichiara «Not applied»: la linguetta mostra sempre la CA della forma. Un beastkin di 17° con armatura buona ha spesso una CA propria più alta di 18 + livello (Animal Form 5°), quindi al tavolo vede il numero sbagliato.
- **Correzione.** Quando la fonte è il talento Animal Shape, la CA della vista è il massimo fra quella della forma e la CA della scheda. Serve un test con la CA propria più alta e uno con quella più bassa.

## Controllato

### Rango, famiglia e durata (description JSON)
| Talento | Testo | PR | Esito |
|---|---|---|---|
| Rat Form (ratfolk 9) | Forma di Parassita 1°, ratto Minuscolo | Pest Form 1, durata dell'incantesimo | ok |
| Critter Shape (beastkin 1) | Forma di Parassita 1°, fino a 10 minuti; con Animal Shape 4° e a tempo indeterminato | Pest Form 1 (10 min); 4 `indefinite` con `withFeat` | ok |
| Crawling Form (yaoguai 1) | Cambiare Forma, Forma di Parassita 1°, nessuna durata | Pest Form 1 `indefinite` | ok |
| Form of the Bat (dhampir 13) | Forma di Parassita 4°, sempre pipistrello | Pest Form 4 | ok |
| Bat Form (vampiro 10) | Forma di Parassita 4°; dal 14° Forma Aerea 4° o 5°, solo pipistrello | Pest 4; Aerial 4 e 5, `variants: ['Bat']`, `minLevel: 14` | ok |
| Animal Shape (beastkin 17) | una fra Aerial, Animal, Dinosaur e Insect Form al 5°, a tempo indeterminato | le quattro famiglie al 5°, `indefinite` | ok (vedi B2) |
| Elemental Transformation (cineticista 10) | Forma Elementale fino a metà livello per eccesso | dal 5° a `maxCastableRank` | ok (vedi B1) |
| Rampaging Form (kitsune 17) | forma propria; di ghiaccio per il Kitsune del Vento Gelido | variante legata all'eredità (`VARIANT_HERITAGE`) | ok |
| Spirit Guide Form, A Little Bird Told Me... | forma propria | famiglia con lo stesso nome del talento | ok |

- **Animal Shape con le quattro famiglie:** accettabile. Foundry non salva la scelta, e al tavolo il giocatore apre la famiglia che ha scelto.
- **Nessuna scadenza per i Cambiare Forma:** corretto per Crawling Form (il testo non dà durata) e per Animal Shape e Critter Shape al 4° («indefinitely»). Critter Shape al 1° mantiene i 10 minuti di Forma di Parassita, come il testo.
- Le restrizioni di aspetto dentro Forma di Parassita (ratto, pipistrello, il proprio animale) non hanno varianti nel catalogo: non c'è niente da filtrare.
- Il nome «Kitsune del Vento Gelido» corrisponde al nome dell'eredità nei dati (`frozen-wind-kitsune.json`, «Frozen Wind Kitsune»).

### Pannello situazionale
- `hasFeatFormSource` è separata da `hasBattleFormSource`, che pilota la riga manuale «forma di battaglia» del pannello, e quest'ultima non cambia.
- La linguetta compare, ma nel pannello non entra nessuna riga nuova.

### Cicli di import
- `battleFormState` importa `featBattleFormGrants`, che importa `featSlotUsage` (a sua volta `redundantFeatCopies`, `grantTags`, `classProgressions`) e `data/featBattleForms` (nessun import).
- Nessuno di questi importa `battleFormState`, `battleFormTab` o `battleForms`: nessun ciclo.
- `battleFormTab.ts` non importa più `getFeatById` e `getEffectiveFeats`: ora passa da `effectiveFeatNames`.
- Il loader si legge solo dentro le funzioni.
- **Non verificato:** la guardia dei cicli, che sta in `test:guardie` e non è stata lanciata.

### Mobile e desktop
- `hasBattleFormTab` è l'unica fonte: `DesktopCharacterLayout` calcola `formTabVisible`, che passa a `CharacterTabs` come `hasForm` e a `SheetTabContent`. Lo stesso layout serve 1440 e 375, e non c'è un altro calcolo per il telefono.

### Builder-mode
- I talenti contano solo se effettivi al livello attuale (`getEffectiveFeats`), e lo stesso vale per `minLevel` (Bat Form, forma aerea dal 14°).
- Scendendo di livello la linguetta sparisce e ricompare risalendo; niente viene cancellato.

### Testi IT/EN
- Nessuna chiave UI nuova. I nomi dei talenti e delle forme vengono dalle traduzioni esistenti (Forma Furiosa, Forma della Guida Spirituale, Me l'ha Detto un Uccellino...).
- «Forma Furiosa (Kitsune del Vento Gelido)» unisce il nome del talento e quello dell'eredità, già tradotti.

## Da ricontrollare nel browser
- Fixture FT1-FT4, a 1440 e 375, in IT e EN: la linguetta Forma compare e propone famiglie e ranghi giusti. FT2 (Vento Gelido) mostra solo la forma di ghiaccio, FT1 solo quella di fuoco.
- Dopo B1 e B2: un cineticista di fuoco con Elemental Transformation (solo fuoco) e un beastkin con Animal Shape e CA propria alta. Non ci sono fixture per questi casi: vanno aggiunte.

## Comandi eseguiti
- `git fetch`, `git merge-base` (11489d0c2), `git diff --stat` e `git diff` dal merge-base e da 2b185ba39.
- `git merge-tree --write-tree origin/lavoro/migliorie-6 <branch>`: conflitto in `qaFixtures.ts`, con il confronto dei due lati.
- `git show` delle description di Rat Form, Critter Shape, Crawling Form, Form of the Bat, Bat Form, Animal Shape (completa), Elemental Transformation, Rampaging Form, Spirit Guide Form e A Little Bird Told Me...
- `git grep`:
  - degli import di `featSlotUsage` e `redundantFeatCopies`;
  - dei lettori di `hasBattleFormTab`, `formTabVisible` e `hasForm`;
  - di `getKineticistElements`;
  - delle traduzioni dei nomi;
  - dell'eredità Frozen Wind Kitsune.
- Lettura delle parti rilevanti del report del delegato.
- Nessun test lanciato.
