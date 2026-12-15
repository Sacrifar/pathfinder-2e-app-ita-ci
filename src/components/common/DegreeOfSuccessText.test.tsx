import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DegreeOfSuccessText } from './DegreeOfSuccessText';

const labels = {
    it: ['Successo Critico', 'Successo', 'Fallimento', 'Fallimento Critico'],
    en: ['Critical Success', 'Success', 'Failure', 'Critical Failure'],
};

describe('DegreeOfSuccessText', () => {
    it.each(['it', 'en'] as const)('colors player rolls in %s by default', language => {
        const text = labels[language].map(label => `${label}: Effect.`).join('\n');
        const html = renderToStaticMarkup(<DegreeOfSuccessText text={text} />);
        ['crit-good', 'good', 'bad', 'crit-bad'].forEach((outcome, index) => {
            expect(html).toContain(`<span class="degree-label degree-${outcome}">${labels[language][index]}:</span> Effect.`);
        });
        expect(html.match(/\n/g)).toHaveLength(3);
    });

    it.each(['it', 'en'] as const)('inverts target saving throw outcomes in %s', language => {
        const text = labels[language].map(label => `${label}: Effect.`).join('\n');
        const html = renderToStaticMarkup(<DegreeOfSuccessText text={text} targetRolls />);
        ['crit-bad', 'bad', 'good', 'crit-good'].forEach((outcome, index) => {
            expect(html).toContain(`<span class="degree-label degree-${outcome}">${labels[language][index]}:</span> Effect.`);
        });
    });

    it('preserves prose, blank lines and indentation, and escapes markup', () => {
        const html = renderToStaticMarkup(<DegreeOfSuccessText text={'On a Success: keep prose.\n\n  Success: <script>alert("test")</script>\nFailure without a heading.'} />);
        expect(html).toContain('On a Success: keep prose.\n\n  <span class="degree-label degree-good">Success:</span> &lt;script&gt;');
        expect(html).toContain('\nFailure without a heading.');
        expect(html.match(/degree-label/g)).toHaveLength(1);
        expect(html).not.toContain('<script>');
    });

    it('colors existing period-delimited headings without changing punctuation', () => {
        expect(renderToStaticMarkup(<DegreeOfSuccessText text="Critical Failure. Effect." />))
            .toContain('<span class="degree-label degree-crit-bad">Critical Failure.</span> Effect.');
    });

    it.each([
        ['Critical Success', 'crit-good'], ['Success', 'good'], ['Failure', 'bad'], ['Critical Failure', 'crit-bad'],
        ['Successo critico', 'crit-good'], ['Successo', 'good'], ['Fallimento', 'bad'], ['Fallimento critico', 'crit-bad'],
    ])('bareLabels adds the colon to "%s" without punctuation', (label, outcome) => {
        const html = renderToStaticMarkup(<DegreeOfSuccessText bareLabels text={`Intro.
${label} You move.`} />);
        expect(html).toContain(`<span class="degree-label degree-${outcome}">${label}:</span> You move.`);
    });

    it('bareLabels splits a label glued to the previous sentence (Italian bulk translations)', () => {
        const html = renderToStaticMarkup(<DegreeOfSuccessText bareLabels text={'Tenti una prova di Atletica.Successo Critico Il bersaglio cade.\nSuccesso Il bersaglio atterra prono.'} />);
        expect(html).toContain('Atletica.\n<span class="degree-label degree-crit-good">Successo Critico:</span> Il bersaglio cade.');
        expect(html).toContain('<span class="degree-label degree-good">Successo:</span> Il bersaglio atterra prono.');
    });

    it('bareLabels leaves prose starting with a lowercase word alone', () => {
        const html = renderToStaticMarkup(<DegreeOfSuccessText bareLabels text="Failure without a heading." />);
        expect(html).not.toContain('degree-label');
    });

    it('preserves empty descriptions', () => {
        expect(renderToStaticMarkup(<DegreeOfSuccessText text="" />)).toBe('<span class="degree-of-success-text"></span>');
    });
});
