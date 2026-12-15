import type { ThemeConfig } from 'antd';

/**
 * Map antd sang design token LuxTime (xem design-system/luxtime/MASTER.md).
 * Giữ hex literal vì antd đọc giá trị lúc chạy, không đọc được CSS variable.
 */
export const antdTheme: ThemeConfig = {
    token: {
        colorPrimary: '#a16207',
        colorLink: '#a16207',
        colorInfo: '#a16207',
        colorError: '#dc2626',
        colorSuccess: '#15803d',
        colorText: '#0c0a09',
        colorTextSecondary: '#57534e',
        // Mặc định của antd là rgba(0,0,0,.45) và rgba(0,0,0,.25): 2.6:1 và 2.0:1, dưới ngưỡng AA.
        colorTextDescription: '#57534e',
        colorTextPlaceholder: '#78716c',
        colorBorder: '#d6d3d1',
        colorBgContainer: '#ffffff',
        colorBgLayout: '#fafaf9',
        borderRadius: 4,
        fontFamily: "'Montserrat', system-ui, sans-serif",
        fontSize: 15,
        controlHeight: 40,
    },
    components: {
        Button: { fontWeight: 500, primaryShadow: 'none' },
        Card: { headerFontSize: 18 },
        Table: { headerBg: '#f5f5f4', headerColor: '#1c1917' },
    },
};
