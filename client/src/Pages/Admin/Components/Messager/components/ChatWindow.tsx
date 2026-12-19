import React, { useState, useEffect, useRef } from 'react';
import { Avatar, Input, Button, Typography, Empty } from 'antd';
import { SendOutlined, UserOutlined } from '@ant-design/icons';
import { useStore } from '../../../../../hooks/userStore';
import { requestCreateMessageAdmin } from '../../../../../config/request';
import type { MessageUser } from '../../../../../types/message';
import type { ChatMessage } from '../../../../../types/store';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';

dayjs.extend(relativeTime);
dayjs.locale('vi');

const { Text, Title } = Typography;

interface ChatWindowProps {
    selectedUser: MessageUser;
    messages: ChatMessage[];
    setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

function ChatWindow({ selectedUser, messages, setMessages }: ChatWindowProps) {
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { dataUser, newMessageAdmin } = useStore();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (newMessageAdmin && selectedUser && newMessageAdmin.senderId === selectedUser.senderId) {
            setMessages((prevMessages) => [...prevMessages, newMessageAdmin]);
        }
    }, [newMessageAdmin]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async () => {
        if (!inputValue.trim()) return;
        try {
            const data = {
                text: inputValue,
                receiverId: selectedUser.senderId,
            };
            const res = await requestCreateMessageAdmin(data);
            setMessages((prevMessages) => [...prevMessages, res.metadata]);
            setInputValue('');
        } catch (error) {
            console.error('Gửi tin nhắn thất bại', error);
        }
    };

    if (!selectedUser || !selectedUser.senderId) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-background p-4">
                <Empty
                    image="https://gw.alipayobjects.com/zos/antfincdn/ZHrcdLPrvN/empty.svg"
                    description={<Text strong>Chọn một cuộc trò chuyện để bắt đầu</Text>}
                />
            </div>
        );
    }

    return (
        <div className="h-[92.5vh] flex flex-col bg-card border-l border-border">
            {/* Chat Header */}
            <header className="p-4 bg-card border-b border-border flex items-center gap-3 flex-shrink-0">
                <Avatar size={40} src={selectedUser.avatar} icon={<UserOutlined />} />
                <div>
                    <Title level={5} className="!mb-0">
                        {selectedUser.fullName}
                    </Title>
                    <Text type="secondary" className="text-xs">
                        {selectedUser.isOnline ? (
                            <Text type="success">Đang hoạt động</Text>
                        ) : (
                            <Text type="secondary">Hoạt động {dayjs(selectedUser.lastLoginAt).fromNow()}</Text>
                        )}
                    </Text>
                </div>
            </header>

            {/* Messages Area */}
            <main className="flex-1  p-4 overflow-y-auto bg-background">
                {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`flex items-end gap-2 mb-4 ${msg.senderId === dataUser._id ? 'justify-end' : ''}`}
                    >
                        {msg.senderId !== dataUser._id && (
                            <Avatar size={32} src={selectedUser.avatar} icon={<UserOutlined />} />
                        )}
                        <div
                            className={`max-w-[70%] py-2 px-3 rounded-lg shadow-sm ${
                                msg.senderId === dataUser._id
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-card text-foreground border border-border'
                            }`}
                        >
                            <p className="text-sm">{msg.text}</p>
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </main>

            {/* Input Footer */}
            <footer className="p-4 bg-card border-t border-border flex-shrink-0">
                <div className="flex items-center gap-2">
                    <Input
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Nhập tin nhắn..."
                        onPressEnter={handleSendMessage}
                        className="rounded-lg"
                    />
                    <Button
                        type="primary"
                        icon={<SendOutlined />}
                        onClick={handleSendMessage}
                        disabled={!inputValue.trim()}
                    >
                        Gửi
                    </Button>
                </div>
            </footer>
        </div>
    );
}

export default ChatWindow;
