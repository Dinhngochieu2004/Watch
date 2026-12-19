import classNames from 'classnames/bind';
import styles from './LoginUser.module.scss';


import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from '@react-oauth/google';

import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';

import { Form, Input, Button, Row, Col, message } from 'antd';
import { useEffect, useState } from 'react';
import { Logo } from '../../Components/Logo/Logo';

import { requestLogin, requestLoginGoogle } from '../../config/request';

const cx = classNames.bind(styles);

interface LoginValues {
    email: string;
    password: string;
}

function LoginUser() {
    useEffect(() => {
        document.title = 'Đăng nhập tài khoản';
    }, []);

    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);

    const onFinish = async (values: LoginValues) => {
        setSubmitting(true);
        try {
            await requestLogin(values);
            message.success('Đăng nhập thành công!');
            navigate('/');
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } catch (error) {
            message.error(error.response?.data?.message || 'Đăng nhập thất bại!');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSuccess = async (response: CredentialResponse) => {
        const { credential } = response; // Nhận ID Token từ Google
        try {
            const res = await requestLoginGoogle(credential);
            message.success(res.message);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            navigate('/');
        } catch (error) {
            if (error.response && error.response.data && error.response.data.message) {
                message.error(error.response.data.message);
            } else {
                message.error('Đăng nhập bằng Google thất bại. Vui lòng thử lại!');
            }
        }
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('main')}>
                <div className={cx('brand')}>
                    <Logo />
                </div>
                <Form name="login-form" className={cx('login-form')} onFinish={onFinish}>
                    <h1>Đăng nhập</h1>
                    <Form.Item
                        name="email"
                        rules={[
                            {
                                required: true,
                                message: 'Vui lòng nhập email!',
                            },
                            {
                                type: 'email',
                                message: 'Email không hợp lệ!',
                            },
                        ]}
                    >
                        <Input prefix={<UserOutlined />} placeholder="Email" size="large" autoComplete="email" data-testid="login-email" />
                    </Form.Item>

                    <Form.Item
                        name="password"
                        rules={[
                            {
                                required: true,
                                message: 'Vui lòng nhập mật khẩu!',
                            },
                        ]}
                    >
                        <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="Mật khẩu"
                            size="large"
                            autoComplete="current-password"
                            data-testid="login-password"
                        />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className={cx('login-button')}
                            size="large"
                            loading={submitting}
                            data-testid="login-submit"
                            block
                        >
                            Đăng nhập
                        </Button>
                    </Form.Item>

                    <div className={cx('google-box')}>
                        <GoogleOAuthProvider clientId={import.meta.env.VITE_CLIENT_ID}>
                            <GoogleLogin
                                onSuccess={handleSuccess}
                                onError={() => message.error('Đăng nhập bằng Google thất bại. Vui lòng thử lại!')}
                            />
                        </GoogleOAuthProvider>
                    </div>

                    <div className={cx('form-footer')}>
                        <Row justify="space-between" align="middle">
                            <Col>
                                <Link to="/forgot-password" className={cx('forgot-password')}>
                                    Quên mật khẩu?
                                </Link>
                            </Col>
                            <Col>
                                <span className={cx('register-text')}>
                                    Chưa có tài khoản?{' '}
                                    <Link to="/register" className={cx('register-link')}>
                                        Đăng ký ngay
                                    </Link>
                                </span>
                            </Col>
                        </Row>
                    </div>
                </Form>
            </div>
        </div>
    );
}

export default LoginUser;
