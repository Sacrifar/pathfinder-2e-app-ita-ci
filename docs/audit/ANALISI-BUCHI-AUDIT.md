# Analisi dei buchi di copertura degli audit

Data: 2026-11-12. Solo analisi, nessun fix. Base: `main` `d7051b57`. Script di sola lettura nello scratchpad della sessione (non nel repo); i conteggi qui sotto vengono da lì e sono riproducibili leggendo `src/data/pf2e/**` e `src/`.

Casi di partenza (già corretti, PR #80 e #81):
- (a) Weapon Infusion: la `RollOption` ha `suboptions` (5 tratti da mischia, 3 opzioni a distanza), la UI offriva solo "agile".
- (b) 25+1 talenti "Advanced <X>" degli archetipi multiclasse: la scelta del talento di classe stava solo nella `description`; Advanced Trickery senza limite di metà livello.
- (c) Taglia del personaggio: dato calcolato (`getCharacterSize`) non visibile su mobile.

---

## 1. Cosa controllano davvero gli audit

Ci sono tre strumenti diversi, con oracoli diversi.

### 1.1 `npm run audit:effects` (`src/audit/*.audit.test.ts`, tracker `docs/EFFECTS-AUDIT.md`)
- **Metodo dinamico.** Per ogni voce (talento, ascendenza, retaggio, background, oggetto) aggiunge la voce a un personaggio di prova, esegue `recalculateCharacter` e confronta il risultato con la baseline (`diffKeys(snap(base), snap(after))`, `general.audit.test.ts`). Scrive JSON in `audit-out/`, non asserisce nulla (tranne che il harness giri).
- **Oracolo di "atteso"**: `expectedFrom()` in `general.audit.test.ts` è un elenco di chiavi di regola più alcune regex sul testo (`trained in`, `you gain the … feat`, `+N circumstance bonus`, `darkvision`, `language`, `Speed … feet`, `Hit Points`, `resistance`). Serve solo a etichettare le righe; la decisione "c'è una lacuna" è: *atteso non vuoto e diff vuoto*.
- **Le scelte** le prepara il harness chiamando i parser dell'app: `parseFeatChoices(f)` e `getChoiceOptions(...)`, poi prende la **prima opzione** di ogni ChoiceSet (`ancestry`/`general`/`equipment`/`archetype`). Un talento senza ChoiceSet nei dati riceve zero scelte.
- Gli altri file: `sweep.audit.test.ts` (robustezza: eccezioni, valori non finiti, per classe/livello/specializzazione), `situational.audit.test.ts` (conta le regole con predicato: toggle / modificatore opzionale / non risolto; legge solo le chiavi `Sense, BaseSpeed, Resistance, Weakness, Immunity, FastHealing, CreatureSize, FlatModifier`), `classfeats`, `classgrants`, `archetype-testmatrix`.
- Non guarda mai: l'interfaccia (nessun render di componenti), la parità desktop/mobile, il confronto `suboptions` ↔ opzioni offerte, il testo della `description` oltre le poche regex sopra.

### 1.2 `scripts/audit-class.mjs` e `docs/audit/*.md` (statico, euristico)
- Per ogni voce di classe o archetipo (class feature, talenti, azioni) assegna una lettera: **A** (calcolata), **B** (solo testo), **C** (solo UI/toggle), **D** (assente), **P** (parziale). Regola (`classify()`):
  - voce con regole e *tutte* le chiavi in `SUPPORTED_KEYS` → **A**, anche se la chiave è `ChoiceSet` o `RollOption` (cioè "il motore la legge", non "la UI offre la scelta");
  - senza regole: A se il nome/slug/`_id` compare in codice di calcolo, C se compare solo in componenti, B altrimenti;
  - priorità: D → H (class feature) o M; B → L (M solo se class feature di livello ≤ 1); P/note → M.
- Le voci sono poi **verificate a mano** (`docs/audit/overrides/*.json`, colonna "Verificate" di `INDEX.md`); il giudizio del verificatore può cambiare la lettera.
- Limiti dichiarati in `INDEX.md` ("Metodo e limiti"): "A" non prova la correttezza; i riferimenti sono per nome tra apici, quindi un talento gestito da un meccanismo generico (per `_id`/slug in una tabella) risulta D/B; lacune di contenuto non viste.
- Copre solo classi (29) e archetipi di classe; **non** copre talenti di ascendenza, generali, di abilità, `miscellaneous`/`mythic`, né oggetti, né retaggi.

### 1.3 `docs/EFFECTS-AUDIT.md`
Tracker dei lotti di fix dell'audit dinamico (Batch 1-12). Dichiara già che "actions and situational bonuses that live only in text are not gaps": il testo che descrive una **scelta del giocatore** non è mai un oggetto d'audit.

Nota: il tentativo di rilancio di `npm run audit:effects` (general + situational + classfeats, output nello scratchpad) è citato in fondo (§6).

---

## 2. Perché le tre classi di difetto restano fuori

### 2.1 Ipotesi verificate

| Ipotesi del brief | Esito | Evidenza |
|---|---|---|
| L'audit guarda le `rules` e non il testo | **Vero per il dinamico** | `expectedFrom()` usa regex minime; nessuna regola "il testo dice scegli/gain one X feat". Un talento senza ChoiceSet non produce alcuna scelta nel harness (`parseFeatChoices` è l'oracolo e l'oracolo è l'app stessa). |
| Non confronta le `suboptions` con le opzioni offerte | **Vero, senza eccezioni** | nessun file in `src/audit` né in `audit-class.mjs` cita `suboptions`; `RollOption` è in `SUPPORTED_KEYS` ⇒ lettera A. |
| Un talento gestito in parte risulta coperto | **Vero** | dinamico: `diff` non vuoto = coperto (Weapon Infusion "agile" cambiava qualcosa); statico: basta un riferimento a nome in `ImpulsePanel`/`kineticistBlast` per A/C. |
| (nuovo) Il problema è anche di prioritizzazione, non solo di rilevazione | **Vero per (b)** | l'audit per archetipo **aveva visto** i casi (b): es. `docs/audit/archetype-monk.md:14` "Advanced Kata … P … scelta del talento monaco (metà livello) non offerta", priorità **M**; stessa riga in barbarian, champion, cleric, commander, druid, exemplar, fighter, guardian, inventor, investigator, kineticist, magus, necromancer, oracle, alchemist (grep "non offerta"). Sono rimasti aperti perché "P/M" non blocca e perché ogni voce stava in un file di una classe diversa: nessuno ha visto che erano 26 occorrenze dello stesso schema. Anche Devout Magic e Blessing of the Sun Gods sono D/M "scelta non registrata" ancora aperti. |
| (nuovo) Weapon Infusion era classificato L | **Vero** | `docs/audit/kineticist.md:65`: "Weapon Infusion | 1 | L | B | … solo testo; nessun rif.", poi rimossa una regola inventata; la priorità L (B di livello 1 = M solo per class feature, un talento è L) l'ha tenuto fuori dalle liste di lavoro. |

### 2.2 Le tre classi in sintesi
- **(a) `suboptions` non esposte**. Meccanismo: `RollOption` con `suboptions` = scelta del giocatore (daily pick). L'app ha un selettore generico (`featDailyPicks.ts`, pannello situazionale) ma **solo se le regole citano `rulesSelections.<flag>`** (`listFeatDailyPicks`: `text.includes('rulesSelections.'+flag+'}')`). Weapon Infusion usa invece predicati `weapon-infusion:melee:agile`/roll option, quindi il selettore generico non scatta e la funzione restava "una casella" scritta a mano. Nessun controllo incrocia dati e UI.
- **(b) Scelta solo nel testo**. Nessun `ChoiceSet`/`GrantItem` ⇒ `parseFeatChoices` restituisce `[]` ⇒ l'audit dinamico non ha nulla da scegliere e il diff è vuoto o inerte; l'audit statico lo vede come P/M ma non lo promuove.
- **(c) Dati calcolati non mostrati**. Nessun audit controlla l'output visibile: tutto ciò che sta sotto `src/audit` guarda `Character` dopo `recalculateCharacter`. Il campo `size` esisteva e funzionava (anzi era anche stato tracciato come fatto: batch 2.4 di `EFFECTS-AUDIT.md` "Shown in the TopBar"): "mostrato" è stato verificato solo sulla TopBar desktop. La barra mobile è un componente separato (`MobileCharacterSheet.tsx`) e non esiste un test di parità.

### 2.3 Cause trasversali (riassunto)
1. **L'oracolo del harness è l'app** (i parser di scelta): ciò che l'app non offre non si vede.
2. **"Diff non vuoto" = coperto**: nessuna nozione di completezza (tutte le varianti, tutte le opzioni).
3. **Il testo non è un input**: l'unica lettura del testo è un elenco di regex per effetti numerici, nessuna per "scegli/gain feat".
4. **Prioritizzazione per voce, non per schema**: lo stesso difetto ripetuto in 26 file di archetipo è M ciascuno, non uno schema da chiudere in blocco.
5. **Nessun controllo di parità UI** (desktop vs mobile; dato calcolato ↔ elemento a schermo).
6. **Copertura per perimetro**: `audit-class` guarda solo classi e archetipi di classe; ascendenza, general, miscellaneous, equipaggiamento hanno solo il harness dinamico.

---

## 3. Voci con lo stesso profilo (elenchi da script di sola lettura)

Metodo: tutti i JSON di `src/data/pf2e/{feats,equipment,heritages,ancestries,class-features,actions,spells,backgrounds}` letti dal disco (le `rules` grezze). Priorità: **alta** = blocca una scelta del personaggio (non si può esprimere/ricordare la scelta); **media** = la scelta ha effetto numerico o frequente ma si gestisce a mano; **bassa** = promemoria/testo. I riferimenti per nome in `src` sono *indicativi*: una voce senza riferimenti può essere gestita da una tabella per `_id` (da verificare caso per caso) — vedi "falsi positivi" in §4.

### 3.1 `RollOption` con `suboptions` non esposte (386 righe in totale)
Totale: 206 su talenti, 70 equipaggiamento, 89 class feature, 10 azioni, 6 retaggi, 4 ascendenze, 1 incantesimo. Di queste, 109 hanno `rulesSelections` (coperte dal selettore generico `featDailyPicks`), **277 no**. Escluse le 100+ con una sola suboption (semplice interruttore `spellshape`/`finisher`/`blood-magic`/`spell-trickster`), restano **le righe con ≥ 2 opzioni senza selettore generico**:

| Voce | File dati | Opzioni | Codice nostro | Sospetto | Priorità |
|---|---|---|---|---|---|
| Web Walker | `feats/ancestry/…/web-walker.json` | other-snaring / webbing | nessuno | `AdjustDegreeOfSuccess`/`AdjustModifier` sui valori; la scelta non è offerta | media |
| Myriad Forms | `feats/…/myriad-forms.json` | fox / tailless | nessuno | forma: nessuna regola usa i valori; promemoria | bassa |
| Rearing Display | `feats/…/rearing-display.json` | success / critical-success | nessuno | `AdjustModifier` Intimidation dipende dal grado | media |
| Chronoskimmer Dedication | `feats/archetype/chronoskimmer/…` | destabilize-failure / -success / stabilize | nessuno | `SubstituteRoll` iniziativa; 3 modalità non selezionabili | media |
| Do You Know Who I Am? | `feats/…/do-you-know-who-i-am.json` | city / metropolis | nessuno | `AdjustModifier` Intimidation | media |
| Golden Dragon's Bounty | `feats/…` | cold-iron / silver / adamantine | nessuno | materiale per `damage:material` | media |
| Attunement Shift / Geomancer Dedication / Speak for the Gravelands | `feats/archetype/geomancer/…` | 9 terreni | nessuno | `terrain-attunement`: nessuna regola usa il valore; scelta non offerta | media |
| Discerning Strike | `feats/…/discerning-strike.json` | recall-knowledge / thorough-reports | nessuno | `FlatModifier strike-damage` per valore | media |
| Death from Above | `feats/…/death-from-above.json` | success / critical-success | nessuno | `DamageDice melee-strike-damage` per grado | media |
| Werecreature Dedication / Anadi | `feats/…`, `ancestries/anadi.json` | 2 forme | `WerecreatureArchetypeModal` | probabilmente coperta; verificare | bassa |
| Unsheathing the Sword-Light | magus | 10 opzioni | `magusFeatEffects.ts` | coperta da codice (verificare che le 10 siano raggiungibili) | media |
| Dodging Roll | monk | in / out | `monkFlurry.ts` | `Resistance` per valore; da verificare | bassa |
| Five-Gods Ram | `archetype/…` | first / second strike | `archetypeAdditionalFeats.ts` (solo elenco) | `Note` per valore | bassa |
| One-Inch Punch | monk | two / three | `monkStrikeAlterations.ts` | già segnalato come implementato | bassa |
| Nudge the Scales | oracle | life / death | `oracleCurse/oracleMystery` | `negativeHealing` per valore; verificare | media |
| Worldsphere Gravity | wizard | 2 | `wizardSimpleFeats.ts` | `ItemAlteration` | bassa |
| Lethal Finisher | swashbuckler | 4 gradi | `swashbucklerSimpleFeats.ts` | `DamageDice`/`FlatModifier` per grado; verificare tutte | media |
| **Weapon Infusion** | `feats/class/kineticist/level-1/weapon-infusion.json` | 5 + 3 | corretto in #80 | caso (a) | — |
| Debilitating Strike / Double Debilitation | `class-features` rogue | 15 + 15 | `rogueDebilitations` | coperta; verificare le 15 raggiungibili | bassa |
| Masterful Hunter (Precision) | ranger | 2 | codice ranger | coperta | bassa |
| Flowing Spirit Strike (azione) | `actions` | 2 | codice | verificare | bassa |
| **Chimera's Claw** | `equipment/…` | cat / dragon / goat head | nessuno | `ItemAlteration` + `FlatModifier {item|id}-damage`: arma con 3 teste, scelta non offerta | media |
| Cloak of Waves & Clouds | equipment | cut-air-and-sea (2) | nessuno | 2 modalità | bassa |
| Mechanical Torch | equipment | lit-mechanical-torch (2) | nessuno | acceso/spento | bassa |
| Nosoi Charm (+ Greater) | equipment | 2 | nessuno | modalità | bassa |
| **Pharasmin Visor** | equipment | pierce-the-night / reveal-the-unseen / see-through-death | nessuno | `Sense darkvision`/`see-invisibility`, `FlatModifier saving-throw` per valore | media |
| **Shawl of Seasons** | equipment | 4 stagioni | nessuno | `FlatModifier land-speed` per stagione | media |

Riferimento rapido per rigenerare: script `a.cjs` nello scratchpad (RollOption + `suboptions` array con `length ≥ 2` o `config`, senza `rulesSelections` nelle `rules`).

### 3.2 Talenti con "scelta" solo nel testo, senza ChoiceSet/GrantItem e senza gestione nostra
Metodo: talenti senza `ChoiceSet`/`GrantItem`/`RollOption+suboptions`, il cui testo contiene "you gain/choose/select/pick one … (feat|cantrip|spell|skill|language|…)", poi filtro sul riferimento in `src` (per nome, slug, `_id`; esclusa la tabella `featSupplementRules` perché si rigenera). 575 candidati, 38 con "feat" senza gestione. Dopo aver tolto le 26 "Advanced <X>" ora gestite da `ADVANCED_MULTICLASS_FEATS` (PR #81) e i falsi positivi di testo ("you can select this feat multiple times"), restano:

| Voce | File | Testo | Sospetto | Priorità |
|---|---|---|---|---|
| Signature Synergy | `feats/archetype/…/signature-synergy.json` (liv 14) | "You gain one evolution feat" | stesso schema delle Advanced, non nella lista | **alta** |
| Cascade Bearer's Flexibility | `feats/archetype/…` (liv 6) | "you gain a single spellshape feat" | scelta del talento non offerta | **alta** |
| Boundless Reprisals | `feats/class/fighter` (liv 20) | "gain a reaction … from a fighter feat" | scelta del talento che dà la reazione | media |
| Spell Trickster Dedication | archetype (liv 2) | "you gain a feat from this archetype, you either learn…" | scelta tradizione/trucco | media |
| Bestiary Scholar, Masterful Obfuscation | archetype (liv 10) | "choose one of the following skills / choose one skill" | scelta abilità solo nel testo | media |
| Consult the Spirits | `skill` (liv 7) | "selecting a different skill each time" | scelta abilità per ripetizione | media |
| Elemental Overlap | kineticist (liv 8) | "choosing a different impulse feat" | scelta impulso ripetibile | media |
| Holy Flower / Holy Bloom / Listener's Boon | archetype | "selecting a different domain each time" | scelta dominio ripetibile | media |
| Malleable Mental Forge | archetype (liv 8) | "choose any two weapon traits" | scelta tratti | media |
| Special Sentinel Technique | archetype (liv 4) | "decide a name for your technique" | testo libero | bassa |
| Future Spell Learning | archetype (liv 8) | "retrain one spell in it" | scelta incantesimo | bassa |

Voci di tipo "abilità alternativa se già addestrato" (nessun ChoiceSet, la regola dà solo la prima abilità), verificato su Bouncy Goblin: `rules` = `FlatModifier` + `ActiveEffectLike …acrobatics.rank`, niente fallback:
- Bouncy Goblin, Adroit Manipulation, Innocuous, Harmless Doll, Round Ears, Hellknight Preferment → media (la scelta serve solo se già addestrato).

Voci di tipo "scegli incantesimo/dominio/tradizione" senza riferimento nostro per nome (ricerca per nome in `src` vuota; possibile gestione generica da verificare in QA):
- Devout Magic (champion, liv 4; già D/M in `archetype-champion.md:14`), Blessing of the Sun Gods (liv 4; D/M in `archetype-bright-lion.md:12`), Greater Sun Blessing, Claim Cardinal Domains, Archdiabolic Usurpation, Liberty's Devotion, Advanced Seeker of Truths, Font of Life or Death, Awakened Jewel (cantrip occult a scelta), Perfect Ki Expert/Grandmaster/Exemplar, Messenger/Overburn (innate di ascendenza: `innateSpellSourcesAncestry.ts` li copre, quindi falsi positivi di testo) → **alta per i domini e Devout Magic** (bloccano la scelta dell'incantesimo), media gli altri.
- Spellcasting multiclasse (Basic *<Class>* Spellcasting, Dedication di incantatore): la scelta degli incantesimi è gestita da un sistema generico, falsi positivi; non elencati.

I falsi positivi sono tanti (575 candidati): per questo l'elenco sopra è già filtrato a mano sulle voci con "feat/domain/skill" nel testo e nessun riferimento. Un audit che lo faccia davvero va costruito sulle `description` pulite (vedi §4, controllo 1).

### 3.3 Dati derivati calcolati ma non mostrati (desktop / mobile)
Metodo: i 207 campi di `Character` (`src/types/character.ts`), contando per ciascuno le occorrenze come parola in `src/components/desktop` e in `src/components/mobile`.
- Risultato grezzo: 66 campi non compaiono in nessun componente (`classDCs`, `weaponProficiencies`, `activeMutagen`, `encumberedByBulk`, `qiSpellDamageType`, `spellcastingFromFeats`, `clericDomains`, `divineFontChoice`, `witchCauldron`…), ma la maggior parte è **letta tramite funzioni di utilità** (es. `sheetStats`, `getCharacterSize`) e quindi la ricerca testuale non basta. 
- L'elenco "desktop ma non mobile" (≈150 campi) è fuorviante: il mobile riusa i pannelli desktop (modali, `DetailModal`, `HPManageModal`), quindi l'assenza della parola in `components/mobile` non dice nulla.
- Conclusione verificata: **un controllo testuale sui campi non è utilizzabile** (rumore); serve un controllo sull'output a schermo (vedi §4, controllo 3).
- Voci sospette concrete, verificate sul codice:
  - **Taglia**: `getCharacterSize` in `recalcMovementSenses.ts`; desktop (TopBar) e mobile (chip) ora corretti in #81. Stesso schema potenzialmente su altre voci del TopBar desktop (velocità conditional, `senseDetails` conditional) → già presenti in mobile (`situationalSpeeds`, `situationalSenses`, `MobileCharacterSheet.tsx:222-229`).
  - Da verificare in QA su mobile: resistenze/debolezze/fast healing derivate (vivono in `DefensePanel`: raggiungibile da mobile?), `ancestrySize` (scelta della taglia) su mobile, `heritageChoices`, `backgroundChoices`, `weaknesses`, `immunities` (priorità media: dati derivati dall'audit "Batch 3" che erano stati mostrati solo in `DefensePanel`).
  - `encumberedByBulk` e `weaponProficiencies`/`classDCs`: nessuna lettura diretta nei componenti → controllare che l'effetto (penalità di ingombro, CD di classe) sia visibile (priorità bassa/media).

---

## 4. Controlli nuovi da aggiungere (in ordine di resa/costo)

Tutti sono report-only come gli audit attuali (nessuna asserzione rossa; scrivono JSON in `audit-out/`), tranne il 2 e il 5 che conviene siano test veri una volta azzerati i casi noti.

1. **Scelte nel testo senza ChoiceSet** (costo basso, resa alta).
   - Dove: nuovo `src/audit/textchoices.audit.test.ts` (o `scripts/audit-text-choices.mjs`, solo Node).
   - Input: `getFeats()` (con `rules` già fuse con `featSupplementRules`, quindi le Advanced ora gestite escono da sole) + `description` pulita da HTML/`@UUID`.
   - Regola: la descrizione contiene un'espressione di scelta: `you gain (one|a|an|a single) [<classe>|<tipo>] feat`, `choose|select|pick (one|a|two)`, `(or another skill)`, `selecting a different … each time`; e il talento (dopo la fusione) non ha `ChoiceSet`, `GrantItem`, `RollOption+suboptions`, né una voce in una tabella di gestione (`featSupplementRules`, `innateSpellSources`, `devotionSpellSources`, `ADVANCED_MULTICLASS_FEATS`, `parseFeatChoices(f).length > 0`).
   - Falsi positivi attesi: alti (575 candidati su ~3000 talenti nel mio script grezzo, circa 60 plausibili): "you can select this feat multiple times", scelte fatte al tavolo per azione (non al build), incantesimi a scelta gestiti da sistemi generici di archetipo (Basic Spellcasting). Mitigazione: whitelist per `slug` in un JSON (`docs/audit/overrides/textchoices.json`) con motivo, come per `overrides/` esistenti; filtrare per categoria (`archetype`, `class`, `ancestry`, `general`, `skill`) e ordinare per livello.
2. **Parità `suboptions` ↔ UI** (costo medio, resa alta).
   - Dove: nuovo `src/audit/suboptions.audit.test.ts`.
   - Input: tutte le sorgenti con `RollOption` che ha `suboptions` (array o `config`), esclusa la sola opzione singola (semplice interruttore).
   - Regola: per ogni talento/oggetto con ≥ 2 opzioni, o le regole citano `rulesSelections.<flag>` (selettore generico `listFeatDailyPicks`) oppure il `slug`/`_id` è in una tabella esplicita `SUBOPTION_HANDLERS` (un elenco nel codice che dichiara "questo talento ha UI propria"; da creare). Se manca: riga di report con numero di opzioni e se i valori compaiono nei predicati (`{option}:{valore}`) delle altre regole, il che distingue "la scelta cambia i numeri" (priorità media) da "solo testo".
   - Falsi positivi attesi: le 109 righe già coperte dal selettore generico non compaiono; restano le ~30 righe di §3.1, la metà gestita da moduli di classe (monk, rogue, swashbuckler, oracle): per questo serve la tabella `SUBOPTION_HANDLERS` (si riempie una volta). Dopo il fix, trasformare in test (nessuna riga non dichiarata).
3. **Parità dati derivati ↔ schermata, desktop e mobile** (costo medio-alto, resa media-alta).
   - Dove: test vitest/jsdom accanto a `MobileCharacterSheet.test.tsx` (già esiste) per mobile e `DesktopCharacterLayout`/`TopBar` per desktop.
   - Input: manifesto in `src/audit/derivedDisplay.manifest.ts`: elenco di `{etichetta, selettore o testo atteso, estrattore dal Character}` per le grandezze derivate (taglia, velocità e velocità situazionali, sensi e sensi situazionali, lingue, resistenze/debolezze/immunità/fast healing, CA, PF, salvezze, CD, ingombro, competenze). Fixture: i JSON QA già in `scripts/qa/fixtures/` (ne servono 3-4 con taglia non Media, resistenze, sensi, velocità di scavo/nuoto).
   - Regola: per ogni voce del manifesto e per ogni layout (desktop, mobile), con la fixture adatta, il testo atteso compare nel DOM (anche dentro un modale aperto con un click definito nel manifesto). Un dato calcolato senza riga nel manifesto non lo vede: per questo il manifesto si genera dai campi *scritti* da `recalc*` (`recalculate*`), con un test che segnala campi nuovi non classificati ("mostrato", "interno", "già in manifesto").
   - Falsi positivi: campi interni (cache, flag); la classificazione esplicita "interno" li elimina.
4. **Scansione dei "P/M uguali"** (costo molto basso, resa media).
   - Dove: aggiunta a `scripts/audit-class.mjs --index` (nuova sezione di `INDEX.md`).
   - Input: le note dei report per archetipo (campo "note" delle righe P/D).
   - Regola: raggruppare per frase normalizzata (`scelta del talento * (metà livello) non offerta`): se lo stesso schema compare in ≥ 3 file, emettere un unico "schema ricorrente" con elenco; quando un lotto chiude uno schema, `overrides` lo marca per gruppo, non per voce. Falsi positivi: nessuno rilevante.
5. **Completezza per sorgente**, `RollOption` è "A" solo se letta (costo basso).
   - Dove: `scripts/audit-class.mjs` `classify()`.
   - Regola: se la voce ha un `RollOption` con ≥ 2 `suboptions` (o `ChoiceSet`) e non esiste una gestione dichiarata, non è **A** ma **P** (priorità M). Equivale al controllo 2 per i report per classe. Falsi positivi: come il 2.
6. **Chiusura del perimetro**: estendere `audit-class` a talenti di ascendenza, generali, abilità, `miscellaneous`, `mythic`, retaggi, oggetti (costo medio, resa media). Dove: `scripts/audit-class.mjs` (nuovi `kind`). Oggi ci sono solo harness dinamici, con l'oracolo "prima opzione" di §2.3.1.
7. **Oracolo dei harness**: il harness dinamico, quando una scelta manca nei parser, dovrebbe segnalarlo (`parseFeatChoices(f).length === 0` e testo con una parola di scelta) invece di procedere con zero scelte. Costo basso, coincide con il controllo 1; non è un controllo separato.

---

## 5. Proposta di lotti di fix (3-4 punti per area di file)

Nessun lotto tocca le stesse aree degli altri. L'ordine è per priorità.

**Lotto A — scelta del talento concesso (area: `featSupplementRules.ts`, `featChoiceOptions.ts`, test)**
1. Signature Synergy (evolution feat, liv 14) e Cascade Bearer's Flexibility (spellshape, liv 6): aggiungere alla lista `ADVANCED_MULTICLASS_FEATS` (o equivalente) la scelta del talento concesso.
2. Boundless Reprisals (reazione di un talento di combattente, liv 20): scelta o promemoria.
3. Spell Trickster Dedication: scelta del trucco incantesimo.
4. Test accanto a `advancedMulticlassFeats.test.ts` per i nuovi.

**Lotto B — scelta di incantesimo/dominio per archetipi (area: `archetypeSpellFeats.ts`, `devotionSpellSources.ts`, `domainSpells*`)**
1. Devout Magic (champion): incantesimo devozionale a scelta.
2. Blessing of the Sun Gods / Greater Sun Blessing; Claim Cardinal Domains; Archdiabolic Usurpation; Liberty's Devotion; Advanced Seeker of Truths: dominio iniziale/avanzato scelto.
3. Awakened Jewel (cantrip), Perfect Ki Expert/Grandmaster/Exemplar: verificare e, se mancanti, aggiungere scelta.

**Lotto C — scelte di abilità/addestramento (area: `featChoiceParsing.ts`, `featProficiencies.ts`, `featSupplementRules.ts`)**
1. "Addestrato in X (o un'altra abilità se già addestrato)": Bouncy Goblin, Adroit Manipulation, Innocuous, Harmless Doll, Round Ears, Hellknight Preferment.
2. Scelta abilità: Bestiary Scholar, Masterful Obfuscation, Consult the Spirits (ripetibile).
3. Scelta ripetibile: Elemental Overlap, Holy Flower/Bloom, Listener's Boon, Malleable Mental Forge.

**Lotto D — `suboptions` con effetto numerico, talenti (area: `situationalToggles.ts`, `featDailyPicks.ts`, `SituationalEffectsPanel.tsx`)**
1. Estendere `listFeatDailyPicks` ai talenti senza `rulesSelections` (la condizione è `text.includes('rulesSelections.…')`) quando il valore compare nei predicati delle altre regole: Web Walker, Rearing Display, Do You Know Who I Am?, Discerning Strike, Death from Above, Golden Dragon's Bounty, Chronoskimmer Dedication, Attunement Shift.
2. Verificare le 10 opzioni di Unsheathing the Sword-Light e i 4 gradi di Lethal Finisher.

**Lotto E — oggetti con modalità (area: `itemRuleChoices.ts`, pannello equipaggiamento)**
1. Chimera's Claw (3 teste), Pharasmin Visor (3 modalità), Shawl of Seasons (4 stagioni): selettore di modalità con effetto numerico.
2. Cloak of Waves & Clouds, Mechanical Torch, Nosoi Charm: promemoria/interruttore.

**Lotto F — controlli nuovi (area: `src/audit/**`, `scripts/audit-class.mjs`, `docs/audit/overrides`; nessun file di `src/` oltre `src/audit`)**
1. Controllo 1 (scelte nel testo) con whitelist.
2. Controllo 2 (`suboptions`) con tabella `SUBOPTION_HANDLERS`.
3. Controllo 4 (schemi ricorrenti) nell'indice.
4. Controllo 3 (parità desktop/mobile) con manifesto e 3-4 fixture: va dopo gli altri, richiede più lavoro.

---

## 6. Cosa NON è verificato
- I riferimenti per nome in `src/` sono un'euristica: voci con "nessun codice" possono essere gestite da tabelle per `_id`/slug o da sistemi generici (spellcasting multiclasse, domini del chierico). I lotti A-C vanno verificati voce per voce prima di scrivere codice.
- Non ho aperto il browser: la parità mobile/desktop di resistenze, debolezze, scelta della taglia è un'ipotesi da QA (priorità media).
- Ho rilanciato (nello scratchpad, senza toccare `audit-out/` del repo) `general`, `situational` e `classfeats`: 3 file, 6 test passati; `situational`: 1472 regole con predicato, 183 toggle, 1160 modificatori opzionali, 129 non risolte. Non rilanciati: ancestry, archetype, class, equipment, sweep (lunghi); le conclusioni del §1 vengono dalla lettura del codice dei harness.
- I conteggi di §3 (talenti con testo di scelta) sono filtrati a mano dai 575 candidati dello script: l'elenco non è completo (le categorie "spell/other" contengono molto rumore non esaminato riga per riga).
