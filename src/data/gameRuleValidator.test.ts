import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { validateGameRules, getValidationSummary } from './gameRuleValidator';

describe('gameRuleValidator', () => {
    it('si importa senza side-effect e restituisce un risultato coerente', () => {
        const result = validateGameRules();
        const summary = getValidationSummary(result);
        expect(summary.total).toBe(result.errors.length + result.warnings.length + result.info.length);
        expect(summary.passed).toBe(result.errors.length === 0);
        if (process.env.GRV_DUMP) {
            writeFileSync(process.env.GRV_DUMP, JSON.stringify(result, null, 2));
        }
    });
});
