import { useState, useEffect } from 'react'; // import thu vien

function useDebounce<T>(value: T, delay: number): T {
    // tao hook useDebounce
    const [debounceValue, setDebounceValue] = useState(value); // tao state

    useEffect(() => {
        // tao effect
        const handler = setTimeout(() => setDebounceValue(value), delay); // xét thời gian gọi API
        return () => clearTimeout(handler); // clear timeout
    }, [value, delay]);
    return debounceValue; // trả về value để gọi api
}

export default useDebounce; // export hook
