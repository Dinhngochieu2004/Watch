import { createContext } from 'react';
import type { ThemeMode } from '../theme/antdTheme';

export interface ThemeContextValue {
    mode: ThemeMode;
    toggleMode: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({ mode: 'light', toggleMode: () => undefined });
