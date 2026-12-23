# Seguiti buff 3, lotto U: incantesimi (righe e pannelli)

Branch di lavoro: quello di questo worktree (nato da `fix/seguiti-buff-3`, 9aa2f01d). Stato: tutti e 3 i punti implementati, test mirati scritti.

## U1: PsychicAmpPanel, danno senza `resolveSpellDamage`: FIX
- Causa: `PsychicAmpPanel.renderNumerics` mostrava e tirava `numeric.value(rank)` (solo i dadi dell'amp), senza Psiche scatenata né buff ai danni.
- Fix: nuova util `src/utils/psychicAmpDamage.ts` (`resolveAmpNumericRoll`) che passa il valore da `resolveSpellDamage` (stesso pool di stato delle righe: vale il più alto fra Psiche scatenata e buff). Il pannello mostra e tira la formula risolta (regex del bottone Tira estesa a `NdM±K`).
- Eccezioni volute (restano dadi puri): voci "Danno extra rispetto al non potenziato" (sono solo la differenza di dadi: il danno base lo tira la riga dell'incantesimo, che ha già i bonus, quindi il bonus finirebbe due volte), "Danno di precisione" (il bonus di stato non vale sulla precisione), spargimento / aura / persistente (già esclusi da `resolveSpellDamage`/`kind`).
- Descrizione/regola: Psiche scatenata, "+2 × rango di stato ai danni iniziali" (`getUnleashPsycheSpellDamageBonus`, già usata dalle righe).
- Test: `src/utils/psychicAmpDamage.test.ts` (Gelo a rango 4 con Psiche: `9d4` → `9d4+8`; senza Psiche invariato; buff +1 + Psiche → +8 non +9; uguale a `resolveSpellDamage`; extra/precisione/spargimento senza bonus).

## U2: azioni della variante condivise riga di classe / riga innata: FIX
- Causa: `variantActions` (stato del pannello) era chiavato per `spell.id`; la riga di classe (`SpellRow`, con il menu 1/2/3 azioni) e il tiro dalla riga innata (`handleOpenDiceBoxForSpell(..., 'other')`) leggevano la stessa chiave: cambiare le azioni sulla riga di classe cambiava il tiro dell'innato.
- Fix: `src/utils/spellVariantKey.ts` (`spellVariantKey(id, castSource)`): la riga di classe resta `spell.id`, le righe innate/oggetto usano `innate:<id>`. `handleOpenDiceBoxForSpell` legge la chiave in base a `castSource`.
- Nota di comportamento: la riga innata non ha menu azioni (non ne aveva), quindi il suo tiro ora è sempre la variante a 1 azione (coerente con la formula mostrata nella sua colonna Danno). Prima "ereditava" per caso la scelta della riga di classe. Se si vuole un menu azioni anche sull'innato è un lavoro a parte (decisione di design).
- Test: `src/utils/spellVariantKey.test.ts` (chiavi diverse; Guarigione a 2 azioni sulla riga di classe lascia l'innato a 1 azione).

## Giro di correzione dopo la revisione opus (secondo commit)
1. BLOCCANTE competenza innati: la mia prima versione filtrava per tradizione, ed è SBAGLIATO. Player Core (incantesimi innati, p. 298): "When you gain an innate spell, you become trained in the spell attack modifier and spell DC statistics. At 12th level, these proficiencies increase to expert... Charisma is your spellcasting attribute modifier for innate spells"; Foundry usa max(rank, rank base) e la competenza più alta del personaggio senza guardare la tradizione. Corretto `innateSpellStats.ts`: `getInnateSpellProficiency` = max(addestrato / esperto dal 12°, competenza di classe, `archetypeEntry`, `archetypeCasting`), nessun filtro di tradizione (il parametro `tradition` resta ma è ignorato, per i chiamanti esistenti `graveSpellEffects`/`necromancerThrallModel`). Tolta `getInnateStatTraditions`; la striscia è di nuovo una sola per gli innati a Carisma (`getInnateEntryStats(character, {})`), il tiro usa la stessa funzione.
   - Test in `innateSpellStats.test.ts`: Mago L7 esperto (Int) con Lancia Divina (Car) → Car + esperto (+13 / CD 23); Chierico divino L5 esperto → +11 / CD 21 (invariato); classe maestro → maestro anche per un'altra tradizione; non incantatore L5 → addestrato, L12 → esperto; voce con caratteristica propria (Int) la usa. Il test precedente (+7 / CD 17) era sbagliato ed è sostituito.
   - Test fuori elenco aggiornato: `classSpells.test.ts` ("uses the higher rank when a class already casts that tradition") fissava la vecchia regola per tradizione (primal → expert con Mago maestro); ora atteso `master` per ogni tradizione. È la stessa decisione di regola ribaltata (fonte: testo del manuale sopra), non un adattamento per il verde.
2. Telekinetic Rend "Danno per tipo": escluso dal bonus (si tira una volta per tipo, il bonus entrava due volte). Test in `psychicAmpDamage.test.ts`.
3. `SpellRow.tsx`: usa `spellVariantKey(spell.id)` invece della chiave scritta a mano.
4. Selettore azioni sulla riga innata: nuovo componente condiviso `SpellVariantSelect.tsx` (stesso markup che prima era inline in `SpellRow`), usato da riga di classe e riga innata; l'innata scrive su `spellVariantKey(id, 'other')`. Nuova util `getRowSpellVariant(spell, variantActions, castSource, castRank)` (in `spellVariantKey.ts`) usata dalla riga innata (danno + nota "+8 cura") e dal tiro (`handleOpenDiceBoxForSpell`): riga e tiro leggono la stessa variante. Test in `spellVariantKey.test.ts` (Guarigione innata a 2 azioni = +8 cura; la riga di classe non si muove e viceversa; Force Barrage 3 dardi; incantesimo senza varianti → null). Nota: questo sostituisce la nota di U2 "l'innato è sempre a 1 azione".
   - Avvisi di `check:delegato` (non bloccanti): `style={{}}` nel selettore (`marginRight: 4`, spostato tal quale da `SpellRow`) e nelle righe già esistenti di `PsychicAmpPanel` (solo rientrate).

## U3: Lancia Divina innata (Lucertoloide Makari): striscia "+11 / CD 21" contro finestra dadi "+10 / CD 20": FIX (giusto è il valore dell'innato)
> Aggiornamento: la parte "competenza della tradizione dell'innato" qui sotto è SUPERATA dal giro di correzione sopra (la competenza non dipende dalla tradizione; resta valido: Carisma, e tiro = striscia).
- Regola (Player Core, incantesimi innati): addestrato in attacco e CD d'incantesimo, esperto dal 12; caratteristica Carisma salvo diversa indicazione della fonte; la competenza vale per tradizione (si prende la più alta fra l'innato e la competenza di classe NELLA STESSA tradizione). Codificato in `innateSpellStats.ts`.
- Causa: due calcoli diversi.
  1. La finestra dadi dell'innato usava le statistiche della CLASSE (`spellcasting.keyAbility` + `spellcasting.proficiency`), cioè la caratteristica e la competenza di classe anche per un incantesimo innato di un'altra caratteristica/tradizione.
  2. La striscia in cima alla sottotab usava `getInnateSpellStats(character, spellcasting.tradition)`: la competenza della tradizione della CLASSE per qualunque innato, anche se l'innato è di un'altra tradizione (es. classe arcana, Lancia Divina divina → competenza arcana invece che addestrato).
- Fix: `getInnateEntryStats(character, entry, tradizioneDiRipiego)` in `innateSpellStats.ts` (tradizione dell'innato, Car o la caratteristica della fonte) usata (a) dal tiro dalle righe innate (attacco, CD, e modificatore per "danno pari al modificatore" via `rollKeyMod`), (b) dalla colonna Danno della riga innata, (c) dalla striscia. La striscia ora è una per tradizione degli innati a Carisma (`getInnateStatTraditions`; con più strisce compare "(Divina)" ecc. accanto all'etichetta; con una sola resta com'era). Per i non incantatori l'intestazione (`spellcasting`) conteneva già le stats innate: il tiro non cambia (`hasClassSpellcasting` falso → statistiche di prima).
- Non toccato: le righe "Concessi da oggetti" (`itemSpellRows`) continuano a usare le statistiche di classe (non sono innati di retaggio; CD/attacco dell'oggetto sono un altro tema).
- Test: `src/utils/innateSpellStats.test.ts`, blocco "innato di retaggio ... su un incantatore di classe": classe arcana (Int, esperto) → Lancia Divina innata = Car + addestrato (+7 / CD 17), mentre la vecchia striscia dava la competenza arcana (+11); classe divina (Sag, esperto) → Car + esperto (+11 / CD 21); una striscia per tradizione senza duplicati; caratteristica della fonte rispettata.
- NON riprodotto sul personaggio utente originale (non ho la sua scheda): le cifre 11/21 e 10/20 del brief sono coerenti con i due scenari sopra (classe divina → striscia Car+esperto = 11, finestra con la caratteristica di classe = 10), ma la verifica sul PG reale resta nel browser.

## Comandi eseguiti e risultati
- `npx vitest run psychicAmpDamage innateSpellStats spellVariantKey`: 14 test verdi (3 file).
- `npx vitest run classSpells spellRollModifiers psychicAmps` (esistenti, regressione): 92 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sugli 8 file toccati: 0 problemi.
- `npm run check:delegato -- --base fix/seguiti-buff-3 --allow "<file del lotto>"`: ESITO VERDE.

## NON verificato
- Nessun test di componente su `SpellsPanel` (troppo pesante da montare): il collegamento riga → `handleOpenDiceBoxForSpell(..., innateEntry)` e le strisce per tradizione sono provati solo via le util e via tsc/lint; vanno guardati nel browser (sezione sotto).
- Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda con Psichico (Psiche scatenata attiva), tab Incantesimi → Amp: le voci di danno (es. Gelo `9d4+8` a rango 4) coincidono con la colonna Danno della riga del trucchetto; il pulsante Tira tira la formula con il bonus.
2. Scheda con un incantatore di classe + retaggio Lucertoloide Makari (Lancia Divina innata): sottotab Innati, striscia "Attacco / CD" = finestra dadi dell'innato (clic sull'icona azioni della riga). Provare classe arcana (striscia con tradizione divina) e classe divina.
3. Guarigione sia in repertorio di classe sia innata (retaggio/oggetto con Guarigione): scegliere 2 azioni sulla riga di classe e aprire la finestra dadi dalla riga innata: deve restare la variante a 1 azione.
