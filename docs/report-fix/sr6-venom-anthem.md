# SR6: B327 (Stronger Debilitating Venom / Envenom) e B352 (Courageous Anthem + Discordant Voice)

Delegato: sessione SR6, coordinatore Coord-A (`local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`). Worktree condiviso, branch `lavoro/seguiti-registro`, nessun commit.

## Esito

| Punto | Esito |
|---|---|
| B327 | Chiuso (scelta modellata + card Envenom nel pannello Azioni). Resta aperta solo la terminologia italiana dei nomi delle debilitazioni (domanda al coordinatore) |
| B352 | Chiuso (tick `+1d6 sonico` sui Colpi del Bardo con Voce Discordante, legato all'Inno) |

## B327: Stronger Debilitating Venom

Frase implementata (description del talento): «Add one of the following to the debilitations from which you can choose when you Envenom. These debilitations reduce the damage of all stages as noted.» + Special «You can select this feat multiple times, choosing a different debilitation each time.» (Bungling −1 dado: fasi nessun effetto / Clumsy 1 / Clumsy 2; Devitalizing −3 dadi: Drained 1/2; Nauseating −2 dadi: Sickened 1/2; Weakening −1 dado: Enfeebled 1 / Enfeebled 1 / Enfeebled 2). Per Envenom: «you can choose to apply a debilitation to your venom ... You can apply only one debilitation to your venom» (Debilitating Venom: Hampering, Stumbling).

Nota: il JSON del talento ha `rules: []`, quindi non esiste un ChoiceSet Foundry da leggere: la scelta è modellata come supplemento a mano.

Cosa è stato fatto:
- `src/data/featSupplementRules.ts`: ChoiceSet `strongerDebilitatingVenom` (Bungling/Devitalizing/Nauseating/Weakening) con `distinctAcrossCopies` (ogni copia ne sceglie una diversa, `maxTakable` 4). Aggiunto lo stesso schema a **Debilitating Venom** (`debilitatingVenom`: Hampering/Stumbling, 2 copie): fuori dal punto B327 in senso stretto, ma senza di esso la card Envenom non poteva elencare tutte le debilitazioni disponibili (stesso meccanismo, stessa area). Etichette `PF2E.SpecificRule.VishkanyaVenom.<Nome>` (inglese leggibile; l'italiano viene da `venomDebilitationNamesIt`, vedi «Decisioni»).
- `src/utils/vishkanyaVenom.ts` (nuovo): `getEnvenomDebilitations(character)` legge le scelte dei due talenti (slug e `_id`, livello del talento ≤ livello del PG, ignora scelte vuote/sconosciute/duplicate) e `getEnvenomDebilitationsHtml(character, language)` produce il blocco con riduzione dei dadi e le tre fasi (nomi delle condizioni italiani da `getConditionNameIt`, penalità alla Velocità con `formatDistance`: 1,5 m / 3 m in italiano).
- `src/utils/featGrantedActions.ts`: nuova `getAncestryGrantedActionNames(character)`: le azioni concesse (GrantItem senza predicato) dai privilegi d'ascendenza del PG. Prima Envenom non compariva affatto nel pannello Azioni di un Vishkanya (la concede Innate Venom, un privilegio d'ascendenza, non un talento). Effetto collaterale voluto e dello stesso tipo: anche il Kitsune ottiene la card «Change Shape» (era l'unico altro caso nei dati).
- `src/components/desktop/ActionsPanel.tsx`: usa la nuova funzione per includere Envenom e aggiunge il blocco delle debilitazioni al testo (`rawDescription`) della card Envenom. Senza i talenti il testo è quello di prima.
- `docs/audit/overrides/textchoices.json`: tolta la voce `stronger-debilitating-venom` (stato `bug-latente`). Il ratchet dell'audit (`textchoices.audit.test.ts`) diventa rosso se una voce non è più segnalata: il talento ora ha il suo ChoiceSet. File non nell'elenco del brief, modifica obbligata.

Test (`src/utils/vishkanyaVenom.test.ts`, 9 test, verdi):
- ChoiceSet con le 4 opzioni e `distinctOwnerFeatId`; seconda copia non offre la scelta della prima (Bungling → restano Devitalizing/Nauseating/Weakening); Debilitating Venom: Hampering/Stumbling.
- Vishkanya ha l'azione `envenom`, un Umano no.
- Vishkanya 13 con Stronger Debilitating Venom e `devitalizing` (slug e `_id`) → `{id:'devitalizing', dice:3, level:13}`; senza talento → `[]` e HTML vuoto (comportamento invariato); scelta vuota, sconosciuta o talento sopra il livello → `[]`.
- HTML inglese: «Reduce damage by 1 die», «Stage 2</strong> Clumsy 1», «Stage 3</strong> Clumsy 2»; italiano: «Nauseato 1/2», «1,5 m», «3 m», mai «ft».

Non modellato (volutamente): l'Envenom non applica nulla da solo; la debilitazione da usare si sceglie al tavolo (regola «effetti dipendenti dal bersaglio: descrittivi»). Il danno del veleno minor non viene ricalcolato con la riduzione dei dadi: la riduzione è scritta nel testo.

## B352: Courageous Anthem + Discordant Voice

Frase implementata (description di Discordant Voice): «While your allies are affected by your courageous anthem, their weapon Strikes and unarmed attacks deal an additional 1d6 sonic damage.» Il `DamageDice` dell'effetto Foundry dell'Inno (1d6 sonico, selettore `strike-damage`, predicato `parent:origin:discordant-voice`) e l'effetto «Effect: Discordant Voice» («Granted by Discordant Voice, while you are affected by Inspire Courage») danno gli stessi dadi anche al Bardo stesso (l'origine è lui).

Decisione del coordinatore (confermata, 2026-11-15): il Bardo è incluso, come nell'effetto Foundry. Contesto: `docs/audit/bard.md` documentava Discordant Voice come «giocato al tavolo (B/L)» perché il testo parla degli alleati. Ho seguito la richiesta di SR6 e l'effetto Foundry (che include il Bardo): sui Colpi del Bardo compare una spunta separata «Discordant Voice +1d6 sonico» (condizione `courageous-anthem`, stesso schema delle altre spunte dell'Inno: la conferma è del giocatore, mai sempre attiva). Se si preferisce lasciarlo al tavolo, basta togliere la riga `...discordantVoiceModifier(character)` in `getCourageousAnthemModifiers`.

Cosa è stato fatto:
- `src/utils/bardComposition.ts`: `hasDiscordantVoice` (slug o `_id` via `getFeatById`, livello del talento ≤ livello del PG) e `discordantVoiceModifier`: modificatore opzionale `{dice:'1d6', diceType:'sonic', bonus:0, selectors:['damage'], conditions:['courageous-anthem'], source:'Discordant Voice', sourceIt:'Voce Discordante'}` incluso in `getCourageousAnthemModifiers` (solo Colpi: arma e disarmato; non incantesimi, impulsi o TS). I dadi non sono un bonus di stato: Eroismo non li assorbe. Un critico raddoppia i dadi (danno extra normale).
- Test in `src/utils/bardComposition.test.ts` (4 nuovi) e `src/utils/weaponOptionalModifiers.test.ts` (1 nuovo sul tiro d'arma vero, Stocco):
  - Bardo 18 con il talento (slug o `_id`) → tick `1d6 sonic` con condizione `courageous-anthem`; senza talento, sotto livello o non Bardo → nessun dado; il +1 di stato resta invariato.
  - Nessuna spunta → `1d8+3`; solo +1 dell'Inno → `1d8+3+1`; con entrambe → `1d8+3+1d6+1`.
  - Incantesimo e TS non ricevono il dado.

## Verifiche eseguite
- `npx vitest run` mirato: `vishkanyaVenom`, `bardComposition`, `weaponOptionalModifiers`, `featChoice*`, `featPlan*`, `activeRules`, `skillChoiceFeatsLotC`, `specializationGrantedFeats`, `src/components/desktop`: 463/464 verdi.
- `npx vitest run src/audit/textchoices.audit.test.ts --config vitest.audit.config.ts`: 3/3 verdi (dopo aver tolto la whitelist).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.

## Rosso non mio
`src/components/desktop/PlanChoiceModal.test.tsx` «renders full Foundry gate element rules in it» fallisce: si aspetta «10 ft» nel testo italiano e riceve «3 m» (conversione in metri di SR4a/SR4b). Da sistemare nella sessione delle distanze.

## Cosa NON è verificato
- Browser (pannello Azioni, card Envenom, tick dei Colpi): nessuna prova a schermo.
- Suite completa e `npm run audit:effects` non lanciati (compito del coordinatore).

## Decisioni richieste
1. (RISOLTA) Nomi italiani decisi dall'utente il 2026-11-15: Hampering = Intralciante, Stumbling = Destabilizzante, Bungling = Impacciante, Devitalizing = Prosciugante, Nauseating = Nauseante, Weakening = Indebolente. Stanno in UN solo punto, `venomDebilitationNamesIt` in `src/data/translations.ts`: la leggono sia l'etichetta del selettore (`foundryOptionLabelTranslationsIt`, derivata) sia la card Envenom. Test: `vishkanyaVenom.test.ts` («every option label has its Italian name» e il blocco italiano). Il titolo del blocco resta «Debilitazioni (se ne applica una sola al veleno)». Le condizioni applicate sono quelle dell'app: nel dizionario Enfeebled è «Infiacchito» (non «Indebolito» come scritto nel messaggio del coordinatore); non l'ho cambiato.
2. (RISOLTA) Discordant Voice anche sul Bardo stesso: confermato dal coordinatore.

## Da ricontrollare nel browser
- Vishkanya (Innate Venom) di livello 13 con Debilitating Venom (livello 5) e Stronger Debilitating Venom (livello 13): scheda → tab Azioni → la card «Envenom» (tag Feat) deve esistere; cliccarla: sotto il testo dell'azione compare «Debilitations» con la/le debilitazioni scelte e le tre fasi. A 1440 e 375 px.
- Piano livelli (livello 13): lo slot del talento Stronger Debilitating Venom offre 4 debilitazioni; la seconda copia non offre quella già scelta. Idem Debilitating Venom (livello 5): Hampering/Stumbling. In italiano: Intralciante, Destabilizzante, Impacciante, Prosciugante, Nauseante, Indebolente.
- Bardo 18 con Voce Discordante: tab Attacchi, tick sull'arma: compaiono «Courageous Anthem» (+1) e «Discordant Voice» (+1d6 sonico); spuntando entrambi il tiro dei danni aggiunge +1d6+1; senza spunta nulla.
- Kitsune: nel pannello Azioni compare ora «Change Shape» (effetto collaterale di `getAncestryGrantedActionNames`).
