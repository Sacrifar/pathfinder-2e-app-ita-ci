# QA-Q — descrizioni IT dei privilegi di classe (`classFeatureDescriptionsIt/*.ts`)

Solo report (nessun fix, nessuna modifica a `src/`). Dev server proprio su porta 5342 (fermato a fine lavoro), un solo Chromium (Playwright, headless, viewport 1366x768).
Script e screenshot nello scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\5155739c-e025-457b-9430-2c462378cbe6\scratchpad\qa\` (`run.mjs`, `check.mjs`, `shot.mjs`; JSON per classe e PNG in `out\`).

## Metodo
- Personaggi creati via `make()` (livello 20, nessuna scelta di talenti/specializzazione tranne il giro "Granted"), sheet `/sheet/<id>`, pianificatore livelli (sidebar sinistra).
- **Ogni** card di privilegio cliccabile (`.choice-card[role=button]`) e' stata cliccata e il `DetailModal` letto (testo + HTML): **382 card IT** su 20 personaggi (Summoner, Magus, Champion, Swashbuckler, Druid, Wizard, Guardian, Oracle, Psychic, Animist, Commander, Bard, Gunslinger, Rogue + Cleric, Witch, Alchemist, Fighter, Sorcerer + un Fighter "Granted" con i talenti che concedono privilegi), **161 card EN** su 8 (Summoner, Magus, Champion, Gunslinger, Psychic, Sorcerer, Rogue, Granted).
- Controlli automatici su tutti i testi: `@UUID`, `@Embed`, `@Damage`, `@Check`, `@Template`, `@Localize`, `[[`, `{`/`}`, entita' HTML grezze, tag grezzi, parole doppie, "tiro salvezza tiro salvezza", calchi ("rango"), parole inglesi funzionali (the/of/your/you/spell...), sequenze Maiuscola Maiuscola; poi lettura manuale dei testi lunghi (Summoner Eidolon, Magus Colpo Magico/Cascata/Incantesimi del Magus, Animist, Champion Divinita'/Causa, Bard Muse/Composizioni, Psychic Mente Cosciente, Cleric Divinita', Witch Malefici, Granted) e screenshot (Summoner IT/EN, Magus, Gunslinger, Sorcerer).
- Console: **0 errori** in tutti i giri (IT, EN, screenshot).

## Esito sintetico
- Nessun marcatore Foundry grezzo (`@UUID/@Embed/@Damage/@Check/@Template/@Localize/[[ ]]/{ }`) e nessuna entita'/tag HTML visibile in nessuna delle 382 card IT. `@Embed` risolto: Magus *Colpo Magico* (4398 car.) e *Cascata Arcana* mostrano il testo dell'azione (con il costo inline).
- Nessun "tiro salvezza tiro salvezza", nessun "rango", nessun "slot di incantesimi", nessuna parola doppia.
- Nessuna card senza descrizione tra i privilegi di classe (l'unica non cliccabile e' la riga "Lingue conosciute automaticamente: Comune", che non e' un privilegio).
- Gli 8 alias (Deity del Chierico, Hexes della Strega, Vigilant Senses / Incredible Senses, Debilitating Strikes del Ladro, Light Armor Mastery (Level 19), Greater Weapon Specialization (Level 15), (Choice) Greater Field Discovery dell'Alchimista) ora mostrano la descrizione IT (Cleric "Divinita'", Witch "Malefici", Rogue "Maestria in Percezione"/"Leggenda in Percezione"/"Colpi Debilitanti"/"Maestria con le Armature Leggere" L19/"Specializzazione nelle Armi Maggiore" L15, Alchemist "(Scelta) Scoperta di Campo Maggiore" L13).
- Privilegi concessi da talenti (verificati con Cathartic Mage Dedication, Cleric Dedication, Chemical Contagion, Blasting Beams, Distant Wandering, Irradiate, Lightspeed Assault, Borrowed Ability, Bone Spikes, Defensive Growth): tutti con descrizione IT, ma **etichetta non tradotta** (vedi M3).
- Regressione EN (8 classi): testo EN invariato e senza marcatori grezzi, 0 errori console.

## Difetti

### HIGH
**H1 — "Spell Repertoire" (Repertorio di Incantesimi): il testo delle regole non c'e', restano solo segnaposto.** Classi: Bard, Oracle, Psychic, Sorcerer, Summoner (L1, card "REPERTORIO DI INCANTESIMI").
Passi: personaggio IT di una di queste classi -> pianificatore -> L1 "Repertorio di Incantesimi" -> si apre il modale.
Atteso: descrizione IT del repertorio. Ottenuto (tutto il modale): *"Bardo Part One Part Two Part Three Sostituire gli Incantesimi nel Tuo Repertorio Spell Swapping Oracolo Part One Part Two Part Three Sostituire gli Incantesimi nel Tuo Repertorio Spell Swapping Psichico … Stregone … Evocatore …"*.
Causa: `_comuni.ts` -> `'Spell Repertoire'` contiene solo `@Localize[PF2E.SpecificRule.ClassFeatures.SpellRepertoire.<classe>.PartOne/PartTwo/PartThree/SpellSwapping]`: i `@Localize` non vengono tradotti (la UI mostra l'ultima parte della chiave: "Part One", "Spell Swapping"). In EN lo stesso privilegio mostra "Part One Part Two Part Three Swapping Spells in Your Repertoire Spell Swapping" per le stesse chiavi, quindi il difetto di fondo e' preesistente e comune a EN, ma la traduzione IT doveva espandere i `@Localize` nel testo reale (README: "traduci solo il testo", ma qui il testo reale sta nelle chiavi di localizzazione Foundry, non nel JSON). Il giocatore italiano non ha nessuna informazione utilizzabile sul repertorio. Screenshot: `out\shot-it-Sorcerer.png`.

### MEDIUM
**M1 — Nessuna formattazione renderizzata: muri di testo senza a capo, elenchi e titoli incollati al testo (IT e EN).** Tutte le card. Il modale (`LevelSidebar` -> `DetailModal`, `cleanDescriptionForDisplay` in un unico `<p>` con `white-space: pre-wrap`) appiattisce `<p>/<ul>/<li>/<h3>/<strong>/tabelle`: zero `\n` nel testo, nessun grassetto/elenco/tabella. Effetti visibili: voci d'elenco fuse in una riga ("Dissacrazione (Empio): … Grandiosita' (Sacro): … Giustizia: …" nel Champion Causa, ok solo perche' hanno i due punti), titoli incollati alla frase dopo ("Ordine Diventi", "Stirpe Ottieni", "Cambiare le Tattiche Ogni", "Spadaccino Il", "Ladro Hai" nei privilegi condivisi), liste di nomi fuse ("Firmamento Aloof Ferro Inesorabile Ombra Ridens Rinforziatore Scintillante Campitura Stellata Albero Tortuoso Vestito Srotolante", Magus Studio Ibrido; "Trickster Mastermind Ruffian Scoundrel Thief", Ladro Racket; "Enigma Maestro Polymath Warrior Zoophonia", Bardo Muse), Summoner Eidolon 6466 car. in un blocco unico. Nessuna tabella resa. Identico in EN (screenshot `out\shot-it-Summoner.png` vs `out\shot-en-Summoner.png`; in EN si vede anche "actions.You and your eidolon" senza spazio). Non e' una regressione delle nuove descrizioni ma rende illeggibili i testi lunghi tradotti e contraddice "tag HTML renderizzati". Da decidere se nel perimetro.

**M2 — Etichette/nomi lasciati in inglese dentro i testi IT, quando il nome IT esiste gia' nel repo.**
- Magus **Cascata Arcana** (L1): "Se possiedi la capacita' di classe *Weapon Specialization* … e se possiedi *Greater Weapon Specialization*" (IT: Specializzazione nelle Armi / Specializzazione nelle Armi Maggiore).
- Alchemist **Fiale Abbondanti** (L17): "Double Brew" (IT esistente: *Doppia Miscela*, `classFeatureNamesIt.ts`).
- Commander **Tattiche** (L1): "Expert Tactician / Master Tactician / Legendary Tactician" (esistente: *Tattico Esperto*, …).
- Cleric **Dottrina** (L1): "Cleric Warpriest" (la riga accanto e' "Chiuso Guerriero Sacro": mescola IT/EN).
- Psychic **Mente Cosciente** (L1): "The Distant Grasp / The Infinite Eye / The Oscillating Wave / The Silent Whisper / The Tangible Dream / The Unbound Step" (nomi IT presenti in `translations.ts`/`classSpecializationDescriptionsIt.ts`).
- Gunslinger **Via del Pistolero** (L1): "Way of the Drifter / Way of the Pistolero / Way of the Sniper / Way of the Vanguard / Way of the Triggerbrand" (i nomi IT dei sottotipi non sono usati nel testo; il titolo del privilegio e' IT).
- Sorcerer **Stirpe**: "Wyrm" (tradotto altrove in `translations.ts`).
- Rogue **Racket del Ladro** (L1): Trickster/Mastermind/Ruffian/Scoundrel/Thief (es. `Ruffian` -> *Rissoso* esiste in `translations.ts`).
- Bard **Muse** (L1): "Polymath, Warrior, Zoophonia" e "talento Muse Multiple" (Polymath esiste in `translations.ts`/`feats.it.json`).
- Granted (Deviant): nomi dei contraccolpi "Energetic Meltdown", "Consuming Hunger", "Strained Metabolism", "Fungal Rot", "Encroaching Presence", "Desynchronized Motions", "Draining ...", e riga finale "Effect: Emotional Fervor" nel talento/azione *Catarsi*.
Passi: personaggio IT livello 20 della classe -> pianificatore -> card indicata.

**M3 — Etichette delle card dei privilegi concessi da talenti non tradotte (IT).** Con i talenti sopra: card L2 "CATHARSIS EMOTION", "DRAGON/LEECH/TROLL/BLIGHT SOUL/VERDANT CORE/WRAITH/FLICKER DEVIANT CLASSIFICATION", L18 "GREATER FIELD DISCOVERY (TOXICOLOGIST)" (il testo e' IT, il titolo no); "DIVINITA' (CHIERICO)" e "CATARSI" sono invece tradotte. Probabilmente mancano le voci in `classFeatureNamesIt.ts` (`getClassFeatureNameIt`).

**M4 — Magus L19: due card per lo stesso privilegio in IT.** Magus livello 20 IT mostra "DOPPIO COLPO MAGICO" (privilegio) **e** "DOUBLE SPELLSTRIKE" (azione concessa, etichetta inglese); in EN c'e' una sola card ("DOUBLE SPELLSTRIKE"). Il filtro anti-duplicato in `levelSections.ts` (`namesAtLevel.has(label)`) confronta etichette in lingue diverse. Il testo della seconda card e' IT.

### LOW
- **L1 — Privilegi condivisi mostrano i paragrafi di tutte le classi** (Weapon Expertise/Mastery, Expert/Master/Legendary Spellcaster, Perception, Reflex... ): per un Magus la card "Esperienza con le Armi" elenca anche "Druido, Cineticista… Guardiano… Necromante, Oracolo…". E' il comportamento EN (testo Foundry unico); IT lo replica fedelmente. Valutare se filtrare per classe.
- **L2 — Spazio prima della punteggiatura dopo i link**: "consente Guarigione , Tocco del Vuoto" (Champion Incantesimi di Devozione), "Armamento Benedetto :" (Benedizione del Devoto), "guarigione o danno ." (Cleric Fonte Divina), idem Oracle Maledizione Oracolare, Sorcerer Incantesimi della Stirpe, Summoner Eidolon, Wizard Incantesimi del Mago. Artefatto della risoluzione `@UUID{...}`.
- **L3 — Contenuto ripetuto nelle Deviant Classification**: ogni card (Wraith, Flicker, ...) contiene il blocco "Contraccolpo" con il flavour del drago ("discendenti dei draghi … getto di fiamme") anche per classificazioni diverse. Probabile fedelta' alla fonte (embed generico), da confermare.
- **L4 — Titoli delle card in maiuscolo nel modale** ("EIDOLON", "COLPO MAGICO"): stile esistente, non legato alle nuove descrizioni.

## Cosa NON ho coperto
- Mobile/tablet (nessun viewport diverso da 1366x768); modale `MobileCharacterSheet`.
- Livello diverso da 20 e personaggi senza scelte (nessuna specializzazione di classe: Eidolon, causa del Campione, muse, Mente Cosciente, ecc. non selezionati; non ho verificato le descrizioni specifiche scelte, solo i privilegi elencati).
- Talenti di classe/archetipo (solo privilegi); card di scelta (non read-only); altre classi non elencate (Barbarian, Exemplar, Inventor, Investigator, Kineticist, Monk, Necromancer, Ranger, Runesmith, Thaumaturge): tradotte ma non aperte.
- Lettura manuale di tutti i 382 testi: letti integralmente solo i piu' lunghi e quelli citati sopra; gli altri solo con le scansioni automatiche (marcatori, inglese funzionale, doppioni, calchi). La correttezza di regole/terminologia rispetto ai JSON Foundry non e' stata ricontrollata riga per riga.
- Altre cause di "difetti inglesi" non rilevabili con la regex (termini inglesi isolati senza parole funzionali).
- Verifica della regressione EN su Druid, Wizard, Guardian, Oracle, Animist, Commander, Bard, Swashbuckler (solo 8 classi EN).
