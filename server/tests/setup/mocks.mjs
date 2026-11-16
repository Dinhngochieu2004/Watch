import { createRequire } from 'node:module';
import { vi } from 'vitest';

// Server nạp module bằng require(), nên mock trên đúng đối tượng module của require gốc (vi.mock không chặn được).
const require = createRequire(import.meta.url);
const nodemailer = require('nodemailer');
const { google } = require('googleapis');

export const sentMails = [];

export const sendMail = vi.fn(async (options) => {
    sentMails.push(options);
    return { messageId: `test-${sentMails.length}` };
});

// Gán thẳng, không dùng vi.spyOn: vitest gọi vi.restoreAllMocks() sau mỗi file test, còn module này chỉ nạp
// một lần (isolate: false), nên spy sẽ mất từ file thứ hai và test OTP gọi Google thật.
// sendMail (vi.fn có implementation) vẫn chạy implementation gốc sau khi bị restore.
nodemailer.createTransport = () => ({ sendMail });
google.auth.OAuth2.prototype.getAccessToken = async () => ({ token: 'test-access-token' });
