# Revisione PR #686 — `claude/fix-passaggio-w` (2ec9ab741)

Tre punti visti di passaggio:
- il sanguinamento di Forza Animale;
- la tradizione sulla carta dell'eidolon Drago;
- `getActiveFeatBonuses`, che portava il nome sbagliato «Bene Allenato».

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### 1. Forza Animale (`rangerFeatEffects.ts`)
- **Regola.** La description JSON (`feats/class/ranger/level-6/animal-strength.json`) dice che con un colpo critico con artigli o mascelle di Animal Feature si infligge `@Damage[1d6[persistent,bleed]]`. Le regole Foundry mettono un `DamageDice` con `critical: true` sui due selettori.
- **Modello.** La modifica passa a `persistentRoll` con `criticalOnly: true` e `multiplies: false`. Il valore è corretto:
  - il danno persistente è un tiro a sé, come la Furia di Sangue in `classFeatureStrikes.ts`, che passa per la stessa lista `result.optional`;
  - non si raddoppia perché è un beneficio del critico. Player Core, «Doubling and Halving Damage», riga 31340 circa del txt: i benefici ottenuti specificamente da un colpo critico non si raddoppiano. Il precedente è la stessa scelta per Accursed Claws in `persistentStrikeButtons`.
- **Pulsante.** `persistentStrikeButtons` produce un solo pulsante `criticalOnly`, senza `multiply`. `withoutPersistentRolls` lo toglie dalle spunte, quindi non entra due volte nel tiro.
- **Nome della fonte.** `sourceIt` passa a «Forza Animale» senza ripetere la quantità, perché il pulsante stampa già quantità e tipo. È lo stesso schema della Furia di Sangue.
- **Testi della guida, IT/EN.** Sono allineati alla regola: danno persistente col pulsante del Colpo, non raddoppiato. «danni persistenti da sanguinamento» è già usato in `it.ts` (3 occorrenze).
- **Altro.** La nota di `docs/audit/overrides/ranger.json` è allineata. Il test copre il pulsante `criticalOnly`, l'assenza di `multiply` e l'assenza di dadi nel tiro dei danni.

### 2. Tradizione della carta dell'eidolon Drago (`summonerSpells.ts`, `EidolonView.tsx`)
`getEidolonCardTradition` segue il ramo di `getEidolonCardSkills`:
- tradizione fissa del modello, se c'è;
- per un drago che non è l'eidolon del personaggio non dice nulla;
- con la Dedizione usa la tradizione scelta sul talento (`undefined` finché manca, come le abilità di `getDedicationEidolonSkills`);
- con la classe usa `getSummonerTradition`, che ha lo stesso default arcano di `getEidolonTrainedSkills`.

La carta mostra la tradizione solo se c'è; le chiavi `traditions.*` esistono già. Il test DOM copre IT/EN, Dedizione, classe, assenza di scelta e drago altrui.

### 3. `activeFeatBonuses.ts`
- `getActiveFeatBonuses`, `getSaveBonuses`, `getSkillBonuses`, `getBonusSummary` e `FeatBonus` non hanno lettori fuori dai test: `git grep` su `src`, `docs` e `scripts` trova solo i report.
- Resta `getFeatModifiers`, quello che l'app legge davvero.
- La rimozione è più sicura che correggere il nome, perché toglie un testo IT che nessuno mostra. Non resta nessun import di `FeatBonus`.

## Da ricontrollare nel browser
- **Ranger di livello 6 con Forza Animale e Artigli attivi.** Sul Colpo degli artigli deve comparire il pulsante del persistente «solo critico», 1d6 sanguinamento, senza ×2/×3 e senza spunta nel tiro dei danni. Guardare anche la guida in IT ed EN.
- **Evocatore con eidolon Drago (tradizione primordiale) e Dedizione con drago occulto.** La carta deve dire «Tradizione: Primordiale» / «Occulto».

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` contro `origin/lavoro/migliorie-6`.
- `git show` di:
  - la description e le regole di `animal-strength.json`;
  - `persistentStrikeRolls.ts`;
  - `classFeatureStrikes.ts` (righe 295-325);
  - `summonerSpells.ts` e `summonerDedication.ts`.
- `git grep` sui lettori delle funzioni rimosse e su `persistentRoll`.
- `grep` nel Player Core txt sulla regola del raddoppio.
- Nessun test lanciato.
