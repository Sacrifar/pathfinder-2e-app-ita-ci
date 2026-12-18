# B8 tipi di danno e B6 danno persistente (2026-11-21)

## B8 — tabella unica dei tipi di danno
- Nuovo `src/data/damageTypes.ts`: 17 tipi (slug Foundry, etichetta it/en minuscola, gruppo fisico/energia/altro, icona da `src/icons/damageTypes.ts`). Esporta `DAMAGE_TYPES`, `DAMAGE_TYPE_SLUGS`, `DAMAGE_TYPE_IT_MAP`, `damageTypeIt()`, `getDamageType()`, `PERSISTENT_DAMAGE_SLUGS`.
- Usano la tabella: `spellText.ts` (DAMAGE_IT, con in più solo le parole non-tipo: positive/negative/persistent/healing/…), `weaponOptionalModifiers.ts`, `customSpellDescription.ts`, `monsterTextIt.ts` (damageTypeWordIt) e gli elenchi degli editor `CustomEffectEditor`, `CustomGearModal`, `CustomItemModal`, `CustomSpellEditor` (stesso elenco completo; `CustomItemModal`/`CustomEffectEditor` aggiungono come prima `physical` e `all`). `DamageFormula` invariato (legge le chiavi di `DAMAGE_TYPE_ICON` e `localizeSpellDamage`, quindi riconosce ancora le parole it/en).
- Test `src/data/damageTypes.test.ts`: coerenza di `damage.*` (it/en, con maiuscola iniziale) e `gm.damageType.*` con la tabella, glossario (freddo, spirituale), traduzione di ogni tipo, `PERSISTENT_DAMAGE_TYPES` del GM = `PERSISTENT_DAMAGE_SLUGS`.

### Testi visibili cambiati (solo dove mancava o era incoerente)
- `damage.vitality` it: «Vitale» → «Vitalità» (era incoerente con `gm.damageType.vitality` e col glossario). Appare nei menu a tendina del tipo di danno.
- `weaponOptionalModifiers` (promemoria persistente in italiano): ora traduce anche contundente/perforante/tagliente/senza tipo/precisione se arrivassero come tipo (prima restavano slug inglesi).
- `customSpellDescription`: ora traduce anche spirituale, senza tipo e precisione (prima slug grezzo).
- Editor custom, tipi aggiunti ai menu: `CustomGearModal` +bleed, untyped, precision; `CustomSpellEditor` +spirit, precision; `CustomItemModal` +bleed, untyped; `CustomEffectEditor` +bleed, untyped. L'ordine delle voci nei menu segue la tabella (fisici, energia, altri) e non più quello di ogni file.

### Follow-up (fuori ambito)
- `src/services/gmCombatantConditions.ts` (area GM) ha ancora il proprio elenco `PERSISTENT_DAMAGE_TYPES`; è identico a `PERSISTENT_DAMAGE_SLUGS` e un test lo verifica. Quando l'area GM è libera può importare la costante dalla tabella.

## B6 — danno persistente solo nel testo
Formato scelto: estesa la tabella esistente `SPELL_PERSISTENT_FROM_TEXT` (`src/data/spellPersistentFromText.ts`), letta dal loader (`transformSpell`). Nessuna patch errata. Due forme:
- persistente che accompagna ogni colpo (Acid Arrow, tiro per colpire): resta una parte «N persistent <tipo>» della formula del danno, come Heat Metal e Ancient Dust;
- `onFailure` (dipende dal tiro salvezza: nessun persistente su successo): NON entra in `damage`. Il loader lo salva in `LoadedSpell.failurePersistent` (dadi, tipo, incremento, intervallo); `utils/spellFailurePersistent.ts` lo calcola al rango del lancio. Il dettaglio dell'incantesimo (due viste in `SpellsPanel`) mostra una riga «Danno persistente: 2d6 fuoco persistente (solo su fallimento)»; la finestra dei dadi ha un pulsante a parte «Danno persistente (solo su fallimento)» e il tiro del danno base non lo include (`SpellRollData.failurePersistent`). Il persistente non raddoppia sul fallimento critico: lo si raddoppia a mano.
Spostati su `onFailure` anche Acid Grip, Phantom Pain e Worm's Repast (prima nella formula, ora a parte).

Aggiunti 6 incantesimi (a tiro salvezza unico, persistente sul fallimento): Combustion (2d6 fuoco, +1d6/rango), Earth's Bile (1 fuoco, +1 ogni +2), Savor the Sting (1d4 mentale, +1d4/rango), Puff of Poison (1d4 veleno, +1d4 ogni +2), Divine Immolation (2d6 fuoco, +1d6/rango), Glimpse the Netherworld (1d6 freddo, +1d6/rango). Test `src/data/spellPersistentFromText.test.ts` (rango base it/en, intensificazione +1 e +2, invarianza di Acid Arrow e Phantom Pain, esclusione dei casi condizionali).

### Non modellati (elencati sul testo completo)
- Solo su critico o con condizione, per scelta del file: Acid Splash, Caustic Blast, Scorching Blast, Shocking Grasp, Spray of Salt, Camel Spit, Coral Eruption, Rust Cloud, Ignition, Live Wire, Slashing Gust, Flense, Ignite Fireworks, Warshard Shot, Ray of Corruption, Unholy…, Soothing Mist (solo non morti), Pyroclastic Truth (solo con «Fuel»), Brimstone Rain (altro tiro salvezza e altra condizione), Unravel Existence (solo non nativi).
- Senza danno iniziale in `system.damage` (il loader accoda solo a un danno esistente): Comet Charge, Incendiary Aura, Cinder Swarm, Over the Coals, Enervation, Whispers of the Void, Reblooded, Implement of Destruction, Weaponize Secret, Blood Infusion, Spellwrack, Elemental Confluence, Incarnate Wild Rose… Richiedono di estendere il loader a un danno solo persistente.
- Foundry salva il persistente come danno normale senza categoria (quindi non marcato): Weight of the World (bleed), Wildfire, Blood Chestnuts. Servirebbe una tabella «marca come persistente».
- Intensificazione a ranghi fissi (Blazing Blade, Scouring Pulse, Rose's Thorns): non esprimibile con `increment`.
- Il promemoria di fine turno (`PersistentDamageReminder`) vale per le condizioni del tracker GM: nella scheda il persistente di un incantesimo resta una parte della formula di danno, come per Heat Metal.

## Comandi
- Test mirati verdi; suite completa (3 fork): 1102 file, 18246 test verdi, 17 skipped.
- `npm run check:delegato -- --audit --base main`: tutto OK (tsc 0 errori, eslint 0 problemi, audit 435 test verdi) tranne «area», rosso solo perché `main` locale è indietro (1577 file). Ripetuto con `--base HEAD`: VERDE.
- Non verificato nel browser. Da ricontrollare nel browser: (1) menu del tipo di danno negli editor custom (arma: niente sanguinamento/senza tipo/precisione; incantesimo: niente precisione); (2) «Vitalità» al posto di «Vitale» fuori dai menu: DragonDiscipleModal, BattleFormTab, PetsPanel, ImpulsePanel (usano `damage.vitality`); (3) dettaglio di Combustion/Savor the Sting con la riga «Danno persistente (solo su fallimento)» e pulsante a parte nella finestra dei dadi; il tiro del danno base senza persistente; (4) compagno custom con tipo «freddo»/«gelo» → freddo.
- Correzioni dalla revisione: elenchi dei menu filtrati dalla tabella (`WEAPON_BASE_DAMAGE_SLUGS`, `SPELL_DAMAGE_SLUGS`); `customPets.ts` agganciato alla tabella (alias da `it` senza accenti + vecchi sinonimi gelo/vitale/spirito).
- Lezione nuova: nessuna.
