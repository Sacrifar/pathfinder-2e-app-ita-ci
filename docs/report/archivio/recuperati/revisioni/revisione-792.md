# Revisione PR #792: atteso indipendente Ladro e Bardo (fase 9)

Punta `2b9604b66` del ramo `claude/cert-atteso`, diff contro `git merge-base origin/claude/cert-atteso origin/lavoro/migliorie-6`
(`5613a7a66`): 12 file, solo `src/certificazione/**` e documenti. Revisione in sola lettura, nessun commit. Gravità secondo la
scala di `docs/QA-PLAYBOOK.md`: qui un errore nell'atteso conta per l'effetto che avrà sul banco (un bug che passa o un falso rosso).

## Esito

Trascrizione solida: nessun errore nei numeri delle tabelle per livello. Una divergenza (D12) è decisa contro AoN. I test,
però, non controllano gran parte di quello che non viene dai JSON Foundry: 5 mutazioni su 5 restano verdi. In tutto **2 rilievi
medi, 4 bassi**.

## Rilievi

### M1 (media): D12 Poison Weapon, la decisione non segue AoN
- AoN [Feats 4933](https://2e.aonprd.com/Feats.aspx?ID=4933) (con le errata) conta i veleni semplici sul livello del personaggio.
  Il testo dice «equal to your level». Il JSON dice lo stesso.
- Il .txt del Player Core (riga 13334) dice invece «rogue level». L'atteso (`rogue-1-6.json`, `poison-weapon.delta` e
  `divergence`; doc D12) segue il manuale.
- Il brief fa decidere ad AoN le divergenze tra .txt e JSON. Qui AoN e JSON concordano contro una stampa vecchia.
- Effetto: per un ladro puro i due numeri coincidono. Con la dedica (archetipo Ladro) il banco segnerebbe come bug un'app
  corretta.
- Correzione: `delta.value` → «= character level»; D12 → «AoN e JSON».

### M2 (media): i test restano verdi con valori sbagliati fuori dalla trascrizione Foundry
Ho fatto 5 mutazioni su una copia temporanea, poi rimossa, e ho lanciato
`npx vitest run src/certificazione --poolOptions.forks.maxForks=2`. Risultato: 33/33 verdi in tutti i casi.

| Mutazione | Dove |
|---|---|
| `rankOverlay.medium` del Ruffian: «13»: 2 → 3 | `rogue.json` |
| `additionalBeforeInt` dell'Avenger: 3 → 9 | `rogue.json` |
| `focusPoints` del Bardo al 5°: 1 → 3 | `bard.json` |
| `proficiencyBonus`: `2 * rank` → `3 * rank` | `comune.json` |
| `expectedPrerequisites` di Nimble Strike svuotato | `talenti/rogue-8-20.json` |

- Il documento dichiara già scoperti `rankOverlay`, le formule e il contenuto dei talenti.
- Non dichiara invece:
  - `focusPoints` dal 2° al 20° livello: il test controlla solo `levels[0]`;
  - `trainedSkills` dell'Avenger (`fixed`, `additionalBeforeInt`, `replaceBase`);
  - `expectedPrerequisites`: è proprio il campo che deve far vedere il buco D7.
- Proposte, con fonte leggibile a macchina:
  1. `rankOverlay.medium` di Ruffian e Avenger contro le regole `ActiveEffectLike` su `system.proficiencies.defenses.medium`
     nei loro JSON, se ci sono.
  2. `focusPoints` costante su tutti i livelli: ora vale solo il 1°.
  3. Ogni voce con `expectedPrerequisites` deve avere anche `divergence`, e il nome deve esistere tra i talenti.
  4. Un test minimo su `comune.json`: un valore noto, per esempio livello 5 esperto = 9.
- In ogni caso, aggiungere a «Cosa il test non copre» le tre voci mancanti.

### B1 (bassa): `classFeatOptions` conta anche i talenti non comuni e rari, senza dirlo
- Ho rifatto il conteggio in modo indipendente (script Python sui JSON): coincide con l'atteso a tutti i livelli. I totali al 20°:
  - Ladro: 111 in tutto, 89 remaster;
  - Bardo: 96 in tutto, 84 remaster.
- Il conteggio include gli uncommon e i rare: per esempio Heartless Debilitations, che è uncommon.
- Con i soli comuni al 20° i totali sono Ladro 91 e Bardo 83.
- Se l'app nasconde i non comuni senza accesso, il banco darebbe un falso rosso.
- Correzione: aggiungere la rarità alla voce `interpretations` dei talenti disponibili.

### B2 (bassa): le dediche Bardo e Stregone contano gli stessi trucchetti due volte
- In `dedizioni.json`, `bard-dedication` e `sorcerer-dedication` hanno sia `cantrips +2` sia `repertoire +2`
  (nota: «cantrips…»). Sono gli stessi due trucchetti.
- Chi scrive il banco può sommarli: 4 voci in più invece di 2.
- Correzione: una sola voce, oppure una nota esplicita «stessi incantesimi».

### B3 (bassa): situazioni del Ladro incomplete
Tre effetti di sottoclasse mancano dalle `situations` di `rogue.json`, che è la lista che il banco userà per gli interruttori:
- Ruffian: furtivo con qualsiasi arma (semplici fino a d8, marziali e avanzate fino a d6). La voce `sneak-attack` elenca solo
  le armi base, e la voce `ruffian` riporta solo la specializzazione critica.
- Avenger: specializzazione critica con l'arma preferita contro un bersaglio colto alla sprovvista.
- Avenger: Hunt Prey (preda designata), da cui dipende la voce `avenger`.

Oggi questi effetti stanno solo nel testo di `effects`.

### B4 (bassa): CD di classe del Bardo fissa a «addestrato»
- La CD di classe del Bardo resta addestrato dal 1° al 20° livello.
- È corretto: AoN Classes 32 non dà aumenti.
- Il test però la scrive a mano (`classDC: 1`) e la alza solo da privilegi con chiave `bard`.
- Va detto in `interpretations` o nelle note: è un valore che sorprende, e chi legge il banco potrebbe crederlo un errore.

## Controlli fatti

### 1. Livelli
Ho controllato tutti i 20 livelli di entrambe le classi, compresi 1, 5, 7, 9, 11, 13, 15, 17, 19 e 20.

Gradi iniziali, dal Player Core .txt e da AoN Classes 37 e 32:
- Ladro: Percezione esperto; Tempra addestrato; Riflessi e Volontà esperto; armi semplici, marziali e senz'armi addestrato;
  armatura leggera e senza armatura addestrato; CD di classe addestrato.
- Bardo: Percezione esperto; Tempra e Riflessi addestrato; Volontà esperto; armi semplici, marziali e senz'armi addestrato;
  incantesimi addestrato.

Tutti coincidono, come i seguenti:
- PF 8 per livello.
- Ladro:
  - furtivo 1d6, 2d6 al 5°, 3d6 all'11°, 4d6 al 17° (AoN);
  - CD di classe esperto all'11° e maestro al 19°;
  - Riflessi maestro al 7° e leggendario al 13°; Tempra esperto al 9°; Volontà maestro al 17°;
  - armi esperto al 5° e maestro al 13°; armatura esperto al 13° e maestro al 19°;
  - specializzazione delle armi 2/3/4 al 7°, raddoppiata al 15°.
- Bardo:
  - slot e repertorio per rango; Magnum Opus con 2 incantesimi noti e 1 slot (AoN);
  - Riflessi esperto al 3°; Tempra esperto e Volontà maestro al 9°; Volontà leggendaria al 17°;
  - Percezione maestro e armi esperto all'11°;
  - incantesimi esperto al 7°, maestro al 15°, leggendario al 19°.
- Slot di talento e aumenti di abilità: regole di classe, coincidono.

### 2. Sottoclassi
- Avenger, contro War of Immortals .txt (righe 2640-2683) e AoN Racket 10 / Archetype 282:
  - abilità: Intimidation, Religion, Stealth, l'abilità divina e 3+Int, al posto di quelle base;
  - armatura media addestrato, esperto al 13° e maestro al 19°;
  - arma preferita della divinità al grado di semplici e marziali (1→5→13);
  - niente Surprise Attack; Hunt Prey;
  - Avenger Dedication occupa lo slot di classe del 2°.
- Ruffian, Mastermind, Scoundrel e Thief: caratteristica chiave e abilità addestrate coincidono con AoN.
- Muse: talento concesso e incantesimo di musa coincidono con AoN Muses (tutte e 6).

### 3. Talenti e debilitazioni
Ho letto circa 45 voci «con/senza» contro il .txt e AoN, comprese:
- le 5 segnalate (Nimble Strike, Multifarious Muse, Scout's Warning, Bloody Debilitation, Avenger Dedication);
- le dediche del Truffatore Mistico, campionate: Bard, Sorcerer, Wizard, Psychic (Dark Archive R. 3475), Witch
  (Player Core 2 17245), Magus;
- Martial Performance, Poison Weapon, le 6 «X Debilitations», Critical Debilitation, Bardic Lore, Cantrip Expansion,
  Deep Lore, Eclectic Skill, Inspirational Focus, Perfect Encore, Ultimate Polymath, Steady Spellcasting, Well-Versed,
  Reactive Interference, Opportune Backstab, Brutal Beating, Distracting Feint, Unbalancing Blow, Clever Gambit, Gang Up.

Contenuto corretto, salvo il rilievo M1.

Le opzioni delle debilitazioni (base più Vicious, Tactical, Methodical, Precise, Bloody, Critical) coincidono con il .txt,
righe 13603-13700.

### 4. Divergenze

| # | Esito |
|---|---|
| D1 | AoN Racket 10: furtivo solo contro la preda; la scelta segue AoN. Il .txt di WoI non ha la limitazione: confermato |
| D2 | AoN e WoI .txt: «must select Avenger Dedication as your 2nd-level class feat»; ok |
| D3, D4 | ok |
| D5, D6 | Interpretazioni ragionevoli. D6 coincide con la regola generale della riserva di focus (Rules 276, non riletta direttamente) |
| D7 | AoN 4962: richiede Nimble Roll; ok |
| D8 | AoN 4957: portata o gittata massima; ok |
| D9 | AoN 4967: 3d6 di sanguinamento persistente; ok |
| D10 | AoN [Feats 4876](https://2e.aonprd.com/Feats.aspx?ID=4876): innesco solo Percezione o Sopravvivenza, +2 con Scout; ok |
| D11 | AoN 4585: ripetibile scegliendo ogni volta un'altra musa, con un talento che richiede quella musa; ok |
| **D12** | **contro AoN: vedi M1** |
| D13 | WoI .txt e AoN: +1 di status ai TS contro incantesimi divini ed effetti con danni spirit, non ai danni; ok. Per Silence the Profane il .txt è una stampa vecchia; ok |
| D14 | Witch confermata dal Player Core 2 (abilità della tradizione). La parte Magus non l'ho verificata (Secrets of Magic) |

### 5. `comune.json`
Formule corrette per le regole remaster:
- competenza 0 per chi non è addestrato;
- PF;
- CA con il limite di Destrezza;
- TS, Percezione, abilità;
- CD come 10 + modificatore;
- danno propulsivo come metà della Forza se positiva;
- rango dei trucchetti `ceil(level/2)`;
- aumento parziale da +4 in su.

La regola «già addestrato» è corretta. Il conteggio degli incantesimi occulti per rango è verificato dal test sui dati.
Mancano l'iniziativa e la penalità di armatura sulla CA: non sono errori, sono voci non scritte.

## Comandi eseguiti
- `git fetch origin`
- `git diff --stat` sul merge-base
- `npx vitest run src/certificazione --poolOptions.forks.maxForks=2` sui file della punta, copiati in modo temporaneo nella
  mia worktree con dati `src/data/pf2e` identici: **33/33 verdi**. Poi lo stesso comando con 5 mutazioni: ancora 33/33.
  Copia rimossa.
- Script Python per contare i talenti di classe: coincide con `classFeatOptions`.
- Grep sui .txt di Player Core, Player Core 2, War of Immortals, Dark Archive (R), High Seas.
- AoN tramite un agente web-fetch.

## Non verificato
- Il testo dell'Advanced Player's Guide (Eldritch Trickster, Magical Trickster, talenti legacy): non c'è il .txt. AoN conferma
  solo che la caratteristica chiave è quella della dedica.
- Le pagine AoN delle 6 «X Debilitations»: controllate sul .txt, non su AoN.
- Rules 276 (riserva di focus).
- La dedica Magus (D14).
- La suite completa e `tsc`: non servono per questa PR, che ha solo JSON e due test isolati.
