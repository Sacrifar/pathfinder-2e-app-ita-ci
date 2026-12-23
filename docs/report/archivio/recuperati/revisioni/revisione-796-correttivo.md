# Verifica del correttivo della #796 (claude/cert-l3)

Punta già revisionata `8c6506ff3`, punta nuova `2e380357c`. Il riferimento per il comportamento è `215829230`, il merge della L0 e antenato della punta. Ho letto `git diff 8c6506ff3 2e380357c -- src`, senza le fusioni. Revisione in sola lettura: le prove sono girate in un worktree staccato nello scratchpad, poi rimosso.

## Esito: 0 alte, 0 medie, 0 basse, 0 cosmetiche. I 5 rilievi sono chiusi e il comportamento è quello di `215829230`

| Rilievo | Stato | Prova |
|---|---|---|
| B1: `getEmptySpellCount` senza `spellcasting` | **chiuso, equivalente** | Prima: `character.spellcasting ?? EMPTY_SPELLCASTING`, che è di tipo `prepared`, quindi senza blocco contavano tutte le voci aggiunte. Ora `!spellcasting \|\| … === 'prepared'` dà lo stesso risultato. Il test nuovo (`{}`, limite 4, 1 noto, 2 voci aggiunte → 1) è corretto, e `getRankSpellLimit` dà 0 senza blocco. |
| B2: test di parità tautologici | **chiuso** | Vedi sotto: gli attesi sono costanti scritte nei test, e gli stessi test passano anche con i componenti di `215829230`. |
| C1: «stesse dipendenze» nel report | **chiuso** | `cert-l3.md:72` ora dice «equivalenti, non le stesse», con i motivi giusti. |
| C2: la Mente con un elenco vuoto | **chiuso, equivalente** | Vedi sotto. |
| C3: stato del browser calcolato due volte | **chiuso** | Vedi sotto. |

### C2 (punto 4): `getMastermindSkillOptions` e `null`
- **Prima** (`215829230`, `RogueModal.tsx:267`): `racket.id === 'racket_mastermind' && racket.additionalSkills && (…)`, con `racket = getCharacterRacket(character)`.
- **Ora:** la funzione restituisce `racket?.id === 'racket_mastermind' && racket.additionalSkills ? racket.additionalSkills : null`, e la finestra mostra la sezione con `{mastermindOptions && (…)}`.
- È la stessa condizione. Un elenco vuoto `[]` è vero sia prima sia ora, quindi la sezione compare in tutti e due i casi.
- **Chiamanti** (grep su `src` e `scripts` alla punta): solo `RogueModal.tsx` (riga 114, poi 270 e 278). `null` vuol dire «sezione assente», e `.map` gira solo dentro la guardia. Il tipo `MastermindSkill[] | null` obbliga un chiamante futuro (il banco L6) a gestire `null`.
- Le opzioni attese del test (`arcana`, `nature`, `occultism`, `religion`) coincidono con `rogueRacket.ts:104` a `215829230`.

### C3 (punto 5): le dipendenze dei memo
- `browserQuery` è un `useMemo` sugli 8 campi che lo compongono.
- `browserState = useMemo(getSpellBrowserState(browserQuery), [browserQuery])`.
- `filteredSpells` dipende da `allSpells`, `browserQuery`, `browserState` e dai 4 filtri.
- **`getSpellBrowserState` è pura nei campi della query.** Legge solo `character`, `activeSubTab`, `browserTarget`, `browserSlotRank`, `browserSlotIndex`, `browserSlotAlt` e `browserMiraculous`, più i dati statici. Quindi il memo non può restare vecchio.
- `getOfferedSpells` legge solo query, filtri e stato.
- Il parametro `state` ha come valore predefinito `getSpellBrowserState(query)`: chi non lo passa ottiene quello di prima.
- `slotMode`, `altMode` e `bloodragerCantripMustAttack` usati nel render vengono dallo stesso oggetto memorizzato.

### B2 (punto 2): gli attesi scritti sono plausibili e non tautologici?
**Non tautologici.**
- `FeatBrowser.offerte`, `SpellsPanel.offerte` e `RogueModal.scelte` non importano i moduli nuovi (`featOffers`, `spellOffers`, `rogueChoices`).
- Confrontano lo schermo con costanti: numeri di righe e impronte sha1 dei nomi, caselle vuote per rango, opzioni delle tendine.
- Il salvataggio della finestra del Ladro si confronta con `recalculateCharacter({ ...character, [campo]: valore })`, che è proprio il codice di `215829230` (`RogueModal.tsx:272` e `:310`).

**La prova più forte.** Alla punta ho rimesso `FeatBrowser.tsx`, `SpellsPanel.tsx` e `RogueModal.tsx` di `215829230`, cioè i componenti di prima dell'estrazione. I tre test passano: **36 verdi**. Gli attesi descrivono quindi davvero il comportamento di prima, non quello nuovo.

**Sono sensibili.** Alla punta ho rotto `getEmptySpellCount` (+1 sulle caselle): `SpellsPanel.offerte` dà **4 rossi**. Il delegato dichiara 12 rossi su altre rotture; non le ho rifatte tutte.

**Sono plausibili** per quel che si vede senza ricalcolare le impronte:
- le opzioni del Truffatore Mistico sono gli 11 archetipi di `ELDRITCH_TRICKSTER_ARCHETYPES` a `215829230`;
- i campioni di «Seleziona» sono credibili: Acrobat Dedication spenta con una dedizione aperta; Bardic Lore spento per una musa diversa da Enigma, da confermare sulla fixture;
- Q12 al 20° livello e QFA-14 al 10° hanno lo stesso elenco «aggiungi»: è coerente con il difetto noto «ogni rango a ogni livello», che la revisione aveva già detto invariato.

**Limiti, da sapere e senza azione:**
- le impronte sono istantanee opache: un cambio dei dati pf2e o delle fixture le fa diventare rosse (il file spiega come rifarle con `RILEVA=1`);
- in `FeatBrowser.offerte` «sopra livello» vale 0 in tutti i 7 posti, perché la tendina offre solo i livelli fino a quello del posto. Quella classe di righe non è esercitata.

## Comandi eseguiti (worktree alla punta, `maxForks=2`)

| Comando | Risultato |
|---|---|
| `FeatBrowser.offerte`, `SpellsPanel.offerte`, `RogueModal.scelte`, `rogueChoices.test`, `spellOffers.test` | 5 file, 48 verdi |
| i tre test a schermo con i componenti di `215829230` | 3 file, 36 verdi |
| `SpellsPanel.offerte` con `getEmptySpellCount` rotta | 4 rossi su 18 |

**Non eseguiti:** suite completa, `tsc -b`, lint, `test:guardie`, browser.
