# cfdsh — DeepSeek Harness Configuration Template

Bộ cấu hình **DeepSeek Harness (`~/.dsh`)** theo kiến trúc **Unified Antigravity Mode**: gồm `AGENTS.md`, plugin giao diện điều phối model / subagent / nén ngữ cảnh (`dsh-antigravity-router`), skill `artifacts-and-ui`, và profile mẫu cho cả `desktop` và `web`.

> **Lưu ý bảo mật:** Repo này đã được lọc sạch toàn bộ API key, token, `.credentials.yaml`, `.anonymous-user-id`, lịch sử session, `storages/`, `attachments/`, `dsh-runtimes/`, `node_modules/` và thông tin cá nhân. Bạn cần tự điền API key, endpoint và đường dẫn máy của mình sau khi tải về.

## Cấu trúc thư mục

```text
cfdsh/
├── AGENTS.md                              # Rules & hướng dẫn điều phối model / subagent
├── plugins/
│   └── dsh-antigravity-router/            # Plugin UI Settings -> Điều phối & Subagent
│       ├── package.json
│       └── lib/
│           ├── index.js                   # Backend (dùng os.homedir(), không hardcode user)
│           └── client.js                  # Frontend UI
├── profiles/
│   ├── desktop/                           # Patch layer cho DSH Desktop
│   │   ├── cordis.yml
│   │   ├── cordis.patch.yml
│   │   ├── package.json
│   │   └── pnpm-workspace.yaml
│   └── web/                               # Patch layer cho DSH Web
│       ├── cordis.yml
│       ├── cordis.patch.yml
│       ├── package.json
│       └── pnpm-workspace.yaml
└── skills/
    └── artifacts-and-ui/
        └── SKILL.md                       # Hướng dẫn tạo báo cáo/UI artifacts
```

## Cách cài đặt & gắn cấu hình riêng

1. **Sao chép vào thư mục cấu hình DSH** (`%USERPROFILE%\.dsh` trên Windows hoặc `~/.dsh` trên macOS/Linux):
   - Copy `AGENTS.md`, `plugins/`, `profiles/`, `skills/` vào `~/.dsh/` (không ghi đè `.credentials.yaml` hiện có của bạn).

2. **Thay các placeholder cá nhân** trong `profiles/desktop/cordis.patch.yml` và `profiles/web/cordis.patch.yml`:
   - `<YOUR_USER>` → tên user Windows của bạn (VD: `C:\Users\YourName\.dsh\...`).
   - `https://YOUR_API_BASE_URL/v1` (và `https://YOUR_API_BASE_URL`) → endpoint OpenAI-compatible / Anthropic-compatible của bạn.
   - `YOUR_API_KEY_ENV` → tên biến môi trường chứa API key (VD: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, ...).
   - `<PATH_TO_PLAYWRIGHT_MCP>` → đường dẫn thư mục cài `@playwright/mcp` (nếu dùng browser MCP; nếu không dùng thì có thể tắt/xoá block `mcp-browser`).

3. **Gắn API key của bạn**:
   - Thiết lập biến môi trường trùng với `apiKeyEnv` bạn đã điền ở bước 2, hoặc cấu hình trực tiếp trong giao diện Settings của DeepSeek Harness (`.credentials.yaml` đã được đưa vào `.gitignore`).

4. **Tùy biến model / subagent (tùy chọn)**:
   - Mở DeepSeek Harness → **Settings → Điều phối & Subagent** để chọn model mặc định và model cho từng vai trò (`Research`, `Browser`, `Coding`, `Review`, `Workflow`, `Compaction`).
   - Tên route mẫu mặc định trong template là `kingofapi` / `kingofapi-claude` / `deepseek-official` / `deepseek`; bạn có thể đổi tên provider/model cho khớp với endpoint của mình trong `cordis.patch.yml` và `plugins/dsh-antigravity-router/lib/client.js`.

## Tối ưu KV Cache & Chi phí (mục tiêu ≤ \$1 / 100M tokens trên `deepseek-flash`)

Cấu hình mặc định đã được tinh chỉnh để đạt **tỷ lệ cache hit ~99%+** và cắt giảm tối đa output tokens:

- **Tắt thinking mặc định (`llm-deepseek: reasoningEffort: 'off'`, `maxTokens: 16384`)**: DSH tự gửi `thinking: { type: "disabled" }` — giảm ~80% output tokens (output đắt gấp **200×** cache hit). Lưu ý luôn bọc `'off'` trong dấu nháy để YAML không parse nhầm thành boolean `false`. Có thể bật lại `low`/`high` trong UI khi debug khó, hoặc bỏ comment `thinking: disabled` để khoá cứng tắt thinking.
- **Chống compaction thrashing (`compaction-basic`)**: nâng `thresholdRatio` từ `0.15` → **`0.85`**, `retainRatio` từ `0.05` → **`0.20`**, `headroomTokens: 32768` (và `0.82` / `0.25` / `8192` cho model 128K) để không nén liên tục làm vỡ prefix cache.
- **Tắt `tool-result-pruner` (`disabled: true`)**: tránh sửa ngược tool output cũ trong history (phá vỡ KV prefix cache); thay bằng `spill-policy: maxInlineTokens: 2500` để chặn output quá lớn ngay từ đầu trước khi vào history.
- **Giảm nhiễu timestamp (`time-context: refreshIntervalMs: 3600000`)**: 1 giờ thay vì 10 phút mặc định.
- **Thu gọn đọc/tìm file (`tool-fs` / `tool-fs-search`)**: `readLimit: 300`, `readMaxBytes: 20480`, `globMaxResults: 50`, `grepMaxMatches: 40`.
- **Preset UI mới — `🧊 Siêu Cache DeepSeek (≤ $1 / 100M)`** trong **Settings → Điều phối & Subagent**: giữ toàn bộ main + subagent + compaction cùng một route `deepseek-official/deepseek-flash@off` để tránh đổi model giữa session (đổi model ở context lớn gây 100% cache miss).
- **Mẹo giờ Off-Peak (giảm 50%)**: tránh chạy batch nặng trong khung Peak của DeepSeek (`01:00–04:00` & `06:00–10:00` UTC T2–T6, tức `08:00–11:00` & `13:00–17:00` GMT+7).

> Ước tính thực tế với `deepseek-flash` **off-peak** (99% cache hit, 0.6% miss, 0.4% output khi tắt thinking):
> `99 × $0.003 + 0.6 × $0.15 + 0.4 × $0.60 =` **`$0.63` / 100M tokens** (~159M tokens / \$1).

## Đã loại bỏ khỏi repo
- `.credentials.yaml`, `.anonymous-user-id`, `.env*`, `*.key`
- `node_modules/`, `dsh-runtimes/`
- `sessions/`, `storages/`, `attachments/`, `llm-deepseek/`, `browser-artifacts/`
- Toàn bộ đường dẫn user cá nhân (`C:\Users\<user>`), `baseURL` riêng và tên biến môi trường API cá nhân.
