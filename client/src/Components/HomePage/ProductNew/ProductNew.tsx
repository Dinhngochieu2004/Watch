import classNames from 'classnames/bind';
import styles from './ProductNew.module.scss';
import CardBody from '../../CardBody/CardBody';
import useFetch from '../../../hooks/useFetch';
import Loading from '../../Loading/Loading';
import type { Product } from '../../../types/product';

const cx = classNames.bind(styles);

function ProductNew() {
    const { data, loading, error } = useFetch<Product[]>('/api/get-product-new');

    if (loading) {
        return (
            <div>
                <Loading />
            </div>
        );
    }

    if (error) {
        return <div>Error: {error}</div>;
    }

    const list = Array.isArray(data) ? data : [];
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
