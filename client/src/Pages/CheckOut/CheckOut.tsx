import React, { useEffect, useRef, useState } from 'react';
import { Form, Input, Button, Radio, Row, Col, Typography, Space, Divider, AutoComplete, message } from 'antd';
import {
    HomeOutlined,
    PhoneOutlined,
    UserOutlined,
    DollarOutlined,
    GiftOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import Footer from '../../Components/Footer/Footer';
import Header from '../../Components/Header/Header';
import styles from './CheckOut.module.scss';
import classNames from 'classnames/bind';
import { useStore } from '../../hooks/userStore';

import axios from 'axios';
import useDebounce from '../../hooks/useDebounce';
import { requestCreatePayment, requestUpdateInfoCart } from '../../config/request';
import { useNavigate } from 'react-router-dom';
import type { Coupon } from '../../types/store';

const { Title, Text } = Typography;

const cx = classNames.bind(styles);

// Giá trị form thanh toán (theo `name` của các Form.Item).
interface CheckOutValues {
    fullName: string;
    phone: string;
    address: string;
    notes?: string;
    nameCoupon?: string;
    payment_method: string;
}

// Một gợi ý trong `predictions` của Goong Place AutoComplete; chỉ khai báo trường trang dùng.
interface GoongPrediction {
    description: string;
}

function CheckOut() {
    const [form] = Form.useForm<CheckOutValues>();
    const [addressOptions, setAddressOptions] = useState<GoongPrediction[]>([]);
    const [paymentMethod, setPaymentMethod] = useState('COD');
    const [loading, setLoading] = useState(false);
    const addressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const addressRequestIdRef = useRef(0);
    const [address, setAddress] = useState('');
    const [coupon, setCoupon] = useState<Partial<Coupon>>({});

    const debounce = useDebounce(address, 500);

    useEffect(() => {
        if (debounce) {
            onAddressSearch(debounce);
        }
    }, [debounce]);

    useEffect(() => {
        document.title = 'Thanh Toán';
    }, []);

    const { dataCart, getCart } = useStore();

    // Mock order data (would normally come from cart or context)
    const orderItems = dataCart?.cartItems?.map((item) => ({
        id: item.product._id,
        nameProduct: item.product.nameProduct,
        price: item?.product.discount
            ? item?.product.price - (item?.product.discount * item?.product.price) / 100
            : item?.product.price,
        quantity: item.item.quantity,
        image: item?.product.images.split(',')[0],
    }));

    const onAddressSearch = (value: string) => {
        if (!value || value.length < 3) {
            setAddressOptions([]);
            return;
        }

        // Gõ tiếp thì huỷ lần tra cứu trước, và chỉ nhận kết quả của lần gọi mới nhất:
        // trước đây kết quả về muộn ghi đè gợi ý của từ khoá mới hơn, và lỗi mạng
        // thì không ai bắt.
        if (addressTimerRef.current) clearTimeout(addressTimerRef.current);
        const requestId = ++addressRequestIdRef.current;
        addressTimerRef.current = setTimeout(async () => {
            try {
                const response = await axios.get('https://rsapi.goong.io/Place/AutoComplete', {
                    params: {
                        input: value,
                        api_key: import.meta.env.VITE_GOONG_API_KEY,
                    },
                });
                if (requestId !== addressRequestIdRef.current) return;
                setAddressOptions(response.data?.predictions ?? []);
            } catch (error) {
                if (requestId !== addressRequestIdRef.current) return;
                console.error('Failed to fetch address suggestions:', error);
                setAddressOptions([]);
            }
        }, 300);
    };

    const navigate = useNavigate();

    const onFinish = async (values: CheckOutValues) => {
        if (loading) return;
        const data = {
            fullName: values.fullName,
            phone: values.phone,
            address: values.address,
            note: values.notes,
            // Không gửi totalPrice: server luôn tính lại tổng tiền từ giỏ của chính nó.
            typePayment: paymentMethod,
            nameCoupon: values.nameCoupon,
        };

        setLoading(true);
        try {
            await requestUpdateInfoCart(data);
            const res = await requestCreatePayment(data);
            if (paymentMethod === 'COD') {
                if (!res?.metadata?._id) throw new Error('Phản hồi tạo đơn không hợp lệ');
                navigate(`/payments/${res.metadata._id}`);
                await getCart();
                return;
            }
            // VNPAY và MOMO trả về URL của cổng thanh toán.
            if (!res?.metadata) throw new Error('Không nhận được liên kết thanh toán');
            window.open(res.metadata, '_blank');
        } catch (error: any) {
            message.error(error?.response?.data?.message ?? error?.message ?? 'Đặt hàng thất bại');
        } finally {
            setLoading(false);
        }
    };

    // Payment method icons
    const paymentIcons = {
        COD: <DollarOutlined style={{ fontSize: '24px', color: 'var(--color-secondary)' }} />,
        VNPAY: (
            <img
                style={{ width: '24px', height: '24px' }}
                src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Icon-VNPAY-QR.png"
                alt="VNPAY"
                height="24"
            />
        ),
        MOMO: <WalletOutlined style={{ fontSize: '24px', color: 'var(--color-accent)' }} />,
    };

    return (
        <div className={cx('checkout-page')}>
            <header>
                <Header />
            </header>

            <main className={cx('checkout-container')}>
                <Title level={2} className={cx('checkout-title')}>
                    Thanh Toán
                </Title>

                <Form
                    form={form}
                    name="checkout"
                    layout="vertical"
                    onFinish={onFinish}
                    initialValues={{ payment_method: 'COD' }}
                    scrollToFirstError
                >
                    <Row gutter={[32, 24]}>
                        {/* Left Column - Customer Information */}
                        <Col xs={24} lg={14}>
                            <div className={cx('info-section')}>
                                <Title level={3} className={cx('section-title')}>
                                    Thông tin giao hàng
                                </Title>
                                <Form.Item
                                    name="fullName"
                                    label="Họ và tên"
                                    rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}
                                >
                                    <Input prefix={<UserOutlined />} placeholder="Nhập họ và tên" size="large" />
                                </Form.Item>

                                <Form.Item
                                    name="phone"
                                    label="Số điện thoại"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập số điện thoại!' },
                                        { pattern: /^[0-9]{10}$/, message: 'Số điện thoại không hợp lệ!' },
                                    ]}
                                >
                                    <Input prefix={<PhoneOutlined />} placeholder="Nhập số điện thoại" size="large" />
                                </Form.Item>

                                <Form.Item
                                    name="address"
                                    label="Địa chỉ"
                                    rules={[{ required: true, message: 'Vui lòng nhập địa chỉ!' }]}
                                >
                                    <AutoComplete
                                        options={addressOptions.map((item) => ({
                                            value: item.description,
                                        }))}
                                        style={{ width: '100%' }}
                                        onChange={(value) => setAddress(value)}
                                    >
                                        {/* Với input tuỳ biến, size và placeholder phải đặt trên Input,
                                            đặt trên AutoComplete thì antd cảnh báo và prefix đè lên chữ. */}
                                        <Input
                                            prefix={<HomeOutlined />}
                                            size="large"
                                            placeholder="Nhập địa chỉ của bạn"
                                        />
                                    </AutoComplete>
                                </Form.Item>

                                <Form.Item name="notes" label="Ghi chú">
                                    <Input.TextArea
                                        rows={4}
                                        placeholder="Ghi chú về đơn hàng, ví dụ: thời gian hay chỉ dẫn địa điểm giao hàng chi tiết hơn."
                                    />
                                </Form.Item>
                            </div>
                        </Col>

                        {/* Right Column - Order Summary & Payment */}
                        <Col xs={24} lg={10}>
                            <div className={cx('order-section')}>
                                <Title level={3} className={cx('section-title')}>
                                    Đơn hàng của bạn
                                </Title>
                                <div className={cx('order-items')}>
                                    {orderItems?.map((item) => (
                                        <div key={item.id} className={cx('order-item')}>
                                            <div className={cx('item-info')}>
                                                <img
                                                    className={cx('item-image')}
                                                    src={`${import.meta.env.VITE_URL_IMAGE_API}${item.image}`}
                                                    alt={item.nameProduct}
                                                />
                                                <div className={cx('item-details')}>
                                                    <Text strong className={cx('item-name')}>
                                                        {item.nameProduct}
                                                    </Text>
                                                    <Text type="secondary">x {item.quantity}</Text>
                                                </div>
                                            </div>
                                            <Text className={cx('item-price')}>
                                                {item.price?.toLocaleString('vi-VN')}₫
                                            </Text>
                                        </div>
                                    ))}
                                </div>

                                <Divider />

                                <Form.Item label="Mã giảm giá có thể dùng" name="nameCoupon">
                                    <div className={cx('coupon-list')}>
                                        {dataCart.dataCoupon?.map((item) => (
                                            <button
                                                key={item._id}
                                                className={cx('coupon-item')}
                                                type="button"
                                                value={item._id}
                                                onClick={() => {
                                                    form.setFieldValue('nameCoupon', item._id);
                                                    setCoupon(item);
                                                }}
                                            >
                                                <GiftOutlined style={{ marginRight: '8px' }} />
                                                Giảm {item.discount.toLocaleString('vi-VN')} VNĐ
                                            </button>
                                        ))}
                                    </div>
                                </Form.Item>

                                <Divider />

                                <div className={cx('order-summary')}>
                                    <div className={cx('summary-row', 'total')}>
                                        <Text strong>Tổng cộng</Text>

                                        {coupon?.discount ? (
                                            <Text>Giảm giá {coupon.discount.toLocaleString('vi-VN')} VNĐ</Text>
                                        ) : (
                                            <Text>Không áp dụng mã giảm giá</Text>
                                        )}

                                        <Text strong className={cx('total-price')}>
                                            {dataCart?.totalPrice
                                                ? (dataCart.totalPrice - (coupon?.discount || 0)).toLocaleString(
                                                      'vi-VN',
                                                  ) + ' VNĐ'
                                                : '0 VNĐ'}
                                        </Text>
                                    </div>
                                </div>

                                <Divider />

                                <div className={cx('payment-section')}>
                                    <Title level={4} className={cx('section-title')}>
                                        Phương thức thanh toán
                                    </Title>
                                    <Form.Item
                                        name="payment_method"
                                        rules={[{ required: true, message: 'Vui lòng chọn phương thức thanh toán!' }]}
                                    >
                                        <Radio.Group
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className={cx('payment-group')}
                                        >
                                            <Space direction="vertical" style={{ width: '100%' }}>
                                                <Radio value="COD" className={cx('payment-option')}>
                                                    <div className={cx('payment-content')}>
                                                        {paymentIcons.COD}
                                                        <span className={cx('payment-label')}>
                                                            Thanh toán khi nhận hàng (COD)
                                                        </span>
                                                    </div>
                                                </Radio>
                                                <Radio value="VNPAY" className={cx('payment-option')}>
                                                    <div className={cx('payment-content')}>
                                                        {paymentIcons.VNPAY}
                                                        <span className={cx('payment-label')}>
                                                            Thanh toán qua VNPAY
                                                        </span>
                                                    </div>
                                                </Radio>
                                                <Radio value="MOMO" className={cx('payment-option')}>
                                                    <div className={cx('payment-content')}>
                                                        {paymentIcons.MOMO}
                                                        <span className={cx('payment-label')}>
                                                            Thanh toán qua Ví MoMo
                                                        </span>
                                                    </div>
                                                </Radio>
                                            </Space>
                                        </Radio.Group>
                                    </Form.Item>
                                </div>

                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    size="large"
                                    block
                                    loading={loading}
                                    className={cx('submit-button')}
                                >
                                    Đặt hàng
                                </Button>
                            </div>
                        </Col>
                    </Row>
                </Form>
            </main>

            <footer>
                <Footer />
            </footer>
        </div>
    );
}

export default CheckOut;
