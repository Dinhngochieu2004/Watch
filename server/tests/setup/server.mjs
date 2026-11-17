import './node-compat.mjs';
import './env.mjs';
import './mocks.mjs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { register } from 'tsx/cjs/api';

const require = createRequire(import.meta.url);
const PORT = 3000;

function waitForPort(port, timeoutMs = 60000) {
    const deadline = Date.now() + timeoutMs;
    return new Promise((resolve, reject) => {
        const attempt = () => {
            const socket = net.connect(port, '127.0.0.1');
            socket.once('connect', () => {
                socket.end();
                resolve();
            });
            socket.once('error', (error) => {
                socket.destroy();
                if (Date.now() > deadline) return reject(new Error(`Cổng ${port} không mở: ${error.message}`));
                setTimeout(attempt, 100);
            });
        };
        attempt();
    });
}

// Nạp server.js đúng một lần cho cả suite (isolate: false chạy lại setupFile cho mỗi file test).
if (!globalThis.__watchServerLoaded) {
    globalThis.__watchServerLoaded = true;
    // Hook CJS của tsx: khi các file trong src chuyển dần sang .ts, server.js vẫn require được chúng.
    register();
    require('../../src/server.ts');
}

const mongoose = require('mongoose');
await mongoose.connection.asPromise();
await waitForPort(PORT);
