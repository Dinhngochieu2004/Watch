import { useEffect } from 'react';
import HomePage from './Components/HomePage/HomePage';

// Trang chủ. Header, Footer, chatbot do MainLayout cấp.
function App() {
    useEffect(() => {
        document.title = 'Đồng Hồ Chính Hãng | Miễn Phí Giao Hàng & Bảo Hành Dài Hạn';
    }, []);

    return <HomePage />;
}

export default App;
