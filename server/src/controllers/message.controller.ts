import type { Request, Response } from 'express';
import { logger } from '../utils/logger';
import modelUser from '../models/users.model';
import modelMessage from '../models/message.model';

import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';
import { getIO, connectedUsers } from '../socket';

import mongoose from 'mongoose';

function getConversationId(userA: string, userB: string): string {
    return [userA.toString(), userB.toString()].sort().join('_');
}

class MessageController {
    async createMessage(req: Request, res: Response) {
        const findAdmin = await modelUser.findOne({ isAdmin: true });
        const { id } = req.user!;
        const { text } = req.body;
        // TODO(ts): findAdmin có thể null; giữ hành vi gốc (ném TypeError)
        const newMessage = await modelMessage.create({
            senderId: id,
            receiverId: findAdmin!.id,
            conversationId: getConversationId(id, findAdmin!.id),
            text,
        });

        const io = getIO();

        const receiverSocketId = connectedUsers.get(findAdmin!._id!.toString());

        if (receiverSocketId) {
            io.to(receiverSocketId).emit('newMessage', newMessage);
        } else {
            logger.info('Người nhận chưa online hoặc chưa kết nối socket');
        }

        new Created({
            message: 'Tạo tin nhắn thành công',
            metadata: newMessage,
        }).send(res);
    }

    async createMessageAdmin(req: Request, res: Response) {
        const { id } = req.user!;
        const { receiverId, text } = req.body;
        const newMessage = await modelMessage.create({
            senderId: id,
            receiverId,
            conversationId: getConversationId(id, receiverId),
            text,
        });

        const io = getIO();

        const receiverSocketId = connectedUsers.get(receiverId.toString());

        if (receiverSocketId) {
            io.to(receiverSocketId).emit('newMessageUser', newMessage);
        } else {
            logger.info('Người nhận chưa online hoặc chưa kết nối socket');
        }

        new Created({
            message: 'Tạo tin nhắn thành công',
            metadata: newMessage,
        }).send(res);
    }

    async getAllUserMessage(req: Request, res: Response) {
        const { id } = req.user!;

        const result = await modelMessage.aggregate([
            {
                $match: {
                    receiverId: new mongoose.Types.ObjectId(id),
                },
            },
            {
                $sort: { createdAt: 1 }, // để dùng $last trong $group đúng
            },
            {
                $group: {
                    _id: '$senderId',
                    latestMessage: { $last: '$$ROOT' },
                },
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'senderInfo',
                },
            },
            {
                $unwind: '$senderInfo',
            },
            // Lookup số lượng tin chưa đọc từ sender đó
            {
                $lookup: {
                    from: 'messages',
                    let: { senderId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$senderId', '$$senderId'] },
                                        { $eq: ['$receiverId', new mongoose.Types.ObjectId(id)] },
                                        { $eq: ['$isRead', false] },
                                    ],
                                },
                            },
                        },
                        {
                            $count: 'unreadCount',
                        },
                    ],
                    as: 'unreadMessages',
                },
            },
            {
                $addFields: {
                    unreadMessage: {
                        $cond: [
                            { $gt: [{ $size: '$unreadMessages' }, 0] },
                            { $arrayElemAt: ['$unreadMessages.unreadCount', 0] },
                            0,
                        ],
                    },
                },
            },
            {
                $project: {
                    _id: 0,
                    senderId: '$_id',
                    email: '$senderInfo.email',
                    fullName: '$senderInfo.fullName',
                    unreadMessage: 1,
                    latestMessage: '$latestMessage.text',
                    latestAt: '$latestMessage.createdAt',
                    lastLoginAt: '$senderInfo.lastLoginAt',
                    isOnline: '$senderInfo.isOnline',
                },
            },
            {
                $sort: { latestAt: -1 },
            },
        ]);

        new OK({ message: 'Lấy tin nhắn thành công', metadata: result }).send(res);
    }

    async getMessage(req: Request, res: Response) {
        const { senderId, receiverId } = req.query as Record<string, string>;
        const convId = getConversationId(senderId, receiverId);
        const data = await modelMessage.find({ conversationId: convId });

        new OK({ message: 'Lấy tin nhắn thành công', metadata: data }).send(res);
    }

    async getMessageUser(req: Request, res: Response) {
        const { id } = req.user!;
        const data = await modelMessage.findOne({ senderId: id });
        // Người dùng mới chưa có cuộc trò chuyện nào: trả mảng rỗng thay vì ném TypeError (500).
        if (!data?.receiverId) {
            return new OK({ message: 'Lấy tin nhắn thành công', metadata: [] }).send(res);
        }
        const convId = getConversationId(id, data.receiverId.toString());
        const dataMessage = await modelMessage.find({ conversationId: convId });

        new OK({ message: 'Lấy tin nhắn thành công', metadata: dataMessage }).send(res);
    }

    async readMessage(req: Request, res: Response) {
        const { id } = req.user!;
        const { receiverId } = req.query as Record<string, string>;
        const convId = getConversationId(id, receiverId);
        const data = await modelMessage.updateMany(
            { conversationId: convId, isRead: false },
            { $set: { isRead: true } },
        );

        new OK({ message: 'Đọc tin nhắn thành công', metadata: data }).send(res);
    }
}

export = new MessageController();
