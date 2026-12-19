import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Button, Result } from 'antd';
import { layoutRoutes, standaloneRoutes } from './Routes/index';

import { Provider } from './store/Provider';
import { ThemeProvider } from './store/ThemeProvider';
import { MainLayout } from './Components/Layout/MainLayout';
import { ErrorBoundary } from './Components/ErrorBoundary/ErrorBoundary';
import Loading from './Components/Loading/Loading';
import './App.css';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ThemeProvider>
            <Provider>
                <Router>
                    <Routes>
                        <Route element={<MainLayout />}>
                            {layoutRoutes.map((item) => (
                                <Route key={item.path} path={item.path} element={item.component} />
                            ))}
                            <Route
                                path="*"
                                element={
                                    <Result
                                        status="404"
                                        title="404"
                                        subTitle="Trang bạn tìm không tồn tại."
                                        extra={
                                            <Link to="/">
                                                <Button type="primary">Về trang chủ</Button>
                                            </Link>
                                        }
                                    />
                                }
                            />
                        </Route>
                        {standaloneRoutes.map((item) => (
                            <Route
                                key={item.path}
                                path={item.path}
                                element={
                                    <ErrorBoundary>
                                        <Suspense fallback={<Loading />}>{item.component}</Suspense>
                                    </ErrorBoundary>
                                }
                            />
                        ))}
                    </Routes>
                </Router>
            </Provider>
        </ThemeProvider>
    </StrictMode>,
);
