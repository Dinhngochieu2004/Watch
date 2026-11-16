import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import { requestRefreshToken } from './request';

export class ApiClient {
    baseURL: string;
    axiosInstance: AxiosInstance;
    isRefreshing: boolean;
    failedQueue: { resolve: (value?: unknown) => void; reject: (reason?: unknown) => void }[];

    constructor(baseURL?: string) {
        this.baseURL = baseURL || import.meta.env.VITE_URL_API || '';
        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            timeout: 10000,
            withCredentials: true,
        });

        this.isRefreshing = false;
        this.failedQueue = [];

        this.setupInterceptors();
    }

    setupInterceptors() {
        // Request interceptor
        this.axiosInstance.interceptors.request.use(
            (config) => config,
            (error) => Promise.reject(error),
        );

        // Response interceptor
        this.axiosInstance.interceptors.response.use(
            (response) => response,
            async (error: AxiosError) => {
                const originalRequest = error.config;
                if (error.response?.status === 401 && !originalRequest._retry) {
                    if (!this.isLoggedIn()) {
                        this.handleAuthFailure();
                        return Promise.reject(error);
                    }

                    if (this.isRefreshing) {
                        return new Promise((resolve, reject) => {
                            this.failedQueue.push({ resolve, reject });
                        })
                            .then(() => this.axiosInstance(originalRequest))
                            .catch((err) => Promise.reject(err));
                    }

                    originalRequest._retry = true;
                    this.isRefreshing = true;

                    try {
                        await this.refreshToken();
                        this.processQueue(null);
                        return this.axiosInstance(originalRequest);
                    } catch (refreshError) {
                        this.processQueue(refreshError);
                        this.handleAuthFailure();
                        return Promise.reject(refreshError);
                    } finally {
                        this.isRefreshing = false;
                    }
                }

                return Promise.reject(error);
            },
        );
    }

    async refreshToken() {
        try {
            await requestRefreshToken();
            console.log('Token refreshed successfully');
        } catch (error) {
            console.error('Failed to refresh token:', error);
            throw error;
        }
    }

    processQueue(error) {
        this.failedQueue.forEach(({ resolve, reject }) => {
            if (error) {
                reject(error);
            } else {
                resolve();
            }
        });

        this.failedQueue = [];
    }

    handleAuthFailure() {
        this.logout().finally(() => {
            window.location.href = '/login';
        });
    }

    isLoggedIn() {
        return Cookies.get('logged') === '1';
    }

    async logout() {
        try {
            // TODO(ts): BUG-16 gọi '/api/users/logout' nhưng route server là '/api/logout' (404); giữ nguyên, không sửa trong đợt migrate
            await this.axiosInstance.get('/api/users/logout');
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    checkAuthStatus() {
        return this.isLoggedIn();
    }

    get(url: string, config?: AxiosRequestConfig) {
        return this.axiosInstance.get(url, config);
    }

    post(url: string, data?: unknown, config?: AxiosRequestConfig) {
        return this.axiosInstance.post(url, data, config);
    }

    put(url: string, data?: unknown, config?: AxiosRequestConfig) {
        return this.axiosInstance.put(url, data, config);
    }

    delete(url: string, config?: AxiosRequestConfig) {
        return this.axiosInstance.delete(url, config);
    }

    patch(url: string, data?: unknown, config?: AxiosRequestConfig) {
        return this.axiosInstance.patch(url, data, config);
    }
}

// Export instance
export const apiClient = new ApiClient();
