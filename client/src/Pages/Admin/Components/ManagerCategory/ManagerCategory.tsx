import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, Popconfirm, message } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './ManagerCategory.module.scss';
import {
    requestCreateCategory,
    requestDeleteCategory,
    requestGetAllCategory,
    requestUpdateCategory,
} from '../../../../config/request';
import type { Category } from '../../../../types/store';

const cx = classNames.bind(styles);

interface CategoryFormValues {
    name: string;
}

const deleteCategory = async (id: string) => {
    try {
        const res = await requestDeleteCategory(id);
        return res.data;
    } catch (error) {
        // Server trả 409 khi danh mục còn sản phẩm: hiển thị đúng lý do thay vì báo "chưa triển khai"
        const serverMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
        message.error(serverMessage ?? 'Xóa danh mục thất bại');
        throw error;
    }
};

function ManagerCategory() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [form] = Form.useForm<CategoryFormValues>();
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    // Fetch all categories
    const fetchCategories = async () => {
        try {
            setLoading(true);
            const response = await requestGetAllCategory();
            setCategories(response?.metadata ?? []);
        } catch (error) {
            message.error('Không thể tải danh sách danh mục');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    // Handle modal
    const showModal = (category: Category | null = null) => {
        setEditingCategory(category);
        if (category) {
            form.setFieldsValue({ name: category.name });
        } else {
            form.resetFields();
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        form.resetFields();
        setEditingCategory(null);
    };

    // Handle form submission
    const handleSubmit = async (values: CategoryFormValues) => {
        try {
            if (editingCategory) {
                // Update existing category
                const data = {
                    id: editingCategory._id,
                    name: values.name,
                };
                await requestUpdateCategory(data);
                message.success('Cập nhật danh mục thành công');
            } else {
                // Create new category
                await requestCreateCategory(values);
                message.success('Tạo danh mục thành công');
            }
            handleCancel();
            fetchCategories();
        } catch (error: any) {
            // Trước đây chỉ báo lỗi khi tạo mới, nên lỗi cập nhật bị nuốt im lặng.
            message.error(
                error?.response?.data?.message ||
                    (editingCategory ? 'Không thể cập nhật danh mục' : 'Không thể tạo danh mục'),
            );
            console.error(error);
        }
    };

    // Handle category deletion
    const handleDelete = async (id: string) => {
        try {
            await deleteCategory(id);
            message.success('Xóa danh mục thành công');
            fetchCategories();
        } catch (error) {
            console.error(error);
        }
    };

    // Table columns
    const columns: TableColumnsType<Category> = [
        {
            title: 'STT',
            dataIndex: 'index',
            key: 'index',
            render: (_, __, index) => index + 1,
            width: '10%',
        },
        {
            title: 'Tên danh mục',
            dataIndex: 'name',
            key: 'name',
            width: '60%',
        },
        {
            title: 'Thao tác',
            key: 'action',
            width: '30%',
            render: (_, record) => (
                <Space size="middle">
                    <Button type="primary" icon={<EditOutlined />} onClick={() => showModal(record)}>
                        Sửa
                    </Button>
                    <Popconfirm
                        title="Xóa danh mục"
                        description="Bạn có chắc chắn muốn xóa danh mục này? Danh mục còn sản phẩm sẽ không xóa được"
                        onConfirm={() => handleDelete(record._id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Button type="primary" danger icon={<DeleteOutlined />}>
                            Xóa
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div className={cx('wrapper')}>
            <div className={cx('header')}>
                <h2>Quản lý danh mục</h2>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
                    Thêm danh mục
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={categories}
                rowKey="_id"
                loading={loading}
                pagination={{
                    pageSize: 10,
                    showSizeChanger: false,
                }}
            />

            <Modal
                title={editingCategory ? 'Cập nhật danh mục' : 'Thêm danh mục mới'}
                open={isModalVisible}
                onCancel={handleCancel}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        name="name"
                        label="Tên danh mục"
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: 'Vui lòng nhập tên danh mục',
                            },
                        ]}
                    >
                        <Input placeholder="Nhập tên danh mục" />
                    </Form.Item>
                    <Form.Item className={cx('form-buttons')}>
                        <Space>
                            <Button onClick={handleCancel}>Hủy</Button>
                            <Button type="primary" htmlType="submit">
                                {editingCategory ? 'Cập nhật' : 'Thêm mới'}
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}

export default ManagerCategory;
