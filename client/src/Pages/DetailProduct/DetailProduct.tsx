import classNames from 'classnames/bind';
import styles from './DetailProduct.module.scss';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { Rate, Button, InputNumber, Divider, message, List, Avatar, Alert } from 'antd';
import { Comment } from '@ant-design/compatible';
import {
    MinusOutlined,
    PlusOutlined,
    ShoppingCartOutlined,
    UserOutlined,
    SafetyCertificateOutlined,
    CarOutlined,
    SyncOutlined,
} from '@ant-design/icons';
import { useEffect, useState, useRef } from 'react';
import Loading from '../../Components/Loading/Loading';
import CardBody from '../../Components/CardBody/CardBody';
import { requestCreateCart } from '../../config/request';
import { useStore } from '../../hooks/userStore';
import type { PreviewProduct, ProductDetail } from '../../types/product';
import { sanitizeHtml } from '../../utils/sanitizeHtml';
const cx = classNames.bind(styles);

function DetailProduct() {
    const { id } = useParams();
    const [quantity, setQuantity] = useState(1);
    const { data, loading, error, reFetch } = useFetch<ProductDetail>(`/api/get-product-by-id?id=${id}`);
    // TODO(ts): BUG-33 bug có sẵn — đánh giá lấy từ `get-preview-product-home` (chỉ 10 đánh giá đầu) thay vì `previewProduct` của chi tiết sản phẩm, nên đa số sản phẩm hiện "Chưa có đánh giá" (chưa sửa trong đợt migrate)
    const { data: reviewsData, loading: reviewsLoading } = useFetch<PreviewProduct[]>('/api/get-preview-product-home');
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const navigate = useNavigate();

    const { getCart, category } = useStore();

    const product = data?.product;
    // Phản hồi không có relatedProducts thì dùng mảng rỗng, không để .map nổ.
    const relatedProducts = data?.relatedProducts ?? [];
    const reviews = reviewsData?.filter((review) => review.productId === id) || [];
    // `category` của sản phẩm là id chưa populate, nên tra tên trong danh mục của store.
    const categoryName = category.find((c) => c._id === product?.category)?.name ?? 'Sản phẩm';

    const productRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (product) {
            document.title = `${product.nameProduct}`;
            setSelectedImage(`${product.images.split(',')[0]}`);
            productRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [product]);

    const handleQuantityChange = (value: number) => {
        if (value > product?.stock) {
            message.error('Số lượng sản phẩm không đủ');
            return;
        }
        setQuantity(value);
    };

    const handleAddToCart = async () => {
        // Nút vẫn bấm được trong lúc product chưa về, trước đây click lúc đó ném lỗi.
        if (!product?._id) return;
        try {
            await requestCreateCart({
                productId: product._id,
                quantity,
            });
            await getCart();
            message.success(`Đã thêm ${quantity} sản phẩm vào giỏ hàng`);
        } catch (error: any) {
            message.error(error?.response?.data?.message ?? 'Thêm vào giỏ hàng thất bại');
        }
    };

    const handleBuyNow = async () => {
        if (!product?._id) return;
        try {
            await requestCreateCart({
                productId: product._id,
                quantity: 1,
            });
            await getCart();
            navigate('/checkout');
            message.success('Đang chuyển đến trang thanh toán');
        } catch (error: any) {
            message.error(error?.response?.data?.message ?? 'Không thể chuyển đến trang thanh toán');
            return;
        }
    };

    const calculateDiscountedPrice = (price: number, discount: number) => {
        if (!price || !discount) return price;
        return price - (price * discount) / 100;
    };

    const formatPrice = (price: number) => {
        return price ? new Intl.NumberFormat('vi-VN').format(price) + 'đ' : '';
    };

    if (error)
        return (
            <div className={cx('container')}>
                <Alert
                    type="error"
                    showIcon
                    message="Không thể tải sản phẩm."
                    description={error}
                    action={
                        <Button type="link" data-testid="product-retry" onClick={reFetch}>
                            Thử lại
                        </Button>
                    }
                />
            </div>
        );

    return (
        <div className={cx('wrapper')} ref={productRef}>
            {loading ? (
                <Loading />
            ) : (
                <div className={cx('product-detail')}>
                    <div className={cx('container')}>
                        <nav className={cx('breadcrumb')} aria-label="Đường dẫn">
                            <Link to="/">Trang chủ</Link> /{' '}
                            <Link to={`/category/${product?.category}`}>{categoryName}</Link> /{' '}
                            <span aria-current="page">{product?.nameProduct}</span>
                        </nav>
                        <div className={cx('product-layout')}>
                            <div className={cx('product-images')}>
                                <div className={cx('thumbnail-list')}>
                                    {product?.images &&
                                        product.images.split(',').map((image, index) => (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedImage(image)}
                                                key={index}
                                                aria-label={`Xem ảnh ${index + 1}`}
                                                aria-pressed={image === selectedImage}
                                                data-testid="product-thumbnail"
                                                className={cx('thumbnail-item', { active: image === selectedImage })}
                                            >
                                                <img
                                                    src={`${import.meta.env.VITE_URL_IMAGE_API}${image}`}
                                                    alt={`${product.nameProduct} - ảnh ${index + 1}`}
                                                />
                                            </button>
                                        ))}
                                </div>
                                <div className={cx('main-image')}>
                                    {selectedImage && (
                                        <img
                                            src={`${import.meta.env.VITE_URL_IMAGE_API}${selectedImage}`}
                                            alt={product?.nameProduct}
                                        />
                                    )}
                                </div>
                            </div>

                            <div className={cx('product-info')}>
                                <h1 className={cx('product-name')}>{product?.nameProduct}</h1>
                                <div className={cx('product-header')}>
                                    <div className={cx('product-meta')}>
                                        <span>
                                            Thương hiệu: <strong>{product?.brand}</strong>
                                        </span>
                                        <span>Model: {product?.modelNumber}</span>
                                    </div>
                                </div>

                                <div className={cx('product-summary')}>
                                    <div className={cx('product-price')}>
                                        <span className={cx('sale-price')}>
                                            {formatPrice(calculateDiscountedPrice(product?.price, product?.discount))}
                                        </span>
                                        {product?.discount > 0 && (
                                            <span className={cx('original-price')}>{formatPrice(product?.price)}</span>
                                        )}
                                        {product?.discount > 0 && (
                                            <span className={cx('discount-badge')}>-{product.discount}%</span>
                                        )}
                                    </div>
                                    <div className={cx('stock-info')}>
                                        <span className={cx('label')}>Tình trạng:</span>
                                        <span className={cx('stock-status', { 'in-stock': product?.stock > 0 })}>
                                            {product?.stock > 0 ? 'Còn hàng' : 'Hết hàng'} ({product?.stock} sản phẩm)
                                        </span>
                                    </div>
                                </div>

                                <Divider />

                                <div className={cx('product-actions')}>
                                    <div className={cx('quantity-selector')}>
                                        <span className={cx('label')}>Số lượng:</span>
                                        <Button
                                            icon={<MinusOutlined />}
                                            aria-label="Giảm số lượng"
                                            data-testid="quantity-decrease"
                                            onClick={() => handleQuantityChange(Math.max(1, quantity - 1))}
                                            disabled={product?.stock <= 0}
                                        />
                                        <InputNumber
                                            min={1}
                                            max={product?.stock}
                                            value={quantity}
                                            aria-label="Số lượng"
                                            data-testid="quantity-input"
                                            onChange={handleQuantityChange}
                                            disabled={product?.stock <= 0}
                                        />
                                        <Button
                                            icon={<PlusOutlined />}
                                            aria-label="Tăng số lượng"
                                            data-testid="quantity-increase"
                                            onClick={() => handleQuantityChange(Math.min(product?.stock, quantity + 1))}
                                            disabled={product?.stock <= 0}
                                        />
                                    </div>

                                    <div className={cx('action-buttons')}>
                                        <Button
                                            type="primary"
                                            ghost
                                            icon={<ShoppingCartOutlined />}
                                            className={cx('add-to-cart')}
                                            data-testid="add-to-cart"
                                            onClick={handleAddToCart}
                                            disabled={product?.stock <= 0}
                                        >
                                            THÊM VÀO GIỎ
                                        </Button>

                                        <Button
                                            type="primary"
                                            className={cx('buy-now')}
                                            data-testid="buy-now"
                                            onClick={handleBuyNow}
                                            disabled={product?.stock <= 0}
                                        >
                                            MUA NGAY
                                        </Button>
                                    </div>
                                </div>

                                <div className={cx('policy-box')}>
                                    <div className={cx('policy-item')}>
                                        <SafetyCertificateOutlined className={cx('policy-icon')} aria-hidden="true" />
                                        <span>Bảo hành chính hãng 2 năm</span>
                                    </div>
                                    <div className={cx('policy-item')}>
                                        <CarOutlined className={cx('policy-icon')} aria-hidden="true" />
                                        <span>Miễn phí vận chuyển toàn quốc</span>
                                    </div>
                                    <div className={cx('policy-item')}>
                                        <SyncOutlined className={cx('policy-icon')} aria-hidden="true" />
                                        <span>Miễn phí 1 đổi 1 trong 7 ngày</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className={cx('product-specs-layout')}>
                            <div className={cx('product-description')}>
                                <h2>Mô tả sản phẩm</h2>
                                {/* TODO(ts): BUG-19 bug có sẵn — render HTML mô tả sản phẩm không qua sanitize (chưa sửa trong đợt migrate) */}
                                <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(product?.description) }} />
                            </div>
                            <div className={cx('product-specs')}>
                                <h2>Thông tin sản phẩm</h2>
                                <table className={cx('specs-table')}>
                                    <tbody>
                                        <tr>
                                            <td>Thương hiệu</td>
                                            <td>{product?.brand}</td>
                                        </tr>
                                        <tr>
                                            <td>Xuất xứ</td>
                                            <td>{product?.origin}</td>
                                        </tr>
                                        <tr>
                                            <td>Giới tính</td>
                                            <td>{product?.gender}</td>
                                        </tr>
                                        <tr>
                                            <td>Loại máy</td>
                                            <td>{product?.movement}</td>
                                        </tr>
                                        <tr>
                                            <td>Chất liệu kính</td>
                                            <td>{product?.glassMaterial}</td>
                                        </tr>
                                        <tr>
                                            <td>Chất liệu dây</td>
                                            <td>{product?.strapMaterial}</td>
                                        </tr>
                                        <tr>
                                            <td>Đường kính mặt số</td>
                                            <td>{product?.dialDiameter} mm</td>
                                        </tr>
                                        <tr>
                                            <td>Bề dày mặt số</td>
                                            <td>{product?.caseThickness ? `${product.caseThickness} mm` : "Đang cập nhật"}</td>
                                        </tr>
                                        <tr>
                                            <td>Chống nước</td>
                                            <td>{product?.waterResistance}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className={cx('product-reviews')}>
                            <h2>Đánh giá từ khách hàng</h2>
                            {reviewsLoading ? (
                                <Loading />
                            ) : reviews.length > 0 ? (
                                <List
                                    className={cx('review-list')}
                                    itemLayout="horizontal"
                                    dataSource={reviews}
                                    renderItem={(review) => (
                                        <List.Item>
                                            <Comment
                                                author={<span>{review.user?.name ?? 'Ẩn danh'}</span>}
                                                avatar={<Avatar icon={<UserOutlined />} />}
                                                content={
                                                    <div>
                                                        <Rate disabled value={review.rating || 5} />
                                                        <p>{review.content}</p>
                                                        {/* TODO(ts): BUG-32 bug có sẵn — đánh giá không có trường `image` (model và API đều không có), nên khối ảnh đánh giá không bao giờ hiện (chưa sửa trong đợt migrate) */}
                                                        {/* @ts-expect-error */}
                                                        {review.image && (
                                                            <div className={cx('review-image')}>
                                                                {/* TODO(ts): BUG-32 bug có sẵn — đánh giá không có trường `image` (chưa sửa trong đợt migrate) */}
                                                                {/* @ts-expect-error */}
                                                                <img src={review.image} alt="Review" />
                                                            </div>
                                                        )}
                                                    </div>
                                                }
                                                datetime={
                                                    <span>
                                                        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                                                    </span>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            ) : (
                                <div className={cx('no-reviews')}>
                                    <p>Chưa có đánh giá nào cho sản phẩm này.</p>
                                </div>
                            )}
                        </div>

                        <div className={cx('product-related')}>
                            <h2>Sản phẩm liên quan</h2>
                            <div className={cx('product-list')}>
                                {relatedProducts.map((product) => (
                                    <CardBody key={product._id} item={product} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DetailProduct;
