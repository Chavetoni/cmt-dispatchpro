import { useState, useEffect } from 'react';

/**
 * Debounce a value by a specified delay.
 * Useful for search inputs to prevent excessive updates while typing.
 *
 * @param value - The value to debounce
 * @param delay - The delay in milliseconds (default: 150ms)
 * @returns The debounced value
 *
 * @example
 * ```tsx
 * const [query, setQuery] = useState('');
 * const debouncedQuery = useDebounce(query, 150);
 *
 * useEffect(() => {
 *   // This runs only after user stops typing for 150ms
 *   performSearch(debouncedQuery);
 * }, [debouncedQuery]);
 * ```
 */
export function useDebounce<T>(value: T, delay: number = 150): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
