import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { toggleImpulseLibraryEffect, setImpulseStance } from '../../utils/impulseStanceEffects';
import { ImpulsePanel, ImpulseStanceCheckbox } from './ImpulsePanel';

// Pannello impulsi: caselle di postura sulla spunta del pannello situazionale + bottone «Attiva effetto» (Cyclonic Ascent).
// Senza jsdom: render statico per lo stato mostrato (spunta dopo il ricarico, bottone), «probe» sui callback per i clic.

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]>): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)),
    } as Character);

let lang: 'en' | 'it' = 'en';
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { lang = 'en'; vi.unstubAllGlobals(); });

/** Cerca nell'albero React (senza renderlo) il primo elemento con la prop indicata */
type InputProps = { children?: React.ReactNode; checked?: boolean; onChange?: (e: { target: { checked: boolean } }) => void };
const findInput = (node: React.ReactNode): React.ReactElement<InputProps> | undefined => {
    let found: React.ReactElement<InputProps> | undefined;
    const walk = (n: React.ReactNode) => {
        if (found || !React.isValidElement(n)) return;
        const el = n as React.ReactElement<InputProps>;
        if (el.type === 'input') { found = el; return; }
        React.Children.forEach(el.props.children, walk);
    };
    walk(node);
    return found;
};

describe('ImpulseStanceCheckbox (spunta del pannello situazionale)', () => {
    const props = (character: Character, onCharacterUpdate: (c: Character) => void) => ({
        character, stance: 'tempestFury' as const, title: 'Tempest', icon: 'lightning' as const, label: "Tempest's Fury", onCharacterUpdate,
    });

    it('spenta: casella non spuntata; dopo il ricarico di un personaggio con la spunta salvata: casella spuntata', () => {
        const base = build(18, [["Crowned in Tempest's Fury", 18]]);
        const html = (c: Character) => render(<ImpulseStanceCheckbox {...props(c, () => undefined)} />);
        expect(html(base)).not.toContain('checked');
        const saved = JSON.parse(JSON.stringify(setImpulseStance(base, 'tempestFury', true))) as Character;
        expect(html(saved)).toContain('checked');
    });

    it('il clic scrive la spunta (riga situazionale) e passa il personaggio ricalcolato', () => {
        const base = build(18, [["Crowned in Tempest's Fury", 18]]);
        const updates: Character[] = [];
        const input = findInput(ImpulseStanceCheckbox(props(base, c => updates.push(c))));
        expect(input?.props.checked).toBe(false);
        input!.props.onChange!({ target: { checked: true } });
        expect(updates).toHaveLength(1);
        expect(updates[0].activeToggles).toContain('self:effect:crowned-in-tempests-fury');
        // e il clic sulla casella già spuntata la toglie
        const on = ImpulseStanceCheckbox(props(updates[0], c => updates.push(c)));
        findInput(on)!.props.onChange!({ target: { checked: false } });
        expect(updates[1].activeToggles ?? []).not.toContain('self:effect:crowned-in-tempests-fury');
    });
});

describe('ImpulsePanel: bottone «Attiva effetto» di Cyclonic Ascent', () => {
    it('Cinetista L8 con il talento: il bottone c\'è; con l\'effetto acceso diventa «Disattiva effetto» (IT: «Attiva effetto» / «Disattiva effetto»)', () => {
        const c = build(8, [['Cyclonic Ascent', 8]]);
        const off = render(<ImpulsePanel character={c} onCharacterUpdate={() => undefined} />);
        expect(off).toContain('Activate effect');
        expect(off).not.toContain('Deactivate effect');
        const on = toggleImpulseLibraryEffect(c, 'Cyclonic Ascent', 'e1');
        const onHtml = render(<ImpulsePanel character={on} onCharacterUpdate={() => undefined} />);
        expect(onHtml).toContain('Deactivate effect');
        lang = 'it';
        expect(render(<ImpulsePanel character={c} onCharacterUpdate={() => undefined} />)).toContain('Attiva effetto');
        expect(render(<ImpulsePanel character={on} onCharacterUpdate={() => undefined} />)).toContain('Disattiva effetto');
    });

    it('impulso in slot archetipo: con Archetipo Gratuito spento è inattivo (nessun impulso), acceso compare; la voce resta in feats', () => {
        const base = build(8, [['Cyclonic Ascent', 8]]);
        const inArchetypeSlot = (freeArchetype: boolean): Character => ({
            ...base,
            feats: base.feats.map(f => ({ ...f, slotType: 'archetype' as const })),
            variantRules: { ...base.variantRules, freeArchetype },
        });
        const off = inArchetypeSlot(false);
        expect(render(<ImpulsePanel character={off} onCharacterUpdate={() => undefined} />)).not.toContain('Activate effect');
        expect(off.feats).toHaveLength(1);
        expect(render(<ImpulsePanel character={inArchetypeSlot(true)} onCharacterUpdate={() => undefined} />)).toContain('Activate effect');
    });

    it('Safe Elements in slot archetipo: con Archetipo Gratuito spento nessuna Pacifying Infusion, acceso compare; la voce resta in feats', () => {
        const base = build(14, [['Safe Elements', 14]]);
        const inArchetypeSlot = (freeArchetype: boolean): Character => ({
            ...base,
            feats: base.feats.map(f => ({ ...f, slotType: 'archetype' as const })),
            variantRules: { ...base.variantRules, freeArchetype },
        });
        const html = (c: Character) => render(<ImpulsePanel character={c} onCharacterUpdate={() => undefined} />);
        expect(html(base)).toContain('Pacifying Infusion');
        const off = inArchetypeSlot(false);
        expect(html(off)).not.toContain('Pacifying Infusion');
        expect(off.feats).toHaveLength(1);
        expect(html(inArchetypeSlot(true))).toContain('Pacifying Infusion');
    });

    it('senza il talento nessun bottone', () => {
        const c = build(8, [['Four Winds', 1]]);
        expect(render(<ImpulsePanel character={c} onCharacterUpdate={() => undefined} />)).not.toContain('Activate effect');
    });
});
