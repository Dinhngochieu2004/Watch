import React, { useState, useEffect, useRef } from 'react';
import { Avatar, Button, Input, Badge, Tooltip } from 'antd';
import {
    SendOutlined,
    MessageOutlined,
    CloseOutlined,
    SmileOutlined,
    CustomerServiceOutlined,
} from '@ant-design/icons';
import { requestCreateMessage, requestGetMessageUser } from '../../config/request';
import { useStore } from '../../hooks/userStore';
import type { ChatMessage } from '../../types/store';

function Messger() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);

    const { dataUser, newMessageUser } = useStore();
    const [inputValue, setInputValue] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [isTyping, _setIsTyping] = useState(false);
    void _setIsTyping;
    const [unreadCount, setUnreadCount] = useState<string | number>('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // TODO(ts): BUG-26 bug có sẵn — newMessageUser khởi tạo là `{}` (luôn truthy) nên lúc mount thêm một tin rỗng vào danh sách (chưa sửa trong đợt migrate)
        if (newMessageUser) {
            setMessages((prevMessages) => [...prevMessages, newMessageUser]);
        }
    }, [newMessageUser]);

    useEffect(() => {
        const fetchData = async () => {
            const data = {
                senderId: dataUser._id,
            };
            try {
                const res = await requestGetMessageUser(data);
                // Thiếu metadata thì giữ mảng rỗng, không để messages.map nổ.
                setMessages(res?.metadata ?? []);
            } catch (error) {
                console.error('Failed to fetch message history:', error);
                setMessages([]);
            }
        };
        if (dataUser._id) fetchData();
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    useEffect(() => {
        if (isOpen) {
            setUnreadCount(0);
        }
    }, [isOpen]);

    const handleSendMessage = async () => {
        try {
            const data = {
                text: inputValue,
            };
            const res = await requestCreateMessage(data);
            // Dùng dạng hàm: tin nhắn đến qua socket giữa lúc gửi sẽ không bị mất,
            // trước đây mảng messages lúc render bị ghi đè lên state mới hơn.
            if (res?.metadata) setMessages((prev) => [...prev, res.metadata]);
            setInputValue('');
        } catch (error) {
            console.error("Messenger error:", error);
        }
    };

    const formatMessageText = (text: string) => {
        if (!text) return '';
        return text.split('\n').map((line, index) => (
            <span key={index}>
                {line}
                {index < text.split('\n').length - 1 && <br />}
            </span>
        ));
    };

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {isOpen ? (
                <div className="w-80 sm:w-96 h-[550px] bg-card rounded-2xl shadow-2xl flex flex-col transition-all duration-500 transform animate-in slide-in-from-bottom-4 border border-border">
                    {/* Header với gradient */}
                    <header className="bg-primary text-on-primary p-4 rounded-t-2xl flex justify-between items-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-transparent"></div>
                        <div className="flex items-center gap-3 relative z-10">
                            <div className="relative">
                                <Avatar
                                    size={40}
                                    icon={<CustomerServiceOutlined />}
                                    className="bg-on-primary/20 border-2 border-on-primary/30"
                                />
                                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-success rounded-full border-2 border-white"></div>
                            </div>
                            <div>
                                <h3 className="font-bold text-lg">LuxTime Support</h3>
                                <p className="text-xs text-on-primary">Luôn sẵn sàng hỗ trợ</p>
                            </div>
                        </div>
                        <Button
                            type="text"
                            icon={<CloseOutlined />}
                            aria-label="Đóng chat"
                            onClick={() => setIsOpen(false)}
                            className="text-on-primary! hover:bg-on-primary/20! relative z-10"
                        />
                    </header>

                    {/* Messages area với background pattern */}
                    <main className="flex-1 p-4 overflow-y-auto bg-background relative">
                        <div className="absolute inset-0 opacity-5">
                            <div
                                className="w-full h-full"
                                style={{
                                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                                }}
                            ></div>
                        </div>

                        {messages.map((msg, index) => (
                            <div
                                // TODO(ts): BUG-27 bug có sẵn — tin nhắn chỉ có `_id`, không có `id`, nên `key` luôn undefined (chưa sửa trong đợt migrate)
                                // @ts-expect-error
                                key={msg.id}
                                className={`flex items-end gap-3 mb-4 animate-in slide-in-from-bottom-2 ${
                                    msg.senderId === dataUser._id ? 'justify-end' : ''
                                }`}
                                style={{ animationDelay: `${index * 100}ms` }}
                            >
                                <div className={`max-w-[75%] group`}>
                                    <div
                                        className={`p-3 rounded-2xl shadow-sm transition-all duration-200 hover:shadow-md ${
                                            msg.senderId === dataUser._id
                                                ? 'bg-primary text-on-primary rounded-br-md'
                                                : 'bg-card text-foreground rounded-bl-md border border-border'
                                        }`}
                                    >
                                        <p className="text-sm leading-relaxed">{formatMessageText(msg.text)}</p>
                                    </div>
                                    <p
                                        className={`text-xs text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition-opacity ${
                                            msg.senderId === dataUser._id ? 'text-right' : 'text-left'
                                        }`}
                                    >
                                        {/* TODO(ts): BUG-27 bug có sẵn — tin nhắn không có trường `time` (chỉ có `createdAt`), nên giờ gửi luôn trống (chưa sửa trong đợt migrate) */}
                                        {/* @ts-expect-error */}
                                        {msg.time}
                                    </p>
                                </div>
                            </div>
                        ))}

                        {/* Typing indicator */}
                        {isTyping && (
                            <div className="flex items-end gap-3 mb-4 animate-pulse">
                                <div className="bg-card p-3 rounded-2xl rounded-bl-md border border-border shadow-sm">
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 bg-border rounded-full animate-bounce"></div>
                                        <div
                                            className="w-2 h-2 bg-border rounded-full animate-bounce"
                                            style={{ animationDelay: '0.1s' }}
                                        ></div>
                                        <div
                                            className="w-2 h-2 bg-border rounded-full animate-bounce"
                                            style={{ animationDelay: '0.2s' }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </main>

                    {/* Footer với gradient */}
                    <footer className="p-4 bg-background border-t border-border rounded-b-2xl">
                        <div className="flex items-center ">
                            <div className="flex-1 relative">
                                <Input
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Nhập tin nhắn của bạn..."
                                    onPressEnter={handleSendMessage}
                                    className="rounded-full border-border hover:border-accent focus:border-accent transition-colors pr-12"
                                    size="large"
                                />
                                <Button
                                    type="text"
                                    icon={<SendOutlined />}
                                    aria-label="Gửi tin nhắn"
                                    onClick={handleSendMessage}
                                    className="absolute! right-2 top-1/2 -translate-y-1/2"
                                />
                            </div>
                        </div>
                    </footer>
                </div>
            ) : (
                <div className="fixed bottom-5 right-5 z-50">
                    <Tooltip title="Bạn cần hỗ trợ? Nhấn để chat!" placement="left">
                        <Badge count={unreadCount} size="small" offset={[-2, 2]}>
                            <button
                                onClick={() => {
                                    setIsOpen(true);
                                    setUnreadCount(0);
                                }}
                                className="w-14 h-14 rounded-full bg-primary hover:bg-accent text-on-accent
                                   flex items-center justify-center shadow-md hover:shadow-xl 
                                   transition-all duration-300 ease-in-out group"
                            >
                                <MessageOutlined className="text-on-accent text-xl group-hover:scale-110 transition-transform" />
                            </button>
                        </Badge>
                    </Tooltip>
                </div>
            )}
        </div>
    );
}

export default Messger;
