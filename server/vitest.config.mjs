import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        pool: 'forks',
        // Mỗi file test một process riêng: mongoose là singleton, dùng chung process thì
        // model bị biên dịch lại và ném OverwriteModelError.
        poolOptions: {
            forks: {
                singleFork: false,
                isolate: true,
            },
        },
        fileParallelism: false,
        coverage: { provider: 'v8', include: ['src/**/*.ts'] },
        testTimeout: 30000,
        hookTimeout: 120000,
    },
});
