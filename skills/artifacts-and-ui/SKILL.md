---
name: artifacts-and-ui
description: Tạo và trình bày Artifact trong khung Preview bên phải. Dùng cho báo cáo dài, tài liệu, kế hoạch, bảng so sánh, dashboard, biểu đồ, sơ đồ và widget HTML tương tác với CSS/JavaScript/SVG/Canvas.
---

# Artifacts & Interactive UI

Tạo sản phẩm hoàn chỉnh dưới dạng file và dùng `present` để người dùng mở trực tiếp trong khung Preview bên phải, thay vì đổ nội dung dài vào khung chat.

## 1. Khi nào sử dụng
- Báo cáo nghiên cứu, tài liệu kỹ thuật, hướng dẫn hoặc kế hoạch chi tiết.
- Bảng so sánh, roadmap, checklist hoặc nội dung cần lưu và chỉnh sửa lâu dài.
- Dashboard, biểu đồ, infographic, sơ đồ kiến trúc hoặc luồng xử lý.
- Calculator, simulator, playground, prototype hoặc widget HTML tương tác.
- Khi người dùng yêu cầu Artifact, Preview hoặc giao diện trực quan chạy thử.

Không tạo Artifact cho câu trả lời ngắn hoặc sửa code nguồn thông thường.

## 2. Quy trình tạo Artifact
1. Chọn định dạng `.md` cho tài liệu/báo cáo hoặc `.html` cho giao diện/biểu đồ tương tác.
2. Lưu vào thư mục `artifacts/` trong workspace hiện tại (ví dụ `artifacts/implementation-plan.md`, `artifacts/dashboard.html`).
3. Dùng công cụ `write` / `edit` để tạo nội dung hoàn chỉnh, sạch lỗi.
4. Gọi công cụ `present` với `files: [{ path, description }]` để hiển thị Thẻ Artifact (Deliverable Card) mở trực tiếp trong khung Preview bên phải.
5. Trong chat chỉ tóm tắt ngắn gọn kết quả chính hoặc câu hỏi cần người dùng quyết định; **không** chép lại toàn bộ nội dung Artifact.

## 3. Markdown Artifact (`.md`)
- Mở đầu bằng tiêu đề `#` rõ ràng và tóm tắt ngắn.
- Phân cấp bằng heading, danh sách, bảng Markdown, checklist `- [ ]` và code block.
- Sử dụng GitHub-style alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`) cho điểm quan trọng.

## 4. Interactive HTML Widget (`.html`)
- Tạo một file HTML5 độc lập tự chứa đầy đủ CSS và JavaScript nội tuyến (`<style>` và `<script>`), chạy offline hoàn toàn trong sandbox iframe của khung Preview bên phải.
- Thiết kế responsive, hỗ trợ cả giao diện tối và sáng qua CSS variables và `@media (prefers-color-scheme: dark)`.
- Dùng SVG hoặc HTML5 `<canvas>` cho biểu đồ, sơ đồ kiến trúc và minh họa trực quan.
- Bảo đảm các nút bấm, tab, bộ lọc, slider hoạt động thực sự; gắn nhãn rõ nếu dùng dữ liệu mẫu.
- Không nhúng API key, token hoặc thông tin nhạy cảm vào file HTML.

## 5. Kiểm tra & cập nhật
- Nếu cần kiểm thử giao diện HTML chạy thực tế trên trình duyệt, ủy quyền cho `subagent` dùng `mcp__browser__load_tools` để kiểm tra qua Chrome.
- Khi người dùng yêu cầu chỉnh sửa, cập nhật trực tiếp file Artifact cũ và gọi lại `present`.
