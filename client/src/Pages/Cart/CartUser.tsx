import classNames from 'classnames/bind';
import styles from './CartUser.module.scss';

import { Button, Empty, message } from 'antd';
import { ArrowLeftOutlined, CheckCircleFilled, CloseOutlined, MinusOutlined, PlusOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useStore } from '../../hooks/userStore';
import { requestDeleteProductCart, requestUpdateProductCart } from '../../config/request';
import { useEffect } from 'react';
import type { CartItem } from '../../types/store';

const cx = classNames.bind(styles);
const vnd = new Intl.NumberFormat('vi-VN');

const reassurances = [
    'Không rủi ro. Đặt hàng trước, thanh toán sau tại nhà (COD).',
    'Giao hàng trong vòng 3 ngày. Vui lòng đợi nhân viên xác nhận lịch giao trước khi chuyển khoản.',
    'Miễn phí vận chuyển toàn quốc.',
    'Bảo hành chính hãng 2 năm, miễn phí 1 đổi 1 trong 7 ngày.',
];

function CartUser() {
    const { dataCart, getCart } = useStore();

    useEffect(() => {
        document.title = 'Giỏ hàng';
    }, []);

    // Tồn kho do server quyết (reserveStock kiểm và trừ trong một lệnh nguyên tử),
    // nên ở đây chỉ hiện lỗi server trả về thay vì tự kiểm lại trên client —
    // kiểm trên client vẫn hở khi hai tab cùng tăng số lượng.
    const runCartAction = async (action: () => Promise<unknown>, fallbackMessage: string) => {
        try {
            await action();
        } catch (error: any) {
            message.error(error?.response?.data?.message ?? fallbackMessage);
        } finally {
            await getCart();
        }
    };

    const handleDeleteProductCart = async (productId: string) => {
        await runCartAction(() => requestDeleteProductCart({ productId }), 'Xoá sản phẩm thất bại');
    };

    const onIncreaseQuantity = async (product: CartItem['item'], productId: string) => {
        await runCartAction(
            () => requestUpdateProductCart({ productId, quantity: product.quantity + 1 }),
            'Cập nhật số lượng thất bại',
        );
    };

    const onDecreaseQuantity = async (product: CartItem['item'], productId: string) => {
        if (product.quantity === 1) return;
        await runCartAction(
            () => requestUpdateProductCart({ productId, quantity: product.quantity - 1 }),
            'Cập nhật số lượng thất bại',
        );
    };

    const unitPrice = (product: CartItem['product']) =>
        product?.discount ? product?.price - (product?.discount * product?.price) / 100 : product?.price;

    return (
        <div className={cx('wrapper')}>
            <div className={cx('container')}>
                <h1 className="section-title">Giỏ hàng của bạn</h1>
                {dataCart?.cartItems?.length > 0 ? (
                    <div className={cx('cart-content')}>
                        <div className={cx('cart-items')}>
                            <div className={cx('cart-items-count')}>
                                Có <span>{dataCart?.cartItems?.length}</span> sản phẩm trong giỏ hàng
                            </div>
                            {dataCart?.cartItems?.map((item) => (
                                <div key={item.product._id} className={cx('cart-item')} data-testid="cart-item">
                                    <div className={cx('item-image')}>
                                        <img
                                            src={`${import.meta.env.VITE_URL_IMAGE_API}${
                                                item.product.images.split(',')[0]
                                            }`}
                                            alt={item.product.nameProduct}
                                        />
                                    </div>
                                    <div className={cx('item-details')}>
                                        <h2 className={cx('item-name')}>{item.product.nameProduct}</h2>
                                        <div className={cx('item-meta')}>
                                            <p>
                                                Thương hiệu: <strong>{item.product.brand}</strong>
                                            </p>
                                            <p>
                                                Mã sản phẩm: <strong>{item.product.modelNumber}</strong>
                                            </p>
                                        </div>
                                        <div className={cx('item-price')}>
                                            <span className={cx('current-price')}>
                                                {vnd.format(unitPrice(item?.product))}đ
                                            </span>
                                            {item?.product?.discount > 0 && (
                                                <span className={cx('original-price')}>
                                                    {vnd.format(item?.product?.price)}đ
                                                </span>
                                            )}
                                        </div>
                                        <div className={cx('item-quantity')}>
                                            <Button
                                                icon={<MinusOutlined />}
                                                aria-label="Giảm số lượng"
                                                data-testid="cart-decrease"
                                                disabled={item.item.quantity <= 1}
                                                onClick={() => onDecreaseQuantity(item.item, item.product._id)}
                                            />
                                            <input
                                                type="text"
                                                value={item.item.quantity}
                                                aria-label={`Số lượng ${item.product.nameProduct}`}
                                                readOnly
                                            />
                                            <Button
                                                icon={<PlusOutlined />}
                                                aria-label="Tăng số lượng"
                                                data-testid="cart-increase"
                                                onClick={() => onIncreaseQuantity(item.item, item.product._id)}
                                            />
                                        </div>
                                    </div>
                                    <div className={cx('item-actions')}>
                                        <Button
                                            type="text"
                                            danger
                                            icon={<CloseOutlined />}
                                            aria-label={`Xoá ${item.product.nameProduct} khỏi giỏ hàng`}
                                            data-testid="cart-remove"
                                            onClick={() => handleDeleteProductCart(item.product._id)}
                                        />
                                        <div className={cx('item-total')}>{vnd.format(unitPrice(item?.product))}đ</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <aside className={cx('order-summary')} aria-label="Thông tin đơn hàng">
                            <h2 className={cx('summary-title')}>Thông tin đơn hàng</h2>
                            <div className={cx('summary-divider')}></div>

                            <div className={cx('summary-row')}>
                                <span>Tổng tiền:</span>
                                <span className={cx('total-price')}>{vnd.format(dataCart?.totalPrice ?? 0)}đ</span>
                            </div>
                            <Link to="/checkout">
                                <Button type="primary" size="large" block data-testid="cart-checkout">
                                    THANH TOÁN
                                </Button>
                            </Link>

                            <Link to="/" className={cx('continue-shopping')}>
                                <ArrowLeftOutlined aria-hidden="true" /> Tiếp tục mua hàng
                            </Link>

                            <ul className={cx('shipping-info')}>
                                {reassurances.map((text) => (
                                    <li key={text} className={cx('info-item')}>
                                        <CheckCircleFilled className={cx('check-icon')} aria-hidden="true" />
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        </aside>
                    </div>
                ) : (
                    <div className={cx('empty-cart')}>
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Giỏ hàng của bạn đang trống">
                            <Link to="/">
                                <Button type="primary" data-testid="cart-continue">
                                    Tiếp tục mua sắm
                                </Button>
                            </Link>
                        </Empty>
                    </div>
                )}
            </div>
        </div>
    );
}

export default CartUser;
