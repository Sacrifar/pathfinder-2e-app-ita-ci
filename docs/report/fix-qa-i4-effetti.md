# Fix QA giro I-4 (riga 2c): «Effetto: Sulfur Bomb»

## Esito
Fatto. Branch `claude/fix-qa-i4-effetti` da `origin/lavoro/migliorie-6` (f0d8ea098). `test:guardie`: vedi in fondo.

## Causa
Il ripiego di `parseUUIDAnnotation` (dopo aver tolto il prefisso «Effect:»/«Spell Effect:»/«Stance:»/«Aura:») cercava il nome esatto in incantesimi, talenti, oggetti, azioni. L'effetto porta il **nome base** («Sulfur Bomb»), mentre i dati hanno solo gli oggetti con grado o variante («Sulfur Bomb (Lesser)» → «Bomba di Zolfo (Inferiore)»): nessuna corrispondenza, restava l'inglese. Lo stesso percorso serve la scheda (parser ricco) e Sfoglia (il loader delega a `parseUUIDAnnotation`): un solo punto da correggere.

## Correzione
- Nuova `getContentNameItByBase` (translations.ts): traduzione del nome base di un'entità che i dati hanno solo con un qualificatore tra parentesi (grado o variante), senza il qualificatore; indice per categoria, ricostruito quando i nomi (caricati in modo pigro) cambiano.
- Il ripiego prova: nome esatto → nome con le «parolette» del titolo in minuscolo («Follow The Expert» ← «Follow the Expert») → nome base di un oggetto/talento/incantesimo/azione/**background** con qualificatore («Bomba di Zolfo», «Manette», «Corona dell'Istinto», «Antidoto»…). Il qualificatore dell'effetto («(Success)»…) resta gestito come prima.

## Scansione («Effetto: <nome inglese>» residui)
Sui rimandi a oggetti-effetto senza etichetta di tutti i `*.it.json` (1521 nomi distinti, 1822 occorrenze), contando quelli che escono ancora col nome inglese:
| | nomi distinti | occorrenze |
|---|---|---|
| prima | 225 | 461 |
| dopo | 169 | 292 |
Sulle descrizioni caricate dal loader, per i nomi che coincidono con un'entità nota (euristica sul nome inglese): 163 occorrenze (57 nomi) → 6 (Schadenfreude, Feyfoul ×3, Qat (Stage 1), Azarim: nomi propri la cui traduzione è identica).

**Suffissi (decisi dal coordinatore)**: «<oggetto> - Armor» → «<oggetto IT> - Armatura», «- Weapon» → «- Arma», «- Melee Weapon» → «- Arma da Mischia», «- Ranged Weapon» → «- Arma a Distanza» (stesso trattino), con l'oggetto tradotto per ripiego; se l'oggetto non ha traduzione resta tutto in inglese (niente testo misto). Nei dati i suffissi ricorrenti sono solo questi quattro (67 «Armor», 46 «Weapon», 3 «Ranged Weapon», 3 «Melee Weapon»; nessun «Shield» o altro): tutti i 41 nomi suffissati ora escono tradotti (es. «Effetto: Sfera d'Argilla - Armatura», «Sigillo del Domatore - Arma da Mischia»).

**Conteggio finale**: prima 225 nomi / 461 occorrenze; dopo il ripiego sul nome base 169 / 292; dopo i suffissi **129 nomi / 173 occorrenze** senza nessuna traduzione da cui ripiegare (effetti senza oggetto/talento omonimo: Parry, Bickering Family, Assisted Flight…). Elenco completo aggiornato in `docs/report/fix-qa-i4-effetti-senza-traduzione.txt`; tradurli è un seguito (lotto a parte), non in questa PR.

## Revisione di #221
- **Bassa (prestazioni)**: `getContentNameItByBase` faceva `Object.keys(names)` a ogni rimando solo per confrontare la dimensione. Ora un contatore di versione (`getContentTranslationsVersion`, in `i18n/index.ts`, incrementato da `loadContentTranslations` dopo ogni `Object.assign`; `bumpContentTranslationsVersion` per chi riempie i nomi a mano nei test) decide quando ricostruire l'indice; nessuna copia di chiavi per chiamata. Test: 50 chiamate di seguito → 0 `Object.keys` sui nomi; dopo un bump l'indice si aggiorna.
- **(a)** Nell'indice dei nomi base si usano solo le traduzioni che hanno anch'esse il qualificatore tra parentesi: «Spirit-Singer (Handheld)» → «Cantaspiriti Portatile» (qualificatore dentro il nome) non fa più da nome base; «Spirit-Singer» si trova per nome esatto («Cantaspiriti»).
- **(b) Everair Mask**: nei dati i nomi dicevano «Maschera Everair» ×3 (Inferiore, Superiore, Maggiore) e «Maschera Aerea» ×1 (Moderata); nei testi «maschera everair» 6 volte e «maschera aerea» 2 (nella descrizione, come nome comune generico «una maschera aerea sfrutta…», non come nome dell'oggetto). Allineato alla più usata: «Maschera Everair (Moderata)». L'indice sceglie comunque la traduzione più frequente tra i gradi.
- Test: `src/data/contentNameByBase.test.ts` (5), **visti 4 rossi** (50 `Object.keys`; `bumpContentTranslationsVersion` mancante; «Cantaspiriti Portatile» come base; 2 traduzioni di Everair), poi verdi.

## Test
- `uuidEffettiIt.test.ts` (+1 per i suffissi: Armatura, Arma, Arma da Mischia, Arma a Distanza, oggetto senza traduzione, EN invariato; **visto rosso** «Effetto: Clay Sphere - Armor»).
- `uuidEffettiIt.test.ts` (+2): `parseUUIDAnnotation` «Effect: Sulfur Bomb» → «Effetto: Bomba di Zolfo» (e «Antidote» → «Antidoto», EN invariato); descrizione di «Sulfur Bomb (Lesser)» nel loader contiene «Effetto: Bomba di Zolfo» e non «Sulfur Bomb». **Visti rossi** rimettendo il parser com'era («Effetto: Sulfur Bomb»), poi verdi.
- Checklist 14: grep nei test di `Effetto: `/`parseUUIDAnnotation`/`Item.Effect`: lanciati 19 file (341 test), tra cui GMEffectApplyPopover, allyBuffCatalogC2, glossarioVietati, gmCombatantStats, auraSelfEffects, bestiaryFamilies, gmEffectApply, parser, regeneration, i18n: verdi. `tsc -b` pulito.

## Da ricontrollare nel browser
1. Sfoglia → Equipaggiamento → «Bomba di Zolfo (Inferiore)»: «Effetto: Bomba di Zolfo».
2. Altri oggetti con grado/variante: «Antidoto», «Pozione di Resistenza…», «Manette», «Corona dell'Istinto»: «Effetto: <nome italiano>».
3. Un effetto senza traduzione (es. Parry): resta «Effetto: Parry» (elenco nel file .txt).

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna.
