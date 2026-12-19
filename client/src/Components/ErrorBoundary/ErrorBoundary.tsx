import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Button, Result } from 'antd';

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

/** Chặn lỗi render để không bị trắng trang; chi tiết lỗi chỉ ghi log, không hiện cho người dùng. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Lỗi hiển thị giao diện:', error, info.componentStack);
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <Result
                status="error"
                title="Đã có lỗi xảy ra"
                subTitle="Trang không hiển thị được. Vui lòng tải lại trang hoặc quay về trang chủ."
                extra={[
                    <Button type="primary" key="reload" data-testid="error-reload" onClick={() => window.location.reload()}>
                        Tải lại trang
                    </Button>,
                    <Button key="home" data-testid="error-home" onClick={() => window.location.assign('/')}>
                        Về trang chủ
                    </Button>,
                ]}
            />
        );
    }
}
