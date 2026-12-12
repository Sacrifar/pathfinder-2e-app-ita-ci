# Fase 5, seguiti L5-2 / L5-C3 (2026-11-14)

Esito: due punti chiusi, test verdi. Nessun bug del motore emerso. Niente commit (worktree condiviso).

## Punto 1, Monaco: l'incantesimo qi passato per nome (`specs/monk.ts`)
- Difetto: `prepare` passava `choices: [spell.id]`, ma il motore legge l'incantesimo da `choiceMap.qiSpell` per NOME (`archetypeSpellFeats.ts`, ChoiceKind `qiSpell1` → `getSpellIdByName`). Il PG non aveva quindi alcun incantesimo qi e il test restava verde ugualmente (il grado/CD degli incantesimi non distingue).
- Fix: `choiceMap: { qiSpell: spell.name }`; in più `prepare` ricalcola il PG e si ferma con un errore se `spellcasting.focusSpells` non contiene Inner Upheaval (àncora sul risultato, non sull'ingresso).
- Frase del manuale/descrizione implementata: Qi Spells, "key spellcasting attribute is Wisdom" (PC2 ~7420; invariata). Il talento sceglie il proprio incantesimo qi (`flag: qiSpell`, test esistente `archetypeSpellFeats.test.ts:189`).
- Prova (mutazione eseguita e ripristinata): rimessa la forma vecchia `choices: [spell.id]` → `referenceCharacters.test.ts` rosso con "Il PG Monaco non ha Inner Upheaval tra i focus (trovati: nessuno)"; con `choiceMap` verde. Togliere del tutto il talento dà lo stesso rosso (stesso controllo).
- `docs/report-fix/f5-L5-2.md:31` corretto: la frase "il PG ha il talento … con Inner Upheaval" era falsa prima del fix; ora dice com'è passato e che c'è il controllo.

## Punto 2, round-trip con un talento di livello > 1 (`levelRoundTrip.test.ts`)
- Aggiunto il gruppo "talento di livello 3 (Toughness) sul Guerriero: salita e discesa" (registrato solo se esiste la spec `fighter`). Toughness preso a L3 (`{featId: rawId, level: 3, source:'general', slotType:'general'}`) sul PG di L20; si scende a 10/5/1 con solo `level` + `recalculateCharacter` e si risale a 20.
- Attesi scritti a mano dalle àncore del Guerriero: PF = àncora + livello (frase: "Increase your maximum Hit Points by your level", Player Core, Toughness) solo da L3 in su; a L1 PF = àncora senza bonus. Il talento resta in `character.feats` (uguale all'originale, `toEqual`) a ogni livello e dopo la risalita; risalendo a L20 i PF tornano àncora + 20 = quelli di partenza.
- Prova (mutazione eseguita e ripristinata): con il talento a `level: 1` (cioè senza il filtro per livello, il motore lo conta a L1) i due test di L1 diventano rossi (PF = àncora + 1); con `level: 3` verde.
- Tolto il campo `hpCurrentMax` raccolto e mai confrontato da `snapshot`.

## Fleet (`ancestryFeatDeltas.test.ts`, `f5-L5-C3.md`)
Il brief indicava "frase alla riga 4158": verificato nel Player Core, la riga 4158 è **Nimble Elf** (talento d'ascendenza, "Your muscles are tightly honed. Your Speed increases by 5 feet"), non Fleet. Fleet generico: intestazione riga ~19744, testo riga 19747 ("You move more quickly on foot. Your Speed increases by 5 feet."), tabella riepilogativa riga 19254 ("Fleet 1 — Increase your Speed by 5 feet"). Corretti commento del test e riga del report con queste tre righe e la nota su 4158.

## Verifiche
- `npx vitest run src/utils/__reference__` → 7 file, 234 test verdi, sia prima delle mutazioni sia dopo il ripristino.
- `npx tsc -b` pulito; `npx eslint` sui 3 file toccati pulito; `npm run check:delegato -- --shared --allow …` VERDE (2 avvisi "fuori area", `docs/BUG-REGISTRO.md` e `docs/HANDOFF.md`, non toccati da me).
- Aggiunta una riga in `docs/LEZIONI-AGENTI.md` (choiceMap per nome; riga 4158 = Nimble Elf).

## Da ricontrollare nel browser
Niente: solo test e documentazione.

## Non verificato
Suite completa (compito del coordinatore). Il Monaco ora ha un incantesimo focus reale: `focusPoints`/riga focus nella scheda non sono confrontati dal test di riferimento (che guarda solo CD e attacco), da valutare in L5-0/QA.
