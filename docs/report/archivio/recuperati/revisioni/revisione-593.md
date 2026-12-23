# Revisione PR #593 (claude/fix-qa-n257-testi, 132299d9b)

Diff rivisto contro `ddece5be0`, cioè `lavoro/migliorie-6` con la #591 già unita: le modifiche della #591 nel branch non sono di questa PR. Sola lettura: niente test, niente browser. Regola verificata su Guns & Gears (Remastered).

## RIEPILOGO
**0 alte, 0 medie, 5 basse** (B5 preesistente, fuori lista).

## Basse

### B1 — Il grado del materiale dentro la parentesi si legge male
- `weaponName.ts` (`italianItemName`): ogni parentesi interna viene tolta (`q.replace(/\s*\(([^()]*)\)/g, ' $1')`). Per le rune va bene: «Colpo Potente (Superiore)» → «Colpo Potente Superiore». Per il materiale no: il suffisso è « (Grado alto)» / « (Grado basso)» (`MATERIAL_GRADE_SUFFIX`, `weaponName.ts:18-21`). Risultato: «Spada Lunga +2 (Colpo Potente, Ferro Freddo Grado alto)». Vale anche per armature e scudi (`materialGradeSuffix` in `armorName.ts` / `shieldName.ts`).
- Fix: nel ramo italiano rendere il grado come «di grado alto» / «di grado basso». Per esempio un `MATERIAL_GRADE_INLINE_IT` usato solo da `italianItemName`, oppure il suffisso passato come parola. Risultato: «(Colpo Potente, Ferro Freddo di grado alto)». Aggiungere un caso al test di `weaponName`.

### B2 — Due copie uguali: «(2)» dopo la parentesi delle rune
- `inventoryData.ts` `getInventoryEntryOptions`: alle copie aggiunge `${name} (${n})`. In italiano ora viene «Spada Corta +2 (Colpo Potente) (2)», con due parentesi di fila. Il numero sembra una runa, o la parentesi sembra non chiusa. Si vede nei menu a tendina di Esemplare (arma legata) e Inventore.
- Fix: «Spada Corta +2 (Colpo Potente) – 2». In alternativa, il numero dentro un'etichetta separata (per esempio « · 2»), solo in italiano oppure in tutte e due le lingue.

### B3 — Fucile Ragno, frase generica: ordine delle parole
- `pf2eAnnotationParser.ts` `perWeaponDie` restituisce «1d4 + 1 per dado di danno dell'arma». Poi `italianPersistentDamage` aggiunge «danni persistenti da veleno» dopo i dadi. Risultato: «1d4 + 1 per dado di danno dell'arma danni persistenti da veleno». In inglese: «1d4 + 1 per weapon damage die persistent poison damage». La formula è giusta, ma la frase va riletta due volte.
- Questa resa l'ho ricostruita leggendo il codice, non l'ho eseguita: va guardata in Sfoglia.
- Fix: dare all'espressione un contorno che la chiuda. Per esempio «(1d4 + 1 per dado di danno dell'arma)», oppure in italiano «1d4 più 1 per ogni dado di danno dell'arma», seguito da «danni persistenti da veleno». In inglese: «(1d4 + 1 per weapon damage die)».

### B4 — Mente Cosciente: una forma al plurale
- `classSpecializationDescriptionsIt.ts:85` (Presa Distante): «i tuoi Proiettili Telecinetici possono volare molto più lontano». Il nome dell'incantesimo in `spells.it.json` è «Proiettile Telecinetico»: il brief chiede nomi identici. Tutte le altre forme coincidono: Mano Telecinetica, Individuazione del Magico, Guida, Morso Gelido, Accensione, Stordimento, Messaggio, Parvenza, Scudo, Dardo di Fase, Passo Deformante, Tunnel Tesseratto, Schermo Vettoriale, Palla di Fuoco.
- Fix: «il tuo Proiettile Telecinetico può volare molto più lontano».

### B5 (preesistente, fuori lista) — «penalità di oggetto -N» senza «di»
- `equipment.it.json:6881, 7093, 7153, 9552`: «penalità di oggetto -2 / -3». La PR uniforma il Cappuccio e `it.ts` a «penalità di oggetto di –N», ma queste quattro restano con l'altra forma.
- Fix: «penalità di oggetto di –N», nello stesso giro. Se esiste una regola nei termini vietati, aggiungere anche questa forma.

## Punto 1 — Schema unico dei nomi
**Chi compone il nome.** Tutto passa da `getEnhancedWeaponName` / `getEnhancedArmorName` / `getEnhancedShieldName`, e da lì a `italianItemName` solo se `language === 'it'`. L'inglese è invariato: il ramo nuovo esce prima di `parts.push(baseName)`.

**Chi lo usa** (ricerca di tutti i chiamanti nel codice dell'app):

| dove | file | come |
|---|---|---|
| Colpi | `strikeData.ts:356` | `getEnhancedWeaponName` |
| Armi | `WeaponsPanel.tsx:292, 321, 354` | nome mostrato e nome salvato in `entry.name` nella lingua dell'interfaccia |
| Difese | `DefensePanel.tsx` (10 chiamate) | armatura e scudo; salvato in inglese |
| Inventario, dettaglio | `GearPanel.tsx`, `inventoryData.ts` | `getInventoryItemName` / `getRecomposedItemName` |
| Vendita | `GearSellSection.tsx` | idem |
| Attivazioni | `ItemActivationsSection.tsx` | idem |
| Opzioni arma | `WeaponOptionsModal.tsx` | idem |
| Esemplare, Inventore | `ExemplarModal.tsx:621`, `InventorModal.tsx:465, 735` | `getRecomposedItemName` |
| GM | `SessionQueue.tsx` | idem: ricompone nella lingua di chi guarda |
| Stampa | `printSheet.ts`, `printInventory.ts` | idem |
| Blocco statistiche | `statBlock.ts:40` | sempre `'en'` |
| Audit K9 | `k9InvariantsLib.ts:293` | non eseguito |

**Nessuno riconosce l'oggetto dal nome composto.**
- Tutti i nomi si ricompongono da `id`, `runes` e `customization`.
- Ho cercato confronti e analisi di `.name` delle voci di equipaggiamento (`=== x.name`, `match`, `split`, `startsWith('+')`, `includes`). Restano solo: ricerche nei cataloghi per nome inglese, contenitori riconosciuti da «backpack/pouch», monete, bacchette. Nessuno di questi tocca armi, armature o scudi composti.
- `inventorWeapon.ts:192-197` confronta il nome salvato in passato con `entry.name` salvato, cioè due valori vecchi e stabili, con ripiego sul nome di catalogo. Lo schema nuovo non lo influenza.

**Schede salvate prima e condivisione.**
- `entry.name` vecchio («+2 Colpo Potente (Superiore) Spada Lunga») resta nel JSON, ma nessuna vista lo mostra per armi, armature o scudi: tutte ricompongono, e `oldSavedItemName.test` lo copre, nomi delle tre generazioni precedenti compresi.
- Export/import, condivisione e cloud trasportano i dati, non il nome ricomposto: chi riceve ricompone nella propria lingua.
- Un nome scelto a mano (`customName`) resta com'è.

**Test.** I 12 test cambiati aspettavano il vecchio ordine italiano; le attese nuove seguono lo schema. Il test `DefensePanelStoredName` conferma che il nome salvato resta inglese.

## Punto 2 — Fucile Ragno
- **Regola.** Guns & Gears (Remastered), riga 10939: persistent poison damage «equal to 1d4 + the number of weapon damage dice». La stessa formulazione c'è per il Drake Rifle (riga 10861). Foundry: `@Damage[(1d4+@item.system.damage.dice)[persistent,poison]]`. Il numero di dadi dell'arma è 1 più i dadi della runa Colpo Potente: +2 con Colpo Potente, +3 Superiore, +4 Maggiore.
- **Codice.** `weaponDiceText.ts`: `own = parseInt(weapon.damage)` vale 1, più `getStrikingDice`, che tiene conto anche di chi aggiunge dadi a modo suo (Inventore e simili). Prende il maggiore fra la runa della voce e quella incorporata, così «Spider Gun (Major)» arriva a 1d4+3. Il test copre +2, +3, +4 e il Maggiore.
- **Dove si vede.** I numeri compaiono solo nel dettaglio di un'arma dell'inventario, in `GearPanel` (desktop e telefono: `SheetTabContent` usa lo stesso pannello). Altrove c'è la frase generica, scritta dal parser: in Sfoglia e nel testo semplice (`stripHtml` → `cleanDamageReferences` → `parseDamageAnnotation`), compresa la scelta di una nuova arma in `WeaponsPanel:1014`. Corretto. Vedi B3 per la frase.
- **Drake Rifle e Hydrocannon.** Hanno l'annotazione con l'etichetta `{…}` a parole e restano invariati. `UNLABELLED` le esclude con `(?!\{)`.
- Il Fucile Ragno non ha una descrizione italiana in `equipment.it.json`: in italiano il testo resta quello inglese, con la frase generica in italiano dentro. Stato preesistente.

## Punto 3 — Mente Cosciente
- Nessuna «Mente Conscia» rimasta nel codice mostrato: modali Psichico e archetipo, `it.ts`, `translations.ts`. Restano solo i titoli di due test.
- Nomi di incantesimo maiuscoli nelle sei menti e in `psychic.ts`. Le forme rimaste minuscole sono usi comuni: «lo scudo si abbassa», «un messaggio speciale» (Evocatore), «mani telecinetiche». La guardia `psychicMindSpellCase.test.ts` è valida. Eccezione: il plurale di B4.

## Punto 4 — Testi
- Rune: «Ingombro», «L'Ingombro», 15 volte «un bonus di oggetto di +N».
- Cappuccio e `weapons.improvisedHint`: «penalità di oggetto di –N».
- Spadaccino: «Intrattenere», «Furto» (3 talenti più `swashbucklerPanache.ts`), «il privilegio di classe Panache», «Sfrecci con eleganza tra i combattenti».
- Traboccare dell'Essenza: tolta la frase «All'8° livello…»; resta la parentesi generata.
- Corretti tutti. Restano solo le forme di B5.

## Da ricontrollare nel browser
1. Fixture `O3S3-guerriero-rune-armatura-scudo-L8` in italiano, scheda a 1440 e a 375:
   - Colpi: «Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore)»;
   - Difese: «Corazza +2 (Resiliente)» e «Scudo d'Acciaio (Animata)»;
   - i nomi lunghi non escono dal riquadro.
2. Stessa fixture: inventario (righe e dettaglio), vendita, stampa della scheda e dell'inventario. Stessi nomi e nessun taglio a metà parola.
3. Stessa fixture in inglese: nomi identici a prima («+2 Striking Flaming Greater Frost Shortsword»…).
4. Un'arma con materiale di grado alto (per esempio Ferro Freddo, grado alto) in italiano: oggi «(…, Ferro Freddo Grado alto)», vedi B1.
5. Esemplare → arma legata, o Inventore, con due copie uguali della stessa arma con rune: menu «… (Colpo Potente) (2)», vedi B2.
6. GM: pannello di un giocatore con un'arma con rune, con il GM in italiano e il giocatore in inglese (e viceversa). Ognuno vede l'ordine della propria lingua.
7. Scheda salvata prima della PR con un'arma «+2 Colpo Potente (Superiore) Spada Lunga»: si mostra «Spada Lunga +2 (Colpo Potente Superiore)».
8. Fucile Ragno nello zaino: dettaglio 1d4+2 con Colpo Potente, 1d4+3 con Superiore; «Fucile Ragno (Maggiore)» senza rune aggiunte: 1d4+3. In Sfoglia, IT ed EN: la frase generica (rileggere l'ordine, B3).
9. Psichico, Mente Cosciente: finestra «Scelta» e privilegio, sei menti, a 1440 e a 375. Nomi di incantesimo maiuscoli, «Mente Cosciente» nel titolo.
10. Spadaccino: finestra di classe e d'archetipo, «Intrattenere», «Furto», «privilegio di classe Panache».

## Non verificato
- Test, `tsc`, guardie e audit K9 non rilanciati. Il delegato riporta test:guardie verde prima dell'ultimo commit (Fucile Ragno): dopo quel commit non è stato ripetuto.
- La frase di B3 è ricostruita dal codice, non eseguita.
