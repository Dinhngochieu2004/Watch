// Dữ liệu JSON API trả về (theo server/src/models/blog.model.js): id và ngày tháng là string.
export interface Blog {
    _id: string;
    title?: string;
    content?: string;
    image?: string;
    createdAt?: string;
    updatedAt?: string;
}
