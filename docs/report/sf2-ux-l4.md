# SF2-UX L4 selettori (S14, S15, S23)

## Esito
Fatto (3 punti su 3). Branch `lavoro/sf2-ux-l4` (da `lavoro/seguiti-finali-2` 126451d87), 2 commit: S14+S15 (stessi file, un solo commit) e S23.

## File e comportamento
- **S14** [FeatBrowser.tsx](../../src/components/desktop/FeatBrowser.tsx): il titolo ora è «<tipo di slot> – Livello N» (es. «Talento di classe – Livello 4», EN «Class Feat – Level 4»), calcolato nel componente da `characterLevel` (già il livello dello slot passato da CharacterSheetPage), perciò `CharacterSheetPage.tsx` NON è stato toccato (le 5 chiamate passano già `characterLevel={selectionLevel ?? character.level}`). Aggiunti i titoli per slot di abilità e generali (prima cadevano su «Feat Browser»). Nessun suffisso se il chiamante passa `title` (HeritageFeatModal) o `allowedFeatIds`, né quando manca `filterCategory` (sfoglia). Ogni tab ha un `title` breve (chiavi `feats.kind.hint.*`). Filtro livello invariato («tutti i livelli»).
- **S15** FeatBrowser.tsx: nella riga con prerequisito mancante compare il testo visibile «Manca: …» (EN «Missing: …»), con i nomi dei talenti localizzati (`localizeUnmetPrerequisites`). Riusa la classe esistente `item-level-warning` (+ `item-prereq-missing` senza regole): nessun CSS toccato.
- **S23** nuovo [heritageBrowserLogic.ts](../../src/components/desktop/heritageBrowserLogic.ts) (`groupHeritages`, `heritageDisplayName`) e [HeritageBrowser.tsx](../../src/components/desktop/HeritageBrowser.tsx): due gruppi con intestazioni «Della stirpe» / «Versatili» (intestazioni solo se entrambi i gruppi esistono); il suffisso fonte «(BB)» (= Battlecry; presente solo in «Battle-Trained Human (BB)» e «Warden Human (BB)») tolto dal nome in lista e nell'intestazione del dettaglio. Intestazione con classe globale esistente `feat-group-header` (nessun CSS).
- i18n (solo inserimenti, en e it): `feats.kind.hint.{base,skill,dedication,archetype,classArchetype,all}`, `feats.prereqMissingShort`, `builder.heritageGroupAncestry`, `builder.heritageGroupVersatile`.

Terminologia IT nuova: «Della stirpe», «Versatili», «Manca: …», descrizioni dei tab (es. «Dedizioni: la strada del multiclasse; sceglierne una avvia un archetipo»). Ho scelto io i testi (nessun termine di dominio nuovo, solo etichette): da annotare in GLOSSARIO-IT se il coordinatore vuole.

## Comandi eseguiti
- `npx vitest run` su FeatBrowser*, featBrowserLogic, heritageBrowserLogic, HeritageBrowserGroups, LevelSidebar, i18n, CharacterSheetPage: 18 file + 2 nuovi, tutto verde (141 test nel primo giro).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Test nuovi: `FeatBrowserSelectorsL4.test.tsx` (13: titolo EN/IT per slot, tab con title, chiavi, riga «Missing/Manca», filtro predefinito), `heritageBrowserLogic.test.ts` (6), `HeritageBrowserGroups.test.tsx` (2).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda → slot talento di classe del L4 (desktop 1440 e 375): il titolo dice «Talento di classe – Livello 4» senza andare a capo male su mobile.
- Stessa finestra: passare il mouse sui tab Classe/Dedizioni/Talenti di archetipo/Archetipi di classe/Tutti: appare la descrizione.
- Elenco talenti con prerequisito mancante (es. Furious Focus senza Vicious Swing): la riga mostra «Manca: …» in riga a 1440 e 375 (senza troncature).
- Scelta retaggio di un Umano: due intestazioni («Della stirpe» con Umano Addestrato in Battaglia/Custode…, «Versatili» con Aiuvarin…); in EN nessun «(BB)». Intestazione ha lo stile di `feat-group-header` (bordo sinistro, sfondo terziario): verificare che sia leggibile nella colonna stretta.

## Non verificato
- Nessun browser/rendering reale (solo `renderToStaticMarkup`). Il «(BB)» resta altrove (scheda, esportazioni): ho toccato solo il selettore.
- Suite completa non lanciata.

## Correttivo (rilievi pf2e-reviewer)
- (media) Titolo con livello sbagliato aprendo il selettore da un talento già scelto: ora `CharacterSheetPage` passa a `FeatBrowser` la nuova prop `titleLevel` (`titleLevelFor(slotType)`): livello dello slot se aperto da slot; se aperto da un talento già scelto, il livello di quella voce in `character.feats` (stesso tipo di slot, match per slug o `_id`, helper `ownedFeatSlotLevel` in `featBrowserLogic.ts`); se non noto `null` = nessun suffisso (mai il livello del PG). `selectionLevel` e il comportamento di selezione/rimozione NON cambiano (solo il titolo). Prova: PG L10 con talento di classe del L4 → «Livello 4» (IT) / «Level 4»; `titleLevel: null` → senza suffisso; slot vuoto L4 invariato.
- (bassa) Test IT: «Manca: Colpo Vizioso» (nome tradotto, niente «Vicious Swing»).
- (bassa) heritageBrowserLogic.test: tolto il caso «Half-Elf (variant) Heritage», aggiunti casi negativi («Foo (BX)», «Foo (BB) Heritage», «Foo (bb)»).
- Verifiche: vitest sui 6 file (34 test) verde, `tsc -b` e eslint puliti. Non verificato: rendering reale nel browser (l'apertura dal talento scelto è provata a livello di helper + render del titolo, non con un click in pagina).

## Correttivo 2 (rilievi pf2e-reviewer, secondo giro)
- (media) `ownedFeatSlotLevel` prendeva la PRIMA voce: stesso talento in più slot (es. L3 e L7) → clic sul L7 diceva «Livello 3». Ora il livello della voce cliccata viaggia da `FeatsPanel.onFeatClick` (due punti in `DesktopCharacterLayout.tsx`: `onOpenFeatBrowser(feat.featId, feat.level)`) a `handleOpenFeatBrowser(featId, entryLevel?)` in `CharacterSheetPage.tsx`, che lo tiene nello stato `preSelectedFeatLevel` (solo titolo; azzerato alla chiusura). `titleLevelFor` usa il nuovo helper puro `pickerTitleLevel` (`featBrowserLogic.ts`): livello dello slot aperto → livello della voce cliccata → (apertura senza livello, es. righe del piano in `levelSections.ts`) livello dello slot posseduto solo se univoco, altrimenti nessun suffisso. `ownedFeatSlotLevel` ora restituisce `undefined` se lo stesso talento sta in più slot a livelli diversi. Selezione/rimozione/`selectionLevel` invariati. `levelSections.ts` non toccato (le sue righe sono talenti gratuiti, senza livello passato → ripiego univoco/nessun suffisso).
- (bassa) slotType da `feat.category`: con il livello della voce cliccata il tipo di slot non conta più; un talento di abilità in slot generale mostra il livello della sua voce (test dedicato). Senza livello della voce resta nessun suffisso.
- (bassa) Collegamento in pagina: `titleLevelFor` è ora un semplice involucro di `pickerTitleLevel`; il test `FeatBrowserSelectorsL4.test.tsx` passa dalla stessa catena (`pickerTitleLevel` → `titleLevel` del FeatBrowser renderizzato): stesso talento al L3/L7 aperto dal L7 → «Livello 7»; senza livello e due voci → senza suffisso. Test cambiato: `featBrowserLogic.test.ts` (power-attack al 4 e all'8 → ora `undefined`, fissava il difetto).
- Verifiche: vitest `featBrowserLogic.test.ts` + `FeatBrowserSelectorsL4.test.tsx` (31 test) verde; `tsc -b` e eslint sui 5 file toccati puliti.
- Non verificato: nessun clic in pagina (browser non usato, come da brief); `handleOpenFeatBrowser` non è montato in un test (la pagina è troppo grande): coperta la catena helper→render. Suite completa non lanciata.

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna lezione nuova.
- Candidato strumento: suffissi fonte tipo «(BB)» nei nomi EN dei dati (2 soli casi nei retaggi) → un controllo dati che elenchi i nomi con `\([A-Z]{2,3}\)$` nei loader mostrati in UI.
