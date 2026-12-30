import { expect, it } from 'vitest';
import { getFeats, getFeatById } from '../data';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { getLoreNameIt } from '../data/translations';
import { createEmptyCharacter } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { walkSkillGrant } from './featSkillGrantWalk';

// Read the English grant, not the feat's title or its physical folder. "If you're trained" tests a prerequisite.
function namedLores(description: string) {
    const text = description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    const grants = /(?:\b(?:[Yy]ou(?:['’]re| are)? (?:also )?(?:become |gain )?|become |gain )(?:the |an? )?(?:trained|expert|master|legendary)(?: proficiency)?(?: rank)? (?:in|of|with) |Pick two of the following Lore skills: |Additional Lore\]?(?: (?:general|skill))? feat for )[^.;:!?]*/g;
    const names = new Set<string>();
    for (const m of text.matchAll(grants)) {
        if (/\bif $/i.test(text.slice(0, m.index)) || /\busually\b|\bor for\b|for either\b/.test(m[0])) continue;
        for (const name of m[0].split(/\bfor example|\bfor instance|\bsuch as/)[0].matchAll(/\b[A-Z][\w'’-]*(?: (?:of |the )?[A-Z][\w'’-]*)* Lore\b/g)) {
            if (name[0] !== 'Additional Lore') names.add(name[0]);
        }
    }
    return [...names];
}

it('ogni Sapienza nominata dal testo del talento ha una fonte per quel preciso argomento', () => {
    expect(namedLores('You become trained in A New Lore.')).toEqual(['A New Lore']);
    expect(namedLores('If you are trained in Legal Lore, you gain a bonus.')).toEqual([]);
    const missing: string[] = [];
    for (const feat of getFeats()) {
        for (const lore of namedLores(feat.rawDescription || feat.description)) {
            const steps = getFeatSkillGrantByName(feat.name)?.steps ?? [];
            if (steps.some(s => s.skill === lore || s.pick?.options?.includes(lore)
                || (Array.isArray(s.already?.pick.options) && s.already.pick.options.includes(lore)))) continue;
            const key = lore.toLowerCase().replace(/ /g, '-');
            const covered = feat.rules?.some(r =>
                (r.key === 'ActiveEffectLike' && (r.path === 'system.skills.' + key || r.path === 'system.skills.' + key + '.rank'))
                || (r.key === 'GrantItem' && (r.preselectChoices as { lore?: string } | undefined)?.lore === lore.slice(0, -5)));
            if (!covered) missing.push(feat.name + ' → ' + lore);
        }
    }
    expect(missing).toEqual([]);
});

const otherTraining: Record<string, string> = {
    'Clan Lore': 'abilità e Sapienza dipendenti dal clan',
    'Hold Mark': 'abilità associata al marchio',
    'Intuitive Crafting': 'prima Specialty Crafting, poi eventuale abilità libera',
    "Stonemason's Eye": 'Specialty Crafting (stonemasonry) al posto di Crafting',
    'Dragonscaled Lore': 'ChoiceSet dragonscaledSkill per la tradizione',
    'Elemental Lore': 'scelta elementalLore e Sapienza del piano',
    'Lizardfolk Lore': 'Nature o Occultism e scelta fra due Sapienze',
    'Progenitor Lore': 'materia dipendente dal progenitore',
    'Surki Lore': 'tradizione del magifago',
    'Molten Wit': 'abilità vincolata al talento bonus secondo i gradi precedenti',
    'Gildedsoul': 'scelta gildedsoul sui percorsi di grado e Courtly Graces condizionale',
    'Weight of Experience': 'abilità libera',
    'Wisdom from Another Life': 'abilità libera',
    'Free Heart': 'addestramenti del background scelto',
    'Martial Experience': 'armi',
    'Natural Skill': 'due abilità libere',
    'Unconventional Weaponry': 'condizione sulle armi',
    'Dracomancer': 'incantesimi',
    'Orc Warmask': 'abilità associata alla maschera',
    'Spiritual Echo': 'Sapienza temporanea della gemma',
    'Fey Influence': 'incantesimi',
    'Fey Ascension': 'solo Unicorn, avanzamento a esperto',
    'Past Life': 'abilità libera',
};

it('ogni addestramento nel testo di un talento di stirpe ha una concessione o un motivo esplicito', () => {
    const training = /\byou(?:['’]re| (?:also )?(?:become|are|gain the)) trained (?:proficiency (?:rank )?)?in\b/i;
    expect(training.test('You become trained in Crafting.')).toBe(true);
    const uncovered = getFeats().filter(f => f.category === 'ancestry'
        && training.test((f.rawDescription || f.description).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '))
        && !getFeatSkillGrantByName(f.name)).map(f => f.name);
    expect(uncovered.sort()).toEqual(Object.keys(otherTraining).sort());
});

const grants = {
    'anadi-lore': 'Anadi', 'android-lore': 'Android', 'azarketi-lore': 'Azarketi', 'conrasu-lore': 'Conrasu',
    'embodied-legionary-subjectivity': 'Warfare', 'ghoran-lore': 'Ghoran', 'goloma-lore': 'Goloma',
    'kitsune-lore': 'Kitsune', 'shoony-lore': 'Shoony', 'vanara-lore': 'Vanara', 'axiomatic-lore': 'Axis',
    hellspawn: 'Legal', 'vishkanya-lore': 'Vishkanya', 'ancestral-insight': 'Alghollthu',
};
function skills(id: string, level: number, at: number, choices?: string[]) {
    const c = recalculateCharacter({ ...createEmptyCharacter(), level, feats: [{ featId: id, level: at, choices, source: 'bonus' }] });
    return Object.fromEntries(c.skills.map(s => [s.name, s.proficiency]));
}

it.each(Object.entries(grants))('%s concede solo addestramento anche al 20°', (slug, subject) => {
    for (const id of [slug, getFeatById(slug)!.rawId!]) {
        expect.soft(skills(id, 1, 2)[subject + ' Lore']).toBeUndefined();
        for (const level of [2, 20]) {
            const result = skills(id, level, 2);
            expect.soft(result[subject + ' Lore']).toBe('trained');
            if (slug === 'ancestral-insight') expect.soft(result['Azlanti Lore']).toBe('trained');
            const translated: Record<string, string> = { Android: 'Androidi', Legal: 'Legge', Warfare: 'Guerra' };
            expect(getLoreNameIt(subject + ' Lore')).toBe('Sapienza (' + (translated[subject] ?? subject) + ')');
        }
    }
});

it('i gradi di Legge e Teatro dipendono dalla fonte e dal livello', () => {
    for (const [level, rank] of [[4, 'expert'], [6, 'expert'], [7, 'master'], [14, 'master'], [15, 'legendary']] as const) {
        for (const id of ["devil's-eye", 'ncXK0Cc8dZ9TilSC']) expect.soft(skills(id, level, 4)['Legal Lore'], id).toBe(rank);
    }
    for (const id of ['operatic-adventurer', 'd86XC1EmGQ7erkul']) expect.soft(skills(id, 12, 12)['Theater Lore']).toBe('expert');
    const actor = recalculateCharacter({ ...createEmptyCharacter(), level: 12, feats: [
        { featId: 'kitharodian-actor-dedication', source: 'bonus', level: 2 },
        { featId: 'operatic-adventurer', source: 'bonus', level: 12 },
    ] });
    expect(actor.skills.find(s => s.name === 'Theater Lore')?.proficiency).toBe('expert');
    const expert = walkSkillGrant(getFeatSkillGrantByName('Operatic Adventurer')!, {
        level: 12, rankOf: () => 2, trainedSkills: () => ['Theater Lore'],
    });
    expect(expert.ops).toEqual([{ skill: 'Theater Lore', rank: 3 }]);
});

it.each(['dongun-education', 'qvxHGcOUYVG7Tqt4'])('%s aumenta solo i due argomenti scelti ai livelli indicati', id => {
    const choices = ['Engineering Lore', 'Firearm Lore'];
    for (const [level, rank] of [[2, 'expert'], [6, 'expert'], [7, 'master'], [14, 'master'], [15, 'legendary']] as const) {
        const result = skills(id, level, 1, choices);
        for (const lore of choices) expect.soft(result[lore], lore).toBe(rank);
        expect(result['Explosive Lore']).toBeUndefined();
    }
});

it.each(['nagaji-lore', 'E5TRKeB63rC910PC'])('%s lascia scegliere fra i due argomenti', id => {
    for (const name of ['Nagaji Lore', 'Naga Lore']) {
        const result = skills(id, 1, 1, [name]);
        expect.soft(result[name]).toBe('trained');
        expect.soft(result[name === 'Naga Lore' ? 'Nagaji Lore' : 'Naga Lore']).toBeUndefined();
    }
});
