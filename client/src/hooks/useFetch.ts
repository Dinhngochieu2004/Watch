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
            setError(null);
        } catch (err: any) {
            setError(err?.response?.data?.message ?? err?.message ?? 'Lỗi mạng');
        } finally {
            setLoading(false);
        }
    }, [url]);

    useEffect(() => {
        const t = setTimeout(() => {
            fetchData();
        }, 600);
        return () => clearTimeout(t);
    }, [url, fetchData]);

    const reFetch = useCallback(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, reFetch };
}

export default useFetch;
