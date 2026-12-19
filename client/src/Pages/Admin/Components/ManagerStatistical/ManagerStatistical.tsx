import React, { useState, useEffect } from 'react';
import classNames from 'classnames/bind';
import styles from './ManagerStatistical.module.scss';
import { Card, Row, Col, Statistic, Table, Tabs, Spin, Divider, Typography, Badge, Empty, Progress, Rate } from 'antd';
import {
    UserOutlined,
    ShoppingOutlined,
    DollarOutlined,
    ShoppingCartOutlined,
    StarOutlined,
    BarChartOutlined,
    RiseOutlined,
    ArrowUpOutlined,
    PieChartOutlined,
    CalendarOutlined,
} from '@ant-design/icons';
import { Column } from '@ant-design/plots';

import { requestAdmin, requestStatistical } from '../../../../config/request';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../../../hooks/useTheme';
import type { StatisticalData } from '../../../../types/statistical';

const { Title, Text } = Typography;
const cx = classNames.bind(styles);

function ManagerStatistical() {
    const { mode } = useTheme();
    // Biểu đồ vẽ canvas nên không đọc được CSS variable trực tiếp; đọc giá trị token lúc render.
    const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const [statistical, setStatistical] = useState<StatisticalData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        document.title = 'Thống kê';
        const fetchStatistical = async () => {
            try {
                setLoading(true);
                const response = await requestStatistical();
                setStatistical(response?.metadata ?? null);
                setLoading(false);
            } catch (error) {
                console.error('Error fetching statistical data:', error);
                setLoading(false);
            }
        };
        fetchStatistical();
    }, []);

    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                await requestAdmin();
                return;
            } catch (_error) {
                void _error;
                navigate('/');
            }
        };
        fetchData();
    }, []);

    if (loading) {
        return (
            <div className={cx('loading-container')}>
                <Spin size="large" />
                <Text type="secondary">Đang tải dữ liệu thống kê...</Text>
            </div>
        );
    }

    if (!statistical) {
        return <Empty description="Không có dữ liệu thống kê" />;
    }

    // Format revenue data for Line chart
    const _revenueData = statistical.revenue.byMonth.map((item) => ({
        month: `Tháng ${item._id}`,
        revenue: item.revenue,
    }));

    // Top selling products columns
    const topProductColumns = [
        {
            title: 'Tên sản phẩm',
            dataIndex: 'nameProduct',
            key: 'nameProduct',
        },
        {
            title: 'Giá',
            dataIndex: 'price',
            key: 'price',
            render: (price) => `${price.toLocaleString('vi-VN')}đ`,
        },
        {
            title: 'Đã bán',
            dataIndex: 'soldCount',
            key: 'soldCount',
            sorter: (a, b) => a.soldCount - b.soldCount,
        },
    ];

    // Format category data for pie chart
    const _categoryData = statistical.products.byCategory.map((item) => ({
        type: item._id,
        value: item.count,
    }));

    // Format status data for pie chart
    const _orderStatusData = statistical.orders.byStatus.map((item) => ({
        type: formatStatus(item._id),
        value: item.count,
    }));

    // Best rated products
    const bestRatedColumns = [
        {
            title: 'Sản phẩm',
            dataIndex: 'productDetails',
            key: 'name',
            render: (product) => product?.name ?? '—',
        },
        {
            title: 'Đánh giá trung bình',
            dataIndex: 'averageRating',
            key: 'averageRating',
            render: (rating) => (
                <div>
                    <Rate disabled defaultValue={Math.round(rating)} />
                    <Text strong>{rating.toFixed(1)} / 5</Text>
                </div>
            ),
        },
        {
            title: 'Số lượng đánh giá',
            dataIndex: 'reviewCount',
            key: 'reviewCount',
        },
    ];

    // Format payment method data for pie chart
    const _paymentMethodData = statistical.orders.byPaymentMethod.map((item) => ({
        type: formatPaymentMethod(item._id),
        value: item.count,
    }));

    // Ensure we always have 7 days of data
    const ensureSevenDaysData = () => {
        if (!statistical.revenue.last7Days || statistical.revenue.last7Days.length === 0) {
            // If no data, create 7 days with zero revenue
            const today = new Date();
            return Array.from({ length: 7 }, (_, i) => {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                return {
                    day: `${date.getDate()}/${date.getMonth() + 1}`,
                    revenue: 0,
                    count: 0,
                };
            }).reverse();
        }

        // Create a map of existing days
        const existingDaysMap = {};
        statistical.revenue.last7Days.forEach((item) => {
            existingDaysMap[item.day] = item;
        });

        // Get the dates for the last 7 days
        const today = new Date();
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        }).reverse();

        // Create complete dataset with zeros for missing days
        return last7Days.map((day) => {
            return existingDaysMap[day] || { day, revenue: 0, count: 0 };
        });
    };

    const completeRevenueData = ensureSevenDaysData();

    return (
        <div className={cx('wrapper')}>
            <Title level={2} className={cx('dashboard-title')}>
                <BarChartOutlined /> Tổng quan
            </Title>

            {/* Summary Stats Cards */}
            <Row gutter={[16, 16]} className={cx('summary-row')}>
                <Col xs={24} sm={12} md={12} lg={6}>
                    <Card variant="borderless" className={cx('stat-card')}>
                        <Statistic
                            title="Tổng số người dùng"
                            value={statistical.users.total}
                            prefix={<UserOutlined />}
                            valueStyle={{ color: 'var(--color-primary)' }}
                        />
                        <div className={cx('card-footer')}>
                            <Text type="secondary">
                                {statistical.users.byLoginType
                                    .map((type) => `${type.count} qua ${type._id === 'email' ? 'Email' : 'Google'}`)
                                    .join(' | ')}
                            </Text>
                        </div>
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={12} lg={6}>
                    <Card variant="borderless" className={cx('stat-card')}>
                        <Statistic
                            title="Tổng số sản phẩm"
                            value={statistical.products.total}
                            prefix={<ShoppingOutlined />}
                            valueStyle={{ color: 'var(--color-primary)' }}
                        />
                        <div className={cx('card-footer')}>
                            <Text type="secondary">{statistical.products.byCategory.length} danh mục</Text>
                        </div>
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={12} lg={6}>
                    <Card variant="borderless" className={cx('stat-card')}>
                        <Statistic
                            title="Tổng đơn hàng"
                            value={statistical.orders.total}
                            prefix={<ShoppingCartOutlined />}
                            valueStyle={{ color: 'var(--color-primary)' }}
                        />
                        <div className={cx('card-footer')}>
                            <Text type="secondary">
                                {statistical.orders.byStatus.find((s) => s._id === 'delivered')?.count || 0} đã giao
                            </Text>
                        </div>
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={12} lg={6}>
                    <Card variant="borderless" className={cx('stat-card')}>
                        <Statistic
                            title="Tổng doanh thu"
                            value={statistical.revenue.total}
                            prefix={<DollarOutlined />}
                            suffix="đ"
                            valueStyle={{ color: 'var(--color-accent)' }}
                        />
                        <div className={cx('card-footer')}>
                            <Text type="secondary">
                                <ArrowUpOutlined /> Doanh thu thành công
                            </Text>
                        </div>
                    </Card>
                </Col>
            </Row>

            <Tabs defaultActiveKey="1" className={cx('tabs-container')} items={[
{ key: '1', label: (<span>
                            <RiseOutlined /> Doanh thu
                        </span>), children: (<>
                    <Card
                        title={
                            <div>
                                <CalendarOutlined /> Doanh thu 7 ngày gần đây
                            </div>
                        }
                        variant="borderless"
                    >
                        <Column
                            data={completeRevenueData}
                            xField="day"
                            yField="revenue"
                            theme={mode === 'dark' ? 'classicDark' : 'classic'}
                            minColumnWidth={30}
                            maxColumnWidth={60}
                            label={{
                                position: 'outside',
                                style: { fill: cssVar('--color-muted-foreground'), fontSize: 12 },
                                text: (d: { revenue: number }) =>
                                    d.revenue > 0 ? `${(d.revenue / 1000000).toFixed(1)}tr` : '',
                            }}
                            tooltip={{
                                items: [
                                    {
                                        name: 'Doanh thu',
                                        channel: 'y',
                                        valueFormatter: (v: number) =>
                                            v > 0 ? `${v.toLocaleString('vi-VN')}đ` : 'Không có doanh thu',
                                    },
                                ],
                            }}
                            style={{
                                fill: (d: { revenue: number }) => (d.revenue > 0 ? cssVar('--color-accent') : cssVar('--color-border')),
                                radiusTopLeft: 2,
                                radiusTopRight: 2,
                            }}
                            yAxis={{
                                min: 0,
                                tickCount: 5,
                            }}
                        />
                    </Card>
                </>) },
{ key: '2', label: (<span>
                            <ShoppingOutlined /> Sản phẩm
                        </span>), children: (<>
                    <Row gutter={[16, 16]}>
                        <Col xs={24} lg={24}>
                            <Card title="Sản phẩm bán chạy" variant="borderless">
                                <Table
                                    dataSource={statistical.products.topSelling}
                                    columns={topProductColumns}
                                    rowKey="_id"
                                    pagination={false}
                                />
                            </Card>
                        </Col>
                    </Row>
                </>) },
{ key: '4', label: (<span>
                            <StarOutlined /> Đánh giá
                        </span>), children: (<>
                    <Row gutter={[16, 16]}>
                        <Col xs={24} md={8}>
                            <Card variant="borderless">
                                <Statistic
                                    title="Tổng số đánh giá"
                                    value={statistical.reviews.total}
                                    prefix={<StarOutlined />}
                                    valueStyle={{ color: 'var(--color-accent)' }}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} md={8}>
                            <Card variant="borderless">
                                <Statistic
                                    title="Đánh giá trung bình"
                                    value={(statistical.reviews?.averageRating ?? 0).toFixed(1)}
                                    suffix="/5"
                                    prefix={<StarOutlined />}
                                    valueStyle={{ color: 'var(--color-accent)' }}
                                />
                                <Progress
                                    percent={(statistical.reviews.averageRating / 5) * 100}
                                    strokeColor="var(--color-accent)"
                                    showInfo={false}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} md={8}>
                            <Card variant="borderless" className={cx('rating-distribution')}>
                                <Statistic
                                    title="Sản phẩm có đánh giá"
                                    value={statistical.reviews.bestRatedProducts.length}
                                    prefix={<StarOutlined />}
                                    valueStyle={{ color: 'var(--color-accent)' }}
                                />
                            </Card>
                        </Col>
                        <Col xs={24}>
                            <Card title="Sản phẩm được đánh giá cao nhất" variant="borderless">
                                <Table
                                    dataSource={statistical.reviews.bestRatedProducts}
                                    columns={bestRatedColumns}
                                    rowKey="_id"
                                    pagination={false}
                                />
                            </Card>
                        </Col>
                    </Row>
                </>) }
]} />
        </div>
    );
}

// Helper functions
function formatStatus(status) {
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
}

function formatPaymentMethod(method) {
    switch (method) {
        case 'COD':
            return 'Tiền mặt';
        case 'VNPAY':
            return 'VNPay';
        case 'MOMO':
            return 'MoMo';
        default:
            return method;
    }
}

export default ManagerStatistical;
