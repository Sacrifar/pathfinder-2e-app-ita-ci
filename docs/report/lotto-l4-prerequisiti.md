# Lotto L4: prerequisiti dei talenti rimasti in inglese

Branch `claude/lotto-l4-prerequisiti` (base `lavoro/migliorie-6` d74a6490c). Termini approvati dall'utente il 2026-11-24 (riga «Prerequisiti (lotto L4)» in `docs/GLOSSARIO-IT.md`).

## Numeri

| | testi distinti | occorrenze |
|---|---|---|
| prima (dopo L3) | 317 | 385 |
| dopo | **259** | **301** |

Lista chiusa: il tetto in `src/utils/prerequisitesL3It.test.ts` scende a 259 / 301. I casi nuovi sono in `src/utils/prerequisitesL4It.test.ts`.

## Cosa è stato tradotto (regole in `src/utils/prerequisitePhrasesIt.ts`)

Approvati dall'utente:
- **Hellknight Test** → Prova dei Cavalieri Infernali («aver superato la Prova dei Cavalieri Infernali», «Hai rifiutato di sostenere la Prova … o l'hai fallita.»).
- **warden spells** → incantesimi del Custode; **champion's aura** → aura del Campione; **kinetic element** → elemento cinetico («esattamente un elemento cinetico», «due o più elementi cinetici»).
- **elemental philosophy** → «L'aria / La terra / Il fuoco / Il metallo / L'acqua / Il legno fa parte della tua filosofia elementale.»
- **Calling** → Vocazione, solo dove il mestiere ha già una resa: Acrobata, Artigiano, Custode, Guardiano, Cacciatore, Saggio, Ladro (anche con la «g» minuscola del dato, «guardian's Calling»).
- **subconscious mind** → «mente subconscia <nome>» (Accettazione Emotiva, Sapere Accumulato, Disciplina Precisa, Fantasticheria Vagante, già in `PSYCHIC_SUBCONSCIOUS_MINDS`).
- **cause** paladin / redeemer / liberator → «causa della Giustizia / della Redenzione / della Liberazione».
- **were-**: lupo, orso, ratto, pipistrello, cinghiale, coccodrillo, alce, squalo mannaro e **tigre mannara** (femminile: «tigre mannaro» sarebbe scorretto; da confermare).

Decisi dal coordinatore:
- Parti del corpo degli attacchi senz'armi dei compagni animali: fist pugno, pincer chela, tail coda, wings ali, jaws fauci, fangs zanne, antlers palchi, horn corno, head testa, foot zampa, hoof zoccolo (come nelle carte dei compagni in `pets.ts`; in `pets.ts` «Pinza» è diventata «Chela», come nel barbaro e in Squarcio Feroce); **talon e claw hanno la stessa resa «artiglio»** perché coincide con `pets.ts` (righe 367 e 747); «Vicious Rend» in `feats.it.json` scrive «artiglio da rapace». In elenco il doppione si fonde: «claw, fist, pincer, or talon» → «artiglio, pugno o chela».
- I nomi delle sette Vocazioni sono privilegi di classe: stanno in `classFeatureNamesIt.ts` («Vocazione del Cacciatore», …) e il prerequisito li legge da lì (`namedPrerequisiteIt`); un test confronta i due. Forma: «compagno animale con attacco senz'armi (artiglio, pugno o chela)»; «compagno animale con ali». Anche «unarmed attack with your tail / tongue» e «horse animal companion» → «compagno animale cavallo».
- Vecchi nomi degli incantesimi → nome Remaster già tradotto nei dati. Verificato sui talenti Truffatore Magico del set (`src/data/pf2e/feats/archetype/spell-trickster/*.json`, che citano il nome nuovo): Mage Hand → Telekinetic Hand («Mano Telecinetica»), Obscuring Mist → Mist («Nebbia», stesso rango 2), Cloudkill → Toxic Cloud («Nube Tossica», rango 5), Dancing Lights → Light («Luce»; Wild Lights modifica Light), Floating Disk → Carryall («Portatutto»; Disk Rider cita «Carryall]{Floating Disk}»), Vampiric Touch → Vampiric Feast («Banchetto Vampirico», rango 3). **Counterspell** → Controincantesimo (nome già in uso per i talenti «Controincantesimo (Preparato/Spontaneo)»); **Heal and Harm** → «Guarigione e Danno» (Heal e Harm hanno già resa).
- Altre frasi chiuse con termini già tradotti: reazioni del Campione con l'elenco delle cause («comprese le cause Grandiosità, Giustizia, Liberazione e Redenzione»), «fly Speed of at least 20 feet» (→ «velocità di volo di almeno 6 m»), «can cast 3rd rank spells», «you have permanent wings …» (Innesto per graft).

## Restano in inglese (termini nuovi o nomi propri), con elenco per l'utente

- **Handler's / Demagogue's / Thespian's Calling** (3 testi): mestieri senza resa nei dati (proposte: Addestratore, Demagogo, Attore/Teatrante).
- **animal feature warden spell** (1): «animal feature» non ha resa.
- Tutti i nomi di incantesimi pre-Remaster della lista (Mage Hand, Obscuring Mist, Cloudkill, Dancing Lights, Floating Disk, Vampiric Touch, Counterspell, Heal and Harm) hanno ora una resa sicura: nessuno è rimasto in inglese.
- **werecreature** («you were afflicted with the curse of the werecreature», 2): serve la resa «creatura mannara» (il talento è «Creatura Mutaforma»): da decidere.
- **Tian Xia origin**, kitsune/nagaji/kashrishi heritage, Ilverani, ethnicity (Garundi, Jadwiga, Nidalese…), affiliation (Cascade Bearers, Emerald Boughs, Rain-Scribes, Tempest-Sun Mages…): nomi propri, invariati.
- **Sottotipi di Conoscenza senza resa** (Devil, Demon, Driving, Belkzen, Orc Pantheon, Tian Xia, Zevgavizeb, Cave Worm, Elven, Gambling…): restano interi in inglese.
- Testi liberi che descrivono eventi («you have seen a creature use Rend …», «You've been brought to 0 Hit Points by an enemy that has the air trait …», «You died and returned as a ghost»).
- Nomi di talenti/privilegi con la stessa grafia in italiano o senza resa (Megavolt, Exalt, Soulsight, Magnum Opus, Stunning fist, Hatchling Flight, Living Hair, Startling Appearance…).
- Frasi composte su competenze con «a seconda del lignaggio/della tradizione» e «oppure … e maestro nell'altro»: non tradotte in questo lotto (serve decidere la forma; «bloodline» è «stirpe» nell'app).

## Verifiche

- `npx vitest run` (maxForks=2): `prerequisitesL4It.test.ts`, `prerequisitesL3It.test.ts`, `spellText.test.ts`, `spellTextMini3a.test.ts`, `dedicationPrerequisitesIt.test.ts`, `jalmeriPrerequisiteIt.test.ts`, `prerequisitesMagusIt.test.ts`, `italianLiteralPropsScan.test.ts`: verdi.
- `tsc -b` e `eslint` sui file toccati: vedi esito nel messaggio di consegna.
- NON eseguiti: `npm run test:guardie` (aspetto il via), suite completa, `test:isolated`, audit effetti, build (CI).

## Da ricontrollare nel browser

- Prerequisiti di un talento con «Vocazione del Cacciatore», «mente subconscia …», «causa della Giustizia», «lupo mannaro» e «Banchetto Vampirico» nella scheda in italiano.
