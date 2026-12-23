// 화면과 무관한 계산만 둔다
export const MS = ["6K-2", "6K-3", "COM-3", "COM-4"], CASH = ["Keep 기존 입금", "Keep 교차 제안 입금", "Knock 입금"];
const sum = a => a.reduce((s, x) => s + (x || 0), 0);
export function calc(d, today) {
  const v = n => d.act[n].v, tot = n => sum(v(n)), prob = Object.fromEntries(d.prob.map(p => [p.s, p.p]));
  const act = Array.from({ length: 12 }, (_, i) => sum(CASH.map(n => v(n)[i])));
  const plan = d.plan["Keep 입금 목표"].map((x, i) => x + d.plan["Knock 입금 목표"][i]);
  let cur = 0; for (const a of Object.values(d.act)) a.v.forEach((x, i) => { if (x !== null && x !== undefined) cur = Math.max(cur, i + 1); });
  const rem = q => sum(Object.values(d.pipe).filter(r => !["수납완료", "중단"].includes(r.st) && q(r)).map(r => (r.amt || 0) * (prob[r.st] || 0)));
  const G = { "GIK-1": () => true, "GIK-2": r => r.g === "Keep 기존", "GIK-3": r => r.g === "Keep 교차 제안", "GIK-4": r => r.g === "Knock", "GIK-5": r => r.keep === "Y" };
  const val = { "GIK-1": sum(act), "GIK-2": tot(CASH[0]), "GIK-3": tot(CASH[1]), "GIK-4": tot(CASH[2]), "GIK-5": tot("유지율 대상 50곳 입금 (Keep 기존 중)") / d.base * 100, "GIK-6": tot("신규 후원 기업"), "GIK-7": tot("30억 이상 대형 건"), "GIK-8": tot("50곳 중 재후원 기업") / d.cnt * 100, "6K-1": tot("6K 정기후원"), "6K-4": tot("6K 후원기업 확정"), "COM-1": tot("가상자산 수납"), "COM-2": tot("상시접수 가능 자산"), "COM-5": tot("주식 수납"), "COM-6": tot("팀 정기후원") };
  const kr = Object.entries(d.kr).sort((a, b) => a[1].n - b[1].n).map(([id, k]) => {
    const ms = MS.includes(id); let fc = k.fc;
    if (fc === null && G[id]) fc = val[id] + (id === "GIK-5" ? rem(G[id]) / d.base * 100 : rem(G[id]));
    const now = ms ? k.prog : val[id], rate = now === null || now === undefined ? null : ms ? now : now / k.t * 100;
    let st = k.st;
    if (!st) st = today < "2027-02-01" ? "판정 전" : !ms && now >= k.t - 1e-9 ? "목표 달성" : ms || fc === null ? "입력 필요" : fc / k.t >= .9 ? "정상" : fc / k.t >= .7 ? "주의" : "위험";
    return { id, ...k, ms, now, rate, fcv: ms ? null : fc, state: st, auto: !!G[id] };
  });
  return { act, plan, cur, kr, total: sum(act), forecast: sum(act) + rem(G["GIK-1"]), upto: sum(plan.slice(0, cur)), open: Object.values(d.iss).filter(x => ["미결", "논의 중"].includes(x.st)).length, val };
}
export const parseNum = s => { s = String(s).replace(/[,%\s]/g, ""); if (s === "") return null; const n = Number(s); if (!Number.isFinite(n)) throw new Error("숫자만 넣어 주십시오"); if (n < 0) throw new Error("0보다 작은 값은 넣을 수 없습니다"); return n; };
export const fmt = (x, d = 1) => x === null || x === undefined ? "" : Number(x.toFixed(d)).toLocaleString("ko-KR", { maximumFractionDigits: d });
