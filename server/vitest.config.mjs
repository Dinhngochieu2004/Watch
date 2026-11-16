import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        globalSetup: ['tests/setup/global-setup.mjs'],
        setupFiles: ['tests/setup/server.mjs'],
        pool: 'forks',
        poolOptions: {
            forks: {
                singleFork: true,
            },
        },
        isolate: false,
        fileParallelism: false,
        testTimeout: 30000,
        hookTimeout: 120000,
    },
});
