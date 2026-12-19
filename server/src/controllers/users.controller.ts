import type { Request, Response } from 'express';
import modelUser from '../models/users.model';
import modelApiKey from '../models/apiKey.model';

import modelProduct from '../models/products.model';
import modelPayment from '../models/payments.model';
import modelPreviewProduct from '../models/previewProduct.model';
import modelOtp from '../models/otp.model';

import sendMailForgotPassword from '../utils/SendMail/sendMailForgotPassword';

import bcrypt from 'bcrypt';


import { logger } from '../utils/logger';
import { parsePagination, requireObjectId } from '../utils/validate';
import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

import { createApiKey, createRefreshToken, createToken, verifyToken } from '../services/tokenSevices';

import { jwtDecode } from 'jwt-decode';
import jwt from 'jsonwebtoken';
import otpGenerator from 'otp-generator';
import { OAuth2Client } from 'google-auth-library';

import 'dotenv/config';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

class controllerUser {
    async register(req: Request, res: Response) {
        const { fullName, email, password, phone, address } = req.body;

        if (!fullName || !email || !password || !phone) {
            throw new BadRequestError('Vui lòng nhập đày đủ thông tin');
        }
        // Reject a non-string email so a Mongo operator object cannot reach the query.
        if (typeof email !== 'string') {
            throw new BadRequestError('Email không hợp lệ');
        }
        const user = await modelUser.findOne({ email });
        if (user) {
            throw new BadRequestError('Người dùng đã tồn tại');
        }
            const saltRounds = 10;
            const salt = bcrypt.genSaltSync(saltRounds);
            const passwordHash = bcrypt.hashSync(password, salt);
            const newUser = await modelUser.create({
                fullName,
                email,
                password: passwordHash,
                typeLogin: 'email',
                address,
                phone,
            });
            await newUser.save();
            await createApiKey(newUser._id.toString());
            const token = await createToken({ id: newUser._id.toString() });
            const refreshToken = await createRefreshToken({ id: newUser._id.toString() });
            res.cookie('token', token, {
                httpOnly: true, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi
                maxAge: 15 * 60 * 1000, // 15 phút
            });

            res.cookie('logged', 1 as any, {
                httpOnly: false, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });

            // Đặt cookie HTTP-Only cho refreshToken (tùy chọn)
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            new Created({ message: 'Đăng ký thành công', metadata: { token, refreshToken } }).send(res);
    }

    async loginGoogle(req: Request, res: Response) {
        const { credential } = req.body;
        if (!credential) throw new BadRequestError('Thiếu Google credential');
        if (!process.env.GOOGLE_CLIENT_ID) throw new BadRequestError('Server thiếu cấu hình Google');
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const dataToken = ticket.getPayload();
        if (!dataToken || !dataToken.email || dataToken.email_verified !== true) {
            throw new BadRequestError('Google token không hợp lệ');
        }
        const user = await modelUser.findOne({ email: dataToken.email });
        if (user) {
            await createApiKey(user._id.toString());
            const token = await createToken({ id: user._id.toString() });
            const refreshToken = await createRefreshToken({ id: user._id.toString() });
            res.cookie('token', token, {
                httpOnly: true, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 15 * 60 * 1000, // 15 phút
            });
            res.cookie('logged', 1, {
                httpOnly: false, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken } }).send(res);
        } else {
            const newUser = await modelUser.create({
                fullName: dataToken.name,
                email: dataToken.email,
                typeLogin: 'google',
            });
            await newUser.save();
            await createApiKey(newUser._id.toString());
            const token = await createToken({ id: newUser._id.toString() });
            const refreshToken = await createRefreshToken({ id: newUser._id.toString() });
            res.cookie('token', token, {
                httpOnly: true, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 15 * 60 * 1000, // 15 phút
            });
            res.cookie('logged', 1, {
                httpOnly: false, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken } }).send(res);
        }
    }

    async login(req: Request, res: Response) {
        const { email, password } = req.body;
        // Reject a non-string email/password so a Mongo operator object cannot reach the query.
        if (typeof email !== 'string' || typeof password !== 'string') {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác !!!');
        }
        const findUser = await modelUser.findOne({ email, deletedAt: null });
        if (!findUser) {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác !!!');
        }

        if (findUser.typeLogin === 'google') {
            throw new BadRequestError('Vui lòng đăng nhập bằng Google');
        }

        const result = await bcrypt.compare(password, findUser.password);

        if (!result) {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác !!!');
        }
        if (result) {
            await createApiKey(findUser._id.toString());
            const token = await createToken({ id: findUser._id.toString() });
            const refreshToken = await createRefreshToken({ id: findUser._id.toString() });
            res.cookie('token', token, {
                httpOnly: true, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 15 * 60 * 1000, // 15 phút
            });

            res.cookie('logged', 1, {
                httpOnly: false, // Chặn truy cập từ JavaScript (bảo mật hơn)
                secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });

            // Đặt cookie HTTP-Only cho refreshToken (tùy chọn)
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
            });
            new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken } }).send(res);
        }
    }

    async authUser(req: Request, res: Response) {
        const user = req.user!;
        // Bỏ password: cookie đã là httpOnly + HTTPS nên không cần lớp AES (khóa vốn nằm công khai trong bundle client)
        const findUser = await modelUser.findById(user.id).select('-password');
        if (!findUser) {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác');
        }
        new OK({ message: 'success', metadata: findUser }).send(res);
    }

    async refreshToken(req: Request, res: Response) {
        const refreshToken = req.cookies.refreshToken;

        const decoded: any = await verifyToken(refreshToken);

        const user = await modelUser.findOne({ _id: decoded.id, deletedAt: null });
        if (!user) throw new BadRequestError('Vui lòng đăng nhập lại');
        const token = await createToken({ id: user._id.toString() });
        res.cookie('token', token, {
            httpOnly: true, // Chặn truy cập từ JavaScript (bảo mật hơn)
            secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
            sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
            maxAge: 15 * 60 * 1000, // 15 phút
        });

        res.cookie('logged', 1, {
            httpOnly: false, // Chặn truy cập từ JavaScript (bảo mật hơn)
            secure: true, // Chỉ gửi trên HTTPS (để đảm bảo an toàn)
            sameSite: 'Strict' as any, // TODO(ts): giữ 'Strict' thay vì 'strict' để không đổi hành vi (RFC case-insensitive)
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
        });

        new OK({ message: 'Refresh token thành công', metadata: { token } }).send(res);
    }

    async logout(req: Request, res: Response) {
        const { id } = req.user!;
        // deleteMany: xóa cả các khóa thừa do lần đăng nhập cũ tạo ra, nếu không token cũ vẫn dùng được
        await modelApiKey.deleteMany({ userId: id });
        res.clearCookie('token');
        res.clearCookie('refreshToken');
        res.clearCookie('logged');

        new OK({ message: 'Đăng xuất thành công' }).send(res);
    }

    async updateUser(req: Request, res: Response) {
        const { id } = req.user!;
        const { fullName, address, phone } = req.body;
        const user = await modelUser.findByIdAndUpdate(id, { fullName, address, phone }, { new: true }).select('-password');
        new OK({ message: 'Cập nhật thông tin thành công', metadata: user }).send(res);
    }

    async getStatistical(req: Request, res: Response) {
        try {
            // Get user statistics
            const users = await modelUser.aggregate([
                { $match: { deletedAt: null } },
                {
                    $facet: {
                        total: [{ $count: 'count' }],
                        byLoginType: [{ $group: { _id: '$typeLogin', count: { $sum: 1 } } }],
                    },
                },
            ]);

            // Get product statistics
            const products = await modelProduct.aggregate([
                { $match: { deletedAt: null } },
                {
                    $facet: {
                        total: [{ $count: 'count' }],
                        byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }],
                        topSelling: [
                            { $sort: { soldCount: -1 } },
                            { $limit: 10 },
                            {
                                $project: {
                                    _id: 1,
                                    nameProduct: 1,
                                    price: 1,
                                    soldCount: 1,
                                },
                            },
                        ],
                    },
                },
            ]);

            // Get order statistics
            const orders = await modelPayment.aggregate([
                { $match: { deletedAt: null } },
                {
                    $facet: {
                        total: [{ $count: 'count' }],
                        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
                        byPaymentMethod: [{ $group: { _id: '$paymentMethod', count: { $sum: 1 } } }],
                    },
                },
            ]);

            // Get revenue statistics
            const revenue = await modelPayment.aggregate([
                { $match: { status: 'delivered', deletedAt: null } }, // Count only completed orders
                {
                    $facet: {
                        total: [{ $group: { _id: null, total: { $sum: '$totalPrice' } } }],
                        byMonth: [
                            {
                                $group: {
                                    _id: { $month: '$createdAt' },
                                    revenue: { $sum: '$totalPrice' },
                                },
                            },
                            { $sort: { _id: 1 } },
                            { $project: { _id: 1, revenue: 1 } },
                        ],
                        last7Days: [
                            {
                                $match: {
                                    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
                                },
                            },
                            {
                                $group: {
                                    _id: {
                                        day: { $dayOfMonth: '$createdAt' },
                                        month: { $month: '$createdAt' },
                                    },
                                    revenue: { $sum: '$totalPrice' },
                                    count: { $sum: 1 },
                                },
                            },
                            {
                                $project: {
                                    _id: 0,
                                    day: { $concat: [{ $toString: '$_id.day' }, '/', { $toString: '$_id.month' }] },
                                    revenue: 1,
                                    count: 1,
                                },
                            },
                        ],
                    },
                },
            ]);

            // Get review statistics
            const reviews = await modelPreviewProduct.aggregate([
                {
                    $facet: {
                        total: [{ $count: 'count' }],
                        averageRating: [{ $group: { _id: null, avg: { $avg: '$rating' } } }],
                        bestRatedProducts: [
                            {
                                $group: {
                                    _id: '$productId',
                                    averageRating: { $avg: '$rating' },
                                    reviewCount: { $sum: 1 },
                                },
                            },
                            { $sort: { averageRating: -1, reviewCount: -1 } },
                            { $limit: 10 },
                            {
                                $lookup: {
                                    from: 'products',
                                    localField: '_id',
                                    foreignField: '_id',
                                    as: 'productDetails',
                                },
                            },
                            { $unwind: '$productDetails' },
                            {
                                $project: {
                                    _id: 1,
                                    productDetails: { nameProduct: 1 },
                                    averageRating: 1,
                                    reviewCount: 1,
                                },
                            },
                        ],
                    },
                },
            ]);

            // Format response data
            const result = {
                users: {
                    total: users[0].total.length ? users[0].total[0].count : 0,
                    byLoginType: users[0].byLoginType,
                },
                products: {
                    total: products[0].total.length ? products[0].total[0].count : 0,
                    byCategory: products[0].byCategory,
                    topSelling: products[0].topSelling,
                },
                orders: {
                    total: orders[0].total.length ? orders[0].total[0].count : 0,
                    byStatus: orders[0].byStatus,
                    byPaymentMethod: orders[0].byPaymentMethod,
                },
                revenue: {
                    total: revenue[0].total.length ? revenue[0].total[0].total : 0,
                    byMonth: revenue[0].byMonth,
                    last7Days: revenue[0].last7Days,
                },
                reviews: {
                    total: reviews[0].total.length ? reviews[0].total[0].count : 0,
                    averageRating: reviews[0].averageRating.length ? reviews[0].averageRating[0].avg : 0,
                    bestRatedProducts: reviews[0].bestRatedProducts,
                },
            };

            return res.status(200).json({
                success: true,
                message: 'Lấy dữ liệu thống kê thành công',
                metadata: result,
            });
        } catch (error) {
            logger.error('Error getting statistical data', error);
            return res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi lấy dữ liệu thống kê',
            });
        }
    }

    async findAllUser(req: Request, res: Response) {
        // Không trả hash mật khẩu cho client, kể cả cho admin
        const { page, pageSize, skip } = parsePagination(req.query);
        const filter = { deletedAt: null };
        const [items, total] = await Promise.all([
            modelUser.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(pageSize),
            modelUser.countDocuments(filter),
        ]);
        new OK({
            message: 'Lấy tất cả người dùng thành công',
            metadata: { items, total, page, pageSize },
        }).send(res);
    }

    async updateUserAdmin(req: Request, res: Response) {
        const { isAdminUser } = req.body;
        const id = requireObjectId(req.body.id, 'Mã người dùng');
        if (typeof isAdminUser !== 'boolean') throw new BadRequestError('Quyền không hợp lệ');
        if (!isAdminUser && String(id) === req.user!.id) {
            // Tự hạ quyền chính mình có thể làm hệ thống không còn admin nào
            throw new BadRequestError('Không thể tự gỡ quyền admin của chính mình');
        }
        const user = await modelUser
            .findOneAndUpdate({ _id: id, deletedAt: null }, { isAdmin: Boolean(isAdminUser) }, { new: true })
            .select('-password');
        if (!user) throw new BadRequestError('Người dùng không tồn tại');
        new OK({ message: 'Cập nhật quyền thành công', metadata: user }).send(res);
    }

    async forgotPassword(req: Request, res: Response) {
        const { email } = req.body;
        if (!email) {
            throw new BadRequestError('Vui lòng nhập email');
        }
        // Reject a non-string email so a Mongo operator object cannot reach the query.
        if (typeof email !== 'string') {
            throw new BadRequestError('Email không hợp lệ');
        }

        const user = await modelUser.findOne({ email });
        if (!user) {
            throw new BadRequestError('Email không tồn tại');
        }

        const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET!, { expiresIn: '15m' });
        const otp = await otpGenerator.generate(6, {
            digits: true,
            lowerCaseAlphabets: false,
            upperCaseAlphabets: false,
            specialChars: false,
        });

        const saltRounds = 10;

        // await thay vì callback: nếu hash lỗi thì asyncHandler trả lỗi về, không để request treo
        const hash = await bcrypt.hash(otp, saltRounds);

        await modelOtp.create({
            email: user.email,
            otp: hash,
            type: 'forgotPassword',
        });
        await sendMailForgotPassword(email, otp);

        res.cookie('tokenResetPassword', token, {
            httpOnly: true, // thiếu cờ này thì script trên trang đọc được token đổi mật khẩu
            secure: true,
            sameSite: 'Strict' as any,
            maxAge: 5 * 60 * 1000, // 5 phút
        });
        return res.status(200).json({ message: 'Gửi thành công !!!' });
    }

    async resetPassword(req: Request, res: Response) {
        const token = req.cookies.tokenResetPassword;
        const { otp, password } = req.body;

        if (!token) {
            throw new BadRequestError('Vui lòng gửi yêu cầu quên mật khẩu');
        }
        if (typeof otp !== 'string' || typeof password !== 'string' || password.length < 6) {
            throw new BadRequestError('Thông tin đặt lại mật khẩu không hợp lệ');
        }

        const decode: any = jwt.verify(token, process.env.JWT_SECRET!);
        if (!decode) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        const findOTP = await modelOtp.findOne({ email: decode.email }).sort({ createdAt: -1 });
        if (!findOTP) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        // So sánh OTP
        const isMatch = await bcrypt.compare(otp, findOTP.otp);
        if (!isMatch) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        // Hash mật khẩu mới
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Tìm người dùng
        const findUser = await modelUser.findOne({ email: decode.email });
        if (!findUser) {
            throw new BadRequestError('Người dùng không tồn tại');
        }

        // Cập nhật mật khẩu mới
        findUser.password = hashedPassword;
        await findUser.save();

        // Xóa OTP sau khi đặt lại mật khẩu thành công
        await modelOtp.deleteOne({ email: decode.email });
        res.clearCookie('tokenResetPassword');
        return new OK({ message: 'Đặt lại mật khẩu thành công' }).send(res);
    }
}

export = new controllerUser();
