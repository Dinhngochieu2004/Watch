import classNames from 'classnames/bind';
import styles from './Register.module.scss';


import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from '@react-oauth/google';

import { UserOutlined, LockOutlined, PhoneOutlined, HomeOutlined, MailOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';

import { Form, Input, Button, Row, Col, message } from 'antd';
import { useEffect, useState } from 'react';
import { Logo } from '../../Components/Logo/Logo';

import { requestRegister, requestLoginGoogle } from '../../config/request';

const cx = classNames.bind(styles);

interface RegisterValues {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    password: string;
    confirmPassword: string;
}

function Register() {
    useEffect(() => {
        document.title = 'Đăng ký tài khoản';
    }, []);

    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const onFinish = async (values: RegisterValues) => {
        setSubmitting(true);
        try {
            await requestRegister(values);
            setTimeout(() => {
                window.location.reload();
            }, 2000);
            navigate('/');
            message.success('Đăng ký thành công!');
        } catch (error) {
            message.error(error?.response?.data?.message ?? 'Đăng ký thất bại!');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSuccess = async (response: CredentialResponse) => {
        const { credential } = response;
        if (!credential) {
            message.error('Không nhận được Google credential');
            return;
        }
        try {
            const res = await requestLoginGoogle(credential);
            message.success(res?.message ?? 'Đăng nhập Google thành công');
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            navigate('/');
        } catch (error: any) {
            message.error(error?.response?.data?.message ?? 'Đăng nhập bằng Google thất bại. Vui lòng thử lại!');
        }
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('main')}>
                <div className={cx('brand')}>
                    <Logo />
                </div>
                <Form name="register-form" className={cx('login-form')} onFinish={onFinish}>
                    <h1>Đăng ký</h1>
                    <Form.Item name="fullName" rules={[{ required: true, message: 'Vui lòng nhập họ tên!' }]}>
                        <Input prefix={<UserOutlined />} placeholder="Họ và tên" size="large" />
                    </Form.Item>

                    <Form.Item
                        name="email"
                        rules={[
                            { required: true, message: 'Vui lòng nhập email!' },
                            { type: 'email', message: 'Email không hợp lệ!' },
                        ]}
                    >
                        <Input prefix={<MailOutlined />} placeholder="Email" size="large" />
                    </Form.Item>

                    <Form.Item
                        name="phone"
                        rules={[
                            { required: true, message: 'Vui lòng nhập số điện thoại!' },
                            { pattern: /^[0-9]{10}$/, message: 'Số điện thoại không hợp lệ!' },
                        ]}
                    >
                        <Input prefix={<PhoneOutlined />} placeholder="Số điện thoại" size="large" />
                    </Form.Item>

                    <Form.Item name="address" rules={[{ required: true, message: 'Vui lòng nhập địa chỉ!' }]}>
                        <Input prefix={<HomeOutlined />} placeholder="Địa chỉ" size="large" />
                    </Form.Item>

                    <Form.Item
                        name="password"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mật khẩu!' },
                            { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' },
                        ]}
                    >
                        <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" size="large" />
                    </Form.Item>

                    <Form.Item
                        name="confirmPassword"
                        dependencies={['password']}
                        rules={[
                            { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue('password') === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                                },
                            }),
                        ]}
                    >
                        <Input.Password prefix={<LockOutlined />} placeholder="Xác nhận mật khẩu" size="large" />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className={cx('register-button')}
                            size="large"
                            loading={submitting}
                            data-testid="register-submit"
                            block
                        >
                            Đăng ký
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
                                    Đã có tài khoản?{' '}
                                    <Link to="/login" className={cx('register-link')}>
                                        Đăng nhập ngay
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

export default Register;
