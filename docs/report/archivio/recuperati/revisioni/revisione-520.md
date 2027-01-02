# Revisione #520: nomi e testi dal QA n243 (claude/fix-qa-n243-nomi)

Commit `849fb0913` e `0b3cf6a01`, sulla base `9c3752179`. Report del delegato: `docs/report/fix-qa-n243-nomi.md`.

Il diff tocca 11 file:
- `creatures-summon.json` (+23 nomi);
- `lotto-1.it.json` (1 testo);
- `translations.ts`, `classSpecializations.ts`, `glossario-vietati.json`, il glossario;
- `monsterDisplay.ts`, `GMMonsterStatBlock.tsx`;
- due test nuovi e il report.

La revisione è in sola lettura: `git show`, `git diff`, `git grep` e node sul JSON estratto in `r519/n520.json`, nello scratchpad. La description Foundry del talento l'ho letta con node. I test mirati li ho lanciati nel worktree `riserva-r2-o3-4b86b8`, fermo su `0b3cf6a01`, con `maxForks=2`.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievo

### B1: la descrizione di riserva di Versatile Performance in `translations.ts` è incompleta
- **Dove:** `translations.ts:904`, `featTranslations['Versatile Performance'].descriptionIt`.
- **Cosa non va:**
  - manca «recitazione»: la description Foundry dice «you can also use an **acting** Performance instead of Deception to Impersonate»;
  - «fare affidamento **alla** grandezza… piuttosto che **alle** abilità» va corretto in «fare affidamento **sulla**… **sulle**».
- **Peso reale:** basso. `getContentDescriptionIt` legge prima la traduzione per id (`feats.it.json:4982`, `jBp91q4uzwd4FeSX`), che è già giusta: dice «Intrattenere (recitazione)» e «sulla grandiosità». La voce di `translations.ts` si usa solo quando l'id manca.
- **Correzione:** la stessa frase di `feats.it.json`, oppure togliere `descriptionIt` dalla voce e lasciare solo `nameIt`:
  - «Puoi fare affidamento sulla grandiosità delle tue esibizioni piuttosto che sulle normali abilità sociali.»
  - «Puoi usare Intrattenere invece di Diplomazia per Fare Buona Impressione e invece di Intimidire per Demoralizzare.»
  - «Puoi anche usare Intrattenere (recitazione) invece di Inganno per Impersonare.»
  - «…»

## Le domande del coordinatore

### 1. I 23 nomi: vanno bene
- **Coincidono con il glossario:**
  - Orc Hunter / Raider / Spinecracker / Doomsayer / Rampager / Vagabond, riga l52-l54;
  - Orc Agriculturist / Gamekeeper / Veteran Master;
  - Gigantic Bee Drone / Guard / Royal Guardian = fuco / guardia / guardia reale **dell'ape gigantesca**;
  - Aspis Warden / Enforcer / Oppressor / Usurper / Striker e Guard / Veteran Guard **dell'Aspis**;
  - Bastion / Star Archon = **arconte bastione / stellare**;
  - Brain Guzzler = trangugiacervelli; Enhanced = trangugiacervelli potenziato (riga aggiornata dalla PR).
- **Coincidono con i testi:** arconte bastione (l02), arconte stellare (l03), agricoltore orco (l13), fuco dell'ape gigantesca (l57), assaltatore dell'Aspis (l69), trangugiacervelli (l74). Il testo Cybernetics di `lotto-1` ora dice «trangugiacervelli» invece di «brain guzzler».
- **Maiuscole:** tutte le parole hanno l'iniziale maiuscola, tranne «dell'», come gli altri nomi del file («Comandante Orco», «Arconte Lanterna»). Aspis resta in originale, come organizzazione.
- **Doppioni:** nessuno.
  - Nessuna chiave doppia nel testo del file (contata sul JSON grezzo, non dopo il parse).
  - Nessun valore italiano uguale a un altro nome. «Bastione di Arconti» (Archon Bastion) è un'altra creatura, con un nome diverso, come dice il glossario.
- **Élite/Debole:** il test fissa «Arconte Bastione Élite» e «Cacciatore Orco Debole», con l'aggettivo in coda come il nome già in app «Conte Vampiro Evasivo Debole».

### 2. Intrattenimento Versatile: va bene, salvo B1
- **Nome:** è «Intrattenimento Versatile» in `featTranslations`, in `classSpecializations.ts:284` (musa Polimate) e nella capacità delle creature (`abilityNameIt`, test).
- **Descrizione per id** (`feats.it.json`): fedele alla description Foundry. Ha le tre coppie: Diplomazia → Fare Buona Impressione, Intimidire → Demoralizzare, Inganno (recitazione) → Impersonare. Ha anche la seconda parte, sui prerequisiti dei talenti di abilità. I nomi delle azioni li mette il parser (FL3 della #518).
- **Regola vietata** `performance-versatile`: pattern `\bperformance\s+versatile\b`, senza distinguere le maiuscole. Prende solo la forma vecchia: «Intrattenimento Versatile» e la «Performance» di altre frasi passano. Nel resto dell'app (`src`, senza `pf2e`) non resta nessuna «Performance Versatile», e `glossarioVietati.test` è verde.
- In app non resta nessun «Fare Bella Figura».

### 3. `withoutEnglishAlignmentTraits`: le chiavi restano stabili, e non ci sono altri punti da coprire
- **Chiavi:** la funzione gira solo nella resa (`GMMonsterStatBlock.tsx:1075`). `action.text` resta quello di Foundry, e `cleanCreatureText` non la chiama. Il test fissa la chiave del Bone Ship prima e dopo. `creatureTextKey.test` e `creatureTextGuards.test` sono verdi.
- **Copre anche l'italiano senza traduzione:** con la lingua italiana e senza `textIt`, il testo inglese di riserva passa dalla stessa funzione.
- **Altri punti dove si mostra il testo inglese delle capacità: nessuno.**
  - Le schede delle creature passano tutte da `GMMonsterStatBlock`: archivio del GM, pagina dei mostri, `SummonCard` (riga 192), `SummonPickerModal`.
  - `monster.actions` si legge altrove solo in `GMMonsterEditor.tsx:619`, che è il campo di modifica del testo e deve restare grezzo, e nelle funzioni di calcolo (`monsterAdjustments`, `monsterRechargeUi`, estrattori), che non mostrano niente.
  - I tratti delle creature e dei Colpi li filtra già `visibleCreatureTraits` (QA n241).
- **La regola della funzione** è ragionevole:
  - una lista conta solo se ogni voce è un'etichetta di tratto;
  - una voce sola viene tolta solo in testa al testo, così «Manipulate Luck (Good)» resta;
  - le liste con prosa («evil spirits nearby», «range 30 feet») restano.
  - Neutral non serve, perché non è un tratto Foundry.

## Test eseguiti (`riserva-r2-o3-4b86b8`, `0b3cf6a01`, `maxForks=2`)
`creatureQaN243.test.ts`, `GMMonsterStatBlock.qaN243.dom.test.tsx`, `glossarioVietati.test.ts`, `creatureTextKey.test.ts`, `creatureTextGuards.test.ts`, `monsterDisplay.test.ts`: 6 file, **74 verdi**.

## Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`.
- Nessuna prova nel browser: Bone Ship in inglese, barra laterale del Bardo Polimate.
