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

vi.spyOn(nodemailer, 'createTransport').mockImplementation(() => ({ sendMail }));
vi.spyOn(google.auth.OAuth2.prototype, 'getAccessToken').mockResolvedValue({ token: 'test-access-token' });
