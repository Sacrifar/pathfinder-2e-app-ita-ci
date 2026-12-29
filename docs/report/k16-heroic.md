# L-K16-4: oggetti «Heroic» e `system.abilities.<attr>.mod`

Esito: risolto. Branch `claude/k16-heroic` (base `origin/lavoro/k16-fix`).

## Punto 0: regola e occorrenze

**Regola** (GM Core, p. 270 «Apex Items», parafrasi): quando investi un oggetto con il tratto apex, uno dei tuoi attributi sale di 1 oppure arriva a +4 (vale il valore più alto). Il vantaggio si ottiene solo la prima volta che l'oggetto è investito in 24 ore e conta un solo oggetto apice alla volta; un secondo apice investito dà solo i suoi altri effetti. Esempio dal Belt of Long Life: «aumenti il modificatore di Costituzione di 1 o a +4, quale dei due dia il valore più alto». In punteggio: `max(punteggio + 2, 18)` (già così in `applyApexItem`).

**Le 6 occorrenze** (`src/data/pf2e/equipment/*-heroic.json`, tutte Pathfinder #212, livello 20, tratti `apex` + `invested`), ognuna con `system.apex.attribute` e la regola `ActiveEffectLike add system.abilities.{item|system.apex.attribute}.mod +1`:

| Oggetto | Tipo Foundry | Attributo apice |
|---|---|---|
| Anima Robe (Heroic) | equipment | cha |
| Guiding Star Orb (Heroic) | equipment | int |
| Fiendbreaker (Heroic) | weapon | wis |
| Soulcutter (Heroic) | weapon | str |
| Wintershot (Heroic) | weapon | dex |
| Slithermaw's Bane (Heroic) | armor | con |

**Regola dei Heroic** (testo in `system.description.gm` del JSON grezzo, che il loader «slim» toglie; paragrafo «Choose Apex Attribute», parafrasi): è un oggetto apice più potente del normale; come per ogni apice un PG ne sfrutta uno solo alla volta; alla creazione dell'artefatto si sceglie un attributo; quando lo si investe, quel modificatore aumenta di 2 oppure arriva a +5, quale dei due dia il valore più alto. In punteggio: `max(punteggio + 4, 20)`.

**La regola `ActiveEffectLike`** (`add system.abilities.{item|system.apex.attribute}.mod +1`) non è un residuo duplicato di `system.apex.attribute`: è il +1 in più degli Heroic. L'apice base (`system.apex.attribute`) dà «+1 o fino a +4» (`max(punteggio + 2, 18)`); la regola aggiunge +1 al modificatore, cioè +2 al punteggio, e porta il totale a «+2 o fino a +5». `getApexExtraModifier` la legge dalle regole dell'oggetto (mai da un elenco di nomi) e `applyApexItem` la applica una sola volta; il motore regole non la applica (raddoppierebbe).

**Cosa mancava**: `applyApexItem` leggeva solo `getGear()` e ignorava il +1 della regola. Gli oggetti `equipment` davano solo +1/+4 e le 3 armi e l'armatura niente, perché `LoadedWeapon`/`LoadedArmor` non portavano `apex`.

**Formula**: punteggio finale = `max(punteggio + 2, 18) + 2·extra`, con `extra` = somma dei `value` delle regole `ActiveEffectLike add` su quel path (1 per i Heroic, 0 per gli altri apice).

**Tabella dei casi** (apice Heroic investito, un solo oggetto):

| Punteggio | Modificatore | Risultato | Note |
|---|---|---|---|
| 10 | +0 | 20 (+5) | «fino a +5» |
| 14 | +2 | 20 (+5) | «fino a +5» |
| 16 | +3 | 20 (+5) | «fino a +5» |
| 18 | +4 | 22 (+6) | «+2» (vale il più alto) |
| 20 | +5 | 24 (+7) | «+2» |
| qualsiasi, non investito | | invariato | nessun effetto |

Altri casi limite: un solo apice conta (il maggiore guadagno, il primo a parità: un Heroic batte la Belt of Giant Strength; un Crown of Intellect su Int 10 batte un Heroic su Str 18); apice «a mano» già gestito dall'app nello stesso personaggio → un solo rialzo; due copie dello stesso oggetto si distinguono per `instanceId`.

## Modifiche

- `src/data/pf2e-loader.ts` (file fuori elenco, richiesto al coordinatore): campo `apex?: AbilityName` su `LoadedWeapon` e `LoadedArmor`, letto da `system.apex.attribute` (aggiunta di campo, nessun cambio altrove).
- `src/utils/equipmentRules.ts`: `applyApexItem` considera anche armi e armature con `apex`; `getApexExtraModifier` / `getApexItemInfo` leggono il +1 dei Heroic (vedi 4c).
- `src/utils/equipmentRules.test.ts`: test nuovi («Heroic apex artifacts», 4c e 4d).
- `src/audit/ruleCoverage.ts` / `ruleCoverage.json`: la forma `system.abilities.{item|system.apex.attribute}.mod` è ora «coperta» perché la legge `getApexExtraModifier` (non coperte ActiveEffectLike: 40 → 35; i 5 della differenza sono gli «apex»; il sesto era già conteggiato altrove o nella riga di `{unresolved}`).
- `docs/report/copertura-regole.md`: riga ActiveEffectLike ed esempio 2.

## Prove

- `npx vitest run src/utils/equipmentRules.test.ts src/components/desktop/InvestToggle.test.tsx`: 39 verdi (27 + 12; nella prima versione 24 + 5, prima del fix 4 rossi).
- `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts`: 13 verdi; `abilities` non compare più tra le non coperte.

## L-K16-4b: interruttore «Investito» per armi e armature

Problema: `WeaponsPanel.tsx` e `DefensePanel.tsx` non avevano il pulsante di investitura (solo `GearPanel.tsx`, per gli `equipment`): per Fiendbreaker, Soulcutter, Wintershot e Slithermaw's Bane `EquippedItem.invested` non diventava mai vero dall'interfaccia.

Fatto:
- `src/components/desktop/InvestToggleLogic.ts` (nuovo, parte pura): `toggleItemInvestment(character, key)` (stessa logica e stesso limite di investitura di prima: `getGeneralFeatStats(character).investitureMax`, poi `recalculateCharacter`) e `isInvestableWeaponOrArmor(item)` (arma/armatura dei dati con tratto `invested`). Separato dal componente per la regola lint «solo componenti» (fast refresh): il file `.ts` è un'aggiunta rispetto all'elenco del brief (`InvestToggle*.tsx`).
- `src/components/desktop/InvestToggle.tsx` (nuovo): pulsante condiviso, classe `invest-toggle-btn`, chiavi `gear.invest` / `gear.uninvest` / `gear.invested` / `gear.investable` / `gear.investedLimitReachedN` (nessuna chiave i18n nuova, `en.ts`/`it.ts` non toccati).
- `GearPanel.tsx`: il vecchio gestore interno è sostituito dal componente condiviso; l'investitura compare anche per armi/armature riposte (non presenti in `getGear()`) con tratto `invested`.
- `WeaponsPanel.tsx`: pulsante nella riga del nome dell'arma impugnata (non per i pugni) se l'arma ha il tratto `invested`.
- `DefensePanel.tsx`: pulsante nello slot dell'armatura equipaggiata se ha il tratto `invested`.
- CSS: nessun file toccato. La classe `.invest-toggle-btn` sta già in `src/styles/desktop.css` (riga ~3792, regole generali dei pulsanti di inventario) e si riusa così com'è; niente `!important` né stile in linea. Da verificare a schermo come si dispone nella testata della scheda arma e nello slot armatura (vedi sotto).
- Test (`InvestToggle.test.tsx`, 5): solo armi/armature con tratto `invested` sono investibili; il toggle cambia `invested` sulla voce giusta (due copie dello stesso oggetto, chiave `instanceId`) e con il ricalcolo Soulcutter alza Forza a max(+2, 18), poi torna indietro; Slithermaw's Bane alza Cos; oltre il limite (10 investiti) il toggle è rifiutato ma il disinvestire è sempre ammesso; chiave sconosciuta → nessun cambio.

## L-K16-4c: i Heroic danno «+2 o fino a +5»

Problema: l'apice base dà solo «+1 o fino a +4»; la regola `ActiveEffectLike +1` dell'oggetto (il +1 in più dei Heroic, vedi Punto 0) non era letta.

Fatto: `getApexExtraModifier(rules)` somma i `value` delle regole `ActiveEffectLike add` sul path `system.abilities.{item|system.apex.attribute}.mod`; `getApexItemInfo(id)` cerca l'oggetto in gear, armi e armature e riporta `{apex, extra}`; `applyApexItem` usa `max(punteggio + 2, 18) + 2·extra`. Il test dei sei Heroic controlla che ognuno porti il proprio attributo a 20 da punteggio 10, e che «la regola è letta dall'oggetto, non da un elenco di nomi» (la Belt of Giant Strength ha `extra` 0).

Frase della `description` che il fix implementa: «When you invest the artifact, you either increase that attribute modifier by 2 or increase it to +5, whichever would give you a higher value.»

## L-K16-4d: scelta dell'attributo apice

Problema: la descrizione dice che l'attributo si sceglie alla creazione dell'artefatto, l'app usava sempre quello del JSON (`system.apex.attribute`).

Fatto:
- `EquippedItem.apexChoice?: AbilityName` (`src/types/character.ts`): l'attributo scelto per quella voce. `applyApexItem` lo usa solo per gli oggetti con `extra > 0` (i Heroic); per gli altri apice resta quello dell'oggetto.
- `InvestToggleLogic.ts`: `getHeroicApexDefault(item)` (l'attributo proprio dell'oggetto, solo se Heroic) e `setApexChoice(character, key, ability)`: salva `apexChoice` e ricalcola; scegliere l'attributo proprio dell'oggetto toglie `apexChoice`; un oggetto non Heroic o una chiave sconosciuta restituiscono il personaggio senza modifiche.
- `InvestToggle.tsx`: per i Heroic, un `select` con i sei attributi (valore iniziale = quello dell'oggetto) accanto al pulsante Investito; chiave i18n `gear.apexAttribute` (en/it).
- Test (`InvestToggle.test.tsx`): `setApexChoice` (Fiendbreaker con Cha → `apexChoice` salvato e Cha sale dopo il ricalcolo mentre Wis no; scegliere Wis azzera `apexChoice`; Longsword e chiave sconosciuta → nessun effetto) e render del select (solo per i Heroic, sei opzioni, valore iniziale, scelta salvata mostrata, `onChange` chiama il gestore con il personaggio ricalcolato). In `equipmentRules.test.ts`: Fiendbreaker con `apexChoice` 'cha' alza Car e non Sag.

## Da ricontrollare nel browser (1440 e 375 px)

- Scheda con Soulcutter (Heroic) aggiunto come arma impugnata (browser armi, nome «Soulcutter (Heroic)»): nella scheda arma compare «Investibile»; un clic → «Investito» e il punteggio/modificatore di Forza sale (18 a Str 14, +2 se già ≥ 18); un secondo clic → torna com'era. Controllare che il pulsante non vada a capo male né copra i pulsanti impostazioni/ripone/rimuovi (soprattutto a 375 px).
- Slithermaw's Bane (Heroic) equipaggiato come armatura: pulsante nello slot Armatura (pannello Difese), stesso comportamento su Costituzione/PF.
- Soulcutter riposto (non impugnato) nel pannello inventario: il pulsante compare anche lì.
- Con 10 oggetti investiti, investirne un undicesimo mostra l'avviso di limite (stesso testo dell'inventario).
- Anima Robe (Heroic) / Guiding Star Orb (Heroic) (oggetti `equipment`, interruttore in `GearPanel` invariato) → sale Car / Int; con due apice investiti sale un solo attributo.
- (4c) Con un Heroic investito il punteggio sale «+2 o fino a +5» (es. Soulcutter: Forza 14 → 20, 18 → 22), non solo +1/+4.
- (4d) Select attributo accanto a «Investito» (arma impugnata nel pannello Armi, armatura nello slot Difese, oggetto nell'inventario) solo per i sei Heroic, valore iniziale = attributo proprio dell'oggetto; a 1440 e 375 px non deve andare a capo male né coprire gli altri pulsanti.
- (4d) Fiendbreaker (Heroic) investito, select su Carisma → sale Car (e Sag torna al valore senza l'oggetto); rimettendo Saggezza torna il comportamento di base; dopo un ricarico della pagina la scelta resta.
