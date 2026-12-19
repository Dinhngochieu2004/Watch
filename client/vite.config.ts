import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
    server: {
    allowedHosts: ['clean-caloric-confusing.ngrok-free.dev'],
    // Trình duyệt qua ngrok không với tới localhost:3001, nên proxy API cùng origin.
    proxy: {
      '/api': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
      '/socket.io': { target: 'http://localhost:3001', ws: true },
    },
  },
    plugins: [react(), tailwindcss()],
});
