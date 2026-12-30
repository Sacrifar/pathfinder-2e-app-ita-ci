# Pathbuilder 2e "Custom" vs la nostra app

Esplorazione read-only (2026-11-11) di https://pathbuilder2e.com/app.html con il personaggio "The great Orm" (Fighter 15), menù hamburger > sezione *Custom*. Nulla è stato salvato o modificato: tutti i moduli chiusi con Cancel/Finished. Confronto con il repo alla stessa data.

**Limiti**: i moduli di creazione del Custom Pack e dei buff sono stati letti ma non compilati/accettati, quindi i loro *effetti* sono descritti da campi e opzioni, non provati. Le tre voci Custom Ability Increases / Custom Feat Choice / Custom Skill Increases sono invece state **provate sulla scheda** (l'utente ha autorizzato a modificare il personaggio, di cui ha il JSON salvato; **ATTENZIONE: le prove sono state salvate automaticamente da Pathbuilder** (ricaricando il personaggio compaiono ancora): Dex +2 a L1 in Custom Ability Increases e 1 incremento abilità extra a L1 in Custom Skill Increases. Vanno annullati riportando i due valori a +0 / 0, oppure ripristinando il JSON dell'utente.)

## 1. Come funziona Pathbuilder

### Menù Custom (4 voci)
| Voce | Cosa fa (verificato) |
|---|---|
| **Custom Pack** | Gestore dei contenuti homebrew, in 3 tab (sotto). Ogni elenco ha checkbox per voce, Copy/Edit/Delete, Add All/Remove All; in basso Export / Import / Remove Custom Pack. Un pack è esportabile e condivisibile. |
| **Custom Ability Increases** | Una casella per livello 1-20; spuntandola compaiono sei menù (Str, Dex, Con, Int, Wis, Cha) da +0 a +10. **Verificato**: il valore si somma direttamente al *modificatore* della caratteristica (Dex +4 → +6, Reflessi +26 → +28; Acrobazia +27 → +29), non al punteggio, quindi non rispetta il limite del +1 per boost né il tetto del punteggio. Nel livello compare la riga "Custom Ability Increase: Dex +2". Serve a correggere/simulare aumenti non previsti dalle regole (item, homebrew, punteggi tirati). |
| **Custom Feat Choice** | Aggiunge uno **slot talento extra**: tipo (General / Class / Ancestry) + livello 1-20 + Add; elenco con Remove. Nella colonna livelli compare uno slot "General Feat (Custom)" al livello scelto (nell'esempio L10: "General Feat (Custom): Robust Health"), da riempire come un talento normale. Manca il tipo Skill. |
| **Custom Skill Increases** | Per ogni livello 1-20 un menù "0..10 extra skill increases". **Verificato**: nel livello compare la riga "N Custom Skill Increase(s)" e un pulsante che apre il normale selettore abilità ("Remaining Skill Selections: 1", pulsanti T/E/M/L per ogni abilità e Lore): l'incremento extra si assegna come uno normale, nel rispetto dei rank consentiti dal livello. |

### Custom Pack > Character Options
Ogni modulo (tranne Background/Special) ha un selettore sistema **Pathbuilder / Both / Starbuilder** (il sito ha anche la variante Starfinder).
- **Backgrounds**: nome, tratti, storia, abilità Lore, scelta di 2 caratteristiche (limitata), abilità, talento di background (menù a tendina) + info extra del talento (es. assurance), fonte.
- **Feats**: vedi HANDOFF (azione, livello, volte selezionabile, tratti, descrizione HTML, Requirement Checks Feat/Proficiency/Ability/Special, **effetti** molto estesi). Help: il talento entra *automaticamente* nelle liste di classe/ascendenza in base ai tratti (es. tratto "Fighter" = talento da guerriero); Dedication = tratti Dedication+Archetype; Archetype feat = tratto Archetype + dedication come Requirement; Versatile Heritage e Mythic con convenzioni di tratti.
- **Heritages**: nome, tratti, descrizione, fonte, **Add Effect**. Il tratto di un'ascendenza ("Dwarf") include tutti i talenti di quell'ascendenza.
- **Spells**: nome, azione (nessuna/libera/reazione/1/2/3/1-3/1-2), livello (trucchetto..rango 10), liste (Arcane/Divine/Occult/Primal/**Focus**), tratti, Cast, Range, Target, Area, Duration, Saving Throw, pulsante **Generate Spell Description** (compone la descrizione dai campi), descrizione, fonte.
- **Specials**: nome, azione, livello, tratti, descrizione, fonte, **Custom Special Type** = "Unassigned" oppure *Custom Special Choice* di una sottoclasse: Alchemist Research Field, Barbarian Instinct, Bard Muse, Champion Cause, Cleric Doctrine, Druid Order, Gunslinger Way, Inventor Armor/Construct/Weapon Modification, Investigator Methodology, Magus Hybrid Study, Oracle Mystery, Ranger Edge, Rogue Racket, Sorcerer Bloodline, Swashbuckler Style, Witch Patron/Basic/Greater/Major Lesson, Mythic Calling, Wizard Thesis/Curriculum. Supportano **Add Effect**; gli effetti scattano al livello in cui la scelta viene fatta. (È il mattone usato anche da Classi e Eidolon.)
- **Ancestries**: nome, tratti, PF, velocità, taglia (Fine..Colossal), Ability Boost 1/2, Ability Flaw 1, Free Ability Boosts (0-2), lingue, abilità speciali, descrizione, fonte, Add Effect (con Add Special le abilità diventano voci separate nel pannello build).
- **Classes**: nome, PF, punti abilità, Key Ability 1/2, tratti, "Additional Feat Traits" (aggiunge tutti i talenti con quel tratto), rank iniziali di Percezione/TS/armi (semplici, marziali, avanzate, disarmato)/armature (leggera, media, pesante, senza armatura), livelli dei talenti di classe, delle abilità e degli incrementi, abilità addestrate fisse, **ha CD di classe?**, **è incantatore?** (slot per livello; 0 = bounded/bonus), descrizione, fonte, **Add Class Feature**, **Add Specials** (da custom specials assegnati a un livello). Anteprima a riquadri (KEY ABILITY, HIT POINTS, PERCEPTION, SAVING THROWS, SKILLS, ATTACKS, DEFENSES). Weapon Specialization si ottiene aggiungendo un class feature con quel nome.
- **Buffs**: nome, descrizione, effetti. Tipi di effetto disponibili (verificati dal menù): Proficiency Bonus, All Skills Bonus, Speed Bonus, AC Bonus, Weapon To Hit Bonus, Weapon Damage Bonus, HP Bonus, Add Temporary HP, Set Proficiency, Add Resistance, Add Size Change, Initiative Bonus, Ability Modifier Bonus, Add Max Dex Armor Cap, Add Spell Attack Bonus, Add Innate Spell, Add Focus Spell; ognuno con tipo bonus (status/circostanza/item/untyped) e valore. Il primo effetto di prova mostra: tipo effetto, tipo bonus, bersaglio (es. abilità), valore, Delete Effect.

### Custom Pack > Custom Items
- **Armor**: nome, livello oggetto 1-30, proficiency (leggera/media/pesante/senza armatura/barding), tratti, prezzo gp, ingombro, bonus CA, Dex Cap, penalità prova, penalità velocità, Str richiesta, descrizione, fonte, azione di attivazione + descrizione, **Add Effect**.
- **Shields**: nome, livello, tratti, prezzo, ingombro, bonus CA, Hardness, HP scudo, penalità velocità, descrizione, fonte, azione, Add Effect.
- **Weapons**: vedi HANDOFF (dado, tipo danno, gruppo, mani, range, reload, proficiency, ecc.).
- **Equipment**: nome, livello, tratti, prezzo, ingombro, Usage, descrizione, fonte, azione di attivazione, Add Effect. L'utente ne ha 6: Aeon Stone (Everlight), Dust of Appearance, Feather Token (Tree), Infiltrator's Elixir, Needle Darts, Wand of Breathe Fire.
- **Scrolls**: scegli rango + incantesimo dal catalogo → compone da solo nome ("Scroll of X"), tratti, descrizione; modificabili livello oggetto, prezzo, ingombro. Serve per pergamene non presenti nel catalogo (es. incantesimi di altri libri).

### Custom Pack > Custom Pets
- **Animal Companions**: nome, tratti, PF, taglia (+ "può essere più grande"), 6 caratteristiche, 2 attacchi (nome, dado, tipo), abilità addestrata, sensi, speciale (es. Mount), Support Ability, 5 velocità, azione avanzata (nome/azioni/descrizione), descrizione, fonte.
- **Specific Familiars**: nome, tratti, abilità familiare richieste, descrizione, fonte; Add Familiar Special, Add Awarded Ability.
- **Eidolons**: nome, tratti, tradizione, velocità, può essere Small, 2 abilità addestrate, sensi, descrizione, 3 abilità (Initial/Symbiosis/Transcendence, scelte da custom special "Unassigned"), 2 tipi (nome, 6 caratteristiche, bonus CA, Dex Cap).
- **Other Companions**: nome, tratti, livello minimo del personaggio, PF, taglia, 6 modificatori, rank iniziali (Fort/Ref/Will/Percezione/senza armatura/disarmato), 2 attacchi, sensi, speciale, 5 velocità, descrizione, fonte.

### Sulla scheda (non nel menù)
- **Add Custom Buff** (barra in alto): *non* crea nulla direttamente: apre l'elenco dei **buff custom salvati** (nell'esempio Arcane Cascade, Buff Bardo, "Couragious Anthem (+1 status att. Dmg. ST fear)"); selezionato uno si vede l'anteprima degli effetti (es. Attack +1 status, Damage +1 status, Spell Attack +1); **Accept** lo applica alla scheda, **Create/Edit/Delete** gestiscono la libreria. I buff sono quindi riutilizzabili tra personaggi/pack.
- **Options di ogni arma** (anche normale): rune potency/striking, caratteristica d'attacco, quantità, Attack Override (+1..+40), Damage Override, Material, Bulk override, Increase Dice, Large Weapon, Critical Specialization, Proficiency Override, nome custom, tratti aggiuntivi, e righe di **danno extra** (N × dado o bonus + tipo di danno).
- **"Special Unarmed Gorilla Slam"**: **non** è nel Custom Pack > Weapons (lì ci sono Claw, Claw Stance, Scythe Mentale, Talon Stance). Il pannello Options lo descrive come "A special attack awarded via a feat or special": è un attacco speciale concesso da un talento/special (con tratti Backswing, Forceful, Grapple, Nonlethal, Unarmed; 1d8 contundente; gruppo Brawling), non un'arma inventariata. Il nostro importatore (`pathbuilderImport.ts:734`) lo tratta già come "attacco senza mani inserito a mano in Pathbuilder", cioè non importabile: coerente col fatto che non sia un oggetto.

## 2. Confronto: cosa fa Pathbuilder / cosa abbiamo noi / gap

Legenda: ✅ già coperto · 🟡 parziale · ❌ manca.

| Area | Pathbuilder | Noi | Stato / gap |
|---|---|---|---|
| Oggetto custom (equipaggiamento) | Nome, livello, tratti, prezzo, ingombro, usage, descrizione, azione, effetti | `CustomItemModal` + `utils/customItems.ts`: nome, categoria (equip./consumabile/tesoro/contenitore), rarità, livello, prezzo, ingombro, tratti, usage, descrizione, investibile, **attivazioni** strutturate (azioni, trigger, requisiti, frequenza con usi e reset), **modificatori** (bonus/penalità, resistenza, debolezza, senso, velocità), **incantesimi concessi** | ✅ Copre e supera Pathbuilder. Piccolo gap: effetti oltre ai 5 tipi (es. HP/PF temp, CA/Dex cap, iniziativa è già selettore) |
| Oggetti custom per importazione | Import di Needle Darts ecc. come custom | `CUSTOM_ITEMS` nell'importatore + `src/data/custom-items/equipment` (Bandolier, Shield Bash) | 🟡 Funziona per un elenco fisso: nessun meccanismo generico per oggetti sconosciuti (restano ignorati con avviso) |
| Arma custom | Modulo completo (dado, tipo, gruppo, mani, range, reload, tratti, prezzo, ingombro, proficiency) | Nessuna creazione di arma da zero. `WeaponCustomization` (nome, tratti extra, dado aumentato, danno extra, override proficiency/attacco/danno, itemLevel "arma custom") personalizza armi esistenti | ❌ Manca "Crea arma personalizzata"; ✅ parte Options (coperta e allineata a Pathbuilder) |
| Armatura / scudo custom | Moduli con CA, Dex Cap, penalità, Hardness, HP, effetti | Solo `ArmorCustomization`/`ShieldCustomization` (nome, bonus CA, ingombro, hardness/HP override) su oggetti esistenti | ❌ Manca creazione da zero (armatura/scudo con proficiency, Dex cap, penalità, forza richiesta) |
| Pergamene custom | Scelta incantesimo+rango → pergamena | Pergamene da catalogo ufficiale; incantesimi concessi da oggetti custom | 🟡 Manca "crea pergamena da qualsiasi incantesimo" se assente dal catalogo (da verificare quante mancano davvero) |
| Buff / effetti attivabili | Libreria di buff custom riutilizzabili (anteprima, Accept) con effetti ricchi (CA, TS, abilità, velocità, PF temp, Dex cap, resistenze, ecc.) | `BuffBrowser` tab "Custom": nome, bonus, tipo, selettore (CA, TS, percezione, iniziativa, attacco, danno, velocità, all-saves, impulse-attack, skill-*), durata, fonte, condizione, resistenza; **Libreria Effetti** (`effectLibrary.ts`, effetti Foundry curati) | 🟡 Abbiamo l'ottima libreria ufficiale, ma i buff custom sono monouso: **non si salvano per riusarli** (ogni volta da ricompilare). Gap: libreria personale di buff + selettori mancanti (PF temp, Dex cap, danni extra) |
| Talento custom | Modulo ricchissimo con requisiti ed effetti | Nessun talento homebrew | ❌ Gap grande, fa da base a heritage/special/classi |
| Slot talento extra (Custom Feat Choice) | Slot General/Class/Ancestry a livello scelto | Nessuno slot extra manuale (esiste solo "Talento libero" da regole) | ❌ Gap, semplice: aggiunge uno slot al piano livelli |
| Incrementi abilità extra (Custom Skill Increases) | 0-10 per livello, assegnati col selettore abilità normale | Nessuno | ❌ Gap semplice |
| Modificatori caratteristica manuali (Custom Ability Increases) | +0..+10 per caratteristica e livello, somma diretta al modificatore | Nessuno (boost solo da regole) | ❌ Gap semplice; decidere se come modificatore diretto (come PB) o come boost al punteggio (più coerente con le regole) |
| Retroscena / Ascendenza / Heritage / Classe custom | Moduli con scelte, effetti e class feature | Nessuno | ❌ Gap grande (classi: il più oneroso) |
| Special (sottoclasse custom) | Scelte di sottoclasse + effetti | Nessuno | ❌ Gap grande, mattone per classi/eidolon |
| Incantesimi custom | Modulo + liste tradizioni + auto-descrizione | Nessuno | ❌ Gap medio |
| Pet custom (animale, famiglio, eidolon, altri) | 4 moduli | Pet da dati ufficiali (`src/data/pets.ts`), senza creazione | ❌ Gap medio-grande |
| Custom Pack (export/import/condivisione) | Esporta/importa pack di tutti i contenuti | Export/import JSON del **personaggio** (`characterExport.ts`), Drive e Firebase sync; i custom item viaggiano dentro il personaggio | 🟡 Manca un pack condivisibile (libreria di contenuti separata dal personaggio) |
| Attacco "Special Unarmed …" | Concesso da talento/special | Importer: non importato, con avviso | 🟡 Da gestire solo se si implementano i talenti/special custom |
| Bonus manuali su arma | Attack/Damage override, danno extra | `bonusAttack`, `bonusDamage`, `extraDamage`, `increaseDiceSteps`, ecc. | ✅ |
| Bonus personalizzato (sheet) | Add Custom Buff | Pulsante "Aggiungi bonus" (`actions.addCustomBuff`) + situational effects | 🟡 vedi riga buff |

## 3. Proposta di implementazione (ordine consigliato)

1. **Libreria personale di buff** (costo basso, valore alto, usato davvero dall'utente: 3 buff salvati): salvare un buff custom come modello riutilizzabile, scegliere/applicare da elenco con anteprima, modificare/eliminare. Estendere i selettori (PF temp, Dex cap armatura, taglia, set proficiency, bonus attacco incantesimi).
2. **Slot extra: Custom Feat Choice + Skill Increases + Ability Increases** (costo basso/medio): dati sul `Character` (es. `extraFeatSlots`, `extraSkillIncreases` per livello, `extraAbilityBoosts`), mostrati nel piano livelli con etichetta "(Custom)"; rispettano l'invariante builder (mai cancellare per livello). Sblocca anche import più fedele di personaggi Pathbuilder (l'Orm ha uno slot "General Feat (Custom)" al L10).
3. **Crea arma personalizzata** (medio): riusa `WeaponCustomization` e `CustomItemModal`; campi dado, tipo danno, gruppo, mani, range/reload, proficiency, tratti, prezzo, ingombro.
4. **Crea armatura e scudo personalizzati** (medio): bonus CA, Dex cap, penalità, forza, hardness/HP, proficiency; effetti via lo stesso editor di `CustomItemModal`.
5. **Pergamena personalizzata da qualsiasi incantesimo** (basso; prima verificare quali pergamene mancano al catalogo).
6. **Talento custom con effetti** (alto): è il pezzo che abilita il resto; partire da un sottoinsieme (bonus/penalità tipizzati, velocità, resistenze, PF, proficiency, spell attack) riusando `FlatModifier`/formule esistenti.
7. **Pack condivisibile** (medio): esportare/importare la libreria (buff, oggetti, armi, talenti) indipendentemente dal personaggio.
8. **Rimandare**: incantesimi, retroscena, heritage, ascendenze, special, classi e pet custom (molto costosi, pochi utenti; farli dopo il talento custom, che ne è la base).

Da decidere con l'utente: quali di questi servono davvero (oggi ha 6 oggetti, 3 buff, 4 armi e un attacco speciale custom, nessun talento/classe homebrew).
