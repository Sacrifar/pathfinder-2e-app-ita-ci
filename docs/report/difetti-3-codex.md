# Scelte dei talenti e Hindering

## Esito

Correttivo 3b su `claude/codex-g3`, base `da4d69bdb`. Le sezioni sotto «Gruppo 3 originale» documentano il lotto precedente.

### 1. Risposte doppie

Il rifiuto dell’intera selezione contraddiceva «Choose up to two» (Spell Trickster Dedication, Grand Bazaar p. 122). `featSelection` conserva la risposta già data se si modifica solo l’altra. A parità di risposte simultanee o salvate, `featChoiceMigration` conserva la prima in ordine di casella, svuota gli alias della seconda e riapplica le concessioni. La verifica aggiuntiva sul ricalcolo diretto ha trovato un percorso che saltava la sola correzione in apertura. Ora passano entrambi, anche con due copie salvate e dopo due riaperture.

### 2 e 3. Incantesimi

La casella controllava la tabella delle modifiche, il posto lasciava passare i nomi singoli con avviso. Adesso entrambi usano `checkSpellcastingPrereq` e gli alias Remaster. Per le classi preparate `getPreparationSource` distingue libro, famiglio o grimorio dalla lista comune della tradizione. Conta il rango disponibile al livello del posto, indipendentemente dagli slot riempiti oggi (Player Core pp. 110–111, 123–124, 193–194). La progressione della classe evita che uno slot del 5° faccia passare Fireball al 4°. Le altre fonti restano indipendenti. Il primo confronto ha scoperto che il parser generico spezzava «ability to cast heal and harm» verificando solo Heal. Twist Healing conserva l'avviso precedente.

Confronto temporaneo di `checkPrerequisites(...).met` prima e dopo sui 6.486 talenti caricati, 84.318 coppie. PG di 20° inizializzati e ricalcolati, senza aggiunte manuali al libro o repertorio. Per isolare il requisito, tutti con Spell Trickster Dedication, Corpse Tender Dedication, Uzunjati Storytelling, Halcyon Speaker Dedication, Religione e Natura esperte. **32 talenti, 302 sì → no e 15 no → sì**. A = Animista, C = Chierico, D = Druido, M = Magus. Gli altri sono Bardo, Guerriero, Necromante, Oracolo, Psichico, Stregone, Convocatore, Fattucchiere e Mago.

| Talenti | Requisito controllato nei dati | Verdetto sui PG |
|---|---|---|
| Agile Hand, Forceful Push | Mage Hand → Telekinetic Hand | Da tutti a nessuno |
| Animate Net, Confounding Image, Disk Rider, Uneasy Rest, Toppling Tentacles | Animate Rope, Mirror Image, Floating Disk → Carryall, Sleep, Black Tentacles | Da tutti a nessuno |
| Shining Arms, Wild Lights, Tracing Sigil | Light, Dancing Lights → Light, Sigil | Da tutti ad A C D |
| Barrier Shield, Cautious Word, Command Corpse, Summon Ensemble | Shield per i primi due, Harm, Summon Instrument | Da tutti ad A C |
| Siphoning Touch, Steal Vitality | Vampiric Touch → Vampiric Feast, Vampiric Feast | Da tutti ad A C |
| Necrologist Dedication | Summon Undead e slot | Da tutti tranne il Guerriero ad A C |
| Drenching Mist, Obscured Terrain, Volatile Grease | Obscuring Mist → Mist per i primi due, Grease | Da tutti a D |
| Lingering Flames, Scattered Fire, Smoldering Explosion | Fireball | Da tutti a D |
| Surrounding Flames, Directed Poison | Wall of Fire, Cloudkill → Toxic Cloud | Da tutti a D |
| Shory Aerialist | Shory Aeromancer oppure Fly, anche da Studious Spells del Magus | Da tutti ad A C D M |
| Reanimator Dedication | Animate Dead → Summon Undead con slot | Da nessuno ad A C |
| Unyielding Disguise | Humanoid Form oppure Illusory Disguise | Da nessuno a D per Humanoid Form |
| Hallowed Necromancer Dedication | Necromanzia, già letta come vitalità o vuoto, per esempio Stabilize | Al Necromante si aggiungono A C D |
| Slip Into Shadow, Speak for the Gravelands, Malleable Form | Oscurità (Darkness), vitalità (Stabilize), metamorfosi (Tiny Wings o Animal Form) | Da nessuno ad A C D |

### 4. Velocità delle forme

`battleFormView` restituiva le Velocità della forma senza penalità. «Ignore your armor's check penalty and Speed reduction» (Animal Form) lascia attivo il tratto separato (Treasure Vault Remastered p. 8, metamorfosi in Player Core pp. 300–301). Ora si sottraggono 5 piedi dopo i bonus, minimo 5. Con la Lamellar Breastplate la testata del Druido umano di 5° passa da 15 a 20 piedi e l'orso da 30 a 25 rispetto all'orso senza armatura. Coincide la penalità, le basi sono diverse. `BattleFormTab` usa le stesse regole anche per «fly 40 feet (when rotor is active)» del Monolith Mantle. Nessun CSS nuovo.

Altri lettori controllati: `getFeatPlanChoices`, `checkSlotFeatPrerequisites`, `characterAtLevel`, `grantOwnership`, `prepareStoredCharacter`, `spellOffers`, `getEffectiveArmorPenalties`, `recalculateSpeed`, `TopBar`, `MobileProfileStats`, `BattleFormTab`. Vapor Form e Body of Air mantengono la soppressione dell'armatura.

### Test visti rossi prima del fix 3b

- `grantedFeatChoiceLotA.test.ts` › «keeps the first», «keeps the previously answered», «repairs duplicate» davano due `null` e una casella doppia. Rosso anche il ricalcolo aggiunto al terzo caso. Nel giro di critica «clears only the edited box» ha trovato che un menu del piano già aperto lasciava Tracing Sigil al posto del doppione scartato. Ora `setFeatPlanChoice` svuota la casella modificata e toglie la concessione precedente, conservando Agile Hand nell'altra.
- Nello stesso file «checks one named spell» accettava Shining Arms senza Light e «offers the class list» dava zero opzioni al Chierico. In `prereqSpellWeapon.test.ts` «checks named spells outside» accettava Cautious Word senza Shield e «checks list and book» accettava Fireball al 4°. Dopo le correzioni 35/35 nei due file.

- `battleFormView.test.ts` › «sottrae solo i 5 piedi» (30 anziché 25), «riduce tutte le Velocità» (drago, serpente e minimo con valori sintetici). `BattleFormTab.lithicCarapace.dom.test.tsx` › «mostra Ingombrante» mostrava 9 m e volo 12 m. Ora 7,5 m e 10,5 m e una voce «Ingombrante -1,5 m». 49/49.

### Verifiche 3b

- Audit `archetype-testmatrix.audit.test.ts` con un fork, 12/12 in 172 s. Nessun `NOT_ADDED`, nessuna modifica all'audit o alle eccezioni.
- Vitest con massimo due fork su prerequisiti, scelte, archetipi, forme, armature, Velocità e fixture. 176 file, 6.353 superati, 32 saltati dagli `skipIf` delle fixture. Dopo il caso aggiunto sul menu già aperto, 33 file pertinenti ripetuti, 556/556.
- Un fork alla volta, `eccezioni.test.ts` 170/170, `offerta.cert.test.ts` 10/10 escludendo il giro sui PG e la scansione integrale del catalogo.
- `offerta.cert.test.ts` con `CERT_PARTI=999`, `CERT_PARTE=40`, filtro «di ogni posto». Solo `bard-04`, 29 posti e 12 sottocaselle, zero errori.
- `npx.cmd tsc -b`, `npx.cmd eslint` sugli 11 file TS/TSX e `git diff --check` puliti. In PowerShell ho usato `npx.cmd` perché la policy blocca lo script `npx.ps1`.

### Non verificato nel correttivo

Nessun browser reale, suite completa, guardie, altri audit, giro completo del banco o CI. `check:delegato` usa tre fork, quindi ho eseguito separatamente i controlli richiesti. Il confronto dei verdetti usa un PG per classe e lascia fuori le combinazioni di specializzazioni e di classi multiple. Nessun commit o push.

Candidato strumento: ripetere il confronto dei verdetti su tutte le classi quando cambia il parser dei prerequisiti. Ha intercettato il controllo parziale di Twist Healing.

## Gruppo 3 originale (storico, prima del correttivo)

Cinque correzioni su `claude/codex-g3`, senza commit. Il registro scende da 34 a 27 voci, tolte le cinque `k6-*` e le due `k7-hindering-lamellar-*`.

## File e comportamento

- **Signature Synergy** (Secrets of Magic pp. 77–78). «Your summoner level is equal to your character level - 4.» La lista di UUID ignorava il livello. Il supplemento dichiara lo scarto e `featChoiceOptions` legge il livello del talento dai dati. Vale il posto come per Advanced Kata e Elemental Overlap. Ai posti 14, 16 e 20 ci sono rispettivamente 2, 3 e 4 opzioni. Nessun'altra lista con quel limite nei dati.
- **Through the Gate** (Rage of Elements p. 57). «Your options include impulse feats for your kinetic element». `featChoiceParsing` perdeva la negazione nell'OR e `featChoiceOptions` non risolveva i cancelli. Ora legge la Dedizione al livello del posto. Senza elemento rimangono i talenti senza impulso, fermi gli altri prerequisiti (Base Kinesis per Extended Kinesis). Solo questo filtro usa i due riferimenti. Restano invariati Natural Ambition, Cultural Adaptability, Ancestral Paragon ed Elemental Overlap. Traditional Resistances usa una regola diversa. Advanced Element Control ha una frase analoga ma manca il filtro nel supplemento, causa distinta.
- **Spell Trickster Dedication** (Grand Bazaar p. 122). «Choose up to two … You gain those feats, ignoring their level prerequisite.» Due controlli del livello escludevano tutti e sette i talenti. Il piano deroga solo al livello, incrocia gli incantesimi lanciabili di `prereqValidator` con `SPELL_MODIFICATIONS` (anche Mage Hand → Telekinetic Hand e Dancing Lights → Light). Le concessioni hanno già il livello del posto. Entrambe facoltative e distinte in entrambi gli ordini. «The two feats you gain from taking the dedication don't count toward this total.» Escluse dal conteggio in `archetypeDedication`. Nessun altro caso di questa deroga doppia.
- **Advanced Death Dealing** (Impossible Magic p. 89). «You gain one necromancer feat … half your character level.» Il filtro speciale cercava nell'archetipo. Ora usa il generatore degli altri Advanced con tratto necromancer, stesso flag e metà del posto arrotondata per difetto. Nessun altro Advanced con quel filtro.
- **Hindering** (Treasure Vault Remastered p. 8). «You take a –5 penalty to all your Speeds … separate from and in addition to the armor's Speed penalty». `armorPenalties` mantiene distinto il tratto, `recalcMovementSenses` lo applica una volta dopo le formule, minimo 5, anche alle velocità condizionali. Il test copre ogni armatura col tratto, Lamellar Breastplate, Bastion Plate, Highhelm Stronghold Plate, Bastion of the Inheritor e Immortal Bastion. Glue Bullet contiene solo la parola nel testo.

Altri lettori controllati: `featPlanChoicePreview`, `featPlanCache`, `featChoiceDisplay`, `grantOwnership`, `spellModifications`, `DesktopCharacterLayout` → `TopBar`, `MobileProfileStats` (anche nella nuova scheda), `PhoneVitals` (terra), `printSheet` → `PrintSheet`, `statBlock` (terra). Le scelte pregresse fuori filtro restano visibili e possono continuare a dare effetti. Nessuna riscrittura dei salvataggi.

## Test visti rossi prima del fix

- `grantedFeatChoiceLotA.test.ts` › Signature Synergy limits…, Through the Gate offers…, Spell Trickster checks…, allows B first…, neither slot…, grants do not unlock… . Il secondo giro ha scoperto il salvataggio doppio da una finestra già aperta e il conteggio delle concessioni.
- `advancedMulticlassFeats.test.ts` › Advanced Death Dealing offers… e the choice prompt is localized… . Aggiornate le vecchie aspettative su archetipo, quattro evoluzioni al 14° e prima scelta obbligatoria secondo le descrizioni.
- `recalcMovementSenses.test.ts` › Hindering stacks…, Hindering survives… e `TopBarSituationalSpeeds.test.tsx` › Hindering is a separate speed detail… .
- `PlanChoiceModal.test.tsx` › can clear… e `grantedFeatChoiceLotA.test.ts` › can return… e rejects duplicate… . Aggiunto «Svuota» per le concessioni facoltative già compilate. Ora svuotare A conserva B anche su schede con sole risposte posizionali. `featSelection` rifiuta anche un invio doppio simultaneo con slug e ID.

## Comandi eseguiti

- Vitest mirato, massimo due fork, 154 file in due gruppi (129 + 25). 5.910 superati (5.566 + 344), 32 saltati dagli `skipIf` esistenti di `qaFixtures.test.ts` su aumenti e PF.
- Un fork alla volta. Registro 170/170. Senza giro sui PG, offerta 10/10 e oggetti 29/29. Tolto anche il filtro dei rilievi noti nelle prove sintetiche K7. La prova K6 del catalogo, rossa con entrambe le caselle vuote dal 2° al 20° sul PG senza magie, prepara nel solo `offerta.cert.test.ts` un Mago con Telekinetic Hand per questa Dedizione. Intercetta la scelta della classe, lascia intatti offerta e confronti. Nessun cambiamento a `offerta.ts`.
- `CERT_PARTI=999`, `CERT_PARTE=2`, solo `rogue-03`. Oggetti 80 armature, 80 armi, 24 confronti ciascuno su nuoto e scalata. Offerta 40 posti, 17 sottocaselle. Entrambi senza scarti.
- `npx tsc -b` e `git diff --check` puliti. ESLint sui 24 file TS/TSX, zero errori e tre avvisi preesistenti (due `any` di Surki, Fast Refresh in DesktopCharacterLayout).

## Checklist

1. Sì, rossi elencati sopra.
2. Sì, riuso delle etichette EN/IT e di `feats.clear`.
3. Sì, «Ingombrante -1,5 m» e domanda del Necromante.
4. Sì, slug e ID anche nella stessa coppia.
5. Sì, livello del posto, discesa e risalita.
6. Non applicabile al pannello situazionale.
7. Sì, nessun valore derivato in inventario.
8. Sì, desktop e telefono leggono i valori comuni. Controllo visivo da fare.
9. Sì, il volo derivato perde 5 una volta sola.
10. Sì, conteggi dai test.
11. Sì, manuali e descrizioni sopra.
12. Sì, provati B prima di A, finestra aperta, risposte vecchie e rimozione.
13. Sì, cinque armature individuate dal tratto, tutte nel test.
14. Sì, test pertinenti e contratti richiesti.
15. Sì, lettori elencati sopra.
16. Sì, controllati doppioni e salvataggi.

## Da ricontrollare nel browser

A 1440 e 375 px, dalla scheda aperta in italiano.

- `H-guerriero-signature-synergy-L16.json`, piano del 14°, aprire l'evoluzione. Solo Forma Scavatrice e Stazza Massiccia.
- `Q30-mago-archetipi-incantesimi-L10.json`, piano del 2°, Dedizione del Truffatore Magico, scegliere Spinta Potente nella seconda casella. Riaprire e premere Svuota. La prima resta libera e la Dedizione rimane.
- `H-guerriero-signature-synergy-L16.json`, Equipaggiamento, aggiungere e indossare Corazza a Lamelle. Controllare «Ingombrante -1,5 m» in testata e sul telefono nel profilo. Togliendo la corazza la voce sparisce. La distanza stampata deve coincidere con quella della scheda.

## Non verificato

Nessun browser, suite completa, audit, giro intero, CI o test:guardie (escluso dal brief). Niente `check:delegato` perché lo script imposta tre fork. Verifiche mirate, tipi, lint e fixture eseguiti separatamente. Il banco ha provato i quattro talenti del catalogo, senza scansione completa. Add Element richiede Advanced Element Control, che richiede già Through the Gate. Nessuna estensione al secondo elemento successivo.

## Decisioni richieste

Nessuna. Per un eventuale seguito, verificare separatamente il filtro di Advanced Element Control.
