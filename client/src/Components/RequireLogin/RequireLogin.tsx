import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import cookies from 'js-cookie';

/** Chuyển khách chưa đăng nhập về /login thay vì hiện form rỗng (cookie `logged` do server đặt). */
export function RequireLogin({ children }: { children: ReactElement }) {
    if (cookies.get('logged') !== '1') return <Navigate to="/login" replace />;
    return children;
}
