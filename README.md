# English 90 — Telegram Mini App Học Tiếng Anh 90 Ngày (0đ API)

Ứng dụng **Telegram Mini App** kèm giáo trình trọn vẹn **90 ngày** (A1+/A2 → B1), vận hành hoàn toàn **0đ chi phí API & Server**:
- **Dữ liệu tĩnh:** `public/data/lessons.json` (đủ 90 ngày: 63 bài `daily`, 12 bài `weekly_review`, 12 ngày `rest`, 3 bài kiểm tra `milestone`).
- **Audio MP3 tạo sẵn:** sinh 1 lần bằng `edge-tts` (`scripts/generate_audio.py`), kèm fallback Web Speech API tự động khi chưa có file MP3.
- **Lưu tiến độ & SRS 0đ:** lưu trên `Telegram.WebApp.CloudStorage` dạng phân mảnh tối ưu (`meta_v1`, `done_v1`, `srs_p1`, `srs_p2`, `srs_p3` — mỗi key luôn < 2 KB, an toàn tuyệt đối dưới giới hạn 4.096 bytes của Telegram), tự động fallback sang `localStorage` khi chạy trên trình duyệt web.
- **Bot nhắc học tự động 0đ:** chạy qua **GitHub Actions Cron** (`07:30` sáng & `21:00` tối giờ Việt Nam), gửi nút mở thẳng bài học ngày đó (`?day=X`).

---

## Cấu trúc dự án

```text
english-90-miniapp/
├── docs/
│   ├── giao_an_90_ngay_full.md   # Giáo án chi tiết 90 ngày (Tháng 1–3) & rà soát tối ưu
│   └── schema.md                 # Quy ước schema cho lessons.json
├── content/
│   └── part1..part6.json         # Nguồn biên soạn từng chặng (Ngày 1–90)
├── public/                       # Thư mục tĩnh deploy thẳng lên GitHub Pages / Cloudflare Pages
│   ├── index.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── app.js                # 4 chế độ bài học + Lộ trình + Kho từ SRS + Hồ sơ
│   │   ├── storage.js            # CloudStorage sharding + thuật toán SRS (1-3-7-14-30 ngày)
│   │   ├── audio.js              # Phát MP3 tĩnh + fallback Web Speech API (1.0x / 0.8x)
│   │   └── quiz.js               # Quiz điền từ, nghe hiểu & sắp xếp từ tương tác
│   ├── data/lessons.json         # File dữ liệu 90 ngày đã hợp nhất & kiểm duyệt
│   └── audio/                    # Thư mục chứa file MP3 tạo bởi edge-tts
├── scripts/
│   ├── build_and_validate.py     # Hợp nhất content/part*.json → public/data/lessons.json & kiểm duyệt
│   ├── generate_audio.py         # Sinh toàn bộ audio MP3 bằng edge-tts (0đ)
│   └── test_storage_srs.mjs      # Unit test SRS & giới hạn dung lượng CloudStorage
├── bot/
│   └── daily_reminder.py         # Script gửi tin nhắn nhắc học Telegram kèm nút WebApp
├── .github/workflows/
│   ├── deploy-pages.yml          # Tự động deploy thư mục public/ lên GitHub Pages
│   └── daily-reminder.yml        # Cron nhắc học 07:30 & 21:00 ICT miễn phí
└── requirements.txt
```

---

## 1. Chạy thử ngay trên máy cá nhân

Vì ứng dụng viết bằng HTML/CSS/ES Modules thuần (không cần build phức tạp), bạn chỉ cần mở một static server:

```bash
cd public
python3 -m http.server 8080
```

Sau đó mở trình duyệt và truy cập:
- `http://localhost:8080/?day=1` — Chế độ `daily` (4 chặng: Flashcard 3D → Mẫu câu → Quiz 4 câu → Ôn SRS)
- `http://localhost:8080/?day=6` — Chế độ `weekly_review` (Hội thoại song ngữ + Quiz 10 câu)
- `http://localhost:8080/?day=7` — Chế độ `rest` (Ôn SRS + Học bù bài bị lỡ)
- `http://localhost:8080/?day=30` — Chế độ `milestone` (2 bài đọc hiểu + 20 câu tổng kết + Huy hiệu)

---

## 2. Tạo sẵn Audio MP3 bằng `edge-tts` (0đ)

```bash
pip install -r requirements.txt

# Xem trước danh sách file audio sẽ sinh (không gọi mạng)
python3 scripts/generate_audio.py --all --dry-run

# Sinh thử Tuần 1 (Ngày 1–7)
python3 scripts/generate_audio.py --days 1-7

# Sinh toàn bộ 90 ngày (tự động bỏ qua file đã tồn tại)
python3 scripts/generate_audio.py --all
```

> **Mẹo:** Khi chưa sinh MP3, Mini App tự động phát âm bằng Web Speech API của trình duyệt nên bạn có thể học và kiểm thử ngay lập tức.

---

## 3. Biên soạn lại & Kiểm duyệt dữ liệu

Nếu bạn chỉnh sửa bất kỳ file nào trong `content/part*.json`, hãy chạy lệnh sau để tái tạo `public/data/lessons.json` và kiểm tra toàn vẹn schema:

```bash
python3 scripts/build_and_validate.py
node scripts/test_storage_srs.mjs
```

---

## 4. Triển khai miễn phí 0đ lên Telegram (GitHub Pages + GitHub Actions)

### Bước 1: Tạo Bot & Mini App trên Telegram
1. Nhắn cho **@BotFather** lệnh `/newbot` để lấy `TELEGRAM_BOT_TOKEN`.
2. Push repo này lên GitHub, vào **Settings → Pages → Build and deployment → Source: GitHub Actions**. Workflow `deploy-pages.yml` sẽ tự động xuất bản thư mục `public/` tại `https://<username>.github.io/<repo>/`.
3. Nhắn cho **@BotFather** lệnh `/newapp` (hoặc cấu hình Menu Button qua `/setmenubutton`), điền URL GitHub Pages vừa tạo.

### Bước 2: Bật nhắc học tự động 07:30 & 21:00 mỗi ngày (0đ)
1. Lấy `TELEGRAM_CHAT_ID` của bạn (nhắn tin bất kỳ cho bot rồi mở `https://api.telegram.org/bot<TOKEN>/getUpdates`).
2. Trên GitHub repo, vào **Settings → Secrets and variables → Actions**:
   - **Secrets:**
     - `TELEGRAM_BOT_TOKEN`: Token từ BotFather
     - `TELEGRAM_CHAT_ID`: Chat ID của bạn (hoặc nhiều ID cách nhau bằng dấu phẩy)
   - **Variables:**
     - `MINI_APP_URL`: `https://<username>.github.io/<repo>/`
     - `START_DATE`: Ngày bắt đầu học theo định dạng `YYYY-MM-DD` (ví dụ `2026-01-01`)
3. Vào tab **Actions → Telegram Daily English Reminder → Run workflow** để test gửi tin nhắn ngay lập tức!

Kiểm thử nội dung tin nhắn bot tại local trước khi đẩy lên GitHub:
```bash
FORCE_DAY=1 REMINDER_MODE=morning python3 bot/daily_reminder.py --dry-run
FORCE_DAY=30 REMINDER_MODE=morning python3 bot/daily_reminder.py --dry-run
```
