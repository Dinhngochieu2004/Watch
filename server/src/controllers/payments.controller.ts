import { Request, Response, NextFunction } from 'express';
import modelPayments from '../models/payments.model';
import modelCart from '../models/cartUser.model';
import modelProduct from '../models/products.model';
import modelCoupon from '../models/coupon.model';

import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

import querystring from 'querystring';

import * as crypto from 'crypto';
import axios from 'axios';

import { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } from 'vnpay';

import 'dotenv/config';

async function caclulateTotalPrice(cart: any) {
    if (cart.nameCoupon) {
        const findCoupon = await modelCoupon.findOne({ _id: cart.nameCoupon });
        // TODO(ts): findCoupon có thể null; giữ hành vi gốc (ném TypeError nếu không tìm thấy coupon)
        return cart.totalPrice - findCoupon!.discount;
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
            await modelCoupon.updateOne({ _id: findCart.nameCoupon }, { $inc: { quantity: -1 } });
            await modelCart.findByIdAndDelete(findCart._id);
            new Created({
                message: 'Tạo đơn hàng thành công',
                statusCode: 201,
                metadata: payment,
            }).send(res);
        }
        if (typePayment === 'VNPAY') {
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
                vnp_ReturnUrl: `http://localhost:3000/api/check-payment-vnpay`, //
                vnp_Locale: VnpLocale.VN, // 'vn' hoặc 'en'
                vnp_CreateDate: dateFormat(new Date()), // tùy chọn, mặc định là hiện tại
                vnp_ExpireDate: dateFormat(tomorrow), // tùy chọn
            });

            new Created({
                message: 'Tạo đơn hàng thành công',
                statusCode: 201,
                metadata: resVnpay,
            }).send(res);
        }
        if (typePayment === 'MOMO') {
            const { id } = req.user!;
            const findCart = await modelCart.findOne({ userId: id });
            if (!findCart) {
                throw new BadRequestError('Giỏ hàng không tồn tại');
            }

            if (!findCart.address || !findCart.phone || !findCart.fullName) {
                throw new BadRequestError('Vui lòng cập nhật thông tin nhận hàng');
            }

            var partnerCode = 'MOMO';

            var accessKey = process.env.MOMO_ACCESS_KEY;
            var secretkey = process.env.MOMO_SECRET_KEY;
            var requestId = partnerCode + new Date().getTime();
            var orderId = requestId;
            var orderInfo = `thanh toan ${findCart._id}`; // nội dung giao dịch thanh toán
            var redirectUrl = 'http://localhost:3000/api/check-payment-momo'; // 8080
            var ipnUrl = 'http://localhost:3000/api/check-payment-momo';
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
        }
    }

    async checkPaymentVnpay(req: Request, res: Response) {
        const { vnp_OrderInfo, vnp_ResponseCode } = req.query as Record<string, string>;
        try {
            if (vnp_ResponseCode === '00') {
                const findCart = await modelCart.findOne({ _id: vnp_OrderInfo });
                // TODO(ts): findCart có thể null; giữ hành vi gốc (ném TypeError)
                const newPayment = new modelPayments({
                    fullName: findCart!.fullName,
                    phone: findCart!.phone,
                    address: findCart!.address,
                    product: findCart!.product,
                    total: findCart?.totalPrice,
                    paymentMethod: 'VNPAY',
                    userId: findCart!.userId,
                    status: 'pending',
                    nameCoupon: findCart!.nameCoupon,
                    note: findCart!.note,
                });
                await newPayment.save();
                await modelCoupon.updateOne({ _id: findCart!.nameCoupon }, { $inc: { quantity: -1 } });
                await findCart!.deleteOne();
                return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
            }
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: 'Lỗi server' });
        }
    }

    async checkPaymentMomo(req: Request, res: Response, next: NextFunction) {
        const { orderInfo, resultCode } = req.query as Record<string, string>;
        if (resultCode === '0') {
            const result = orderInfo.split(' ')[2];

            const findCart = await modelCart.findOne({ _id: result });

            // TODO(ts): findCart có thể null; giữ hành vi gốc
            const newPayment = new modelPayments({
                fullName: findCart!.fullName,
                phone: findCart!.phone,
                address: findCart!.address,
                product: findCart!.product,
                total: findCart?.totalPrice,
                nameCoupon: findCart!.nameCoupon,
                paymentMethod: 'MOMO',
                userId: findCart!.userId,
                note: findCart!.note,
                status: 'pending',
            });

            await newPayment.save();
            await modelCoupon.updateOne({ _id: findCart!.nameCoupon }, { $inc: { quantity: -1 } });
            await findCart!.deleteOne();
            return res.redirect(`${process.env.DOMAIN_URL}/payments/${newPayment._id}`);
        }
    }

    async getPaymentSuccess(req: Request, res: Response) {
        const { idPayment } = req.query as Record<string, string>;
        const { id } = req.user!;
        const findPayment = await modelPayments.findOne({ _id: idPayment, userId: id });
        if (!findPayment) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }

        const products = await Promise.all(
            findPayment.product.map(async (item: any) => {
                const product = await modelProduct.findOne({ _id: item.productId });
                // TODO(ts): product có thể null; giữ hành vi gốc (ném TypeError)
                const price =
                    product!.discount > 0 ? product!.price * (1 - product!.discount / 100) : product!.price;
                return {
                    id: item.productId,
                    nameProduct: product!.nameProduct,
                    price: price,
                    quantity: item.quantity,
                    image: product!.images.split(',')[0],
                };
            }),
        );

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

            const ordersWithProducts = await Promise.all(
                orders.map(async (order) => {
                    const productsDetails = await Promise.all(
                        order.product.map(async (item: any) => {
                            const product = await modelProduct.findOne({ _id: item.productId });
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
                        }),
                    );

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
        findOrder.status = 'cancelled';
        await modelCoupon.updateOne({ _id: findOrder.nameCoupon }, { $inc: { quantity: 1 } });
        await findOrder.save();
        new OK({ message: 'Đơn hàng đã được hủy bỏ' }).send(res);
    }

    async getOrderAdmin(req: Request, res: Response) {
        const orders = await modelPayments.find().sort({ createdAt: -1 });
        const data = await Promise.all(
            orders.map(async (order) => {
                const products = await modelProduct.find({
                    _id: { $in: order.product.map((item: any) => item.productId) },
                });
                // @ts-expect-error // TODO(ts): _doc là internal của Mongoose; giữ hành vi gốc
                return { ...order._doc, products };
            }),
        );
        new OK({ message: 'Lấy đơn hàng thành công', metadata: data }).send(res);
    }

    async updateOrderStatus(req: Request, res: Response) {
        const { status, idOrder } = req.body;

        const findOrder = await modelPayments.findOne({ _id: idOrder });

        // TODO(ts): findOrder có thể null; giữ hành vi gốc
        findOrder!.status = status;
        await findOrder!.save();

        if (status === 'delivered') {
            await Promise.all(
                findOrder!.product.map(async (item: any) => {
                    const product = await modelProduct.findOne({ _id: item.productId });
                    // TODO(ts): product có thể null; giữ hành vi gốc
                    (product as any).soldCount += item.quantity;
                    await product!.save();
                }),
            );
        }
        new OK({ message: 'Cập nhật trạng thái đơn hàng thành công' }).send(res);
    }
}

export = new controllerPayments();
