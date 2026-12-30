/**
 * RichTextEditor Component
 * Lightweight rich text editor for campaign notes
 */

import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from './Icon';
import type { IconName } from '../../icons/names';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    maxLength?: number;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
    value,
    onChange,
    placeholder,
    maxLength = 10000,
}) => {
    const { t } = useLanguage();
    const editorRef = useRef<HTMLDivElement>(null);
    const [isPreview, setIsPreview] = useState(false);

    useEffect(() => {
        // Only sync from props when the DOM differs (external change or mode switch).
        // Rewriting innerHTML on every keystroke resets the caret to the start.
        if (editorRef.current && !isPreview && editorRef.current.innerHTML !== value) {
            editorRef.current.innerHTML = value;
        }
    }, [value, isPreview]);

    const execCommand = (command: string, value?: string) => {
        document.execCommand(command, false, value);
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
        editorRef.current?.focus();
    };

    const handleInput = () => {
        if (editorRef.current) {
            const content = editorRef.current.innerHTML;
            if (content.length <= maxLength) {
                onChange(content);
            }
        }
    };

    const insertSection = () => {
        const sectionTitle = prompt(t('notes.sectionTitle') || 'Section Title:');
        if (sectionTitle && editorRef.current) {
            editorRef.current.innerHTML += `
                <div class="notes-section">
                    <h4 class="notes-section-title">${sectionTitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h4>
                    <div class="notes-section-content"></div>
                </div>
            `;
            onChange(editorRef.current.innerHTML);
        }
    };



    const formatButtons: Array<{ type?: 'separator'; cmd?: string; value?: string; icon?: IconName; label?: string }> = [
        { cmd: 'bold', icon: 'format-bold', label: t('notes.fmt.bold') },
        { cmd: 'italic', icon: 'format-italic', label: t('notes.fmt.italic') },
        { cmd: 'underline', icon: 'format-underline', label: t('notes.fmt.underline') },
        { cmd: 'strikeThrough', icon: 'format-strikethrough', label: t('notes.fmt.strikethrough') },
        { type: 'separator' },
        { cmd: 'insertUnorderedList', icon: 'format-list-bulleted', label: t('notes.fmt.bulletList') },
        { cmd: 'insertOrderedList', icon: 'format-list-numbered', label: t('notes.fmt.numberedList') },
        { type: 'separator' },
        { cmd: 'formatBlock', value: '<h3>', icon: 'format-heading', label: t('notes.fmt.heading') },
        { cmd: 'formatBlock', value: '<p>', icon: 'format-paragraph', label: t('notes.fmt.paragraph') },
    ];

    return (
        <div className="rich-text-editor">
            {/* Toolbar */}
            {!isPreview && (
                <div className="rte-toolbar">
                    {formatButtons.map((btn, index) => {
                        if (btn.type === 'separator') {
                            return <div key={index} className="rte-separator" />;
                        }

                        return (
                            <button
                                key={index}
                                className="rte-btn"
                                onClick={() => execCommand(btn.cmd!, btn.value)}
                                title={btn.label}
                                aria-label={btn.label}
                            >
                                {btn.icon && <Icon name={btn.icon} />}
                            </button>
                        );
                    })}
                    <div className="rte-separator" />
                    <button
                        className="rte-btn"
                        onClick={insertSection}
                        title={t('notes.addSection') || 'Add Section'}
                        aria-label={t('notes.addSection') || 'Add Section'}
                    >
                        <Icon name="add-section" />
                    </button>
                </div>
            )}

            {/* Editor/Preview Toggle */}
            <div className="rte-header">
                <div className="rte-mode-toggle">
                    <button
                        className={`mode-toggle-btn ${!isPreview ? 'active' : ''}`}
                        onClick={() => setIsPreview(false)}
                    >
                        {t('notes.edit') || 'Edit'}
                    </button>
                    <button
                        className={`mode-toggle-btn ${isPreview ? 'active' : ''}`}
                        onClick={() => setIsPreview(true)}
                    >
                        {t('notes.preview') || 'Preview'}
                    </button>
                </div>
                {value.length > 0 && (
                    <span className="rte-char-count">
                        {value.length} / {maxLength}
                    </span>
                )}
            </div>

            {/* Content Area */}
            <div className="rte-content-wrapper">
                {!isPreview ? (
                    <div
                        ref={editorRef}
                        contentEditable
                        className="rte-editor"
                        onInput={handleInput}
                        suppressContentEditableWarning
                        data-placeholder={placeholder || t('notes.startTyping') || 'Start typing...'}
                    />
                ) : (
                    <div
                        className="rte-preview"
                        dangerouslySetInnerHTML={{ __html: value }}
                    />
                )}
            </div>
        </div>
    );
};

export default RichTextEditor;
