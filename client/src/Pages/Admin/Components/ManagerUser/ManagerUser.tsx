import { useEffect, useState } from 'react';
import classNames from 'classnames/bind';
import styles from './ManagerUser.module.scss';
import { Table, Switch, message, Typography, Space, Button } from 'antd';
import type { TableColumnsType } from 'antd';
import { requestGetAllUser, requestUpdateUserAdmin } from '../../../../config/request';
import type { AuthUser } from '../../../../types/store';

const { Title } = Typography;
const cx = classNames.bind(styles);

function ManagerUser() {
    const [users, setUsers] = useState<AuthUser[]>([]);
    const [loading, setLoading] = useState(false);
    const [pager, setPager] = useState({ page: 1, pageSize: 10, total: 0 });
    const [updateLoading, setUpdateLoading] = useState<Record<string, boolean>>({});

    useEffect(() => {
        document.title = 'Quản lý tài khoản';
        fetchUsers();
    }, []);

    const fetchUsers = async (page = pager.page, pageSize = pager.pageSize) => {
        setLoading(true);
        try {
            const response = await requestGetAllUser(page, pageSize);
            setUsers(response?.metadata?.items ?? []);
            setPager({ page, pageSize, total: response?.metadata?.total ?? 0 });
        } catch (error) {
            message.error('Không thể tải danh sách người dùng');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleAdmin = async (checked: boolean, userId: string) => {
        setUpdateLoading((prev) => ({ ...prev, [userId]: true }));
        try {
            await requestUpdateUserAdmin({ id: userId, isAdminUser: checked ? true : false });
            message.success('Cập nhật quyền thành công');

            fetchUsers();
        } catch (error) {
            const serverMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
            message.error(serverMessage ?? 'Cập nhật quyền thất bại');
            console.error(error);
        } finally {
            setUpdateLoading((prev) => ({ ...prev, [userId]: false }));
        }
    };

    const columns: TableColumnsType<AuthUser> = [
        {
            title: 'Họ tên',
            dataIndex: 'fullName',
            key: 'fullName',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
        },
        {
            title: 'Quyền quản trị',
            key: 'isAdmin',
            render: (_, record) => (
                <Switch
                    checked={record.isAdmin}
                    onChange={(checked) => handleToggleAdmin(checked, record._id)}
                    loading={updateLoading[record._id]}
                    checkedChildren="Admin"
                    unCheckedChildren="User"
                />
            ),
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date) => (date ? new Date(date).toLocaleDateString("vi-VN") : ''),
        },
    ];

    return (
        <div className={cx('manager-user')}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <div className={cx('header')}>
                    <Title level={4}>Quản lý người dùng</Title>
                </div>
                <Table
                    columns={columns}
                    dataSource={users}
                    rowKey="_id"
                    loading={loading}
                    pagination={{
                        current: pager.page,
                        pageSize: pager.pageSize,
                        total: pager.total,
                        showSizeChanger: true,
                        onChange: (page, pageSize) => fetchUsers(page, pageSize),
                        showTotal: (total) => `Tổng cộng ${total} người dùng`,
                    }}
                />
            </Space>
        </div>
    );
}

export default ManagerUser;
