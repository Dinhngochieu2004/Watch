import classNames from 'classnames/bind';
import styles from './CardBody.module.scss';
import { Link } from 'react-router-dom';
import type { Product } from '../../types/product';

const cx = classNames.bind(styles);
const vnd = new Intl.NumberFormat('vi-VN');

function CardBody({ item }: { item: Product }) {
    return (
        <div className={cx('wrapper')} data-testid="product-card">
            <div className={cx('imageContainer')}>
                {item?.discount > 0 && <span className={cx('discountBadge')}>-{item?.discount}%</span>}
                <Link to={`/product/${item?._id}`} aria-label={item?.nameProduct}>
                    <img
                        src={`${import.meta.env.VITE_URL_IMAGE_API}${item?.images.split(',')[0]}`}
                        alt={item?.nameProduct}
                        loading="lazy"
                    />
                </Link>
            </div>

            <div className={cx('content')}>
                <h3 className={cx('title')}>
                    <Link to={`/product/${item?._id}`}>{item?.nameProduct}</Link>
                </h3>
                <div className={cx('priceContainer')}>
                    <span className={cx('currentPrice')}>
                        {vnd.format(item?.discount ? item?.price - (item?.discount * item?.price) / 100 : item?.price)}đ
                    </span>
                    {item?.discount > 0 && <span className={cx('originalPrice')}>{vnd.format(item?.price)}đ</span>}
                </div>
                <div className={cx('meta')}>
                    {item?.soldCount >= 0 && <p className={cx('soldInfo')}>Đã bán {item?.soldCount}</p>}
                    <p className={cx('soldInfo')}>Kho: {item?.stock}</p>
                </div>
            </div>
        </div>
    );
}

export default CardBody;
