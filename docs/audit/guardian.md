<!-- audit-summary: {"name":"guardian","kind":"class","total":76,"A":25,"B":34,"C":6,"D":3,"P":8,"V":76} -->
# Audit classe: guardian

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 76 · A 25 · B 34 · C 6 · D 3 · P 8. **Verificate a mano: 76/76**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (18)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Guardian's Armor | 1 | P | A | V | regole: Resistance; Resistance fisica 1+meta' livello con armatura media/pesante: 'guardians-armor' in APPLIED_CLASS_FEATURES, applicata da recalculateResistances (predicato armor:category); test in guardianFixes.test.ts. Il display di GuardianModal resta un calcolo parallelo (stesso lookup armatura di situationalToggles); rif: GuardianModal, classFeatureChoices | - |
| Guardian's Techniques | 1 | P | D | V | regole: GrantItem; nessun codice: Ever Ready (reazione extra al tiro iniziativa solo per reazioni da guardiano) non tracciata; GrantItem Intercept Attack ignorato, nessuna azione/reazione in scheda; nessun rif. | H |
| Shield Block | 1 | P | P | V | regole: GrantItem; GrantItem del talento generale non gestito per classe; la scheda ha scudo, alzare lo scudo (shieldState.raised, toggle self:effect:raise-a-shield) e PF/durezza scudo con danno inserito a mano (DefensePanel.handleDamageShield), ma nessuna reazione Shield Block che riduca il danno di durezza; rif: ThaumaturgeModal, magusHybridStudy, thaumaturgeSimpleFeats | M |
| Taunt | 1 | P | C | V | regole: GrantItem; GuardianModal traccia i nemici provocati (guardianTaunt.activeTaunts, max 1 o 3 con Group Taunt, penalita' -1 salvata); l'effetto (-1 circostanza a tiri/CD del nemico, off-guard) e' sul lato nemico: nessun numero calcolato sulla scheda; nessuna scadenza automatica. Vale per feature e azione; rif: GuardianModal, guardianTaunt | M |
| Tough To Kill | 3 | P | A | V | regole: GrantItem; Diehard (dyingMax 5) + flag manuale 'usato oggi' (character.toughToKillUsed) nel riquadro morente di ActiveConditions, azzerato dal riposo lungo (RestModal); nessun clamp automatico del valore; mostrato tra gli attacchi di WeaponsPanel con scudo equipaggiato (voce virtuale senza rimuovi/riponi); test in guardianFixes.test.ts e WeaponsPanelShieldBash.test.tsx; rif: generalFeatEffects, guardianToughToKill | - |
| Unbreakable Expertise | 5 | P | A | V | senza regole; classProgressions (1L7geK3aoosye3Xj): armatura media/pesante esperto al 5, coerente col JSON; nessun rif. | - |
| Weapon Expertise | 5 | P | A | V | regole: ActiveEffectLike+CriticalSpecialization+ItemAlteration; armi semplici/marziali/disarmato esperto al 5 in classProgressions, coerente col JSON; la critical specialization della regola e' solo Swashbuckler; nessun rif. | - |
| Reaction Time | 7 | P | P | V | senza regole; Percezione esperta al 7 calcolata (classProgressions); reazione extra a inizio turno/iniziativa (solo reazioni da guardiano) non tracciata; nessun rif. | L |
| Reflex Expertise | 7 | P | A | V | senza regole; Riflessi esperto al 7 (classProgressions), coerente col JSON; nessun rif. | - |
| Battle Hardened | 9 | P | A | V | regole: AdjustDegreeOfSuccess; saveDegreeUpgrades: Tempra maestra (livello 9) -> successo critico, nome della feature nel tooltip del TS; mostrato tra gli attacchi di WeaponsPanel con scudo equipaggiato (voce virtuale senza rimuovi/riponi); test in guardianFixes.test.ts e WeaponsPanelShieldBash.test.tsx; rif: saveDegreeUpgrades | - |
| Guardian Expertise | 9 | P | A | V | senza regole; CD di classe esperta al 9 (classProgressions classDC); nessun rif. | - |
| Unbreakable Mastery | 11 | P | A | V | senza regole; armatura media/pesante maestro e leggera/senza armatura esperto all'11 (classProgressions), coerente col JSON; nessun rif. | - |
| Weapon Specialization | 11 | P | A | V | regole: FlatModifier+AdjustModifier; weaponSpecialization.ts: Guardian spec 11, +2/+3/+4 per rango; usata in damageBreakdown.ts e fighterWeaponSpecialization.ts (livello 11 dal JSON classe, non il 7 scritto nel testo della feature); rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, __validation_test† | - |
| Weapon Mastery | 13 | P | A | V | senza regole; armi semplici/marziali/disarmato maestro al 13 in classProgressions; nessun rif. | - |
| Unbreakable Legend | 15 | P | A | V | senza regole; armatura media/pesante leggendario e leggera/senza armatura maestro al 15 (classProgressions); nessun rif. | - |
| Greater Weapon Specialization | 17 | P | A | V | regole: AdjustModifier; raddoppio della specializzazione al 17 in weaponSpecialization.ts (greater: 17), applicato in damageBreakdown; rif: rogueSimpleFeats | - |
| Unyielding Resolve | 17 | P | A | V | regole: AdjustDegreeOfSuccess; saveDegreeUpgrades: Volonta' maestra (livello 17) -> successo critico, nome nel tooltip; mostrato tra gli attacchi di WeaponsPanel con scudo equipaggiato (voce virtuale senza rimuovi/riponi); test in guardianFixes.test.ts e WeaponsPanelShieldBash.test.tsx; rif: saveDegreeUpgrades | - |
| Guardian Mastery | 19 | P | P | V | regole: FlatModifier+AdjustModifier+AdjustDegreeOfSuccess; CD maestra al 19 calcolata; tooltip del TS Riflessi con promemoria successo->critico vs effetti con danni in armatura e possibilita' di sommare il bonus oggetto CA dell'armatura (+1 bulwark) al posto di Des: applicazione manuale, nessun calcolo automatico; rif: saveDegreeUpgrades | L |

## Talenti (56)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bodyguard | 1 | P | P | V | regole: ItemAlteration; protetto = alleato scelto per nome nel modal (prima veniva preso il primo nemico provocato: errato); getTauntPenalty(character, target, againstCharge) restituisce -2 contro il protetto. Nessun consumatore sul lato nemico (nessun modello del bersaglio); rif: guardianSimpleFeats, guardianTaunt | L |
| Larger Than Life (Guardian) | 1 | P | B | V | senza regole; taglia effettiva +1 per manovre con armatura pesante: solo testo, nessuna regola; rif: guardianSimpleFeats | L |
| Long-Distance Taunt | 1 | P | B | V | regole: ItemAlteration; solo gittata Provocazione 120 ft (ItemAlteration sulla descrizione), narrativo; rif: guardianSimpleFeats | L |
| Punishing Shove | 1 | P | D | V | regole: Note; danno da Spintone (For + rango Atletica) non calcolato: regola Note, nessun codice; rif: guardianSimpleFeats | M |
| Shield Warfare | 1 | P | A | V | regole: ItemAlteration; calculateWeaponDamage (pf2e-math) alza di un passo il dado di Shield Bash, Shield Boss e Shield Spikes (d4->d12) con la feat; Shield Bash aggiunto come arma custom (src/data/custom-items/equipment/shield-bash.json, 1d4 contundente, marziale, gruppo scudo; Player Core pag. 278); mostrato tra gli attacchi di WeaponsPanel con scudo equipaggiato (voce virtuale senza rimuovi/riponi); test in guardianFixes.test.ts e WeaponsPanelShieldBash.test.tsx; rif: guardianSimpleFeats | - |
| Shoulder Check | 1 | 1a | B | V | senza regole; azione con esiti (off-guard) senza numeri; rif: guardianSimpleFeats | L |
| Covering Stance | 2 | 1a | C | V | senza regole; stanza attivabile in GuardianModal (activeStance -> toggle derivato self:effect:covering-stance in situationalToggles); copertura minore agli alleati non calcolata; rif: GuardianModal, guardianSimpleFeats, guardianTaunt | L |
| Hampering Stance | 2 | 1a | C | V | senza regole; stanza attivabile in GuardianModal (toggle derivato); terreno difficile non calcolato; rif: guardianSimpleFeats, guardianTaunt | L |
| Phalanx Formation | 2 | P | B | V | senza regole; solo testo (non fornire copertura ai nemici contro gli alleati); rif: guardianSimpleFeats | L |
| Raise Haft | 2 | P | A | V | regole: ItemAlteration+RollOption+AdjustModifier; Toggle 'raise-haft' (checkbox nella tab Aegis di GuardianModal, setSituationToggle + recalculate): getAC porta il bonus di parata a +2 circostanza con max sul bonus scudo (non cumulano); test in guardianFixes.test.ts. Il tratto parry sull'arma non e' modellato; rif: GuardianModal, guardianSimpleFeats, sheetStats | - |
| Shield Your Eyes | 2 | P | A | V | regole: FlatModifier+AdjustDegreeOfSuccess+EphemeralEffect; +2 circostanza come modificatore opzionale (invariato) e promemoria 'fallimento critico -> fallimento' nel pannello situazionale (AdjustDegreeOfSuccess mostrato come promemoria, correzione al dato Foundry che diceva successo->critico); compare solo con scudo alzato; rif: guardianSimpleFeats, situationalEffects | - |
| Shielding Taunt | 2 | 1a | B | V | senza regole; azione composita Alza scudo + Provocazione, solo testo; rif: guardianSimpleFeats | L |
| Taunting Strike | 2 | 1a | B | V | senza regole; azione composita Strike + Provocazione, solo testo; rif: guardianSimpleFeats | L |
| Area Armor | 4 | P | B | V | regole: Aura; aura +1/+2 TS Riflessi per gli alleati adiacenti: riguarda gli alleati, nessun calcolo sulla scheda; rif: guardianSimpleFeats | L |
| Armored Courage | 4 | 1a | B | V | senza regole; PF temporanei pari al livello e frightened -1 una volta all'ora: azione non tracciata; rif: guardianSimpleFeats | L |
| Energy Interceptor | 4 | P | B | V | regole: ItemAlteration; estende Intercept Attack ai danni da energia: solo testo (Intercept Attack non implementata); rif: guardianSimpleFeats | L |
| Flying Tackle | 4 | 2a | A | V | regole: RollOption+AdjustDegreeOfSuccess; toggle flying-tackle del pannello situazionale + promemoria 'Atletica: successo -> successo critico' (nuovo tipo di effetto 'degree' in situationalEffects, mostrato dal pannello; non cambia il grado da solo); rif: guardianSimpleFeats | - |
| Not So Fast! | 4 | R | B | V | senza regole; reazione con esiti, nessun numero; richiede Hampering Stance; rif: guardianSimpleFeats | L |
| Proud Nail | 4 | 1a | A | V | regole: RollOption+DamageDice; DamageDice senza dieSize: readDamageDice usa il dado dell'arma (weaponDie passato da WeaponsPanel); il checkbox del pannello situazionale attiva i dadi extra nel tiro danno (1/2/3 dadi a livello 4/10/18); rif: guardianSimpleFeats | - |
| Shielded Attrition | 4 | 1a | B | V | senza regole; azione solo testo; rif: guardianSimpleFeats | L |
| Disarming Intercept | 6 | L | A | V | regole: FlatModifier; FlatModifier item all'Atletica = potenza rune armatura: @actor.wornArmor.system.runes.potency ora nel contesto delle formule (rune di potenza dell'armatura equipaggiata), modificatore calcolato; rif: guardianSimpleFeats | M |
| Guarded Advance | 6 | 1a | B | V | senza regole; azione composita Alza scudo + 2 Passi, solo testo; rif: guardianSimpleFeats | L |
| Lock Down | 6 | 1a | B | V | senza regole; azione con effetto di posizione, nessun numero; rif: guardianSimpleFeats | L |
| Retaliating Rescue | 6 | 2a | A | V | regole: FlatModifier; FlatModifier +2 circostanza ai Colpi (strike-attack-roll -> attack) offerto come modificatore opzionale sul tiro con condizione 'retaliating-rescue' da confermare (listOptionalRollModifiers); rif: guardianSimpleFeats | M |
| Ring Their Bell | 6 | 1a | B | V | senza regole; azione con TS Tempra contro CD di classe, nessun calcolo; rif: guardianSimpleFeats | L |
| Stomp Ground | 6 | 2a | B | V | senza regole; azione ad area con TS contro CD di classe, danno 1d6 su crit fail; nessun calcolo; rif: guardianSimpleFeats | L |
| Group Taunt | 8 | P | C | V | regole: ItemAlteration; max provocazioni 3 nel tracker (getMaxTaunts); ItemAlteration sulla descrizione non letto; nessun effetto sui numeri; rif: guardianSimpleFeats, guardianTaunt | M |
| Juggernaut Charge | 8 | 2a | B | V | senza regole; azione di movimento+Strike, nessun numero; rif: guardianSimpleFeats | L |
| Mighty Bulwark | 8 | P | P | V | regole: FlatModifier+AdjustModifier; +4 Riflessi (buff sempre attivo, tipo circostanza di default) con armatura bulwark e Des soppressa dal TS Riflessi (calculateSavingThrow, solo con la feat); test in guardianFixes.test.ts. Il bonus base bulwark +3 (solo danni) e la perdita di Des senza la feat non sono implementati, quindi la 3a regola (sopprimere il base) e' superflua; rif: guardianSimpleFeats | L |
| Repositioning Block | 8 | L | A | V | regole: FlatModifier; FlatModifier item all'Atletica da livello scudo: @actor.heldShield.system.level.value ora nel contesto delle formule (scudo equipaggiato), modificatore calcolato; rif: guardianSimpleFeats | M |
| Shield from Arrows | 8 | R | B | V | senza regole; reazione, +4 CA ad alleato: nessun calcolo; rif: guardianSimpleFeats | L |
| Shield Wallop | 8 | 1a | B | V | senza regole; azione con condizione stupefied, nessun calcolo; rif: guardianSimpleFeats | L |
| Belly Flop | 10 | 1a | B | V | senza regole; azione; bonus oggetto dell'armatura all'Atletica non calcolato; rif: guardianSimpleFeats | L |
| Get Behind Me! | 10 | P | B | V | senza regole; solo testo (estende Intercept Attack); rif: guardianSimpleFeats | L |
| Momentum Strike | 10 | 2a | B | V | senza regole; azione con spinta, nessun numero; rif: guardianSimpleFeats | L |
| Shield Salvation | 10 | P | P | V | senza regole; flag shieldSalvationUsed ora azzerato dal riposo lungo (RestModal); resta manuale e non collegato ai PF dello scudo; rif: GuardianModal, guardianSimpleFeats, guardianTaunt | L |
| Sure-Footed | 10 | P | A | V | regole: AdjustModifier; getAC (sheetStats.ts) ignora la penalita' clumsy alla CA con armatura media/pesante; test in guardianFixes.test.ts. Non gestito 'armatura rotta' (nessun modello); rif: guardianSimpleFeats | - |
| Tough Cookie | 10 | 2a | B | V | senza regole; PF temporanei pari a meta' PF massimi una volta al giorno: azione non tracciata; rif: guardianSimpleFeats | L |
| Armor Break | 12 | 2a | C | V | regole: RollOption+AdjustModifier; toggle armorBreakActive nel modal (descrizione del modal inventata); danno ad area 11d6+ e AdjustModifier bulwark -1 non calcolati; rif: guardianSimpleFeats, guardianTaunt | M |
| Armored Counterattack | 12 | L | B | V | senza regole; reazione che prosegue Intercept Attack, solo testo; rif: guardianSimpleFeats | L |
| Devastating Shield Wallop | 12 | P | B | V | senza regole; TS Tempra contro CD di classe, nessun calcolo; rif: guardianSimpleFeats | L |
| Right Where You Want Them | 12 | P | B | V | regole: Note; distanze Spintone/Riposizionamento 10/15 ft: solo regola Note; rif: guardianSimpleFeats | L |
| Scattering Charge | 12 | 3a | B | V | senza regole; azione, nessun numero; rif: guardianSimpleFeats | L |
| Weakening Assault | 12 | 2a | B | V | senza regole; azione, nessun numero; rif: guardianSimpleFeats | L |
| Blanket Defense | 14 | 3a | B | V | senza regole; azione, nessun numero; rif: guardianSimpleFeats | L |
| Bloody Denial | 14 | 2a | B | V | senza regole; azione con TS Tempra contro CD di classe, nessun calcolo; rif: guardianSimpleFeats | L |
| Keep Up the Good Fight | 14 | R | B | V | senza regole; reazione (PF a 1, PF temporanei = livello): non tracciata; rif: guardianSimpleFeats | L |
| Clang! | 16 | R | B | V | senza regole; reazione, nessun numero; rif: guardianSimpleFeats | L |
| Clobber | 16 | 2a | A | V | regole: RollOption+DamageDice; DamageDice senza dieSize: readDamageDice usa il dado dell'arma (weaponDie passato da WeaponsPanel); il checkbox del pannello situazionale attiva i dadi extra nel tiro danno (+1 dado); rif: guardianSimpleFeats | - |
| Never! | 16 | P | A | V | regole: FlatModifier; FlatModifier +4 circostanza ai TS (saving-throw -> all-saves) offerto come modificatore opzionale con condizione 'never' da confermare; rif: guardianSimpleFeats | M |
| Demolish Defenses | 18 | 2a | P | V | regole: RollOption+DamageDice; DamageDice senza dieSize: readDamageDice usa il dado dell'arma (weaponDie passato da WeaponsPanel); il checkbox del pannello situazionale attiva i dadi extra nel tiro danno: +1 dado; il secondo dado contro il provocato si applica con il toggle manuale 'bersaglio provocato' (confermato dal giocatore al tavolo, nessun modello del bersaglio); rif: guardianSimpleFeats | L |
| Perfect Protection | 18 | P | D | V | regole: EphemeralEffect; EphemeralEffect: prova DC 14/12/10 sui colpi critici subiti non gestita; rif: guardianSimpleFeats | M |
| Quick Vengeance | 18 | P | B | V | regole: ItemAlteration; ItemAlteration solo sulla descrizione; azione extra Quickened non tracciata; rif: guardianSimpleFeats | L |
| Shield from Spells | 18 | P | B | V | regole: ItemAlteration; ItemAlteration solo testo (estende Shield from Arrows); rif: guardianSimpleFeats | L |
| Great Shield Mastery | 20 | P | P | V | senza regole; getAC usa il bonus 'AC increases to +N' dal testo dello scudo (torre/pavise +4) quando lo scudo e' alzato; Scudo Fortezza: testo senza numero, +4 dalla tabella Treasure Vault (+3/+4); riquadro promemoria nella tab Aegis; rif: guardianSimpleFeats | L |
| Unyielding Force | 20 | P | A | V | regole: Resistance; Resistance fisica 6+meta' livello con armatura media/pesante applicata da recalculateResistances (predicato armor:category derivato in situationalToggles); guardianTaunt.getGuardianArmorResistance e' un calcolo parallelo solo per il modal; rif: guardianSimpleFeats, guardianTaunt | M |

## Azioni di classe (2)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Intercept Attack | 0 | R | B | V | senza regole; reazione core del guardiano: nessuna azione in scheda ne' calcolo (assorbimento danno con resistenze proprie); solo testo; nessun rif. | M |
| Taunt | 0 | 1a | C | V | senza regole; GuardianModal traccia i nemici provocati (guardianTaunt.activeTaunts, max 1 o 3 con Group Taunt, penalita' -1 salvata); l'effetto (-1 circostanza a tiri/CD del nemico, off-guard) e' sul lato nemico: nessun numero calcolato sulla scheda; nessuna scadenza automatica. Vale per feature e azione; rif: GuardianModal, guardianTaunt | M |

## Top lacune

1. **Guardian's Techniques** (Class feature, liv 1, D, H): nessun codice: Ever Ready (reazione extra al tiro iniziativa solo per reazioni da guardiano) non tracciata; GrantItem Intercept Attack ignorato, nessuna azione/reazione in scheda
2. **Shield Block** (Class feature, liv 1, P, M): GrantItem del talento generale non gestito per classe; la scheda ha scudo, alzare lo scudo (shieldState.raised, toggle self:effect:raise-a-shield) e PF/durezza scudo con danno inserito a mano (DefensePanel.handleDamageShield), ma nessuna reazione Shield Block che riduca il danno di durezza
3. **Punishing Shove** (Talento, liv 1, D, M): danno da Spintone (For + rango Atletica) non calcolato: regola Note, nessun codice
4. **Perfect Protection** (Talento, liv 18, D, M): EphemeralEffect: prova DC 14/12/10 sui colpi critici subiti non gestita

## File morti citati

`__validation_test`

