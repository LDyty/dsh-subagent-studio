window.__ModuleLoader__.load({ id: "dsh-subagent-studio", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let react = require("react");
let react_jsx_runtime = require("react/jsx-runtime");
//#region src/client-style.js
/** 子代理团队面板的样式。 */
const STYLE = `
.st-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}
.st-root *, .st-root *::before, .st-root *::after { box-sizing: border-box; }
.st-root button, .st-root input, .st-root select, .st-root textarea { font: inherit; }
.st-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.st-heading { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.st-title { margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; }
.st-desc { margin: 0; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.st-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  height: 28px; padding: 0 9px; border: 0; border-radius: var(--dsw-radius-md);
  background: transparent; color: var(--dsw-alias-label-primary);
  font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer;
}
.st-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.st-button:disabled { opacity: .45; cursor: not-allowed; }
.st-button-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
.st-button-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.st-button-outline { border: 0.5px solid var(--dsw-alias-border-l3); }
.st-button-danger { color: var(--dsw-alias-state-error-primary); }
.st-button:focus-visible, .st-input:focus-visible, .st-select:focus-visible, .st-textarea:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.st-banner {
  margin: 0; padding: 8px 10px; border-radius: var(--dsw-radius-md);
  font-size: 11px; line-height: 17px; overflow-wrap: anywhere;
}
.st-banner-error { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: var(--dsw-alias-state-error-primary); }
.st-banner-notice { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); color: var(--dsw-alias-state-success-primary); }
.st-banner-muted {
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  border: 0.5px solid var(--dsw-alias-border-l2);
}
.st-meta { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-meta code, .st-row-meta code {
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10.5px; overflow-wrap: anywhere;
}
.st-form {
  display: flex; flex-direction: column; gap: 9px; padding: 10px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
}
.st-start-form { border-color: var(--dsw-alias-state-business-primary); }
.st-section-head { display: flex; flex-direction: column; gap: 3px; }
.st-section-title { margin: 0; font-size: 12px; font-weight: 500; line-height: 19px; overflow-wrap: anywhere; }
.st-section-desc { margin: 0; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.st-field-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
.st-label { font-size: 11px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.st-input, .st-select, .st-textarea {
  width: 100%; padding: 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary);
  font-size: 12px; line-height: 18px;
}
.st-input:disabled, .st-select:disabled, .st-textarea:disabled { opacity: .55; }
.st-input::placeholder, .st-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
.st-textarea { resize: vertical; min-height: 72px; }
.st-select { min-height: 31px; }
.st-hint { margin: 0; font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.st-tree {
  display: flex; flex-direction: column; gap: 1px; padding: 6px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  max-height: 360px; overflow: auto;
}
.st-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 5px 4px; border-radius: var(--dsw-radius-sm); }
.st-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.st-row-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.st-row-title { font-size: 12px; line-height: 19px; overflow-wrap: anywhere; }
.st-row-meta { display: flex; align-items: center; gap: 4px 7px; flex-wrap: wrap; font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.st-row-actions { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }
.st-row-actions .st-button { height: 24px; padding: 0 6px; font-size: 11px; }
.st-badge {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-tertiary);
  font-size: 10px; line-height: 15px; white-space: nowrap;
}
.st-badge-running { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.st-empty { padding: 14px 6px; text-align: center; font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.st-help { font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-help summary { cursor: pointer; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-help-steps {
  display: flex; flex-direction: column; gap: 3px;
  margin: 6px 0 0; padding-left: 18px;
}
.st-help .st-hint { margin-top: 5px; }
.st-archived { display: flex; flex-direction: column; gap: 6px; }
.st-archived summary { cursor: pointer; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-archived-list { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
.st-archived-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); font-size: 11px; }
.st-loading { padding: 10px 2px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.st-root-name { display: flex; flex-direction: column; gap: 5px; margin: 0; }
.st-root-name-row { display: flex; align-items: flex-end; gap: 8px; flex-wrap: wrap; }
.st-root-name-label {
  display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 160px;
  font-size: 11px; font-weight: 500; line-height: 17px; color: var(--dsw-alias-label-secondary);
}
.st-root-name-dock {
  width: 100%; margin: 0 0 8px; padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px;
}
.st-root-name-dock *, .st-root-name-dock *::before, .st-root-name-dock *::after { box-sizing: border-box; }
.st-root-name-dock button, .st-root-name-dock input { font: inherit; }
.st-root-name-compact .st-hint { font-size: 10px; line-height: 15px; }
.st-root-name-compact .st-banner { padding: 6px 8px; }
`;
//#endregion
//#region src/team-util.js
const AGENT_NAME = /^[a-z][a-z0-9-]{0,31}$/u;
/** 校验根代理名称；返回错误文字或 null。与子代理名称使用同一套 ASCII 规则。 */
function validateRootAgentName(name) {
	if (typeof name !== "string" || name.length === 0) return "根代理名称不能为空";
	if (!AGENT_NAME.test(name)) return "根代理名称只能使用 1–32 个小写字母、数字和连字符，并且以字母开头";
	return null;
}
/**
* 计算当前可见成员：隐藏成员及其整个后代都不显示。
* @param {readonly {id:string,parentId:string}[]} members 平铺的成员列表。
* @param {readonly string[]} hidden 被移出团队的成员 ID。
* @param {string} rootSessionId 团队根会话 ID。
* @returns {Set<string>} 可见成员 ID。
*/
function visibleMemberIds(members, hidden, rootSessionId) {
	const hiddenSet = new Set(hidden);
	const children = /* @__PURE__ */ new Map();
	for (const member of members) {
		const list = children.get(member.parentId) ?? [];
		list.push(member);
		children.set(member.parentId, list);
	}
	const visible = /* @__PURE__ */ new Set();
	const visit = (parentId) => {
		for (const child of children.get(parentId) ?? []) {
			if (hiddenSet.has(child.id)) continue;
			visible.add(child.id);
			visit(child.id);
		}
	};
	visit(rootSessionId);
	return visible;
}
//#endregion
//#region src/client.jsx
/**
* 浏览器端：会话面板中的「子代理团队」区域。页面只读取宿主状态并调用
* 添加/归档接口；真实的成员创建和停止由宿主完成。
*/
const API_ROOT = "api/subagent-studio";
const POLL_MS = 5e3;
const MODE_LABELS = {
	continuable: "可继续",
	"one-shot": "单次",
	external: "外部",
	unknown: "未知"
};
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
async function request(path, options = {}) {
	const init = {
		method: options.method ?? "GET",
		headers: {}
	};
	if (options.body !== void 0) {
		init.headers["content-type"] = "application/json";
		init.body = JSON.stringify(options.body);
	}
	const response = await fetch(`${API_ROOT}/${path}`, init);
	let payload = null;
	try {
		payload = await response.json();
	} catch {
		payload = null;
	}
	if (!response.ok || payload?.ok === false) throw new Error(payload?.error || `请求失败（HTTP ${response.status}）`);
	return payload;
}
function presetName(presets, id) {
	if (typeof id !== "string" || id.length === 0) return "无预设记录";
	const row = presets.find((candidate) => candidate.id === id);
	return row?.name || row?.id || id;
}
function memberTitle(member) {
	return member.label || member.name || member.id;
}
function memberPresetName(presets, member) {
	if (member.pending === true && member.presetId === null) return "继承父级";
	return presetName(presets, member.presetId);
}
/** 编辑团队根代理名称；空会话的 composer dock 与会话面板共用。 */
function RootNameEditor({ sessionId, compact = false }) {
	const [name, setName] = (0, react.useState)("");
	const [savedName, setSavedName] = (0, react.useState)("");
	const [loading, setLoading] = (0, react.useState)(true);
	const [saving, setSaving] = (0, react.useState)(false);
	const [error, setError] = (0, react.useState)(null);
	const [notice, setNotice] = (0, react.useState)(null);
	const load = (0, react.useCallback)(async () => {
		if (sessionId === void 0) return;
		setLoading(true);
		try {
			const payload = await request(`root-name?sessionId=${encodeURIComponent(sessionId)}`);
			setName(payload.rootName);
			setSavedName(payload.rootName);
			setError(null);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setLoading(false);
		}
	}, [sessionId]);
	(0, react.useEffect)(() => {
		load();
	}, [load]);
	const save = async (event) => {
		event.preventDefault();
		if (saving || sessionId === void 0) return;
		const rootName = name.trim();
		const problem = validateRootAgentName(rootName);
		if (problem !== null) {
			setError(problem);
			setNotice(null);
			return;
		}
		setSaving(true);
		setError(null);
		setNotice(null);
		try {
			const payload = await request("root-name", {
				method: "POST",
				body: {
					sessionId,
					rootName
				}
			});
			setName(payload.rootName);
			setSavedName(payload.rootName);
			setNotice("已保存根代理名称，后续请求使用新名称。");
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
		className: `st-root-name${compact ? " st-root-name-compact" : ""}`,
		onSubmit: save,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "st-root-name-row",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
					className: "st-root-name-label",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "根代理名称" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
						className: "st-input",
						value: name,
						onChange: (event) => {
							setName(event.target.value);
						},
						disabled: loading || saving,
						maxLength: 32,
						placeholder: "lead",
						spellCheck: false,
						autoComplete: "off"
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "st-button st-button-primary",
					disabled: loading || saving || name.trim() === savedName,
					children: saving ? "保存中…" : "保存"
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-hint",
				children: "默认 lead；用于模型互称（list_agents / send_message）和身份提示。只允许 1–32 个小写字母、数字和连字符，且以字母开头。"
			}),
			error === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-banner st-banner-error",
				children: error
			}),
			notice === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-banner st-banner-notice",
				children: notice
			})
		]
	});
}
/** 空会话阶段没有会话侧栏的团队面板；在输入区上方提供根代理名称设置。 */
function RootNameDock({ sessionId, useSession }) {
	const blank = useSession((session) => session.blank);
	if (sessionId === void 0 || !blank) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: "st-root-name-dock",
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RootNameEditor, {
			sessionId,
			compact: true
		})
	});
}
function renderTree({ parentId, depth, childrenByParent, visible, presets, processing, onOpen, onAddChild, onArchive, onStartPending, onRemovePending }) {
	return (childrenByParent.get(parentId) ?? []).filter((child) => visible.has(child.id)).map((member) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "st-row",
		style: { paddingLeft: `${4 + Math.min(depth - 1, 8) * 12}px` },
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "st-row-main",
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "st-row-title",
				children: memberTitle(member)
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "st-row-meta",
				children: [
					member.label && member.name ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", { children: member.name }) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: memberPresetName(presets, member) }),
					member.pending === true ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: MODE_LABELS[member.mode] ?? member.mode }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: `st-badge${member.activity === "running" ? " st-badge-running" : ""}`,
						children: member.pending === true ? "待启动" : member.activity === "running" ? "运行中" : "未运行"
					})
				]
			})]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: "st-row-actions",
			children: member.pending === true ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: "st-button st-button-primary",
				onClick: () => {
					onStartPending(member);
				},
				disabled: processing,
				children: "启动"
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: "st-button st-button-danger",
				onClick: () => {
					onRemovePending(member);
				},
				disabled: processing,
				children: "移除"
			})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				member.mode === "external" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "st-button st-button-outline",
					onClick: () => {
						onOpen(member);
					},
					disabled: processing,
					children: "打开"
				}),
				member.mode === "continuable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "st-button",
					onClick: () => {
						onAddChild(member);
					},
					disabled: processing,
					children: "＋子成员"
				}) : null,
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "st-button st-button-danger",
					onClick: () => {
						onArchive(member);
					},
					disabled: processing,
					children: "移出"
				})
			] })
		})]
	}), renderTree({
		parentId: member.id,
		depth: depth + 1,
		childrenByParent,
		visible,
		presets,
		processing,
		onOpen,
		onAddChild,
		onArchive,
		onStartPending,
		onRemovePending
	})] }, member.id));
}
function TeamSection({ sessionId, dismissOverlay, openSession }) {
	const [state, setState] = (0, react.useState)(null);
	const [loading, setLoading] = (0, react.useState)(true);
	const [error, setError] = (0, react.useState)(null);
	const [notice, setNotice] = (0, react.useState)(null);
	const [processing, setProcessing] = (0, react.useState)(false);
	const [archivedOpen, setArchivedOpen] = (0, react.useState)(false);
	const [pendingStart, setPendingStart] = (0, react.useState)(null);
	const [form, setForm] = (0, react.useState)({
		parentId: "",
		presetId: "",
		label: "",
		name: "",
		prompt: ""
	});
	const formRef = (0, react.useRef)(null);
	const startPanelRef = (0, react.useRef)(null);
	const load = (0, react.useCallback)(async (quiet = false) => {
		if (!sessionId) return;
		if (!quiet) setLoading(true);
		try {
			const payload = await request(`state?sessionId=${encodeURIComponent(sessionId)}`);
			setState(payload);
			setError(null);
			setForm((current) => {
				const validParent = current.parentId === payload.rootSessionId || payload.members.some((member) => member.id === current.parentId && member.mode === "continuable");
				return {
					...current,
					parentId: validParent ? current.parentId : payload.rootSessionId
				};
			});
		} catch (failure) {
			if (!quiet) setError(messageOf(failure));
		} finally {
			if (!quiet) setLoading(false);
		}
	}, [sessionId]);
	(0, react.useEffect)(() => {
		load();
		const timer = setInterval(() => {
			load(true);
		}, POLL_MS);
		return () => {
			clearInterval(timer);
		};
	}, [load]);
	const members = state?.members ?? [];
	const presets = state?.presets ?? [];
	const hidden = (0, react.useMemo)(() => new Set(state?.hidden ?? []), [state?.hidden]);
	const visible = (0, react.useMemo)(() => visibleMemberIds(members, state?.hidden ?? [], state?.rootSessionId ?? ""), [
		members,
		state?.hidden,
		state?.rootSessionId
	]);
	const childrenByParent = (0, react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const member of members) {
			const list = map.get(member.parentId) ?? [];
			list.push(member);
			map.set(member.parentId, list);
		}
		return map;
	}, [members]);
	const archivedMembers = members.filter((member) => hidden.has(member.id));
	const parentChoices = members.filter((member) => visible.has(member.id) && member.mode === "continuable");
	(0, react.useEffect)(() => {
		if (pendingStart !== null && !members.some((member) => member.id === pendingStart.member.id && member.pending === true)) setPendingStart(null);
	}, [members, pendingStart]);
	const addMember = async (event) => {
		event.preventDefault();
		if (processing || state === null) return;
		if (form.label.trim().length === 0) {
			setError("请填写成员标签");
			return;
		}
		setProcessing(true);
		setError(null);
		setNotice(null);
		try {
			const payload = await request("add", {
				method: "POST",
				body: {
					sessionId,
					parentId: form.parentId || state.rootSessionId,
					presetId: form.presetId,
					label: form.label,
					name: form.name,
					prompt: form.prompt
				}
			});
			setNotice(payload.pending !== void 0 ? `已添加待启动成员：${payload.pending.label}` : `已添加成员：${payload.member?.name || payload.member?.id || form.label}`);
			setForm((current) => ({
				...current,
				label: "",
				name: "",
				prompt: ""
			}));
			await load(true);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setProcessing(false);
		}
	};
	const choosePendingStart = (member) => {
		setPendingStart({
			member,
			presetId: member.presetId ?? "",
			prompt: ""
		});
		setNotice(`已选择待启动成员「${memberTitle(member)}」；填写任务后点击“确认启动”。`);
		startPanelRef.current?.scrollIntoView({
			block: "nearest",
			behavior: "smooth"
		});
	};
	const startPendingMember = async (event) => {
		event.preventDefault();
		if (processing || pendingStart === null) return;
		if (pendingStart.prompt.trim().length === 0) {
			setError("请填写成员的初始任务");
			return;
		}
		setProcessing(true);
		setError(null);
		setNotice(null);
		try {
			setNotice(`已启动成员：${(await request("pending/start", {
				method: "POST",
				body: {
					sessionId,
					pendingId: pendingStart.member.id,
					prompt: pendingStart.prompt,
					presetId: pendingStart.presetId
				}
			})).member?.name || pendingStart.member.label}`);
			setPendingStart(null);
			await load(true);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setProcessing(false);
		}
	};
	const removePendingMember = async (member) => {
		if (processing) return;
		if (!window.confirm(`移除待启动成员「${memberTitle(member)}」？它还没有创建会话。`)) return;
		setProcessing(true);
		setError(null);
		setNotice(null);
		try {
			await request("pending/remove", {
				method: "POST",
				body: {
					sessionId,
					pendingId: member.id
				}
			});
			setNotice(`已移除待启动成员：${memberTitle(member)}`);
			setPendingStart((current) => current?.member.id === member.id ? null : current);
			await load(true);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setProcessing(false);
		}
	};
	const archiveMember = async (member) => {
		if (processing) return;
		if (!window.confirm(`将「${memberTitle(member)}」移出团队？它和所有后代都会停止；之后可以在“已移出成员”中恢复显示。`)) return;
		setProcessing(true);
		setError(null);
		setNotice(null);
		try {
			const payload = await request("archive", {
				method: "POST",
				body: {
					sessionId,
					childId: member.id,
					archived: true
				}
			});
			setNotice(`已移出：${memberTitle(member)}${payload.warnings?.length > 0 ? "（部分成员未能停止）" : ""}`);
			await load(true);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setProcessing(false);
		}
	};
	const restoreMember = async (member) => {
		if (processing) return;
		setProcessing(true);
		setError(null);
		setNotice(null);
		try {
			await request("archive", {
				method: "POST",
				body: {
					sessionId,
					childId: member.id,
					archived: false
				}
			});
			setNotice(`已恢复显示：${memberTitle(member)}`);
			await load(true);
		} catch (failure) {
			setError(messageOf(failure));
		} finally {
			setProcessing(false);
		}
	};
	const openMember = (member) => {
		dismissOverlay?.();
		openSession?.({
			parentSessionId: member.parentId,
			childSessionId: member.id,
			mode: member.mode
		});
	};
	const chooseParent = (member) => {
		setForm((current) => ({
			...current,
			parentId: member.id
		}));
		setNotice(`已选择父成员「${memberTitle(member)}」；填写任务后点击“添加成员”。`);
		formRef.current?.scrollIntoView({
			block: "nearest",
			behavior: "smooth"
		});
	};
	if (!sessionId) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
		className: "st-root",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "st-head",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "st-heading",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
						className: "st-title",
						children: "子代理团队"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "st-desc",
						children: "由你手动添加和管理子代理成员；每个成员可选任意预设，也可以挂在任意可继续成员下面。可以先添加“待启动成员”，之后再填任务启动。模型不能自行创建子代理，成员完成时默认不通知主会话。"
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "st-actions",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "st-button st-button-outline",
						onClick: () => {
							load();
						},
						disabled: loading || processing,
						children: "刷新"
					})
				})]
			}),
			error === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-banner st-banner-error",
				children: error
			}),
			notice === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-banner st-banner-notice",
				children: notice
			}),
			state?.fileError ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "st-banner st-banner-error",
				children: state.fileError
			}) : null,
			state?.diagnostics?.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
				className: "st-banner st-banner-muted",
				children: [
					"有 ",
					state.diagnostics.length,
					" 个分支无法读取成员目录；其余成员仍可管理。"
				]
			}) : null,
			loading && state === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "st-loading",
				children: "正在读取团队…"
			}) : null,
			state === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "st-meta",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["团队根：", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", { children: state.rootTitle || state.rootSessionId })] }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["根预设：", presetName(presets, state.rootPresetId)] }),
						state.capacity === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
							"同时在线：",
							state.capacity.running,
							state.capacity.limit === Number.MAX_SAFE_INTEGER ? "" : ` / ${state.capacity.limit}`
						] }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "模型创建：已禁用" })
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RootNameEditor, { sessionId: state.rootSessionId }),
				state.rootSessionId !== sessionId ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "st-banner st-banner-muted",
					children: "当前会话是子代理；这里显示它所属的团队根。"
				}) : null,
				state.rootPresetId === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "st-banner st-banner-muted",
					children: "团队根还没有记录预设。添加成员时可以为成员单独选择预设。"
				}) : null,
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
					className: "st-help",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: "使用流程与原因" }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("ol", {
							className: "st-help-steps",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: "选父成员和成员预设，填「成员标签」；初始任务留空。" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: "点「添加待启动成员」，这时只保存配置，还没有创建子代理会话。" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: "需要时点该成员的「启动」，填写任务（可改选预设），确认后成为真实子代理。" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: "不需要的待启动成员点「移除」；真实成员用「打开」「＋子成员」「移出」。" })
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "st-hint",
							children: "官方子代理创建时必须带第一条任务；待启动成员只保存配置、不占同时在线名额，所以可以先把团队名单排好，之后再逐个派任务。"
						})
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
					className: "st-form",
					ref: formRef,
					onSubmit: (event) => {
						addMember(event);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-field-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-label",
									children: "父成员"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									className: "st-select",
									value: form.parentId || state.rootSessionId,
									onChange: (event) => {
										setForm((current) => ({
											...current,
											parentId: event.target.value
										}));
									},
									disabled: processing,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: state.rootSessionId,
										children: [state.rootTitle || "团队根", "（团队根）"]
									}), parentChoices.map((member) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: member.id,
										children: ["　".repeat(Math.max(0, Math.min(member.depth - 1, 6))), memberTitle(member)]
									}, member.id))]
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-label",
									children: "成员预设"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									className: "st-select",
									value: form.presetId,
									onChange: (event) => {
										setForm((current) => ({
											...current,
											presetId: event.target.value
										}));
									},
									disabled: processing,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "",
										children: "继承父级当前组合"
									}), presets.map((preset) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: preset.id,
										disabled: preset.broken !== void 0,
										children: [preset.name || preset.id, preset.isDefault ? "（当前默认）" : ""]
									}, preset.id))]
								})]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-field-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "st-label",
										children: "成员标签（显示用）"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: "st-input",
										value: form.label,
										maxLength: 200,
										onChange: (event) => {
											setForm((current) => ({
												...current,
												label: event.target.value
											}));
										},
										placeholder: "例如：需求评审",
										disabled: processing
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "st-hint",
										children: "在面板和 list_agents 里显示；不写进系统提示词。"
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "st-label",
										children: "代理名称（模型互称用，可选）"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: "st-input",
										value: form.name,
										maxLength: 32,
										onChange: (event) => {
											setForm((current) => ({
												...current,
												name: event.target.value
											}));
										},
										placeholder: "留空自动生成 agent-N",
										disabled: processing,
										spellCheck: false
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "st-hint",
										children: "模型用它寻址，例如 reviewer；嵌套后是 reviewer/checker。"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "st-field",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-label",
									children: "初始任务（可选）"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
									className: "st-textarea",
									value: form.prompt,
									maxLength: 1e5,
									rows: 4,
									onChange: (event) => {
										setForm((current) => ({
											...current,
											prompt: event.target.value
										}));
									},
									placeholder: "这个成员要做什么？请把必要背景和验收标准写清楚。留空则先保存为待启动成员。",
									disabled: processing
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-hint",
									children: "子成员会收到这条任务；父成员不会自动看到任务内容或完成通知。职责请用角色预设或在任务里写清。"
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-actions",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "st-button st-button-primary",
								disabled: processing,
								children: processing ? "处理中…" : form.prompt.trim().length === 0 ? "添加待启动成员" : "添加成员"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "st-hint",
								children: "填写任务会立即创建并开始；留空则只保存成员配置，之后再启动。"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "st-hint",
							children: "待启动成员还没有创建子代理会话，不占同时在线名额；“启动”时才真正创建子代理。"
						})
					]
				}),
				pendingStart === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
					className: "st-form st-start-form",
					ref: startPanelRef,
					onSubmit: (event) => {
						startPendingMember(event);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-section-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("h3", {
								className: "st-section-title",
								children: ["启动待启动成员 · ", memberTitle(pendingStart.member)]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "st-section-desc",
								children: "这个成员还没有创建会话。填写初始任务并确认后，才会在所选父成员下创建真正的子代理。"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-field-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-label",
									children: "父成员"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: "st-input",
									value: parentChoices.find((member) => member.id === pendingStart.member.parentId)?.label || (pendingStart.member.parentId === state.rootSessionId ? state.rootTitle || "团队根" : pendingStart.member.parentId),
									disabled: true,
									readOnly: true
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "st-field",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "st-label",
									children: "成员预设"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									className: "st-select",
									value: pendingStart.presetId,
									onChange: (event) => {
										setPendingStart((current) => current === null ? current : {
											...current,
											presetId: event.target.value
										});
									},
									disabled: processing,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "",
										children: "继承父级当前组合"
									}), presets.map((preset) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: preset.id,
										disabled: preset.broken !== void 0,
										children: [preset.name || preset.id, preset.isDefault ? "（当前默认）" : ""]
									}, preset.id))]
								})]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "st-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "st-label",
								children: "初始任务"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
								className: "st-textarea",
								value: pendingStart.prompt,
								maxLength: 1e5,
								rows: 4,
								onChange: (event) => {
									setPendingStart((current) => current === null ? current : {
										...current,
										prompt: event.target.value
									});
								},
								placeholder: "这个成员要做什么？请把必要背景和验收标准写清楚。",
								disabled: processing
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-actions",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "st-button st-button-primary",
								disabled: processing,
								children: processing ? "处理中…" : "确认启动"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "st-button st-button-outline",
								onClick: () => {
									setPendingStart(null);
								},
								disabled: processing,
								children: "取消"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "st-tree",
					children: members.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "st-empty",
						children: "团队里还没有子代理成员。填写上方内容并添加一个，初始任务留空会保存为待启动成员。"
					}) : renderTree({
						parentId: state.rootSessionId,
						depth: 1,
						childrenByParent,
						visible,
						presets,
						processing,
						onOpen: openMember,
						onAddChild: chooseParent,
						onArchive: archiveMember,
						onStartPending: choosePendingStart,
						onRemovePending: removePendingMember
					})
				}),
				archivedMembers.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
					className: "st-archived",
					open: archivedOpen,
					onToggle: (event) => {
						setArchivedOpen(event.currentTarget.open);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("summary", { children: [
						"已移出成员（",
						archivedMembers.length,
						"）"
					] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "st-archived-list",
						children: archivedMembers.map((member) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "st-archived-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: memberTitle(member) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "st-button st-button-outline",
								onClick: () => {
									restoreMember(member);
								},
								disabled: processing,
								children: "恢复显示"
							})]
						}, member.id))
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "st-hint",
					children: "“移出”会隐藏该成员及其整个后代，并停止它们当前的工作；会话历史仍然保留。已移出成员也可以恢复显示。工作区/侧栏的「子代理」区域仍会显示官方目录中的会话。"
				})
			] })
		]
	});
}
const inject = ["slots"];
/** 注册会话面板中的子代理团队区域。 */
function apply(ctx) {
	ctx.effect(() => {
		const style = document.createElement("style");
		style.dataset.plugin = "dsh-subagent-studio";
		style.textContent = STYLE;
		document.head.appendChild(style);
		return () => {
			style.remove();
		};
	}, "subagent-studio: styles");
	ctx.effect(() => ctx.slots.inject("conversation.session.panel.section", () => ctx.slots.register({
		name: "conversation.session.panel.section",
		id: "subagent-team",
		order: 210,
		label: "子代理团队",
		inject: () => ({ openSession(address) {
			ctx.get("uiWorkspace")?.openSession(address);
		} })
	}, TeamSection)), "subagent-studio: session panel section");
	ctx.effect(() => ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
		name: "conversation.input.dock",
		id: "subagent-root-name",
		order: 60,
		label: "根代理名称"
	}, RootNameDock)), "subagent-studio: root name dock");
}
//#endregion
exports.apply = apply;
exports.inject = inject;


return module.exports;
} });
