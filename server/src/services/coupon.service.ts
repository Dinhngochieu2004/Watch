import modelCoupon from '../models/coupon.model';

/**
 * Điều kiện một mã giảm giá được phép dùng cho giỏ hàng có tổng tiền `totalPrice`.
 * Một chỗ duy nhất, để giỏ hàng và thanh toán không áp dụng hai quy tắc khác nhau.
 */
function validCouponFilter(totalPrice: number) {
    const now = new Date();
    return {
        deletedAt: null,
        startDate: { $lte: now },
        endDate: { $gte: now },
        quantity: { $gt: 0 },
        minPrice: { $lte: totalPrice },
    };
}

/** Danh sách mã dùng được cho giỏ hàng này. */
async function findValidCoupons(totalPrice: number) {
    return modelCoupon.find(validCouponFilter(totalPrice));
}

/** Một mã cụ thể, chỉ trả về nếu thật sự dùng được cho giỏ hàng này. */
async function findValidCoupon(couponId: string, totalPrice: number) {
    if (!couponId) return null;
    return modelCoupon.findOne({ _id: couponId, ...validCouponFilter(totalPrice) });
}

/** Tổng tiền sau giảm giá, không bao giờ âm. */
function applyDiscount(totalPrice: number, discount: number) {
    return Math.max(0, totalPrice - discount);
}

/**
 * Trừ một lượt dùng của mã, chỉ khi mã thật sự áp dụng được cho giỏ hàng này.
 * Trước đây lượt dùng bị trừ cả khi mã đã hết hạn, hết lượt hoặc chưa đủ điều kiện,
 * nên tổng tiền không giảm mà mã vẫn mất lượt, và quantity có thể xuống âm.
 * Bộ lọc `quantity: { $gt: 0 }` nằm trong chính lệnh update nên hai đơn đồng thời
 * không thể cùng trừ lượt cuối cùng.
 * @returns true nếu đã trừ được một lượt.
 */
async function consumeCouponIfApplied(couponId: string | null | undefined, totalPrice: number) {
    if (!couponId) return false;
    const coupon = await findValidCoupon(couponId, totalPrice);
    if (!coupon) return false;
    const result = await modelCoupon.updateOne(
        { _id: couponId, ...validCouponFilter(totalPrice) },
        { $inc: { quantity: -1 } }
    );
    return result.modifiedCount === 1;
}

export { findValidCoupons, findValidCoupon, applyDiscount, consumeCouponIfApplied };
