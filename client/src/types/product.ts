// Dữ liệu JSON API trả về (theo server/src/models/products.model.js): id và ngày tháng là string.
export interface Product {
    _id: string;
    nameProduct: string;
    modelNumber: string;
    brand: string;
    collection?: string;
    category?: string;
    origin: string;
    gender: string;
    glassMaterial: string;
    movement: string;
    powerReserve?: string;
    warrantyGlobal?: string;
    dialDiameter: number;
    caseThickness?: number;
    bezelMaterial?: string;
    strapMaterial: string;
    faceColor?: string;
    waterResistance: string;
    price: number;
    discount?: number;
    description: string;
    // Nhiều đường dẫn ảnh, ngăn bằng dấu phẩy.
    images: string;
    stock: number;
    soldCount?: number;
    createdAt?: string;
    updatedAt?: string;
}

// Một phần tử của `GET /api/get-all-product` (products.controller.js `getAllProduct`):
// `category` ở đây là tên danh mục, id danh mục nằm ở `categoryId`.
export interface AdminProduct extends Product {
    category: string;
    categoryId: string;
}

// Một đánh giá trong `previewProduct` của `GET /api/get-product-by-id` (products.controller.js `getProductById`).
// previewProduct.model.js ghi `require: true` (sai chính tả) nên các trường lấy từ model để tuỳ chọn.
export interface ProductDetailReview {
    _id: string;
    userId?: string;
    productId?: string;
    content?: string;
    rating?: number;
    // Tên người đánh giá (`user.fullName`).
    user: string;
    createdAt?: string;
    updatedAt?: string;
}

// Dữ liệu JSON của `GET /api/get-product-by-id`.
export interface ProductDetail {
    product: Product;
    relatedProducts: Product[];
    previewProduct: ProductDetailReview[];
}

// Một phần tử của `GET /api/get-preview-product-home` (previewProduct.controller.js `getPreviewProductHome`).
export interface PreviewProduct {
    _id: string;
    userId?: string;
    productId?: string;
    content?: string;
    rating?: number;
    user: { name: string };
    // `name` lấy từ `product.name`, trường không có trong model sản phẩm nên luôn undefined.
    product: { name?: string; image: string };
    createdAt?: string;
    updatedAt?: string;
}
