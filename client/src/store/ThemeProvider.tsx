import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { buildAntdTheme } from '../theme/antdTheme';
import type { ThemeMode } from '../theme/antdTheme';
import { ThemeContext } from './ThemeContext';

// Chỉ lưu preference giao diện (không phải business state).
const STORAGE_KEY = 'theme';

function readInitialMode(): ThemeMode {
    let saved: string | null = null;
    try {
        saved = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
        console.warn('Không đọc được preference giao diện:', error);
    }
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Gán thuộc tính trước khi dựng token để getComputedStyle thấy đúng bộ biến.
function applyMode(mode: ThemeMode) {
    document.documentElement.dataset.theme = mode;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [mode, setMode] = useState<ThemeMode>(() => {
        const initial = readInitialMode();
        applyMode(initial);
        return initial;
    });

    const toggleMode = useCallback(() => {
        setMode((prev) => {
            const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
            applyMode(next);
            try {
                localStorage.setItem(STORAGE_KEY, next);
            } catch (error) {
                console.warn('Không lưu được preference giao diện:', error);
            }
            return next;
        });
    }, []);

    const antdConfig = useMemo(() => buildAntdTheme(mode), [mode]);
    const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);

    return (
        <ThemeContext.Provider value={value}>
            <ConfigProvider theme={antdConfig} locale={viVN}>
                {children}
            </ConfigProvider>
        </ThemeContext.Provider>
    );
}
