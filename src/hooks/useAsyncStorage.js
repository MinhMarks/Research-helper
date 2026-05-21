import { useState, useEffect } from 'react';

/**
 * Hook to manage data via Backend API
 * @param {string} key - key to store data under
 * @param {any} initialValue - default value if no data exists
 */
export function useAsyncStorage(key, initialValue) {
    const [storedValue, setStoredValue] = useState(initialValue);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                console.log(`[useAsyncStorage] Loading ${key}...`);
                const res = await fetch(`/api/storage/${key}`, { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    console.log(`[useAsyncStorage] Loaded ${key}:`, data.value ? (Array.isArray(data.value) ? `${data.value.length} items` : 'Offset Object') : 'Check Value');
                    if (data.value !== null && data.value !== undefined) {
                        setStoredValue(data.value);
                    } else {
                        console.log(`[useAsyncStorage] No value for ${key}, using initial.`);
                        setStoredValue(initialValue);
                    }
                } else {
                    console.error(`[useAsyncStorage] Failed to fetch ${key}: ${res.status}`);
                }
            } catch (err) {
                console.error(`Error loading ${key}:`, err);
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, [key]);

    const setValue = (value) => {
        // Save state immediately for UI responsiveness
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);

        // Save to Backend asynchronously
        fetch(`/api/storage/${key}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value: valueToStore })
        }).catch(err => console.error(`Error saving ${key}:`, err));
    };

    return [storedValue, setValue, isLoading];
}
