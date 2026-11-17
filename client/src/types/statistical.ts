// Dữ liệu JSON API trả về (GET /api/statistical).
export interface StatisticalData {
    users: {
        total: number;
        byLoginType: { _id: string; count: number }[];
    };
    products: {
        total: number;
        byCategory: { _id: string; count: number }[];
        topSelling: { _id: string; nameProduct: string; price: number; soldCount: number }[];
    };
    orders: {
        total: number;
        byStatus: { _id: string; count: number }[];
        byPaymentMethod: { _id: string; count: number }[];
    };
    revenue: {
        total: number;
        byMonth: { _id: number; revenue: number }[];
        last7Days: { day: string; revenue: number; count: number }[] | null;
    };
    reviews: {
        total: number;
        averageRating: number;
        bestRatedProducts: {
            _id: string;
            averageRating: number;
            reviewCount: number;
            productDetails: { name: string };
        }[];
    };
}
