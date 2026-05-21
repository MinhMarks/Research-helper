
import { useEffect } from 'react';

/**
 * useHotkeys Hook
 * @param {string} key - The key combination to listen for (e.g., 'ctrl+k', 'enter', 'esc')
 * @param {function} callback - The function to execute when the key is pressed
 */
export function useHotkeys(keyCombo, callback) {
    useEffect(() => {
        const handleKeyDown = (event) => {
            const keys = keyCombo.toLowerCase().split('+');
            const mainKey = keys[keys.length - 1];

            const isCtrl = keys.includes('ctrl');
            const isAlt = keys.includes('alt');
            const isShift = keys.includes('shift');
            const isMeta = keys.includes('meta') || keys.includes('cmd');

            // Check modifiers
            if (isCtrl && !event.ctrlKey) return;
            if (isAlt && !event.altKey) return;
            if (isShift && !event.shiftKey) return;
            if (isMeta && !event.metaKey) return;

            // Check main key
            if (event.key.toLowerCase() === mainKey) {
                event.preventDefault();
                callback(event);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [keyCombo, callback]);
}
