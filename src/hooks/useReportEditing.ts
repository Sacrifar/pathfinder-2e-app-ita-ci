import { useEffect } from 'react';

/**
 * Tells the Custom Pack modal when a tab editor has a form open (so the modal can hide its tab strip and export/import
 * footer and give the form the whole dialog). Resets to false when the editor unmounts (tab change, modal closed).
 */
export function useReportEditing(editing: boolean, onEditingChange?: (editing: boolean) => void): void {
    useEffect(() => {
        onEditingChange?.(editing);
        return () => onEditingChange?.(false);
    }, [editing, onEditingChange]);
}
