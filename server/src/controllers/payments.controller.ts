import { Request, Response, NextFunction } from 'express';
import modelPayments from '../models/payments.model';
import modelCart from '../models/cartUser.model';
import modelProduct from '../models/products.model';
import modelCoupon from '../models/coupon.model';

import { findValidCoupon, applyDiscount, consumeCouponIfApplied } from '../services/coupon.service';
import { cartSubtotal } from '../services/pricing.service';
// Tồn kho bị trừ ngay khi thêm vào giỏ, nên hủy đơn phải trả hàng về kho
import { releaseStock } from '../services/stock.service';

import { BadRequestError } from '../core/error.response';
import { logger } from '../utils/logger';
import { Created, OK } from '../core/success.response';

import type { HydratedDocument } from 'mongoose';
import type { ICartUser } from '../types/models';

import * as crypto from 'crypto';
import axios from 'axios';

import { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } from 'vnpay';

import 'dotenv/config';

// Cổng thanh toán gọi ngược về đây. Cắm cứng localhost thì mọi giao dịch hỏng khi deploy.
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

// Host cổng thanh toán phải đổi được khi deploy. Mặc định vẫn là sandbox/test nên
// môi trường dev không đổi hành vi, nhưng production chỉ cần đặt biến môi trường.
const VNPAY_HOST = process.env.VNPAY_HOST || 'https://sandbox.vnpayment.vn/merchantv2';
const VNPAY_TEST_MODE = process.env.VNPAY_TEST_MODE !== 'false';
const MOMO_CREATE_URL = process.env.MOMO_CREATE_URL || 'https://test-payment.momo.vn/v2/gateway/api/create';

async function caclulateTotalPrice(cart: HydratedDocument<ICartUser>) {
    // Tính lại từ giá sản phẩm hiện tại. cart.totalPrice là số tích luỹ từ lần ghi giỏ
    // cuối, nên đơn sẽ thu theo giá cũ sau khi admin đổi giá hoặc mức giảm giá.
    const subtotal = await cartSubtotal(cart);
    if (cart.nameCoupon) {
        // Chỉ trừ khi mã thật sự còn dùng được cho giỏ này (hạn, số lượt, mức tối thiểu).
        // Mã hỏng thì bỏ qua thay vì làm sập request, và tổng tiền không bao giờ âm.
        const findCoupon = await findValidCoupon(cart.nameCoupon, subtotal);
        if (findCoupon) {
            return applyDiscount(subtotal, findCoupon.discount);
        }
    }
    return subtotal;
}


// Chốt số tiền sẽ gửi sang cổng thanh toán vào chính giỏ hàng, để callback đối chiếu
// đúng số đã tính khi tạo URL thay vì tính lại từ giỏ đã có thể thay đổi.
async function lockCartTotal(cart: HydratedDocument<ICartUser>) {
    const amount = await caclulateTotalPrice(cart);
    cart.lockedTotal = amount;
    cart.lockedAt = new Date();
    await cart.save();
    return amount;
}

class controllerPayments {
    async createPayment(req: Request, res: Response) {
        const { id } = req.user!;
        const { typePayment } = req.body;
        if (!typePayment) {
            throw new BadRequestError('Vui lòng chọn phương thức thanh toán');
        }
        const findCart = await modelCart.findOne({ userId: id });
        if (!findCart) {
            throw new BadRequestError('Không tìm thấy giỏ hàng');
        }
        if (!findCart.fullName || !findCart.phone || !findCart.address) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin');
        }
        if (typePayment === 'COD') {
            const totalPrice = await caclulateTotalPrice(findCart);
            // Trừ lượt trước khi tạo đơn, để đơn ghi lại đúng việc lượt đã bị trừ hay chưa.
            const couponConsumed = await consumeCouponIfApplied(findCart.nameCoupon, await cartSubtotal(findCart));
            const payment = await modelPayments.create({
                userId: id,
                product: findCart.product,
                fullName: findCart.fullName,
                phone: findCart.phone,
                address: findCart.address,
                note: findCart.note,
                totalPrice,
                status: 'pending',
                nameCoupon: findCart.nameCoupon,
                couponConsumed,
                paymentMethod: 'COD',
            });
            await modelCart.findByIdAndDelete(findCart._id);
            new Created({
                message: 'Tạo đơn hàng thành công',
                statusCode: 201,
                metadata: payment,
            }).send(res);
        } else if (typePayment === 'VNPAY') {
            const vnpay = new VNPay({
                // Thông tin cấu hình bắt buộc
                tmnCode: process.env.VNPAY_TMN_CODE as string,
                secureSecret: process.env.VNPAY_SECRET_KEY as string,
                vnpayHost: VNPAY_HOST,
                // Cấu hình tùy chọn
                testMode: VNPAY_TEST_MODE, // Chế độ test
                hashAlgorithm: 'SHA512' as any, // TODO(ts): vnpay đổi sang enum HashAlgorithm; giữ string để không đổi hành vi
                enableLog: true, // Bật/tắt ghi log
                loggerFn: ignoreLogger, // Hàm xử lý log tùy chỉnh
            });

            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const lockedAmount = await lockCartTotal(findCart);
            const resVnpay = vnpay.buildPaymentUrl({
                vnp_Amount: lockedAmount, //
                vnp_IpAddr: '127.0.0.1', //
                vnp_TxnRef: findCart._id as any, // TODO(ts): Mongoose ObjectId, VNPay lib muốn string
                vnp_OrderInfo: findCart._id as any, // TODO(ts): Mongoose ObjectId, VNPay lib muốn string
                vnp_OrderType: ProductCode.Other,
                vnp_ReturnUrl: `${SERVER_URL}/api/check-payment-vnpay`,
                vnp_Locale: VnpLocale.VN, // 'vn' hoặc 'en'
                vnp_CreateDate: dateFormat(new Date()), // tùy chọn, mặc định là hiện tại
                vnp_ExpireDate: dateFormat(tomorrow), // tùy chọn
            });

            new Created({
                message: 'Tạo đơn hàng thành công',
                statusCode: 201,
                metadata: resVnpay,
            }).send(res);
        } else if (typePayment === 'MOMO') {
            var partnerCode = 'MOMO';

            var accessKey = process.env.MOMO_ACCESS_KEY;
            var secretkey = process.env.MOMO_SECRET_KEY;
            var requestId = partnerCode + new Date().getTime();
            var orderId = requestId;
            var orderInfo = `thanh toan ${findCart._id}`; // nội dung giao dịch thanh toán
            var redirectUrl = `${SERVER_URL}/api/check-payment-momo`;
            var ipnUrl = `${SERVER_URL}/api/check-payment-momo`;
            // var ipnUrl = redirectUrl = "https://webhook.site/454e7b77-f177-4ece-8236-ddf1c26ba7f8";
            var amount = await lockCartTotal(findCart);
            var requestType = 'captureWallet';
            var extraData = ''; //pass empty value if your merchant does not have stores

            var rawSignature =
                'accessKey=' +
                accessKey +
                '&amount=' +
                amount +
                '&extraData=' +
                extraData +
                '&ipnUrl=' +
                ipnUrl +
                '&orderId=' +
                orderId +
                '&orderInfo=' +
                orderInfo +
                '&partnerCode=' +
                partnerCode +
                '&redirectUrl=' +
                redirectUrl +
                '&requestId=' +
                requestId +
                '&requestType=' +
                requestType;
            //puts raw signature

            //signature
            var signature = crypto
                .createHmac('sha256', secretkey as string)
                .update(rawSignature)
                .digest('hex');

            //json object send to MoMo endpoint
            const requestBody = JSON.stringify({
                partnerCode: partnerCode,
                accessKey: accessKey,
                requestId: requestId,
                amount: amount,
                orderId: orderId,
                orderInfo: orderInfo,
                redirectUrl: redirectUrl,
                ipnUrl: ipnUrl,
                extraData: extraData,
                requestType: requestType,
                signature: signature,
                lang: 'en',
            });

            const response = await axios.post(MOMO_CREATE_URL, requestBody, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            new Created({ message: 'Thanh toán thành công', metadata: response.data.payUrl }).send(res);
        } else {
            // Thiếu nhánh này thì phương thức lạ làm request treo mãi vì không có response nào được gửi
            throw new BadRequestError('Phương thức thanh toán không hợp lệ');
        }
    }

    async checkPaymentVnpay(req: Request, res: Response) {
        try {
            const vnpay = new VNPay({
                tmnCode: process.env.VNPAY_TMN_CODE as string,
                secureSecret: process.env.VNPAY_SECRET_KEY as string,
                vnpayHost: VNPAY_HOST,
                testMode: VNPAY_TEST_MODE,
                hashAlgorithm: 'SHA512' as any,
                enableLog: false,
                loggerFn: ignoreLogger,
            });
            const verify: any = vnpay.verifyReturnUrl(req.query as any);
            if (!verify.isVerified || !verify.isSuccess) {
                return res.status(400).json({ message: 'Chữ ký VNPay không hợp lệ' });
            }
            const { vnp_OrderInfo, vnp_Amount, vnp_TransactionNo, vnp_TxnRef } = req.query as Record<string, string>;

            // Nhận ra callback lặp lại bằng mã giao dịch, không phải bằng (người dùng + tổng tiền):
            // cách cũ nuốt mất đơn thứ hai khi khách mua lại đúng giỏ hàng cũ.
            const transactionId = `VNPAY-${vnp_TransactionNo || vnp_TxnRef}`;
            const existed = await modelPayments.findOne({ transactionId });
            if (existed) return res.redirect(`${process.env.DOMAIN_URL}/payments/${existed._id}`);

            const findCart = await modelCart.findOne({ _id: vnp_OrderInfo });
            if (!findCart) return res.status(404).json({ message: 'Không tìm thấy giỏ hàng' });
            // Số tiền đã chốt lúc tạo URL. Tính lại từ giỏ ở đây sẽ từ chối một giao dịch
            // đã trả tiền nếu giỏ hoặc giá đổi giữa chừng. Giỏ cũ chưa có lockedTotal thì
            // mới tính lại như trước.
            const expectedAmount = findCart.lockedTotal ?? (await caclulateTotalPrice(findCart));
            // VNPay luôn gửi vnp_Amount = số tiền VND * 100. Chấp nhận thêm số chưa nhân 100 thì
            // khách chỉ cần trả 1/100 giá trị đơn mà vẫn được ghi nhận là đã thanh toán.
            if (Number(vnp_Amount) !== Number(expectedAmount) * 100) {
                return res.status(400).json({ message: 'Sai số tiền thanh toán' });
            }
            const couponConsumed = await consumeCouponIfApplied(findCart.nameCoupon, await cartSubtotal(findCart));
            const newPayment = new modelPayments({
                transactionId,
                fullName: findCart.fullName,
                phone: findCart.phone,
                address: findCart.address,
                product: findCart.product,
                totalPrice: expectedAmount,
                paymentMethod: 'VNPAY',
                userId: findCart.userId,
                status: 'pending',
                nameCoupon: findCart.nameCoupon,
                couponConsumed,
                note: findCart.note,
            });
            try {
                await newPayment.save();
            } catch (saveError) {
                // Hai callback trùng đến cùng lúc: callback sau đụng unique index transactionId.
                // Hoàn lại lượt mã vừa trừ và trả về đơn đã tạo thay vì báo lỗi 500.
                if ((saveError as { code?: number }).code === 11000) {
                    if (couponConsumed) await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: 1 } });
                    const dup = await modelPayments.findOne({ transactionId });
                    if (dup) return res.redirect(`${process.env.DOMAIN_URL}/payments/${dup._id}`);
                }
                throw saveError;
            }
            await findCart.deleteOne();
            return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
        } catch (error) {
            logger.error('VNPay callback failed', error);
            return res.status(500).json({ message: 'Lỗi server' });
        }
    }

    async checkPaymentMomo(req: Request, res: Response, next: NextFunction) {
        const q = req.query as Record<string, string>;
        const { orderInfo, resultCode, signature, amount } = q;
        if (resultCode !== '0') return res.status(400).json({ message: 'Giao dịch MoMo thất bại' });
        const secretkey = process.env.MOMO_SECRET_KEY as string;
        const rawSignature =
            `accessKey=${q.accessKey ?? process.env.MOMO_ACCESS_KEY}` +
            `&amount=${amount}` +
            `&extraData=${q.extraData ?? ''}` +
            `&message=${q.message ?? ''}` +
            `&orderId=${q.orderId ?? ''}` +
            `&orderInfo=${orderInfo ?? ''}` +
            `&orderType=${q.orderType ?? ''}` +
            `&partnerCode=${q.partnerCode ?? ''}` +
            `&payType=${q.payType ?? ''}` +
            `&requestId=${q.requestId ?? ''}` +
            `&responseTime=${q.responseTime ?? ''}` +
            `&resultCode=${resultCode}` +
            `&transId=${q.transId ?? ''}`;
        const expectedSig = crypto.createHmac('sha256', secretkey).update(rawSignature).digest('hex');
        if (!signature || expectedSig !== signature) {
            return res.status(400).json({ message: 'Chữ ký MoMo không hợp lệ' });
        }
        // Nhận ra callback lặp lại bằng mã giao dịch MoMo, xem giải thích ở nhánh VNPay
        const transactionId = `MOMO-${q.transId || q.orderId}`;
        const existed = await modelPayments.findOne({ transactionId });
        if (existed) return res.redirect(`${process.env.DOMAIN_URL}/payments/${existed._id}`);

        const result = orderInfo.split(' ')[2];
        const findCart = await modelCart.findOne({ _id: result });
        if (!findCart) return res.status(404).json({ message: 'Không tìm thấy giỏ hàng' });
        // Xem ghi chú ở callback VNPay: đối chiếu số đã chốt, không tính lại.
        const expectedAmount = findCart.lockedTotal ?? (await caclulateTotalPrice(findCart));
        if (Number(amount) !== Number(expectedAmount)) {
            return res.status(400).json({ message: 'Sai số tiền thanh toán' });
        }
        const couponConsumed = await consumeCouponIfApplied(findCart.nameCoupon, await cartSubtotal(findCart));
        const newPayment = new modelPayments({
            transactionId,
            fullName: findCart.fullName,
            phone: findCart.phone,
            address: findCart.address,
            product: findCart.product,
            totalPrice: expectedAmount,
            nameCoupon: findCart.nameCoupon,
            couponConsumed,
            paymentMethod: 'MOMO',
            userId: findCart.userId,
            note: findCart.note,
            status: 'pending',
        });
        try {
            await newPayment.save();
        } catch (saveError) {
            if ((saveError as { code?: number }).code === 11000) {
                if (couponConsumed) await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: 1 } });
                const dup = await modelPayments.findOne({ transactionId });
                if (dup) return res.redirect(`${process.env.DOMAIN_URL}/payments/${dup._id}`);
            }
            throw saveError;
        }
        await findCart.deleteOne();
        return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
    }

    async getPaymentSuccess(req: Request, res: Response) {
        const { idPayment } = req.query as Record<string, string>;
        const { id } = req.user!;
        const findPayment = await modelPayments.findOne({ _id: idPayment, userId: id, deletedAt: null });
        if (!findPayment) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }

        // Một truy vấn cho cả đơn thay vì một truy vấn mỗi sản phẩm
        const productDocs = await modelProduct.find({
            _id: { $in: findPayment.product.map((item) => item.productId) },
        });
        const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

        const products = findPayment.product
            .map((item) => {
                // Sản phẩm đã bị xoá thì bỏ qua thay vì làm sập cả đơn hàng
                const product = productById.get(item.productId?.toString());
                if (!product) return null;
                const price = product.discount > 0 ? product.price * (1 - product.discount / 100) : product.price;
                return {
                    id: item.productId,
                    nameProduct: product.nameProduct,
                    price: price,
                    quantity: item.quantity,
                    image: product.images.split(',')[0],
                };
            })
            .filter((p: unknown) => p !== null);

        const data = {
            orderId: findPayment._id,
            fullName: findPayment.fullName,
            phone: findPayment.phone,
            address: findPayment.address,
            note: findPayment.note,
            paymentMethod: findPayment.paymentMethod,
            status: findPayment.status,
            products: products,
            totalPrice: findPayment.totalPrice,
        };

        new OK({
            message: 'Lấy thông tin đơn hàng thành công',
            statusCode: 200,
            metadata: data,
        }).send(res);
    }

    async getOrderUser(req: Request, res: Response) {
        try {
            const { id } = req.user!;
            const orders = await modelPayments.find({ userId: id, deletedAt: null }).sort({ createdAt: -1 });

            // Trước đây: một truy vấn cho mỗi sản phẩm của mỗi đơn. Giờ gộp thành một truy vấn.
            const allProductIds = orders.flatMap((order) => order.product.map((item) => item.productId));
            const productDocs = await modelProduct.find({ _id: { $in: allProductIds } });
            const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

            const ordersWithProducts = await Promise.all(
                orders.map(async (order) => {
                    const productsDetails = order.product.map((item) => {
                        const product = productById.get(item.productId?.toString());
                        if (!product) return null;

                        const price =
                            product.discount > 0 ? product.price * (1 - product.discount / 100) : product.price;

                        return {
                            productId: item.productId,
                            nameProduct: product.nameProduct,
                            price: price,
                            quantity: item.quantity,
                            images: product.images,
                        };
                    });

                    return {
                        orderId: order._id,
                        createdAt: (order as any).createdAt, // TODO(ts): timestamps không có trong IPayment; Mongoose sinh runtime
                        fullName: order.fullName,
                        phone: order.phone,
                        address: order.address,
                        note: order.note,
                        status: order.status,
                        paymentMethod: order.paymentMethod,
                        totalPrice: order.totalPrice,
                        products: productsDetails.filter((p) => p !== null),
                    };
                }),
            );

            new OK({
                message: 'Lấy đơn hàng thành công',
                statusCode: 200,
                metadata: ordersWithProducts,
            }).send(res);
        } catch (error) {
            logger.error('Error fetching user orders', error);
            throw new BadRequestError('Có lỗi xảy ra khi lấy đơn hàng');
        }
    }

    async cancelOrder(req: Request, res: Response) {
        const { id } = req.user!;
        const { idOrder } = req.body;
        const findOrder = await modelPayments.findOne({ _id: idOrder, userId: id, deletedAt: null });
        if (!findOrder) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }
        if (findOrder.status === 'delivered' || findOrder.status === 'shipped') {
            throw new BadRequestError('Không thể hủy đơn đã giao/đang giao');
        }

        // Chuyển trạng thái bằng một lệnh nguyên tử: trước đây kiểm tra rồi mới save,
        // nên hai lệnh hủy song song đều qua được kiểm tra và cùng trả hàng về kho
        // cùng hoàn lượt mã, làm tồn kho và lượt mã bị thổi lên gấp đôi.
        const cancelled = await modelPayments.findOneAndUpdate(
            { _id: idOrder, userId: id, status: { $nin: ['cancelled', 'delivered', 'shipped'] } },
            { status: 'cancelled' },
            { new: true },
        );
        if (!cancelled) {
            return new OK({ message: 'Đơn hàng đã hủy trước đó' }).send(res);
        }

        // Chỉ hoàn lượt khi lúc đặt hàng thật sự đã trừ lượt.
        if (cancelled.nameCoupon && cancelled.couponConsumed) {
            await modelCoupon.updateOne({ _id: cancelled.nameCoupon }, { $inc: { quantity: 1 } });
        }
        await releaseStock(cancelled.product);
        new OK({ message: 'Đơn hàng đã được hủy bỏ' }).send(res);
    }

    async getOrderAdmin(req: Request, res: Response) {
        const orders = await modelPayments.find({ deletedAt: null }).sort({ createdAt: -1 });

        // Một truy vấn cho mọi đơn thay vì một truy vấn mỗi đơn (1.000 đơn = 1.001 truy vấn)
        const allProductIds = orders.flatMap((order) => order.product.map((item) => item.productId));
        const productDocs = await modelProduct.find({ _id: { $in: allProductIds } });
        const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

        const data = orders.map((order) => {
            const products = order.product
                .map((item) => productById.get(item.productId?.toString()))
                .filter((p) => p !== undefined);
            return { ...order.toObject(), products };
        });
        new OK({ message: 'Lấy đơn hàng thành công', metadata: data }).send(res);
    }

    async updateOrderStatus(req: Request, res: Response) {
        const { status, idOrder } = req.body;
        const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
        if (!allowed.includes(status)) throw new BadRequestError('Trạng thái không hợp lệ');

        const findOrder = await modelPayments.findOne({ _id: idOrder, deletedAt: null });
        if (!findOrder) throw new BadRequestError('Không tìm thấy đơn hàng');
        const prev = findOrder.status;
        if (prev === status) {
            return new OK({ message: 'Trạng thái không thay đổi' }).send(res);
        }
        if (prev === 'delivered' || prev === 'cancelled') {
            throw new BadRequestError('Đơn đã kết thúc, không thể đổi trạng thái');
        }

        // Cùng lý do như cancelOrder: đổi trạng thái bằng một lệnh nguyên tử, nếu không
        // một lệnh hủy của admin chạy song song với lệnh hủy của khách sẽ trả hàng về kho
        // và hoàn lượt mã hai lần.
        const updated = await modelPayments.findOneAndUpdate(
            { _id: idOrder, status: { $nin: ['delivered', 'cancelled'] } },
            { status },
            { new: true },
        );
        if (!updated) {
            return new OK({ message: 'Đơn đã kết thúc, không thể đổi trạng thái' }).send(res);
        }
        if (status === 'cancelled') {
            // Chỉ hoàn lượt khi lúc đặt hàng thật sự đã trừ lượt.
            if (updated.nameCoupon && updated.couponConsumed) {
                await modelCoupon.updateOne({ _id: updated.nameCoupon }, { $inc: { quantity: 1 } });
            }
            await releaseStock(updated.product);
        }

        if (status === 'delivered') {
            // $inc thay cho đọc-sửa-ghi: hai đơn cùng chứa một sản phẩm được giao
            // cùng lúc thì trước đây một lượt bán bị ghi đè mất.
            await Promise.all(
                updated.product.map((item) =>
                    modelProduct.updateOne({ _id: item.productId }, { $inc: { soldCount: item.quantity } }),
                ),
            );
        }
        new OK({ message: 'Cập nhật trạng thái đơn hàng thành công' }).send(res);
    }
}

export = new controllerPayments();
