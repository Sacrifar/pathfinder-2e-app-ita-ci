/** Thrown by `logoutAndClearLocal` when the final cloud save fails: the logout was cancelled and nothing was cleared. */
export class LogoutCloudSaveError extends Error {
    constructor(cause: unknown, readonly retryable: string[] = [], readonly divergent: string[] = [], readonly inFlight: string[] = []) {
        super('Cloud save failed: logout cancelled, local data untouched', { cause });
        this.name = 'LogoutCloudSaveError';
    }
}

export function isLogoutCloudSaveError(error: unknown): error is LogoutCloudSaveError {
    return error instanceof LogoutCloudSaveError;
}

/**
 * Thrown by `logoutAndClearLocal` when the local save is failing (hasStorageSaveError): wiping the archive would lose the
 * unsaved changes. Nothing was touched; the caller asks the user (export first / leave without saving / cancel) and, on
 * "leave", calls `logoutAndClearLocal({ discardUnsaved: true })`.
 */
export class UnsavedLocalChangesError extends Error {
    constructor() {
        super('Local save is failing: logout cancelled, unsaved changes would be lost');
        this.name = 'UnsavedLocalChangesError';
    }
}

export function isUnsavedLocalChangesError(error: unknown): error is UnsavedLocalChangesError {
    return error instanceof UnsavedLocalChangesError;
}

/** Same warning for a background save and a manual sync. */
export function cloudRejectionMessage(names: string[], t: (key: string) => string): string {
    return t('auth.syncRejected').replace('{names}', () => names.map(name => name?.trim() || t('character.unnamed')).join(', '));
}

/** UI string key to show when a logout attempt rejects (cloud save failure vs. any other failure). */
export function logoutErrorMessageKey(error: unknown): 'auth.logoutCloudSaveFailed' | 'auth.logoutFailed' {
    return isLogoutCloudSaveError(error) ? 'auth.logoutCloudSaveFailed' : 'auth.logoutFailed';
}
