import classNames from 'classnames/bind';
import styles from './Logo.module.scss';

const cx = classNames.bind(styles);

interface LogoProps {
    /** Ẩn chữ, chỉ giữ biểu tượng (dùng ở chỗ hẹp). */
    iconOnly?: boolean;
    /** Chỉ hiện biểu tượng dưới 576px (breakpoint sm của antd). */
    collapseOnMobile?: boolean;
    size?: number;
}

/** Logo LuxTime: mặt đồng hồ + chữ. Dùng currentColor/token nên tự đổi theo chế độ sáng/tối. */
export function Logo({ iconOnly = false, collapseOnMobile = false, size = 36 }: LogoProps) {
    return (
        <span className={cx('logo', { collapse: collapseOnMobile })} data-testid="brand-logo">
            <svg
                className={cx('mark')}
                width={size}
                height={size}
                viewBox="0 0 48 48"
                role="img"
                aria-label="Biểu tượng LuxTime"
            >
                <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="24" cy="24" r="16.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
                <path d="M24 9v4M24 35v4M9 24h4M35 24h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M24 24V15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <path d="M24 24l7 4" className={cx('hand')} strokeWidth="3" strokeLinecap="round" />
                <circle cx="24" cy="24" r="2.2" className={cx('pin')} />
            </svg>
            {!iconOnly && (
                <span className={cx('word')}>
                    Lux<span className={cx('word-accent')}>Time</span>
                </span>
            )}
        </span>
    );
}
