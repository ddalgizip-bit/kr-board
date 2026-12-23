import { openStore } from "./store.js";
import { calc, parseNum, fmt, CASH, MS } from "./calc.js";
const M = Array.from({ length: 12 }, (_, i) => `${i + 1}월`), $ = document.getElementById("app");
let store, D, T, tab = "home", stop;
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
// 모든 글자는 textContent로만 넣는다
function h(tag, a = {}, ...c) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else if (k === "value") e.value = v; else e.setAttribute(k, v === true ? "" : v); }
  for (const x of c.flat(9)) if (x !== null && x !== undefined && x !== false) e.append(x); return e;
}
const s = (tag, a, ...c) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...c); return e; };
const rich = t => String(t).split("**").map((x, i) => i % 2 ? h("b", {}, x) : x);
let tt; const toast = (m, bad) => { const t = document.getElementById("toast"); t.textContent = m; t.className = "on" + (bad ? " bad" : ""); clearTimeout(tt); tt = setTimeout(() => t.className = "", bad ? 6000 : 1800); };
async function save(path, v) {
  let o = D; path.slice(0, -1).forEach(k => o = o[k]); const old = o[path.at(-1)]; o[path.at(-1)] = v;
  try { await store.set(path, v); toast("저장했습니다"); return true; } catch (e) { o[path.at(-1)] = old; toast("저장하지 못했습니다. 인터넷 연결을 확인하고 다시 입력해 주십시오", true); return false; }
}
const tbl = (head, rows, cls = "") => h("div", { class: "wrap" }, h("table", { class: cls }, h("thead", {}, h("tr", {}, head.map(x => h("th", { class: x[1] }, x[0])))), h("tbody", {}, rows)));
const chip = st => h("span", { class: "st " + (st === "목표 달성" ? "달성" : st) }, st);

function home() {
  const c = calc(D, today()), n = (t, v, m) => h("div", {}, h("dt", {}, t), h("dd", {}, v, h("small", {}, m)));
  const line = c.cur ? `${c.cur}월까지 목표 ${fmt(c.upto)}억 대비 ${fmt(c.total)}억이 입금됐습니다` : "아직 입력한 실적이 없습니다";
  const g = p => [h("h3", {}, p), tbl([["KR"], ["목표", "r"], ["실적", "r"], ["달성률", "r"], ["연말 예상", "r"], ["상태"], ["이슈", "min"], ["다음 조치", "min"], ["Owner"]], c.kr.filter(k => k.part === p).map(k => { const u = k.ms ? "%" : k.u; return h("tr", {}, h("td", { class: "min" }, h("button", { class: "link", onclick: () => edit(k) }, k.name)), h("td", { class: "r" }, k.tg), h("td", { class: "r" }, k.now === null ? "-" : fmt(k.now) + u), h("td", { class: "r" }, k.rate === null ? "-" : fmt(k.rate, 0) + "%"), h("td", { class: "r" }, k.fcv === null ? "-" : fmt(k.fcv) + k.u), h("td", {}, chip(k.state)), h("td", {}, k.issue || "-"), h("td", {}, k.next || "-"), h("td", {}, k.owner)); }))];
  return [h("h1", {}, line), h("p", { class: "sub" }, `${today()} 기준. 비현금성 자산은 시가 기준입니다.`),
    h("dl", { class: "nums" }, n("비현금성 자산 누적", fmt(c.total) + "억", "목표 " + D.kr["GIK-1"].tg), n("연말 예상", fmt(c.forecast) + "억", "단계별 추정 확률 반영"), n("6K 정기후원", fmt(c.val["6K-1"], 0) + "건", "목표 " + D.kr["6K-1"].tg), n("팀 정기후원", fmt(c.val["COM-6"], 0) + "건", "목표 " + D.kr["COM-6"].tg), n("미결 안건", c.open + "건", "결정이 필요한 일")),
    h("h2", {}, "월별 입금 목표와 실적 (억원)"), h("div", { class: "chart" }, chart(c)),
    h("h2", {}, `KR ${c.kr.length}개`), h("p", { class: "sub" }, "KR 이름을 누르면 이슈, 조치, 담당을 적을 수 있습니다. 상태는 2027년 2월 1일부터 판정합니다. 연말 예상이 목표의 90% 이상이면 정상, 70% 이상이면 주의, 그보다 낮으면 위험입니다."), ["GIK파트", "G6K파트", "공통과제"].map(g)];
}
function chart(c) {
  const top = Math.max(...c.plan, ...c.act) * 1.12, y = v => 250 - v / top * 205, G = [];
  c.plan.forEach((p, i) => { const x = 22 + i * 78; G.push(s("rect", { x, y: y(p), width: 30, height: 250 - y(p), fill: "#B9BEC8" }), s("text", { x: x + 15, y: y(p) - 6, "text-anchor": "middle", "font-size": 12, fill: "#5C6470" }, fmt(p)), s("text", { x: x + 32, y: 272, "text-anchor": "middle", "font-size": 13, fill: "#1F2733" }, M[i])); if (c.act[i]) G.push(s("rect", { x: x + 34, y: y(c.act[i]), width: 30, height: 250 - y(c.act[i]), fill: "#B8450F" }), s("text", { x: x + 49, y: y(c.act[i]) - 6, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#B8450F" }, fmt(c.act[i]))); });
  return s("svg", { viewBox: "0 0 960 290", role: "img", "aria-label": "월별 입금 목표와 실적 막대그래프" }, s("rect", { x: 22, y: 14, width: 12, height: 12, fill: "#B9BEC8" }), s("text", { x: 40, y: 25, "font-size": 13 }, "목표"), s("rect", { x: 84, y: 14, width: 12, height: 12, fill: "#B8450F" }), s("text", { x: 102, y: 25, "font-size": 13 }, "실적"), s("line", { x1: 14, x2: 950, y1: 250, y2: 250, stroke: "#8B919B" }), ...G);
}
function edit(k) {
  const ms = k.ms, F = {}, f = (key, label, el) => h("label", {}, label, F[key] = el), opt = (v, xs) => { const e = h("select", {}, xs.map(x => h("option", { value: x }, x || "자동으로 판정"))); e.value = v; return e; };
  const err = h("p", { class: "err" }), d = h("dialog", {}, h("h2", {}, k.name), f("owner", "Owner", h("input", { value: k.owner })),
    ms ? f("prog", "진도 (%)", h("input", { value: k.prog ?? "", inputmode: "decimal" })) : f("fc", `연말 예상 (${k.u})` + (k.auto ? ". 비우면 자동으로 계산합니다" : ""), h("input", { value: D.kr[k.id].fc ?? "", inputmode: "decimal" })),
    f("st", "상태", opt(D.kr[k.id].st, ["", "정상", "주의", "위험", "목표 달성"])), f("issue", "이슈", h("textarea", { rows: 2 }, k.issue)), f("next", "다음 조치", h("textarea", { rows: 2 }, k.next)), err,
    h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => d.close() }, "닫기"), h("button", { class: "btn main", onclick: async () => {
      try { const v = { ...D.kr[k.id], owner: F.owner.value.trim(), st: F.st.value, issue: F.issue.value.trim(), next: F.next.value.trim() }; if (ms) v.prog = parseNum(F.prog.value); else v.fc = parseNum(F.fc.value); if (await save(["kr", k.id], v)) { d.close(); draw(); } } catch (e) { err.textContent = e.message; }
    } }, "저장")));
  d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
}
function monthly() {
  const c = calc(D, today()), cell = x => h("td", { class: "r" }, x), tots = {}, A = Object.entries(D.act).sort((a, b) => a[1].n - b[1].n), H = [["항목"], ...M.map(m => [m, "r"]), ["합계", "r"]], sum = v => v.reduce((a, b) => a + (b || 0), 0);
  const plan = (n, v, cls) => h("tr", { class: cls }, h("td", {}, n), v.map(x => cell(fmt(x))), cell(fmt(sum(v))));
  const inp = ([n, a]) => { const t = cell(fmt(sum(a.v))); return h("tr", {}, h("td", {}, `${n} (${a.u})`), a.v.map((x, i) => { const td = h("td", { class: "in" }), e = h("input", { class: "n", value: x === null ? "" : fmt(x, 3), inputmode: "decimal", "aria-label": `${n} ${M[i]}` });
    e.addEventListener("change", async () => { let v; try { v = parseNum(e.value); } catch (er) { td.className = "in bad"; toast(er.message, true); return; } td.className = "in"; const nv = [...D.act[n].v]; nv[i] = v; if (await save(["act", n, "v"], nv)) { e.value = v === null ? "" : fmt(v, 3); t.textContent = fmt(sum(nv)); upd(); } else { const o = D.act[n].v[i]; e.value = o === null ? "" : fmt(o, 3); } }); td.append(e); return td; }), t); };
  const S = plan("실적 합계", c.act, "sum"), upd = () => { const v = calc(D, today()).act;[...S.children].slice(1).forEach((x, i) => x.textContent = fmt(i < 12 ? v[i] : sum(v))); };
  const act = A.filter(x => x[1].g === "활동").flatMap(x => D.plan[x[0]] ? [plan(x[0] + " 계획", D.plan[x[0]]), inp([x[0], x[1]])] : [inp(x)]);
  const csv = () => { const q = x => `"${String(x ?? "").replace(/"/g, '""')}"`, t = [["항목", "단위", ...M], ...A.map(([n, a]) => [n, a.u, ...a.v])].map(r => r.map(q).join(",")).join("\r\n"); down(new Blob(["\ufeff" + t], { type: "text/csv" }), `${today()}_월별실적.csv`); };
  return [h("h1", {}, "월별 실적"), h("p", { class: "sub" }, "노란 칸에 그 달의 합계를 넣습니다. 칸을 벗어나면 저장됩니다. ", h("button", { class: "btn", onclick: csv }, "엑셀용 파일로 받기")),
    h("h2", {}, "입금 (억원)"), tbl(H, [plan("Keep 목표", D.plan["Keep 입금 목표"]), plan("Knock 목표", D.plan["Knock 입금 목표"]), plan("목표 합계", c.plan, "sum"), ...A.filter(x => CASH.includes(x[0])).map(inp), S], "stick"),
    h("h2", {}, "KR 건수"), tbl(H, A.filter(x => x[1].g === "KR").map(inp), "stick"), h("h2", {}, "영업 활동"), tbl(H, act, "stick"), h("p", { class: "sub" }, "계획은 본부 영업실행계획의 기대값이라 소수로 나옵니다. C레벨 미팅, 공동 제안, 연계 기여는 부서 목표가 없습니다.")];
}
const pick = (v, xs, path, label) => { const e = h("select", { "aria-label": label }, xs.map(x => h("option", { value: x }, x))); e.value = v; e.addEventListener("change", async () => { if (await save(path, e.value)) draw(); else e.value = v; }); return h("td", { class: "in" }, e); };
function pipe() {
  const P = Object.entries(D.pipe), st = D.prob.map(p => p.s);
  return [h("h1", {}, "파이프라인"), h("p", { class: "sub" }, "기업 번호는 KR 관리대시보드 엑셀 「파이프라인 관리」의 No와 같습니다. 입금이 끝나면 단계를 수납완료로 바꾸고, 금액은 월별 실적에도 넣습니다."),
    tbl([["단계"], ["추정 확률", "r"], ["건수", "r"], ["금액 (억)", "r"]], D.prob.map(p => { const q = P.filter(x => x[1].st === p.s); return h("tr", {}, h("td", {}, p.s), h("td", { class: "r" }, fmt(p.p * 100, 0) + "%"), h("td", { class: "r" }, String(q.length)), h("td", { class: "r" }, fmt(q.reduce((a, x) => a + (x[1].amt || 0), 0)))); })),
    [...new Set(P.map(x => x[1].g))].map(g => { const q = P.filter(x => x[1].g === g); return [h("h2", {}, `${g} ${q.length}건`), tbl([["기업"], ["품목"], ["금액 (억)", "r"], ["단계"], ["담당"], ["비고", "min"]], q.map(([no, r]) => { const e = h("input", { class: "n", value: r.amt === null ? "" : fmt(r.amt, 3), inputmode: "decimal", "aria-label": r.name + " 금액" }), td = h("td", { class: "in" }, e); e.addEventListener("change", async () => { try { const v = parseNum(e.value); td.className = "in"; if (await save(["pipe", no, "amt"], v)) draw(); } catch (er) { td.className = "in bad"; toast(er.message, true); } }); return h("tr", {}, h("td", {}, h("b", {}, r.name)), h("td", {}, r.item || "-"), td, pick(r.st, st, ["pipe", no, "st"], r.name + " 단계"), h("td", {}, r.own), h("td", {}, r.memo)); }))]; })];
}
function issues() {
  return [h("h1", {}, "이슈와 의사결정"), h("p", { class: "sub" }, "상태와 결정 내용을 적으면 저장됩니다."), tbl([["안건", "min"], ["선택지", "min"], ["기한"], ["상태"], ["결정 내용"]], Object.entries(D.iss).map(([no, r]) => { const e = h("textarea", { rows: 2, "aria-label": r.title + " 결정 내용" }, r.dec); e.addEventListener("change", async () => { if (!await save(["iss", no, "dec"], e.value.trim())) e.value = D.iss[no].dec; }); return h("tr", {}, h("td", {}, h("b", {}, r.title), "\n" + r.bg), h("td", {}, r.opt.replaceAll(" / ", "\n")), h("td", { class: "r" }, r.due), pick(r.st, ["미결", "논의 중", "결정", "보류"], ["iss", no, "st"], r.title + " 상태"), h("td", { class: "in" }, e)); }))];
}
function doc(key, title, sub) {
  const out = [], toc = []; let list, kind;
  for (const b of T[key]) {
    if (b.k !== "l" && b.k !== "n") list = null;
    if (b.k === "h") { const e = h("h" + Math.min(b.n, 4), { tabindex: "-1" }, b.x); if (b.n === 2) toc.push([b.x, e]); out.push(e); }
    else if (b.k === "p") out.push(h("p", {}, rich(b.x)));
    else if (b.k === "t") { const hasHead = b.head.some(x => x); out.push(tbl(hasHead ? b.head.map(x => [x]) : [], b.rows.map(r => h("tr", {}, r.map(x => h("td", { class: /^[-\d.,%]+$/.test(x) ? "r" : "" }, rich(x))))))); }
    else { if (!list || kind !== b.k) { list = h(b.k === "l" ? "ul" : "ol"); kind = b.k; out.push(list); } list.append(h("li", {}, rich(b.x))); }
  }
  return [h("div", { class: "doc" }, h("h1", {}, title), sub && h("p", { class: "sub" }, sub), toc.length > 3 && h("ul", { class: "toc" }, toc.map(([x, e]) => h("li", {}, h("button", { class: "link", onclick: () => { e.scrollIntoView(); scrollBy(0, -60); e.focus({ preventScroll: true }); } }, x)))), out)];
}
function down(b, n) { const a = h("a", { href: URL.createObjectURL(b), download: n }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const TABS = { home: ["대시보드", home], month: ["월별 실적", monthly], plan: ["월별 실행계획", () => doc("plan", "월별 실행계획", "실적은 월별 실적 메뉴에서 적습니다.")], pipe: ["파이프라인", pipe], iss: ["안건", issues], cal: ["연간 일정", () => doc("cal", "연간 일정")], man: ["운영매뉴얼", () => doc("manual", "KR 운영매뉴얼")], lead: ["팀장용", () => doc("lead", "팀장용: 달성 가능성")] };
function draw() {
  const y = scrollY, main = h("main", {}, TABS[tab][1]());
  $.replaceChildren(h("header", {}, h("div", { class: "top" }, h("b", {}, D.title), h("button", { onclick: () => down(new Blob([JSON.stringify({ kind: "wv-kr-board", data: D, docs: T })], { type: "application/json" }), `${today()}_KR대시보드_백업.json`) }, "백업 받기"), h("button", { onclick: () => store.logout() }, "로그아웃"))),
    h("nav", { "aria-label": "메뉴" }, h("div", {}, Object.entries(TABS).map(([k, v]) => h("button", { "aria-current": k === tab ? "page" : undefined, onclick: () => { tab = k; draw(); scrollTo(0, 0); } }, v[0])))), main); scrollTo(0, y);
}
const card = (t, p, ...x) => $.replaceChildren(h("div", { class: "login" }, h("h1", {}, t), p && h("p", {}, p), x));
function loginView(msg) {
  const e = h("p", { class: "err", role: "alert" }, msg || "");
  card("KR 대시보드", "허용된 구글 계정으로만 볼 수 있습니다.", h("button", { class: "btn main wide", onclick: async () => { e.textContent = ""; try { await store.login(); } catch (x) { e.textContent = { "auth/popup-closed-by-user": "로그인 창이 닫혔습니다. 다시 눌러 주십시오", "auth/cancelled-popup-request": "", "auth/popup-blocked": "브라우저가 로그인 창을 막았습니다. 팝업을 허용한 뒤 다시 눌러 주십시오", "auth/unauthorized-domain": "Firebase의 승인된 도메인에 이 주소를 추가해야 합니다", "auth/operation-not-allowed": "Firebase에서 Google 로그인을 켜야 합니다" }[x.code] ?? "로그인하지 못했습니다. 잠시 뒤 다시 눌러 주십시오"; } } }, "Google 계정으로 로그인"), e);
}
function importView() {
  const e = h("p", { class: "err", role: "alert" });
  card("처음 한 번, 자료를 넣습니다", "PC에 저장한 대시보드 자료 파일(.json)을 고르십시오. 다음부터는 바로 대시보드가 열립니다.", h("input", { type: "file", accept: ".json", "aria-label": "자료 파일", onchange: async ev => { try { const x = JSON.parse(await ev.target.files[0].text()); if (x.kind !== "wv-kr-board" || !x.data?.kr || !x.docs) throw 0; await store.init(x); await enter(); } catch (er) { e.textContent = er === 0 || er instanceof SyntaxError ? "대시보드 자료 파일이 아닙니다" : "자료를 넣지 못했습니다. Firestore 규칙을 확인해 주십시오"; } } }), e);
}
async function enter() { const x = await store.load(); if (!x) return importView(); D = x.data; T = x.docs; tab = "home"; draw(); stop?.(); stop = store.watch(d => { if (JSON.stringify(d.act) === JSON.stringify(D.act) && JSON.stringify(d.kr) === JSON.stringify(D.kr) && JSON.stringify(d.pipe) === JSON.stringify(D.pipe) && JSON.stringify(d.iss) === JSON.stringify(D.iss)) return; D = d; const a = document.activeElement; if (!document.querySelector("dialog") && !["INPUT", "TEXTAREA", "SELECT"].includes(a?.tagName)) draw(); }); }
(async () => {
  try { store = await openStore(); } catch { return card("열지 못했습니다", "인터넷 연결을 확인하고 새로 고침해 주십시오."); }
  if (!store) return card("준비 중입니다", "로그인 연결을 마치면 열립니다.");
  store.onUser(async u => { stop?.(); stop = null; if (!u) { D = T = null; return loginView(); } card("자료를 불러오는 중입니다"); try { await enter(); } catch (e) { if (e.code === "permission-denied") { await store.logout(); setTimeout(() => loginView("이 계정은 볼 수 있는 권한이 없습니다"), 0); } else card("자료를 불러오지 못했습니다", "잠시 뒤 새로 고침해 주십시오."); } });
})();
