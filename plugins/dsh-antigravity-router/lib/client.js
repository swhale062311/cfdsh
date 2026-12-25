window.__ModuleLoader__.load({
  id: "dsh-antigravity-router",
  factory: (require) => {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const React = require("react");
    const { createElement: h, useState, useEffect, useCallback, useMemo } = React;

    const TITLE_SETTINGS = "Điều phối & Subagent";
    const TITLE_PLUGINS = "Điều phối & Subagent (Antigravity)";
    const SUMMARY_TEXT = "Tùy biến trực quan Model Điều Phối, Subagent mặc định, 5 vai trò chuyên biệt (Research, Browser, Coding, Review, Workflow) và Model nén ngữ cảnh.";

    const MAIN_NS = "agent-default-model";
    const SUB_NS = "subagent-model-selection-settings";
    const ROUTER_NS = "antigravity-model-router";

    const ROLE_ROWS = [
      { key: "researchRoute", label: "🔍 Tìm kiếm & Đọc Codebase", desc: "Đọc hiểu dự án, tìm file và tra cứu tài liệu." },
      { key: "browserRoute", label: "🌐 Điều khiển Trình duyệt Chrome", desc: "Thao tác web UI, form, Playwright MCP." },
      { key: "codingRoute", label: "💻 Viết Code & Sửa File", desc: "Sinh code mới, refactor và viết unit test." },
      { key: "reviewRoute", label: "🧠 Review Kiến trúc & Debug sâu", desc: "Kiểm tra bug khó, phân tích hiệu năng và diff." },
      { key: "workflowRoute", label: "⚡ Chạy Lô Song Song (Workflow)", desc: "Các worker con trong pipeline / batch nhiều file." }
    ];

    const EFFORTS = [
      { value: "default", label: "Mặc định" },
      { value: "off", label: "Tắt (Off — Tiết kiệm nhất)" },
      { value: "low", label: "Thấp (Low)" },
      { value: "medium", label: "Trung bình (Medium)" },
      { value: "high", label: "Cao (High)" }
    ];

    const PRESETS = [
      {
        id: "antigravity",
        label: "⚡ Chuẩn Antigravity (Khuyên dùng)",
        build: () => ({
          mainRoute: "kingofapi-claude/claude-sonnet-5-5",
          mainEffort: "medium",
          subDefault: "kingofapi-claude/claude-haiku-5-5",
          researchRoute: "kingofapi/gpt-6-luna@low",
          browserRoute: "kingofapi-claude/claude-haiku-5-5@low",
          codingRoute: "kingofapi-claude/claude-sonnet-5-5@medium",
          reviewRoute: "kingofapi-claude/claude-opus-5-5@high",
          workflowRoute: "kingofapi/gpt-6-luna",
          compactionRoute: "kingofapi/gpt-6-luna"
        })
      },
      {
        id: "deepseek-ultra",
        label: "🧊 Siêu Cache DeepSeek (≤ $1 / 100M)",
        build: () => ({
          mainRoute: "deepseek-official/deepseek-flash",
          mainEffort: "off",
          subDefault: "deepseek-official/deepseek-flash",
          researchRoute: "default",
          browserRoute: "default",
          codingRoute: "default",
          reviewRoute: "default",
          workflowRoute: "default",
          compactionRoute: "deepseek-official/deepseek-flash"
        })
      },
      {
        id: "eco",
        label: "💸 Siêu Tiết Kiệm",
        build: () => ({
          mainRoute: "kingofapi/deepseek-v4.1-flash-1214",
          mainEffort: "off",
          subDefault: "kingofapi/gpt-6-luna",
          researchRoute: "kingofapi/gpt-6-luna@off",
          browserRoute: "kingofapi/deepseek-v4.1-flash-1214@off",
          codingRoute: "kingofapi/deepseek-v4.1-flash-1214@low",
          reviewRoute: "kingofapi-claude/claude-haiku-5-5@low",
          workflowRoute: "kingofapi/gpt-6-luna",
          compactionRoute: "kingofapi/gpt-6-luna"
        })
      },
      {
        id: "max",
        label: "🔥 Full Sức Mạnh",
        build: () => ({
          mainRoute: "kingofapi-claude/claude-opus-5-5",
          mainEffort: "high",
          subDefault: "kingofapi-claude/claude-sonnet-5-5",
          researchRoute: "kingofapi/gpt-6.3-astra@medium",
          browserRoute: "kingofapi-claude/claude-sonnet-5-5@low",
          codingRoute: "kingofapi-claude/claude-opus-5-5@high",
          reviewRoute: "kingofapi/gpt-6.3-astra@high",
          workflowRoute: "kingofapi-claude/claude-sonnet-5-5",
          compactionRoute: "kingofapi/gpt-6-luna"
        })
      },
      {
        id: "sync-main",
        label: "🔗 Đồng bộ theo Model Chính",
        build: (cur) => ({
          mainRoute: cur.mainRoute,
          mainEffort: cur.mainEffort,
          subDefault: "inherit",
          researchRoute: "default",
          browserRoute: "default",
          codingRoute: "default",
          reviewRoute: "default",
          workflowRoute: "default",
          compactionRoute: "auto"
        })
      }
    ];

    function splitRoute(route) {
      const raw = String(route || "default").trim();
      if (raw === "default" || raw === "auto") return { model: raw, effort: "default" };
      const idx = raw.lastIndexOf("@");
      if (idx > 0) {
        const eff = raw.slice(idx + 1);
        if (eff === "off" || eff === "low" || eff === "medium" || eff === "high") {
          return { model: raw.slice(0, idx), effort: eff };
        }
      }
      return { model: raw, effort: "default" };
    }

    function joinRoute(model, effort) {
      if (!model || model === "default" || model === "auto") return model || "default";
      if (!effort || effort === "default") return model;
      return `${model}@${effort}`;
    }

    function splitProviderModel(key) {
      const s = String(key || "");
      const idx = s.indexOf("/");
      if (idx <= 0) return null;
      return { provider: s.slice(0, idx), model: s.slice(idx + 1) };
    }

    function readDraftFromSnapshots(mainSnap, subSnap, routerSnap) {
      const mv = mainSnap?.value || {};
      const sv = subSnap?.value || {};
      const rv = routerSnap?.value || {};
      return {
        mainRoute: mv.provider && mv.model ? `${mv.provider}/${mv.model}` : "",
        mainEffort: mv.reasoningEffort || "default",
        subDefault: sv.defaultModel?.provider && sv.defaultModel?.model
          ? `${sv.defaultModel.provider}/${sv.defaultModel.model}`
          : "inherit",
        researchRoute: rv.researchRoute || "default",
        browserRoute: rv.browserRoute || "default",
        codingRoute: rv.codingRoute || "default",
        reviewRoute: rv.reviewRoute || "default",
        workflowRoute: rv.workflowRoute || "default",
        compactionRoute: rv.compactionRoute || "kingofapi/gpt-6-luna"
      };
    }

    function draftsEqual(a, b) {
      if (!a || !b) return false;
      const keys = [
        "mainRoute", "mainEffort", "subDefault",
        "researchRoute", "browserRoute", "codingRoute",
        "reviewRoute", "workflowRoute", "compactionRoute"
      ];
      return keys.every((k) => (a[k] ?? "") === (b[k] ?? ""));
    }

    const styles = {
      container: {
        maxWidth: "760px",
        display: "grid",
        gap: "16px",
        padding: "8px 0 24px",
        color: "var(--dsw-alias-label-primary, inherit)"
      },
      headerRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: "12px",
        flexWrap: "wrap"
      },
      title: { margin: 0, fontSize: "18px", fontWeight: 600 },
      subtitle: { margin: "4px 0 0", fontSize: "13px", color: "var(--dsw-alias-label-secondary, #9ca3af)" },
      presetBar: { display: "flex", flexWrap: "wrap", gap: "8px" },
      presetBtn: {
        border: "1px solid var(--dsw-alias-border-l4, rgba(255,255,255,0.14))",
        background: "var(--dsw-alias-bg-layer-3, #272930)",
        color: "var(--dsw-alias-label-primary, inherit)",
        borderRadius: "var(--dsw-radius-md, 8px)",
        padding: "7px 12px",
        fontSize: "12.5px",
        fontWeight: 500,
        cursor: "pointer"
      },
      card: {
        border: "1px solid var(--dsw-alias-border-l4, rgba(255,255,255,0.12))",
        background: "var(--dsw-alias-bg-layer-2, #1e1f24)",
        borderRadius: "var(--dsw-radius-lg, 12px)",
        padding: "14px 16px",
        display: "grid",
        gap: "12px"
      },
      cardTitle: { margin: 0, fontSize: "14px", fontWeight: 600 },
      cardHint: { margin: 0, fontSize: "12px", color: "var(--dsw-alias-label-secondary, #9ca3af)", lineHeight: 1.45 },
      row: {
        display: "grid",
        gridTemplateColumns: "minmax(180px, 1.2fr) minmax(190px, 1.6fr) 140px",
        gap: "10px",
        alignItems: "center"
      },
      rowSingle: {
        display: "grid",
        gridTemplateColumns: "minmax(180px, 1.2fr) minmax(240px, 2fr)",
        gap: "10px",
        alignItems: "center"
      },
      rowLabel: { fontSize: "13px", fontWeight: 500 },
      rowSub: { fontSize: "11.5px", color: "var(--dsw-alias-label-secondary, #9ca3af)", marginTop: "2px" },
      select: {
        width: "100%",
        minWidth: 0,
        height: "34px",
        padding: "0 10px",
        borderRadius: "var(--dsw-radius-md, 8px)",
        border: "1px solid var(--dsw-alias-border-l4, rgba(255,255,255,0.14))",
        backgroundColor: "var(--dsw-alias-bg-layer-3, #272930)",
        color: "var(--dsw-alias-label-primary, #f3f4f6)",
        font: "inherit",
        fontSize: "13px",
        cursor: "pointer"
      },
      optgroup: { backgroundColor: "#1a1c23", color: "#9ca3af" },
      option: { backgroundColor: "#1f2128", color: "#f3f4f6" },
      actionsBar: {
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: "10px",
        flexWrap: "wrap"
      },
      primaryBtn: {
        border: "none",
        borderRadius: "var(--dsw-radius-md, 8px)",
        padding: "8px 16px",
        fontSize: "13px",
        fontWeight: 600,
        cursor: "pointer",
        background: "var(--dsw-alias-state-business-primary, #3b82f6)",
        color: "#ffffff"
      },
      secondaryBtn: {
        border: "1px solid var(--dsw-alias-border-l4, rgba(255,255,255,0.14))",
        borderRadius: "var(--dsw-radius-md, 8px)",
        padding: "8px 14px",
        fontSize: "13px",
        cursor: "pointer",
        background: "transparent",
        color: "var(--dsw-alias-label-primary, inherit)"
      }
    };

    function AntigravityRouterPanel({ ctx, view }) {
      if (view === "summary") {
        return SUMMARY_TEXT;
      }

      const mainScope = useMemo(() => ctx.configForms.get(MAIN_NS), [ctx]);
      const subScope = useMemo(() => ctx.configForms.get(SUB_NS), [ctx]);
      const routerScope = useMemo(() => ctx.configForms.get(ROUTER_NS), [ctx]);

      const [snaps, setSnaps] = useState(() => ({
        main: mainScope.getSnapshot(),
        sub: subScope.getSnapshot(),
        router: routerScope.getSnapshot()
      }));
      const [groups, setGroups] = useState([]);
      const [catalogStatus, setCatalogStatus] = useState("loading");
      const [draft, setDraft] = useState(null);
      const [saving, setSaving] = useState(false);
      const [notice, setNotice] = useState(null);

      const loadCatalog = useCallback(async () => {
        setCatalogStatus("loading");
        try {
          const res = await ctx.remote.models.catalog();
          if (res && res.ok) {
            setGroups(Array.isArray(res.value?.groups) ? res.value.groups : []);
            setCatalogStatus("ready");
          } else {
            setCatalogStatus("error");
          }
        } catch {
          setCatalogStatus("error");
        }
      }, [ctx]);

      useEffect(() => {
        const refresh = () => {
          setSnaps({
            main: mainScope.getSnapshot(),
            sub: subScope.getSnapshot(),
            router: routerScope.getSnapshot()
          });
        };
        const u1 = mainScope.subscribe(refresh);
        const u2 = subScope.subscribe(refresh);
        const u3 = routerScope.subscribe(refresh);
        refresh();
        loadCatalog();
        return () => { u1(); u2(); u3(); };
      }, [mainScope, subScope, routerScope, loadCatalog]);

      const allReady = snaps.main?.status === "ready" && snaps.sub?.status === "ready" && snaps.router?.status === "ready";
      const writable = Boolean(snaps.main?.writable && snaps.sub?.writable && snaps.router?.writable);

      const hostDraft = useMemo(
        () => (allReady ? readDraftFromSnapshots(snaps.main, snaps.sub, snaps.router) : null),
        [allReady, snaps.main, snaps.sub, snaps.router]
      );

      useEffect(() => {
        if (!hostDraft) return;
        setDraft((prev) => (prev === null ? hostDraft : prev));
      }, [hostDraft]);

      const isDirty = Boolean(draft && hostDraft && !draftsEqual(draft, hostDraft));

      const knownModelSet = useMemo(() => {
        const set = new Set();
        for (const g of groups) {
          for (const m of g.models || []) {
            set.add(`${g.id}/${m.id}`);
          }
        }
        return set;
      }, [groups]);

      const updateField = (key, val) => {
        setNotice(null);
        setDraft((prev) => ({ ...(prev || {}), [key]: val }));
      };

      const renderModelSelect = (value, onChange, specialOptions, disabled) => {
        const hasCurrent = !value || specialOptions.some((o) => o.value === value) || knownModelSet.has(value);
        return h(
          "select",
          {
            value: value || "",
            disabled: disabled || saving,
            onChange: (e) => onChange(e.target.value),
            style: styles.select
          },
          ...specialOptions.map((o) =>
            h("option", { key: `sp:${o.value}`, value: o.value, style: styles.option }, o.label)
          ),
          !hasCurrent && value
            ? h("option", { key: `missing:${value}`, value, style: styles.option }, `${value} (đã cấu hình)`)
            : null,
          ...groups.map((g) =>
            h(
              "optgroup",
              { key: g.id, label: g.name || g.id, style: styles.optgroup },
              ...(g.models || []).map((m) => {
                const full = `${g.id}/${m.id}`;
                return h("option", { key: full, value: full, style: styles.option }, m.name || m.id);
              })
            )
          )
        );
      };

      const applyPreset = (preset) => {
        if (!draft) return;
        setNotice({ type: "info", text: `Đã áp thử preset "${preset.label}". Nhấn "Lưu & Áp dụng ngay" để ghi cấu hình.` });
        setDraft((prev) => preset.build(prev));
      };

      const handleDiscard = () => {
        if (hostDraft) setDraft(hostDraft);
        setNotice(null);
      };

      const handleSave = async () => {
        if (!draft || !hostDraft || saving || !writable) return;
        setSaving(true);
        setNotice(null);
        try {
          // 1. Save main default orchestrator model
          if (draft.mainRoute !== hostDraft.mainRoute || draft.mainEffort !== hostDraft.mainEffort) {
            const pm = splitProviderModel(draft.mainRoute);
            if (!pm) {
              setNotice({ type: "error", text: "Model Điều Phối không hợp lệ." });
              setSaving(false);
              return;
            }
            const mainOps = [
              { op: "set", path: ["provider"], value: pm.provider },
              { op: "set", path: ["model"], value: pm.model },
              draft.mainEffort === "default"
                ? { op: "unset", path: ["reasoningEffort"] }
                : { op: "set", path: ["reasoningEffort"], value: draft.mainEffort }
            ];
            const okMain = await mainScope.mutate(mainOps);
            if (!okMain) {
              setNotice({ type: "error", text: "Không thể lưu Model Điều Phối (xung đột hoặc bị từ chối)." });
              setSaving(false);
              return;
            }
          }

          // 2. Save subagent default model & ensure all selected role models are authorized
          const routeMap = new Map();
          const pushRoute = (r) => {
            if (!r || r.provider === "" || r.model === "") return;
            routeMap.set(`${r.provider}\0${r.model}`, { provider: r.provider, model: r.model });
          };
          for (const g of groups) {
            for (const m of g.models || []) pushRoute({ provider: g.id, model: m.id });
          }
          for (const r of snaps.sub?.value?.allowedModels || []) pushRoute(r);
          if (draft.subDefault !== "inherit") pushRoute(splitProviderModel(draft.subDefault));
          for (const r of ROLE_ROWS) {
            const parsed = splitRoute(draft[r.key]);
            if (parsed.model !== "default" && parsed.model !== "auto") {
              pushRoute(splitProviderModel(parsed.model));
            }
          }
          const nextAllowed = Array.from(routeMap.values());
          const subOps = [{ op: "set", path: ["enabled"], value: true }];
          if (nextAllowed.length > 0) {
            subOps.push({ op: "set", path: ["allowedModels"], value: nextAllowed });
          }
          if (draft.subDefault === "inherit") {
            subOps.push({ op: "unset", path: ["defaultModel"] });
          } else {
            const subPm = splitProviderModel(draft.subDefault);
            if (subPm) subOps.push({ op: "set", path: ["defaultModel"], value: subPm });
          }
          const okSub = await subScope.mutate(subOps);
          if (!okSub) {
            setNotice({ type: "error", text: "Không thể lưu cấu hình Subagent mặc định." });
            setSaving(false);
            return;
          }

          // 3. Save specialized roles & compaction route
          const routerOps = [
            "researchRoute", "browserRoute", "codingRoute",
            "reviewRoute", "workflowRoute", "compactionRoute"
          ].map((k) => ({ op: "set", path: [k], value: draft[k] || (k === "compactionRoute" ? "auto" : "default") }));

          const okRouter = await routerScope.mutate(routerOps);
          if (!okRouter) {
            setNotice({ type: "error", text: "Không thể lưu phân vai Subagent / Compaction." });
            setSaving(false);
            return;
          }

          setNotice({ type: "success", text: "✅ Đã lưu cấu hình thành công! Áp dụng ngay cho các phiên mới và lượt gọi Subagent tiếp theo." });
        } catch (err) {
          setNotice({ type: "error", text: `Lỗi khi lưu: ${err?.message || String(err)}` });
        } finally {
          setSaving(false);
        }
      };

      if (!allReady || !draft) {
        return h("div", { style: styles.container },
          h("h2", { style: styles.title }, TITLE_SETTINGS),
          h("p", { style: styles.subtitle }, "Đang tải cấu hình & danh sách model...")
        );
      }

      return h("div", { style: styles.container },
        h("div", { style: styles.headerRow },
          h("div", null,
            h("h2", { style: styles.title }, TITLE_SETTINGS),
            h("p", { style: styles.subtitle }, "Tùy biến nhanh Model Điều Phối, Subagent theo vai trò và Nén ngữ cảnh bằng nút bấm — không cần sửa file thủ công.")
          ),
          h("button", {
            type: "button",
            onClick: loadCatalog,
            disabled: catalogStatus === "loading" || saving,
            style: styles.presetBtn
          }, catalogStatus === "loading" ? "Đang tải model…" : "↻ Làm mới model")
        ),

        h("div", { style: styles.presetBar },
          ...PRESETS.map((p) =>
            h("button", {
              key: p.id,
              type: "button",
              disabled: !writable || saving,
              onClick: () => applyPreset(p),
              style: styles.presetBtn
            }, p.label)
          )
        ),

        // Card 1: Main Orchestrator
        h("section", { style: styles.card },
          h("h3", { style: styles.cardTitle }, "1. Model Điều Phối Mặc Định (Lead / Orchestrator)"),
          h("p", { style: styles.cardHint }, "Áp dụng cho mỗi phiên làm việc mới. Trong phiên đang chat, bạn vẫn có thể đổi nóng ngay ở góc dưới bên phải khung chat hoặc gõ /model."),
          h("div", { style: styles.row },
            h("div", null,
              h("div", { style: styles.rowLabel }, "Model chính & mức suy luận"),
              h("div", { style: styles.rowSub }, "Chịu trách nhiệm lập kế hoạch & điều phối")
            ),
            renderModelSelect(draft.mainRoute, (v) => updateField("mainRoute", v), [], !writable),
            h("select", {
              value: draft.mainEffort,
              disabled: !writable || saving,
              onChange: (e) => updateField("mainEffort", e.target.value),
              style: styles.select
            }, ...EFFORTS.map((ef) => h("option", { key: ef.value, value: ef.value, style: styles.option }, ef.label)))
          )
        ),

        // Card 2: Default Subagent
        h("section", { style: styles.card },
          h("h3", { style: styles.cardTitle }, "2. Model Subagent Mặc Định Chung"),
          h("p", { style: styles.cardHint }, "Model này được dùng khi gọi subagent mà không chỉ định vai trò riêng."),
          h("div", { style: styles.rowSingle },
            h("div", null,
              h("div", { style: styles.rowLabel }, "Subagent mặc định"),
              h("div", { style: styles.rowSub }, "Khuyên dùng model nhanh/rẻ để tiết kiệm token")
            ),
            renderModelSelect(
              draft.subDefault,
              (v) => updateField("subDefault", v),
              [{ value: "inherit", label: "🔗 Giống Model Điều Phối hiện tại" }],
              !writable
            )
          )
        ),

        // Card 3: Specialized Subagent Roles
        h("section", { style: styles.card },
          h("h3", { style: styles.cardTitle }, "3. Phân Vai Subagent Chuyên Biệt (Tùy chọn theo công việc)"),
          h("p", { style: styles.cardHint }, "Tự động đồng bộ vào quy tắc điều phối để Lead chọn đúng model bạn muốn cho từng loại việc."),
          ...ROLE_ROWS.map((r) => {
            const parsed = splitRoute(draft[r.key]);
            return h("div", { key: r.key, style: styles.row },
              h("div", null,
                h("div", { style: styles.rowLabel }, r.label),
                h("div", { style: styles.rowSub }, r.desc)
              ),
              renderModelSelect(
                parsed.model,
                (nextModel) => updateField(r.key, joinRoute(nextModel, parsed.effort)),
                [
                  { value: "default", label: "📌 Theo Subagent mặc định" },
                  { value: "auto", label: "🤖 Để Điều Phối tự chọn" }
                ],
                !writable
              ),
              h("select", {
                value: parsed.effort,
                disabled: !writable || saving || parsed.model === "default" || parsed.model === "auto",
                onChange: (e) => updateField(r.key, joinRoute(parsed.model, e.target.value)),
                style: styles.select
              }, ...EFFORTS.map((ef) => h("option", { key: ef.value, value: ef.value, style: styles.option }, ef.label)))
            );
          })
        ),

        // Card 4: Compaction Summarizer
        h("section", { style: styles.card },
          h("h3", { style: styles.cardTitle }, "4. Model Nén & Tóm Tắt Ngữ Cảnh (/compact & Auto-Compaction)"),
          h("p", { style: styles.cardHint }, "Model chạy nền để tóm tắt lịch sử hội thoại khi phiên dài, giúp không tốn token Opus/GPT-6.3."),
          h("div", { style: styles.rowSingle },
            h("div", null,
              h("div", { style: styles.rowLabel }, "Model tóm tắt"),
              h("div", { style: styles.rowSub }, "Khuyên dùng GPT-6 Luna hoặc DeepSeek V4.1 Flash")
            ),
            renderModelSelect(
              draft.compactionRoute,
              (v) => updateField("compactionRoute", v),
              [{ value: "auto", label: "🔄 Tự động dùng Model đang chat" }],
              !writable
            )
          )
        ),

        notice ? h("div", {
          role: notice.type === "error" ? "alert" : "status",
          style: {
            padding: "10px 12px",
            borderRadius: "var(--dsw-radius-md, 8px)",
            fontSize: "13px",
            background: notice.type === "error"
              ? "rgba(239, 68, 68, 0.16)"
              : notice.type === "info"
                ? "rgba(59, 130, 246, 0.16)"
                : "rgba(34, 197, 94, 0.16)",
            border: "1px solid " + (
              notice.type === "error"
                ? "rgba(239, 68, 68, 0.35)"
                : notice.type === "info"
                  ? "rgba(59, 130, 246, 0.35)"
                  : "rgba(34, 197, 94, 0.35)"
            )
          }
        }, notice.text) : null,

        h("div", { style: styles.actionsBar },
          !writable ? h("span", { style: { fontSize: "12px", color: "#f59e0b", marginRight: "auto" } }, "Chế độ hiện tại chỉ đọc (read-only).") : null,
          h("button", {
            type: "button",
            disabled: !isDirty || saving,
            onClick: handleDiscard,
            style: { ...styles.secondaryBtn, opacity: (!isDirty || saving) ? 0.5 : 1 }
          }, "Hoàn tác nháp"),
          h("button", {
            type: "button",
            disabled: !writable || !isDirty || saving,
            onClick: handleSave,
            style: { ...styles.primaryBtn, opacity: (!writable || !isDirty || saving) ? 0.55 : 1 }
          }, saving ? "Đang lưu…" : "💾 Lưu & Áp dụng ngay")
        )
      );
    }

    const inject = ["slots", "remote", "remote.models", "configForms"];

    function apply(ctx) {
      ctx.slots.inject("settings.section", () =>
        ctx.slots.register(
          {
            name: "settings.section",
            id: "antigravity-router",
            order: 15,
            label: () => TITLE_SETTINGS
          },
          (props) => h(AntigravityRouterPanel, { ...props, ctx })
        )
      );

      ctx.effect(
        () =>
          ctx.configForms.whileServed([ROUTER_NS], () =>
            ctx.slots.inject("plugins.item", () =>
              ctx.slots.register(
                {
                  name: "plugins.item",
                  id: "antigravity-router",
                  order: 5,
                  label: () => TITLE_PLUGINS
                },
                (props) => h(AntigravityRouterPanel, { ...props, ctx })
              )
            )
          ),
        "dsh-antigravity-router: plugins item"
      );
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.AntigravityRouterPanel = AntigravityRouterPanel;
    return module.exports;
  }
});
