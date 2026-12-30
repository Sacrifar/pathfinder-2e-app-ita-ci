/**
 * Fix QA giro H (E), nota 2: su mobile il riquadro fluttuante dell'avviso di azione («Livello 16: 35 scelte da fare», fisso in basso, `action-notice.css`) copriva l'ultima riga del dettaglio a
 * tutto schermo. L'ultimo blocco di ogni dettaglio deve poter scorrere sopra il riquadro: il margine in basso dei contenitori dei dettagli (`mobile-character-sheet.css`) è il token
 * `--action-notice-clearance`, definito accanto al riquadro (action-notice.css), non un numero a parte. Il layout vero (375 px) è nel report, «Da ricontrollare nel browser».
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

describe('Dettagli a tutto schermo su mobile: margine sotto il riquadro dell\'avviso', () => {
    const notice = css('action-notice.css');
    const mobile = css('mobile-character-sheet.css');

    it('il riquadro definisce lo spazio che occupa (token) e non ha più un valore a parte', () => {
        expect(notice).toMatch(/--action-notice-clearance:\s*calc\(/);
    });
    it('i tre contenitori dei dettagli (spell-detail-content, detail-modal .modal-content, ultimo .modal-content/.modal-body) lasciano quel margine in basso', () => {
        for (const selector of ['.spell-detail-content', '.detail-modal > .modal-content:last-child', '.modal-content, .modal-body):last-child']) {
            const rule = mobile.split('\n').find(line => line.includes(selector) && /padding-bottom/.test(line));
            expect(rule, selector).toBeTruthy();
            expect(rule, selector).toMatch(/padding-bottom:[^;]*var\(--action-notice-clearance/);
        }
    });

    // Revisione di #188: `.modal-content` e `.modal-body` annidati (dettaglio di una tattica del Commander: `.modal-content.tactic-detail` > `.modal-body` ultimo figlio) sono tutti e due
    // `:last-child`: il margine va solo al più interno, o si applica due volte (~160 px)
    it('caso annidato: la regola dell\'ultimo `.modal-content`/`.modal-body` esclude il contenitore che ha dentro un ultimo figlio dello stesso tipo', () => {
        const rule = mobile.split('\n').find(line => line.includes('.modal-content, .modal-body):last-child') && /padding-bottom/.test(line))!;
        expect(rule).toBeTruthy();
        expect(rule).toContain(':not(:has(> :is(.modal-content, .modal-body):last-child))');
    });
});
