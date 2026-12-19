import type { Types } from 'mongoose';

export interface IUser {
    deletedAt?: Date | null;
    fullName?: string;
    phone?: string;
    email?: string;
    password?: string;
    isAdmin?: boolean;
    address?: string;
    typeLogin?: 'email' | 'google';
    lastLoginAt?: Date;
    isOnline?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IApiKey {
    userId?: string;
    publicKey?: string;
    privateKey?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IOtp {
    email?: string;
    otp?: string;
    time?: Date;
    type?: 'forgotPassword' | 'verifyAccount';
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IProduct {
    deletedAt?: Date | null;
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
    images: string;
    stock: number;
    soldCount?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface ICategory {
    deletedAt?: Date | null;
    name?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IPreviewProduct {
    userId?: Types.ObjectId;
    productId?: Types.ObjectId;
    content?: string;
    rating?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface ICartItem {
    productId?: Types.ObjectId;
    quantity?: number;
}

export interface ICartUser {
    userId?: string;
    product?: ICartItem[];
    fullName?: string;
    phone?: string;
    address?: string;
    note?: string;
    totalPrice?: number;
    nameCoupon?: string;
    createdAt?: Date;
    updatedAt?: Date;
    lockedTotal?: number;
    lockedAt?: Date;
}

export interface ICoupon {
    deletedAt?: Date | null;
    nameCoupon: string;
    discount: number;
    quantity: number;
    startDate: Date;
    endDate: Date;
    minPrice: number;
}

export interface IPaymentItem {
    productId?: Types.ObjectId;
    quantity?: number;
}

export interface IPayment {
    deletedAt?: Date | null;
    userId?: Types.ObjectId;
    product?: IPaymentItem[];
    fullName?: string;
    phone?: string;
    address?: string;
    note?: string;
    status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
    totalPrice?: number;
    paymentMethod?: 'COD' | 'VNPAY' | 'MOMO';
    nameCoupon?: string;
    couponConsumed?: boolean;
    transactionId?: string;
    isPaid?: boolean;
    paidAt?: Date;
    refundStatus?: 'none' | 'pending' | 'done';
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IBlog {
    deletedAt?: Date | null;
    title?: string;
    content?: string;
    image?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IMessage {
    senderId: Types.ObjectId;
    receiverId: Types.ObjectId;
    conversationId: string;
    text: string;
    isRead?: boolean;
    createdAt?: Date;
}
