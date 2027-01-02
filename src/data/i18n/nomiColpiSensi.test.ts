import { expect, it } from 'vitest';
import { it as italian } from '../../i18n/it';
import { strikeNameIt } from '../../utils/summonLocalization';
import { animalCompanionTemplates } from '../pets';
import { heritageDescriptionsIt } from '../heritageDescriptionsIt';
import actions from './actions.it.json';
import feats from './feats.it.json';
import spells from './spells.it.json';
import equipment from './equipment.it.json';
import combat from './equipment-combat.it.json';
import backgrounds from './backgrounds.it.json';
import { WITCH_FEATURE_DESCRIPTIONS_IT } from '../classFeatureDescriptionsIt/witch';
import { loadSummonTexts, summonTextIt } from '../../utils/summonTexts';
import { WITCH_PATRONS } from '../../utils/witchPatron';
import { featTranslations } from '../translations';
import { getClassFeatureByName } from '../classFeatures';
import { blocksToPlainText, parseDescriptionBlocks } from '../../utils/richDescription';

it('nelle forme Talon è sperone e Claw resta artiglio', () => {
    expect.soft(spells.descriptions.NzXpEzcZAjuDTZjK).toContain('sperone (agile)'); // Aerial
    expect.soft(spells.descriptions.KhM8MhoUgoUjBMIz).toContain('sperone (agile)'); // Dinosaur
    expect.soft(spells.descriptions['8AMvNVOUEtxBCDvJ']).toContain('sperone (agile, portata 4,5 m)'); // Monstrosity
    expect(spells.descriptions.Fu8Ml47ZfXpSYe7E).toContain('artiglio (agile, portata 3 m)'); // Aberrant
});

it('distingue il fiuto preciso o impreciso dall’olfatto comune nei testi di gioco', () => {
    const sources = [heritageDescriptionsIt, WITCH_FEATURE_DESCRIPTIONS_IT, backgrounds.descriptions,
        feats.descriptions, spells.descriptions, equipment.descriptions, combat.descriptions];
    const wrong = sources.flatMap(source => Object.entries(source)
        .filter(([, text]) => /olfatto (?:\(?(?:im)?preciso|come senso|psichico)|capacità (?:di )?olfatto|[’']fiuto/i.test(text))
        .map(([id]) => id));
    expect.soft(wrong).toEqual([]);
    expect.soft(heritageDescriptionsIt['Hunting Catfolk']).toContain('un olfatto particolarmente fine. Ottieni il fiuto impreciso');
    expect.soft(combat.descriptions['3Sij5RwC6Z1ZVuFp']).toMatch(/un olfatto debole.*fiuto impreciso o preciso/);
    expect.soft(equipment.descriptions['00gDg8WcPv3TKC9N']).toContain('capacità speciale Fiuto');
    expect.soft(feats.descriptions.GDYy2HaaTAEWRfGQ).toContain('fiuto impreciso');
    expect.soft(spells.descriptions.KhM8MhoUgoUjBMIz).toContain('fiuto impreciso 9 m');
    expect(feats.names['Acute Scent']).toBe('Olfatto Acuto');
    expect(feats.descriptions.NLyldMwxUWaanlzH).toContain("l'olfatto di un umano medio");
});

it('forme e talenti indicano il fiuto impreciso con la sua gittata', () => {
    expect.soft(spells.descriptions.wp09USMB3GIW1qbp).toContain('Visione crepuscolare e fiuto impreciso 9 m');
    expect.soft(spells.descriptions.SDkIFrrO1PsE02Kd).toContain('Ottieni il fiuto impreciso con una gittata di 18 m');
    expect.soft(feats.descriptions.jOwZMv5jtwdKSfLS).toContain('Ottieni il fiuto impreciso con una gittata di 9 m');
    expect.soft(feats.descriptions.k0NNa5Ko4XhDdBYB).toContain('se possiedi il fiuto, la gittata del tuo fiuto impreciso aumenta a 18 m');
});

it('i collegamenti di Evolution Surge e Growing Eel Friend mostrano Fiuto e Robusto', () => {
    const surge = parseDescriptionBlocks(spells.descriptions.lV8FkHZtzZu7Cy6j, 'it');
    const eel = parseDescriptionBlocks(feats.descriptions.p4JROE4Qh8TVNnkl, 'it');
    expect.soft(blocksToPlainText(surge)).toContain('Il tuo eidolon ottiene Fiuto come senso impreciso fino a 9 m.');
    expect.soft(blocksToPlainText(eel)).toContain('Fiuto e Robusto');
});

it('la bomba al durian sopprime il fiuto in tutti e quattro i gradi', () => {
    for (const id of ['RIhdmH0yMzht7OD5', 'mE2MpteGPmGeYbOL', '9crpQ6bymgYcKGjq', 'B9BYJQt5Jlwv2cxv'] as const) {
        expect.soft(combat.descriptions[id], id).toContain('il senso speciale Fiuto');
    }
});

it('il famiglio dell’Attendente Selvatico mostra lo stesso senso nel privilegio e nel pannello', () => {
    expect(getClassFeatureByName('Wilding Steward')?.description).toContain('with a range of 60 feet');
    expect(WITCH_FEATURE_DESCRIPTIONS_IT['Wilding Steward']).toContain('gittata di 18 m');
    expect(WITCH_PATRONS['wilding-steward'].familiarAbility.descriptionIt).toContain('raggio di 18 m');
    expect(WITCH_FEATURE_DESCRIPTIONS_IT['Wilding Steward']).toContain('fiuto impreciso');
    expect(WITCH_PATRONS['wilding-steward'].familiarAbility.descriptionIt).toContain('fiuto impreciso');
});

it('la scheda delle creature traduce Scent come Fiuto', async () => {
    await loadSummonTexts();
    expect(summonTextIt('Scent')).toBe('Fiuto');
}, 60_000);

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
