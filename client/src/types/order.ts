// Dữ liệu JSON của `GET /api/get-order-user` (payments.controller.js `getOrderUser`): id và ngày tháng là string.
// payments.model.js ghi `require: true` (sai chính tả của `required`) nên các trường lấy từ model để tuỳ chọn.
export interface UserOrderProduct {
    productId: string;
    nameProduct: string;
    price: number;
    quantity?: number;
    // Nhiều đường dẫn ảnh, ngăn bằng dấu phẩy.
    images: string;
}

export interface UserOrder {
    orderId: string;
    createdAt: string;
    fullName?: string;
    phone?: string;
    address?: string;
    note?: string;
    status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
    paymentMethod?: 'COD' | 'VNPAY' | 'MOMO';
    totalPrice?: number;
    products: UserOrderProduct[];
}

// Dữ liệu JSON của `GET /api/get-payment-success` (payments.controller.js `getPaymentSuccess`).
export interface PaymentSuccessProduct {
    id: string;
    nameProduct: string;
    // Giá sau giảm.
    price: number;
    quantity?: number;
    // Ảnh đầu tiên của sản phẩm.
    image: string;
}

export interface PaymentSuccessData extends Omit<UserOrder, 'createdAt' | 'products'> {
    products: PaymentSuccessProduct[];
}
