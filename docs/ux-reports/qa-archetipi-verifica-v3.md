# QA browser: verifica stringhe archetipi (v3)

Data: 2026-11-08. Branch `integrazione/fix-classi` con le modifiche E2+E3 non committate. Dev server Vite su porta 5203, un solo Chromium (Playwright, cache 1228), desktop 1366x768, IT poi EN (cambio lingua reale via `pf2e-language`). Solo report: nessuna modifica al repo oltre a questo file.

## Esito
Nessun errore console e nessuna chiave grezza nei 22 personaggi controllati (`pageerror`/`console.error` = 0, nessun `{item|…}`, `{actor|…}`, `{Item|Name}`, `flags.system…`, `undefined`, `NaN`, `[object`). Le correzioni di E3 su Spellmaster, Vindicator, War Mage, Warrior of Legend e Dragon Disciple reggono. Restano **0 HIGH, 3 MEDIUM, 9 LOW**.

## Metodo
- Personaggi creati nel browser con le funzioni dell'app (`parseFeatChoices`, `calculateDedicationAdditionalChoices`, `applyFeatSelection`, `recalculateCharacter`; prima opzione per ogni scelta), Dedizione più tutti i talenti dell'override, livello tra 8 e 18. Classe Guerriero (Chierico con divinità per Vindicator, Mago per Spellmaster e Spell Trickster). Warrior of Legend con `fighterWarriorOfLegend=slashing` a livello 14.
- Archetipi: spellmaster, vindicator, warrior-of-legend, eldritch-researcher (anche con Scholarly Defense, non presente nell'override), dragon-disciple (Claws of the Dragon), war-mage (Secrets of Steel), werecreature, red-mantis-assassin, gelid-shard, ghost (Klingegeist), celebrity (Primadonna), swashbuckler, student-of-perfection, più spell-trickster, winged-warrior, sixth-pillar, spirit-warrior, verduran-shadow, wrestler, zephyr-guard, undead-slayer, living-vessel.
- Per ogni personaggio, in IT ed EN: pannello Effetti situazionali (aperto), tab Difesa, Talenti, Azioni, Armi, Risorse, Dettagli, riepilogo del piano (colonna sinistra). I toggle sono stati cliccati davvero e il valore confrontato prima/dopo nella scheda.
- Controllo del piano e della scelta Eldritch Researcher con click reali nella UI (modale della scelta).

## Cose che erano grezze e ora sono OK
| Voce | Esito | Dettaglio |
|---|---|---|
| Spellmaster, Resilienza (`{item|flags…rulesSelections…}`) | OK | "(Resilienza del Maestro di Incantesimi: Arcano)" IT, "(Spellmaster's Resilience: Arcane)" EN |
| Vindicator (`{actor|deity.system.slug}`) | OK | "Bersaglio marcato: Preda cacciata, Il bersaglio venera la tua divinità"; "Interrogare" +2 Intimidire |
| War Mage / Secrets of Steel (`{actor|flags…bespellStrikesDamage}`) | OK | "Danno extra +1d8 (tipo di danno variabile)" e, con il toggle attivo, il tick "+1d8 Segreti dell'Acciaio [Solo sul colpo critico] (Arma sotto Colpi Incantati)" |
| Warrior of Legend, Only My Doom (`{Item|Name}`) | OK | Difesa: "Danni delle armi diversi da Tagliente 7 situazionale" a L14 (floor(14/2)=7), più "Debolezza Tagliente 7". In EN "Weapon Damage Other Than Slashing 7". Toggle "Condannato": "+ valore di Condannato" diventa "+1" |
| Student of Perfection ("Damage From Fire Effects") | OK in IT | "Danni da effetti fuoco 9" (livello 18/2) |
| Dragon Disciple, `flags.system.dragonBloodline.damageType` | OK | Nessuna chiave grezza; "Artigli del drago attivi: Resistenza 20" (vedi L-5) |
| Atomi `self:size`/origine/bersaglio (Spirit Warrior, Kaiju Defense Oath) | OK | "Origine: pericolo, Tratto origine: Kaiju" e "Tratto bersaglio: Bestia/Fata/Kami" localizzati |
| Stringhe prima grezze: Spell Trickster, Sixth Pillar, Verduran Shadow, Zephyr Guard, Wrestler | OK | "Mano Agile", "Attacco con incantesimo", "Danni in mischia", "Prove / Prove di abilità", "Danni degli attacchi senz'armi" |
| Klingegeist, Primadonna | OK | IT "Spettro della Lama", "Primadonna" nel tab Talenti; EN invariati |
| Gelid Shard (senza Dedizione) | OK | Talenti e immunità "Immune: Gelo (Apoteosi Gelida)", toggle del talento presente |

## I toggle situazionali applicano l'effetto (valori letti nella scheda)
| Archetipo | Toggle | Prima → dopo |
|---|---|---|
| Dragon Disciple | Nube Deviante / Deflecting Cloud | CA 36 → 40 (IT ed EN) |
| Gelid Shard | Abbraccio dell'Inverno | tiro salvezza +24 → +25 |
| Swashbuckler | Panache | Velocità 30 ft → 35 ft (+5 base, +10 con Panache: coerente col testo) |
| Vindicator | Interrogare | compare il bonus +2 (Intimidire) nella scheda; valore assoluto di Intimidire non letto |
| Werecreature | Forma animale | Taglia Medio → Grande, velocità 25 ft + volo 25 ft, Fiuto 60 ft, Visione in penombra |
| Werecreature | Forma ibrida | volo 15 ft, Fiuto 60 ft, attacco Zanne +23/+18/+13 1d8+7 |
| War Mage | Colpi Incantati | compare "+1d8" tra i modificatori delle armi |
| Red Mantis Assassin | Attacco di Preghiera | compare "+2d6 Attacco di Preghiera (Arma: Sciabola a Denti di Sega)" |
| Warrior of Legend | Condannato | valore di Condannato +1 |

## Bug

### MEDIUM
**M-1. Tab Talenti: scelte mostrate come valore grezzo non localizzato (IT ed EN).**
Riga del talento con scelta, tra parentesi. Riprodotto con click reali nella UI (EN): Eldritch Researcher Dedication, scelta "Occultism" nel modale del piano → il tab Talenti mostra `({"name":"occultism","value":"occultism"})` e `character.feats[].choices` contiene la stringa JSON `{"name":"occultism","value":"occultism"}` (l'effetto è applicato: Occultismo a Esperto). Altri valori grezzi minuscoli, EN anche in IT: `(arcane)` (Spellmaster's Resilience, Mesmerizing Gaze di Celebrity), `(bludgeoning)` (Dragon Disciple), `(werebat)`, `(underbrush)` (Verduran Shadow), `(fire, acrobatics)` (Student of Perfection), `(battledancer, acrobatics)` (Swashbuckler), `(1, unholy)` (Red Mantis). Atteso: etichetta dell'opzione localizzata (es. "(Occultismo)", "(arcano)"). Passi: scheda → tab Talenti → riga con scelta.

**M-2. Piano: etichette delle scelte non localizzate o grezze.**
- Dragon Disciple Dedication, "Tipo di drago": la prima opzione si chiama "bludgeoning" (dovrebbe essere Adamantine), in IT ed EN; l'opzione Barrage non è presente. La voce del piano mostra "bludgeoning". Passi: piano → livello 2 → "Dedizione del Discepolo del Drago — Tipo di drago". Il testo di descrizione nel modale resta in inglese anche in IT.
- Eldritch Researcher Dedication: opzioni "Arcana" e "Occultism" in IT (le abilità IT sono Arcano e Occultismo).
- Spellmaster's Resilience: la scelta è "Trait Arcane" in IT ed EN.

**M-3. Werecreature: Forma animale e Forma ibrida si attivano insieme.**
Clic su "Forma animale" e poi su "Forma ibrida": entrambe restano ATTIVO (con Crescita Terribile e "Individuare un travestimento" accesi in automatico). Le due forme sono mutuamente esclusive nelle regole. Passi: Werecreature con Dedizione, pannello Effetti situazionali, attiva le due forme una dopo l'altra. In IT ed EN.

### LOW
- **L-1. Nomi dei toggle ricavati dallo slug (non tradotti, senza apostrofo, IT ed EN):** "Winters Embrace" (Gelid Shard), "Slayers Strike" (Undead Slayer), "Vessels Form" (Living Vessel), "Winged Warrior Dedication Fly Bonus" (Winged Warrior). In IT dovrebbero essere localizzati ("Abbraccio dell'Inverno", ecc.).
- **L-2. EN rimasto in IT:** "Taglia: Large" (Werecreature, Living Vessel); "Resistenza Slashing 8 (Pelle Cicatrizzata)" nel pannello situazionale mentre la Difesa dice "Tagliente 8 (eccetto Argento)"; "Il tipo di danno diventa Spirit" (Spirit Warrior, due righe); resistenza "Arcane 5" (Spellmaster's Resilience); fonte della debolezza "Warrior of Legend" (Debolezza Tagliente 7); "Warfare Lore" (War Mage, bonus +2); "ghost touch" nella resistenza del Fantasma; "Upipoltero" per Werebat nel piano (traduzione dubbia).
- **L-3. IT rimasto in EN:** Undead Slayer in EN mostra "Extra damage +2d(arma) Vitality" invece di "(weapon)".
- **L-4. Maiuscole e grammatica nei tipi di resistenza:** "Danni Fisico Da Aberrazione / Melma 4 situazionale" (Scholarly Defense: "Fisico" al singolare e Title Case; EN "Physical Damage From Aberration / Ooze"; manca "attacchi in mischia" del testo), "Danni Da Effetti Fuoco", "Tutti I Danni", "Danni Delle Armi Diversi Da Tagliente". Valore di Scholarly Defense corretto: 4 a L14 (max(1,floor(14/3))).
- **L-5. Claws of the Dragon con personaggio non draconico:** toggle "Artigli del drago attivi" mostra "Resistenza 20 (Artigli del Drago, dipende anche dal tiro)" senza tipo e senza segnalare il requisito (stirpe draconica). Non provato con stregone draconico reale.
- **L-6. Tick dei modificatori con dadi senza tipo di danno:** "+2d6 Attacco di Preghiera" (Red Mantis, sanguinamento) e "+1d8 Segreti dell'Acciaio" non indicano il tipo, mentre il pannello dice "Sanguinamento". Il caso "bonus + tipo localizzato" di `optionalModifierValueText` non è comparso in nessun archetipo provato.
- **L-7. Panache spento (Swashbuckler):** il pannello elenca insieme "+10 Stato" e "+5 Stato – Tutte le Velocità"; con Panache attivo resta solo +10 (comportamento corretto, ma a riposo è ambiguo).
- **L-8. Werecreature:** i gruppi "Forma animale" e "Crescita Terribile" ripetono le stesse righe (Taglia Large, +2 danni in mischia).
- **L-9. Wrestler "Strangolare":** il toggle mostra "Modificatore +0 Circostanza – Danni degli attacchi senz'armi" (valore +0, poco informativo). Incoerenza di denominazione: "Dedizione del Guerriero Leggendario" (talento) contro "Guerriero della Leggenda" (privilegio).

## Non provato
- Mobile e altre risoluzioni; solo desktop 1366x768.
- Stregone draconico reale con Dragon Disciple; classi adatte agli altri archetipi (tutti Guerriero, tranne Chierico/Mago).
- Tiri dei dadi con i tick armati (il valore del danno nel tiro non è stato verificato, solo l'etichetta e il valore in scheda); atomi `self:size` con modificatore di bonus; Eldritch Researcher "Identify Magic" come azione; Hunted Prey come azione.
- Selezione dei talenti dai modali del builder: i talenti sono stati assegnati con le funzioni dell'app. Solo la scelta Eldritch Researcher e il tipo di drago sono stati aperti nella UI.
- Rimozione Dedizione, cambio livello e builder-mode (non nello scopo di questa verifica).
- Il personaggio Warrior of Legend è stato provato solo a L14.
