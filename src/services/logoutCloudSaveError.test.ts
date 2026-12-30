import { describe, expect, it } from 'vitest';
import { LogoutCloudSaveError, isLogoutCloudSaveError, logoutErrorMessageKey } from './logoutCloudSaveError';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

describe('logoutErrorMessageKey', () => {
    it('a cloud save failure gets the specific message, any other error the generic one', () => {
        const cause = new Error('offline');
        const failure = new LogoutCloudSaveError(cause);
        expect(isLogoutCloudSaveError(failure)).toBe(true);
        expect(failure.cause).toBe(cause);
        expect(logoutErrorMessageKey(failure)).toBe('auth.logoutCloudSaveFailed');
        expect(logoutErrorMessageKey(new Error('network'))).toBe('auth.logoutFailed');
        expect(logoutErrorMessageKey('x')).toBe('auth.logoutFailed');
    });

    it('both messages exist in English and Italian', () => {
        for (const key of ['auth.logoutCloudSaveFailed', 'auth.logoutFailed'] as const) {
            expect(en[key]).toBeTruthy();
            expect(itDict[key]).toBeTruthy();
        }
    });
});
