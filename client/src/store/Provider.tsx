import Context from './Context';
import cookies from 'js-cookie';
import { requestAuth, requestGetAllCategory, requestGetCart } from '../config/request';

import { useEffect, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import type { AuthUser, CartData, Category, ChatMessage } from '../types/store';

export function Provider({ children }: { children: ReactNode }) {
    const [dataUser, setDataUser] = useState<AuthUser>({});
    const [dataCart, setDataCart] = useState<CartData>({});
    const [newMessageAdmin, setNewMessageAdmin] = useState<ChatMessage>({});
    const [newMessageUser, setNewMessageUser] = useState<ChatMessage>({});
    const [category, setCategory] = useState<Category[]>([]);

    const token = cookies.get('logged');

    const getAuthUser = async () => {
        try {
            const res = await requestAuth();
            // State khởi tạo là {}; giữ đúng shape đó khi thân phản hồi thiếu metadata,
            // nếu không dataUser._id ở nhiều component sẽ nổ.
            setDataUser(res?.metadata ?? {});
        } catch (error) {
            console.error('Failed to fetch auth user:', error);
            setDataUser({});
        }
    };

    const getCart = async () => {
        try {
            const res = await requestGetCart();
            setDataCart(res?.metadata ?? {});
        } catch (error) {
            console.error('Failed to fetch cart:', error);
            setDataCart({});
        }
    };

    const fetchCategory = async () => {
        try {
            const res = await requestGetAllCategory();
            setCategory(Array.isArray(res?.metadata) ? res.metadata : []);
        } catch {
            setCategory([]);
        }
    };

    useEffect(() => {
        if (!dataUser._id) return;

        const socket = io(import.meta.env.VITE_URL_API, {
            withCredentials: true, // Cho phép gửi cookie
        });

        socket.on('newMessage', (message) => {
            setNewMessageAdmin(message);
        });

        socket.on('allUserOnline', (users) => {
            console.log(users);
        });

        socket.on('newMessageUser', (message) => {
            setNewMessageUser(message);
        });

        return () => {
            socket.disconnect();
        };
    }, [dataUser, dataUser._id]);

    useEffect(() => {
        if (token !== '1') return;

        const fetchData = async () => {
            try {
                await getAuthUser();
                await getCart();
            } catch (error) {
                console.log(error);
            }
        };

        fetchData();
    }, [token]);

    useEffect(() => {
        fetchCategory();
    }, []);

    return (
        <Context.Provider
            value={{ dataUser, getAuthUser, dataCart, getCart, newMessageAdmin, newMessageUser, category }}
        >
            {children}
        </Context.Provider>
    );
}
