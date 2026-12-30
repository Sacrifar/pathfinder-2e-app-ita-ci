# CR4 testi inglesi (B071 + B212)

Esito: B071 corretto; B212 corretto per 5 voci su 7, 1 voce già a posto, 1 campionata (rune) e 1 residuo con termini da decidere (modifiche del Costrutto). Test mirati 13/13, test correlati 297/297, `tsc -b` e eslint puliti.

## B071: qualificatori di predicato in inglese

Dove nascono: `formatRollAtom` in [rollAtomLabel.ts](../../src/utils/rollAtomLabel.ts) (rami "qualified" e "bare") con i nomi risolti da `resolveAtomEntityName` in [useRollAtomFormatter.ts](../../src/hooks/useRollAtomFormatter.ts), tabella IT in [choiceLabel.ts](../../src/utils/choiceLabel.ts).

Prima (italiano): `lute`→"Lute", `prophecy`→"Prophecy", `fortune-telling`→"Fortune Telling", `action:perform:play-an-instrument`→"…: Play An Instrument", `action:administer-first-aid:stop-bleeding`→"…: Stop Bleeding", `action:administer-first-aid:stabilize`→"…: Stabilizza il tuo flusso temporale" (sbagliato: collideva con la scelta di un altro talento), `action:impersonate:living`/`action:craft:woodworking`/`paint` in inglese. `action:craft` era già "Azione: Fabbricare" (già a posto, prova nel test).

Cosa ho fatto:
- `choiceLabel.ts`: aggiunte in `CHOICE_LABEL_IT` le voci `play-an-instrument`, `story-telling`, `fortune-telling`, `lute`, `prophecy`; nuova tabella `ACTION_QUALIFIER_IT` (chiave "azione:qualificatore") e `actionQualifierIt`.
- `rollAtomLabel.ts`: nuovo tipo di entità `actionQualifier`, cercato prima del ripiego su `choice` (così "stabilize" dentro Prestare Primo Soccorso non prende più il testo di Stabilizzare il tuo flusso temporale).
- `useRollAtomFormatter.ts`: il nuovo tipo risolve dalla tabella (solo in italiano; in inglese resta lo slug leggibile).
- Test: [rollAtomLabelQualifiers.test.ts](../../src/utils/rollAtomLabelQualifiers.test.ts) (5 test; `action:craft` e `lute` in italiano non contengono la stringa inglese).

Termini italiani usati (tutti già presenti nei testi tradotti dell'app, tranne i due segnati): Liuto, Profezia, Predizione del Futuro, Suonare uno Strumento, Narrazione, Stabilizzare, Arrestare l'Emorragia, Alchemico, Vivente. **Termini nuovi da approvare: «Falegnameria» (craft:woodworking), «Pittura» (craft:paint)**: sono in `ACTION_QUALIFIER_IT`, si cambiano con una riga.

## B212: voci LOW del QA 2026-11-07

| Voce | Stato | Prova |
|---|---|---|
| Modifiche iniziali Inventor in EN | corretta (armi/armature/mortaio); **Costrutto ancora EN** (vedi seguiti) | `InventorModal.tsx` righe «Modifiche Iniziali», «Modifiche Disponibili» e la riga delle modifiche d'arma ora passano da `modName`; test `classModalTextsB212.test.ts` |
| Id grezzi nel tab Talenti Inventor | corretta | `InventorModal.tsx` tab Talenti usa `getFeatDisplayName(featId, lingua)`; test su `shield-block` |
| Etichette abilità Investigator | **già a posto** | `InvestigatorModal.tsx:97-101` `localizeSkillName` (nameIt da `skills.ts:13-18`); test su crafting/medicine/diplomacy |
| «Cinder» non tradotto (Barbarian, tipo di drago) | corretta | nuovo `barbarianInstinctLabels.ts` `dragonInstinctName` (nomi IT di `DRAGON_TYPES`: Cenere, ecc.); test su tutti i 50 draghi dell'istinto |
| Tab Rage in EN | già corretta in gran parte (QA 2026-11-13: «Tipo di danno della Furia: Drago dell'istinto»); residuo corretto: select Superstizione mostrava «arcane + occult» minuscolo | `superstitionPairLabel` ("Arcano + Occulto"); test |
| Descrizioni rune Runesmith in EN | **campionata**: 6 rune su 40 (atryl, camonica, esvadir, lyskel, ranshu, thullax) | nuovo `src/data/runesmithRunesIt.ts` + `getRuneInvocation` usato dal modale (le altre ripiegano sull'inglese); test |

## Seguiti
1. Rune Runesmith: restano 34 invocazioni da tradurre in `RUNE_INVOCATION_IT` (stesso schema del campione; il modale mostra solo l'invocazione, non passivo/uso).
2. Modifiche iniziali dell'Innovazione Costrutto, termini nuovi da decidere (nessun nome IT nell'app): Accelerated Mobility, Amphibious Construction, Increased Size, Manual Dexterity, Projectile Launcher, Sensory Array, Wonder Gears. Proposta: Mobilità Accelerata, Costruzione Anfibia, Dimensioni Maggiorate, Destrezza Manuale, Lanciaproiettili, Schiera Sensoriale, Ingranaggi Meravigliosi; si inseriscono in `classFeatureNamesIt.ts`, `modName` le usa già.
3. Tab Talenti Inventor: elenca anche l'id `inventor` (voce di classe) come se fosse un talento; non toccato.
4. Etichetta «Ripiegata (concealable)» di Segmented Frame ancora mista (non toccata, serve termine).

## Seguito CR4b

1. Costrutto: inserite in `classFeatureNamesIt.ts` le 7 voci approvate (Mobilità Accelerata, Costruzione Anfibia, Dimensioni Maggiorate, Destrezza Manuale, Lanciaproiettili, Schiera Sensoriale, Ingranaggi Meravigliosi). Prova: render del modale Inventore in italiano con innovazione Costrutto contiene «Lanciaproiettili» e non «Projectile Launcher» (`src/components/desktop/InventorInvestigatorModals.test.tsx`).
2. Runefabbro: nel risultato dell'invocazione il tipo di danno passa da `runeDamageTypeLabel` (`t('damage.<tipo>')`, in `runesmithRunesIt.ts`); test «fire» → «Fuoco», «mental» → «Mentale» (`classModalTextsB212.test.ts`). Non c'è un render del modale Runefabbro con runa invocata (richiede il clic): il test copre la funzione usata dal modale.
3. Test di render: i due test sui soli dati sono stati sostituiti da render reali (`renderToStaticMarkup` con `useLanguage` simulato, come NecromancerModal.test.tsx). Per aprire i tab ho aggiunto la prop opzionale `initialTab` a `InventorModal` e `InvestigatorModal` (default `overview`, nessun cambio di comportamento). Investigatore: i badge del tab Metodologie sono «Artigianato / Medicina / Diplomazia» e la panoramica dice «Abilità: Artigianato».
4. Tab Talenti Inventore: `getInventorFeats` (`src/utils/inventorSimpleFeats.ts`, file non in elenco ma è l'util del tab) ora esclude i talenti che la classe concede in slot generale o di abilità: la voce `inventor` (talento di abilità Inventore, concesso al liv. 20) e anche `shield-block` (generale). Il contatore del tab usa la stessa lista. Prova: nel render l'elenco contiene solo il talento di classe. Decisione da confermare: ho escluso anche Parare con lo Scudo perché non è un talento di classe Inventore.
   Nota: esiste una copia identica di `getInventorFeats`/`getInventorFeatCount` in `inventorInnovation.ts` (non usata dal modale), non toccata.

## Da ricontrollare nel browser
- Scheda con Inventore (innovazione Arma/Armatura) → modale Inventore → Panoramica: «Modifiche Iniziali» in italiano; tab Talenti: nomi dei talenti, non id. Lingua EN invariata. 1440 e 375 px.
- Barbaro con Istinto del Drago → modale Barbaro → tab Furia: il select del tipo di drago mostra «Cenere (fuoco)» ecc.; con Superstizione, il select delle tradizioni mostra «Arcano + Occulto».
- Runefabbro → invocare una runa campionata (es. Atryl): il testo in italiano; una non campionata resta in inglese.
- Pannello situazionale / tiri con predicati di Esibirsi, Fabbricare, Prestare Primo Soccorso: nessuna dicitura inglese.
