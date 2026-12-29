# SF2 talenti attivi: lotto 5, componenti desktop

## Esito
Fatto. Branch `lavoro/sf2-attivi-componenti` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

Regola applicata: dove un componente decide «il personaggio possiede il talento / mostra l'effetto» ora legge `getActiveFeats(character)` ([featSlotUsage.ts](../../src/utils/featSlotUsage.ts)): con Archetipo Gratuito spento un talento in slot `archetype` (e i figli concessi solo da lui) non conta; con `freeArchetype: true` conta.

## File e comportamento
Migrati (tutti in `src/components/desktop`):
- `AnimistModal`: `hasEternalGuide` (sezione Guida Eterna).
- `ClassModalHost`: `getAvailableClassModals`, la modale d'archetipo (Psichico, Pistolero, …) compare solo se la Dedizione è attiva.
- `CommanderModal`: banner Stendardo della Vittoria (Pennant of Victory).
- `DesktopCharacterLayout`: `hasImpulses` (Dedizione Cineticista attiva → scheda impulsi).
- `DruidModal`: talenti d'ordine (`orderFeats`), schede Forma Selvaggia e Compagno, sezione Fire Lung.
- `GuardianModal`: `ownedFeats`, elenco posture; `activeFeats` memoizzato su `character`.
- `InventorModal`: Manifold Modifications (slot modifica extra), Munitions Master, Full Automation (2 punti), Boost Modulation; `activeFeats` memoizzato.
- `KineticistModal`: impulsi conosciuti (badge e scheda); deps con `character.variantRules`.
- `NecromancerModal`: talenti Necromante; deps con `character.variantRules`.
- `RunesmithModal`: talenti Runesmith; deps con `character.variantRules`.
- `MyAllyOffersSection`: `getOfferableAllyBuffs` (offerte da talento, es. Ectoplasmic Aura).
- `SummonPickerModal`: `getExtraSummonSources` riceve `feats: getActiveFeats(character)` (Fearsome Familiar solo se attivo), senza toccare l'util `summonSources.ts`; deps con `character.variantRules`.

Lasciati volutamente sul grezzo (devono vedere tutto):
- `FeatBrowser` (3 accessi): `ownedFeatIds` (non ri-proporre un talento già preso, Rimuovi) e i controlli di origine (`heritage`/`bonus` dello sfondo) non riguardano gli slot d'archetipo; un talento inattivo resta «posseduto» per il builder.
- `KineticistImpulseBrowser`: `existingImpulseIds` serve a impedire duplicati; un impulso in slot d'archetipo inattivo resta nella lista e va comunque escluso dalle proposte.
- `DesktopCharacterLayout:263` (cambio livello): conserva TUTTI i talenti (invariante del builder).
- `FeatsPanel`, `levelSections`, `ImpulsePanel`: già gestiti, non toccati.

Dove i `useMemo` leggevano solo `character.feats`/`character.level` ho aggiunto `character.variantRules` (con `eslint-disable` motivato, perché `getActiveFeats` riceve l'intero `character`).

## Test
Nuovo file `src/components/desktop/ActiveFeatsComponents.dom.test.tsx` (9 test, render statico con `LanguageProvider` o funzione estratta):
- `KineticistModal`: impulso in slot `archetype`, FA spento → badge «(0)»; FA acceso → «(1)».
- `RunesmithModal`: talento Runesmith in slot `archetype`, FA spento → «(0)»; acceso → «(1)».
- `getAvailableClassModals`: Psychic Dedication in slot `archetype`, FA spento → modale assente; acceso → presente; stessa Dedizione in slot `class` → presente anche con FA spento (nessun falso negativo).
- `getOfferableAllyBuffs`: Ectoplasmic Aura in slot `archetype`, FA spento → offerta assente; acceso → presente.

## Correttivo (revisione pf2e-reviewer)
- Merge di `lavoro/seguiti-finali-2` nel branch (pulito).
- `DesktopCharacterLayout`: `hasImpulses` estratto in `characterHasImpulses(character)` (esportata, testabile); `KINETICIST_CLASS_ID = 'RggQN3bX5SEcsffR'` a mano sostituito da `getClassIdByName('Kineticist')` (con guardia sull'id mancante, per non dare `true` a un `classId` vuoto).
- `SummonPickerModal`: la chiamata del componente è ora `getActiveExtraSummonSources(character)` (esportata), usata dal `useMemo` e dai test: così il test prova la funzione che il componente usa davvero.
- Test aggiunti (5, totale 14): `getActiveExtraSummonSources` con Fearsome Familiar in slot `archetype` (FA spento assente / acceso presente); `characterHasImpulses` con Dedizione del Cineticista in slot `archetype` (spento false / acceso true) e classe Cineticista sempre true, classId vuoto false.
- Mutazione a mano: tolto `getActiveFeats` in `getActiveExtraSummonSources` e in `characterHasImpulses`: falliscono esattamente i 2 casi «FA spento» (12 passano, 2 falliscono); ripristinato, 14/14 verdi.

## Comandi eseguiti (con risultato)
- `npx vitest run` sul nuovo file: 9/9 verdi (la prima corsa è fallita perché `generate:pf2e-data` era ancora in corso in background).
- `npx vitest run` sui test dei componenti toccati (AllyOffersSection, DesktopCharacterLayout.level, InventorInvestigatorModals, InventorModal.talentiRipetuti, NecromancerModal, SummonPickerModal, SummonPickerSources, SummonSources, ClassModalsCr13Texts + il nuovo): 10 file, 131 test verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sui 12 file toccati + test: 0 errori, 5 warning `react-refresh/only-export-components` già presenti (ClassModalHost, MyAllyOffersSection).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale al coordinatore.

## Da ricontrollare nel browser
- Scheda con Archetipo Gratuito spento e Dedizione Psichico/Pistolero presa in uno slot archetipo: nel menu delle modali di classe NON deve comparire la modale dell'archetipo; accendendo la variante compare.
- Cineticista (o Dedizione Cineticista) con un impulso in slot archetipo, FA spento: la modale Cineticista mostra «Impulsi (0)»; acceso, «(1)».
- Inventore con Full Automation / Boost Modulation / Manifold Modifications in slot archetipo, FA spento: le sezioni corrispondenti nella modale Inventore non compaiono.
- Druido con Fire Lung in slot archetipo, FA spento: niente riquadro «Fire Lung».
- Larghezze 1440 e 375 per tutte le modali sopra (nessun CSS toccato: solo presenza/assenza di sezioni).

## Non verificato
- Nessun test dedicato per Animist/Commander/Druid/Guardian/Inventor/Necromancer (le sezioni stanno in schede non predefinite; la logica è la stessa chiamata a `getActiveFeats` già provata sugli altri).
- Nessuna verifica nel browser.
- `getAvailableClassModals` è esportato da `ClassModalHost`: altri chiamanti fuori da `src/components/desktop` non sono stati censiti.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un test di coerenza che, per ogni componente che importa `character.feats` direttamente, segnali l'assenza di `getActiveFeats` (o un commento di eccezione), per evitare nuove letture sul grezzo.
- Candidato hook: `cd src/components/desktop && npx eslint File.tsx` → usa percorsi dalla radice del repo (hook B4; già scritto, errore ripetuto).
