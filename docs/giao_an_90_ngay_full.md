# Giáo án & Lộ trình 90 ngày học tiếng Anh (Telegram Mini App) — Phiên bản Đầy đủ

* **Mục tiêu:** Củng cố nền tảng (A1+/A2) lên giao tiếp và đọc hiểu thực tế (B1).
* **Thời lượng:** 7–10 phút/ngày.
* **Mô hình vận hành:** 0đ API (Dữ liệu tĩnh `public/data/lessons.json` + Audio MP3 tạo sẵn bằng `edge-tts` + Lưu tiến độ phân mảnh tối ưu trên `Telegram.WebApp.CloudStorage`).

---

## 1. Giáo án chuẩn cho mỗi ngày học (Khung 8 phút)

Mỗi bài học hằng ngày (`daily`) được chia đúng **4 chặng cố định**, khớp trực tiếp với giao diện Mini App:

| Chặng | Thời lượng | Nội dung học | Tương tác trong Mini App |
| :--- | :--- | :--- | :--- |
| **1. Từ vựng theo cụm** | 3 phút | **5 từ hoặc cụm từ** cùng chủ đề (IPA, nghĩa tiếng Việt sát ngữ cảnh, 1 cụm hay đi kèm, 1 câu ví dụ) | Lật thẻ Flashcard 3D + bấm nghe audio MP3 tạo sẵn (có chế độ chậm 0.8x) |
| **2. Mẫu câu xương sống** | 2 phút | **1 cấu trúc ứng dụng** (ví dụ: *Could you let me know if...*) thay vì nhồi lý thuyết ngữ pháp dài | Xem công thức ngắn + ghi chú thực dụng + 2 ví dụ thay thế từ có audio |
| **3. Luyện tập nhanh** | 2 phút | **4 câu quiz**: 2 câu điền từ, 1 câu nghe audio chọn đáp án, 1 câu sắp xếp từ thành câu | Chọn/chạm sắp xếp đáp án, chấm điểm & giải thích ngay trên máy |
| **4. Ôn tập ngắt quãng (SRS)** | 1–2 phút | **3–5 từ cũ** đến hạn ôn lại theo chu kỳ **1 – 3 – 7 – 14 – 30 ngày** | Tự động lọc từ `CloudStorage`, bấm "Đã nhớ / Chưa nhớ" (Ngày 1 ôn nhanh từ mới học) |

### Nhịp học & Lịch nhắc nhở
* **Nhịp học 5 – 1 – 1 mỗi tuần:**
  * **Thứ 2 – Thứ 6 (`daily`):** Học bài mới (25 từ/tuần + 5 mẫu câu xương sống).
  * **Thứ 7 (`weekly_review`):** Đọc đoạn hội thoại song ngữ ngắn (60–100 từ) ghép từ vựng tuần + Quiz tổng hợp 10 câu.
  * **Chủ Nhật (`rest`):** Nghỉ giữ chuỗi (*streak*), ôn SRS nhẹ nhàng hoặc bấm học bù bài bị lỡ trong tuần.
  * **Cuối mỗi chặng (Ngày 30, 60, 90 — `milestone`):** Bài kiểm tra tổng kết gồm **20 câu hỏi + 2 đoạn đọc hiểu ngắn** → nhận huy hiệu hoàn thành chặng.
* **Lịch đẩy Telegram (0đ qua GitHub Actions Cron):**
  * **07:30 (ICT / 00:30 UTC):** Gửi tóm tắt chủ đề ngày X kèm nút WebApp mở thẳng `?day=X`.
  * **21:00 (ICT / 14:00 UTC — tùy chọn):** Nhắc nhẹ ôn SRS 2 phút trước khi ngủ để không mất streak.

---

## 2. Lộ trình tổng thể 90 ngày (Phân bổ 63 Daily · 12 Weekly Review · 12 Rest · 3 Milestone)

### Giai đoạn 1: Phá băng & Phản xạ đời sống (Ngày 1 – 30)
* **Mục tiêu:** Xây thói quen học đều đặn, nắm **105 từ/cụm cốt lõi** (cùng 105 collocations tương ứng) và **21 mẫu câu** giao tiếp hằng ngày.
* **Trọng tâm:** Giới thiệu bản thân, thói quen thường ngày, hỏi – đáp thông tin cơ bản, ăn uống – mua sắm, thời gian – lịch hẹn, sửa lỗi phát âm và âm cuối (*ending sounds*).
* **Ngữ pháp thực dụng:** Hiện tại đơn, Quá khứ đơn, Tương lai gần, câu hỏi Wh-, động từ khuyết thiếu (*can, could, should*).

### Giai đoạn 2: Giao tiếp công việc & Xử lý tình huống (Ngày 31 – 60)
* **Mục tiêu:** Bổ sung **105 từ/cụm cốt lõi** (+105 collocations) và **21 mẫu câu** dùng trong công việc, trao đổi khách hàng và di chuyển/công tác.
* **Trọng tâm:** Viết tin nhắn/email ngắn lịch sự, đặt lịch – xác nhận – nhắc tiến độ (*follow up*), giải thích vấn đề rõ ràng, hỏi đường – đặt phòng – xử lý sự cố nhỏ.
* **Ngữ pháp thực dụng:** Hiện tại hoàn thành trong báo cáo, câu điều kiện loại 1–2 (*If...*), cách nhờ vả và từ chối khéo.

### Giai đoạn 3: Đọc hiểu thực chiến & Nâng cấp diễn đạt (Ngày 61 – 90)
* **Mục tiêu:** Đạt mốc **315 từ/cụm cốt lõi + 315 collocations + 63 mẫu câu xương sống**, đọc hiểu mượt bài ngắn 100–150 từ và diễn đạt tự nhiên chuẩn B1.
* **Trọng tâm:** Cụm động từ (*phrasal verbs*) thông dụng, đọc hiểu bài viết công nghệ/tin tức ngắn, nêu quan điểm – so sánh ưu nhược điểm – chốt vấn đề.
* **Ngữ pháp thực dụng:** Từ nối mạch lạc (*however, therefore, as a result*), câu bị động cơ bản, mệnh đề quan hệ ngắn.

---

## 3. Đề cương chi tiết 90 ngày

### Tháng 1 (Ngày 1 – 30): Phá băng & Phản xạ đời sống

| Thời gian | Chủ đề trọng tâm | Nội dung từng ngày (`daily`) | Ôn tập (`weekly_review`), Nghỉ (`rest`) & Chặng (`milestone`) |
| :--- | :--- | :--- | :--- |
| **Tuần 1** *(N1–N7)* | **Làm quen & Nhịp sống hằng ngày** | **N1:** Chào hỏi & giới thiệu công việc<br>**N2:** Lịch trình sáng – tối<br>**N3:** Sở thích & thói quen<br>**N4:** Gia đình & mối quan hệ<br>**N5:** Miêu tả cảm xúc, trạng thái | **N6:** Hội thoại ngắn giới thiệu bản thân + Quiz 10 câu<br>**N7:** Nghỉ / Ôn SRS |
| **Tuần 2** *(N8–N14)* | **Thời gian, Lịch hẹn & Di chuyển** | **N8:** Nói giờ, ngày, tần suất<br>**N9:** Hẹn gặp & đổi lịch<br>**N10:** Chỉ đường & phương tiện<br>**N11:** Thời tiết & kế hoạch<br>**N12:** Đặt dịch vụ, hỏi thông tin | **N13:** Hội thoại đặt & đổi lịch hẹn + Quiz 10 câu<br>**N14:** Nghỉ / Ôn SRS |
| **Tuần 3** *(N15–N21)* | **Ăn uống, Mua sắm & Chi tiêu** | **N15:** Gọi món, vị giác<br>**N16:** Hỏi giá, thanh toán<br>**N17:** Mua hàng online & giao nhận<br>**N18:** So sánh chất lượng, lựa chọn<br>**N19:** Đổi trả & góp ý lịch sự | **N20:** Hội thoại mua hàng & xử lý đơn + Quiz 10 câu<br>**N21:** Nghỉ / Ôn SRS |
| **Tuần 4** *(N22–N30)* | **Giao tiếp cơ bản nơi làm việc & Chốt Chặng 1** | **N22:** Mô tả đầu việc hằng ngày<br>**N23:** Nhờ hỗ trợ & phản hồi<br>**N24:** Hỏi rõ yêu cầu, xác nhận lại<br>**N25:** Báo cáo tiến độ ngắn<br>**N26:** Xin lỗi & xử lý chậm trễ<br>**N29:** Ôn tập tổng hợp & Sửa lỗi âm cuối (*ending sounds*) | **N27:** Hội thoại công sở cuối tuần + Quiz 10 câu<br>**N28:** Nghỉ / Ôn SRS<br>**N30 (`milestone`):** Kiểm tra tổng kết Tháng 1 (20 câu + 2 bài đọc ngắn) + Huy hiệu Chặng 1 |

---

### Tháng 2 (Ngày 31 – 60): Giao tiếp công việc & Xử lý tình huống

| Thời gian | Chủ đề trọng tâm | Nội dung từng ngày (`daily`) | Ôn tập (`weekly_review`), Nghỉ (`rest`) & Chặng (`milestone`) |
| :--- | :--- | :--- | :--- |
| **Tuần 5** *(N31–N37)* | **Email & Tin nhắn công việc lịch sự** | **N31:** Mở đầu & kết thúc email/tin nhắn chuyên nghiệp<br>**N32:** Gửi tài liệu, đính kèm & tóm tắt ý chính<br>**N33:** Nhờ vả khéo léo & đề nghị hỗ trợ<br>**N34:** Từ chối lịch sự & đưa phương án thay thế<br>**N35:** Cảm ơn, ghi nhận & phản hồi tích cực | **N36:** Chuỗi tin nhắn/email trao đổi dự án + Quiz 10 câu<br>**N37:** Nghỉ / Ôn SRS |
| **Tuần 6** *(N38–N44)* | **Lịch họp, Xác nhận & Follow-up tiến độ** | **N38:** Đặt lịch họp & chốt khung giờ phù hợp<br>**N39:** Mở đầu cuộc họp & nêu mục tiêu (*agenda*)<br>**N40:** Nhắc tiến độ (*follow up*) tinh tế không gây áp lực<br>**N41:** Báo cáo kết quả đã hoàn thành (*Present Perfect*)<br>**N42:** Chốt đầu việc (*action items*) & hạn chót (*deadline*) | **N43:** Hội thoại họp đồng bộ tiến độ tuần + Quiz 10 câu<br>**N44:** Nghỉ / Ôn SRS |
| **Tuần 7** *(N45–N51)* | **Giải thích vấn đề & Trao đổi khách hàng** | **N45:** Mô tả sự cố & giải thích nguyên nhân rõ ràng<br>**N46:** Đề xuất phương án với câu điều kiện (*If...*)<br>**N47:** Tiếp nhận yêu cầu & hỏi làm rõ nhu cầu khách hàng<br>**N48:** Thương lượng nhẹ nhàng & thống nhất phạm vi<br>**N49:** Xử lý phàn nàn & giữ bình tĩnh chuyên nghiệp | **N50:** Hội thoại xử lý sự cố cùng khách hàng + Quiz 10 câu<br>**N51:** Nghỉ / Ôn SRS |
| **Tuần 8** *(N52–N60)* | **Di chuyển, Công tác & Chốt Chặng 2** | **N52:** Sân bay, thủ tục check-in & hải quan cơ bản<br>**N53:** Đặt phòng khách sạn & yêu cầu tiện ích<br>**N54:** Hỏi đường, gọi xe & xử lý khi lạc đường<br>**N55:** Sức khỏe nhẹ & mua thuốc khi đi xa<br>**N56:** Sự cố Wifi/thiết bị & nhờ hỗ trợ kỹ thuật<br>**N59:** Tổng hợp câu điều kiện 1–2 & mẫu câu công việc | **N57:** Hội thoại chuyến công tác thực tế + Quiz 10 câu<br>**N58:** Nghỉ / Ôn SRS<br>**N60 (`milestone`):** Kiểm tra tổng kết Tháng 2 (20 câu + 2 bài đọc ngắn) + Huy hiệu Chặng 2 |

---

### Tháng 3 (Ngày 61 – 90): Đọc hiểu thực chiến & Nâng cấp diễn đạt B1

| Thời gian | Chủ đề trọng tâm | Nội dung từng ngày (`daily`) | Ôn tập (`weekly_review`), Nghỉ (`rest`) & Chặng (`milestone`) |
| :--- | :--- | :--- | :--- |
| **Tuần 9** *(N61–N67)* | **Cụm động từ (*Phrasal Verbs*) thực dụng** | **N61:** Phrasal verbs công việc (*set up, carry out, follow up, sort out, wrap up*)<br>**N62:** Phrasal verbs giao tiếp (*bring up, point out, get across, go over, catch up*)<br>**N63:** Phrasal verbs kế hoạch (*put off, call off, turn down, figure out, work out*)<br>**N64:** Phrasal verbs đời sống (*cut down on, keep up with, run out of, end up, look forward to*)<br>**N65:** Phrasal verbs công nghệ (*log in, back up, shut down, break down, look into*) | **N66:** Hội thoại nhóm dùng phrasal verbs tự nhiên + Quiz 10 câu<br>**N67:** Nghỉ / Ôn SRS |
| **Tuần 10** *(N68–N74)* | **Đọc hiểu Công nghệ, Tin tức & Đời sống hiện đại** | **N68:** Làm việc từ xa & xu hướng công việc số<br>**N69:** An toàn thông tin & thói quen dùng mạng<br>**N70:** Năng suất cá nhân & quản lý sự tập trung<br>**N71:** Tài chính cá nhân & chi tiêu thông minh<br>**N72:** Sức khỏe tinh thần & cân bằng cuộc sống | **N73:** Hội thoại thảo luận bài báo công nghệ + Quiz 10 câu<br>**N74:** Nghỉ / Ôn SRS |
| **Tuần 11** *(N75–N81)* | **Nêu quan điểm, So sánh & Lập luận mạch lạc** | **N75:** Nêu quan điểm cá nhân rõ ràng, lịch sự<br>**N76:** So sánh ưu & nhược điểm (*pros & cons*)<br>**N77:** Từ nối tương phản & nhân quả (*however, therefore, as a result*)<br>**N78:** Mở rộng ý với mệnh đề quan hệ ngắn (*which, who, that*)<br>**N79:** Đồng tình, phản biện nhẹ nhàng & chốt phương án | **N80:** Hội thoại tranh luận chọn giải pháp + Quiz 10 câu<br>**N81:** Nghỉ / Ôn SRS |
| **Tuần 12** *(N82–N90)* | **Nâng cấp diễn đạt B1 & Tốt nghiệp 90 ngày** | **N82:** Câu bị động cơ bản trong báo cáo & thông báo<br>**N83:** Kể lại trải nghiệm & bài học rút ra<br>**N84:** Thuyết trình ngắn: mở bài, chuyển ý, kết luận<br>**N85:** Giao lưu xã giao (*small talk*) tự nhiên<br>**N86:** Đặt mục tiêu dài hạn & duy trì tự học<br>**N89:** Tổng hợp từ nối, phrasal verbs & diễn đạt B1 | **N87:** Hội thoại chia sẻ hành trình học & công việc + Quiz 10 câu<br>**N88:** Nghỉ / Ôn SRS<br>**N90 (`milestone`):** Bài kiểm tra tốt nghiệp 90 ngày (20 câu + 2 bài đọc B1) + Huy hiệu B1 |

---

## 4. Rà soát & Góp ý tối ưu giáo án (Sư phạm & Kỹ thuật)

Qua kiểm tra thiết kế ban đầu, dưới đây là **5 điểm cải tiến quan trọng** đã được tích hợp trực tiếp vào Mini App và bộ dữ liệu:

1. **Giới hạn kích thước `Telegram.WebApp.CloudStorage` (Quan trọng về kỹ thuật):**
   * Telegram giới hạn mỗi key tối đa **4.096 bytes** (và tối đa 1.024 keys). Nếu dồn toàn bộ lịch sử 315+ từ SRS vào một key JSON lớn sẽ bị lỗi tràn bộ nhớ ở Tháng 2–3.
   * **Giải pháp đã cài đặt:** Tách dữ liệu thành các shard nhỏ gọn: `meta_v1` (streak, cài đặt, huy hiệu), `done_v1` (ngày hoàn thành & điểm kiểm tra), và `srs_p1`, `srs_p2`, `srs_p3` (lưu định dạng nén `{"d1_v1":[level,dueDayNum]}`). Mỗi key chỉ chiếm ~0.5–2 KB, an toàn tuyệt đối suốt 90 ngày.
2. **Xử lý "Ngày đầu tiên chưa có từ cũ" (Cold-Start SRS):**
   * Ngày 1 (và các ngày không có từ đến hạn) nếu màn hình Chặng 4 trống trơn sẽ làm hụt cảm giác hoàn thành bài.
   * **Giải pháp:** Tự động chuyển sang chế độ *"Ôn nóng 5 từ vừa học hôm nay"* để người học thực hành active recall ngay, đồng thời kích hoạt lịch SRS (+1 ngày) cho ngày hôm sau.
3. **Nạp sẵn bài học bị lỡ trên màn hình Nghỉ (`rest`):**
   * Ngày Chủ Nhật (`rest`) ngoài việc ôn SRS, app tự động quét các ngày `daily` trước đó chưa hoàn thành để hiển thị thành danh sách "Học bù nhanh", giúp người bận rộn không bị tâm lý bỏ cuộc.
4. **Chiến lược Audio 0đ vừa nhẹ vừa mượt:**
   * Sinh MP3 đơn kênh (`mono`) bitrate thấp phù hợp giọng nói (~10–15 KB/file) bằng `edge-tts` với 2 giọng tự nhiên (`en-US-AndrewNeural` và `en-US-AriaNeural` cho hội thoại 2 vai).
   * Mini App có sẵn **fallback Web Speech API (`speechSynthesis`)** kèm nút nghe tốc độ chậm **0.8x** nếu file MP3 chưa được tạo trên môi trường dev hoặc người dùng mở offline.
5. **Khớp nối chuẩn ngày N29–30, N59–60, N89–90:**
   * Vì 1 tháng có 30 ngày (= 4 tuần 28 ngày + 2 ngày dư), ngày thứ 29, 59, 89 được thiết kế thành bài **Tổng ôn trọng tâm chặng** (`daily`) và ngày 30, 60, 90 là bài **Kiểm tra cột mốc** (`milestone`), giữ nhịp 5–1–1 nhất quán hoàn toàn từ Ngày 1 đến Ngày 90.
