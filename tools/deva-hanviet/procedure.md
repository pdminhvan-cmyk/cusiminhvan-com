# Quy trình mỗi đợt (cho sub-agent mới, brief ngắn)

Repo: `workspace-builtwebsite/cusiminhvan-com`. Project: `workspace-main-agents/projects/cusiminhvan-deva-hanviet/`.
Đọc `ledger.md` (dòng đầu `NEXT:` + mục AUTO "Trạng thái chạy liên tục" + OPEN ITEMS).

## CHẠY LIÊN TỤC (Vũ, 2026-11-25 23:38) — `node scripts/cycle.js`
- Mỗi lần chạy = 1 đợt (15 MN + 10 MA/SA kế tiếp), resume được (state.json; bài `done` có commit riêng `batch-N: <file>` nên không thêm trùng).
- Đợt đạt TOÀN BỘ kiểm tra → production luôn, không chờ duyệt. Được sửa MARKUP gốc (thẻ lồng) nếu text-content trước/sau trùng 100%.
- Thứ tự (fail-closed): từng bài (build-db → apply → strip-check 100% → số âm = số chữ → commit → ledger) → fixtemp (thay □/âm tạm bằng âm hvdic 1 âm, chỉ trong phần THÊM) → `npm run build` → preview + curl mọi bài → tag `pre-batch-N` → merge main → build → wrangler prod → **VERIFY production (3 bài + 404) RỒI MỚI `git push`**. Verify lỗi → rollback main về tag + deploy lại, KHÔNG push.
- Bài lỗi → bỏ riêng bài (ghi `skipFiles`). Đợt lỗi → bỏ đợt; 2 đợt liền lỗi → DỪNG.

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

## 1b. DB (thay cho bước hvdic, từ 2026-11-25 23:30)
- `node scripts/build-db.js <đường dẫn các bài MA/SA>` → nạp chữ mới vào `data/hanviet-db.json` (manual > polyphone > hvdic > Thiều Chửu offline). KHÔNG tra hvdic hàng loạt; chữ khó do crawler nền tra (xem ledger "DB Hán-Việt + crawler").
- Ghi DB chỉ qua `scripts/db.js` (lock + atomic).

## 2. Áp
- `node scripts/batch.js dotN <file…>` (tên file trong src/content/blog; mn* → pali.js, ma*/sa* → hanviet.js). Batch tự kiểm strip = main 100%; hanviet kiểm số âm = số chữ (countErr phải 0).
- Chạy lại một bài MA: `git checkout main -- <file>` rồi batch lại (script không chèn trùng nhưng sẽ không sửa âm cũ).
- Pāḷi: đoạn không căn khớp VRI → tự bỏ qua, ghi log.

## 3. Kiểm & ghi
- `npm run build`; deploy preview: nạp `../.env-autoblog` (CLOUDFLARE_*), `node_modules\.bin\wrangler pages deploy dist --project-name=cusiminhvan-com --branch=preview-sample --commit-dirty=true`; curl mỗi bài 200 + có `pali-deva`/`class="hanviet"`.
- `node scripts/ledger.js "<tiêu đề đợt>" log-dotN-mn.json log-dotN-ma.json`; cập nhật dòng "Tiếp theo". Commit.
- Ghi file bằng edit tool / node fs (utf8). Cấm Set-Content/Out-File. Tìm bằng ripgrep.

## 4. Production — FAIL-CLOSED
Bất kỳ lỗi nào (strip-check, countErr≠0, build exit≠0, curl preview) → dừng, KHÔNG deploy; bỏ riêng bài lỗi (`git checkout main -- <file>`) thì được, ghi ledger. Trước merge: `git tag pre-batch-N main`. Wrangler lỗi → không push; thử lại 1 lần. Push chỉ sau khi verify xong.
 (chỉ khi Vũ duyệt)
`git checkout main; git merge --no-ff batch-N`; build; wrangler `--branch=main`; chờ 60 s; curl 3 bài + `/does-not-exist` = 404; `git push origin main`.

## Lưu ý
- hanviet.js dừng (exit 3) nếu cache hvdic chưa phủ đủ chữ của bài → chạy hvdic.js xong mới batch.
