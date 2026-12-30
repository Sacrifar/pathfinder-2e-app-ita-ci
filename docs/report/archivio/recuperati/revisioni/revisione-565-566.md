# Revisione #565 e #566

La revisione è in sola lettura. Entrambe le PR sono in bozza verso `lavoro/migliorie-6`.

## #565: note degli incantesimi delle creature (`claude/note-incantesimi-it-9ca583`, `b8224df8e`)

### Esito: 0 alte, 1 media, 3 basse

### Controlli puliti
- **Piani:**
  - `SPELL_PLANES_IT` usa gli stessi nomi di `translations.ts`: Piano Materiale, Piano delle Ombre, Piano Etereo, Primo Mondo, Piano del Fuoco, Piano della Terra, Inferno.
  - Le note «to … only» con più piani passano da `planesIt`, compresi «, or» e «to or from».
  - Ho seguito a mano: `to Astral Plane, or Material Plane only`, `To the Material Plane, Plane of Fire, or Plane of Earth only`, `to or from the Ethereal Plane only`, `To Hell Only`, `to the Harrowed Realm, or Netherworld only`. Le rese sono giuste.
- **Regole generali:**
  - Le chiavi nuove di `SPELL_ONLY_IT` (`water`, `earth`, `acid`, `good`, `lawful`…) valgono per ogni «X Only». La resa è letterale e giusta anche per creature diverse da quelle dell'elenco.
  - Le chiavi di `SPELL_NOTES_IT` sono frasi intere o pezzi lunghi che non si confondono con altri.
  - Nessuna chiave vecchia è cambiata.
- **Nomi già in uso:**
  - Mietitore Sluagh, Ombra Superiore, Dimensione del Tempo;
  - daimoni (come «daimonico/a» nei testi);
  - Caccia Selvaggia;
  - Eco del Passato (stesso nome della capacità `Echo the Past`);
  - Pietra del Cuore;
  - Mochi, Suzu, Tonta (forme del tanuki, lasciate in originale come nei testi).
- **Glossario:**
  - qui non ci sono tiri salvezza, distanze né nomi di incantesimo, quindi «su», metri e maiuscole non sono in gioco;
  - «spirituale» per spirit è giusto.
- **Test:** legge l'elenco e rifiuta le parole funzionali inglesi. Il criterio è ragionevole, e la riga «STATO» dell'elenco ne protegge il formato.

### Rilievi

**M1: «Unmtamed Form Only» → «solo forma indomita»** (`src/utils/monsterRowsIt.ts`, `SPELL_ONLY_IT`, chiave `'unmtamed form'`)
- **Cosa:** la nota è il refuso dei dati per *Untamed Form*, l'incantesimo di focalizzazione del druido. Il nome ha già una resa: `'Untamed Form': 'Forma Selvaggia'` in `translations.ts`, usata 8 volte nei testi.
- **Correzione:** `'unmtamed form': 'Forma Selvaggia'`, maiuscolo come nome di incantesimo. Conviene aggiungere anche la chiave senza refuso, `'untamed form'`.

**B1: «Loblobi può terminare l'incantesimo»** (`SPELL_NOTES_IT`, chiave `'loblobi can dismiss the spell'`)
- **Cosa:** Dismiss è l'azione **Congedare**: i testi dicono sempre «Congedare l'incantesimo», più di 50 volte.
- **Correzione:** «Loblobi può Congedare l'incantesimo».

**B2: maiuscole dei nomi comuni di creatura**
- **Cosa:** nei testi le creature sono nomi comuni in minuscolo, come dice il glossario: «mietitori sluagh», «gli augure», «ombre superiori».
- **Dove:**
  - `'a swarm of sluagh reapers'` dà «uno sciame di **Mietitori Sluagh**»;
  - `'augur velstrac'` dà «**Velstrac Augure**».
- **Correzione:** «uno sciame di mietitori sluagh»; «solo augure», oppure «solo velstrac augure».
- La chiave `shadows and greater shadows` è già in minuscolo, giusto.

**B3: piani senza articolo nelle note «X and Y only»** (`SPELL_ONLY_IT`)
- **Dove:**
  - `'dimension of time and universe'` dà «solo Dimensione del Tempo e Universo»;
  - `'first world and the universe'` dà «solo Primo Mondo e Universo»;
  - `'astral or material plane'` dà «solo Piano Astrale o Piano Materiale».
- **Cosa:** le altre note di piani hanno l'articolo («solo verso il Primo Mondo o il Piano Materiale»).
- **Correzione:** «la Dimensione del Tempo e l'Universo», «il Primo Mondo e l'Universo», «il Piano Astrale o il Piano Materiale».

### Note
- `'self plus skiff and passengers'` (in `SPELL_ONLY_IT`) e `'self plus skiff and passengers only'` (in `SPELL_NOTES_IT`) sono doppie: basta una delle due. Non è un difetto.
- «assorbendo umidità invece del sangue» suonerebbe meglio come «invece che sangue». È solo stile.
- «Regno dell'Harrow» per *Harrowed Realm* è un nome nuovo, senza resa precedente. È coerente con «Harrow» lasciato in originale.

## #566: Colpo Preciso nel dettaglio del danno (`claude/residui-traduzioni-ui-a53b64`, `4389ea709`)

### Esito: 0 alte, 0 medie, 0 basse
- **Correzione:**
  - `damageBreakdown.ts:277` ora ripiega su `localizeSourceName(f.name, 'it')`, già importato (r. 16) e già usato alla r. 93;
  - l'etichetta inglese non cambia;
  - il test copre Schermidore L1 con Panache e lo Stocco.
- **Altre funzioni di classe col nome inglese per lo stesso motivo: nessuna.**
  - `parts.classFeatures` si legge solo in `damageBreakdown.ts:273`.
  - Gli altri `labelIt` del file sono fissi in italiano oppure passano da `localizeSourceName`, `runeData.nameIt` o `getConditionLabelIt`.
  - Nessun altro `labelIt: x.name` né `?? x.name` in tutto `src`.
  - Le liste delle funzioni di classe in `levelSections.ts:250`, dove il nome serve da chiave interna, e in `printLevels.ts:94`, che usa `nameIt` / `getClassFeatureNameIt`, sono già a posto.
- **Limite dichiarato nel report del delegato, che confermo:** i nomi senza voce nelle tabelle restano in inglese. È un caso di traduzione mancante, non di codice.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff`, `git show`, `git grep`.

## Non verificato
- Nessun test eseguito.
- Le rese della #565 le ho controllate per lettura e con grep, non su tutte le creature caricate.
- Nessuna prova nel browser.
