import React, { useState, useEffect } from 'react';
import { Table, Tag, Select, Button, Card, Typography, Space, Modal, Divider, Row, Col, message, Image } from 'antd';
import type { TableColumnsType } from 'antd';
import { requestGetOrderAdmin, requestUpdateOrderStatus } from '../../../../config/request';
import type { AdminOrder, OrderStatus } from '../../../../types/order';
import type { Product } from '../../../../types/product';

const { Title, Text } = Typography;
const { Option } = Select;

// Đơn đã giao/đã hủy là trạng thái cuối, server từ chối mọi thay đổi.
const isFinal = (status: string) => status === 'delivered' || status === 'cancelled';

function ManagerOrder() {
    const [orders, setOrders] = useState<AdminOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [pager, setPager] = useState({ page: 1, pageSize: 10, total: 0 });
    const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
    const [isModalVisible, setIsModalVisible] = useState(false);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async (page = pager.page, pageSize = pager.pageSize) => {
        try {
            setLoading(true);
            const response = await requestGetOrderAdmin(page, pageSize);
            setOrders(response?.metadata?.items ?? []);
            setPager({ page, pageSize, total: response?.metadata?.total ?? 0 });
            setLoading(false);
        } catch (error) {
            console.error('Error fetching orders:', error);
            setLoading(false);
            message.error('Không thể tải danh sách đơn hàng');
        }
    };

    const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
        try {
            const data = {
                idOrder: orderId,
                status: newStatus,
            };
            await requestUpdateOrderStatus(data);

            setOrders(orders.map((order) => (order._id === orderId ? { ...order, status: newStatus } : order)));

            message.success(`Trạng thái đơn hàng đã được thay đổi thành ${translateStatus(newStatus)}`);

            // Nếu đang xem chi tiết đơn hàng này, cập nhật trạng thái
            if (selectedOrder && selectedOrder._id === orderId) {
                setSelectedOrder({ ...selectedOrder, status: newStatus });
            }
        } catch (error) {
            console.error('Error updating order status:', error);
            const serverMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
            message.error(serverMessage ?? 'Không thể cập nhật trạng thái đơn hàng');
        }
    };

    const viewOrderDetails = (order: AdminOrder) => {
        setSelectedOrder(order);
        setIsModalVisible(true);
    };

    const handleModalClose = () => {
        setIsModalVisible(false);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return 'warning';
            case 'confirmed':
                return 'processing';
            case 'shipped':
                return 'purple';
            case 'delivered':
                return 'success';
            case 'cancelled':
                return 'error';
            default:
                return 'default';
        }
    };

    const translateStatus = (status: string) => {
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

    const translatePaymentMethod = (method: string) => {
        switch (method) {
            case 'COD':
                return 'Thanh toán khi nhận hàng';
            case 'VNPAY':
                return 'VNPAY';
            case 'MOMO':
                return 'Ví MOMO';
            default:
                return method;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN');
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    const columns: TableColumnsType<AdminOrder> = [
        {
            title: 'Mã đơn hàng',
            dataIndex: '_id',
            key: '_id',
            render: (id: string) => id.substring(0, 8) + '...',
        },
        {
            title: 'Khách hàng',
            dataIndex: 'fullName',
            key: 'fullName',
        },
        {
            title: 'Ngày đặt',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date: string) => formatDate(date),
        },
        {
            title: 'Tổng tiền',
            dataIndex: 'totalPrice',
            key: 'totalPrice',
            render: (price: number) => formatPrice(price),
        },
        {
            title: 'Phương thức thanh toán',
            dataIndex: 'paymentMethod',
            key: 'paymentMethod',
            render: (method: string) => translatePaymentMethod(method),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => <Tag color={getStatusColor(status)}>{translateStatus(status)}</Tag>,
        },
        {
            title: 'Thao tác',
            key: 'actions',
            render: (_, record) => (
                <Space size="small">
                    <Button type="primary" size="small" onClick={() => viewOrderDetails(record)}>
                        Xem chi tiết
                    </Button>
                    <Select
                        value={record.status}
                        style={{ width: 150 }}
                        size="small"
                        disabled={isFinal(record.status)}
                        onChange={(value) => handleStatusChange(record._id, value)}
                    >
                        <Option value="pending">Chờ xác nhận</Option>
                        <Option value="confirmed">Đã xác nhận</Option>
                        <Option value="shipped">Đang giao hàng</Option>
                        <Option value="delivered">Đã giao hàng</Option>
                        <Option value="cancelled">Đã hủy</Option>
                    </Select>
                </Space>
            ),
        },
    ];

    const orderItemColumns: TableColumnsType<Product> = [
        {
            title: 'Hình ảnh',
            dataIndex: 'images',
            key: 'image',
            render: (images: string) => (
                <Image
                    width={70}
                    height={70}
                    src={`${import.meta.env.VITE_URL_IMAGE_API}${images.split(',')[0]}`}
                    alt="Sản phẩm"
                    style={{ objectFit: 'cover' }}
                    preview={false}
                />
            ),
        },
        {
            title: 'Tên sản phẩm',
            dataIndex: 'nameProduct',
            key: 'nameProduct',
        },
    ];

    return (
        <div style={{ padding: 24 }}>
            <Title level={2}>Quản lý đơn hàng</Title>

            <Card style={{ marginTop: 16 }}>
                <Table
                    columns={columns}
                    dataSource={orders}
                    rowKey="_id"
                    loading={loading}
                    pagination={{
                        current: pager.page,
                        pageSize: pager.pageSize,
                        total: pager.total,
                        showSizeChanger: true,
                        onChange: (page, pageSize) => fetchOrders(page, pageSize),
                    }}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'Không có dữ liệu' }}
                />
            </Card>

            <Modal
                title="Chi tiết đơn hàng"
                open={isModalVisible}
                onCancel={handleModalClose}
                footer={null}
                width={800}
            >
                {selectedOrder && (
                    <div>
                        <Row justify="space-between" align="middle">
                            <Col>
                                <Title level={4}>Đơn hàng #{selectedOrder._id}</Title>
                                <Text>Ngày đặt: {formatDate(selectedOrder.createdAt)}</Text>
                            </Col>
                            <Col>
                                <Tag
                                    color={getStatusColor(selectedOrder.status)}
                                    style={{ padding: '5px 10px', fontSize: '14px' }}
                                >
                                    {translateStatus(selectedOrder.status)}
                                </Tag>
                            </Col>
                        </Row>

                        <Divider />

                        <Title level={5}>Thông tin khách hàng</Title>
                        <Row gutter={[16, 8]}>
                            <Col span={24}>
                                <Text strong>Họ tên:</Text> {selectedOrder.fullName}
                            </Col>
                            <Col span={24}>
                                <Text strong>Số điện thoại:</Text> {selectedOrder.phone}
                            </Col>
                            <Col span={24}>
                                <Text strong>Địa chỉ:</Text> {selectedOrder.address}
                            </Col>
                            {selectedOrder.note && (
                                <Col span={24}>
                                    <Text strong>Ghi chú:</Text> {selectedOrder.note}
                                </Col>
                            )}
                        </Row>

                        <Divider />

                        <Title level={5}>Danh sách sản phẩm</Title>
                        <Table
                            columns={orderItemColumns}
                            dataSource={selectedOrder.products}
                            rowKey="_id"
                            pagination={false}
                            size="small"
                            locale={{ emptyText: 'Không có sản phẩm' }}
                            summary={() => (
                                <Table.Summary fixed>
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={1} align="right">
                                            <Text strong>Tổng cộng:</Text>
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell index={1}>
                                            <Text strong>{formatPrice(selectedOrder.totalPrice)}</Text>
                                        </Table.Summary.Cell>
                                    </Table.Summary.Row>
                                </Table.Summary>
                            )}
                        />

                        <Divider />

                        <Title level={5}>Thông tin thanh toán</Title>
                        <Row gutter={[16, 8]}>
                            <Col span={24}>
                                <Text strong>Phương thức:</Text> {translatePaymentMethod(selectedOrder.paymentMethod)}
                            </Col>
                            <Col span={24}>
                                <Text strong>Tổng tiền:</Text> {formatPrice(selectedOrder.totalPrice)}
                            </Col>
                        </Row>

                        <Divider />

                        <Row justify="space-between" align="middle">
                            <Col>
                                <Text strong>Cập nhật trạng thái:</Text>
                            </Col>
                            <Col>
                                <Select
                                    value={selectedOrder.status}
                                    style={{ width: 200 }}
                                    disabled={isFinal(selectedOrder.status)}
                                    onChange={(value) => handleStatusChange(selectedOrder._id, value)}
                                >
                                    <Option value="pending">Chờ xác nhận</Option>
                                    <Option value="confirmed">Đã xác nhận</Option>
                                    <Option value="shipped">Đang giao hàng</Option>
                                    <Option value="delivered">Đã giao hàng</Option>
                                    <Option value="cancelled">Đã hủy</Option>
                                </Select>
                            </Col>
                        </Row>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default ManagerOrder;
