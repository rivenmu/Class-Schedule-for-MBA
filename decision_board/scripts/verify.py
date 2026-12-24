#!/usr/bin/env python3
"""Pre-delivery verification for the decision board.

Checks three layers:
  1. data/site_data.json against golden facts extracted from official files (snapshot).
  2. src/model.js against the Python-calibrated six-scenario outputs (0.01 k€ tolerance).
  3. built index.html: local assets, required sections, no absolute paths or secrets.

Exit 0 only when every check passes. Run from any directory:
  python3 decision_board/scripts/verify.py
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "site_data.json"
INDEX_PATH = ROOT / "index.html"

FAILS: list[str] = []
CHECKS = 0


def check(cond: bool, label: str) -> None:
    global CHECKS
    CHECKS += 1
    if not cond:
        FAILS.append(label)
        print(f"  FAIL  {label}")


def close(a: float, b: float, tol: float = 0.02) -> bool:
    return abs(float(a) - float(b)) <= tol


def row(rows: list[dict], key: str, value, label: str) -> dict:
    found = [r for r in rows if r.get(key) == value]
    check(len(found) == 1, f"{label} exactly one ({value!r})")
    return found[0] if found else {}


def section(title: str) -> None:
    print(f"\n[{title}]")


def verify_data(d: dict) -> None:
    section("1. 数据快照 · 官方实结与结构")
    meta = d["meta"]
    check(meta["team"] == "末刻奇兵", "meta.team = 末刻奇兵")
    check(meta["market"] == 114, "meta.market = 114")
    check(meta["current_round"] == "R3", "meta.current_round = R3")
    check(meta["version"] == "v0.1.0", "meta.version = v0.1.0")
    check("R3 官方 Results 尚未结算" in meta["status_note"] or "尚未结算" in meta["status_note"], "meta.status_note 标注 R3 未结算")
    rb = meta["platform_readback"]
    check(rb["team"] == {"version": "v1.1", "profit_keur": 4645}, "平台读回团队列 v1.1 = 4,645")
    check(rb["personal"] == {"version": "v1.2", "profit_keur": 4596}, "平台读回个人列 v1.2 = 4,596")

    our = {r["id"]: r for r in d["our_series"]}
    r2 = our["R2"]
    golden_r2 = {
        "revenue": 13667.72, "profit": 1592.13, "cumulative": 3471.01, "cash": 1720.15,
        "rate": 4.0645, "roe": 34.0566, "roce": 16.0908, "ebit_margin": 19.9137,
    }
    for k, v in golden_r2.items():
        check(close(r2[k], v), f"R2 实结 {k} ≈ {v} (got {r2[k]})")
    r1 = our["R1"]
    check(close(r1["revenue"], 10532.44) and close(r1["profit"], 1262.60) and close(r1["cumulative"], 1878.89), "R1 实结 收入 10,532.44 / 净利 1,262.60 / 累计 1,878.89")
    check(close(r1["cash"], 1916.87) and close(r1["rate"], 5.5933), "R1 现金 1,916.87 / 利率 5.59%")

    teams = d["r2_teams"]
    check(len(teams) == 10, "R2 10 队横截面")
    check(all(teams[i]["cumulative"] >= teams[i + 1]["cumulative"] for i in range(9)), "R2 队伍按累计收益降序")
    check(teams[0]["team"] == "陇途卓航队" and close(teams[0]["cumulative"], 3680.44), "R2 #1 陇途卓航 3,680.44")
    me = [t for t in teams if t["is_us"]]
    gg = [t for t in teams if t["is_gogogo"]]
    check(len(me) == 1 and len(gg) == 1, "R2 我方与 GoGoGo 标记唯一")
    check(me and me[0]["rank_cumulative"] == 3 and close(me[0]["cumulative"], 3471.01), "R2 我方排第 3 · 3,471.01")
    check(gg and gg[0]["team"] == "GoGoGo" and close(gg[0]["cumulative"], 2924.12), "R2 GoGoGo 2,924.12")
    check(sum(1 for t in teams if t["capacity"] < t["next_factory"]) == 10, "R2 十队下年厂房均大于当前产能（扩产预告）")

    versions = d["versions"]
    check(len(versions) == 7, "版本库 7 个节点")
    check([v["id"] for v in versions] == ["r1_v06", "r1_v07", "r2_v10", "r3_v10", "r3_v11", "r3_v12", "r3_v13draft"], "版本节点顺序")
    r2v = [v for v in versions if v["id"] == "r2_v10"][0]
    check(close(r2v["model"]["profit"], 1709.23) and close(r2v["actual"]["profit"], 1592.13) and close(r2v["delta_profit"], -117.10), "R2 模型 1,709.23 → 实结 1,592.13（−117.10）")
    check(len(r2v["fields"]) == 27, "R2 冻结字段 27 行")
    r1v = [v for v in versions if v["id"] == "r1_v07"][0]
    check(len(r1v["fields"]) == 17 and close(r1v["model"]["profit"], 1291.87), "R1 v0.7 17 行 · 模型 1,291.87")
    r3v12 = [v for v in versions if v["id"] == "r3_v12"][0]
    check(close(r3v12["model"]["profit"], 4594.15) and close(r3v12["model"]["cash"], 2478.86), "R3 v1.2 模型净利 4,594.15 / 现金 2,478.86")
    check(r3v12["tone"] == "focus" and "CONDITIONAL PASS" in r3v12["kind"], "R3 v1.2 标注 CONDITIONAL PASS / 送审候选")
    r3v13 = [v for v in versions if v["id"] == "r3_v13draft"][0]
    check(r3v13["model"] is None and "不采纳" in r3v13["kind"], "v1.3 草案标注审计后不采纳")

    rows = d["r3_rows43"]
    check(len(rows) == 43, "R3 决策冻结表 43 行")
    check([r["id"] for r in rows if r["diff_v11"]] == [1, 30, 43], "v1.2 vs v1.1 变动行 = #1/#30/#43")
    check([r["id"] for r in rows if r["diff_v10"]] == [1, 25, 30, 43], "v1.1 vs v1.0 变动行 = #1/#25/#30/#43")
    check(row(rows, "id", 1, "row #1").get("v12") == "4594", "row #1 v1.2 派生利润 4594")
    check(row(rows, "id", 25, "row #25").get("v12") == "80", "row #25 厂房投资 80")
    check(row(rows, "id", 30, "row #30").get("v12") == "6800", "row #30 长贷变化 6800")
    check(row(rows, "id", 43, "row #43").get("v12") == "4.64", "row #43 利率估算 4.64")
    check(sum(1 for r in rows if r["kind"] == "可填") == 39 and sum(1 for r in rows if r["kind"] == "派生") == 2 and sum(1 for r in rows if r["kind"] == "置灰") == 2, "43 行 = 可填 39 / 派生 2 / 置灰 2")
    check(len(d["lineage_r3"]) == 8, "R3 决策链路 8 步")

    bridge = d["r2_bridge"]
    bmap = {x["item"]: x for x in bridge}
    total_bridge = 1709.23 - bmap["可变成本"]["delta"] + bmap["利息净额"]["delta"] + bmap["直接税"]["delta"]
    check(close(total_bridge, 1592.13), "R2 偏差桥闭合（1,709.23 −162.49 −2.44 +47.83 = 1,592.13）")
    check(close(bmap["可变成本"]["delta"], 162.49) and close(bmap["利息净额"]["delta"], -2.44) and close(bmap["直接税"]["delta"], 47.83), "R2 偏差桥三项主因")

    six = {x["scenario"]: x for x in d["model"]["six_scenarios"]}
    expected_six = {
        "base_fi700": (4594.15, 2478.86, 0.0),
        "page900": (4606.80, 2490.02, 0.0),
        "headwind": (3052.47, 1115.96, 0.0),
        "severe": (2312.59, 460.92, 0.0),
        "us_fail": (528.39, 300.0, 1984.48),
        "race": (3336.23, 1367.0, 0.0),
    }
    check(list(d["model"]["scenario_order"]) == list(expected_six), "六情景顺序")
    for sid, (profit, cash, short) in expected_six.items():
        x = six[sid]
        check(close(x["profit"], profit) and close(x["cash_end"], cash) and close(x["short"], short), f"六情景 {sid}: 净利 {profit} / 现金 {cash} / 短贷 {short}")
    check(close(d["model"]["baseline"]["result"]["profit"], 4594.15) and close(d["model"]["baseline"]["result"]["cash_end"], 2478.86), "model.baseline.result 与基准情景一致")
    check(close(d["model"]["ref_share_sensitivity"][0]["profit"], 2954.73), "ref_share 5% 净利 2,954.73")
    check(close([x for x in d["model"]["rate_penalty"] if x["shift"] == 1.5 and x["scenario"] == "base_fi700"][0]["profit"], 4419.43), "利率 +1.5pp 基准净利 4,419.43")

    routes = d["routes"]
    check(len(routes) == 9, "R4–R7 路线 3×3 = 9 行")
    rb = {r["route"]: r for r in routes if r["scenario"] == "基准"}
    rh = {r["route"]: r for r in routes if "高增" in r["scenario"]}
    rr = {r["route"]: r for r in routes if "衰退" in r["scenario"]}
    check(close(rb["C"]["r1_r7"], 53797) and close(rh["C"]["r1_r7"], 65554) and close(rr["A"]["r1_r7"], 32642), "三情景 R1–R7：基准 C 53,797 / 高增 C 65,554 / 衰退 A 32,642")
    check(all(r["max_short"] == 0 for r in routes), "路线表最大短贷均为 0")

    cm = d["cross_market"]
    check(cm["teams"] == 310 and cm["markets"] == 31, "跨市场 31 市场 × 10 队 = 310 队")
    check(sum(b["count"] for b in cm["histograms"]["p_price"]) == 310, "价格直方图计数 = 310")
    check(cm["price_facts"]["p_ge_290"] == 69 and cm["price_facts"]["p_ge_300"] == 41, "P≥290 69 队 / P≥300 41 队")
    check(close(cm["percentiles"]["cumulative"], 77.7419, 0.01), "我队累计收益跨市场 P77.74")
    check(cm["our_rank_in_market"] == 3 and cm["our_market"]["median_cumulative"] == 2478, "市场 114 中位 2,478 · 我队第 3")
    check(len(cm["top_markets"]) == 5 and cm["top_markets"][0]["market"] == 122, "top markets 5 个 · 最高市场 122")

    b3 = d["big_three"]
    check(len(b3["teams"]) == 3 and close(b3["total"]["fill_capex"], 63017.44) and close(b3["total"]["restore_capex"], 5342.19), "三队补产 CapEx 63,017.44 / 恢复 5,342.19")
    check(len(d["competitor_forecast"]) == 7, "竞对预测 7 条原型")
    check(any("头号对手" in x["archetype"] for x in d["competitor_forecast"] if x["team"] == "GoGoGo"), "GoGoGo 标注头号对手")
    check(len(d["monitoring"]) == 7, "待验证监控 7 项")
    check([p["id"] for p in d["presets"]] == ["v12", "p60", "p130", "pricewar", "usfail", "headwind"], "沙盘预设 6 个")
    check(len(d["sources"]) == 23, "来源登记 23 份")
    check(all(re.fullmatch(r"[0-9a-f]{64}", s["sha256"] or "") for s in d["sources"]), "来源 SHA-256 均为 64 位十六进制")


def verify_model_js(d: dict) -> None:
    section("2. JS 沙盘模型 vs 六情景输出")
    script = r"""
const fs = require('fs');
const D = JSON.parse(fs.readFileSync('data/site_data.json', 'utf8'));
const M = require('./src/model.js').createEngine(D.model);
const dec = M.makeDecision(D.model.baseline.decision);
const out = { baseline: {}, presets: {} };
for (const sid of D.model.scenario_order) {
  const r = M.simulate(dec, M.scenarios[sid], false);
  out.baseline[sid] = { profit: r.profit, cash: r.cash_end, short: r.short, rate: r.rate, eq: r.eq_ratio * 100 };
}
for (const p of D.presets) {
  const d2 = M.makeDecision(Object.assign({}, D.model.baseline.decision, p.dec));
  const r = M.simulate(d2, M.scenarios[p.scenario], false);
  out.presets[p.id] = { profit: r.profit, cash: r.cash_end, short: r.short };
}
console.log(JSON.stringify(out));
"""
    proc = subprocess.run(["node", "-e", script], cwd=str(ROOT), text=True, capture_output=True)
    check(proc.returncode == 0, f"node 运行模型成功 ({proc.stderr.strip()[:160]})")
    if proc.returncode != 0:
        return
    out = json.loads(proc.stdout)
    six = {x["scenario"]: x for x in d["model"]["six_scenarios"]}
    for sid, x in six.items():
        js = out["baseline"].get(sid, {})
        ok = (close(js.get("profit", 1e9), x["profit"]) and close(js.get("cash", 1e9), x["cash_end"])
              and close(js.get("short", 1e9), x["short"]) and close(js.get("rate", 1e9), x["rate%"])
              and close(js.get("eq", 1e9), x["eq%"]))
        check(ok, f"JS 六情景 {sid} 与 Python 输出一致（净利/现金/短贷/利率/权益比）")
    expected_presets = {
        "v12": (4594.15, 2478.86, 0.0), "p60": (4742.15, 1006.85, 0.0), "p130": (4289.76, 2474.46, 0.0),
        "pricewar": (2423.06, 531.41, 0.0), "usfail": (528.39, 300.0, 1984.48), "headwind": (3052.47, 1115.96, 0.0),
    }
    for pid, (profit, cash, short) in expected_presets.items():
        js = out["presets"].get(pid, {})
        check(close(js.get("profit", 1e9), profit) and close(js.get("cash", 1e9), cash) and close(js.get("short", 1e9), short),
              f"JS 预设 {pid}: {profit} / {cash} / {short}")


def verify_html(d: dict) -> None:
    section("3. 构建产物 · 资源、红线与入口")
    check(INDEX_PATH.exists(), "index.html 存在")
    if not INDEX_PATH.exists():
        return
    html = INDEX_PATH.read_text(encoding="utf-8")
    check(INDEX_PATH.stat().st_size < 1_500_000, f"index.html < 1.5 MB（{INDEX_PATH.stat().st_size:,} bytes）")
    check("/*__" not in html, "无未替换占位符")
    check(html.count("<script>") == 4, "4 段内联脚本（数据 / 模型 / 图表 / 应用）")
    check("<script src=" not in html and 'rel="stylesheet"' not in html.replace('<link rel="stylesheet" href="/decision_board/assets/fonts.css">', ""), "无外部脚本或外部样式依赖")
    external = [u for u in re.findall(r"https?://[^\s\"'<>]+", html) if u != "http://www.w3.org/2000/svg"]
    check(not external, f"除 SVG 命名空间外无外链（发现 {external[:3]}）")

    ids = [
        "overview", "lineage", "competitors", "sandbox", "model", "kpiGrid", "statusGrid", "lineageList",
        "versionRail", "versionDetail", "rowsBody", "rowsTable", "r2BridgeChart", "teamBody", "scatterChart",
        "capacityChart", "forecastBody", "routesChart", "routesBody", "priceHistChart", "benchmarkBody",
        "monitorBody", "presetBar", "controlsBody", "scenarioSelect", "sandboxKpis", "riskBanner", "cashBridge",
        "priceCurve", "adCurve", "scenarioBars", "sandboxDetail", "formulaGrid", "paramsTable", "scenarioDefsTable",
        "ratePenaltyTable", "refShareTable", "limitsGrid", "sourcesTable", "glossaryCard", "chartTip",
    ]
    missing = [i for i in ids if f'id="{i}"' not in html]
    check(not missing, f"必需节点齐全（缺少：{missing[:5]}）")

    for rel in ("favicon.svg", "assets/logo.svg", "assets/fonts.css"):
        check((ROOT / rel).exists(), f"本地资源存在：{rel}")
    fonts_css = (ROOT / "assets" / "fonts.css").read_text(encoding="utf-8")
    for url in re.findall(r"url\('([^']+)'\)", fonts_css):
        local = url.replace("/decision_board/", "")
        check((ROOT / local).exists(), f"字体文件存在：{local}")

    markers = [
        "决策透明化看板", "稳前 4 晋级", "校准近似模型", "CONDITIONAL PASS", "非实结",
        "R3 团队列实见", "R3 队长个人列", "43 行", "头号对手 GoGoGo", "现金桥", "已知黑盒与局限",
    ]
    for m in markers:
        check(m in html, f"页面关键字：{m}")

    scan_files = [INDEX_PATH, DATA_PATH, ROOT / "src" / "template.html", ROOT / "src" / "app.js"]
    bad_patterns = [
        (r"/Users/", "绝对用户目录"), (r"/home/", "绝对 home 目录"), (r"file://", "file URI"),
        (r"\b(?:10|127)\.\d+\.\d+\.\d+\b", "内网/回环 IP"), (r"localhost", "localhost"),
        (r"api[_-]?key", "api key"), (r"password|passwd|密码", "口令字样"), (r"cookie", "cookie"),
        (r"Bearer\s", "Bearer 令牌"), (r"sk-[A-Za-z0-9]{10,}", "sk- 凭据"), (r"AKIA[0-9A-Z]{12,}", "AWS key"),
        (r"-----BEGIN [A-Z ]*PRIVATE KEY", "私钥"), (r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "邮箱地址"),
        (r"\brivenmu\b", "个人路径标识 rivenmu"),
    ]
    for path in scan_files:
        text = path.read_text(encoding="utf-8")
        for pat, label in bad_patterns:
            hits = re.findall(pat, text, flags=re.I)
            check(not hits, f"{path.name} 无敏感内容：{label}")
        text_no_hashes = re.sub(r"\b[0-9a-f]{64}\b", "", text, flags=re.I)
        phone_hits = re.findall(r"(?<!\d)1[3-9]\d{9}(?!\d)", text_no_hashes)
        check(not phone_hits, f"{path.name} 无 11 位手机号")

    check("</script" not in json.dumps(d, ensure_ascii=False).lower(), "内嵌数据无 </script 注入")
    check('name="description"' in html and 'lang="zh-CN"' in html, "页面含 description 与 zh-CN")


def main() -> int:
    print(f"verify decision_board @ {ROOT}")
    d = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    verify_data(d)
    verify_model_js(d)
    verify_html(d)
    print(f"\n{'PASS' if not FAILS else 'FAIL'} · {CHECKS} checks, {len(FAILS)} failures")
    if FAILS:
        for f in FAILS:
            print(f"  - {f}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
