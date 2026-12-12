<!-- audit-summary: {"name":"alchemist","kind":"class","total":131,"A":20,"B":69,"C":25,"D":0,"P":17,"V":130} -->
# Audit classe: alchemist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 131 · A 20 · B 69 · C 25 · D 0 · P 17. **Verificate a mano: 130/131**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (58)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Advanced Alchemy | 1 | P | P | V | regole: CraftingAbility; slot 4+Int (+Efficient Alchemy); tab oggetti giornalieri del modale con selettore dal formulario (solo formule note, livello <= personaggio, alchemico consumabile; test) e nomi leggibili; il CraftingPanel applica per l'Alchimista gli stessi controlli di idoneita' e il tetto slot; rif: craftingSlots | H |
| Alchemy | 1 | P | P | V | regole: GrantItem+Note; Alchemical Crafting gia' concesso come feat di classe; Quick Alchemy, Advanced Alchemy e Versatile Vials sono UI nel modale; il Formulario vuoto si aggiunge all'inventario con un pulsante esplicito (mai in automatico, test); nessun rif. | H |
| Bomber | 1 | P | C | V | regole: Note+ActiveEffectLike+RollOption+ItemAlteration; scelta campo via classSpecializationId; benefici (splash solo sul bersaglio, vial a freddo/elettricita'/fuoco) solo testo nel modale; ItemAlteration/RollOption non letti; rif: alchemistBombs, alchemistResearchField | M |
| Chirurgeon | 1 | P | C | V | regole: ActiveEffectLike+ItemAlteration; scelta campo; Crafting al posto di Medicina e vial curative solo testo; chirurgeonUseCraftingForMedicine e' codice morto (nessun chiamante); rif: alchemistBombs, alchemistElixirs, alchemistResearchField | M |
| Formula Book | 1 | P | P | V | regole: GrantItem; formule gestite a mano in CraftingPanel (character.formulas); il modale mostra il numero di formule nel formulario e il tetto di classe (2 + 2 per livello, test); nessun blocco ne' concessione automatica; nessun rif. | M |
| Infused Reagents | 1 | P | B | V | regole: ActiveEffectLike; non e' una class feature Remaster del Player Core (e' legacy): rimossa la risorsa inventata 'Reagenti Infusi'; sostituita da 'Fiale Versatili' (2+Int); nessun rif. | L |
| Mutagenist | 1 | P | P | V | regole: ActiveEffectLike+ItemAlteration; scelta campo; bevendo un mutageno i PF temporanei (Int minimo 0 + meta' livello) con l'attesa di 1 minuto, e la fiala di campo che toglie lo svantaggio per 1 minuto spendendo una Fiala Versatile (test); i PF scaduti li abbassa il giocatore; rif: alchemistResearchField, mutagenDrink, mutagenActions | M |
| Quick Alchemy | 1 | P | P | V | regole: GrantItem+CraftingAbility; consumo fiale dal modale (pulsanti Alchimia Rapida); il pulsante 'Crea' spende 1 fiala (2 con Doppia Miscela) e mette l'oggetto in inventario con flag quickAlchemy (test); l'oggetto resta potente fino all'inizio del tuo prossimo turno (Player Core 2): lo scarto e' un pulsante manuale, nessun timer; Quick Vial (fiala solo-bomba, fino a fine turno) non modellata; con Doppia Miscela i due oggetti possono essere diversi (due creazioni da 1 fiala); nessun rif. | M |
| Research Field | 1 | P | P | V | regole: ChoiceSet+GrantItem; scelta salvata in classSpecializationId e letta da getAlchemistResearchField; GrantItem delle class feature non applicato; le 2 formule comuni di 1° livello del campo si scelgono nel modale (Overview, tetto 2, test); benefici di campo solo testo; rif: AlchemistModal, classSpecializations | M |
| Toxicologist | 1 | P | C | V | regole: ActiveEffectLike+ItemAlteration+RollOption+DamageAlteration; scelta campo; attivare veleno a 1 azione, acido/veleno flessibile solo testo; getToxicologistPoisonResistance e' codice morto; rif: alchemistBombs, alchemistPoisons, alchemistResearchField | M |
| Versatile Vials | 1 | P | P | V | regole: SpecialResource; risorsa 'Fiale Versatili' (2+Int, dal pannello Risorse, ricarica al riposo giornaliero); nel modale pulsanti spendi 1/2 fiale (Alchimia Rapida/Doppia Miscela) e recupero 2 (3 dal liv. 9) ogni 10 min (test); la risorsa va aggiunta a mano dal pannello Risorse; rif: InvestigatorModal, classResourceTemplates, alchemistVials | M |
| Field Discovery | 5 | P | B | V | regole: GrantItem; scelta della scoperta non gestita; il modale mostra solo il testo per campo (GrantItem non applicato); nessun rif. | L |
| Field Discovery (Bomber) | 5 | P | B | V | regole: AdjustModifier; splash = Int (min 1) in getBombSplashDamage (solo visualizzazione modale); AdjustModifier non letto nei tiri; nessun rif. | M |
| Field Discovery (Chirurgeon) | 5 | P | B | V | senza regole; +temp HP pari a Int agli elisir curativi solo testo; nessun rif. | L |
| Field Discovery (Mutagenist) | 5 | P | A | V | senza regole; pulsante sul mutageno acceso: ritira il TS su Tempra e lo chiude (test); rif: mutagenActions, useMutagenAction | L |
| Field Discovery (Toxicologist) | 5 | P | A | V | regole: Resistance; resistenza veleno = meta' livello applicata in recalculateResistances (test alchemistFixes); rif: recalcDefenses | - |
| Powerful Alchemy | 5 | P | C | V | regole: AdjustModifier; promemoria nel modale dal liv. 5 con il valore numerico della CD di classe (calculateClassDC, Int); la CD dell'oggetto infuso non e' tracciata (nessun modello di oggetto con CD); nessun rif. | M |
| Alchemical Weapon Expertise | 7 | P | A | V | regole: ActiveEffectLike; verificato a mano: classProgressions: gruppo bombe + semplici + senz'armi esperto a 7; applicato dal calcolo proficienza arma; nessun rif. | - |
| Perpetual Infusions | 7 | P | B | V | regole: GrantItem; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Infusions (Bomber) | 7 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Infusions (Chirurgeon) | 7 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Infusions (Mutagenist) | 7 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Infusions (Toxicologist) | 7 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Will Expertise | 7 | P | A | V | senza regole; verificato a mano: classProgressions: Volonta' esperto a 7; nessun rif. | - |
| Alchemical Expertise | 9 | P | P | V | senza regole; CD classe esperta a 9 (classProgressions, A); recupero 3 vial non tracciato (nessun contatore vial); nessun rif. | L |
| Double Brew | 9 | P | C | V | senza regole; batch 2 mostrato nel modale (getQuickAlchemyBatchSize), nessun consumo di vial ne' creazione reale; nessun rif. | L |
| Perception Expertise | 9 | P | A | V | senza regole; verificato a mano: classProgressions: Percezione esperta a 9; nessun rif. | - |
| Advanced Vials | 11 | P | B | V | regole: GrantItem; solo testo per campo (GrantItem non applicato); nessun rif. | H |
| Advanced Vials (Bomber) | 11 | P | B | V | regole: RollOption+AdjustStrike; vial con materiale speciale: solo testo; nessun rif. | L |
| Advanced Vials (Chirurgeon) | 11 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Advanced Vials (Mutagenist) | 11 | P | A | V | senza regole; resistenza fisica = meta' livello finche' dura la fiala di campo (test); rif: mutagenRules, recalcDefenses | M |
| Chemical Hardiness | 11 | P | A | V | regole: AdjustDegreeOfSuccess; Tempra maestro a 11 + successo→critico via saveDegreeUpgrades (test alchemistFixes); rif: saveDegreeUpgrades | - |
| Perpetual Potency | 11 | P | B | V | regole: GrantItem; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Potency (Bomber) | 11 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Potency (Chirurgeon) | 11 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Potency (Mutagenist) | 11 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Potency (Toxicologist) | 11 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| (Choice) Greater Field Discovery (file mancante) | 13 | ? | B | E | senza regole; nessun rif. | L |
| Alchemist Armor Expertise (Level 13) | 13 | P | A | V | senza regole; verificato a mano: classProgressions: leggera/media/senza armatura esperto a 13; nessun rif. | - |
| Greater Field Discovery | 13 | P | B | V | regole: GrantItem; solo testo per campo (GrantItem non applicato); nessun rif. | M |
| Greater Field Discovery (Bomber) | 13 | P | B | V | regole: Note; splash 10/15 ft solo testo; il modale usa Expanded Splash per il raggio; nessun rif. | M |
| Greater Field Discovery (Chirurgeon) | 13 | P | B | V | regole: RollOption+DamageAlteration+FlatModifier+AdjustModifier; massimo PF dall'elisir della vita non applicato (FlatModifier/DamageAlteration non letti); nessun rif. | M |
| Greater Field Discovery (Mutagenist) | 13 | P | P | V | senza regole; due mutageni insieme contano entrambi (libreria e modale, test); senza la scoperta le carte ricordano che il secondo tenta di controbilanciare il primo, con la scoperta il terzo fa perdere i benefici di uno (solo promemoria: si toglie a mano); fiala di campo sul mutageno scelto (un pulsante per mutageno); rif: alchemist, mutagenRules | L |
| Greater Field Discovery (Toxicologist) | 13 | P | B | V | senza regole; solo testo (veleno a ferita che si propaga); nessun rif. | L |
| Medium Armor Expertise | 13 | P | A | V | regole: ItemAlteration; verificato a mano: classProgressions: armature leggere/medie esperto a 13; sezione Inventor irrilevante; rif: armorSpecialization | - |
| Weapon Specialization | 13 | P | A | V | regole: FlatModifier+AdjustModifier; verificato a mano: weaponSpecialization.ts: Alchemist livello 13, +2/+3/+4 per rango; mostrato in damageBreakdown; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Alchemical Alacrity | 15 | P | B | V | senza regole; batch 3 non implementato: getQuickAlchemyBatchSize non supera 2; nessun rif. | L |
| Alchemical Weapon Mastery | 15 | P | A | V | regole: ActiveEffectLike; verificato a mano: classProgressions: maestro a 15 (bombe, semplici, senz'armi); nessun rif. | - |
| Explosion Dodger | 15 | P | A | V | regole: AdjustDegreeOfSuccess; Riflessi maestro a 15 + successo→critico via saveDegreeUpgrades (test alchemistFixes); rif: saveDegreeUpgrades | - |
| Abundant Vials | 17 | P | C | V | regole: GrantItem+ItemAlteration; promemoria nel modale dal liv. 17 (veloce permanente, solo Alchimia Rapida, una fiala); azione extra e fiala rapida non tracciate; nessun rif. | M |
| Alchemical Mastery | 17 | P | A | V | senza regole; verificato a mano: classProgressions: CD classe maestra a 17; nessun rif. | - |
| Perpetual Perfection | 17 | P | B | V | regole: GrantItem; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Perfection (Bomber) | 17 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Perfection (Chirurgeon) | 17 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Perfection (Mutagenist) | 17 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Perpetual Perfection (Toxicologist) | 17 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; nessun rif. | L |
| Alchemist Armor Mastery (Level 19) | 19 | P | A | V | senza regole; verificato a mano: classProgressions: leggera/media/senza armatura maestro a 19; nessun rif. | - |
| Medium Armor Mastery | 19 | P | A | V | senza regole; verificato a mano: classProgressions: leggera/media/senza armatura maestro a 19; nessun rif. | - |

## Talenti (70)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Alchemical Assessment | 1 | P | B | V | regole: Note; solo testo (Identificare alchemico a 1 azione); rif: alchemistSimpleFeats | L |
| Alchemical Familiar | 1 | P | P | V | regole: ActiveEffectLike; rimosse le abilita' inventate: il modale mostra solo Costrutto (permanente, fuori limite) e il modificatore Int usato per Percezione/Acrobazia/Furtivita' del famiglio (test); creazione del compagno nella scheda non verificata; rif: AlchemistModal, alchemicalFamiliar, alchemistSimpleFeats | L |
| Blowgun Poisoner | 1 | P | B | V | regole: Note; solo testo; rif: alchemistSimpleFeats | L |
| Far Lobber | 1 | P | C | V | regole: AdjustStrike; getBombRangeIncrement: 30 ft mostrato nel modale, corretto, ma non entra nel tiro/gittata dell'arma (AdjustStrike non letto); rif: alchemistBombs, alchemistSimpleFeats | M |
| Quick Bomber | 1 | 1a | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Soothing Vials | 1 | P | B | V | senza regole; solo testo; rimosso il bonus +2 PF inventato (getElixirHealingBonus = 0); vero effetto (nuovo TS Volonta' +1 item) non implementato; rif: alchemistSimpleFeats | L |
| Clotting Elixirs | 2 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Demolition Charge | 2 | P | B | V | senza regole; solo testo; azione hazard 'Fire in the Hole' assente; rif: alchemistSimpleFeats | L |
| Improvise Admixture | 2 | 1a | B | V | senza regole; solo testo; nessun contatore vial; rif: alchemistSimpleFeats | L |
| Pernicious Poison | 2 | P | C | V | senza regole; flag nel modale (azione gratuita inventata: il talento infligge danno pari al livello del veleno), danno non calcolato; rif: AlchemistModal, alchemistSimpleFeats | L |
| Revivifying Mutagen | 2 | 1a | P | V | senza regole; pulsante sul mutageno acceso: tira 1d6 ogni 2 livelli e lo chiude (test); i PF li aggiorna il giocatore; rif: mutagenActions, useMutagenAction, alchemistSimpleFeats | M |
| Smoke Bomb | 2 | P | B | V | regole: Note+RollOption; solo testo; rif: alchemistSimpleFeats | L |
| Calculated Splash | 4 | P | C | V | regole: AdjustModifier; splash = Int (min 0) al posto del normale in getBombSplashDamage (solo visualizzazione); non entra nei tiri; rif: alchemistSimpleFeats | M |
| Chemical Purification | 4 | L | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Efficient Alchemy (Alchemist) | 4 | P | A | V | regole: ActiveEffectLike; verificato a mano: ActiveEffectLike su advancedAlchemy.maxSlots letto da getCraftingEntryValue (test craftingSlots: 6+Int); resta il bug base 4+Int di Advanced Alchemy; batch doppio in downtime non calcolato; rif: alchemistSimpleFeats | M |
| Enduring Alchemy | 4 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Fermenting Liquors | 4 | 1a | B | V | senza regole; solo testo; nessuna azione/cura; rif: alchemistSimpleFeats | L |
| Healing Bomb | 4 | P | B | V | senza regole; solo testo; nessun lancio/cura calcolato; rif: alchemistBombs, alchemistSimpleFeats | L |
| Invigorating Elixir | 4 | P | C | V | regole: ItemAlteration; modale mostra ora la neutralizzazione (rango meta' livello arrotondato per eccesso, mod = CD classe-10); rimossa la regola inventata 'bere due elisir'; scelta condizione e controllo non implementati; rif: AlchemistModal, alchemistSimpleFeats | L |
| Longshanks Slam | 4 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Numbing Spice Exhalation | 4 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Regurgitate Mutagen | 4 | 1a | A | V | senza regole; pulsante sul mutageno acceso: tira l'acido (1d6 ogni 2 livelli) con la CD di classe per i Riflessi e lo chiude (test); resta un helper vecchio ad azione gratuita in alchemistMutagens, senza chiamanti nella scheda; rif: mutagenActions, useMutagenAction | L |
| Tenacious Toxins | 4 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Artokus's Fire | 6 | L | B | V | regole: RollOption+Note+DamageDice; solo testo (danno persistente extra) e DamageDice non letto; rif: alchemistSimpleFeats | M |
| Combine Elixirs | 6 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Combustible Poison | 6 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Debilitating Bomb | 6 | P | C | V | regole: RollOption+Note; elenco effetti corretto (abbagliato, assordato, impreparato, -5 ft Velocita'); CD classe del TS e applicazione non calcolati; rif: AlchemistModal, alchemistSimpleFeats | M |
| Directional Bombs | 6 | P | B | V | regole: RollOption+Note; solo testo; rif: alchemistSimpleFeats | L |
| Fortified Elixirs | 6 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Sticky Poison | 6 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Alter Admixture | 8 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Blazing Mutagen | 8 | P | P | V | senza regole; spunta sul mutageno acceso: 1d4 persistenti da fuoco sui Colpi in mischia e tiro dei 2d4 su di se' (test); il danno su di se' lo applica il giocatore; rif: mutagenRules, weaponOptionalModifiers | L |
| Glitter Crystals | 8 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Improved Invigorating Elixir | 8 | P | C | V | regole: ChoiceSet; ChoiceSet (fisica/mentale) non salvato; solo flag nel modale; rif: alchemistSimpleFeats | L |
| Mutant Physique | 8 | P | P | V | regole: ItemAlteration+FlatModifier+AdjustModifier+Resistance; tre toggle manuali nel modale (Mutageno Bestiale, Juggernaut, Argento Vivo) con scelta della qualita' (inferiore/moderato/superiore/maggiore, limitata dal livello): bonus di oggetto e malus -2 di ciascun mutageno come buff ricalcolati (Atletica e attacchi senz'armi, Riflessi/Acrobazia/Furtivita', Tempra, Volonta'/Percezione/iniziativa, Velocita'); con la feat: Intimidire, artiglio/fauci con dado maggiorato e deadly d10, resistenza fisica meta' livello, Passo/spazi stretti come testo (test; dati pf2e + Player Core 2). Non tracciati: PF temporanei e miglioramento gradi Tempra del Juggernaut, perdita PF e bonus agli attacchi Des dell'Argento Vivo, durata; rif: alchemistSimpleFeats, recalcDefenses | M |
| Perpetual Breadth | 8 | P | B | V | senza regole; LEGACY: feature del Core Rulebook (liv. 7/11/17, con reagenti infusi), assente dal Player Core 2 Remaster (verificato su Nethys e nel manuale); tab Perpetue e codice relativo (perpetualInfusions.ts, alchemistPerpetual, chiavi i18n) rimossi; rif: alchemistSimpleFeats | L |
| Pinpoint Poisoner | 8 | P | C | V | senza regole; rimosso l'uso di Dex per la CD (CD veleno = CD classe con Int); vero effetto (-2 al TS iniziale del bersaglio off-guard) non implementato; rif: alchemistSimpleFeats | L |
| Retaliatory Cleansing | 8 | R | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Sticky Bomb | 8 | P | C | V | regole: RollOption+FlatModifier; hasStickyBombAvailable, durata '1 round' inventata; danno persistente = splash non calcolato; rif: alchemistSimpleFeats | L |
| Advanced Efficient Alchemy | 10 | P | A | V | regole: ActiveEffectLike; verificato a mano: ActiveEffectLike 8/10+Int via getCraftingEntryValue (test craftingSlots); rif: alchemistSimpleFeats | M |
| Expanded Splash | 10 | P | C | V | regole: RollOption+FlatModifier+Note; toggle manuale nel modale bombe (activeToggles 'alchemist:expanded-splash'): raggio 10 ft e +Int (status) allo splash solo quando attivo; test alchemistFixes; rif: AlchemistModal, alchemistSimpleFeats | L |
| Greater Debilitating Bomb | 10 | P | C | V | regole: Note+ItemAlteration; elenco esteso con maldestro 1, infiacchito 1, stupefatto 1, -10 ft; applicazione non calcolata; rif: alchemistSimpleFeats | L |
| Lingering Bomb | 10 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Merciful Elixir | 10 | L | C | V | senza regole; flag nel modale; azione 'reazione' inventata; controincantesimo non calcolato; rif: alchemistSimpleFeats | L |
| Potent Poisoner | 10 | P | C | V | senza regole; rimosso il +2 circostanza inventato; vero effetto (CD oggetto fino a +4 senza superare la CD classe) non implementato; rif: alchemistSimpleFeats | L |
| Sour Bomb | 10 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Unstable Concoction | 10 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Balm Bomb | 12 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Extend Elixir | 12 | P | P | V | senza regole; durata e contatore dei mutageni accesi raddoppiati (test); gli altri elisir restano solo nel moltiplicatore del modale; rif: mutagenRules, mutagenDrink | L |
| Shaped Contaminant | 12 | P | B | V | regole: FlatModifier; +3 status ai TS contro veleni inalati (FlatModifier saving-throw) non applicato come modificatore situazionale; codice poisons (contatto/ingestione) inventato; rif: alchemistSimpleFeats | L |
| Supreme Invigorating Elixir | 12 | P | B | V | regole: ItemAlteration; solo testo; rif: alchemistSimpleFeats | L |
| Uncanny Bombs | 12 | P | P | V | regole: AdjustStrike+Note+EphemeralEffect; getBombRangeIncrement = 60 ft dal liv. 12 con il talento (test); -1 copertura e prova piatta automatica solo regola da tavolo; rif: alchemistBombs, alchemistSimpleFeats | L |
| Double Poison | 14 | P | C | V | senza regole; rimosso il raddoppio di dadi e il +2 CD inventati; vero effetto (due veleni a ferita fusi) non implementato; rif: alchemistSimpleFeats | L |
| Greater Merciful Elixir | 14 | P | C | V | senza regole; flag nel modale; azione libera inventata; rif: alchemistSimpleFeats | L |
| Mutant Innervation | 14 | P | B | V | senza regole; solo testo; helper nel modale con descrizione inventata; rif: alchemistSimpleFeats | L |
| True Debilitating Bomb | 14 | P | C | V | regole: Note+ItemAlteration; elenco esteso con infiacchito 2, stupefatto 2, -15 ft; applicazione non calcolata; rif: alchemistSimpleFeats | L |
| Eternal Elixir | 16 | P | P | V | senza regole; spunta sulla carta di un mutageno di livello al massimo meta' del tuo: indefinito, uno solo, resta col riposo (test); gli altri elisir non sono seguiti; rif: mutagenDuration | L |
| Exploitive Bomb | 16 | P | B | V | regole: Note+RollOption; ignora resistenza pari al livello: solo testo, non nei tiri; rif: alchemistSimpleFeats | M |
| Persistent Mutagen | 16 | P | A | V | senza regole; spunta 'una volta al giorno' sulla carta del mutageno della libreria: niente contatore, dura fino alle preparazioni; il riposo lungo lo chiude e ridà l'uso (test); i mutageni fisici del modale non hanno durata; rif: alchemistSimpleFeats | L |
| Improbable Elixirs | 18 | P | C | V | senza regole; getImprobableElixirEffect casuale nel modale (non la regola: pozioni a scelta pari a Int); rif: alchemistSimpleFeats | L |
| Miracle Worker | 18 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Perfect Debilitation | 18 | P | B | V | regole: Note; solo testo; rif: alchemistSimpleFeats | L |
| Alchemical Revivification | 20 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Astonishing Explosion | 20 | L | C | V | senza regole; hasAstonishingExplosionAvailable: descrizione INVENTATA (massimizza danno); vero: bersaglio off-guard 1 round, Stunned 1 sul critico; rif: alchemistSimpleFeats | L |
| Craft Philosopher's Stone | 20 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |
| Efficient Alchemy (Paragon) | 20 | P | B | V | senza regole; Foundry stesso segnala 'non automatizzato' (incompatibile con Remaster); rif: alchemistSimpleFeats | L |
| Mega Bomb | 20 | P | C | V | senza regole; hasMegaBombAvailable: descrizione INVENTATA (due bombe); vero: attivita' 2 azioni, esplosione 60 ft con TS; rif: alchemistSimpleFeats | L |
| Perfect Mutagen | 20 | P | A | V | senza regole; toglie lo svantaggio dai mutageni accesi da te (libreria e interruttori fisici, PF dell'Argentovivo compresi), non da quelli ricevuti da un alleato (test per famiglia); il sanguinamento del Sanguigno e la prova piatta del Sangue di Guerra sono solo testo; rif: alchemistSimpleFeats | L |
| Plum Deluge | 20 | 3a | C | V | senza regole; hasPlumDelugeAvailable: descrizione INVENTATA (aumenta dadi bomba); vero: esplosione di veleno da contatto; rif: alchemistSimpleFeats | L |
| Wish Alchemy | 20 | P | B | V | senza regole; solo testo; rif: alchemistSimpleFeats | L |

## Azioni di classe (3)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Fire in the Hole | 0 | R | B | V | senza regole; reazione dell'hazard di Demolition Charge: solo testo; nessun rif. | L |
| Mutagenic Flashback | 0 | L | B | V | senza regole; solo testo; nessun elenco mutageni consumati; nessun rif. | L |
| Quick Alchemy | 0 | 1a | P | V | regole: CraftingAbility; consumo fiale dal modale (pulsanti Alchimia Rapida); il pulsante 'Crea' spende 1 fiala (2 con Doppia Miscela) e mette l'oggetto in inventario con flag quickAlchemy (test); l'oggetto resta potente fino all'inizio del tuo prossimo turno (Player Core 2): lo scarto e' un pulsante manuale, nessun timer; Quick Vial (fiala solo-bomba, fino a fine turno) non modellata; con Doppia Miscela i due oggetti possono essere diversi (due creazioni da 1 fiala); nessun rif. | M |

## Top lacune

1. **Advanced Alchemy** (Class feature, liv 1, P, H): slot 4+Int (+Efficient Alchemy); tab oggetti giornalieri del modale con selettore dal formulario (solo formule note, livello <= personaggio, alchemico consumabile; test) e nomi leggibili; il CraftingPanel applica per l'Alchimista gli stessi controlli di idoneita' e il tetto slot
2. **Alchemy** (Class feature, liv 1, P, H): Alchemical Crafting gia' concesso come feat di classe; Quick Alchemy, Advanced Alchemy e Versatile Vials sono UI nel modale; il Formulario vuoto si aggiunge all'inventario con un pulsante esplicito (mai in automatico, test)
3. **Advanced Vials** (Class feature, liv 11, B, H): solo testo per campo (GrantItem non applicato)
4. **Quick Alchemy** (Azione, liv 0, P, M): consumo fiale dal modale (pulsanti Alchimia Rapida); il pulsante 'Crea' spende 1 fiala (2 con Doppia Miscela) e mette l'oggetto in inventario con flag quickAlchemy (test); l'oggetto resta potente fino all'inizio del tuo prossimo turno (Player Core 2): lo scarto e' un pulsante manuale, nessun timer; Quick Vial (fiala solo-bomba, fino a fine turno) non modellata; con Doppia Miscela i due oggetti possono essere diversi (due creazioni da 1 fiala)
5. **Formula Book** (Class feature, liv 1, P, M): formule gestite a mano in CraftingPanel (character.formulas); il modale mostra il numero di formule nel formulario e il tetto di classe (2 + 2 per livello, test); nessun blocco ne' concessione automatica
6. **Quick Alchemy** (Class feature, liv 1, P, M): consumo fiale dal modale (pulsanti Alchimia Rapida); il pulsante 'Crea' spende 1 fiala (2 con Doppia Miscela) e mette l'oggetto in inventario con flag quickAlchemy (test); l'oggetto resta potente fino all'inizio del tuo prossimo turno (Player Core 2): lo scarto e' un pulsante manuale, nessun timer; Quick Vial (fiala solo-bomba, fino a fine turno) non modellata; con Doppia Miscela i due oggetti possono essere diversi (due creazioni da 1 fiala)
7. **Research Field** (Class feature, liv 1, P, M): scelta salvata in classSpecializationId e letta da getAlchemistResearchField; GrantItem delle class feature non applicato; le 2 formule comuni di 1° livello del campo si scelgono nel modale (Overview, tetto 2, test); benefici di campo solo testo
8. **Versatile Vials** (Class feature, liv 1, P, M): risorsa 'Fiale Versatili' (2+Int, dal pannello Risorse, ricarica al riposo giornaliero); nel modale pulsanti spendi 1/2 fiale (Alchimia Rapida/Doppia Miscela) e recupero 2 (3 dal liv. 9) ogni 10 min (test); la risorsa va aggiunta a mano dal pannello Risorse
9. **Mutant Physique** (Talento, liv 8, P, M): tre toggle manuali nel modale (Mutageno Bestiale, Juggernaut, Argento Vivo) con scelta della qualita' (inferiore/moderato/superiore/maggiore, limitata dal livello): bonus di oggetto e malus -2 di ciascun mutageno come buff ricalcolati (Atletica e attacchi senz'armi, Riflessi/Acrobazia/Furtivita', Tempra, Volonta'/Percezione/iniziativa, Velocita'); con la feat: Intimidire, artiglio/fauci con dado maggiorato e deadly d10, resistenza fisica meta' livello, Passo/spazi stretti come testo (test; dati pf2e + Player Core 2). Non tracciati: PF temporanei e miglioramento gradi Tempra del Juggernaut, perdita PF e bonus agli attacchi Des dell'Argento Vivo, durata

## File morti citati

`__validation_test`

