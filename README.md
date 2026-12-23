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

## Đã loại bỏ khỏi repo
- `.credentials.yaml`, `.anonymous-user-id`, `.env*`, `*.key`
- `node_modules/`, `dsh-runtimes/`
- `sessions/`, `storages/`, `attachments/`, `llm-deepseek/`, `browser-artifacts/`
- Toàn bộ đường dẫn user cá nhân (`C:\Users\<user>`), `baseURL` riêng và tên biến môi trường API cá nhân.
