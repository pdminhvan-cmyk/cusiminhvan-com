# Quy trình mỗi đợt (cho sub-agent mới, brief ngắn)

Repo: `workspace-builtwebsite/cusiminhvan-com`. Project: `workspace-main-agents/projects/cusiminhvan-deva-hanviet/`.
Đọc `ledger.md` (quy chuẩn + bài đã làm + "Tiếp theo"). KHÔNG production nếu Vũ chưa duyệt.

## 0. Chuẩn bị
1. `git checkout main && git pull`; `git checkout -b batch-N`.
2. Chọn bài: MN tiếp theo (15 bài) + MA/SA tiếp theo (10 bài) theo ledger.

## 1. Âm Hán-Việt — nguồn chuẩn hvdic.thivien.net
- KHÔNG mở trình duyệt. `node scripts/hvdic.js <các bài MA>` → fetch HTTP nhẹ, parse CHỈ dòng "Âm Hán Việt:" (không lấy Âm Nôm), cache `data/hvdic-cache.json`, nhịp ≥1.1 s.
- Chạy `node scripts/hvdic.test.js` trước (死 tử, 眼 nhãn, 不 bất, 頗 phả/không "phở", 割 cát/không "cắt"). Fail → dừng, sửa parser.
- Quy tắc âm (trong `scripts/hanviet.js`):
  - chữ hvdic 1 âm → dùng âm hvdic;
  - chữ đa âm → CHỈ theo `data/polyphone-context.json` (default + từ ghép). Ngoài bảng → giữ âm cũ (manual) và ghi vào danh sách chờ Vũ; KHÔNG tự chọn. Thêm chữ vào bảng chỉ khi Vũ duyệt hoặc có căn cứ ngữ cảnh rõ (ghi `review:true`).
  - Tên riêng/thuật ngữ cố định: `WORDS` trong hanviet.js; chữ ghép hiếm ［…］ → □ nếu không tra được.
- `node scripts/hvdiff.js <bài…>` → `hv-diff.md` (theo CHỮ: âm cũ | mới | số lần | ví dụ; danh sách chờ Vũ).

## 2. Áp
- `node scripts/batch.js dotN <file…>` (tên file trong src/content/blog; mn* → pali.js, ma*/sa* → hanviet.js). Batch tự kiểm strip = main 100%; hanviet kiểm số âm = số chữ (countErr phải 0).
- Chạy lại một bài MA: `git checkout main -- <file>` rồi batch lại (script không chèn trùng nhưng sẽ không sửa âm cũ).
- Pāḷi: đoạn không căn khớp VRI → tự bỏ qua, ghi log.

## 3. Kiểm & ghi
- `npm run build`; deploy preview: nạp `../.env-autoblog` (CLOUDFLARE_*), `node_modules\.bin\wrangler pages deploy dist --project-name=cusiminhvan-com --branch=preview-sample --commit-dirty=true`; curl mỗi bài 200 + có `pali-deva`/`class="hanviet"`.
- `node scripts/ledger.js "<tiêu đề đợt>" log-dotN-mn.json log-dotN-ma.json`; cập nhật dòng "Tiếp theo". Commit.
- Ghi file bằng edit tool / node fs (utf8). Cấm Set-Content/Out-File. Tìm bằng ripgrep.

## 4. Production (chỉ khi Vũ duyệt)
`git checkout main; git merge --no-ff batch-N`; build; wrangler `--branch=main`; chờ 60 s; curl 3 bài + `/does-not-exist` = 404; `git push origin main`.

## Lưu ý
- hanviet.js dừng (exit 3) nếu cache hvdic chưa phủ đủ chữ của bài → chạy hvdic.js xong mới batch.
