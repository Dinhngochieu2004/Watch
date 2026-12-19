import classNames from 'classnames/bind';
import styles from './HomePage.module.scss';
import { Hero } from './Hero/Hero';
import ProductNew from './ProductNew/ProductNew';
import ProductByCategory from './ProductByCategory/ProductByCategory';
import Blog from './Blog/Blog';
const cx = classNames.bind(styles);

function HomePage() {
    return (
        <div className={cx('wrapper')}>
            <Hero />

            <div className={cx('inner')}>
                <section className={cx('section')}>
                    <h2 className="section-title">Sản phẩm mới</h2>
                    <ProductNew />
                </section>

                <section className={cx('section')}>
                    <ProductByCategory />
                </section>

                <section className={cx('section')}>
                    <Blog />
                </section>
            </div>
        </div>
    );
}

export default HomePage;
