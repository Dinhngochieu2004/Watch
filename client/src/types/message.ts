// Dữ liệu JSON API trả về: danh sách cuộc hội thoại admin (GET /api/message/get-all-message).
export interface MessageUser {
    senderId: string;
    fullName: string;
    avatar?: string;
    isOnline?: boolean;
    lastLoginAt?: string;
    latestMessage?: string;
    latestAt?: string;
    unreadMessage?: number;
    id?: string;
}
