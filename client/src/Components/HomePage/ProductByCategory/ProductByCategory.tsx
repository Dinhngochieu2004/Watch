import { useState, useEffect } from 'react';
import { Alert, Button, Empty } from 'antd';

import { useStore } from '../../../hooks/userStore';
import useFetch from '../../../hooks/useFetch';
import CardBody from '../../CardBody/CardBody';
import Loading from '../../Loading/Loading';
import type { Product } from '../../../types/product';

function ProductByCategory() {
    const { category } = useStore();

    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

    useEffect(() => {
        setSelectedCategory(category[0]?._id);
    }, [category]);

    const url = `/api/get-product-by-category?category=${selectedCategory}`;
    const { data, loading, error, reFetch } = useFetch<Product[]>(url);

    useEffect(() => {
        setFilteredProducts(Array.isArray(data) ? data : []);
    }, [data]);

    return (
        <div>
            <h2 className="section-title">Khám phá sản phẩm theo danh mục</h2>

            <div className="flex flex-wrap justify-center gap-2 mb-8" role="group" aria-label="Danh mục sản phẩm">
                {category.map((cat) => (
                    <Button
                        key={cat._id}
                        type={selectedCategory === cat._id ? 'primary' : 'default'}
                        size="large"
                        className="font-semibold"
                        aria-pressed={selectedCategory === cat._id}
                        data-testid="home-category-tab"
                        onClick={() => setSelectedCategory(cat._id)}
                    >
                        {cat.name}
                    </Button>
                ))}
            </div>

            {loading ? (
                <Loading />
            ) : error ? (
                <Alert
                    type="error"
                    showIcon
                    message="Không thể tải sản phẩm theo danh mục."
                    action={
                        <Button type="link" data-testid="home-category-retry" onClick={reFetch}>
                            Thử lại
                        </Button>
                    }
                />
            ) : filteredProducts.length === 0 ? (
                <Empty description="Chưa có sản phẩm trong danh mục này" />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {filteredProducts.map((product) => (
                        <CardBody key={product._id} item={product} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default ProductByCategory;
