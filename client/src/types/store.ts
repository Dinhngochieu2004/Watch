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

export interface CartData {
    cartItems?: Record<string, unknown>[];
    totalPrice?: number;
    dataCoupon?: Record<string, unknown>[];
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
