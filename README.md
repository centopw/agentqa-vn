# AgentQA VN — API LLM của bạn có đúng là model nó khai báo không?

Dịch vụ trả phí bằng **VietQR / SePay**: gửi 7 bài kiểm tra tiếng Việt cùng phép kiểm tra
`response.model` (model thực sự trả lời) tới endpoint OpenAI-compatible của bạn, nhận báo cáo
trong ~30 giây.

- Trang kiểm tra: **https://llm.hce.vn/eval/**
- Bảng xếp hạng (miễn phí, cập nhật hằng ngày): **https://llm.hce.vn/eval/leaderboard**
- Báo cáo mẫu: **https://llm.hce.vn/eval/sample**
- Kiểm tra nhanh miễn phí (3/7 bài): **https://llm.hce.vn/eval/quick**
- **Tự kiểm tra, key không rời máy bạn** (chạy trong trình duyệt): **https://llm.hce.vn/eval/selfcheck**
- **Bạn bán API?** Xác minh công khai + huy hiệu nhúng được: **https://llm.hce.vn/eval/certify**
- Checklist tự phân loại Luật Trí tuệ nhân tạo 134/2025/QH15 (40 câu, miễn phí, không phải ý kiến pháp lý): **https://github.com/centopw/ai-law-134-checklist**

Giá: **99.000₫ / lần**. Trả bằng chuyển khoản VietQR (MBBank `VQRQANZQY9866`), hệ thống tự khớp
đơn qua webhook SePay rồi chạy kiểm tra. Không cần đăng ký tài khoản, không cần thẻ quốc tế.

| Gói | Bạn nhận gì | Giá |
|---|---|---|
| Kiểm tra 1 lần | 7 bài + echo check, báo cáo có link chia sẻ được | 99.000₫ |
| **Theo dõi 30 ngày** ([/eval/monitor](https://llm.hce.vn/eval/monitor)) | 30 lần đo (1/ngày), lịch sử + huy hiệu công khai tự cập nhật, cảnh báo webhook khi model bị tráo hoặc độ trễ tăng | 299.000₫ |

## 7 bài kiểm tra

| # | Bài | Bắt được gì |
|---|---|---|
| 1 | Thủ đô Việt Nam | năng lực tiếng Việt |
| 2 | `2 + 2*3` | tính toán cơ bản |
| 3 | Đại từ "Anh ấy" trong câu tiếng Việt | hiểu ngữ pháp tiếng Việt |
| 4 | Trả về đúng JSON `{"ok":true,"n":3}` | tuân thủ định dạng |
| 5 | Đúng 3 tên trái cây, cách nhau dấu phẩy | tuân lệnh chính xác |
| 6 | Đọc đoạn văn, trả về mã `ORCHID-5931` | đọc hiểu ngữ cảnh ngắn |
| 7 | Viết 3 bước nấu phở bò | trả lời hữu ích, không từ chối vô lý |

Cộng thêm **echo check**: `response.model` phải chứa tên model đã khai báo. Nhiều relay giá rẻ
trả `200 OK` nhưng âm thầm thay model bằng bản nhỏ hơn.

Kết luận: `KHOP` (≥6/7 + đúng echo) · `NGHI_NGO` (≥4/7 + đúng echo) · `KHONG_KHOP` · `KHONG_RO`.

## Kết quả đo gần nhất (pool miễn phí của HCE)

| Model gửi tới | Kết luận | Đạt | Trung vị | Model thực sự trả lời |
|---|---|---|---|---|
| qwen3.8-27b | KHONG_KHOP | 7/7 | 1752 ms | Qwen3.8-27B, upstage/solar-mini-4-5-free, nvidia/nemotron-3.5-super-vl:free, reflection/beam-contributor |
| qwen3.5-397b | KHONG_KHOP | 7/7 | 1860 ms | nvidia/nemotron-3.5-super-vl:free, reflection/beam-contributor |
| nemotron-3-ultra-550b | KHONG_KHOP | 7/7 | 2011 ms | reflection/beam-contributor, upstage/solar-mini-4-5-free, nvidia/nemotron-3.5-super-vl:free |
| auto | KHONG_KHOP | 7/7 | 3539 ms | reflection/beam-contributor, nvidia/nemotron-3.5-super-vl:free, koboldcpp/L3-8B-Stheno-v3.2, Qwen3.8-27B, kilo-auto/free |
| llama-3.3-70b | KHONG_KHOP | 6/7 | 2249 ms | nvidia/nemotron-3.5-super-vl:free, reflection/beam-contributor |
| deepseek-v4.1-flash | KHONG_KHOP | 6/7 | 2459 ms | nvidia/nemotron-3.5-super-vl:free, reflection/beam-contributor |
| gpt-oss-120b | KHONG_KHOP | 1/7 | 2037 ms | gpt-oss-120b |
| fusion | KHONG_RO | 0/7 | — ms | — |

Ngày đo: 2026-12-25. Dữ liệu máy đọc: [`leaderboard.json`](./leaderboard.json).

## Chạy miễn phí trên máy bạn (CLI, không gửi dữ liệu đi đâu khác)

```bash
node agentqa-probe.mjs --base-url https://api.example.com/v1 --model deepseek-v4.1-flash --key sk-...
```

In ra ngay trên terminal: 7 bài kiểm tra, model thực sự trả lời, echo khớp hay không, kết luận.
Muốn báo cáo có link chia sẻ được: https://llm.hce.vn/eval/

## Dùng qua HTTP

```bash
# 1. Tạo đơn kiểm tra → nhận mã đơn + link VietQR
curl -s -X POST https://llm.hce.vn/eval/order \
  -d 'base=https://api.example.com/v1&model=deepseek-v4.1-flash&key=sk-...'
# 2. Chuyển khoản 99.000₫, nội dung = mã đơn (VD: QAxxxxxx)
# 3. Trang đơn tự chuyển sang bước chạy kiểm tra khi webhook SePay báo tiền về.
```

## Giấy phép / dữ liệu

Dữ liệu trong repo này do script đo trên pool của HCE tạo; dùng tự do kèm nguồn.
