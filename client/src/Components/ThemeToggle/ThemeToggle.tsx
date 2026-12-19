import { Button, Tooltip } from 'antd';
import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { useTheme } from '../../hooks/useTheme';

export function ThemeToggle() {
    const { mode, toggleMode } = useTheme();
    const label = mode === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';

    return (
        <Tooltip title={label}>
            <Button
                type="text"
                shape="circle"
                aria-label={label}
                aria-pressed={mode === 'dark'}
                data-testid="theme-toggle"
                icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
                onClick={toggleMode}
            />
        </Tooltip>
    );
}
