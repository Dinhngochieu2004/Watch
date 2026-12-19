import classNames from 'classnames/bind';
import styles from './Header.module.scss';

import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Button, Dropdown } from 'antd';
import {
    UserOutlined,
    ShoppingOutlined,
    LogoutOutlined,
    ShoppingCartOutlined,
    SearchOutlined,
} from '@ant-design/icons';

import { requestLogout, requestSearch } from '../../config/request';
import { useStore } from '../../hooks/userStore';
import { useEffect, useState } from 'react';

import useDebounce from '../../hooks/useDebounce';
import type { Product } from '../../types/product';
import { Logo } from '../Logo/Logo';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';

const cx = classNames.bind(styles);
const priceFormat = new Intl.NumberFormat('vi-VN');

function Header() {
    const { dataUser, dataCart, category } = useStore();

    const [idCategory, setIdCategory] = useState('all');

    const [valueSearch, setValueSearch] = useState('');
    const [dataSearch, setDataSearch] = useState<Product[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);

    const debound = useDebounce(valueSearch, 800);

    useEffect(() => {
        // Mỗi lần gõ tạo một lần gọi; cờ này bỏ kết quả của lần gọi đã cũ,
        // trước đây kết quả về muộn ghi đè kết quả của từ khoá mới hơn.
        let cancelled = false;
        const fetchSearch = async () => {
            setSearchLoading(true);
            try {
                const res = await requestSearch(debound);
                if (cancelled) return;
                setDataSearch(res?.metadata ?? []);
            } catch (error) {
                if (cancelled) return;
                console.error('Failed to search products:', error);
                setDataSearch([]);
            } finally {
                if (!cancelled) setSearchLoading(false);
            }
        };
        if (debound === '') return;
        fetchSearch();
        return () => {
            cancelled = true;
        };
    }, [debound]);

    const navigate = useNavigate();

    const items = [
        {
            key: '1',
            label: <Link to="/profile">Thông tin tài khoản</Link>,
            icon: <UserOutlined />,
        },
        {
            key: '2',
            label: <Link to="/orders">Đơn hàng của tôi</Link>,
            icon: <ShoppingOutlined />,
        },
        {
            key: '3',
            label: 'Đăng xuất',
            icon: <LogoutOutlined />,
            danger: true,
            onClick: async () => {
                await requestLogout();
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
                navigate('/');
            },
        },
    ];

    const onNavigate = () => {
        navigate(`/category/${idCategory}`);
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('inner')}>
                <Link to="/" className={cx('brand')} aria-label="LuxTime - về trang chủ" data-testid="header-brand">
                    <Logo collapseOnMobile />
                </Link>

                <div className={cx('search-box')} role="search">
                    <select
                        aria-label="Lọc theo danh mục"
                        data-testid="header-category-select"
                        onChange={(e) => setIdCategory(e.target.value)}
                    >
                        <option value="all">Tất cả sản phẩm</option>
                        {category.map((item) => (
                            <option key={item._id} value={item._id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                    <input
                        type="search"
                        aria-label="Tìm kiếm sản phẩm"
                        data-testid="header-search-input"
                        placeholder="Tìm kiếm đồng hồ"
                        onChange={(e) => setValueSearch(e.target.value)}
                    />
                    {valueSearch && (
                        <div className={cx('search-result-wrapper')}>
                            {searchLoading ? (
                                <div className={cx('search-result-empty')}>Đang tìm...</div>
                            ) : dataSearch.length > 0 ? (
                                <div className={cx('search-result')}>
                                    {dataSearch.map((item) => (
                                        <Link
                                            className={cx('search-result-link')}
                                            to={`/product/${item._id}`}
                                            key={item._id}
                                            data-testid="header-search-result"
                                        >
                                            <div className={cx('search-result-item')}>
                                                <img
                                                    src={`${import.meta.env.VITE_URL_IMAGE_API}${
                                                        item.images.split(',')[0]
                                                    }`}
                                                    alt={item.nameProduct}
                                                />
                                                <div className={cx('search-result-item-info')}>
                                                    <h3>{item.nameProduct}</h3>
                                                    <p>{priceFormat.format(item.price)}đ</p>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className={cx('search-result-empty')}>Không tìm thấy kết quả</div>
                            )}
                        </div>
                    )}
                    <button type="button" aria-label="Tìm kiếm" data-testid="header-search-button" onClick={onNavigate}>
                        <SearchOutlined aria-hidden="true" />
                    </button>
                </div>

                <div className={cx('auth-box')}>
                    <ThemeToggle />
                    {!dataUser._id ? (
                        <>
                            <Link to="/login">
                                <Button data-testid="header-login">Đăng nhập</Button>
                            </Link>
                            <Link to="/register">
                                <Button type="primary" data-testid="header-register">
                                    Đăng ký
                                </Button>
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link to="/cart" data-testid="header-cart">
                                <span className={cx('cart-box')}>
                                    <ShoppingCartOutlined aria-hidden="true" />
                                    <span className={cx('cart-label')}>Giỏ hàng</span> (
                                    {dataCart?.cartItems?.length || 0})
                                </span>
                            </Link>
                            <Dropdown menu={{ items }} placement="bottomRight" arrow trigger={['click']}>
                                <button
                                    type="button"
                                    className={cx('user-avatar')}
                                    aria-label="Menu tài khoản"
                                    data-testid="header-user-menu"
                                >
                                    {dataUser.avatar ? (
                                        <Avatar src={dataUser.avatar} size={40} alt="Ảnh đại diện" />
                                    ) : (
                                        <Avatar size={40} icon={<UserOutlined />} className={cx('avatar-fallback')} />
                                    )}
                                </button>
                            </Dropdown>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Header;
