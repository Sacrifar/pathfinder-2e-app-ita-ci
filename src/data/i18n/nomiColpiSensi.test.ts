import { expect, it } from 'vitest';
import { it as italian } from '../../i18n/it';
import { strikeNameIt } from '../../utils/summonLocalization';
import { animalCompanionTemplates } from '../pets';
import { heritageDescriptionsIt } from '../heritageDescriptionsIt';
import actions from './actions.it.json';
import feats from './feats.it.json';
import { featTranslations } from '../translations';

it('distingue Sperone da Artiglio nelle carte di compagni ed evocati', () => {
    const attacks = animalCompanionTemplates.flatMap(p => p.attacks);
    expect(attacks.filter(a => a.name === 'Talon').map(a => a.nameIt)).toEqual(['Sperone', 'Sperone']);
    expect(['Talon', 'Talons', 'Fire Talon', 'Claw'].map(strikeNameIt)).toEqual(['Sperone', 'Speroni', 'Sperone di Fuoco', 'Artiglio']);
});

it('usa psichico anche al plurale nelle descrizioni dei talenti', () => {
    expect(featTranslations['Brain Drain'].descriptionIt).toContain('incantesimi psichici');
    expect(featTranslations['Homing Beacon'].descriptionIt).toContain('dardo psichico');
    expect(Object.values(featTranslations).filter(f => /\bpsico\b/i.test(f.descriptionIt ?? ''))).toEqual([]);
});

it('mostra Fiuto anche negli oggetti personalizzati e nelle opzioni situazionali', () => {
    expect(['customItem.sense.scent', 'situational.senseType.scent', 'senses.scent'].map(k => italian[k]))
        .toEqual(['Fiuto', 'Fiuto', 'Fiuto']);
});

it('i lignaggi e i testi delle tecniche chiamano il Colpo come la scheda', () => {
    expect.soft(heritageDescriptionsIt['Taloned Tengu']).toContain('con gli speroni');
    expect.soft(heritageDescriptionsIt['Predator Strix']).toContain('con lo sperone');
    expect.soft(heritageDescriptionsIt['Flying Animal']).toContain('artiglio, fauci, sperone');
    expect.soft(actions.descriptions.IR95FFdO7MtC8C0E).toContain('sperone rotante'); // Talon Stance
    expect.soft(feats.descriptions.PEw6PEGHSfbMI9Is).toContain('sperone rotante'); // Springboard
    expect.soft(feats.descriptions.NfNCSLCNmLZZyGqU).toContain('piede o sperone'); // Running Kick
    expect.soft(feats.descriptions.NtWM5UgKBYvrTLQ4).toContain('chela o sperone'); // Vicious Rend
    expect.soft(feats.descriptions.Nf9awfRtyjzLaeXW).toContain('artiglio o sperone'); // Hunting Snag
    expect.soft(feats.descriptions.E1Xl8YSvhAJMlDod).toContain('artiglio o il tuo sperone'); // Precise Hooks
    expect.soft(feats.descriptions.XYaaj872JOO9CAws).toContain('speroni di fuoco'); // Blazing Talon Surge
    expect.soft(feats.descriptions['7gYTO86pkFmm6zBn']).toContain('posizione del rapace'); // Feline Dance
});
