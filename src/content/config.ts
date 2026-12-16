import { defineCollection, z } from 'astro:content';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().optional(), // <title> ≤60 ký tự khi title (H1) dài; không đổi H1/slug
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.enum(['kinh-dien', 'kien-thuc-bo-tro', 'video-chia-se']),
    subcategory: z.string().optional(),
    tags: z.array(z.string()).default([]),
    // Metadata thư viện — tạo tag tra cứu chéo
    author: z.string().optional(),   // tác giả / giảng sư (VD "Hòa thượng Thích Từ Thông")
    work: z.string().optional(),     // tác phẩm / tên kinh (VD "Chứng Đạo Ca")
    youtubePlaylist: z.string().optional(), // id playlist YouTube
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    source: z.string().optional(), // nguồn/bản quyền cho kinh sách công khai
    draft: z.boolean().default(false),
    // false = "đăng nhưng không index": vẫn online, vẫn trong tìm kiếm nội bộ (Pagefind + search-index.json),
    // nhưng có <meta robots="noindex, follow"> và bị loại khỏi sitemap. Canonical giữ nguyên. KHÔNG chặn bằng robots.txt.
    index: z.boolean().default(true),
  }),
});

const reference = defineCollection({
  type: 'content',
  schema: z.object({
    term: z.string(),
    type: z.enum(['thuat-ngu', 'dia-danh', 'nhan-vat', 'thoi-diem', 'tac-pham', 'tac-gia', 'giang-su']),
    types: z.array(z.enum(['thuat-ngu', 'dia-danh', 'nhan-vat', 'thoi-diem', 'tac-pham', 'tac-gia', 'giang-su'])).default([]),
    group: z.string().optional(),   // nhóm con Giáo lý (slug, xem TERM_GROUPS)
    image: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    summary: z.string(),            // mô tả ngắn (hiện ở trang tra cứu)
    posts: z.array(z.object({ slug: z.string(), title: z.string() })).default([]),  // bài có đề cập
    readingOrder: z.array(z.string()).optional(), // tác phẩm: thứ tự đọc (slug bài) khi bài không đánh số
    related: z.array(z.object({ label: z.string(), url: z.string() })).default([]), // kinh/bài liên quan
    updated: z.coerce.date().optional(),
    // Mở rộng (tùy chọn) — mục cũ không cần
    pali: z.string().optional(),
    sanskrit: z.string().optional(),
    // Chữ cổ: chuyển tự máy từ IAST bằng Aksharamukha (py 2.3), KHÔNG đánh tay
    brahmi: z.string().optional(),         // Pāḷi chữ Brāhmī (từ pali)
    siddham: z.string().optional(),        // Sanskrit chữ Siddhaṃ (từ sanskrit)
    devanagari: z.string().optional(),     // Sanskrit Devanagari (từ sanskrit)
    english: z.string().optional(),        // thuật ngữ tiếng Anh chuẩn
    han: z.string().optional(),
    hanViet: z.string().optional(),        // âm Hán Việt của han
    seoTitle: z.string().optional(),       // ≤60 ký tự, từ khoá đứng đầu
    seoDescription: z.string().optional(), // 140–160 ký tự, chứa từ khoá
    definition: z.string().optional(),
    origin: z.string().optional(),
    sources: z.array(z.object({ kinh: z.string(), ref: z.string().optional(), url: z.string().optional() })).default([]),
    stories: z.array(z.object({ title: z.string(), summary: z.string(), ref: z.string().optional(), slug: z.string().optional() })).default([]),
    relatedTerms: z.array(z.string()).default([]),
  }),
});

export const collections = { blog, reference };
