import classNames from 'classnames/bind';
import { Alert, Button, Empty } from 'antd';
import styles from './ProductNew.module.scss';
import CardBody from '../../CardBody/CardBody';
import useFetch from '../../../hooks/useFetch';
import Loading from '../../Loading/Loading';
import type { Product } from '../../../types/product';

const cx = classNames.bind(styles);

function ProductNew() {
    const { data, loading, error, reFetch } = useFetch<Product[]>('/api/get-product-new');

    if (loading) {
        return <Loading />;
    }

    if (error) {
        return (
            <Alert
                type="error"
                showIcon
                message="Không thể tải sản phẩm mới."
                action={
                    <Button type="link" data-testid="product-new-retry" onClick={reFetch}>
                        Thử lại
                    </Button>
                }
            />
        );
    }

    const list = Array.isArray(data) ? data : [];
    if (list.length === 0) {
        return <Empty description="Chưa có sản phẩm mới" />;
    }
    return (
        <div className={cx('wrapper')}>
            <div className={cx('product-list')}>
                {list.map((item) => (
                    <CardBody item={item} key={item._id} />
                ))}
            </div>
        </div>
    );
}

export default ProductNew;
