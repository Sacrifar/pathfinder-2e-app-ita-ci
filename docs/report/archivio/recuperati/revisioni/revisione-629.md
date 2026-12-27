# Revisione PR #629: tiri di guarigione

Branch `claude/fix-tiri-guarigione`, head `b2d8e2d93`, base `origin/lavoro/migliorie-6` `3fa793036`. Solo lettura del diff e dei dati, nessun test lanciato.

## Esito

**0 alte, 0 medie, 0 basse.** Due osservazioni preesistenti, sotto.

## Cosa ho controllato

### Predicato `healingOnly` nel loader (`pf2e-loader.ts:1025-1026`)

- La clausola nuova è `!damage && descriptionRollsOnlyHealing(description)`: è lo stesso predicato che prima stava in `isHealingOnlySpell`, spostato tal quale in `spellTextHealing.ts`. Non cambia l'insieme degli incantesimi riconosciuti come cura, cambia solo che ora il flag arriva a tutti i lettori di `spell.healingOnly` (bonus ai danni, Inno, spunte).
- `damage` a quel punto contiene già il danno degli overlay (`pf2e-loader.ts:949-952`): Imposizione delle Mani e Tocco del Vuoto hanno danno, quindi non diventano `healingOnly`. Corretto.
- **Falsi positivi su chi cura e danneggia:** nessuno. Il predicato chiede che ogni parte di ogni `@Damage` sia `healing`, e vale solo senza danno nel dato. Life-Giving Form, Tree of Life and Death e Holy Host hanno tag di danno nel testo e restano fuori. Il test di scansione (`spellHealingLabel.test.ts`) fissa l'insieme a quattro nomi e richiede che siano tutti `healingOnly`.
- Ho letto le description complete dei quattro: Faro Vitale, Sanguisuga Divina («you regain 6d6 Hit Points»), Gioia del Rovistatore (cura a un alleato al congedo) e Aura della Fiamma Vigile («You recover (3*rank)»). Nessuno ha un danno scritto senza tag che il flag farebbe perdere.
- Nessuna errata aggiunge danno a questi quattro dopo il loader (grep su `src` fuori da `pf2e/`).

### I bonus ai danni non spariscono dagli incantesimi di danno

- Furia Elementale e Magia del Sangue ora richiedono `!spell.healingOnly` (`buildSpellRollData.ts:232-235`). Su un incantesimo di danno il flag è falso, quindi non cambia nulla. Guarigione e Danno (Heal/Harm) non sono `healingOnly`: le spunte restano.
- `getBloodMagicDamageModifiers` (`sorcererBloodMagic.ts:68`) produce solo danno tipizzato (`DAMAGE_TYPES`), nessuna voce di cura: escluderla dalle cure pure è corretto (Player Core 2: «1 damage per spell rank»).
- `spellDescriptionDamageFormula` ora riceve sempre il rango (`buildSpellRollData.ts:117`). Rischio di potenziamento contato due volte: verificato sui dati, Weaponize Secret (`7d6`) e Implement of Destruction (`2d6`), gli unici in `SPELL_DESCRIPTION_DAMAGE_HEIGHTENING`, non scrivono `@item.` nei tag. Il test `spellDescriptionRank.test.ts` controlla che chi non nomina il rango non cambi.
- `evaluateArithmetic` tocca solo le espressioni senza dadi né riferimenti (la `d` di «1d6» la esclude), quindi i tiri di danno con dadi restano identici.

### Regole sulle description complete e sui manuali

- **Faro Vitale** (Player Core p. 28164 del txt): 4d10, 4d8, 4d6, 4d4 a creature diverse, poi finisce; «Heightened (+1) one additional die… using the normal die size for that step». `getSpellHealingSteps` = `${rango}d${dado}`: giusto. L'innato a rango fisso 5 (`innateSpellSourcesAncestry.ts:714`) passa da `heightenedLevel`, quindi 5d10 e seguenti.
- **Imposizione delle Mani / Tocco del Vuoto** (Player Core 2 p. 256): «regains 6 Hit Points», «Heightened (+1) The amount of healing increases by 6». `6 × castRank` senza dadi e senza bonus ai danni: giusto. L'override di `healing` in `resolveSpellDamage` viene dopo il ramo Heal/Harm, ma i due incantesimi non sono in quell'elenco.
- **Gioia del Rovistatore**: «(ceil(@item.level/2))d4», Heightened (+2) +1d4 → al livello 14 (rango 7) 4d4, come nella ricetta. **Aura della Fiamma Vigile**: «3*@item.level», Heightened (+1) +3 → al rango 7 21 PF, come nella ricetta.

### Audit k9 (`k9Spells.audit.test.ts:191-192`)

- Non indebolito. `replace(/^.*·\s*/, '')` agisce solo sulle celle con «·», e l'unico produttore è il ramo a due formule di `formatResolvedSpellDamage` (`spellRollModifiers.ts:260`, cura prima, danno dopo). Prima il pulsante «Danno» veniva confrontato col ramo della cura, che per Guarigione/Danno coincide solo per caso. Ora lo si confronta col ramo del danno, quindi il controllo è più stretto. Celle senza «·»: identiche a prima.

### Altro

- `isHealingOnlySpell` ora legge solo il flag. I lettori che gli passavano `rawDescription` (finestra, etichette, dettaglio) ricevono lo stesso risultato perché il loader decide con la stessa funzione.
- `healingIsOwnFormula` mette sempre «Guarigione:» davanti al ramo di Imposizione delle Mani, anche con l'etichetta del danno presente: serve, perché «42 vitalità · 7d6 vitalità» non distinguerebbe i due rami.
- Pulsanti del Faro: le chiavi sono le formule, diverse per ogni passo. Il pulsante «Danno» e il suo critico sono nascosti quando ci sono i passi.
- Chiave nuova `spell.healingStepsNote` presente in EN e IT.

## Osservazioni (preesistenti, non della PR)

1. `k9Spells.audit.test.ts:188` riconosce il pulsante di cura con `/^(Cura|Healing)/`, ma in italiano il titolo comincia con «Guarigione:». Su Faro Vitale (o un'altra cura pura) in una fixture italiana, k9 tratterebbe il pulsante di cura come danno e lo confronterebbe con la cella «—». Oggi è verde perché nessuna fixture lo raggiunge. Il delegato l'ha già proposto come «Candidato strumento»: leggere la parola da `t('spell.healing')`.
2. La nota `spell.healingStepsNote` dice «Dopo la quarta»: vale solo per Faro Vitale, l'unico in `SPELL_HEALING_STEPS`. Se la tabella si allarga, la nota va resa generica o legata al numero dei passi.

## Da ricontrollare nel browser

Le quattro righe del report del delegato bastano. Due accenti:
- Faro Vitale a 375: i quattro pulsanti e la nota vanno a capo dentro la finestra, senza uscire dai bordi.
- Imposizione delle Mani: dopo il tiro di «Guarigione», premendo «Danno» la formula resta 7d6 (le spunte di cura non passano al danno).
