# Quy ước Schema cho `public/data/lessons.json`

Tệp `public/data/lessons.json` chứa toàn bộ dữ liệu tĩnh cho 90 ngày học.

## Cấu trúc gốc (Root Object)

```json
{
  "version": "1.0.0",
  "title": "Lộ trình 90 ngày tiếng Anh (A1+/A2 → B1)",
  "totalDays": 90,
  "srsIntervals": [1, 3, 7, 14, 30],
  "phases": [
    {
      "id": 1,
      "title": "Giai đoạn 1: Phá băng & Phản xạ đời sống",
      "subtitle": "Ngày 1 – 30",
      "startDay": 1,
      "endDay": 30,
      "badge": { "id": "badge_p1", "name": "Phá băng đời sống", "icon": "🌱" }
    }
  ],
  "lessons": [ /* 90 object tương ứng day 1..90 */ ]
}
```

## 4 loại bài học (`type`)

### 1. `"type": "daily"` (63 ngày)
```json
{
  "day": 1,
  "phase": 1,
  "week": 1,
  "type": "daily",
  "title": "Chào hỏi & giới thiệu công việc",
  "topic": "Làm quen & Nhịp sống hằng ngày",
  "estimatedMinutes": 8,
  "vocab": [
    {
      "id": "d1_v1",
      "word": "work as",
      "ipa": "/wɜːrk æz/",
      "pos": "phr",
      "meaning": "làm nghề gì đó",
      "collocation": "work as a developer",
      "example": "I work as a software engineer in Hanoi.",
      "exampleVi": "Tôi làm kỹ sư phần mềm ở Hà Nội.",
      "audioWord": "audio/d01_v1_w.mp3",
      "audioExample": "audio/d01_v1_e.mp3"
    }
  ],
  "pattern": {
    "formula": "I work as a/an [nghề nghiệp] at [công ty/nơi làm việc].",
    "usage": "Dùng để giới thiệu nghề nghiệp và nơi làm việc tự nhiên, ngắn gọn.",
    "examples": [
      {
        "en": "I work as a product designer at a tech startup.",
        "vi": "Tôi làm thiết kế sản phẩm tại một công ty khởi nghiệp công nghệ.",
        "audio": "audio/d01_p1.mp3"
      },
      {
        "en": "She works as an accountant at a local bank.",
        "vi": "Cô ấy làm kế toán tại một ngân hàng địa phương.",
        "audio": "audio/d01_p2.mp3"
      }
    ]
  },
  "quiz": [
    {
      "id": "d1_q1",
      "kind": "fill",
      "prompt": "I ___ a project manager for a small team.",
      "options": ["work as", "work on", "work for", "work with"],
      "answer": 0,
      "explain": "'work as + nghề nghiệp' dùng để nói bạn làm nghề gì."
    },
    {
      "id": "d1_q2",
      "kind": "fill",
      "prompt": "...",
      "options": ["..."],
      "answer": 1,
      "explain": "..."
    },
    {
      "id": "d1_q3",
      "kind": "listen",
      "audioText": "Nice to meet you. I'm in charge of marketing.",
      "audio": "audio/d01_q3.mp3",
      "prompt": "Nghe câu audio và chọn ý đúng nhất:",
      "options": [
        "Người nói phụ trách mảng tiếp thị.",
        "Người nói đang tìm việc mới.",
        "Người nói sống ở gần chợ.",
        "Người nói vừa nghỉ việc."
      ],
      "answer": 0,
      "explain": "'in charge of marketing' nghĩa là phụ trách mảng tiếp thị."
    },
    {
      "id": "d1_q4",
      "kind": "order",
      "prompt": "Sắp xếp thành câu hoàn chỉnh: 'Tôi làm việc tại một công ty phần mềm.'",
      "words": ["I", "work", "at", "a", "software", "company."],
      "answerText": "I work at a software company.",
      "explain": "Cấu trúc chuẩn: Chủ ngữ + work at + nơi làm việc."
    }
  ]
}
```
*Quy ước bắt buộc cho `daily`:*
- `vocab`: đúng **5** mục (`id` duy nhất dạng `d{day}_v{1..5}`).
- `pattern.examples`: đúng **2** ví dụ.
- `quiz`: đúng **4** câu theo thứ tự: 2 câu `fill`, 1 câu `listen`, 1 câu `order`.

### 2. `"type": "weekly_review"` (12 ngày: 6, 13, 20, 27, 36, 43, 50, 57, 66, 73, 80, 87)
```json
{
  "day": 6,
  "phase": 1,
  "week": 1,
  "type": "weekly_review",
  "title": "Ôn Tuần 1: Giới thiệu bản thân & nhịp sống",
  "topic": "Làm quen & Nhịp sống hằng ngày",
  "estimatedMinutes": 9,
  "reviewDays": [1, 2, 3, 4, 5],
  "dialogue": {
    "title": "Coffee Chat with a New Colleague",
    "context": "Minh và Anna trò chuyện trong buổi sáng đầu tiên tại văn phòng mới.",
    "lines": [
      {
        "speaker": "Anna",
        "voice": "female",
        "en": "Hi Minh! Welcome to the team. How is your first week going?",
        "vi": "Chào Minh! Chào mừng đến với nhóm. Tuần đầu tiên của bạn thế nào?",
        "audio": "audio/d06_l1.mp3"
      }
    ]
  },
  "quiz": [ /* 10 câu hỏi tổng hợp gồm fill, listen, order */ ]
}
```

### 3. `"type": "rest"` (12 ngày: 7, 14, 21, 28, 37, 44, 51, 58, 67, 74, 81, 88)
```json
{
  "day": 7,
  "phase": 1,
  "week": 1,
  "type": "rest",
  "title": "Ngày nghỉ & Giữ chuỗi Tuần 1",
  "topic": "Ôn tập nhẹ nhàng",
  "estimatedMinutes": 3,
  "message": "Bạn đã hoàn thành tuần đầu tiên! Hôm nay hãy ôn nhanh vài thẻ SRS hoặc học bù bài còn thiếu để giữ streak.",
  "tip": "Mẹo: Đọc to các cụm từ khi ôn SRS giúp tăng khả năng ghi nhớ âm thanh gấp đôi.",
  "weekDays": [1, 2, 3, 4, 5, 6]
}
```

### 4. `"type": "milestone"` (3 ngày: 30, 60, 90)
```json
{
  "day": 30,
  "phase": 1,
  "week": 4,
  "type": "milestone",
  "title": "Tổng kết Chặng 1: Phá băng & Phản xạ đời sống",
  "topic": "Kiểm tra cột mốc Tháng 1",
  "estimatedMinutes": 15,
  "passScore": 70,
  "badge": {
    "id": "badge_p1",
    "name": "Phá băng đời sống",
    "icon": "🌱",
    "desc": "Hoàn thành 30 ngày đầu tiên & nắm vững giao tiếp cơ bản."
  },
  "readings": [
    {
      "id": "m1_r1",
      "title": "A Busy Tuesday",
      "text": "...",
      "viSummary": "...",
      "audio": "audio/d30_r1.mp3",
      "questions": [ /* 2-3 câu hỏi đọc hiểu */ ]
    }
  ],
  "quiz": [ /* 20 câu hỏi tổng hợp kiến thức cả chặng */ ]
}
```
