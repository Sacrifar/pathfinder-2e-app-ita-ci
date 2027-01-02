/**
 * Classificazione delle regole di gittata dei dati pf2e (vedi rangeRules.audit.test.ts e rangeRulesLib.ts): una riga per (famiglia, sorgente).
 *
 * Stati ammessi (uno dei tre, scritti cosi'):
 *   - «gestita da src/<file>» + `evidence`: i token (slug o nomi di variabile) che devono comparire in quel file;
 *   - «eccezione: <motivo>»: non e' un caso della scheda, oppure NON e' modellata (o non lo e' correttamente) e lo dichiara: non e' un «fatto»;
 *   - «in coda (sf2-gittata-seguiti): <voci>»: un lavoro non ancora unito (oggi nessuna riga: sf2-gittata-seguiti e' unito, le sue 15 righe sono diventate
 *     «gestita da <file>» con i token di prova, o eccezioni dichiarate). Lo stato resta valido per un lavoro futuro con lo stesso nome del branch.
 *
 * Una riga per sorgente, per nome (le espressioni regolari solo per le varianti dello stesso effetto: «Effect: Share Hunter's Edge (...)»), cosi' una
 * sorgente nuova con una regola di gittata NON e' coperta da sola e l'audit diventa rosso.
 *
 * Fonti: il codice (src/utils/weaponRange.ts e gli altri file nominati), docs/report/sf2-gittata.md e sf2-gittata-seguiti.md (uniti) e due sonde (getRuleGrantedStrikes + getWeaponRange su personaggi
 * con i talenti e gli oggetti dei Colpi concessi, vedi il report sf2-audit-gittata.md).
 */
import type { RangeRuleEntry } from './rangeRulesLib';

const WEAPON_RANGE = 'src/utils/weaponRange.ts';
const GRANTED_STRIKES = 'src/utils/grantedUnarmedStrikes.ts';
/** I test di sorgente dei Colpi concessi: ogni riga ne nomina il titolo che prova QUELLA sorgente */
const GRANTED_TEST = 'src/utils/grantedStrikesRange.test.ts';

/** «gestita da <file>» con i token di prova */
const handled = (family: string, source: string | RegExp, file: string, evidence: string[], note = '', proofs?: RangeRuleEntry['proofs']): RangeRuleEntry => ({
    family, source, status: `gestita da ${file}${note ? ` ${note}` : ''}`, evidence, ...(proofs ? { proofs } : {}),
});
const exception = (family: string, source: string | RegExp, reason: string, notInLibrary: boolean | string[] = false): RangeRuleEntry => ({
    family, source, status: `eccezione: ${reason}`, ...(notInLibrary ? { notInLibrary } : {}),
});

/** Motivo comune: l'effetto non e' nella libreria degli effetti (effect-library.json), quindi nessuno puo' accenderlo sulla scheda; l'audit lo ricontrolla */
const NOT_IN_LIBRARY = 'non modellata: l\'effetto non e\' nella libreria degli effetti (effect-library.json), quindi non si puo\' accendere sulla scheda';
const notInLibrary = (family: string, source: string | RegExp, extra: string, effectFiles?: string[]): RangeRuleEntry =>
    exception(family, source, `${NOT_IN_LIBRARY}${extra ? `; ${extra}` : ''}`, effectFiles ?? true);

/** Forme da battaglia (BattleForm): la gittata si legge per tutte allo stesso modo, e il primo test le prova una per una a ogni rango */
const BATTLE_FORM_PROOFS: RangeRuleEntry['proofs'] = [
    { file: 'src/utils/battleFormRange.test.ts', tokens: ['tutte le forme: ogni Colpo con `range` nei dati ha la gittata nella vista a ogni rango'] },
    { file: 'src/components/desktop/BattleFormTab.tsx', tokens: ['battleFormRangePenalty(s.range, increment, character)'] },
    { file: 'src/components/desktop/BattleFormTab.range.dom.test.tsx', tokens: ['ragnatela (non agile): al 3° incremento'] },
];

/** Finalizzatori: nei dati leggono target:range-increment:1 nel ramo «lanciato entro il 1° incremento» di Flying Blade; nel codice sono a mano e solo in mischia */
const FINISHER_THROWN = 'NON gestita: il ramo «lanciato entro il 1° incremento» (Flying Blade, target:range-increment:1) non e\' modellato (con la variante Twirling Throw: `finisher:twirling-throw` e `target:range-increment` ≤ 3, bleeding-finisher.json righe 68-71 e precise-finisher.json righe 57-60 dei dati; il ramo Twirling Throw fino al 3° incremento non c\'e\' nei finalizzatori scritti a mano): i finalizzatori sono scritti a mano solo in mischia (swashbucklerStrike.ts, `melee && hasFeat(...)`) o sono solo rilevatori (swashbucklerSimpleFeats.ts); la sonda sul pugnale lanciato con Flying Blade e panache non mostra nessuna loro spunta';

export const KNOWN_RANGE_RULES: RangeRuleEntry[] = [
    // ── Lunghezza dell'incremento: AdjustStrike / ItemAlteration `range-increment` ──────────────────────────────────────────────────────────
    handled('AdjustStrike:range-increment', 'feats:Far Shot', WEAPON_RANGE, ['far-shot']),
    handled('AdjustStrike:range-increment', 'feats:Strong Arm', WEAPON_RANGE, ['strong-arm']),
    handled('AdjustStrike:range-increment', 'class-features:Omnirange Stabilizers', 'src/utils/inventorWeaponAlterations.ts', ['Omnirange Stabilizers', 'range-increment']),
    handled('ItemAlteration:range-increment', 'class-features:Advanced Rangefinder', 'src/utils/inventorWeaponAlterations.ts', ['ItemAlteration', 'range-increment'],
        '(applyWeaponInnovation legge la regola `range-increment` di ogni modifica attiva dell\'arma innovata, senza nominare il privilegio)'),
    handled('AdjustStrike:range-increment', 'feats:Hurl at the Horizon', 'src/utils/exemplarSpark.ts', ['hurl-at-the-horizon'],
        '(l\'incremento dai tratti dell\'arma e, dal lotto sf2-gittata-seguiti, il Colpo lanciato di un\'arma senza thrown; lacuna dichiarata da a4: il +10 su Giavellotto/Dardo, con thrown senza numero e `range` proprio, non e\' rappresentabile con i tratti)'),
    handled('AdjustStrike:range-increment', 'feats:Far Lobber', 'src/utils/alchemistBombs.ts', ['far-lobber'],
        '(bombe a 30 ft: getBombRangeIncrement, letta da getWeaponRange; il modale dell\'Alchimista non somma Lanciabombe, Strong Arm e Far Shot: limite dichiarato da a4)'),
    handled('AdjustStrike:range-increment', 'feats:Uncanny Bombs', 'src/utils/alchemistBombs.ts', ['uncanny-bombs'], '(bombe a 60 ft, livello 12)'),
    handled('AdjustStrike:range-increment', 'equipment:Bomb Launcher', WEAPON_RANGE, ['isFiredFromLauncher(character, weapon) ? 60'],
        '(con la spunta bomb-launcher e l\'oggetto in inventario le bombe hanno 60 ft: BOMB_LAUNCHER_TOGGLE; riga nel pannello situazionale in situationalEffects.ts)'),
    handled('AdjustStrike:range-increment', 'feats:Crossbow Crack Shot', WEAPON_RANGE, ['crossbow-crack-shot'], '(spunta crossbow-crack-shot: +10 ft alle balestre)'),
    // Lotto B11: spunte del pannello situazionale (rangeToggles.ts, righe in situationalEffects.ts), lette da getWeaponRange; test in rangeEffetti.test.ts
    exception('AdjustStrike:range-increment', 'other-effects:Effect: Impossible Shot', 'non modellata: viene da una carta del Hero Point Deck, che la scheda non modella (decisione del coordinatore: nessuna riga nel pannello)', true),
    handled('AdjustStrike:range-increment', 'other-effects:Effect: Aquatic Combat', WEAPON_RANGE, ['isAquaticCombatOn'],
        '(effetto della libreria «Combattimento Acquatico» (+Bonus > Effetti), acceso: incremento dimezzato, spunta -2 su contundenti/taglienti anche in mischia, resistenza 5 acido/fuoco e Fuori Guardia senza nuoto in activeRules.ts; NON applicato: niente fuoco)'),
    handled('AdjustStrike:range-increment', 'feat-effects:Effect: Favorable Winds', WEAPON_RANGE, ['FAVORABLE_WINDS_TOGGLE'], '(spunta favorable-winds: +10 ft se l\'incremento e\' 10 o meno; la parte sul vento resta testo)'),
    handled('predicate:item:range-increment', 'feat-effects:Effect: Favorable Winds', WEAPON_RANGE, ['FAVORABLE_WINDS_TOGGLE'], '(lo stesso effetto: qui e\' il predicato dell\'arma, `beforeWinds <= 10`)'),
    handled('ItemAlteration:range-increment', 'equipment-effects:Effect: Featherlight Fletching', WEAPON_RANGE, ['FEATHERLIGHT_FLETCHING_PREFIX'],
        '(una spunta per ogni arma a distanza in inventario: l\'arma scelta raddoppia)'),
    exception('AdjustStrike:range-increment', 'equipment-effects:Effect: Drop of Convergent Waters', 'non applicabile: l\'effetto in libreria da\' tratti a un attacco senz\'armi scelto; il raddoppio vale solo per i Colpi A DISTANZA sott\'acqua (definition item:ranged), che nessun attacco senz\'armi scelto ha'),
    exception('AdjustStrike:range-increment', 'boons-and-curses:Erastil - Moderate Boon', 'dono/maledizione di una divinita\' assegnato dal Gestore (modulo Boons & Curses), non un privilegio del personaggio: nessun modo di sceglierlo sulla scheda'),
    exception('predicate:item:range-increment', 'class-features:Unfailing Bow', 'solo il filtro della scelta dell\'arma da imbuire con l\'ikon (ChoiceSet su item:range-increment: un\'arma con un incremento); la scelta e l\'ikon sono nel modale dell\'Esemplare (ExemplarModal.tsx, exemplarIkons.ts)'),
    exception('label:RangeIncrease', 'class-features:Adept Benefit (Wand)', 'riguarda la gittata degli INCANTESIMI lanciati con il bastone (testo di descrizione del privilegio, mostrato nel modale del Taumaturgo), non l\'incremento di gittata di un\'arma'),

    // ── Penalita' di gittata: RollOption `ignore-range-penalty:N` e selettore `range-penalty` ────────────────────────────────────────────────
    handled('RollOption:ignore-range-penalty', 'actions:Hunt Prey', WEAPON_RANGE, ['hunt-prey']),
    handled('RollOption:ignore-range-penalty', 'class-features:Masterful Hunter', WEAPON_RANGE, ['masterful-hunter']),
    handled('RollOption:ignore-range-penalty', 'feats:Legendary Shot', WEAPON_RANGE, ['legendary-shot']),
    handled('RollOption:ignore-range-penalty', "class-features:Shootist's Edge", WEAPON_RANGE, ['hasClassFeatureOf(character, \'Gunslinger\') && character.level >= 17'], '(Pistolero 17°+, anche seconda classe, con maestria: ignora 2° e 3°)'),
    handled('RollOption:ignore-range-penalty', 'feats:Triangulate', WEAPON_RANGE, ['triangulate']),
    handled('RollOption:ignore-range-penalty', 'feats:Unerring Shot', WEAPON_RANGE, ['unerring-shot']),
    handled('selector:range-penalty', 'feats:Triangulate', WEAPON_RANGE, ['triangulate']),
    handled('selector:range-penalty', 'feats:Far Throw', WEAPON_RANGE, ['far-throw']),
    handled('selector:range-penalty', 'feats:Distant Archer', WEAPON_RANGE, ['distant-archer']),
    handled('RollOption:ignore-range-penalty', "feats:Legion's Aim", WEAPON_RANGE, ['legion', 'hasLegionsAimFeat'], '(bombe: ignorano la penalita\' del 2° incremento, in getRangePenaltyRules)'),
    handled('RollOption:ignore-range-penalty', 'feats:Twirling Throw', WEAPON_RANGE, ['twirling-throw'], '(spunta sul tiro lanciato del finalizzatore, ignora fino al 3° incremento; mai su mischia o arco)'),
    // Le sei varianti dello stesso effetto: una riga con l'espressione regolare, e il controllo «non nella libreria» le copre tutte
    notInLibrary('RollOption:ignore-range-penalty', /^feat-effects:Effect: Share Hunter's Edge \(/,
        'effetti che il Ranger passa a un alleato con Shared Prey o al compagno animale (preda marcata dell\'alleato); non sono nel catalogo degli alleati (allyBuffCatalog.ts), vanno nei lotti della fase 7 sugli effetti passati agli alleati'),

    // ── Predicati sull'incremento del bersaglio: `target:range-increment:N` ────────────────────────────────────────────────────────────────
    // thrownStrike.ts: ticksForIncrement filtra QUALUNQUE spunta con la condizione target:range-increment:1 (FIRST_INCREMENT_ATOM): e' il meccanismo comune, quindi i token
    // generici non bastano: ogni riga nomina il file che crea la spunta della sua sorgente (dove il codice la nomina) e/o il TEST che prova che la spunta di QUELLA sorgente
    // porta la condizione (rangeSeguiti.test.ts, «voce E»), cosi' una riga non e' vera solo perche' vale per un'altra
    handled('predicate:target:range-increment', 'feat-effects:Stance: Point Blank Stance', 'src/utils/fighterStrikeModifiers.ts', ['point-blank-stance'],
        '(la spunta +2 al danno e\' creata qui e c\'e\' solo al 1° incremento)', [
            { file: 'src/utils/thrownStrike.ts', tokens: ['FIRST_INCREMENT_ATOM'] },
            { file: 'src/utils/rangeSeguiti.test.ts', tokens: ['Point Blank Stance (+2 al danno)'] },
        ]),
    handled('predicate:target:range-increment', 'feats:Final Shot', 'src/utils/gunslingerWay.ts', ['final-shot'],
        '(la spunta successo → critico e\' creata qui e c\'e\' solo al 1° incremento)', [
            { file: 'src/utils/thrownStrike.ts', tokens: ['FIRST_INCREMENT_ATOM'] },
            { file: 'src/utils/rangeSeguiti.test.ts', tokens: ['Final Shot (successo'] },
        ]),
    // Flying Blade e Precise Strike: nessun file di codice le nomina (le spunte della Precisione vengono dalle regole dei dati, lette da situationalEffects): le prova il test
    handled('predicate:target:range-increment', 'feats:Flying Blade', 'src/utils/thrownStrike.ts', ['FIRST_INCREMENT_ATOM', 'ticksForIncrement'],
        '(la spunta della Precisione sul lanciato c\'e\' solo al 1° incremento)', [
            { file: 'src/utils/rangeSeguiti.test.ts', tokens: ['Flying Blade (Precisione sul lanciato)'] },
        ]),
    handled('predicate:target:range-increment', 'class-features:Precise Strike', 'src/utils/thrownStrike.ts', ['FIRST_INCREMENT_ATOM', 'ticksForIncrement'],
        '(sonda: le due spunte di Precise Strike sul lanciato portano la condizione, anche con il finalizzatore)', [
            { file: 'src/utils/rangeSeguiti.test.ts', tokens: ['Flying Blade (Precisione sul lanciato)', "m.source === 'Precise Strike'"] },
        ]),
    // I finalizzatori hanno la stessa condizione nel ramo di Flying Blade, ma il codice li modella a mano e solo in mischia: nessuna spunta sul lanciato
    ...['Lethal Finisher', 'Bleeding Finisher', 'Precise Finisher', 'Retreating Finisher'].map(name => exception(
        'predicate:target:range-increment', `feats:${name}`, FINISHER_THROWN)),
    exception('predicate:target:range-increment', 'actions:Confident Finisher', FINISHER_THROWN),

    // ── Gittata annidata nel valore di un'altra regola ───────────────────────────────────────────────────────────────────────────────────
    // Weapon Infusion del Cinetista: tre ActiveEffectLike `value.range.increment` (volley-30 100 ft, propulsive 50 ft, thrown 20 ft) → WEAPON_INFUSION_RANGED_OPTIONS
    handled('ActiveEffectLike:range', 'feat-effects:Effect: Weapon Infusion', 'src/utils/kineticistBlast.ts', ['WEAPON_INFUSION_RANGED_OPTIONS', 'volley-30', 'propulsive'],
        '(la gittata dell\'Esplosione con l\'opzione a distanza scelta: 100 / 50 / 20 ft)'),
    // Forme da battaglia: i Colpi della forma hanno `range` ({increment, max}); la vista la porta sulla scheda e la tab fa scegliere l'incremento, con la sua penalita'
    ...[
        'Spell Effect: Angel Form', 'Spell Effect: Cosmic Form', 'Spell Effect: Daemon Form', 'Spell Effect: Devil Form (Erinys)', 'Spell Effect: Devil Form (Osyluth)',
        'Spell Effect: Element Embodied (Air)', 'Spell Effect: Element Embodied (Earth)', 'Spell Effect: Element Embodied (Fire)', 'Spell Effect: Element Embodied (Metal)',
        'Spell Effect: Element Embodied (Water)', 'Spell Effect: Element Embodied (Wood)', 'Spell Effect: Insect Form (Spider)', 'Spell Effect: Nature Incarnate',
    ].map(name => handled('BattleForm:strike-range', `spell-effects:${name}`, 'src/utils/battleFormView.ts', ['battleFormRangePenalty', 'strike.range', 'incrementFt'],
        '(gittata del Colpo della forma; −2 per ogni incremento oltre il primo, scelto nella tab)', BATTLE_FORM_PROOFS)),

    // ── Colpi concessi con una gittata propria: `Strike` con `range` ─────────────────────────────────────────────────────────────────────────
    // (sonda: getRuleGrantedStrikes + getWeaponRange su un personaggio con la sorgente)
    // `ruleToWeapon` legge `range.increment` di ogni Strike attivo (grantedStrikeFromRule la espone ai test): i token di codice dicono dove, il TEST prova ogni sorgente per nome
    handled('Strike:range-increment', 'feats:Venom Spit', GRANTED_STRIKES, ['VENOM_SPIT_STRIKE', "key: 'venom-spit'"], '(incremento 10 ft, massimo 60)', [
        { file: GRANTED_TEST, tokens: ['Venom Spit: 10 ft di incremento, massimo 60'] }]),
    handled('Strike:range-increment', 'equipment:Venom Glands', GRANTED_STRIKES, ['rangeRule.increment'], '(con l\'oggetto indossato: incremento 10 ft, massimo 60)', [
        { file: GRANTED_TEST, tokens: ['Venom Glands (oggetto indossato)'] }]),
    handled('Strike:range-increment', 'heritages:Hooded Nagaji', GRANTED_STRIKES, ['VENOM_SPIT_STRIKE', 'Nagaji\\.VenomSpit'], '(la regola di Venom Spit, riconosciuta dall\'etichetta Nagaji.VenomSpit)', [
        { file: GRANTED_TEST, tokens: ['Hooded Nagaji (retaggio)'] }]),
    handled('Strike:range-increment', 'feats:Caustic Nectar', GRANTED_STRIKES, ['rangeRule.increment'], '(Colpo con nome dallo slug `nectar`, incremento 20 ft)', [
        { file: GRANTED_TEST, tokens: ['Caustic Nectar (talento)'] }]),
    handled('Strike:range-increment', 'heritages:Spined Azarketi', GRANTED_STRIKES, ['rangeRule.increment'], '(Colpo con nome dall\'etichetta `Spine`, incremento 10 ft)', [
        { file: GRANTED_TEST, tokens: ['Spined Azarketi (retaggio)'] }]),
    handled('Strike:range-increment', 'feats:Fey Ascension', GRANTED_STRIKES, ['rangeRule.increment'], '(Colpo con nome dall\'etichetta `Leaves`, solo con la scelta Driade, incremento 20 ft)', [
        { file: GRANTED_TEST, tokens: ['Fey Ascension (scelta Driade'] }]),
    // Lotto sf2-colpi-concessi: una regola Strike con gittata senza baseType, slug ne' label genera il Colpo con la chiave dal nome della sorgente (tabella dei nomi italiani nel codice)
    handled('Strike:range-increment', 'feats:Seedpod', GRANTED_STRIKES, ["seedpod: 'baccello'", 'sourceNamed'], '(Colpo a distanza con incremento 30 ft, fuori da ogni gruppo: niente specializzazione critica)', [
        { file: GRANTED_TEST, tokens: ['Seedpod (Leshy): 1d4 contundente', 'Seedpod ed Energy Beam non sono in nessun gruppo'] }]),
    handled('Strike:range-increment', 'feats:Energy Beam', GRANTED_STRIKES, ["'energy-beam': 'raggio di energia'", 'sourceNamed'], '(incremento 20 ft, fuori da ogni gruppo)', [
        { file: GRANTED_TEST, tokens: ['Energy Beam (Automa)', 'Seedpod ed Energy Beam non sono in nessun gruppo'] }]),
    handled('Strike:range-increment', 'equipment:Throwing Shield', GRANTED_STRIKES, ["'throwing-shield': 'scudo da lancio'", 'THROWING_SHIELD_SLUG', 'hasThrowingShieldFitted'],
        '(arma MARZIALE da lancio, incremento 20 ft; il Colpo esiste solo con uno scudo imbracciato che non sia a torre)', [
            { file: GRANTED_TEST, tokens: ['Throwing Shield: il Colpo e', 'Throwing Shield (oggetto indossato)'] }]),
    // Core Cannon (lotto sf2-colpi-lacune): «Effect: Core Cannon» e' nella libreria (da' l'opzione `core-cannon`: instantiateEffect/isPlainRollOption); il Colpo ha 3d8 (4d8 al 20°),
    // 120 ft, i 3d6 di forza SEMPRE applicati (`ruleExtraDamage`: il manuale, G&G r. 2979-2992, dice 3d6 anche al 20°; errata `core-cannon`) e il fuoco persistente 10 sul critico come promemoria
    handled('Strike:range-increment', 'feats:Core Cannon', GRANTED_STRIKES, ["'core-cannon': 'cannone del nucleo'", 'ruleExtraDamage', 'strikeDice'],
        '(incremento 120 ft; l\'opzione `core-cannon` la da\' l\'effetto in libreria; forza 3d6 fissa nel danno, fuoco persistente sul critico come promemoria)', [
            { file: 'src/utils/sf2ColpiLacune.test.ts', tokens: ['nella libreria; spento nessun Colpo', 'i 3d6 di forza (SEMPRE 3d6'] }]),
    notInLibrary('Strike:range-increment', 'feat-effects:Effect: Oversized Throw', 'il Colpo a distanza dell\'effetto non esiste sulla scheda'),
    notInLibrary('Strike:range-increment', 'feat-effects:Stance: Wild Winds Stance', 'il Colpo a distanza dell\'effetto non esiste sulla scheda'),
    exception('Strike:range-increment', 'class-features:Animal Instinct', 'la rete del ragno (Animal Instinct: spider, gittata 15 ft) non e\' un attacco con danno: barbarianAnimalInstinct.ts non la genera (lo dice il commento d\'apertura del file)'),
    // Un MASSIMO senza incrementi: `rangeIsMax` (nessuna scelta di incremento, nessuna penalita' per incremento, Far Shot non agisce); manuali: Foxfire «maximum range of 20 feet»
    handled('Strike:range-max', 'feats:Foxfire', GRANTED_STRIKES, ["foxfire: 'fuoco volpino'", 'rangeIsMax'], '(gruppo fionda, massimo 20 ft; Ancestry Guide, riga 8725 del .txt)', [
        { file: GRANTED_TEST, tokens: ['Foxfire (Kitsune)'] }]),
    handled('Strike:range-max', "feats:Sprite's Spark", GRANTED_STRIKES, ['rangeIsMax'], '(massimo 20 ft; description del dato, non trovato nei manuali .txt)', [
        { file: GRANTED_TEST, tokens: ['Spark (Spiritello): massimo 20 ft'] }]),
    handled('Strike:range-max', "feats:Wild Witch's Armaments", GRANTED_STRIKES, ["key: 'quills'", 'rangeIsMax'], '(aculei, «range of 15 feet», Howl of the Wild; massimo 15 ft)', [
        { file: GRANTED_TEST, tokens: ['gli aculei hanno gittata massima 15 ft'] }]),
    // La flechette prende anche le rune della verga (+2 greater striking: 3d8, lotto sf2-rune-specifiche): il loader legge `system.specific.runes` (massimo con `system.runes`),
    // e il Colpo concesso da un oggetto (`grantedByItem`) porta le rune della voce (`grantedStrikeRunes` in strikeData.ts)
    handled('Strike:range-max', 'equipment:Rod of Razors', GRANTED_STRIKES, ['rangeIsMax', 'ruleCategory', 'grantedByItem'],
        '(flechette, massimo 100 ft, arma marziale, con le rune della verga: +2 greater striking, 3d8; dato Foundry, non nei manuali .txt)', [
            { file: GRANTED_TEST, tokens: ['Rod of Razors (oggetto): la flechette'] },
            { file: 'src/utils/strikeData.ts', tokens: ['grantedStrikeRunes', 'withBaseRunes'] },
            { file: 'src/data/pf2e-loader.ts', tokens: ['withSpecificRunes', 'sys.specific'] },
            { file: 'src/utils/specificRunes.test.ts', tokens: ['la flechette della Rod of Razors prende le rune della verga'] }]),
    // Scalding Spit (lotto sf2-colpi-lacune): «range of 30 feet» (Lost Omens Character Guide, riga 2885 del .txt) = massimo 30 ft; il predicato self:condition:persistent-damage:fire
    // non si decide dalle condizioni (senza il tipo del persistente): e' una spunta del pannello situazionale (atomOutcome / classifyAtom), spenta di default
    handled('Strike:range-max', 'feats:Scalding Spit', GRANTED_STRIKES, ["'boiling-spit': 'sputo bollente'", 'rangeIsMax'],
        '(massimo 30 ft; il Colpo esce con la conferma «fuoco persistente» del pannello situazionale, mai da sola)', [
            { file: 'src/utils/sf2ColpiLacune.test.ts', tokens: ['senza la spunta nessun Colpo; con la spunta il Colpo', 'una sola riga per'] }]),
    notInLibrary('Strike:range-max', 'feat-effects:Stance: Vitality-Manipulating Stance', 'il Colpo a distanza dell\'effetto non esiste sulla scheda'),
];
