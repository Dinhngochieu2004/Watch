import modelProduct from '../models/products.model';
import type { ICartItem } from '../types/models';

/** Thành tiền của một dòng giỏ hàng, sau giảm giá theo phần trăm của sản phẩm. */
function calculateItemPrice(price: number, quantity: number, discount: number) {
    if (discount) {
        return Number(price * quantity - (price * quantity * discount) / 100);
    } else {
        return Number(price * quantity);
    }
}

/**
 * Tổng tiền hàng tính lại từ giá sản phẩm hiện tại.
 * `cart.totalPrice` chỉ là số tích luỹ từ lần ghi giỏ cuối, nên khi admin đổi giá
 * hoặc đổi mức giảm giá thì nó không còn đúng. Thanh toán phải dùng giá hiện tại.
 * Sản phẩm đã bị xoá thì bỏ qua dòng đó thay vì làm hỏng cả đơn.
 */
async function cartSubtotal(cart: { product?: ICartItem[] } | null) {
    const items: ICartItem[] = cart?.product ?? [];
    if (items.length === 0) return 0;
    const products = await modelProduct.find({ _id: { $in: items.map((item) => item.productId) } });
    const byId = new Map(products.map((p) => [p._id.toString(), p]));
    return items.reduce((total, item) => {
        const product = byId.get(item.productId?.toString());
        if (!product) return total;
        return total + calculateItemPrice(product.price as number, item.quantity, product.discount as number);
    }, 0);
}

export { calculateItemPrice, cartSubtotal };
