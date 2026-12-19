import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';
import { requestChatbot } from '../../config/request';

type ChatMessage = { text: string; sender: 'user' | 'bot'; timestamp: Date };

const Chatbot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        { text: 'Xin chào! Tôi là trợ lý bán hàng. Tôi có thể giúp gì cho bạn?', sender: 'bot', timestamp: new Date() },
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = async (e: React.SyntheticEvent) => {
        e.preventDefault();
        if (inputMessage.trim() && !isLoading) {
            const userMessage = inputMessage.trim();
            setMessages((prev) => [...prev, { text: userMessage, sender: 'user', timestamp: new Date() }]);
            setInputMessage('');
            setIsLoading(true);

            try {
                const res = await requestChatbot({ question: userMessage });
                setMessages((prev) => [...prev, { text: res, sender: 'bot', timestamp: new Date() }]);
            } catch (error) {
                // Trước đây lỗi không được bắt nên isLoading kẹt true và ô nhập bị khoá vĩnh viễn.
                console.error('Chatbot request failed:', error);
                setMessages((prev) => [
                    ...prev,
                    { text: 'Xin lỗi, hiện không trả lời được. Vui lòng thử lại.', sender: 'bot', timestamp: new Date() },
                ]);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const TypingIndicator = () => (
        <div className="flex space-x-1 items-center">
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <span className="ml-2 text-muted-foreground text-sm">Đang nhập...</span>
        </div>
    );

    return (
        <>
            {/* Chat Button */}
            <button
                onClick={() => setIsOpen(true)}
                className={`fixed bottom-25 right-6 w-16 h-16 bg-primary hover:bg-accent text-on-accent rounded-full shadow-2xl hover:shadow-3xl transform hover:scale-110 transition-all duration-300 z-50 flex items-center justify-center group ${
                    isOpen ? 'scale-0' : 'scale-100'
                }`}
                aria-label="Mở chat"
            >
                <MessageCircle size={24} className="group-hover:animate-pulse" />
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full animate-ping"></div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full"></div>
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-6 right-4 sm:right-6 w-[calc(100%-2rem)] sm:w-96 h-[32rem] max-h-[calc(100dvh-3rem)]bg-card rounded-2xl shadow-2xl border border-border z-50 flex flex-col overflow-hidden transform animate-in slide-in-from-bottom-4 duration-300">
                    {/* Header */}
                    <div className="bg-primary p-4 flex items-center justify-between text-on-primary">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-on-primary/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                                <Bot size={20} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-lg text-on-primary">Hỗ trợ khách hàng</h2>
                                <p className="text-xs text-on-primary">Trực tuyến</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="w-8 h-8 hover:bg-on-primary/20 rounded-full flex items-center justify-center transition-colors duration-200"
                            aria-label="Đóng chat"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex ${
                                    message.sender === 'user' ? 'justify-end' : 'justify-start'
                                } animate-in slide-in-from-bottom-2 duration-300`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div
                                    className={`flex items-end space-x-2 max-w-[80%] ${
                                        message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                                    }`}
                                >
                                    <div
                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-on-primary text-sm font-medium ${
                                            message.sender === 'user'
                                                ? 'bg-accent'
                                                : 'bg-primary'
                                        }`}
                                    >
                                        {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                                    </div>
                                    <div
                                        className={`px-4 py-3 rounded-2xl shadow-sm ${
                                            message.sender === 'user'
                                                ? 'bg-accent text-on-accent rounded-br-sm'
                                                : 'bg-card text-foreground rounded-bl-sm border border-border'
                                        }`}
                                    >
                                        <p className="text-sm leading-relaxed">{message.text}</p>
                                        <p
                                            className={`text-xs mt-1 ${
                                                message.sender === 'user' ? 'text-on-accent' : 'text-muted-foreground'
                                            }`}
                                        >
                                            {message.timestamp.toLocaleTimeString('vi-VN', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Loading indicator */}
                        {isLoading && (
                            <div className="flex justify-start animate-in slide-in-from-bottom-2 duration-300">
                                <div className="flex items-end space-x-2 max-w-[80%]">
                                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary">
                                        <Bot size={16} />
                                    </div>
                                    <div className="px-4 py-3 bg-card rounded-2xl rounded-bl-sm shadow-sm border border-border">
                                        <TypingIndicator />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Form */}
                    <div className="p-4 bg-card border-t border-border">
                        <div className="flex space-x-3">
                            <input
                                type="text"
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                placeholder="Nhập tin nhắn của bạn..."
                                className="flex-1 px-4 py-3 border border-border rounded-full focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all duration-200 bg-background hover:bg-card"
                                disabled={isLoading}
                                onKeyPress={(e) => e.key === 'Enter' && handleSubmit(e)}
                            />
                            <button
                                onClick={handleSubmit}
                                disabled={isLoading || !inputMessage.trim()}
                                className="w-12 h-12 bg-primary hover:bg-accent disabled:bg-border text-on-primary rounded-full flex items-center justify-center transition-all duration-200 shadow-lg hover:shadow-xl disabled:cursor-not-allowed transform hover:scale-105 active:scale-95"
                            >
                                <Send size={18} className={isLoading ? 'animate-pulse' : ''} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Chatbot;
