import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type Pet } from '../types/character';
import { animalCompanionTemplates, createAnimalCompanion } from '../data/pets';
import { emptyCustomPets, resetCustomPetsCache, setCustomPets } from './customPets';
import type { CustomAnimalCompanion, CustomOtherCompanion } from '../types/customPets';
import { resetCustomPackCache } from './customPack';
import { COMPANION_FEAT_IDS, chooseIncredibleAdvancement, getCompanionAdvancement, resolveCompanion, toggleClassCompanionSpecialization, updateClassCompanion } from './animalCompanion';
import { calculateCompanionStats, type AnimalCompanionPet } from './petStats';
import { getCompanionSpecializationSlots, getCompanionStepFromFeats } from './companionStage';
import { getFeaturePlanChoices } from './featurePlanChoices';

// Apocalypse Rider (War of Immortals): «Your apocalypse mount can be any mature animal companion with the mount special ability…
// Choose whether your apocalypse mount is a nimble or savage animal companion»
const DEDICATION = ['apocalypse-rider-dedication', 'dpkGYM2QObR5QbBH'];
// The loader slug keeps the comma of «Behold, a Pale Horse»
const PALE_HORSE = ['behold,-a-pale-horse', 'oO8Cj1PmuoKuwpit'];
const NIGHT_TERROR = ['night-terror', 'XHbdG50JIO8pEaQ4'];

const withFeats = (level: number, feats: [string, number][], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const })),
    ...extra,
});

const companion = (typeId: string, data: Record<string, unknown> = {}): AnimalCompanionPet => {
    const pet = createAnimalCompanion('Cavallo', typeId, 12) as AnimalCompanionPet;
    return { ...pet, data: { ...pet.data, ...data } };
};

const stats = (typeId: string, master: Character, data: Record<string, unknown> = {}) => calculateCompanionStats(companion(typeId, data), master)!;

const championSteed = (level: number, feats: [string, number][], incredibleChoice?: 'nimble' | 'savage'): Character =>
    withFeats(level, [[COMPANION_FEAT_IDS.champion.companion, 1], ...feats], {
        championCompanion: { companionTypeId: 'horse', incredibleChoice, hitPoints: { current: 0, max: 0 } },
    });

describe('Apocalypse Rider Dedication: la cavalcatura è agile o selvaggia', () => {
    it.each(DEDICATION)('%s: il cavallo diventa agile (o selvaggio, a scelta) con i numeri di Incredible Mount', featId => {
        const rider = withFeats(12, [[featId, 12]]);
        const cavalier = withFeats(12, [['cavalier-dedication', 2], ['incredible-mount', 8]]);
        expect(stats('horse', rider)).toEqual(expect.objectContaining({
            stage: 'nimble',
            armorClass: stats('horse', cavalier).armorClass,
            hitPoints: stats('horse', cavalier).hitPoints,
            attacks: stats('horse', cavalier).attacks,
        }));
        expect(stats('horse', rider, { stage: 'savage' }).stage).toBe('savage');
        expect(stats('horse', rider, { stage: 'savage' }).attacks).toEqual(stats('horse', cavalier, { stage: 'savage' }).attacks);
    });

    it('sotto il 12° il talento non conta, e risalendo torna', () => {
        const feats: [string, number][] = [['apocalypse-rider-dedication', 12]];
        expect(stats('horse', withFeats(11, feats)).stage).toBe('young');
        expect(stats('horse', withFeats(12, feats)).stage).toBe('nimble');
    });

    it('solo i compagni con la capacità speciale Cavalcatura: il lupo resta com\'è', () => {
        const rider = withFeats(14, [['apocalypse-rider-dedication', 12], [PALE_HORSE[0], 14]]);
        expect(stats('wolf', rider).stage).toBe('young');
        expect(getCompanionSpecializationSlots(rider, { companionType: 'wolf' })).toBe(0);
        expect(getCompanionStepFromFeats(rider, { companionType: 'riding-drake' })).toBe('incredible');
        expect(getCompanionStepFromFeats(rider, { companionType: 'elephant' })).toBe('incredible');
    });

    it('carta del destriero del Campione: matura finché non scegli, poi agile o selvaggia', () => {
        const rider = championSteed(12, [['apocalypse-rider-dedication', 12]]);
        expect(getCompanionAdvancement(rider, 'champion')).toEqual({ stage: 'mature', specialized: false, needsIncredibleChoice: true });
        expect(resolveCompanion(rider, 'champion')!.combat.stage).toBe('mature');
        const savage = { ...rider, ...chooseIncredibleAdvancement(rider, 'champion', 'savage') };
        expect(resolveCompanion(savage, 'champion')!.combat.stage).toBe('savage');
    });

    const advancementSlots = (character: Character) =>
        getFeaturePlanChoices(character, { t: (key: string) => key, getName: (e: { name: string }) => e.name, language: 'en' })
            .filter(c => /^companion-.*-advancement$/.test(c.id))
            .map(c => [c.id, c.level]);

    it('il piano di livello offre una sola scelta agile o selvaggio, sul talento della dedizione', () => {
        expect(advancementSlots(championSteed(12, [['apocalypse-rider-dedication', 12]]))).toEqual([['companion-champion-advancement', 12]]);
    });

    it('nessuna scelta per i compagni di classe che non ci sono o che non sono cavalcature', () => {
        const dedication: [string, number][] = [['apocalypse-rider-dedication', 12]];
        expect(advancementSlots(withFeats(12, dedication, { pets: [companion('horse') as Pet] }))).toEqual([]);
        const ranger = withFeats(12, [[COMPANION_FEAT_IDS.ranger.companion, 1], ...dedication], {
            rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 0, max: 0 } },
        });
        expect(advancementSlots(ranger)).toEqual([]);
    });

    it('come con Imposing Destrier, la scelta si pianifica anche prima di arrivare al livello del talento', () => {
        expect(advancementSlots(championSteed(9, [['imposing-destrier', 10]]))).toEqual([['companion-champion-advancement', 10]]);
        expect(advancementSlots(championSteed(11, [['apocalypse-rider-dedication', 12]]))).toEqual([['companion-champion-advancement', 12]]);
    });

    it('un compagno doppione unito al caricamento resta agile come si vedeva nella scheda', () => {
        const merged = migrateCharacter({
            ...championSteed(12, [['apocalypse-rider-dedication', 12]]),
            pets: [companion('horse') as Pet],
        });
        expect(merged.championCompanion!.incredibleChoice).toBe('nimble');
    });
});

describe('Behold, a Pale Horse: una specializzazione per volta, fino a tre', () => {
    it.each(PALE_HORSE)('%s: un posto, con i numeri di Specialized Mount', featId => {
        const rider = withFeats(14, [['apocalypse-rider-dedication', 12], [featId, 14]]);
        const cavalier = withFeats(14, [['cavalier-dedication', 2], ['incredible-mount', 8], ['specialized-mount', 14]]);
        expect(getCompanionSpecializationSlots(rider, { companionType: 'horse' })).toBe(1);
        const picks = { specializations: ['wrecker'] };
        expect(stats('horse', rider, picks).attacks).toEqual(stats('horse', cavalier, picks).attacks);
        expect(stats('horse', rider, picks).abilities.map(a => a.id)).toContain('ac-spec-wrecker');
    });

    it('compagno di classe che non è la cavalcatura: il posto di «Cavallo Pallido» non c\'è e la scelta non si salva', () => {
        const ranger = (typeId: string) => withFeats(16, [[COMPANION_FEAT_IDS.ranger.companion, 1], ['apocalypse-rider-dedication', 12], [PALE_HORSE[0], 14], ['specialized-companion-ranger', 16]], {
            rangerCompanion: { companionTypeId: typeId, specializations: ['bully'], hitPoints: { current: 0, max: 0 } },
        });
        // Il lupo ha il solo posto del talento del Ranger: la seconda specializzazione è rifiutata
        expect(toggleClassCompanionSpecialization(ranger('wolf'), 'ranger', 'racer')).toEqual({});
        expect(toggleClassCompanionSpecialization(ranger('horse'), 'ranger', 'racer').rangerCompanion!.specializations).toEqual(['bully', 'racer']);
        expect(toggleClassCompanionSpecialization(ranger('wolf'), 'ranger', 'bully').rangerCompanion!.specializations).toEqual([]);
    });

    it('presa tre volte dà tre posti (mai di più), sotto il 14° nessuno', () => {
        const feats: [string, number][] = [['apocalypse-rider-dedication', 12], [PALE_HORSE[0], 14], [PALE_HORSE[0], 16], [PALE_HORSE[0], 18], ['specialized-mount', 20]];
        expect(getCompanionSpecializationSlots(withFeats(18, feats), { companionType: 'horse' })).toBe(3);
        expect(getCompanionSpecializationSlots(withFeats(20, feats), { companionType: 'horse' })).toBe(3);
        expect(getCompanionSpecializationSlots(withFeats(13, feats), { companionType: 'horse' })).toBe(0);
    });
});

// Dedizione, «Special»: «If you already have an animal companion with the mount special ability […] one of your companion's unarmed attacks
// increases one die size». Player Core, Increasing Die Size: d4 » d6 » d8 » d10 » d12, a d12 is already at its maximum
describe('un attacco della cavalcatura già tua sale di un dado', () => {
    const rider = (level = 16, extra: [string, number][] = []) => withFeats(level, [['apocalypse-rider-dedication', 12], ...extra]);
    const damage = (typeId: string, master: Character, data: Record<string, unknown> = {}) => stats(typeId, master, data).attacks.map(a => a.damage);
    const hoof = { apocalypseAttack: 'Hoof' };

    it('senza scelta i numeri non cambiano; scelto lo Zoccolo il d6 diventa d8 (agile, selvaggio, specializzato)', () => {
        expect(damage('horse', rider())).toEqual(['2d6+7']);
        expect(damage('horse', rider(), hoof)).toEqual(['2d8+7']);
        expect(damage('horse', rider(), { ...hoof, stage: 'savage' })).toEqual(['2d8+9']);
        expect(damage('horse', rider(16, [[PALE_HORSE[0], 14]]), { ...hoof, specializations: ['racer'] })).toEqual(['3d8+9']);
        expect(damage('horse', rider(16, [[PALE_HORSE[0], 14]]), { ...hoof, stage: 'savage', specializations: ['racer'] })).toEqual(['3d8+12']);
        expect(stats('horse', rider(), hoof).attacks[0].attackBonus).toBe(stats('horse', rider()).attacks[0].attackBonus);
    });

    it('sale solo l\'attacco scelto', () => {
        expect(damage('unicorn', rider())).toEqual(['2d8+7', '2d6+7']);
        expect(damage('unicorn', rider(), { apocalypseAttack: 'Horn' })).toEqual(['2d10+7', '2d6+7']);
        expect(damage('unicorn', rider(), hoof)).toEqual(['2d8+7', '2d8+7']);
    });

    it('sotto il 12° niente dado in più, la scelta resta; un attacco che il tipo non ha è ignorato', () => {
        expect(damage('horse', rider(11), hoof)).toEqual(damage('horse', rider(11)));
        expect(damage('horse', rider(12), hoof)).toEqual(['2d8+7']);
        expect(damage('horse', rider(), { apocalypseAttack: 'Jaws' })).toEqual(['2d6+7']);
    });

    it('niente per il lupo, il megafauna e il compagno dell\'Addestratore', () => {
        expect(damage('wolf', rider(), { apocalypseAttack: 'Jaws' })).toEqual(damage('wolf', rider()));
        for (const scope of [{ megafauna: true }, { trainedAnimal: true }]) {
            expect(damage('horse', rider(), { ...scope, ...hoof })).toEqual(damage('horse', rider(), scope));
        }
    });

    it('destriero del Campione: la scelta si salva nel campo di classe e cambia il danno', () => {
        const character = championSteed(12, [['apocalypse-rider-dedication', 12]]);
        expect(resolveCompanion(character, 'champion')!.combat.attacks[0].damage).toBe('2d6+4');
        const chosen = { ...character, ...updateClassCompanion(character, 'champion', hoof) };
        expect(chosen.championCompanion!.apocalypseAttack).toBe('Hoof');
        expect(resolveCompanion(chosen, 'champion')!.combat.attacks[0].damage).toBe('2d8+4');
    });

    it('l\'unione di un compagno doppione tiene la scelta', () => {
        const merged = migrateCharacter({
            ...championSteed(12, [['apocalypse-rider-dedication', 12]]),
            pets: [companion('horse', hoof) as Pet],
        });
        expect(merged.championCompanion!.apocalypseAttack).toBe('Hoof');
    });
});

describe('tipi del Custom Pack', () => {
    const colossus: CustomAnimalCompanion = {
        id: 'custom:destriero-colosso', name: 'Colossus Steed', nameIt: 'Destriero Colosso', description: 'A steed.', descriptionIt: 'Un destriero.', traits: ['animal'],
        hp: 8, size: 'large', canBeLarger: false, attributes: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 },
        attacks: [{ name: 'Stomp', die: 'd12', damageType: 'bludgeoning', traits: [] }, { name: 'Bite', die: 'd10', damageType: 'piercing', traits: [] }],
        skill: 'survival', senses: 'low-light vision', speed: { land: 40 },
    };
    const golem: CustomOtherCompanion = {
        id: 'custom:golem-apocalisse', name: 'Doom Golem', nameIt: 'Golem del Destino', description: 'Rock.', descriptionIt: 'Roccia.', traits: ['construct'],
        minLevel: 4, hp: 10, size: 'large', attributes: { str: 4, dex: -1, con: 3, int: -5, wis: 1, cha: -3 },
        ranks: { fortitude: 'expert', reflex: 'untrained', will: 'trained', perception: 'trained', unarmored: 'expert', unarmed: 'master' },
        attacks: [{ name: 'Fist', die: 'd10', damageType: 'bludgeoning', traits: [] }], senses: 'darkvision', speed: { land: 20 },
    };

    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
            removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
        });
        resetCustomPetsCache(); resetCustomPackCache();
        setCustomPets({ ...emptyCustomPets(), animalCompanions: [colossus], others: [golem] });
        resetCustomPetsCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPetsCache(); resetCustomPackCache(); });

    const rider = withFeats(16, [['apocalypse-rider-dedication', 12], ['night-terror', 16]]);

    it('un d12 resta d12, il d10 sale a d12', () => {
        const base = stats(colossus.id, rider).attacks.map(a => a.damage);
        expect(stats(colossus.id, rider, { apocalypseAttack: 'Stomp' }).attacks.map(a => a.damage)).toEqual(base);
        expect(stats(colossus.id, rider, { apocalypseAttack: 'Bite' }).attacks[1].damage).toBe(base[1].replace('d10', 'd12'));
    });

    it('un «altro compagno» a gradi fissi non è una cavalcatura: né voci, né volo, né dado', () => {
        const golemStats = stats(golem.id, rider, { apocalypseAttack: 'Fist' });
        expect(golemStats.attacks[0].damage).toContain('d10');
        expect(golemStats.speed.fly).toBeUndefined();
        expect(golemStats.abilities.map(a => a.id)).not.toContain('ac-apocalypse-mount');
    });
});

describe('promemoria della cavalcatura e Night Terror', () => {
    const rider = (level: number, extra: [string, number][] = []) => withFeats(level, [['apocalypse-rider-dedication', 12], ...extra]);
    const ability = (s: ReturnType<typeof stats>, id: string) => s.abilities.find(a => a.id === id);

    it('la dedizione scrive sulla carta l\'azione gratuita per turno', () => {
        const row = ability(stats('horse', rider(12)), 'ac-apocalypse-mount')!;
        expect(row.nameIt).toBe('Cavalcatura Apocalittica');
        expect(row.descriptionIt).toContain('1 azione');
        expect(ability(stats('wolf', rider(12)), 'ac-apocalypse-mount')).toBeUndefined();
        expect(ability(stats('horse', withFeats(12, [['incredible-mount', 8]])), 'ac-apocalypse-mount')).toBeUndefined();
    });

    it.each(NIGHT_TERROR)('%s: velocità di volo pari alla velocità sul terreno, dal 16°', featId => {
        const flying = stats('horse', rider(16, [[featId, 16]]));
        expect(flying.speed.fly).toBe(40);
        expect(ability(flying, 'ac-night-terror')!.nameIt).toBe('Terrore Notturno');
        const below = stats('horse', rider(15, [[featId, 16]]));
        expect(below.speed.fly).toBeUndefined();
        expect(ability(below, 'ac-night-terror')).toBeUndefined();
    });

    it('Corridore sul terreno alza anche il volo; scelto sul volo alza solo quello', () => {
        const master = rider(16, [[PALE_HORSE[0], 14], ['night-terror', 16]]);
        expect(stats('horse', master, { specializations: ['racer'] }).speed).toEqual({ land: 50, fly: 50 });
        expect(stats('horse', master, { specializations: ['racer'], racerSpeed: 'fly' }).speed).toEqual({ land: 40, fly: 50 });
    });
});

describe('Night Terror: anima consumata, notte e Manovrare in Volo', () => {
    const rider = (extra: [string, number][] = []) => withFeats(18, [['apocalypse-rider-dedication', 12], ['night-terror', 16], ...extra]);
    const soulRider = () => rider([[PALE_HORSE[0], 14], ['soul-vessel-mount', 18]]);
    const speed = (data: Record<string, unknown>) => stats('horse', soulRider(), data).speed;
    const acrobatics = (s: ReturnType<typeof stats>) => s.skills!.find(skill => skill.id === 'acrobatics')!;

    it('il volo resta pari al terreno anche col +6 m dell\'anima consumata, e torna giù a minuto finito', () => {
        expect(speed({})).toEqual({ land: 40, fly: 40 });
        expect(speed({ soulConsumed: true })).toEqual({ land: 60, fly: 60 });
        expect(speed({ soulConsumed: true, specializations: ['racer'] })).toEqual({ land: 60, fly: 60 });
        expect(speed({ soulConsumed: true, specializations: ['racer'], racerSpeed: 'fly' })).toEqual({ land: 60, fly: 60 });
        expect(speed({ soulConsumed: false })).toEqual({ land: 40, fly: 40 });
    });

    it('l\'anima è solo della cavalcatura apocalittica: il lupo non ha né Velocità né competenza mitica', () => {
        const plain = stats('wolf', soulRider());
        const consumed = stats('wolf', soulRider(), { soulConsumed: true });
        expect(consumed.speed).toEqual(plain.speed);
        expect(consumed.attacks).toEqual(plain.attacks);
    });

    it('di notte il volo sale di 3 m, sopra anche i bonus di stato; senza Terrore Notturno niente', () => {
        expect(speed({ inDarkness: true })).toEqual({ land: 40, fly: 50 });
        expect(speed({ inDarkness: true, soulConsumed: true })).toEqual({ land: 60, fly: 70 });
        expect(stats('horse', withFeats(18, [['apocalypse-rider-dedication', 12]]), { inDarkness: true }).speed.fly).toBeUndefined();
        expect(stats('horse', withFeats(15, [['apocalypse-rider-dedication', 12], ['night-terror', 16]]), { inDarkness: true }).speed.fly).toBeUndefined();
        expect(stats('wolf', rider(), { inDarkness: true }).speed.fly).toBeUndefined();
    });

    it('+2 per Manovrare in Volo solo a chi volava già (Auspicious Mount), con l\'interruttore acceso', () => {
        const master = rider([['auspicious-mount', 10]]);
        const flier = { specializations: ['auspice'] };
        const off = stats('horse', master, flier);
        const on = stats('horse', master, { ...flier, maneuveringInFlight: true });
        expect(off.nightTerrorManeuver).toBe(true);
        expect(acrobatics(off).condition).toBeUndefined();
        expect(acrobatics(on).modifier).toBe(acrobatics(off).modifier + 2);
        expect(acrobatics(on).condition).toBe('pets.animal.skillToManeuver');
        // Il volo del cavallo semplice viene da Terrore Notturno: niente +2
        const horse = stats('horse', master);
        expect(horse.nightTerrorManeuver).toBeFalsy();
        expect(acrobatics(stats('horse', master, { maneuveringInFlight: true }))).toEqual(acrobatics(horse));
    });

    it('sul destriero di classe i due interruttori si salvano nel campo di classe, e l\'unione dei doppioni li tiene', () => {
        const character = championSteed(18, [['apocalypse-rider-dedication', 12], ['night-terror', 16]], 'nimble');
        const night = { ...character, ...updateClassCompanion(character, 'champion', { inDarkness: true, maneuveringInFlight: true }) };
        expect(night.championCompanion).toMatchObject({ inDarkness: true, maneuveringInFlight: true });
        expect(resolveCompanion(night, 'champion')!.combat.speed.fly).toBe(resolveCompanion(character, 'champion')!.combat.speed.fly! + 10);
        const merged = migrateCharacter({ ...character, pets: [companion('horse', { inDarkness: true, maneuveringInFlight: true }) as Pet] });
        expect(merged.championCompanion).toMatchObject({ inDarkness: true, maneuveringInFlight: true });
    });
});

// Auspicious Mount (16): «It gains the celestial, fiend, or monitor trait […] It also gains the holy trait if it's a celestial or the unholy
// trait if it's a fiend». Unicorn (Feybound p. 24): «UNCOMMON BEAST FEY HOLY»
describe('tratti sulla carta: cavalcatura auspicale e unicorno', () => {
    const auspicious = (level = 16) => withFeats(level, [['incredible-mount', 8], ['auspicious-mount', 16]]);
    const traits = (auspiceTrait?: string, master = auspicious()) => stats('horse', master, { specializations: ['auspice'], auspiceTrait }).addedTraits;

    it('il tratto dei servitori scelto, con sacro o sacrilego', () => {
        expect(traits('celestial')).toEqual(['celestial', 'holy']);
        expect(traits('fiend')).toEqual(['fiend', 'unholy']);
        expect(traits('monitor')).toEqual(['monitor']);
    });

    it('niente senza la scelta, sotto il 16° o senza la specializzazione auspicio', () => {
        expect(traits()).toBeUndefined();
        expect(traits('celestial', auspicious(15))).toBeUndefined();
        expect(stats('horse', auspicious(), { specializations: ['bully'], auspiceTrait: 'celestial' }).addedTraits).toBeUndefined();
    });

    it('con Rovina Immortale i tratti si uniscono senza doppioni', () => {
        const ruined = withFeats(20, [['apocalypse-rider-dedication', 12], ['auspicious-mount', 16], ['immortal-ruin', 20]]);
        expect(traits('fiend', ruined)).toEqual(['fiend', 'unholy', 'daemon']);
    });

    it('l\'unicorno ha sempre bestia, fatato e sacro', () => {
        expect(stats('unicorn', withFeats(4, [['unicorn-rider-dedication', 2]])).addedTraits).toEqual(['beast', 'fey', 'holy']);
    });

    // Player Core: «A riding drake has the dragon trait instead of the animal trait», «The shark has the aquatic trait», «An arboreal
    // sapling has the plant trait instead of the animal trait». Every other type is a plain animal: no row
    it('censimento: hanno tratti propri solo draghetto, squalo, virgulto e unicorno', () => {
        const own = Object.fromEntries(animalCompanionTemplates
            .map(t => [t.id, stats(t.id, withFeats(4, [['unicorn-rider-dedication', 2]])).addedTraits] as const)
            .filter(([, traits]) => traits));
        expect(own).toEqual({ 'riding-drake': ['dragon'], shark: ['aquatic'], 'arboreal-sapling': ['plant'], unicorn: ['beast', 'fey', 'holy'] });
    });

    // Peerless Mascot (Commander 16): «It gains the beast trait»
    it('la Mascotte Impareggiabile ha il tratto bestia', () => {
        const commander = withFeats(16, [['peerless-mascot-companion', 16]]);
        expect(stats('wolf', commander, { specializations: ['peerless-mascot'] }).addedTraits).toEqual(['beast']);
        expect(stats('wolf', withFeats(15, [['peerless-mascot-companion', 16]]), { specializations: ['peerless-mascot'] }).addedTraits).toBeUndefined();
    });

    // Auspicious Mount: «If the mount has the celestial trait […] the mount gains weakness 5 to unholy. If it has the fiend trait […]
    // weakness 5 to holy»
    const weaknesses = (auspiceTrait?: string, master = auspicious()) => stats('horse', master, { specializations: ['auspice'], auspiceTrait }).weaknesses;

    it('la debolezza 5 della cavalcatura auspicale: sacrilego se celestiale, sacro se nefando, niente se osservatore', () => {
        expect(weaknesses('celestial')).toEqual([{ type: 'unholy', value: 5 }]);
        expect(weaknesses('fiend')).toEqual([{ type: 'holy', value: 5 }]);
        expect(weaknesses('monitor')).toBeUndefined();
    });

    it('niente debolezza senza la scelta, sotto il 16°, senza l\'auspicio e per i tratti che vengono da altro', () => {
        expect(weaknesses()).toBeUndefined();
        expect(weaknesses('celestial', auspicious(15))).toBeUndefined();
        expect(stats('horse', auspicious(), { specializations: ['bully'], auspiceTrait: 'celestial' }).weaknesses).toBeUndefined();
        expect(stats('unicorn', withFeats(4, [['unicorn-rider-dedication', 2]])).weaknesses).toBeUndefined();
        const ruined = withFeats(20, [['apocalypse-rider-dedication', 12], ['immortal-ruin', 20]]);
        expect(stats('horse', ruined).weaknesses).toBeUndefined();
    });
});

// Immortal Ruin (20): «You gain the daemon, fiend, and unholy traits, and so does your apocalypse mount»
describe('Immortal Ruin: i tratti della cavalcatura', () => {
    const IMMORTAL_RUIN = ['immortal-ruin', 'Nn2vUOpKJpr6ps89'];
    const ruined = (featId: string, level = 20) => withFeats(level, [['apocalypse-rider-dedication', 12], [featId, 20]]);

    it.each(IMMORTAL_RUIN)('%s: dàimon, nefando e sacrilego sulla cavalcatura, dal 20°', featId => {
        expect(stats('horse', ruined(featId)).addedTraits).toEqual(['daemon', 'fiend', 'unholy']);
        expect(stats('horse', ruined(featId, 19)).addedTraits).toBeUndefined();
    });

    it('niente senza la Dedizione, sul lupo e sul compagno megafauna', () => {
        expect(stats('horse', withFeats(20, [['immortal-ruin', 20]])).addedTraits).toBeUndefined();
        expect(stats('wolf', ruined('immortal-ruin')).addedTraits).toBeUndefined();
        expect(stats('horse', ruined('immortal-ruin'), { megafauna: true }).addedTraits).toBeUndefined();
    });

    // «While you are conscious and within 30 feet of your apocalypse mount, it can't be killed. […] it immediately stabilizes»
    it.each(IMMORTAL_RUIN)('%s: il promemoria che la cavalcatura non muore entro 9 m, dal 20°', featId => {
        const row = stats('horse', ruined(featId)).abilities.find(a => a.id === 'ac-immortal-ruin')!;
        expect(row.nameIt).toBe('Rovina Immortale');
        expect(row.descriptionIt).toBe('Finché sei cosciente ed entro 9 m, non può essere uccisa. A 0 Punti Ferita si stabilizza subito e la sua condizione di Morente non può aumentare; la condizione di Condannato non può aumentare a 4 o più. Se ti allontani oltre 9 m o diventi Privo di Sensi, perde questi benefici e potrebbe morire.');
        expect(row.description).toBe('While you are conscious and within 30 feet of it, it can\'t be killed. At 0 Hit Points it immediately stabilizes and its dying condition can\'t increase; its doomed condition can\'t increase to 4 or more. If you move more than 30 feet away or fall unconscious, it loses these benefits and might die.');
        expect(stats('horse', ruined(featId, 19)).abilities.map(a => a.id)).not.toContain('ac-immortal-ruin');
        expect(stats('wolf', ruined(featId)).abilities.map(a => a.id)).not.toContain('ac-immortal-ruin');
    });

    it('anche sul destriero di classe', () => {
        const character = championSteed(20, [['apocalypse-rider-dedication', 12], ['immortal-ruin', 20]], 'nimble');
        expect(resolveCompanion(character, 'champion')!.combat.addedTraits).toEqual(['daemon', 'fiend', 'unholy']);
    });
});
