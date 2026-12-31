# Residui UI 2 (difetti fuori lista QA n252)

## Esito
Fatto per i 4 punti; punto 3 corretto per la Fiamma Primordiale e per i casi uguali chiari, il resto dello scan è riportato come numero. Branch `claude/residui-ui-2` (da `origin/lavoro/migliorie-6`).

1. **Second Blessing, opzioni in inglese**: le opzioni sono riferimenti `Compendium.pf2e.classfeatures.Item.<Nome>`; `featPlanChoices.ts` (`optionLabel`) li risolveva solo per i talenti. Ora la voce di privilegio di classe usa `getClassFeatureNameIt` (Armamento Benedetto, Scudo Benedetto, Rapidità Benedetta, gli stessi nomi del modale delle benedizioni, già in `classFeatureNamesIt.ts`). Vale per ogni scelta che punti a un privilegio di classe, non solo per Second Blessing. Il «Blessed Swiftness al livello 3» usa la stessa etichetta della riga del piano (stessa funzione): non l'ho riprodotto separatamente, da ricontrollare.
2. **«Talenti concessi: Blessing»**: era il flag grezzo `blessing` del riferimento dinamico `{item|…rulesSelections.blessing}`. Nuovo `grantedFlagLabel.ts` (con le due etichette già esistenti dei talenti di abilità) e chiavi `featChoice.blessing` = Benedizione / Blessing in `en.ts` e `it.ts`. `FeatBrowser.tsx` lo usa.
3. **Fiamma Primordiale** (`8q9ylEH525g6XqFC`): «scoppio solare» → «<em>Scoppio Solare</em>», «accensione» → «<em>Accensione</em>». Scan di `equipment.it.json` (nomi di incantesimo citati con `@UUID` spells-srd nella stessa descrizione, cercati in minuscolo): **132 occorrenze**, di cui 37 nomi di più parole e 95 di una parola. Corrette le 15 occorrenze chiare di nomi di più parole usati come incantesimo: Puntura di Ragno, Luce Rivelatrice, Arma Spirituale (×4), Spia d'Ombra, Unione con le Piante (×5), Duplicare il Nemico, Calamità Fantasmatica. **Non toccate** (≈115): «palla di fuoco» (centro della palla di fuoco, 15: è l'area, non l'incantesimo), «muro di pietra», «muro di spine», «ali di drago» (l'oggetto/il disegno), «parlare con le piante», «scambio mentale» (pozione) e le parole singole (luce, scudo, paura, sonno, nebbia, guarigione…), dove il minuscolo è quasi sempre il nome comune. Serve una revisione a mano: vedi «Non verificato».
4. **Dialogo di eliminazione**: l'unica frase è `characters.deleteMessage` + `<strong>{nome}</strong>?` (IT «Sei sicuro di voler eliminare», EN «Are you sure you want to delete»). Il nome mancava quando il personaggio ha un nome fatto di soli spazi (`name || unnamed` lo lasciava passare). Ora `character.name?.trim() || t('character.unnamed')` nel pulsante e nel titolo della carta. Se il QA l'ha visto con un nome vuoto vero, il codice lo copriva già: caso non riproducibile, quindi ipotesi sugli spazi.

## File e comportamento
- `src/utils/featPlanChoices.ts`, `src/utils/grantedFlagLabel.ts` (nuovo), `src/components/desktop/FeatBrowser.tsx`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/pages/CharacterListPage.tsx`, `src/data/i18n/equipment.it.json`.
- Test nuovi: `featPlanChoices.secondBlessing.test.ts`, `grantedFlagLabel.test.ts`, `CharacterListPage.deleteName.dom.test.tsx`, `equipmentSpellNamesCase.test.ts`.

## Comandi eseguiti
- Test mirati dei 4 file nuovi: verdi (secondBlessing, grantedFlagLabel, equipmentSpellNamesCase, deleteName dom). `eslint` sui file toccati: pulito.
- `npx tsc -b`: nessun errore. `test:guardie: esito` tutto verde in 584 s.

## Checklist
1 test rosso prima: sì (vedi sotto). 2 EN e IT: sì (`featChoice.blessing` in entrambi). 3 nomi inglesi: sì, è il fix. 4 slug/_id: n.a. 5 livello: n.a. 6 situazionale: n.a. 7 dati salvati: n.a. 8 desktop e mobile: la riga del piano è la stessa su entrambe; il dettaglio talento è solo desktop (FeatBrowser). 9 doppia applicazione: n.a. 10 report fedele: sì. 11 regola: n.a. 12 advisor: n.a. 13-16: n.a.; lettori seguiti di `optionLabel`: piano desktop e mobile (stessa funzione).

## Test visti rossi prima del fix
- `featPlanChoices.secondBlessing.test.ts › in italiano…`: «Blessed Armament…» al posto dei nomi italiani.
- `CharacterListPage.deleteName.dom.test.tsx`: rossi 2 su 3 senza il `trim` (nome di soli spazi).
- `grantedFlagLabel.test.ts`: nato col modulo (rosso per modulo assente). `equipmentSpellNamesCase.test.ts`: scritto dopo la correzione dei dati; la scansione che l'ha motivato mostrava le frasi in minuscolo.

## Da ricontrollare nel browser
- Campione L8 con Second Blessing preso (italiano): nella scelta della benedizione le opzioni sono «Armamento Benedetto», «Scudo Benedetto», «Rapidità Benedetta» (non quella già presa); a 1440 e 375.
- Navigatore dei talenti, Second Blessing, dettaglio: sotto «Talenti concessi» compare «Benedizione».
- Fiamma Primordiale nel navigatore oggetti: «potenzia automaticamente Scoppio Solare / Accensione».
- Lista personaggi (tocco o hover): un personaggio con il nome fatto di soli spazi, elimina: la frase finisce con «Avventuriero sconosciuto?».

## Non verificato
- Altri flag dinamici in «Talenti concessi» restano grezzi in inglese (flag camelCase dei talenti: ~40 diversi, es. firstTactic, secondTactic, lesson, implement, divineAlly, deity): non tradotti perché richiedono termini nuovi; si aggiungono in `grantedFlagLabel.ts`.
- ≈115 occorrenze minuscole dello scan da classificare a mano (nome comune o incantesimo).
- Non riprodotto il «Blessed Swiftness al livello 3» come voce separata.
- Nessun CSS toccato.

## Termini nuovi
Blessing (flag) → Benedizione (già in «Benedizione del Devoto»).
