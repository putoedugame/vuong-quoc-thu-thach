# VƯƠNG QUỐC THỬ THÁCH

Website trò chơi giáo dục tương tác dành cho giáo viên tiểu học (chạy mượt trên máy tính, máy chiếu và màn hình cảm ứng, hoạt động hoàn toàn offline trên trình duyệt Chrome/Edge hoặc triển khai lên GitHub Pages, Netlify, Cloudflare Pages).

## Tính năng chính
- **03 chế độ chơi độc lập** chọn ngay sau trang chủ:
  1. **Gọi tên học sinh** (chỉ cần danh sách học sinh)
  2. **Trắc nghiệm** (A / B / C / D + giải thích + hiệu ứng đúng/sai vui nhộn)
  3. **Tự luận** (hiển thị gợi ý ẩn cho giáo viên, giáo viên bấm xác nhận Đúng / Chưa đúng / Thử lại)
- **05 trò chơi tương tác thực tế**, mỗi trò đều chạy đủ cả 3 chế độ:
  1. **Cầu Gỗ Định Mệnh** – 12 nhân vật chibi trên ván gỗ tách rời, hiệu ứng rung, nứt ván, mảnh gỗ văng & rơi vui nhộn.
  2. **Bắn Gà Siêu Tốc** – Phi thuyền di chuyển ngang bắn tia laser thẳng đứng; trả lời sai gà bật khiên năng lượng cực hài hước.
  3. **Tiêu Diệt Virus** – Bình xịt bong bóng phòng lab vui nhộn, virus tan biến thành bong bóng/sao hoặc phồng má dỗi đáng yêu.
  4. **Hố Đen Vũ Trụ** – 12 hành tinh quay theo quỹ đạo quanh hố đen xoáy; trả lời sai hành tinh bị hút vào vòng xoáy, trả lời đúng phát sáng an toàn.
  5. **UFO Truy Tìm Bí Ẩn** – Sử dụng **100% thẻ học sinh** (4 trạng thái NORMAL / HOVER / SUCKING / SELECTED), UFO dùng tia hút kéo thẻ lên và hiển thị tên học sinh HTML động ở chính giữa khung thẻ.
- **Nhập dữ liệu hoàn toàn offline**: Hỗ trợ đọc trực tiếp `.xlsx`, `.docx`, `.csv`, `.txt` ngay trên trình duyệt với bước **Xem trước & Kiểm lỗi** từng dòng trước khi áp dụng.
- **Lưu cục bộ & sao lưu JSON**: Tự lưu vào `localStorage`, đề xuất khôi phục phiên chơi chưa kết thúc khi mở lại trang.
- **Âm thanh Web Audio API**: Nhạc nền phiêu lưu nhẹ (tự giảm âm lượng khi mở bảng câu hỏi) và hiệu ứng âm thanh riêng cho từng trò, không phụ thuộc tệp MP3 ngoài.

## Cách chạy thử trên máy tính
1. Giải nén thư mục `vuong-quoc-thu-thach/`.
2. Nhấn đúp vào tệp `index.html` bằng trình duyệt Chrome hoặc Edge để chơi ngay (không cần cài đặt server).
3. Nếu muốn chỉnh sửa hoặc chuẩn bị danh sách lớp riêng, mở các file mẫu trong thư mục `mau-du-lieu/`:
   - `mau_du_lieu_excel.xlsx` (gồm các sheet `HOC_SINH`, `TRAC_NGHIEM`, `TU_LUAN`)
   - `mau_du_lieu_word.docx`

## Triển khai lên GitHub Pages
1. Tạo repository mới trên GitHub và đẩy toàn bộ nội dung trong thư mục `vuong-quoc-thu-thach/` lên nhánh `main` (đảm bảo `index.html` nằm ở gốc repository).
2. Vào **Settings → Pages → Build and deployment → Source: Deploy from a branch**, chọn `main` / `/ (root)` và nhấn **Save**.
3. Đợi vài chục giây là có đường link `https://<ten-tai-khoan>.github.io/<ten-repo>/` để mở trực tiếp trên lớp!

## Phím tắt hữu ích
- `Space`: Chọn ngẫu nhiên khi đang chơi game
- `F`: Bật / tắt chế độ toàn màn hình
- `M`: Bật / tắt âm thanh và nhạc nền
- `Esc`: Đóng bảng hướng dẫn

## Cấu trúc thư mục
- `index.html`: Giao diện chính và liên kết tài nguyên
- `css/`: Hệ thống style tách module (`reset.css`, `main.css`, `components.css`, `screens.css`, `animations.css`, `responsive.css`)
- `js/`: Các module dùng chung (`state.js`, `audio-manager.js`, `data-manager.js`, `import-export.js`, `question-engine.js`, `ui-manager.js`, `app.js`)
- `js/games/`: Logic riêng của 5 trò chơi (`cau-go.js`, `ban-ga.js`, `virus.js`, `ho-den.js`, `ufo.js`)
- `assets/images/`: Toàn bộ ảnh nền, nhân vật, đạo cụ, thẻ bài, icon và logo đã tách riêng
- `mau-du-lieu/`: File Excel và Word mẫu cho giáo viên
