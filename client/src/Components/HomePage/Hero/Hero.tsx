import { Link } from 'react-router-dom';
import { Button } from 'antd';
import { CarOutlined, SafetyCertificateOutlined, SyncOutlined } from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './Hero.module.scss';

const cx = classNames.bind(styles);

const highlights = [
    { icon: <SafetyCertificateOutlined />, text: '100% chính hãng, bảo hành dài hạn' },
    { icon: <CarOutlined />, text: 'Miễn phí giao hàng toàn quốc' },
    { icon: <SyncOutlined />, text: 'Đổi trả trong 7 ngày' },
];

/** Banner đầu trang: thay carousel ảnh hotlink bằng nội dung dựng từ token, đổi theo chế độ sáng/tối. */
export function Hero() {
    return (
        <section className={cx('hero')} aria-labelledby="hero-title">
            <div className={cx('inner')}>
                <div className={cx('copy')}>
                    <p className={cx('eyebrow')}>Đồng hồ chính hãng Thụy Sỹ, Nhật Bản</p>
                    <h1 id="hero-title" className={cx('title')}>
                        Thời gian đáng giá, chọn đúng chiếc đồng hồ của bạn
                    </h1>
                    <p className={cx('subtitle')}>
                        Bộ sưu tập tuyển chọn từ các thương hiệu uy tín, giá minh bạch, giao nhanh và bảo hành tận
                        tâm.
                    </p>
                    <div className={cx('actions')}>
                        <Link to="/category/all">
                            <Button type="primary" size="large" data-testid="hero-shop">
                                Khám phá sản phẩm
                            </Button>
                        </Link>
                        <Link to="/blogs">
                            <Button size="large" data-testid="hero-blogs">
                                Đọc tin tức
                            </Button>
                        </Link>
                    </div>
                </div>
                <svg className={cx('art')} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
                    <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="4" />
                    <circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
                    <path
                        d="M100 18v16M100 166v16M18 100h16M166 100h16"
                        stroke="currentColor"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <path d="M100 100V54" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                    <path d="M100 100l30 18" className={cx('art-hand')} strokeWidth="6" strokeLinecap="round" />
                    <circle cx="100" cy="100" r="7" className={cx('art-pin')} />
                </svg>
            </div>
            <ul className={cx('highlights')}>
                {highlights.map((item) => (
                    <li key={item.text}>
                        <span className={cx('highlight-icon')} aria-hidden="true">
                            {item.icon}
                        </span>
                        {item.text}
                    </li>
                ))}
            </ul>
        </section>
    );
}
