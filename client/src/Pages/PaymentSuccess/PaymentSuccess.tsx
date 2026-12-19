import classNames from 'classnames/bind';
import styles from './PaymentSuccess.module.scss';
import { Result, Button, Descriptions, Card, Typography, Space, Tag, Table, Alert, Spin } from 'antd';
import type { TableColumnsType } from 'antd';
import { CheckCircleFilled, ShoppingOutlined, HomeOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { requestGetPaymentSuccess } from '../../config/request';
import type { PaymentSuccessData, PaymentSuccessProduct } from '../../types/order';

const { Title, Text } = Typography;
const cx = classNames.bind(styles);

// State khởi tạo `status`/`paymentMethod` là '' trước khi gọi API, nên nới hai trường này thành string.
type PaymentInfoState = Omit<PaymentSuccessData, 'status' | 'paymentMethod'> & {
    status: string;
    paymentMethod: string;
};

function PaymentSuccess() {
    const navigate = useNavigate();

    const [pageState, setPageState] = useState<'loading' | 'error' | 'ready'>('loading');
    const [paymentInfo, setPaymentInfo] = useState<PaymentInfoState>({
        orderId: '',
        fullName: '',
        phone: '',
        address: '',
        note: '',
        status: '',
        paymentMethod: '',
        products: [],
        totalPrice: 0,
    });

    useEffect(() => {
        document.title = 'Thanh toán thành công';
    }, []);

    const { id } = useParams();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await requestGetPaymentSuccess(id);
                // Thiếu metadata thì giữ null, không để paymentInfo.orderId nổ.
                setPaymentInfo(res?.metadata ?? null);
                setPageState('ready');
            } catch (error) {
                console.error('Error fetching payment data:', error);
                setPageState('error');
            }
        };
        fetchData();
    }, [id]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return 'orange';
            case 'confirmed':
                return 'green';
            case 'shipped':
                return 'blue';
            case 'delivered':
                return 'green';
            case 'cancelled':
                return 'red';
            default:
                return 'default';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'pending':
                return 'Chờ xác nhận';
            case 'confirmed':
                return 'Đã xác nhận';
            case 'shipped':
                return 'Đang giao hàng';
            case 'delivered':
                return 'Đã giao hàng';
            case 'cancelled':
                return 'Đã hủy';
            default:
                return status;
        }
    };

    const getPaymentMethodText = (method: string) => {
        switch (method) {
            case 'COD':
                return 'Thanh toán khi nhận hàng';
            case 'VNPAY':
                return 'Thanh toán qua VNPAY';
            case 'MOMO':
                return 'Thanh toán qua MoMo';
            default:
                return method;
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    const productColumns: TableColumnsType<PaymentSuccessProduct> = [
        {
            title: 'Sản phẩm',
            dataIndex: 'nameProduct',
            key: 'nameProduct',
            render: (text: string, record) => (
                <div className={cx('product-info')}>
                    <img
                        src={`${import.meta.env.VITE_URL_IMAGE_API}${record.image}`}
                        alt={text}
                        className={cx('product-image')}
                    />
                    <span>{text}</span>
                </div>
            ),
        },

        {
            title: 'Giá',
            dataIndex: 'price',
            key: 'price',
            align: 'right',
            render: (price: number) => formatCurrency(price),
        },
        {
            title: 'Số lượng',
            dataIndex: 'quantity',
            key: 'quantity',
            align: 'center',
        },
        {
            title: 'Thành tiền',
            key: 'total',
            align: 'right',
            // Cột không có `dataIndex` nên tham số đầu là cả bản ghi.
            render: (record: PaymentSuccessProduct) => formatCurrency(record.price * record.quantity),
        },
    ];

    if (pageState === 'loading') {
        return (
            <div className={cx('payment-success-container')}>
                <Spin size="large" aria-label="Đang tải đơn hàng" />
            </div>
        );
    }

    if (pageState === 'error') {
        return (
            <div className={cx('payment-success-container')}>
                <div className={cx('success-content')}>
                    <Alert
                        type="error"
                        showIcon
                        message="Không thể tải thông tin đơn hàng."
                        description="Đơn hàng của bạn vẫn được ghi nhận. Vui lòng kiểm tra lại trong mục Đơn hàng của tôi."
                        action={
                            <Button type="link" data-testid="payment-orders" onClick={() => navigate('/orders')}>
                                Xem đơn hàng
                            </Button>
                        }
                    />
                </div>
            </div>
        );
    }

    return (
        <div className={cx('payment-success')}>
            <div className={cx('payment-success-container')}>
                <div className={cx('success-content')}>
                    <Result
                        status="success"
                        icon={<CheckCircleFilled className={cx('success-icon')} />}
                        title={<Title level={2}>Đặt hàng thành công!</Title>}
                        subTitle={
                            <Space direction="vertical">
                                <Text>
                                    Mã đơn hàng: <strong>{paymentInfo.orderId}</strong>
                                </Text>
                                <Text>Cảm ơn bạn đã mua sắm tại cửa hàng của chúng tôi.</Text>
                            </Space>
                        }
                    />

                    <Card className={cx('order-info')} title="Thông tin đơn hàng">
                        <Descriptions bordered layout="horizontal" column={1} styles={{ label: { width: '150px' } }}>
                            <Descriptions.Item label="Người nhận">{paymentInfo.fullName}</Descriptions.Item>
                            <Descriptions.Item label="Số điện thoại">{paymentInfo.phone}</Descriptions.Item>
                            <Descriptions.Item label="Địa chỉ">{paymentInfo.address}</Descriptions.Item>
                            <Descriptions.Item label="Ghi chú">{paymentInfo.note || 'Không có'}</Descriptions.Item>
                            <Descriptions.Item label="Trạng thái đơn hàng">
                                <Tag color={getStatusColor(paymentInfo.status)}>
                                    {getStatusText(paymentInfo.status)}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Phương thức thanh toán">
                                {getPaymentMethodText(paymentInfo.paymentMethod)}
                            </Descriptions.Item>
                        </Descriptions>
                    </Card>

                    <Card className={cx('product-list')} title="Chi tiết sản phẩm">
                        <Table
                            dataSource={paymentInfo.products}
                            columns={productColumns}
                            pagination={false}
                            rowKey="id"
                            className={cx('product-table')}
                        />
                    </Card>

                    <div className={cx('action-buttons')}>
                        <Button
                            type="primary"
                            size="large"
                            icon={<ShoppingOutlined />}
                            data-testid="payment-home"
                            onClick={() => navigate('/')}
                        >
                            Về trang chủ
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default PaymentSuccess;
