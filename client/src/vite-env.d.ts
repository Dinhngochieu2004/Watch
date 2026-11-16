/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_URL_API: string;
    readonly VITE_URL_IMAGE_API: string;
    readonly VITE_SECRET_CRYPTO: string;
    readonly VITE_CLIENT_ID: string;
    readonly VITE_GOONG_API_KEY: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
