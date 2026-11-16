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
