# QA fase 2 — report R (solo report, nessuna modifica a src/)

Data: 2026-11-09. Dev server proprio su porta 5343 (fermato a fine lavoro). Chromium Playwright (cache), IT ed EN, desktop 1366x800 e mobile 375x812.
Stato: **PARZIALE** (la sessione ha raggiunto il budget; vedi "Non coperto"). Console: **0 errori** in tutte le esecuzioni.
Script e screenshot nello scratchpad della sessione `bf8130b9-...` (cartella `scratchpad\qa`, es. `scanall.mjs`, `scan2.mjs`, `scan3.mjs`, `audit1-it.json`, `audit1-en.json`, `scan2.json`).

## Difetti

### HIGH

**H1 — IT: i dadi di danno spariscono da ~1200 descrizioni** ("subisce  danni", doppio spazio, valore mancante). EN corretto.
Conteggio sull'intero dataset (scansione di tutte le descrizioni mostrate dal browser in IT): 264 talenti, 198 incantesimi, 58 azioni, 685 oggetti.
Passi: `/browse/feats` (lingua IT), cerca e apri:
- "Boomerang Aereo" (Aerial Boomerang): "subisce  danni" (EN: "takes 2d4 slashing damage"); anche "tiro salvezza di Riflessi  contro" (EN: "basic reflex save").
- "Fumigazione" (Fumigate): "il bersaglio subisce  danni per ogni dado di danno dell'arma" (EN: 1d6 persistent, bleed).
- "Affilatore di Zanne" (Fang Sharpener): "subisce  danni per ogni dado" (EN: 1 bleed damage).
- `/browse/spells`: "Spruzzo Acido" ("il bersaglio subisce anche  danni" — manca il danno persistente), "Cespuglio di Rovi" (secondo danno vuoto).
Causa probabile (non verificata): nelle stringhe IT la sorgente ha `@Damage[(floor((@actor.level -1)/2) +2)d4[slashing]|options:area-damage]` o `@Damage[1d6[persistent,bleed]]` (parentesi/quadre annidate) e nel percorso IT il valore viene scartato. Non verificato se sia una regressione delle modifiche non committate (il percorso EN le risolve).

### MEDIUM

**M1 — IT: "salvezza" duplicata o senza separatori.**
- "con un tiro salvezza base tiro salvezza di Riflessi/Tempra" in: Dragonet Breath, Call Hellfire, Thrash, Brine Dragon Scale, Carrion Cask, Hive Mother Bottle, Flammable Fumes (+ altri; 15 in totale). Il caso "salvezza Tempra base" richiesto dal brief NON è risolto: resta il doppione.
- "tiro salvezza di Tempra tiro salvezza di Riflessi tiro salvezza di Volontà" (lista senza separatori/"o"): Kobold Breath, Pact of the Herald and Host, The Beating.

**M2 — `@self.level` grezzo nel testo, in IT ed EN.** "prova di Artigianato CD @self.level": Improvise Admixture, Devrin's Cunning Stance, Dread Marshal Stance, Inspiring Marshal Stance, Ostentatious Reload, Strategist Stance (+1 altro talento), azione Overdrive, oggetto Electromuscular Stimulator. (EN: "Crafting DC @self.level check".)

**M3 — IT: "danni danni" ripetuto** (Pyre Ant Sting: "o subire danni danni"; oggetti: Depth Charge III, Dragon Turtle Artillery, Explosive Mine (Major), Follypops, Godrending Ammunition (Greater), Honeyscent… 10 oggetti + 1 talento). Il caso Crown of Rule ("damage damage") invece è risolto.

**M4 — Implementi Thaumaturge (equipaggiamento) in IT: corpo in inglese con solo i nomi interni tradotti** (Amulet/Bell/Chalice/Lantern/Mirror/Regalia/Tome/Wand Implement, Pelt of the Beast, Fetching Bangles, ecc.). Es. "Amuleto da Strumento": testo EN con "Sospensione dell'Amuleto" in mezzo; nome incoerente ("Amuleto da Strumento" / "Campana da Strumento" / "Strumento di Regalia"). In più mancano gli spazi: "…ogre.Initiate Benefit", "Intensify VulnerabilityYour…". Gli @Embed sono risolti (nessun "Compendium"/"@Embed", testo presente), ma la resa in IT è mista.

**M5 — Separatori persi tra le sezioni (<hr>) in IT ed EN.** "Uso infuso in un ikon indossato o in un ikon corporeoQuesto emblema…" (Crown of Rule, Shield of Stone: "…Egida SpeculareHai rubato…"); "Trigger … within 15 feet of you You interpose…" (Absorb into the Aegis); "Afferrato o Trattenuto.A volte devi…" (Fumigazione); "…lentamente di 1 ft…Solleva Solleva" (Prestidigitazione). Possibile preesistente.

### LOW

Contenuti / traduzioni IT:
- "un esplosione" (→ "un'esplosione") in Crown of Rule e Sunwrecker; "un Parata con lo Scudo" (→ "una") in Scudo di Pietra; "Egida Speculare" vs "Egida Specchiata" nello stesso testo; "Folksy Patter" non tradotto dentro Parlantina Popolana; "in un esplosione di 15 ft" unità in ft.
- Folksy Patter (IT/EN): "(Percezione CD 15 Percezione CD 10)" manca la congiunzione (anche nel JSON sorgente: due @Check affiancati). "Percezione CD" è comunque corretto (non "Perception save").
- Parole ripetute IT: "Rotolare Attraverso attraverso" (Acrobat Dedication), "fuoco fuoco" (Elemental Fist), "Spingere Spingere", "emanazione emanazione" (Impressive Landing), "Composizione composizione".
- Cascata Arcana (IT): "Weapon Specialization" e "Greater Weapon Specialization" non tradotti; nomi di studio ibrido misti ("Firmamento Aloof", "Ombra Ridens").
- Dedizione dello Spellshot (IT): il testo parla di "incantesimi dell'archetipo colpo magico" (confondibile con Colpo Magico = Spellstrike).
- Iniziato al Dominio (IT): "(il grado dell'incantesimo)d6 fuoco danni" (ordine parole), "La creatura è Abbagliato" (genere).
- Scout (IT): campo "Conoscenza a tua scelta (es. Guerra)": l'esempio non corrisponde al testo (terreni esplorati).
- Drake Rifle: "damage type:Acid Clinging acid…" elenco tipi senza separatori (EN).
- Deep Lore si chiama "Tradizione Profonda" in IT (funziona, solo nome).

Mobile (375x812):
- Testi a 11px (sotto 12px): riga breakdown delle abilità ("+4" e sigle Des/Comp/Ogg: 51+51 elementi), lettere di competenza A/E/M/L (65), `weapon-prof-label` (Difesa/Attacco), `currency-type`, `section-count`. Il CSS li fissa a 11px di proposito (cerchi 18px), ma il brief chiede >= 12px.
- Pannello dadi: i tasti rapidi d4/d6/d8/d10/d12/d20 sono alti 41px (< 44); gli altri (chiudi 44x44, Attacco/Danno/Critico 44px, "Cancella tutti i tiri" 46px) sono ok.

## Verificato OK

1. @Embed: Shield of Stone/Scudo di Pietra (testo di Brandish the Gorgon's Gaze visibile, nessun "Compendium"/"@Embed"), Sunwrecker/Distruttore del Sole, tutti i 25 talenti con @Embed in IT e EN senza residui, 16 oggetti con @Embed (implementi Thaumaturge ecc.), privilegi Magus (Cascata Arcana / Colpo Magico / Doppio Colpo Magico / Studio Ibrido) risolti in IT ed EN.
2. @Check/@Template: Folksy Patter "Percezione CD 20"; Sunwrecker "esplosione di 120 ft" (EN "120-foot burst"), nessun "type:burst"; Crown of Rule senza "damage damage". Campione casuale (25 talenti, 25 incantesimi, 20 azioni per lingua) e scansione dell'intero dataset: nessun `{`, `}`, `[[`, `type:` residuo (a parte M2).
3. Cineticista: nessun "Cancello"/"Varco" riferito al Gate; "Portale cinetico", "Soglia del portale" (modale, pianificatore), "Attenuatore del Portale" (testo coerente), "Attraverso il Portale", "Portale Nutriente"; "cineticista" corretto.
4. Onda 1: Domain Initiate (Chierico) mostra descrizione e incantesimo di dominio per ogni dominio; Deep Lore (Bardo L18) spiegazione per grado ("…un incantesimo di grado 1…"); sfondo Scout con descrizione subito visibile; Bloodrager: Prosciugato azzerato al cambio istinto (condizioni vuote, riquadro Furiasangue sparito); tooltip di Il Sangue Chiama Sangue / Risucchio Magico (Siphon Magic) / Raccogliere il Sangue presenti e leggibili; Spellshot: "Dedizione dello Spellshot", la scelta "se già addestrato" per un Mago esclude Arcano, per un Guerriero non compare.
5. Mobile: nessun overflow orizzontale (scrollWidth = 375 su tutte le schede), glifi azione >= 20px, bersagli tocco >= 44px (tranne i d4-d20).

## Non coperto

- Pannello situazionale su mobile (SituationalEffectsPanel non aperto).
- Ricerca sempre visibile nei browser con "Filtri" su mobile (modali feat/spell/equipment dal pianificatore a 375px) non verificata.
- Passata EN su: Domain Initiate, Deep Lore, Bloodrager, Spellshot, Cineticista; passata mobile in EN.
- Cineticista con elementi scelti (talenti impulso), Gate nel pianificatore dopo la scelta.
- Non verificato se H1/M1/M5 siano regressioni delle modifiche non committate o difetti preesistenti (nessun confronto con HEAD: vietato cambiare branch/stash).
- Nessun test su Firefox/WebKit, nessun tocco reale (solo emulazione mobile di Chromium).
