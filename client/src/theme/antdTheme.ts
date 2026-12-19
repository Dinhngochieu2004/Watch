import { theme as antdThemeApi } from 'antd';
import type { ThemeConfig } from 'antd';

export type ThemeMode = 'light' | 'dark';

const cssVar = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * Dựng ThemeConfig của antd từ các biến CSS trong App.css (nguồn token duy nhất).
 * antd đọc giá trị lúc chạy và không đọc được CSS variable, nên phải đọc lại ở đây.
 * Gọi sau khi data-theme đã được gán lên <html>.
 */
export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
    const accent = cssVar('--color-accent');
    const card = cssVar('--color-card');
    const muted = cssVar('--color-muted');
    return {
        algorithm: mode === 'dark' ? antdThemeApi.darkAlgorithm : antdThemeApi.defaultAlgorithm,
        token: {
            colorPrimary: accent,
            colorLink: accent,
            colorInfo: accent,
            colorError: cssVar('--color-destructive'),
            colorSuccess: cssVar('--color-success'),
            colorText: cssVar('--color-foreground'),
            colorTextSecondary: cssVar('--color-muted-foreground'),
            // Mặc định của antd (rgba .45/.25) dưới ngưỡng AA; ép về token đạt AA.
            colorTextDescription: cssVar('--color-muted-foreground'),
            colorTextPlaceholder: cssVar('--color-placeholder'),
            colorBorder: cssVar('--color-border-strong'),
            colorBorderSecondary: cssVar('--color-border'),
            // Chữ trên nền đặc (nút primary, Tag có màu, Ribbon): trắng ở sáng, tối đậm ở chế độ tối.
            colorTextLightSolid: cssVar('--color-on-accent'),
            colorBgContainer: card,
            colorBgElevated: card,
            colorBgLayout: cssVar('--color-background'),
            borderRadius: 8,
            fontFamily: cssVar('--font-body'),
            fontSize: 15,
            controlHeight: 40,
        },
        components: {
            Button: { fontWeight: 500, primaryShadow: 'none' },
            Card: { headerFontSize: 18 },
            Table: { headerBg: muted, headerColor: cssVar('--color-primary') },
            // colorTextLightSolid bị đặt tối ở chế độ tối nên mục menu "dark" mặc định thành chữ tối trên nền tối
            // (tương phản ~1.2). Ghi đè bằng token của theme để đạt AA ở cả hai chế độ.
            Layout: { siderBg: card, lightSiderBg: card },
            Menu: {
                darkItemBg: card,
                darkSubMenuItemBg: card,
                darkItemColor: cssVar('--color-muted-foreground'),
                darkItemHoverColor: cssVar('--color-foreground'),
                darkItemSelectedColor: cssVar('--color-foreground'),
                darkItemSelectedBg: muted,
            },
        },
    };
}
