import { Request, Response, NextFunction } from 'express';
import modelPayments from '../models/payments.model';
import modelCart from '../models/cartUser.model';
import modelProduct from '../models/products.model';
import modelCoupon from '../models/coupon.model';

import { findValidCoupon, applyDiscount } from '../services/coupon.service';
// Tồn kho bị trừ ngay khi thêm vào giỏ, nên hủy đơn phải trả hàng về kho
import { releaseStock } from '../services/stock.service';

import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

import querystring from 'querystring';

import * as crypto from 'crypto';
import axios from 'axios';

import { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } from 'vnpay';

import 'dotenv/config';

// Cổng thanh toán gọi ngược về đây. Cắm cứng localhost thì mọi giao dịch hỏng khi deploy.
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

async function caclulateTotalPrice(cart: any) {
    if (cart.nameCoupon) {
        // Chỉ trừ khi mã thật sự còn dùng được cho giỏ này (hạn, số lượt, mức tối thiểu).
        // Mã hỏng thì bỏ qua thay vì làm sập request, và tổng tiền không bao giờ âm.
        const findCoupon = await findValidCoupon(cart.nameCoupon, cart.totalPrice);
        if (findCoupon) {
            return applyDiscount(cart.totalPrice, findCoupon.discount);
        }
    }
    return cart.totalPrice;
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
            const payment = await modelPayments.create({
                userId: id,
                product: findCart.product,
                fullName: findCart.fullName,
                phone: findCart.phone,
                address: findCart.address,
                note: findCart.note,
                totalPrice: await caclulateTotalPrice(findCart),
                status: 'pending',
                nameCoupon: findCart.nameCoupon,
                paymentMethod: 'COD',
            });
            if (findCart.nameCoupon) {
                await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: -1 } });
            }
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
                vnpayHost: 'https://sandbox.vnpayment.vn/merchantv2',
                // Cấu hình tùy chọn
                testMode: true, // Chế độ test
                hashAlgorithm: 'SHA512' as any, // TODO(ts): vnpay đổi sang enum HashAlgorithm; giữ string để không đổi hành vi
                enableLog: true, // Bật/tắt ghi log
                loggerFn: ignoreLogger, // Hàm xử lý log tùy chỉnh
            });

            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const resVnpay = vnpay.buildPaymentUrl({
                vnp_Amount: await caclulateTotalPrice(findCart), //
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
            var amount = await caclulateTotalPrice(findCart);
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

            const response = await axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody, {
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
                vnpayHost: 'https://sandbox.vnpayment.vn/merchantv2',
                testMode: true,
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
            const expectedAmount = await caclulateTotalPrice(findCart);
            if (Number(vnp_Amount) !== Number(expectedAmount) * 100 && Number(vnp_Amount) !== Number(expectedAmount)) {
                return res.status(400).json({ message: 'Sai số tiền thanh toán' });
            }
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
                note: findCart.note,
            });
            await newPayment.save();
            if (findCart.nameCoupon) await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: -1 } });
            await findCart.deleteOne();
            return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
        } catch (error) {
            console.log(error);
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
        const expectedAmount = await caclulateTotalPrice(findCart);
        if (Number(amount) !== Number(expectedAmount)) {
            return res.status(400).json({ message: 'Sai số tiền thanh toán' });
        }
        const newPayment = new modelPayments({
            transactionId,
            fullName: findCart.fullName,
            phone: findCart.phone,
            address: findCart.address,
            product: findCart.product,
            totalPrice: expectedAmount,
            nameCoupon: findCart.nameCoupon,
            paymentMethod: 'MOMO',
            userId: findCart.userId,
            note: findCart.note,
            status: 'pending',
        });
        await newPayment.save();
        if (findCart.nameCoupon) await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: -1 } });
        await findCart.deleteOne();
        return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
    }

    async getPaymentSuccess(req: Request, res: Response) {
        const { idPayment } = req.query as Record<string, string>;
        const { id } = req.user!;
        const findPayment = await modelPayments.findOne({ _id: idPayment, userId: id });
        if (!findPayment) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }

        // Một truy vấn cho cả đơn thay vì một truy vấn mỗi sản phẩm
        const productDocs = await modelProduct.find({
            _id: { $in: findPayment.product.map((item: any) => item.productId) },
        });
        const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

        const products = findPayment.product
            .map((item: any) => {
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
            const orders = await modelPayments.find({ userId: id }).sort({ createdAt: -1 });

            // Trước đây: một truy vấn cho mỗi sản phẩm của mỗi đơn. Giờ gộp thành một truy vấn.
            const allProductIds = orders.flatMap((order) => order.product.map((item: any) => item.productId));
            const productDocs = await modelProduct.find({ _id: { $in: allProductIds } });
            const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

            const ordersWithProducts = await Promise.all(
                orders.map(async (order) => {
                    const productsDetails = order.product.map((item: any) => {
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
            console.error('Error fetching user orders:', error);
            throw new BadRequestError('Có lỗi xảy ra khi lấy đơn hàng');
        }
    }

    async cancelOrder(req: Request, res: Response) {
        const { id } = req.user!;
        const { idOrder } = req.body;
        const findOrder = await modelPayments.findOne({ _id: idOrder, userId: id });
        if (!findOrder) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }
        if (findOrder.status === 'cancelled') {
            return new OK({ message: 'Đơn hàng đã hủy trước đó' }).send(res);
        }
        if (findOrder.status === 'delivered' || findOrder.status === 'shipped') {
            throw new BadRequestError('Không thể hủy đơn đã giao/đang giao');
        }
        findOrder.status = 'cancelled';
        if (findOrder.nameCoupon) {
            await modelCoupon.updateOne({ _id: findOrder.nameCoupon }, { $inc: { quantity: 1 } });
        }
        await findOrder.save();
        await releaseStock(findOrder.product as any[]);
        new OK({ message: 'Đơn hàng đã được hủy bỏ' }).send(res);
    }

    async getOrderAdmin(req: Request, res: Response) {
        const orders = await modelPayments.find().sort({ createdAt: -1 });

        // Một truy vấn cho mọi đơn thay vì một truy vấn mỗi đơn (1.000 đơn = 1.001 truy vấn)
        const allProductIds = orders.flatMap((order) => order.product.map((item: any) => item.productId));
        const productDocs = await modelProduct.find({ _id: { $in: allProductIds } });
        const productById = new Map(productDocs.map((p) => [p._id.toString(), p]));

        const data = orders.map((order) => {
            const products = order.product
                .map((item: any) => productById.get(item.productId?.toString()))
                .filter((p) => p !== undefined);
            return { ...order.toObject(), products };
        });
        new OK({ message: 'Lấy đơn hàng thành công', metadata: data }).send(res);
    }

    async updateOrderStatus(req: Request, res: Response) {
        const { status, idOrder } = req.body;
        const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
        if (!allowed.includes(status)) throw new BadRequestError('Trạng thái không hợp lệ');

        const findOrder = await modelPayments.findOne({ _id: idOrder });
        if (!findOrder) throw new BadRequestError('Không tìm thấy đơn hàng');
        const prev = findOrder.status;
        if (prev === status) {
            return new OK({ message: 'Trạng thái không thay đổi' }).send(res);
        }
        if (prev === 'delivered' || prev === 'cancelled') {
            throw new BadRequestError('Đơn đã kết thúc, không thể đổi trạng thái');
        }
        findOrder.status = status;
        await findOrder.save();

        if (status === 'cancelled') {
            if (findOrder.nameCoupon) {
                await modelCoupon.updateOne({ _id: findOrder.nameCoupon }, { $inc: { quantity: 1 } });
            }
            await releaseStock(findOrder.product as any[]);
        }

        if (status === 'delivered') {
            await Promise.all(
                findOrder.product.map(async (item: any) => {
                    const product = await modelProduct.findOne({ _id: item.productId });
                    if (!product) return;
                    (product as any).soldCount = ((product as any).soldCount || 0) + item.quantity;
                    await product.save();
                }),
            );
        }
        new OK({ message: 'Cập nhật trạng thái đơn hàng thành công' }).send(res);
    }
}

export = new controllerPayments();
