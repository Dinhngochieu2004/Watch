// Logger có level, thay cho console.log rải rác. Không dùng dependency mới.
// Chỉ ghi thông điệp và tên lỗi, không ghi object chứa dữ liệu nhạy cảm (mật khẩu, OTP, thẻ).
type Level = 'info' | 'warn' | 'error';

function write(level: Level, message: string, error?: unknown) {
    const detail = error instanceof Error ? ` | ${error.name}: ${error.message}` : error ? ` | ${String(error)}` : '';
    const line = `${new Date().toISOString()} [${level.toUpperCase()}] ${message}${detail}`;
    const out = level === 'info' ? process.stdout : process.stderr;
    out.write(`${line}\n`);
}

export const logger = {
    info: (message: string) => write('info', message),
    warn: (message: string, error?: unknown) => write('warn', message, error),
    error: (message: string, error?: unknown) => write('error', message, error),
};
