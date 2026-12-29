# Fix QA giro I-3: Fuoco dell'Alchimista e «Effect:» inglese

## Esito
Fatto. Branch `claude/fix-qa-i3-residui` da `origin/lavoro/migliorie-6` (33f20345f). `test:guardie`: **verde** (122 s, isolata inclusa).

## 1. «1 danno da fuoco persistente» (Fuoco dell'Alchimista)
Il percorso è il **testo italiano scritto per esteso** nei JSON delle traduzioni (nessun passaggio dal parser: il testo non ha un `@Damage`). Non ho toccato il codice: ho allineato il testo alla forma del glossario «N danni persistenti da <tipo>» (singolare «1 danno persistente da fuoco») e ho scansionato tutti i `*.it.json` per le quantità con la vecchia forma («N danno/danni da <tipo> persistente/i», con numero o dadi davanti):

| Riga (una per caso, checklist 13) | File | Prima → dopo |
|---|---|---|
| Fuoco dell'Alchimista (Inferiore) | equipment.it.json | «1 danno da fuoco persistente» → «1 danno persistente da fuoco» |
| oggetto a veleno | equipment.it.json | «2d4 danni da veleno persistenti» → «2d4 danni persistenti da veleno» |
| oggetto corrosivo | equipment.it.json | «4d6 … da acido persistenti» → «4d6 danni persistenti da acido» |
| oggetto a vuoto | equipment.it.json | «4d4 … da vuoto» → «4d4 danni persistenti da vuoto» |
| arma a fuoco (critico) | equipment.it.json | «2d10 …» e «1d10 …» → «danni persistenti da fuoco» |
| acido | equipment.it.json | «2d6 …» → «2d6 danni persistenti da acido» |
| fuoco aggiuntivo | equipment.it.json | «1d6» e «1d8 … da fuoco persistenti aggiuntivi» → «danni persistenti da fuoco aggiuntivi» |
| combattimento | equipment-combat.it.json | «3d4 … fuoco persistenti aggiuntivi»; «2 … veleno persistenti aggiuntivi» → forma nuova |
| talenti | feats.it.json | «1d4 acido aggiuntivi»; dopo `@Damage`: fuoco aggiuntivi, sanguinamento, veleno → forma nuova |
| incantesimi | spells.it.json | «1d6 freddo», «2d6 acido», «1d8 fuoco» → forma nuova |

Totale **18 frasi cambiate** (equipment 9, equipment-combat 2, feats 4, spells 3; il conteggio per forma distinta era 17, una forma compare due volte) → 0 con la vecchia forma (test sotto). Le frasi senza quantità («il danno da veleno persistente» come concetto, 16 casi) sono italiano corretto e restano. Il «1 danno da schizzo da fuoco» non è stato toccato (non richiesto).

## 2. «Effect: Blood-Drinker Blade» in inglese
Non era solo la Lama Succhiasangue: il loader (`cleanUuidReferences`) rendeva i rimandi a oggetti-effetto col nome inglese («Effect: …», «Spell Effect: …», «Stance: …»), mentre il parser ricco li traduce («Effetto: …»): stesso schema di doppio percorso dei persistenti. Ora il loader, in italiano, delega a `parseUUIDAnnotation` (esportata) per quei prefissi: «Effetto: Lama Succhiasangue» (base e Superiore), e così tutti gli altri.

Scansione dei `descriptionIt` del loader per `Effect:`/`Spell Effect:`/`Stance:` inglese: **1816 → 0** (talenti 346, incantesimi 480, oggetti 808, armi 74, armature 38, scudi 9, azioni 49, background 12).
Altre intestazioni inglesi («Activate», «Frequency», «Trigger», «Requirements», «Effect») in armi/oggetti/armature/scudi: **1 → 0**: il rimando alla tabella «Madcap Top Effect» (Trottola Scatenata) ora ha l'etichetta «Effetto della Trottola Scatenata» (equipment.it.json; unico caso).
Nota: dove il nome dell'oggetto-effetto non ha traduzione, resta «Effetto: <nome inglese>» (stesso comportamento del parser ricco).

## 3. «(2d6 persistent acid) ×2 = 14» nel pannello dei dadi locale (QA I-3, riga 5c)
`GlobalDiceDisplay.tsx` scriveva il dettaglio del tiro moltiplicato con `multipliedBreakdown` così com'è (inglese), mentre il registro del GM lo passa da `localizeSpellDamage` per i tiri di danno. Ora il pannello fa lo stesso (`isDamageRoll` → `localizeSpellDamage(…, language)`): «(2d6 acido persistente) ×2 = 16». Nuova eccezione motivata (conteggio 3→4) in `spellDamageLocalizeScan.test.ts`: il dettaglio del moltiplicato è il testo del tiro, non il dato di un incantesimo, ed è sempre un danno.
Test `GlobalDiceDisplay.persistenteMoltiplicato.dom.test.tsx` (2, DOM sul risultato del tiro ×2 nel pannello): in italiano **visto rosso** («(2d6 persistent acid) ×2 = 16»), poi verde; in inglese invariato. Checklist 14: `criticalMultiply.test.ts` (26) e tutti i `GlobalDiceDisplay.*` (18 file, 137 test) verdi.

## Ritocchi della revisione
`console.log` tolto da `uuidEffettiIt.test.ts`. `parseUUIDAnnotation` prende il nome da ciò che segue `.Item.` (percorsi più lunghi, nomi con punto) e toglie le `\`; test nuovo (4 casi: percorso normale, con cartella, con backslash, EN invariato) scritto insieme al fix, **non visto rosso** separatamente (i casi con cartella e backslash fallirebbero col vecchio `parts[4]`).

## Nome che spariva («A Little Bird Told Me...», preesistente)
`cleanUuidReferences` (loader, `stripHtml`) prendeva l'ultimo segmento del percorso: per un nome che finisce con «...» è vuoto e in Sfoglia il nome spariva («Vedi e basta.»). Ora una funzione comune `uuidItemName` (nel parser, esportata) estrae ciò che segue `.Item.` ed è usata sia da `parseUUIDAnnotation` sia dal loader. Test (`uuidEffettiIt.test.ts`) sul percorso del loader (`stripHtml`) in IT («Me l'ha Detto un Uccellino...») e EN: **visto rosso** rimettendo il loader com'era. Nei dati questo rimando compare solo in un effetto di talento e in un diario (non nelle descrizioni caricate oggi): il difetto era latente.

## Rimandi ai diari senza etichetta (decisione del coordinatore)
`@UUID[…JournalEntryPage.<id>[#ancora]]` senza `{etichetta}` mostrava un id senza senso (loader: `<id>` o `<id>#ancora`; parser: l'id della cartella). Ora, in loader e parser ricco: con ancora si vede l'ancora leggibile («#quick-alchemy-benefits» → «quick alchemy benefits», uguale in IT e EN); senza ancora il rimando sparisce con lo spazio che lo precedeva (niente spazi doppi). `uuidItemName` resta solo per i rimandi `.Item.`; funzioni comuni `journalPageLinkText` e `dropAnchorlessJournalLinks` (parser, esportate, usate dal loader). Con etichetta non cambia nulla. Casi nei dati: ~8 (es. `Jkl5KOZih7MoMqAJ#quick-alchemy-benefits`, due pagine senza ancora). Test in `uuidEffettiIt.test.ts` (2, parser e loader, IT/EN, con anche un rimando etichettato): **visti rossi** («Vedi vx5FGEG34AxI2dow per i dettagli…»), poi verdi. I rimandi a `JournalEntry` non-pagina («Critical Hit Deck #49») non sono toccati.

### Revisione di 2a338b048
- **Munitions Machinist** (rimando con ancora «quick-alchemy-benefits»): IT «Ottieni i benefici di Alchimia Rapida» (etichetta `{Alchimia Rapida}` in feats.it.json, termine già in actions.it.json); EN «the Quick Alchemy benefits» con una correzione in `FEAT_DESCRIPTION_FIXES` (errataSystem.ts, non il JSON pf2e). In più `resolveJournalPageLinks` (parser, usata anche dal loader) non ripete la parola che segue un'ancora resa («quick alchemy benefits» + «benefits»), come `dropRepeatedLeadingWord` per i `@Damage`.
- **Paragrafi vuoti**: dopo aver tolto un rimando senza ancora rimasto solo nel suo `<p>` (Thrall, Runes, Kholo, Tripkee) il `<p></p>` vuoto viene tolto.
Test (3, in `uuidEffettiIt.test.ts`) **visti rossi** (`resolveJournalPageLinks is not a function`; «the quick alchemy benefits benefits»), poi verdi. `dropAnchorlessJournalLinks` rinominata `resolveJournalPageLinks`. 192 test pertinenti (errataSystem, uuid, parser, embedResolver, scansioni descrizioni, residui persistenti) verdi, tsc pulito.

## Test
- `uuidEffettiIt.test.ts` (3): Lama Succhiasangue base e Superiore, nessun prefisso inglese in nessuna categoria, nessuna intestazione inglese in armi/oggetti. **Visto rosso** prima del fix (1816 residui; Lama senza «Effetto:»).
- `persistentiItResidui.test.ts`: aggiunto il controllo Fuoco dell'Alchimista + assenza della vecchia forma. **Non visto rosso** (scritto dopo le modifiche ai JSON); le 18 frasi prima erano contate con grep (tabella).
- Checklist 14: grep nei test di `Madcap|Alchemist's Fire|Succhiasangue|danni da <tipo> persistent*|cleanUuidReferences|parseUUIDAnnotation`: lanciati WeaponOptionsModalStriking, fixQaI2Armi, fixQaIIris, sf2StrikingUnDado, parser, embedResolver, descriptionRawFormulaScan, descriptionResidualMarkupScan, monsterTextIt, glossarioVietati: 10 file, 317 test verdi. `tsc -b` pulito.

## Da ricontrollare nel browser
1. Sfoglia → Equipaggiamento → «Lama Succhiasangue» (base e Superiore): «Effetto: Lama Succhiasangue», nessuna riga inglese.
2. «Fuoco dell'Alchimista (Inferiore)»: «1 danno persistente da fuoco».
3. Una descrizione con più effetti (es. Bomba di Zolfo, un talento con «Effect:»): «Effetto: …» al posto di «Effect: …». «Trottola Scatenata»: «Effetto della Trottola Scatenata».

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna nuova: è la lezione già scritta in docs/lezioni/test-tipi-lint.md (resa in due percorsi), applicata a `@UUID`.
