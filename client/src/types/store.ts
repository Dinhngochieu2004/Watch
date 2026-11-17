import type { Product } from './product';

// Mọi trường tuỳ chọn: state khởi tạo là `{}` trước khi gọi API.
export interface AuthUser {
    _id?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    address?: string;
    avatar?: string;
    typeLogin?: string;
    lastLoginAt?: string;
    createdAt?: string;
    updatedAt?: string;
    isAdmin?: boolean;
    isOnline?: boolean;
}

// Dữ liệu JSON của `GET /api/get-cart` (cartUser.controller.js `getCart`): id và ngày tháng là string.
// cartUser.model.js ghi `require: true` (sai chính tả) nên `quantity` để tuỳ chọn.
export interface CartItem {
    item: { _id: string; productId: string; quantity?: number };
    product: Product;
}

// Theo server/src/models/coupon.model.js.
export interface Coupon {
    _id: string;
    nameCoupon: string;
    discount: number;
    quantity: number;
    startDate: string;
    endDate: string;
    minPrice: number;
    isActive?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface CartData {
    cartItems?: CartItem[];
    totalPrice?: number;
    dataCoupon?: Coupon[];
}

export interface ChatMessage {
    senderId?: string;
    receiverId?: string;
    text?: string;
    [key: string]: unknown;
}

export interface Category {
    _id: string;
    name: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface StoreValue {
    dataUser: AuthUser;
    getAuthUser: () => Promise<void>;
    dataCart: CartData;
    getCart: () => Promise<void>;
    newMessageAdmin: ChatMessage;
    newMessageUser: ChatMessage;
    category: Category[];
}
