# Revisione PR #684 — `claude/fix-testi-regole-qa` (5cc11e955 su 49c708b65)

Contenuto: Cercatore di Verità (tradizione, Intelligenza, trucchetto del Ricercatore Arcano), Incantesimi del Qi, Furia di Sangue ripetuta, specializzazione critica, Intimidazione Furiosa, abilità dell'eidolon Drago, gruppi d'armi del Guerriero, sigla WV.

## Verdetto
**Approvata nel codice: 0 alte, 0 medie, 0 basse.** Per l'unione serve una decisione: il termine nuovo (sotto).

## Decisione richiesta
- **Raging Intimidation → «Intimidazione Furiosa»** (prima «Intimidire Furiosa», sgrammaticato). È un termine italiano nuovo, va approvato.
  - Coerente con gli altri talenti: «Sguardo Intimidatorio», «Prodezza Intimidatoria», «Colpo Intimidatorio».
  - Il glossario fissa «Intimidire» solo per il nome dell'abilità.
  - Nessun'altra occorrenza del vecchio nome nel repo (`git grep`).

## Regola verificata (Eldritch Researcher, Pathfinder #164: non c'è tra i manuali txt, quindi letta sulle description JSON)
- **Dedizione:** «a single arcane or occult cantrip of your choice» e «If you weren't already, you become trained in that tradition's spell DCs and spell attack rolls with Intelligence». L'abilità, Arcano o Occultismo, si sceglie a parte (ChoiceSet `eldritch`).
  - La PR legge la tradizione solo da una scelta che sia esattamente `arcane` o `occult`, quindi «occultism» non viene confuso con la tradizione; senza scelta usa arcana.
  - Con una classe che lancia già quella tradizione tiene la caratteristica della classe (`keepsClassAbility`).
  - La competenza resta comunque la più alta del personaggio: `getSpellcastingStats` prende il massimo con `getSpellBaseProficiency` (`spellStats.ts:66-74`). Un Bardo esperto lancia il trucchetto occulto da esperto, come chiede «if you weren't already».
- **Seeker of Truths:** «a focus spell of the same tradition as your cantrip from Eldritch Researcher Dedication». La PR lo applica, e anche l'Advanced, con `archetype: 'eldritch-researcher'`. Il Punto resta `pool: 'add'` (come nella #680).

## Controllato
- **Furia di Sangue:** `sourceIt` è senza importo; il tasto del danno persistente stampa già importo e tipo.
- **Specializzazione critica:** `source` fisso, perché vale lo stesso effetto qualunque privilegio la dia. Nel test `rogueAvenger.test.ts` cambia solo l'etichetta attesa, l'unico punto in cui era richiesta la vecchia sorgente.
- **WV → «Well-Versed»:** `localizeSourceName` mostra «Esperto di Spettacoli» (`translations.ts:915`) in `SurvivalHeader` (titolo a 1440) e `MobileCharacterSheet` (testo a 375; `language` e l'import ci sono già). Nessun altro lettore usava la stringa `'WV'`.
- **Gruppi d'armi:** `weaponGroupLabel(group.toLowerCase(), …)`, con l'iniziale maiuscola anche in inglese.
- **Eidolon Drago:** `getEidolonCardSkills` per il tipo del proprio eidolon usa le abilità della Dedizione o della classe, comprese quelle della tradizione; per gli altri tipi resta l'elenco del modello.
- **Incantesimi del Qi:** solo `it.ts`, chiave invariata.
- `git merge-tree` con le altre tre PR: nessun conflitto.

## Da ricontrollare nel browser
- Ricercatore Arcano su un personaggio non incantatore (Guerriero 6): scelta «Occulto» → blocco «Archetipo Ricercatore Arcano» su Intelligenza, «+ Aggiungi incantesimo» offre la lista occulta; Cercatore di Verità → Parola di Verità occulta su Intelligenza.
- Lo stesso su un Bardo 7: trucchetto e incantesimo di dominio su Carisma, competenza esperto.
- Distintivi dei tiri salvezza con Well-Versed: 1440 (suggerimento) e 375 (testo), IT ed EN.

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-testi-regole-qa`; `git show` del report, di `dedicationSpellcasting.ts`, `recalcSpells.ts`, `spellStats.ts`, `ArchetypeSpellEntry.tsx`, `rogueSneakAttack.ts`, `characterChoices.ts`, `MobileCharacterSheet.tsx` e di `eldritchResearcherCasting.test.ts`.
- Lettura delle description e delle regole dei talenti in `src/data/pf2e/feats/archetype/eldritch-researcher/`; grep nei manuali txt (volume non presente).
- `git grep` su «Intimidire Furios», «Intimidat», `'WV'`, `localizeSourceName`, `Well-Versed`.
- Nessun test lanciato.
