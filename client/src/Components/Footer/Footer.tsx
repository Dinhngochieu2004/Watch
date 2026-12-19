import classNames from 'classnames/bind';
import { Link } from 'react-router-dom';
import styles from './Footer.module.scss';
import { Logo } from '../Logo/Logo';

const cx = classNames.bind(styles);

// Các trang chính sách chưa có; giữ chỗ để bố cục không đổi khi bổ sung.
const policyLinks = [
    'Chính Sách Bán Hàng',
    'Chính Sách Giao Hàng & Thanh Toán',
    'Chính Sách Bảo Hành & Sửa Chữa',
    'Chính Sách Đổi Trả',
    'Hướng Dẫn Mua Hàng',
    'Chính Sách Đại Lý',
];

function Footer() {
    return (
        <div className={cx('wrapper')}>
            <div className={cx('inner')}>
                <div className={cx('column')}>
                    <Link to="/" aria-label="LuxTime - về trang chủ" className={cx('brand')}>
                        <Logo />
                    </Link>
                    <p className={cx('description')}>
                        LuxTime là thương hiệu chuyên cung cấp đồng hồ chính hãng đến từ Thụy Sỹ, Nhật Bản và các thương
                        hiệu uy tín toàn cầu. Cam kết 100% hàng thật – bảo hành toàn quốc.
                    </p>
                </div>

                <div className={cx('column')}>
                    <h3 className={cx('title')}>Chính sách</h3>
                    <ul className={cx('service-list')}>
                        {policyLinks.map((label) => (
                            <li key={label}>
                                <Link to="/" data-testid="footer-policy-link">
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className={cx('column')}>
                    <h3 className={cx('title')}>Liên hệ</h3>
                    <div className={cx('contact-info')}>
                        <div className={cx('location')}>
                            <p className={cx('location-title')}>
                                <strong>TP. Hồ Chí Minh</strong>
                            </p>
                            <p>123 Lê Lợi, Quận 1, TP. HCM</p>
                            <p className={cx('hotline')}>Hotline: 0909 999 888</p>
                        </div>

                        <div className={cx('location')}>
                            <p className={cx('location-title')}>
                                <strong>Hà Nội</strong>
                            </p>
                            <p>456 Kim Mã, Ba Đình, Hà Nội</p>
                            <p className={cx('hotline')}>Hotline: 0988 123 456</p>
                        </div>

                        <div className={cx('phone-email')}>
                            <p>0933 456 789 (Zalo/Hotline)</p>
                            <p>support@luxtime.vn</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className={cx('bottom')}>
                <p>Công Ty TNHH Đồng Hồ LuxTime - MST: 0312345678 - Ngân hàng Vietcombank CN Sài Gòn</p>
            </div>
        </div>
    );
}

export default Footer;
