import { describe, expect, it } from 'vitest';
import { parseFrequency, parseRecharge, parseRechargeAll, rechargeRoundsFromRoll, type RechargeSpec } from './monsterRecharge';

describe('parseRecharge: dado', () => {
  it('Breath Weapon di un drago → dado 1d4 in round', () => {
    expect(parseRecharge("The dragon breathes a cone of fire. It can't use Breath Weapon again for 1d4 rounds.")).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it('«cannot use … again for 1d6 rounds» → dado 1d6', () => {
    expect(parseRecharge('The tenome bursts forward, cannot use Burst of Speed again for 1d6 rounds.')).toEqual({ kind: 'dice', formula: '1d6', unit: 'round' });
  });

  it('«can\'t use again for» senza nome dell\'abilità (Bright Walker) e apostrofo tipografico', () => {
    expect(parseRecharge("The bright walker can't use again for 1d4 rounds.")).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
    expect(parseRecharge('The banshee can’t Wail again for 1d4 rounds.')).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it('dado con bonus e spazi: «1d4 + 1» → 1d4+1; «d4» → 1d4', () => {
    expect(parseRecharge("It can't use Smoke Breath again for 1d4 + 1 rounds.")).toEqual({ kind: 'dice', formula: '1d4+1', unit: 'round' });
    expect(parseRecharge("It can't use Smoke Breath again for d4 rounds.")).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it('«once every 1d4 rounds» (Devastating Blast) → dado', () => {
    expect(parseRecharge('The graveknight can use this ability once every 1d4 rounds.')).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it('forma italiana «non può usare … di nuovo per 1d4 round»', () => {
    expect(parseRecharge('Il drago non può usare Soffio di nuovo per 1d4 round.')).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
    expect(parseRecharge('Non può usare Grido nuovamente per 1d6 round.')).toEqual({ kind: 'dice', formula: '1d6', unit: 'round' });
  });
});

describe('parseRecharge: durata fissa', () => {
  it('«can\'t Rage again for 1 minute» → fisso 1 minuto', () => {
    expect(parseRecharge("Bolar flies into a fury, but can't Rage again for 1 minute.")).toEqual({ kind: 'fixed', amount: 1, unit: 'minute' });
  });

  it('«can\'t use its focused Breath Weapon again for 2 rounds» → fisso 2 round', () => {
    expect(parseRecharge("The dragon can't use its focused Breath Weapon again for 2 rounds, and the next time it uses its Breath Weapon…")).toEqual({ kind: 'fixed', amount: 2, unit: 'round' });
  });

  it('ore e giorni restano riconosciuti (si segnano a mano)', () => {
    expect(parseRecharge("It can't use Blink again for 1 hour.")).toEqual({ kind: 'fixed', amount: 1, unit: 'hour' });
    expect(parseRecharge("Non può usare Desiderio di nuovo per 1 giorno.")).toEqual({ kind: 'fixed', amount: 1, unit: 'day' });
  });
});

describe('parseRecharge: su evento', () => {
  it('«recharges its Breath Weapon whenever it scores a critical hit» → conditional', () => {
    expect(parseRecharge('The dragon recharges their Breath Weapon whenever they score a critical hit with a Strike.')).toEqual({ kind: 'conditional' });
  });

  it('Change of Luck: tira 2d6 a inizio turno e ricarica con 7 o 11 → conditional', () => {
    expect(
      parseRecharge('If this ability is expended, the bone croupier rolls 2d6 at the start of each of their turns, recharging the ability if the sum is 7 or 11.'),
    ).toEqual({ kind: 'conditional' });
  });

  it('la ricarica a dado ha la precedenza sulla condizione', () => {
    expect(parseRecharge("It can't use Fire Breath again for 1d4 rounds, and recharges if it hits with a Strike.")).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });
});

describe('parseRecharge: frequenza', () => {
  const freq = (max: number, per: string, every = 1): RechargeSpec => ({ kind: 'frequency', max, per: per as never, every });

  it.each([
    ['Frequency once per day Effect The irnakurse unleashes an alien shriek.', freq(1, 'day')],
    ['Frequency once per round Requirement An enemy is within 25 feet Effect The void drinks.', freq(1, 'round')],
    ['Frequency once per turn Effect The monster flurries.', freq(1, 'turn')],
    ['Frequency three times per day Effect The imp vanishes.', freq(3, 'day')],
    ['Frequency twice per day; Effect It spits fire.', freq(2, 'day')],
    ['Frequency 5 times per day Effect It sings.', freq(5, 'day')],
    ['Frequency once every 10 minutes Effect It heals.', freq(1, 'minute', 10)],
    ['Frequency once per 10 minutes. The creature rests.', freq(1, 'minute', 10)],
    ['Frequency once per hour Effect It mends.', freq(1, 'hour')],
    ['Frequency one per hour Effect It mends.', freq(1, 'hour')],
    ['Frequency once per day per gem Effect The gem flares.', freq(1, 'day')],
    ['Frequency three times per year Effect It prophesies.', freq(3, 'year')],
    ['Frequency once per week Effect It gazes.', freq(1, 'week')],
    ['Activate command Frequency once per day Effect The Barbazu exerts his will.', freq(1, 'day')],
    ['Frequenza una volta al giorno Effetto Il mostro ruggisce.', freq(1, 'day')],
    ['Frequenza tre volte al giorno Effetto Il mostro ruggisce.', freq(3, 'day')],
    ['Frequenza una volta ogni 10 minuti Effetto Il mostro ruggisce.', freq(1, 'minute', 10)],
    ["Frequenza una volta all'ora Effetto Il mostro ruggisce.", freq(1, 'hour')],
  ])('%s', (text, expected) => {
    expect(parseRecharge(text)).toEqual(expected);
    expect(parseFrequency(text)).toEqual(expected);
  });

  it('«Frequency until recharged» non è numerica → null', () => {
    expect(parseFrequency('Frequency until recharged Effect The relic hums.')).toBeNull();
    expect(parseRecharge('Frequency until recharged Effect The relic hums.')).toBeNull();
  });

  it('senza la parola Frequency non è una frequenza', () => {
    expect(parseFrequency('The creature can strike once per round.')).toBeNull();
  });
});

describe('parseRechargeAll: ricarica e frequenza insieme', () => {
  it('una voce per ciascuna, nell\'ordine ricarica → frequenza', () => {
    const text = "Frequency once per day Effect The wyrm exhales. It can't use Breath Weapon again for 1d4 rounds.";
    expect(parseRechargeAll(text)).toEqual([
      { kind: 'dice', formula: '1d4', unit: 'round' },
      { kind: 'frequency', max: 1, per: 'day', every: 1 },
    ]);
    expect(parseRecharge(text)).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it('nessuna ricarica → elenco vuoto', () => {
    expect(parseRechargeAll('The goblin strikes twice.')).toEqual([]);
    expect(parseRechargeAll('')).toEqual([]);
  });
});

describe('parseRecharge: forma senza «again» (solo con un dado)', () => {
  it.each([
    ["The dragon unleashes a pronouncement that strikes at the soul of its enemies. The dragon can't use Castigating Breath for 1d4 rounds.", '1d4'],
    ["The cairn wight chants a low, haunting melody. The cairn wight can't chant a new Funereal Dirge for 1d4 rounds.", '1d4'],
    ["After which the golem can't use Grim Glimmering for 1d4 rounds. A creature within the light is dazzled.", '1d4'],
    ["Once the vrock uses Spore Cloud, the ability can't be used for 1d6 rounds.", '1d6'],
    ["Taljjae then cannot call upon Shyka's Judgment for 1d4 rounds.", '1d4'],
    ['On a critical failure the target is Stupefied 3. The ability can\'t be used again for 1d4 rounds.', '1d4'],
  ])('%s', (text, formula) => {
    expect(parseRecharge(text)).toEqual({ kind: 'dice', formula, unit: 'round' });
  });

  it('un testo con una durata di effetto prima della ricarica non la nasconde', () => {
    const text = "The target is stunned for 1d4 rounds and can't speak for 1 minute. The dragon can't use Breath Weapon for 1d4 rounds.";
    expect(parseRecharge(text)).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });

  it.each([
    ['Failure The creature is stunned for 1d4 rounds.'],
    ["Failure The creature can't speak for 1 minute."],
    ["The target can't use reactions for 1 round."],
    ["The creature can't use divine spells or abilities for 1 round."],
    ["The invidiak takes damage and cannot use possession for 24 hours."],
    ["Spells like that create magical sunlight that can't petrify a cavern troll, but the troll is slowed 1 for 1d4 rounds."],
    ["A creature can't be affected by another screech for 1 minute."],
  ])('durata di un effetto, non una ricarica: %s', (text) => {
    expect(parseRecharge(text)).toBeNull();
  });
});

describe('parseRecharge: soggetto diverso dalla creatura', () => {
  it('Kuworsys · Pinion: «on a critical hit, they also can\'t Fly again for 1 minute» → null', () => {
    const text = "The creature is knocked to the ground; on a critical hit, they also can't Fly again for 1 minute.";
    expect(parseRecharge(text)).toBeNull();
  });

  it.each([
    ["Failure The target can't use Breath Weapon again for 1d4 rounds."],
    ["Success The creature also can't Fly again for 1 minute."],
    ["Each enemy can't use Reactions again for 1 round."],
  ])('«the target/the creature can\'t …»: %s', (text) => {
    expect(parseRecharge(text)).toBeNull();
  });

  it('«They/It can\'t use … again» (la creatura stessa, es. un drago al plurale) resta una ricarica', () => {
    expect(parseRecharge("The dragon exhales. They can't use Poison Breath again for 1d4 rounds.")).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
    expect(parseRecharge("On a critical success the dragon is pleased. The dragon can't use Rage again for 1 minute.")).toEqual({ kind: 'fixed', amount: 1, unit: 'minute' });
  });

  it('un soggetto diverso prima di una ricarica vera: quella vera si legge comunque', () => {
    const text = "The creature is knocked prone; on a critical hit, they also can't Fly again for 1 minute. The dragon can't use Pinion again for 1d4 rounds.";
    expect(parseRecharge(text)).toEqual({ kind: 'dice', formula: '1d4', unit: 'round' });
  });
});

describe('parseRecharge: falsi positivi (null)', () => {
  it.each([
    ['The creature is stunned for 1d4 rounds.'],
    ['On a failure the target is Slowed 1 for 1d4 rounds.'],
    ['Critical Failure The creature is stunned for 1d4 rounds and is fleeing for 1d4 rounds.'],
    ['The creature is dazzled for 1d4 rounds.'],
    ["The hundun can rebuild a destroyed attractor after 1d8 hours of uninterrupted meditation."],
    ["The forge-spurned can't use Forge Breath again until it has used Inflate Bellows."],
    ["The morlock can't do so again until it's been repaired."],
    ["The zombie can't use Bury in Offal again until it moves at least 10 feet to a different space."],
    ["The sallowdrudge can't use Entangling Net again until they take 1 minute to refold their net."],
    ["A creature that succeeds can't be affected by the hateful gaze again for 1 minute."],
    ['Casting on the golem deactivates its Breath Weapon for 1 minute.'],
    ['Sickened 1 (1 day) Stage 3 Sickened 1 and Slowed 1 as long as the creature remains sickened.'],
    ['A will-o\'wisp can take this action only once per round.'],
  ])('%s', (text) => {
    expect(parseRecharge(text)).toBeNull();
  });

  it('entrate non stringa non rompono nulla', () => {
    expect(parseRecharge(undefined as unknown as string)).toBeNull();
    expect(parseRecharge(null as unknown as string)).toBeNull();
  });
});

describe('rechargeRoundsFromRoll', () => {
  it('dado: il totale è il numero di round; un minuto vale 10 round', () => {
    expect(rechargeRoundsFromRoll({ kind: 'dice', formula: '1d4', unit: 'round' }, 3)).toBe(3);
    expect(rechargeRoundsFromRoll({ kind: 'fixed', amount: 1, unit: 'minute' })).toBe(10);
    expect(rechargeRoundsFromRoll({ kind: 'fixed', amount: 2, unit: 'round' })).toBe(2);
  });

  it('ore, giorni, su evento e frequenza → null (spunta manuale)', () => {
    expect(rechargeRoundsFromRoll({ kind: 'fixed', amount: 1, unit: 'hour' })).toBeNull();
    expect(rechargeRoundsFromRoll({ kind: 'dice', formula: '1d8', unit: 'hour' }, 4)).toBeNull();
    expect(rechargeRoundsFromRoll({ kind: 'conditional' })).toBeNull();
    expect(rechargeRoundsFromRoll({ kind: 'frequency', max: 1, per: 'day', every: 1 })).toBeNull();
  });

  it('dado senza totale valido → RangeError', () => {
    const spec: RechargeSpec = { kind: 'dice', formula: '1d4', unit: 'round' };
    expect(() => rechargeRoundsFromRoll(spec)).toThrow(RangeError);
    expect(() => rechargeRoundsFromRoll(spec, 0)).toThrow(RangeError);
    expect(() => rechargeRoundsFromRoll(spec, 2.5)).toThrow(RangeError);
  });
});
