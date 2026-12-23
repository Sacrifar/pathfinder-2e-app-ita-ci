# Lotto L3: tratti degli oggetti e prerequisiti (implementazione)

Branch `claude/lotto-l3-testi` (base `lavoro/migliorie-6` e62f08cd3). Termini approvati dall'utente il 2026-11-24 (elenco in `docs/GLOSSARIO-IT.md`, riga «Tratti degli oggetti (lotto L3)»).

## A) 47 tratti di oggetti tradotti

- `src/utils/traitLabel.ts` (`TRAIT_IT`): 47 voci, con chiave intera dove il dato ha parametri (`entrench-melee`, `integrated-1d6`, `integrated-1d6-s-versatile`, `additive1`, `deflecting-*`). «Integrato 1d6 (versatile T)» sta come voce intera: nessun ritocco a `formatTraitLabel` è servito (la chiave non viene spezzata, il suffisso `-s-versatile` non è un parametro riconosciuto).
- `snare` = «Trappola artigianale», distinta da `trap` = «Trappola».
- `UNTRANSLATED_ITEM_TRAITS` (`traitLabel.test.ts`): resta solo `saggorak` (invariato per decisione del coordinatore), con il motivo. Prima: 48.
- Glossario: una riga con tutti i termini, la data, chi li ha approvati (utente) e chi ha deciso il resto (coordinatore, da confermare).

## B) 17 prerequisiti con nome già tradotto

- Le regole stanno in `src/utils/prerequisitePhrasesIt.ts` (`localizePrerequisitePhrase`, chiamata dall'ultimo passo di `localizePrerequisite` in `spellText.ts`): nomi di **azioni, incantesimi e talenti** già tradotti, anche in minuscolo e in elenco («Intercept Attack or Shield Block» → «Intercettare l'Attacco o Blocco con lo Scudo»).
- `darkvision` → «scurovisione» (minuscolo, è un senso).
- Dedizioni (Acrobat, Gladiator, Dandy, Celebrity, Guardian, Knight Vigilant, …): ogni nome è risolto con le voci già in `feats.it.json` («Dedizione dell'Acrobata», «del Gladiatore», «del Damerino», «della Celebrità»); in elenco si ripete «Dedizione» per ogni voce.

## C) Regole di frase (solo termini già tradotti)

Un testo con una parte senza resa non si traduce a metà: resta intero in inglese.

- **sacro / empio**: `holy`, `unholy`, `holy or unholy (trait)`, «You aren't holy», «You are not sanctified with the holy or unholy trait» (Santificato dal glossario).
- **Fonti**: `healing font` = Fonte Curativa, `harmful font` = Fonte Dannosa (nomi del Chierico già in app), `lay on hands` = Imposizione delle Mani.
- **divinità**: «you follow a deity», «follow/worship a good-aligned deity», «you worship <nome proprio>».
- **competenze**: tiri salvezza («expert in Fortitude saves» → «esperto nei tiri salvezza di Tempra», anche elenchi), Conoscenza con sottotipi già in `loreSubtypeTranslations` («expert in Warfare Lore», «Crafting or Cooking Lore» con «Lore» condiviso), «either», «legendary Stealth», «a Recall Knowledge skill» / «a skill used to Recall Knowledge» → «un'abilità con l'azione Ricordare Conoscenza».
- **sottoclassi**: racket (Ladro), metodologia (Investigatore), dottrina, causa, mistero, metodo fatale, fascinazione macabra, campo di ricerca, innovazione, con i nomi già in `classSpecializations`; elenchi interi («empiricism or interrogation methodology» → «metodologia Empirismo o Interrogatorio»).
- altre frasi fisse: capacità di lanciare incantesimi (divini/arcani/…), libro degli incantesimi, taglia, «at least N years old», attacchi senz'armi (artigli, fauci, zanne), «your animal shape …», «your eidolon is a phantom», «your entity is a demon/fey/aberration», Colpo Preciso 6d6, Attacco Furtivo 2d6, ecc.

## Numeri: testi di prerequisiti ancora in inglese

| | testi distinti | occorrenze |
|---|---|---|
| prima | 490 | 650 |
| dopo | **316** | **384** |

Lista chiusa: `src/utils/prerequisitesL3It.test.ts` conta i prerequisiti non tradotti dei talenti e fallisce se superano 316 distinti / 384 occorrenze (si abbassa il tetto quando calano).

Restano in inglese (nomi propri o testi liberi, di proposito): fazioni, etnie, luoghi e origini (Cascade Bearers, Emerald Boughs, Rain-Scribes, Nidalese, Garundi, Jadwiga, Tian-Dan, Hellknight Signifer), nomi di talenti/privilegi con la stessa grafia in italiano (Megavolt, Exalt, Soulsight, Magnum Opus, Stunning fist), testi di frase lunga che descrivono eventi («you have seen a creature use Rend …», «You've been brought to 0 Hit Points by an enemy that has the air trait …», «You died and returned as a ghost»).

## Termini nuovi per l'utente (inglese → proposta), NON usati

- **Hellknight Test** → «Prova dei Cavalieri Infernali» (2+1 testi: «passed the Hellknight Test», «refused to take or failed the Hellknight Test»).
- **warden spells** → «incantesimi del Custode» (7 + 1 «animal feature warden spell»; Warden non ha ancora una resa).
- **champion's aura** → «aura del Campione» (6; anche «champion's reaction that grants …» ×4, Reazione del Campione).
- **kinetic element(s)** → «elemento cinetico» («exactly one kinetic element» ×4, «two or more kinetic elements»).
- **animal companion con attacco senz'armi** (≈7 testi): già in uso in `PHRASES` (e nei testi): artiglio, fauci, zanne, palchi, corna. Da decidere: fist = pugno, pincer = chela, talon = unghione, tail = coda, wings = ali e i nomi degli animali dei compagni.
- **«<animale> animal companion»** («horse animal companion» ×3): nome italiano dell'animale (Horse = Cavallo, ecc.); il compagno animale esiste («compagno animale»).
- **elemental philosophy** («air/earth/fire/metal/water/wood is in your elemental philosophy», 5): «filosofia elementale»; gli elementi hanno già una resa (Aria, Terra, Fuoco, Metallo, Acqua, Legno).
- **Calling** (Acrobat's/Artisan's/Caretaker's/… Calling, ≈9): «Vocazione» (proposta; è l'unico termine nuovo di quel gruppo).
- **subconscious mind** («emotional acceptance / gathered lore / precise discipline / wandering reverie subconscious mind», 4): «mente subconscia».
- **paladin / redeemer / liberator cause** (3): le cause del Campione hanno già Giustizia/Redenzione/Liberazione; «paladin/redeemer/liberator» sono i vecchi nomi: «causa Paladino/Redentore/Liberatore» o mappatura a Giustizia/Redenzione/Liberazione (decisione dell'utente).
- **Nomi di incantesimi senza resa nei dati**: Mage Hand, Obscuring Mist, Cloudkill, Dancing Lights, Floating Disk, Vampiric Touch, Counterspell (6), Heal and Harm: i prerequisiti «ability to cast X» restano in inglese finché lo stesso incantesimo non ha un nome italiano.
- **Sottotipi di Conoscenza senza resa**: Devil, Demon, Driving, Belkzen, Orc Pantheon (c'è «Orchesco»), Tian Xia, Zevgavizeb, Cave Worm, Curse, Elven, Gambling, Sailing (c'è «Navigazione»: già usabile solo se il sottotipo è nella tabella), ecc.
- **were-** («werewolf», «werebear», …, 9 testi): proposta «licantropo» per werewolf e «mutaforma <animale>» per gli altri (il talento Werecreature è già «Creatura Mutaforma»); da decidere.
- **«Tian Xia origin», «kitsune/nagaji/kashrishi heritage»** e altre appartenenze: nomi di ascendenza, restano propri.

## Verifiche

- `npx vitest run` (maxForks=2): `traitLabel.test.ts`, `prerequisitesL3It.test.ts`, `spellText.test.ts`, `spellTextMini3a.test.ts`, `dedicationPrerequisitesIt.test.ts`, `jalmeriPrerequisiteIt.test.ts`, `prerequisitesMagusIt.test.ts`, `italianLiteralPropsScan.test.ts`, `sf2Qa2R5`, `sf2Qa1eTestiIt`, `rollOptionToggleName`, `lottoG0Traduzione`, `choiceLabel.versatile`, `archetypeLowLabels`, `feyTerminology.it`, `SpellSlotIcons`: tutti verdi.
- `eslint` sui file toccati e `tsc -b`: puliti.
- NON eseguiti: `npm run test:guardie` (aspetto il via), suite completa, `test:isolated`, audit effetti, build (CI).

## Da ricontrollare nel browser

- Carta di un oggetto con un tratto nuovo (per esempio un'esca con «Trappola artigianale», uno scudo con «Deviante (contundente)», un oggetto «Integrato 1d6 (versatile T)») in italiano.
- Prerequisiti di un talento con Dedizione («Acrobat or Gladiator Dedication») e con Fonte Curativa/Dannosa nella scheda in italiano.
