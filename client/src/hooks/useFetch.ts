import { useState, useEffect, useCallback, useRef } from 'react';

import { apiClient } from '../config/axiosClient';

function useFetch<T = unknown>(url: string) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Mỗi lần gọi tăng lên một. Phản hồi của lần gọi cũ về sau lần mới thì bị bỏ,
    // trước đây nó ghi đè dữ liệu mới hơn khi url đổi nhanh.
    const requestIdRef = useRef(0);

    const fetchData = useCallback(async () => {
        const requestId = ++requestIdRef.current;
        setLoading(true);
        try {
            const response = await apiClient.get(url);
            if (requestId !== requestIdRef.current) return;
            // Thân phản hồi thiếu metadata thì giữ null, không để undefined lọt ra
            // rồi caller gọi .map/.length trên đó.
            setData((response.data?.metadata ?? null) as T | null);
            setError(null);
        } catch (err: any) {
            if (requestId !== requestIdRef.current) return;
            setError(err?.response?.data?.message ?? err?.message ?? 'Lỗi mạng');
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [url]);

    useEffect(() => {
        const idRef = requestIdRef;
        const t = setTimeout(() => {
            fetchData();
        }, 600);
        return () => {
            clearTimeout(t);
            // Rời component hoặc đổi url: bỏ phản hồi đang bay để không setState sau unmount.
            idRef.current++;
        };
    }, [url, fetchData]);

    const reFetch = useCallback(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, reFetch };
}

export default useFetch;
