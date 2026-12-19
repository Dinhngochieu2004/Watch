import modelCart from '../models/cartUser.model';
import { releaseStock } from './stock.service';
import { logger } from '../utils/logger';

// Kho bị trừ ngay khi thêm vào giỏ, nên giỏ bỏ dở phải hết hạn để trả hàng về kho.
const CART_TTL_MS = Number(process.env.CART_TTL_MINUTES || 120) * 60 * 1000;
// URL VNPay sống 24 giờ: giỏ đã chốt tiền chưa được xoá trong thời gian đó, nếu không
// khách trả tiền xong thì callback không còn giỏ để tạo đơn.
const PAYMENT_GRACE_MS = 24 * 60 * 60 * 1000;

/** Xoá giỏ bỏ dở và trả hàng về kho. Mỗi giỏ bị xoá bằng một lệnh nguyên tử nên chạy song song không trả kho hai lần. */
async function expireStaleCarts(now = new Date()) {
    let expired = 0;
    for (;;) {
        const cart = await modelCart.findOneAndDelete({
            updatedAt: { $lt: new Date(now.getTime() - CART_TTL_MS) },
            $or: [{ lockedAt: null }, { lockedAt: { $lt: new Date(now.getTime() - PAYMENT_GRACE_MS) } }],
        });
        if (!cart) break;
        await releaseStock(cart.product ?? []);
        expired++;
    }
    if (expired > 0) logger.info(`Released stock from ${expired} abandoned cart(s)`);
    return expired;
}

function startCartExpiry(intervalMs = 5 * 60 * 1000) {
    const run = () => expireStaleCarts().catch((error) => logger.error('Cart expiry failed', error));
    void run();
    setInterval(run, intervalMs).unref();
}

export { expireStaleCarts, startCartExpiry };
