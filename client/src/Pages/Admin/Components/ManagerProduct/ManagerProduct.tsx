import { useState, useEffect } from 'react';
import { Button, Table, Modal, Form, Input, InputNumber, Select, Space, Popconfirm, Upload, message } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { Editor } from '@tinymce/tinymce-react';
import {
    requestCreateProduct,
    requestDeleteProduct,
    requestGetAllCategory,
    requestGetAllProduct,
    requestUpdateProduct,
    requestUploadImage,
} from '../../../../config/request';
import type { AdminProduct } from '../../../../types/product';
import type { Category } from '../../../../types/store';

// Giá trị form: các trường có `Form.Item` (cùng tên trường model sản phẩm), `category` là id danh mục.
type ProductFormValues = Omit<AdminProduct, '_id' | 'categoryId' | 'images' | 'soldCount' | 'createdAt' | 'updatedAt'>;

// Dữ liệu gửi lên `create-product` / `update-product`.
interface ProductPayload extends ProductFormValues {
    id?: string;
    images: string;
}

function ManagerProduct() {
    const [products, setProducts] = useState<AdminProduct[]>([]);
    const [loading, _setLoading] = useState(false);
    void _setLoading;
    const [modalVisible, setModalVisible] = useState(false);
    const [form] = Form.useForm<ProductFormValues>();
    const [editingId, setEditingId] = useState<string | null>(null);
    const [fileList, setFileList] = useState<UploadFile[]>([]);
    const [editorContent, setEditorContent] = useState('');
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await requestGetAllCategory();
                // Thiếu metadata thì giữ mảng rỗng, không để categories.map nổ.
                setCategories(response?.metadata ?? []);
            } catch (error) {
                console.error('Failed to fetch categories:', error);
                setCategories([]);
            }
        };
        fetchCategories();
    }, []);

    // Fetch all products
    const fetchProducts = async () => {
        try {
            const response = await requestGetAllProduct();
            setProducts(response?.metadata ?? []);
        } catch (error) {
            message.error('Lỗi khi tải dữ liệu sản phẩm');
            console.error(error);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    // Handle form submission
    const handleSubmit = async (values: ProductFormValues) => {
        form.validateFields();
        try {
            let imageUrls: string[] = [];

            // Handle image uploads only if there are new images
            const newImages = fileList.filter((file) => file.originFileObj);
            if (newImages.length > 0) {
                const formData = new FormData();
                newImages.forEach((file) => {
                    formData.append('images', file.originFileObj);
                });
                const resImages = await requestUploadImage(formData);

                // Combine new uploaded images with existing images
                const existingImages = fileList.filter((file) => !file.originFileObj).map((file) => file.url);
                imageUrls = [...existingImages, ...resImages.images];
            } else {
                // Keep existing images if no new uploads
                imageUrls = fileList.map((file) => file.url);
            }

            const formData: ProductPayload = {
                ...values,
                images: imageUrls.join(','),
                description: editorContent,
            };

            if (editingId) {
                // Update existing product
                formData.id = editingId;
                await requestUpdateProduct(formData);
                message.success('Cập nhật sản phẩm thành công');
            } else {
                // Create new product
                // @ts-expect-error
                // TODO(ts): requestCreateProduct khai báo nhận FormData nhưng code gốc gửi object thường
                await requestCreateProduct(formData);
                message.success('Thêm sản phẩm thành công');
            }

            // Reset and refresh
            setModalVisible(false);
            form.resetFields();
            setFileList([]);
            setEditingId(null);
            fetchProducts();
        } catch (error) {
            message.error(error.response?.data?.message || 'Có lỗi xảy ra');
            console.error(error);
        }
    };

    // Delete a product
    const handleDelete = async (id: string) => {
        try {
            await requestDeleteProduct(id);
            message.success('Xóa sản phẩm thành công');
            fetchProducts();
        } catch (error) {
            message.error(error.response?.data?.message || 'Có lỗi xảy ra khi xóa');
            console.error(error);
        }
    };

    // Edit a product
    const handleEdit = (record: AdminProduct) => {
        setEditingId(record._id);
        form.setFieldsValue({ ...record, category: (record as any).categoryId ?? (record as any).category });

        // Set image files
        if (record.images && record.images.length > 0) {
            const imageFiles = record.images.split(',').map((url, index): UploadFile => ({
                uid: `-${index}`,
                name: `image-${index}.jpg`,
                status: 'done',
                url,
            }));
            setFileList(imageFiles);
        }

        setModalVisible(true);
    };

    // Add new product
    const handleAdd = () => {
        setEditingId(null);
        form.resetFields();
        setFileList([]);
        setModalVisible(true);
    };

    // Upload props

    const uploadProps: UploadProps = {
        onRemove: (file) => {
            const index = fileList.indexOf(file);
            const newFileList = fileList.slice();
            newFileList.splice(index, 1);
            setFileList(newFileList);
        },
        beforeUpload: () => {
            return false; // Prevent auto upload
        },
        onChange: (info) => {
            setFileList(info.fileList);
        },
        fileList,
        multiple: true,
    };

    // Table columns
    const columns: TableColumnsType<AdminProduct> = [
        {
            title: 'Tên sản phẩm',
            dataIndex: 'nameProduct',
            key: 'nameProduct',
        },
        {
            title: 'Giá (VND)',
            dataIndex: 'price',
            key: 'price',
            render: (price: number) => new Intl.NumberFormat('vi-VN').format(price),
        },
        {
            title: 'Giảm giá (%)',
            dataIndex: 'discount',
            key: 'discount',
        },
        {
            title: 'Danh mục',
            dataIndex: 'category',
            key: 'category',
            width: 150,
        },
        {
            title: 'Tồn kho',
            dataIndex: 'stock',
            key: 'stock',
        },
        {
            title: 'Hành động',
            key: 'action',
            render: (_, record) => (
                <Space size="middle">
                    <Button type="primary" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
                        Sửa
                    </Button>
                    <Popconfirm
                        title="Bạn có chắc muốn xóa sản phẩm này?"
                        onConfirm={() => handleDelete(record._id)}
                        okText="Có"
                        cancelText="Không"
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
        <div className="manager-product" style={{ padding: '20px' }}>
            <div
                className="header"
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '12px',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '20px',
                }}
            >
                <h1 style={{ fontSize: '20px', fontWeight: '600' }}>Quản lý sản phẩm</h1>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} size="large">
                    Thêm sản phẩm
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={products}
                rowKey="_id"
                loading={loading}
                pagination={{ defaultPageSize: 10, showSizeChanger: true }}
                bordered
            />

            <Modal
                title={editingId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
                width={800}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item name="nameProduct" label="Tên sản phẩm" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name="category"
                        label="Danh mục"
                        rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
                    >
                        <Select>
                            {categories.map((category) => (
                                <Select.Option key={category._id} value={category._id}>{category.name}</Select.Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item name="modelNumber" label="Số hiệu sản phẩm" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>

                    <Form.Item name="brand" label="Thương hiệu" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>

                    <Form.Item name="collection" label="Bộ sưu tập">
                        <Input />
                    </Form.Item>

                    <Form.Item name="origin" label="Xuất xứ" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>

                    <Form.Item name="gender" label="Giới tính" rules={[{ required: true }]}>
                        <Select>
                            <Select.Option value="Nam">Nam</Select.Option>
                            <Select.Option value="Nữ">Nữ</Select.Option>
                            <Select.Option value="Unisex">Unisex</Select.Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="glassMaterial" label="Kính" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>

                    <Form.Item name="movement" label="Loại máy" rules={[{ required: true }]}>
                        <Select>
                            <Select.Option value="Quartz">Quartz</Select.Option>
                            <Select.Option value="Automatic">Automatic</Select.Option>
                            <Select.Option value="Eco-Drive">Eco-Drive</Select.Option>
                            <Select.Option value="Kinetic">Kinetic</Select.Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="powerReserve" label="Trữ cót">
                        <Input placeholder="VD: 40 giờ" />
                    </Form.Item>

                    <Form.Item name="warrantyGlobal" label="Bảo hành quốc tế">
                        <Input />
                    </Form.Item>

                    <Form.Item name="dialDiameter" label="Đường kính mặt số (mm)" rules={[{ required: true }]}>
                        <InputNumber style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="caseThickness" label="Bề dày mặt số (mm)">
                        <InputNumber style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="bezelMaterial" label="Niềng">
                        <Input />
                    </Form.Item>

                    <Form.Item name="strapMaterial" label="Dây đeo" rules={[{ required: true }]}>
                        <Select>
                            <Select.Option value="Thép không gỉ">Thép không gỉ</Select.Option>
                            <Select.Option value="Da">Da</Select.Option>
                            <Select.Option value="Silicon">Silicon</Select.Option>
                            <Select.Option value="Vải">Vải</Select.Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="faceColor" label="Màu mặt số">
                        <Input />
                    </Form.Item>

                    <Form.Item name="waterResistance" label="Chống nước" rules={[{ required: true }]}>
                        <Input placeholder="VD: 5ATM" />
                    </Form.Item>

                    <Form.Item name="price" label="Giá (VND)" rules={[{ required: true }]}>
                        <InputNumber style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="discount" label="Giảm giá (%)">
                        <InputNumber min={0} max={100} style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="stock" label="Tồn kho" rules={[{ required: true }]}>
                        <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả" rules={[{ required: true }]}>
                        <Editor
                            apiKey={import.meta.env.VITE_TINYMCE_API_KEY_PRODUCT}
                            init={{
                                plugins:
                                    'anchor autolink charmap codesample emoticons image link lists media table visualblocks wordcount',
                                toolbar: 'undo redo | bold italic underline | link image media | align numlist bullist',
                            }}
                            value={editorContent}
                            onEditorChange={(content) => {
                                setEditorContent(content);
                                form.setFieldsValue({ description: content });
                            }}
                        />
                    </Form.Item>

                    <Form.Item label="Hình ảnh" required>
                        <Upload listType="picture-card" {...uploadProps}>
                            <div>
                                <UploadOutlined />
                                <div style={{ marginTop: 8 }}>Tải lên</div>
                            </div>
                        </Upload>
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit">
                                {editingId ? 'Cập nhật' : 'Thêm mới'}
                            </Button>
                            <Button onClick={() => setModalVisible(false)}>Hủy</Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}

export default ManagerProduct;
