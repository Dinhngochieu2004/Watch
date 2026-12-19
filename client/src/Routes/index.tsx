import { lazy } from 'react';
import type { ReactElement } from 'react';
import App from '../App';
import { RequireLogin } from '../Components/RequireLogin/RequireLogin';

// Trang đầu (App) nạp ngay; các trang còn lại tách chunk và nạp khi cần.
const IndexDashBroad = lazy(() => import('../Pages/Admin'));
const LoginUser = lazy(() => import('../Pages/LoginUser/LoginUser'));
const Register = lazy(() => import('../Pages/Register/Register'));
const DetailProduct = lazy(() => import('../Pages/DetailProduct/DetailProduct'));
const Category = lazy(() => import('../Pages/Category/Category'));
const CartUser = lazy(() => import('../Pages/Cart/CartUser'));
const CheckOut = lazy(() => import('../Pages/CheckOut/CheckOut'));
const PaymentSuccess = lazy(() => import('../Pages/PaymentSuccess/PaymentSuccess'));
const InfoUser = lazy(() => import('../Pages/InfoUser/InfoUser'));
const ForgotPassword = lazy(() => import('../Pages/ForgotPassword/ForgotPassword'));
const Blogs = lazy(() => import('../Pages/Blogs/Blogs'));
const DetailBlog = lazy(() => import('../Pages/DetailBlog/DetailBlog'));

export interface PublicRoute {
    path: string;
    component: ReactElement;
}

/** Trang khách: dùng chung MainLayout (Header + Footer). */
export const layoutRoutes: PublicRoute[] = [
    { path: '/', component: <App /> },
    { path: '/login', component: <LoginUser /> },
    { path: '/register', component: <Register /> },
    { path: '/product/:id', component: <DetailProduct /> },
    { path: '/category/:id', component: <Category /> },
    { path: '/cart', component: <CartUser /> },
    { path: '/checkout', component: <RequireLogin><CheckOut /></RequireLogin> },
    { path: '/payments/:id', component: <PaymentSuccess /> },
    { path: '/profile', component: <RequireLogin><InfoUser /></RequireLogin> },
    { path: '/forgot-password', component: <ForgotPassword /> },
    { path: '/orders', component: <RequireLogin><InfoUser /></RequireLogin> },
    { path: '/blogs', component: <Blogs /> },
    { path: '/blogs/:id', component: <DetailBlog /> },
];

/** Trang quản trị: có khung riêng (Sider + Header admin), không dùng MainLayout. */
export const standaloneRoutes: PublicRoute[] = [{ path: '/admin', component: <IndexDashBroad /> }];
