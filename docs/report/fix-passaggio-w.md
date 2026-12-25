# Fix dei tre «visto di passaggio» (branch `claude/fix-passaggio-w`)

Base `origin/lavoro/migliorie-6` a 10f0bdc4e. Origine: i tre punti elencati e non corretti in `fix-testi-regole-qa.md`.

## Esito

| Punto | Prima | Dopo |
|---|---|---|
| 1. Sanguinamento di Forza Animale | spunta sul tiro: l'1d6 entrava nel danno del critico come danno normale; `sourceIt` ripeteva importo e tipo | pulsante «Danno persistente (solo su colpo critico) 1d6 sanguinamento - Forza Animale», fuori dal totale e mai raddoppiato |
| 2. Carta dell'eidolon Drago | nessuna tradizione | «Tradizione: …» scelta dal giocatore (classe o Dedizione) |
| 3. «Bene Allenato» | nome IT sbagliato in `getActiveFeatBonuses`, senza lettori nell'app | funzione rimossa insieme a quelle che la leggevano |

### Regola del punto 1

- Testo del talento (JSON e Howl of the Wild): «when you critically hit with a claw or jaws attack from animal feature, you deal 1d6 persistent bleed damage».
- Player Core, «Doubling and Halving Damage»: «Benefits you gain specifically from a critical hit […] aren't doubled».
- L'asserzione di `rangerFeatEffects.test.ts` che chiedeva `{ dice: '1d6', critical: true }` descriveva il difetto: riscritta.

### Scelta del punto 2

Il modello del drago non ha una tradizione fissa. La carta la dice solo se il drago è l'eidolon del personaggio. Con la classe, senza scelta salvata, vale «Arcano» (lo stesso valore usato da abilità e modale dell'Evocatore). Con la Dedizione senza scelta non compare nulla (non dà nemmeno l'abilità).

### Scelta del punto 3

Rimossa invece di correggere il nome: `getActiveFeatBonuses`, `getSaveBonuses`, `getSkillBonuses`, `getBonusSummary` e `FeatBonus` erano usate solo dai test. L'app legge `getFeatModifiers`, e il nome italiano del distintivo viene da `translations.ts` («Esperto di Spettacoli»). I due test che usavano la funzione rimossa ora controllano `getFeatModifiers`, cioè il distintivo vero.

## File

- `src/utils/rangerFeatEffects.ts`: `persistentRoll` al posto di `dice` + `critical`; `sourceIt: 'Forza Animale'`.
- `src/i18n/it.ts`, `en.ts`: `ranger.animalFeature.hint` (parlava di una spunta sul tiro dei danni).
- `src/utils/summonerSpells.ts`: `getEidolonCardTradition`; `src/components/desktop/pets/EidolonView.tsx` la usa.
- `src/utils/activeFeatBonuses.ts`: resta solo `getFeatModifiers`.
- Test: `rangerFeatEffects.test.ts`, `PetsPanelEidolonCard.test.tsx`, `featLevelDetectors.test.ts`, `sf2AttiviEffetti.test.ts`.

## Comandi

- Test rossi prima della correzione (punti 1 e 2): 2 rossi, 54 verdi. Il punto 3 è una rimozione: nessun test rosso.
- Dopo: 7 file mirati, 125 test verdi; altri 6 file (dizionari, glossario, caratteri sospetti, modali di classe, evocatore), 95 verdi.
- Audit singolo `featSlugConstants` (quello che era diventato rosso nel giro precedente): 4 verdi.
- `docs/audit/overrides/ranger.json`: nota di Animal Strength allineata (parlava di modificatore opzionale sul tiro dei danni).

## Checklist

1. Test rosso prima del fix: sì per i punti 1 e 2; il 3 è una rimozione.
2. Stringhe in entrambe le lingue: sì (`ranger.animalFeature.hint`).
3. Nomi inglesi o slug nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: sì, i rilevatori usati li leggono entrambi e non sono cambiati.
5. Livello: sì, soglie invariate (test di livello di Animal Strength e Well-Versed).
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nuova.
7. Dati calcolati non salvati: sì.
8. Desktop e mobile: sì, viste a 1440 e 375.
9. Doppia applicazione: no, il lettore generico esclude già Animal Strength (`STRIKE_SLUG_DICE_READ_ELSEWHERE`).
10. Il report dice quello che fa il codice: sì.
11. Regola e casi limite: sì (talento sul manuale; Dedizione senza tradizione).
12. Advisor: sì (prima del lavoro e prima della consegna).
13. Estensione ad altri oggetti: il Potenziamento Persistente è segnalato sotto, non corretto.
14. Test dell'area: mirati, più `check:delegato` e `test:guardie`.
15. Tutte le strade dello stesso dato: sì (pulsante nella scheda e nella finestra del tiro).
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `src/utils/rangerFeatEffects.test.ts` › «1d6 persistent bleed on a critical hit only for the Animal Feature Strikes, with the feat».
- `src/components/desktop/PetsPanelEidolonCard.test.tsx` › «drago: la carta dice la tradizione scelta, con la Dedizione e con la classe».

## Verifiche nel browser (porta 5202, senza login, 1440 e 375, IT ed EN)

- Ranger L7 con Forza Animale, artigli e mascelle attivi: pulsante sui due Colpi nella scheda e nella finestra del tiro; nella finestra delle mascelle (schermata a 375) nessuna spunta del sanguinamento (lo garantisce anche `withoutPersistentRolls` nel test); testo d'aiuto nuovo (letto a 1440 e 375, IT ed EN); niente scorrimento orizzontale.
- Evocatore con eidolon Drago: «Tradizione: Primordiale · Abilità addestrate: Intimidire, Natura»; senza scelta «Arcano».
- Bardo con Esperto di Spettacoli: i tre distintivi dei tiri salvezza invariati.

Da ricontrollare nel browser: Dedizione dell'Evocatore con eidolon Drago e tradizione Occulto, scheda Compagni → «Tradizione: Occulto» (coperto dai test della carta, non visto nel browser).

## Controlli dopo il via del coordinatore

- `check:delegato -- --base origin/lavoro/migliorie-6`: `tsc -b` 0 errori, eslint pulito, fixture QA e test dei file cambiati verdi.
- test:guardie (completo): verde. Corsa principale 89 file (4988 verdi, 30 saltati), gruppo audit 12 file (160), isolati 3 file (14).

## Non verificato

Suite completa e build.

## Visto di passaggio, non corretto

- `utils/classFeatureStrikes.ts` (`persistentBoostTick`, circa righe 238-243), Persistent Boost dell'Inventore: importo e tipo stanno in `source`/`sourceIt`, quindi il pulsante del persistente li ripete (letto nel codice, non provato nel browser).

- `utils/__fixtures__/qaFixturesF.ts` (circa riga 347): la nota di una fixture chiama Well-Versed «Ben Addestrato»; il nome è «Esperto di Spettacoli». È solo un testo interno di prova, l'app non lo mostra.

## Decisioni richieste

Nessuna. Nessun nome italiano nuovo.
