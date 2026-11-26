# Ledger — cusiminhvan.com: Devanagari (Pāḷi) + phiên âm Hán-Việt (A-hàm)

Repo: `workspace-builtwebsite/cusiminhvan-com`, branch `sample-deva-hanviet`. Chỉ deploy `--branch=preview-sample`. Chưa merge main.

## Quy chuẩn (Vũ đã duyệt)
- CHỈ THÊM. Kiểm tra mỗi bài: xoá phần thêm (`<p class="pali-deva">`, `<p class="hanviet">`, `<span class="deva">… </span>`, ` <span class="hanviet-inline">(…)</span>`) → phải trùng 100% `git show main:`.
- Pāḷi: khối trích → `<p class="pali-deva" lang="pi-Deva">` ngay trên `<p class="pali">`; giải thích → `<span class="deva" lang="pi-Deva">…</span> *latin*`.
  - Nguồn: VRI Chaṭṭha Saṅgāyana XML (github.com/VipassanaTech/tipitaka-xml, `deva/` + `romn/` s0201m/s0202m/s0203m.mul.xml). Deva và romn khớp 1-1 theo token trong từng sutta.
  - Map số VRI↔SuttaCentral cho MN: đồng nhất (MN1–50 = s0201m sutta 1–50, MN51–100 = s0202m, MN101–152 = s0203m; đã kiểm 152/152 tách được, số token deva = romn).
  - Căn đoạn: mốc 4 từ đầu + 4 từ cuối, khoảng cách sửa từ ≤ max(2, 6%). Không đạt → bỏ qua đoạn, ghi log.
  - Từ inline: lấy dạng VRI nếu có trong sutta; không có → chuyển tự xác định Latinh→Devanagari theo bảng VRI (script `pali.js`, hàm `tr`). Bỏ qua Sanskrit (ṣ/ś/ṛ, karma…), tiếng Anh.
- Hán: khối `<p class="han">` → `<p class="hanviet"><strong>Phiên âm Hán-Việt:</strong> …</p>` ngay dưới; inline `<span class="han">X</span>` → thêm ` <span class="hanviet-inline">(…)</span>` trừ khi âm HV đã có trong ±100 ký tự.
  - Từ điển: `data/manual.txt` + `data/manual2.txt` (đã duyệt tay) > quy tắc từ ghép `WORDS` trong `hanviet.js` > `data/corpus-hanviet.json` > Unihan kVietnamese (`data/unihan-vi.json`, đã rà và sửa các âm Nôm sai trong đợt 1).
  - 令=lệnh, 端正=đoan chính, 安隱=an ổn, 墮=đọa, 命=mạng, 數數=sác sác; sau dấu hai chấm viết thường; đầu câu và sau “ ‘ viết hoa; tên riêng lấy dạng có gạch nối trong chính bài.
  - Số âm = số chữ Hán (kiểm tự động). Chữ không có trong từ điển → "□" (đánh dấu tạm, cần bổ sung).
- **Đợt sau:** chạy `node scripts/batch.js <tên> <file…>`; xem `log-<tên>.json` mục `auto` (âm lấy từ Unihan/corpus chưa duyệt tay) → rà, sửa vào `manual2.txt`, chạy lại (checkout main các file MA trước).

## Đã làm trước
- Mẫu: MN135, MA170 (commit 43d1f9f, 4800921).

## Đợt 1 (2026-11-25): MN1–15 + MA9,10,14,19,26,27,28,30,31,32

| Bài | Khối thêm | Khối bỏ qua | Inline thêm | Strip=main |
|---|---|---|---|---|
| mn1-kinh-phap-mon-can-ban.md | 22 | 0 | 15 | ✔ |
| mn2-kinh-tat-ca-cac-lau-hoac-sabbasava.md | 11 | 2 | 13 | ✔ |
| mn3-kinh-thua-tu-phap-dhammadayada.md | 10 | 0 | 13 | ✔ |
| mn4-kinh-so-hai-khiep-dam-bhayabherava.md | 18 | 0 | 13 | ✔ |
| mn5-kinh-khong-ue-nhiem-anangana.md | 19 | 2 | 8 | ✔ |
| mn6-kinh-uoc-nguyen-akankheyya.md | 10 | 10 | 18 | ✔ |
| mn7-kinh-vi-du-tam-vai-vattha.md | 11 | 3 | 28 | ✔ |
| mn8-kinh-doan-giam-sallekha.md | 17 | 2 | 26 | ✔ |
| mn9-kinh-chanh-tri-kien-sammaditthi.md | 8 | 13 | 29 | ✔ |
| mn10-kinh-niem-xu-satipatthana.md | 16 | 5 | 25 | ✔ |
| mn11-tieu-kinh-su-tu-hong-culasihanada.md | 18 | 0 | 22 | ✔ |
| mn12-dai-kinh-su-tu-hong-mahasihanada.md | 33 | 2 | 12 | ✔ |
| mn13-dai-kinh-kho-uan-mahadukkhakkhandha.md | 22 | 4 | 7 | ✔ |
| mn14-tieu-kinh-kho-uan-culadukkhakkhandha.md | 21 | 1 | 8 | ✔ |
| mn15-kinh-tu-luong-anumana.md | 10 | 0 | 12 | ✔ |
| ma9-kinh-that-xa-that-xa-kinh.md | 18 | 0 | 6 | ✔ |
| ma10-kinh-lau-tan-lau-tan-kinh.md | 13 | 0 | 16 | ✔ |
| ma14-kinh-la-hau-la-la-van-kinh.md | 19 | 0 | 122 | ✔ |
| ma19-kinh-ni-kien-ni-kien-kinh.md | 23 | 0 | 1 | ✔ |
| ma26-kinh-cu-ni-su-cu-ni-su-kinh.md | 6 | 0 | 33 | ✔ |
| ma27-kinh-pham-chi-da-nhien-pham-chi-da-nhien-kinh.md | 17 | 0 | 5 | ✔ |
| ma28-kinh-giao-hoa-binh-giao-hoa-benh-kinh.md | 31 | 0 | 41 | ✔ |
| ma30-kinh-tuong-tich-du-tuong-tich-du-kinh.md | 18 | 0 | 1 | ✔ |
| ma31-kinh-phan-biet-thanh-de-phan-biet-thanh-de-kinh.md | 32 | 0 | 13 | ✔ |
| ma32-kinh-vi-tang-huu-phap-vi-tang-huu-phap-kinh.md | 29 | 0 | 21 | ✔ |

### Đoạn Pāḷi bỏ qua (44)
- mn2-kinh-tat-ca-cac-lau-hoac-sabbasava.md: «Katame ca, bhikkhave, āsavā saṁvarā pahātabbā? Idh…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn2-kinh-tat-ca-cac-lau-hoac-sabbasava.md: «Katame ca, bhikkhave, āsavā vinodanā pahātabbā? Id…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn5-kinh-khong-ue-nhiem-anangana.md: «“Tatrāvuso, yvāyaṁ puggalo sāṅgaṇova samāno ‘atthi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn5-kinh-khong-ue-nhiem-anangana.md: «Tatrāvuso, yvāyaṁ puggalo anaṅgaṇova samāno ‘natth…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘aratiratisaho …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘bhayabheravasa…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘catunnaṁ jhānā…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘ye te santā vi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘tiṇṇaṁ saṁyoja…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘tiṇṇaṁ saṁyoja…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘pañcannaṁ oram…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘anekavihitaṁ i…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘dibbāya sotadh…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn6-kinh-uoc-nguyen-akankheyya.md: «Ākaṅkheyya ce, bhikkhave, bhikkhu: ‘anekavihitaṁ p…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn7-kinh-vi-du-tam-vai-vattha.md: «“Seyyathāpi, bhikkhave, vatthaṁ saṅkiliṭṭhaṁ malag…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn7-kinh-vi-du-tam-vai-vattha.md: «Sa kho so, bhikkhave, bhikkhu evaṁsīlo evaṁdhammo …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn7-kinh-vi-du-tam-vai-vattha.md: «Alattha kho sundarikabhāradvājo brāhmaṇo bhagavato…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn8-kinh-doan-giam-sallekha.md: «Cittuppādampi kho ahaṁ, cunda, kusalesu dhammesu b…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn8-kinh-doan-giam-sallekha.md: «Iti kho, cunda, desito mayā sallekhapariyāyo, desi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamaṁ panāvuso, jarāmaraṇaṁ, katamo jarāmaraṇasa…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamā panāvuso, jāti, katamo jātisamudayo, katamo…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamo panāvuso, bhavo, katamo bhavasamudayo, kata…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamaṁ panāvuso, upādānaṁ, katamo upādānasamudayo…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamā panāvuso, taṇhā, katamo taṇhāsamudayo, kata…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamā panāvuso, vedanā, katamo vedanāsamudayo, ka…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamo panāvuso, phasso, katamo phassasamudayo, ka…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamaṁ panāvuso, saḷāyatanaṁ, katamo saḷāyatanasa…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamaṁ panāvuso, nāmarūpaṁ, katamo nāmarūpasamuda…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamaṁ panāvuso, viññāṇaṁ, katamo viññāṇasamudayo…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katame panāvuso, saṅkhārā, katamo saṅkhārasamudayo…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamā panāvuso, avijjā, katamo avijjāsamudayo, ka…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn9-kinh-chanh-tri-kien-sammaditthi.md: «Katamo panāvuso, āsavo, katamo āsavasamudayo, kata…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn10-kinh-niem-xu-satipatthana.md: «Puna caparaṁ, bhikkhave, bhikkhu imameva kāyaṁ udd…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn10-kinh-niem-xu-satipatthana.md: «Puna caparaṁ, bhikkhave, bhikkhu seyyathāpi passey…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn10-kinh-niem-xu-satipatthana.md: «Kathañca, bhikkhave, bhikkhu vedanāsu vedanānupass…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn10-kinh-niem-xu-satipatthana.md: «Kathañca, bhikkhave, bhikkhu citte cittānupassī vi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn10-kinh-niem-xu-satipatthana.md: «‘Ekāyano ayaṁ, bhikkhave, maggo sattānaṁ visuddhiy…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn12-dai-kinh-su-tu-hong-mahasihanada.md: «Puna caparaṁ, sāriputta, tathāgato anekavihitaṁ pu…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn12-dai-kinh-su-tu-hong-mahasihanada.md: «Tatrāssu me idaṁ, sāriputta, tapassitāya hoti—acel…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn13-dai-kinh-kho-uan-mahadukkhakkhandha.md: «Ko ca, bhikkhave, kāmānaṁ assādo? Pañcime, bhikkha…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn13-dai-kinh-kho-uan-mahadukkhakkhandha.md: «Kiñca, bhikkhave, kāmānaṁ nissaraṇaṁ? Yo kho, bhik…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn13-dai-kinh-kho-uan-mahadukkhakkhandha.md: «Kiñca, bhikkhave, rūpānaṁ nissaraṇaṁ? Yo, bhikkhav…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn13-dai-kinh-kho-uan-mahadukkhakkhandha.md: «Ko ca, bhikkhave, vedanānaṁ ādīnavo? Yaṁ, bhikkhav…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn14-tieu-kinh-kho-uan-culadukkhakkhandha.md: «Ko ca, mahānāma, kāmānaṁ ādīnavo? Idha, mahānāma, …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)

### Chữ Hán phân vân (đã phiên tạm)
覆=phú, 髂=khách, 易=dịch, 餟=chuyết, 刺=thích, 呰=tử, 衹=kỳ, 陰=ấm, 嫜=chương, 掣=xế, 啤=bì

### Chữ không có trong từ điển (đánh dấu □ trong phiên âm)
［composite］ ×2, 訜 ×1

### Chữ đa âm dùng âm mặc định (ngoài quy tắc từ ghép) — số lần
為×151 見×128 若×124 說×97 便×93 行×83 從×81 當×69 觀×69 復×68 處×63 惡×62 樂×42 施×26 識×26 著×25 少×23 會×20 應×20 覆×20 稱×19 種×19 乘×14 更×13 重×12 量×11 調×10 將×10 解×10 易×10 間×9 數×9 相×7 要×7 藏×6 屬×6 分×6 差×5 度×4 好×4 和×4 宿×3 長×3

## Đợt 2 (2026-11-25, branch batch-2): MN16–30 + MA34,63,64,67,72,75,77,78,79,81

| Bài | Khối thêm | Khối bỏ qua | Inline thêm | Strip=main |
|---|---|---|---|---|
| mn16-kinh-tam-hoang-vu-cetokhila.md | 11 | 2 | 26 | ✔ |
| mn17-kinh-khu-rung-vanapattha.md | 2 | 9 | 7 | ✔ |
| mn18-kinh-mat-hoan-madhupindika.md | 7 | 3 | 27 | ✔ |
| mn19-kinh-song-tam-dvedhavitakka.md | 21 | 5 | 17 | ✔ |
| mn20-kinh-an-tru-tam-vitakkasanthana.md | 10 | 2 | 9 | ✔ |
| mn21-kinh-vi-du-cai-cua-kakacupama.md | 21 | 4 | 107 | ✔ |
| mn22-kinh-vi-du-con-ran-alagaddupama.md | 30 | 4 | 49 | ✔ |
| mn23-kinh-go-moi-vammika.md | 15 | 1 | 17 | ✔ |
| mn24-kinh-tram-xe-rathavinita.md | 17 | 1 | 13 | ✔ |
| mn25-kinh-bay-moi-nivapa.md | 8 | 10 | 4 | ✔ |
| mn26-kinh-thanh-cau-pasarasi.md | 25 | 5 | 22 | ✔ |
| mn27-tieu-kinh-du-dau-chan-voi-culahatthipadopama.md | 22 | 2 | 6 | ✔ |
| mn28-dai-kinh-du-dau-chan-voi-mahahatthipadopama.md | 17 | 2 | 3 | ✔ |
| mn29-dai-kinh-thi-du-loi-cay-mahasaropama.md | 11 | 0 | 13 | ✔ |
| mn30-tieu-kinh-du-loi-cay-culasaropama.md | 22 | 0 | 15 | ✔ |
| ma34-kinh-bac-cau-la-bac-cau-la-kinh.md | 14 | 0 | 6 | ✔ |
| ma63-kinh-ti-ba-lang-ky-ti-ba-lang-ky-kinh.md | 25 | 0 | 5 | ✔ |
| ma64-kinh-thien-su-thien-su-kinh.md | 25 | 0 | 13 | ✔ |
| ma67-kinh-dai-thien-nai-lam-dai-thien-lam-kinh.md | 25 | 0 | 21 | ✔ |
| ma72-dai-nghiep-phan-biet.md | 57 | 0 | 48 | ✔ |
| ma75-kinh-tinh-bat-dong-dao-tinh-bat-dong-dao-kinh.md | 19 | 0 | 2 | ✔ |
| ma77-kinh-sa-ke-de-tam-toc-tanh-tu-sa-ke-de-tam-toc-tanh-tu-kinh.md | 18 | 0 | 9 | ✔ |
| ma78-kinh-pham-thien-thinh-phat-pham-thien-thinh-phat-kinh.md | 25 | 0 | 13 | ✔ |
| ma79-kinh-huu-thang-thien-huu-thang-thien-kinh.md | 22 | 0 | 6 | ✔ |
| ma81-kinh-niem-than-niem-than-kinh.md | 29 | 0 | 5 | ✔ |

### Đoạn Pāḷi bỏ qua (50)
- mn16-kinh-tam-hoang-vu-cetokhila.md: «“Yassa kassaci, bhikkhave, bhikkhuno pañca cetokhi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn16-kinh-tam-hoang-vu-cetokhila.md: «Yassa kassaci, bhikkhave, bhikkhuno pañca cetokhil…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «“Idha, bhikkhave, bhikkhu aññataraṁ vanapatthaṁ up…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ vanapattha…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ vanapattha…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ vanapattha…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha, bhikkhave, bhikkhu aññataraṁ gāmaṁ upanissāy…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «aññataraṁ puggalaṁ upanissāya viharati. Tassa taṁ …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ puggalaṁ u…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ puggalaṁ u…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn17-kinh-khu-rung-vanapattha.md: «Idha pana, bhikkhave, bhikkhu aññataraṁ puggalaṁ u…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn18-kinh-mat-hoan-madhupindika.md: «Cakkhuñcāvuso, paṭicca rūpe ca uppajjati cakkhuviñ…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn18-kinh-mat-hoan-madhupindika.md: «So vatāvuso, cakkhusmiṁ sati rūpe sati cakkhuviññā…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn18-kinh-mat-hoan-madhupindika.md: «So vatāvuso, cakkhusmiṁ asati rūpe asati cakkhuviñ…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn19-kinh-song-tam-dvedhavitakka.md: «Yaññadeva, bhikkhave, bhikkhu bahulamanuvitakketi …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn19-kinh-song-tam-dvedhavitakka.md: «Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn19-kinh-song-tam-dvedhavitakka.md: «Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn19-kinh-song-tam-dvedhavitakka.md: «So evaṁ samāhite citte parisuddhe pariyodāte anaṅg…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn19-kinh-song-tam-dvedhavitakka.md: «So evaṁ samāhite citte parisuddhe pariyodāte anaṅg…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn20-kinh-an-tru-tam-vitakkasanthana.md: «Seyyathāpi, bhikkhave, puriso sīghaṁ gaccheyya. Ta…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn20-kinh-an-tru-tam-vitakkasanthana.md: «Idamavoca bhagavā. Attamanā te bhikkhū bhagavato b…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn21-kinh-vi-du-cai-cua-kakacupama.md: «Bhūtapubbaṁ, bhikkhave, imissāyeva sāvatthiyā vede…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn21-kinh-vi-du-cai-cua-kakacupama.md: «Atha kho, bhikkhave, kāḷī dāsī divā uṭṭhāsi. Atha …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn21-kinh-vi-du-cai-cua-kakacupama.md: «Atha kho, bhikkhave, kāḷī dāsī divātaraṁyeva uṭṭhā…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn21-kinh-vi-du-cai-cua-kakacupama.md: «Seyyathāpi, bhikkhave, puriso āgaccheyya ādittaṁ t…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn22-kinh-vi-du-con-ran-alagaddupama.md: «“saccaṁ kira te, ariṭṭha, evarūpaṁ pāpakaṁ diṭṭhig…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn22-kinh-vi-du-con-ran-alagaddupama.md: «So vata, bhikkhave, aññatreva kāmehi aññatra kāmas…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn22-kinh-vi-du-con-ran-alagaddupama.md: «“Kathaṅkārī ca so, bhikkhave, puriso tasmiṁ kulle …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn22-kinh-vi-du-con-ran-alagaddupama.md: «“Tasmātiha, bhikkhave, yaṁ kiñci rūpaṁ atītānāgata…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn23-kinh-go-moi-vammika.md: «‘Asisūnā’ti kho, bhikkhu, pañcannetaṁ kāmaguṇānaṁ …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn24-kinh-tram-xe-rathavinita.md: «“Sīlavisuddhiñce, āvuso, bhagavā anupādāparinibbān…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ sabbaso nivāpabhojanā paṭivirameyyām…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ amuṁ nivāpaṁ nivuttaṁ nevāpikassa up…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ yattha agati nevāpikassa ca nevāpika…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ sabbaso nivāpabhojanā lokāmisā paṭiv…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ amuṁ nivāpaṁ nivuttaṁ mārassa amūni …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Yannūna mayaṁ yattha agati mārassa ca māraparisāya…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Puna caparaṁ, bhikkhave, bhikkhu vitakkavicārānaṁ …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Puna caparaṁ, bhikkhave, bhikkhu pītiyā ca virāgā …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Puna caparaṁ, bhikkhave, bhikkhu sukhassa ca pahān…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn25-kinh-bay-moi-nivapa.md: «Puna caparaṁ, bhikkhave, bhikkhu sabbaso rūpasaññā…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn26-kinh-thanh-cau-pasarasi.md: «Dvemā, bhikkhave, pariyesanā— ariyā ca pariyesanā,…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn26-kinh-thanh-cau-pasarasi.md: «Ahampi sudaṁ, bhikkhave, pubbeva sambodhā anabhisa…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn26-kinh-thanh-cau-pasarasi.md: «Tassa mayhaṁ, bhikkhave, etadahosi: ‘adhigato kho …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn26-kinh-thanh-cau-pasarasi.md: «Evaṁ vutte, ahaṁ, bhikkhave, pañcavaggiye bhikkhū …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn26-kinh-thanh-cau-pasarasi.md: «Evaṁ vutte, ahaṁ, bhikkhave, pañcavaggiye bhikkhū …» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn27-tieu-kinh-du-dau-chan-voi-culahatthipadopama.md: «So evaṁ samāhite citte parisuddhe pariyodāte anaṅg…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn27-tieu-kinh-du-dau-chan-voi-culahatthipadopama.md: «So evaṁ samāhite citte parisuddhe pariyodāte anaṅg…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn28-dai-kinh-du-dau-chan-voi-mahahatthipadopama.md: «Katamañcāvuso, dukkhaṁ ariyasaccaṁ? Jātipi dukkhā,…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)
- mn28-dai-kinh-du-dau-chan-voi-mahahatthipadopama.md: «Seyyathāpi, āvuso, kaṭṭhañca paṭicca valliñca paṭi…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)

### Chữ Hán phân vân (đã phiên tạm)
頗=phả, 鍬=thiêu, 豍=tỳ, 覆=phú, 渧=đế, 埀=thùy, 軁=lũ, 鵄=si, 刺=thích, 澆=kiêu, 膞=chuyên, 臗=khoan, 鍱=diệp, 撲=phác, 曒=kiểu, 婇=thể, 綖=diên, 蔓=mạn, 易=dịch, 呰=tử, 漬=tí, 滓=chỉ, 拼=bính

### Chữ không có trong từ điển (đánh dấu □ trong phiên âm)
［composite］ ×17

### Chữ đa âm dùng âm mặc định (ngoài quy tắc từ ghép) — số lần
見×159 若×139 為×116 行×108 處×96 復×95 長×86 便×82 說×81 當×69 樂×62 著×58 觀×45 惡×40 種×38 從×33 量×33 難×31 相×30 少×26 稱×25 要×22 解×18 更×16 施×14 間×14 覆×11 調×9 數×9 乘×9 屬×8 和×8 應×7 好×7 藏×7 那×6 度×5 識×5 齊×5 重×4 差×4 降×4 分×4 將×3 會×2 易×1 宿×1

- Production: merge sample-deva-hanviet → main (9e01620, --no-ff), deploy prod + push GitHub 2026-11-25. Gồm MN1–15, MN135, MA9–32 (10 bài), MA170.
- Đợt 2 chưa production (branch batch-2, preview-sample).
- Tiếp theo: MN31–45; MA sau MA81 theo thứ tự (MA/SA tăng dần).

## Quy tắc mới (Vũ, 2026-11-25 22:52)
- **Nguồn âm chuẩn: hvdic.thivien.net.** Tra bằng HTTP fetch (scripts/hvdic.js), KHÔNG trình duyệt; parse chỉ dòng 'Âm Hán Việt' (không lấy Âm Nôm; unit-test scripts/hvdic.test.js); cache data/hvdic-cache.json; nhịp chậm. Site CHẶN khi tra dồn (bị từ chối sau ~90 request ở 1.1 s) → script tự dừng khi gặp trang chặn, không cache trang chặn; dùng GAP_MS=8000 trở lên.
- Chữ 1 âm (hvdic) → tự động. Chữ đa âm → chỉ theo data/polyphone-context.json; ngoài bảng → giữ âm cũ + vào danh sách chờ Vũ (hv-diff.md mục 2).
- Quy trình đợt: procedure.md.

### Sự cố hvdic (2026-11-25 ~23:00 CST)
- Bị chặn IP sau ~90 request (nhịp 1.1 s). Thử lại sau 10 phút vẫn chặn. Cache hợp lệ: 93/1466 chữ (đã xoá trang chặn khỏi cache). Unit-test parser đạt trên dữ liệu fetch trước khi bị chặn.
- Tiếp tục: chờ vài giờ, chạy GAP_MS=8000–10000 node scripts/hvdic.js <bài>; script tự dừng khi gặp trang chặn.
- hanviet.js từ chối áp khi cache hvdic thiếu chữ (exit 3); chỉ bỏ qua bằng ALLOW_PARTIAL_HVDIC=1.
