import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import Loading from '../Loading/Loading';
import Chatbot from '../../utils/Chatbot/Chatbot';
import Messger from '../Messger/Messger';
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import { useStore } from '../../hooks/userStore';
import styles from './MainLayout.module.scss';

/** Layout chung cho mọi trang khách: Header + nội dung + Footer, một chỗ duy nhất. */
export function MainLayout() {
    const { dataUser } = useStore();
    const { pathname } = useLocation();

    // Chuyển trang thì cuộn về đầu để người dùng không đứng giữa trang mới.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return (
        <div className={styles.shell}>
            <a className="skip-link" href="#main-content">
                Bỏ qua điều hướng
            </a>
            <header className={styles.header}>
                <Header />
            </header>
            <main id="main-content" className={styles.main} tabIndex={-1}>
                {/* Key theo đường dẫn: đổi trang thì ErrorBoundary được dựng lại, không kẹt ở màn lỗi. */}
                <ErrorBoundary key={pathname}>
                    <Suspense fallback={<Loading />}>
                        <Outlet />
                    </Suspense>
                </ErrorBoundary>
            </main>
            <Chatbot />
            <footer>
                <Footer />
            </footer>
            {dataUser && dataUser._id && <Messger />}
        </div>
    );
}
