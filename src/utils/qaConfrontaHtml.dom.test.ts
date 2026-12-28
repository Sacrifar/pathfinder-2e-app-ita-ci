// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { pulisciInPagina, GENERATED_ID, rapporto } from '../../scripts/qa/confronta-html.mjs';

const opz = { tieniStile: false, ignora: [] as string[], generatedSrc: { source: GENERATED_ID.source, flags: GENERATED_ID.flags } };
const cattura = (html: string) => { document.body.innerHTML = html; return pulisciInPagina(['#root', opz])!; };

describe('confronta-html: pulisciInPagina (DOM)', () => {
    it('legge lo stato dei campi dalle proprietà: checked, value, selected, disabled (React non li scrive negli attributi)', () => {
        document.body.innerHTML = '<div id="root"><input type="checkbox" id="c"><input type="text" id="t"><select id="s"><option value="a">A</option><option value="b">B</option></select><textarea id="x"></textarea></div>';
        const c = document.getElementById('c') as HTMLInputElement, t = document.getElementById('t') as HTMLInputElement, s = document.getElementById('s') as HTMLSelectElement;
        const prima = pulisciInPagina(['#root', opz])!.html;
        c.checked = true; t.value = 'ciao'; s.value = 'b'; (document.getElementById('x') as HTMLTextAreaElement).value = 'testo'; t.disabled = true;
        const dopo = pulisciInPagina(['#root', opz])!.html;
        expect(dopo).not.toBe(prima);
        expect(dopo).toContain('{checked=true}');
        expect(dopo).toContain('{value="ciao"}');
        expect(dopo).toContain('{disabled=true}');
        expect(dopo).toMatch(/<option value="b"[^>]*\{selected=true\}/);
        expect(dopo).toContain('{value="testo"}');
        expect(prima).toContain('{checked=false}');
    });
    it('scarta style e id generati', () => {
        const a = cattura('<div id="root"><p style="color:red" id=":r1:">Ciao</p></div>');
        const b = cattura('<div id="root"><p style="display:none" id=":r9:">Ciao</p></div>');
        expect(a.html).toBe(b.html);
    });
    it('rapporto: markup uguale con testo diverso (visibilità) conta come differenza e mostra il testo', () => {
        const x = { html: '<p>', testo: 'Ciao' };
        const r = rapporto([{ nome: 'p', selettore: '.p', a: x, b: { html: '<p>', testo: '' } }], { formato: 'md' });
        expect(r.differenze).toBe(1);
        expect(r.testo).toContain('### testo leggibile');
        expect(r.testo).toContain('- Ciao');
        expect(r.testo).not.toContain('### markup');
    });
});
