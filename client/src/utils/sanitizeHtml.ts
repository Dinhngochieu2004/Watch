import DOMPurify from 'dompurify';

/**
 * Làm sạch HTML trước khi đưa vào dangerouslySetInnerHTML.
 * Nội dung bài viết và mô tả sản phẩm do trình soạn thảo TinyMCE tạo rồi lưu DB,
 * nên vẫn phải lọc trước khi render: nếu không, bất cứ ai ghi được nội dung đó
 * đều chèn được script chạy trên chính origin của trang.
 */
export function sanitizeHtml(html?: string | null): string {
    if (!html) return '';
    return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}
