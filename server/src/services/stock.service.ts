import modelProduct from '../models/products.model';
import { BadRequestError } from '../core/error.response';

function assertQuantity(quantity: unknown): asserts quantity is number {
    if (!Number.isInteger(quantity) || (quantity as number) <= 0) {
        throw new BadRequestError('Số lượng phải là số nguyên dương');
    }
}

/**
 * Giữ hàng trong kho. Một lệnh nguyên tử: kiểm tra tồn kho và trừ cùng lúc,
 * nếu tách làm hai bước thì hai request song song đều thấy đủ hàng rồi cùng trừ.
 */
async function reserveStock(productId: string, quantity: number) {
    assertQuantity(quantity);
    const updated = await modelProduct.findOneAndUpdate(
        { _id: productId, deletedAt: null, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true },
    );
    if (!updated) {
        const exists = await modelProduct.exists({ _id: productId, deletedAt: null });
        throw new BadRequestError(exists ? 'Số lượng sản phẩm không đủ' : 'Sản phẩm không tồn tại');
    }
    return updated;
}

/** Trả hàng về kho: xoá khỏi giỏ, hủy đơn, hoặc hoàn tác khi ghi giỏ hàng thất bại. */
async function releaseStock(items: { productId?: unknown; quantity?: number }[]) {
    await Promise.all(
        (items ?? []).map((item) =>
            modelProduct.updateOne({ _id: item.productId as string }, { $inc: { stock: item.quantity ?? 0 } }),
        ),
    );
}

export { assertQuantity, reserveStock, releaseStock };
