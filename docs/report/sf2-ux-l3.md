# SF2-UX L3: guida alle scelte (S02, S18)

## Esito
Fatto (2 punti su 2). Branch `lavoro/sf2-ux-l3` (da `lavoro/seguiti-finali-2`), commit `58478c135` (S02) e `4925dcc71` (S18). Nessun push.

Decisione D1 applicata: badge «N scelte da fare» + scroll/focus alla prima scelta mancante, niente procedura guidata.

## File e comportamento

**S02 — badge «N scelte da fare»**
- [levelSections.ts](../../src/components/desktop/levelSections.ts): nuove funzioni pure `isChoiceCompleted` (spostata da LevelSidebar), `isChoicePending`, `countPendingChoices(sections, level)`, `findFirstPendingChoice`, e l'helper DOM `focusFirstPendingChoice(root)` (scroll centrato + focus sul controllo della riga; `behavior: 'auto'` con `prefers-reduced-motion`).
  - «Da fare» = riga non informativa, non completata, di un livello ≤ livello del PG, e: figlia (ChoiceSet) con `choiceRequired`, oppure riga di primo livello `required` (slot talento, aumenti, abilità, lingue, scelte di classe…). I livelli futuri non contano e non sono marcati.
- [LevelSidebar.tsx](../../src/components/desktop/LevelSidebar.tsx): pulsante `.level-pending-badge` sotto i comandi di livello (solo se N>0; singolare/plurale), `data-pending="true"` sulle righe da fare, `data-choice-id`/`data-level-section` come ancore; dopo ogni cambio di livello (non al primo render) la barra scorre alla sezione del livello nuovo (DNB).
- [MobileCharacterSheet.tsx](../../src/components/mobile/MobileCharacterSheet.tsx) (solo il badge): pulsante `mobile-wide-button mobile-pending-choices` in cima alla tab Build, stesso conteggio; righe `data-pending`. Nessun CSS mobile nuovo (riuso di `.mobile-wide-button`).
- i18n (stesse chiavi in en e it): `builder.choicesToMakeOne` («1 scelta da fare»), `builder.choicesToMakeMany` («{count} scelte da fare»), `builder.choicesToMakeHint`. Terminologia: solo «N scelte da fare» richiesta dal brief + la frase del suggerimento (title).

**S18 — etichette delle scelte figlie**
- [featPlanChoices.ts](../../src/utils/featPlanChoices.ts) `choicePrompt`: i prompt Foundry `PF2E.SpecificRule.Prompt.Skill`, `…Prompt.SkillFeat`, `…GeneralTraining.Prompt`, `…Prompt.LevelOneClassFeat`, `…LevelOneOrTwoClassFeat`, `…LevelOneAncestryFeat` ora mappano a chiavi esistenti (`label.skill`, `builder.skillFeat`, `builder.generalFeat`, `builder.classFeat`, `builder.ancestryFeat`); il ripiego per tipo `skill` è «Abilità» (`label.skill`), non più `builder.skillTraining` (nome di un altro talento). Risultato (en): «Assurance — Skill», «General Training — General Feat», «Natural Ambition — Class Feat»; in it il tipo diventa «Abilità», «Talento generale», «Talento di classe» (il nome del talento resta quello già tradotto). Nessuna stringa italiana nuova.
- Prompt non mappati (altri talenti con prompt `PF2E.*`) restano sul ripiego per tipo.

Frase di descrizione implementata: non è un fix di effetto di talento, ma di etichetta (nessun cambio di regole).

## Comandi eseguiti (con risultato)
- Test scritti prima del fix: S02 puro (`levelSections.test.ts`, 6), badge SSR (`LevelSidebar.test.tsx`), DOM happy-dom (`LevelSidebar.pending.dom.test.tsx`, 5: clic sul badge → scroll+focus sulla prima riga; scroll al livello nuovo; helper), mobile (`MobileCharacterSheet.test.tsx`, 2), S18 (`planChoices.test.ts`, 4: rossi prima con «Skill Training»/«Feat», verdi dopo).
- `npx vitest run` mirato: levelSections, LevelSidebar (+dom), MobileCharacterSheet, planChoices, featPlanChoices.traditionStale, grantedFeatChoiceLotA, featPlanCache, featChoiceParsing: verde. Giro allargato su 57 file che toccano `getFeatPlanChoices`/`PlanChoice`/`buildLevelSections`: 629 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi sotto.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `desktop.css` (accanto a `.level-badge-new` / `.level-sections-container`, stessa area «piano livelli» della scheda desktop; `LevelSidebar` è usato solo dal layout desktop, il mobile ha la propria tab Build e riusa `.mobile-wide-button`, quindi nessuna regola in `mobile-character-sheet.css`). Niente `!important`, niente `style={{}}`; colori da token `--desktop-accent-gold` (stesso oro di `.choice-card.choice-required`).
- Elementi toccati: `.level-pending-badge` (testata del piano desktop), `.mobile-pending-choices` (= `.mobile-wide-button` esistente, tab Build mobile).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .level-pending-badge | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser (il piano desktop non compare a 375) | n/d |
| .mobile-pending-choices | non misurato: nessun browser (a 1440 compare il piano desktop) | n/d | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
- **1440**, scheda desktop, PG nuovo (es. Guerriero L3 appena creato): sotto «Livello −/+» compare il badge «N scelte da fare» (oro, a tutta larghezza della testata, una riga); il clic scorre il piano alla prima riga da scegliere e la evidenzia col focus (anello di focus visibile); riempire uno slot → N-1; a 0 il badge sparisce.
- **1440**, premere «+»: la lista dei livelli scorre alla sezione del livello nuovo (e il badge conta le nuove scelte); «−» scorre al livello più basso.
- **1440**, hover/focus del badge: sfondo oro, testo scuro leggibile (token `--desktop-bg`).
- **375**, tab Build della scheda mobile: pulsante «N scelte da fare» in cima (prima del campo Nome), largo come gli altri `mobile-wide-button`, testo non troncato; il clic scorre alla prima riga da scegliere (focus sul pulsante-riga); righe dei livelli futuri non contate.
- **1440 e 375**: riga figlia di Assurance «<nome italiano di Assurance> — Abilità» (e «<nome italiano di General Training> — Talento generale») in italiano; in inglese «Assurance — Skill».

## Non verificato
- Nessun browser/Playwright: layout del badge, scroll reale (smooth) e focus ring non osservati; il comportamento di scroll/focus è provato solo in happy-dom (che non implementa lo scroll: `scrollIntoView` è registrato dal test).
- Suite completa non lanciata (compito del coordinatore).
- `test:all`/audit non eseguiti.
- Scelta di cosa conta come «da fare» per le righe di primo livello `required` (anche scelte di livello 1 come ancestry/class/boosts su un PG vuoto): confermata solo sul modello dati, non su tutte le classi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i fix di etichetta per prompt `PF2E.*` non mappati (es. `Prompt.Weapon`, `Prompt.Spell`, `Prompt.DamageType`, `Prompt.Element`…) ricadono sul ripiego per tipo → un test che elenchi tutti i prompt `PF2E.*` presenti nei dati talento e fallisca se il prompt non ha una chiave nota o un ripiego voluto (stesso schema di S18).
- Nota: `src/utils/planChoices.test.ts` ha ricevuto i test S18 (non è nell'elenco «File modificabili» del brief ma è il test di `featPlanChoices.ts`); incluso in `--allow`.

## Correttivo (rilievo medio del reviewer: scroll automatico di LevelSidebar)
**Esito**: fatto (commit sul branch `lavoro/sf2-ux-l3`, nessun push).
- Problema: l'effetto in `LevelSidebar.tsx` scorreva a ogni cambio di `currentLevel` dalle props (cambio personaggio, campo livello altrove) e `scrollIntoView({block:'start'})` muoveva anche gli antenati (pagina).
- Fix ([LevelSidebar.tsx](../../src/components/desktop/LevelSidebar.tsx)): `handleLevelUp`/`handleLevelDown` registrano in un ref il livello richiesto (`currentLevel ± 1`); l'effetto su `currentLevel` consuma il ref a ogni cambio di livello e scorre SOLO se il livello arrivato coincide con quello richiesto dal clic. Un cambio di livello dalle props, o un clic che l'host ignora/clampa seguito da un livello diverso, non scorrono. Scroll con `block: 'nearest'` (muove solo il necessario per mostrare la sezione, non ricentra la pagina); `behavior: 'auto'` con `prefers-reduced-motion`.
- Mobile: invariato (LevelSidebar è solo desktop; il mobile ha solo il pulsante «N scelte da fare», nessuno scroll automatico).
- Bassa opzionale (badge che resta N finché il piano non si aggiorna dopo la tendina inline): NON fatta, non piccola e fuori dal perimetro dei file consentiti.
- Test (`LevelSidebar.pending.dom.test.tsx`, host controllato che riapplica il livello chiesto): (a) clic «+» → scroll una sola volta sulla sezione del livello nuovo, con `block:'nearest'`; (b) livello che cambia dalle props senza clic → nessuno scroll; (c) clic «−» → scroll sul livello più basso; (d) clic ignorato dall'host + cambio dalle props → nessuno scroll. Il vecchio test «mount(3) scorre» è stato sostituito (contraddiceva (b)).
- Comandi: `npx vitest run src/components/desktop/LevelSidebar` → 2 file, 25 test verdi.
- Da ricontrollare nel browser: **1440**, premere «+»/«−» col piano più lungo dello schermo: la sezione del livello nuovo diventa visibile (scroll fluido della sola barra, la pagina non salta); aprire un altro personaggio dall'elenco: la barra non scorre.
- Non verificato: scroll reale in browser (happy-dom registra solo la chiamata); con `block:'nearest'` la sezione compare al bordo più vicino, non necessariamente in cima (scelta del brief).
- Nessun CSS toccato.
