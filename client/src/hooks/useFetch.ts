import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const request = axios.create({
    baseURL: import.meta.env.VITE_URL_API,
    withCredentials: true,
});

function useFetch<T = unknown>(url: string) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const response = await request.get(url);
            setData(response.data.metadata);
        } catch (err) {
            // TODO(ts): bug có sẵn — lỗi mạng (không có err.response) làm catch ném tiếp (chưa sửa trong đợt migrate)
            setError(err.response.data.message);
        } finally {
            setLoading(false);
        }
    }, [url]);

    useEffect(() => {
        // TODO(ts): bug có sẵn — setTimeout không bị huỷ khi unmount/đổi url (chưa sửa trong đợt migrate)
        setTimeout(() => {
            fetchData();
        }, 600);
    }, [url, fetchData]);

    const reFetch = useCallback(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, reFetch };
}

export default useFetch;
