# cusi-admin (online) — admin.cusiminhvan.com

Admin cho cusiminhvan.com chạy 100% trên Cloudflare Worker + GitHub, không cần VPS/máy bật.

```
iPhone ─► Cloudflare Access (Gmail OTP) ─► Worker cusi-admin ─► GitHub API (commit main / automation/queue)
                                              │                      └─► Actions `deploy` (site) — như cũ
                                              └─► workflow_dispatch ai-article ─► Gemini viết → lint corpus → Claude soát → gen-hero → commit queue
```

- `src/worker.js` — giao diện (server-render, mobile-first) + route.
- `src/github.js` — đọc qua GraphQL; ghi bằng `createCommitOnBranch` + `expectedHeadOid` + so SHA từng file (lệch → 409, không ghi đè).
- `src/guards.js` — whitelist đường dẫn, chặn pubDate tương lai trong `src/content/blog`, chuyển queue→blog.
- `src/access.js` — kiểm JWT Cloudflare Access (chữ ký RS256, aud, iss, exp, email).
- `ai/write-article.mjs` — job AI (chạy trong Actions).
- `ci/*.yml` — bản workflow, copy vào `.github/workflows/` (xem SETUP-OWNER.md).
- Test: `npm test` (node:test, không cần cài gì).

Luật: không wrangler trên máy; site chỉ deploy bằng push → Actions `deploy`. Worker chỉ ghi được các path trong whitelist (bài, thuật ngữ, queue, PLAN.csv, menu/footer/giới thiệu, config danh mục, ảnh hero).

Tính năng so với bản cũ: giữ sửa bài/thuật ngữ/menu/footer/giới thiệu/danh mục (sửa file thô, có kiểm JSON/frontmatter), đổi hero (ảnh cắt 1200×675 ngay trên trình duyệt), xem hàng đợi + xuất bản lô, tạo bài vào hàng đợi, chạy job AI + xem trạng thái.
Chưa port: kho nguồn kinh/OCR, cặp song tạng MN↔MA, build xem trước (preview Astro) — cần máy/CPU dài, để ở máy cũ hoặc làm workflow riêng sau.
