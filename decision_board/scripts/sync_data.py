#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 cesim_jianfeng_shidai 抽取已核实的数据，生成 decision_board/data/site_data.json。

数据分级（页面同样使用这套标签）：
  A 类 实结真值   : 官方 results-*.xls、跨市场 Results 只读导出
  冻结送审        : roundF03_决策表_v1.x.md（只读，不代表线上已保存）
  模型情景        : r3_*_model 输出（不是预测或名次承诺）
  预测/概率区间   : 竞对与行情跟踪.md §6（非实结）

运行（使用项目固定 venv，内含 xlrd；数据根可用 CESIM_ROOT 覆盖，
默认 ~/riven/workspace/cesim_jianfeng_shidai）:
  "$CESIM_ROOT/工具/cesim-cheat/cesimAnalyze/.venv/bin/python" \
    decision_board/scripts/sync_data.py

不写回源项目；只输出 decision_board/data/site_data.json。
不复制任何密码、邮箱、手机号、学号或本地绝对路径；来源路径一律相对 cesim_jianfeng_shidai。
"""
from __future__ import annotations

import hashlib
import importlib
import json
import math
import os
import re
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from statistics import median
from zoneinfo import ZoneInfo

import xlrd

HERE = Path(__file__).resolve()
OUT_DIR = HERE.parents[1]
OUT_FILE = OUT_DIR / "data" / "site_data.json"
CS_ROOT = Path(os.environ.get(
    "CESIM_ROOT",
    str(Path.home() / "riven" / "workspace" / "cesim_jianfeng_shidai"),
))

TEAM = "末刻奇兵"
MARKET = 114
TZ = ZoneInfo("Asia/Shanghai")


# ---------------------------------------------------------------------------
# 基础工具
# ---------------------------------------------------------------------------
def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rel(path: Path) -> str:
    return str(path.resolve().relative_to(CS_ROOT.resolve()))


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def clean_md(text: str) -> str:
    text = text.replace("**", "").replace("`", "").strip()
    text = re.sub(r"\s+", " ", text)
    return text


def to_float(value):
    if isinstance(value, (int, float)):
        return float(value)
    text = clean_md(str(value)).replace(",", "").replace("−", "-")
    m = re.search(r"[-+]?\d+(?:\.\d+)?", text)
    return float(m.group(0)) if m else None


def round_floats(obj, nd=4):
    if isinstance(obj, float):
        if not math.isfinite(obj):
            return None
        return round(obj, nd)
    if isinstance(obj, dict):
        return {k: round_floats(v, nd) for k, v in obj.items()}
    if isinstance(obj, list):
        return [round_floats(v, nd) for v in obj]
    return obj


def quantile(values, q):
    values = sorted(values)
    if not values:
        return None
    pos = (len(values) - 1) * q
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return values[lo]
    return values[lo] + (values[hi] - values[lo]) * (pos - lo)


def percentile_rank(values, x):
    """share of values strictly below x, 0-100"""
    if not values:
        return None
    return sum(1 for v in values if v < x) / len(values) * 100.0


def histogram(values, edges):
    counts = [0] * (len(edges) - 1)
    for v in values:
        for i in range(len(edges) - 1):
            if i == len(edges) - 2:
                if edges[i] <= v <= edges[i + 1]:
                    counts[i] += 1
                    break
            elif edges[i] <= v < edges[i + 1]:
                counts[i] += 1
                break
    return [
        {"from": edges[i], "to": edges[i + 1], "count": counts[i]}
        for i in range(len(counts))
    ]


# ---------------------------------------------------------------------------
# 官方 Results 导出
# ---------------------------------------------------------------------------
EARLY = {
    "revenue": 2, "ebit_margin": 3, "profit": 5, "cumulative": 6,
    "cash": 153, "short": 168, "long": 166, "equity": 162, "assets": 154,
    "rate": 217, "roe": 212, "roce": 213, "net_margin": 211, "gross_margin": 210,
    "equity_ratio": 215, "ad": 116, "care": 117, "quality": 124, "op": 125, "research": 118,
    "price_p_fi": 43, "sales_p": 47, "demand_p": 55, "share_p": 58, "inv_p": 65,
    "factory": 71, "next_factory": 72, "machine": 73, "capacity": 74,
    "production_p": 79, "wage": 76, "ebitda": 128, "ebit": 133,
    "lt_interest": 137, "st_interest": 138, "tax": 140,
    "ocf": 188, "capex": 193, "lt_change": 196, "st_change": 197,
}

R2 = {
    "revenue": 2, "ebit_margin": 3, "profit": 5, "cumulative": 6,
    "cash": 185, "short": 200, "long": 198, "equity": 194, "assets": 186,
    "rate": 249, "roe": 244, "roce": 245, "net_margin": 243, "gross_margin": 241,
    "ad": 148, "care": 149, "quality": 156, "op": 157, "research": 150,
    "price_p_fi": 44, "price_r_fi": 46, "sales_p": 50, "sales_r": 52,
    "demand_p": 61, "demand_r": 63, "share_p": 66, "share_r": 67,
    "inv_p": 76, "inv_r": 77, "factory": 83, "next_factory": 84,
    "machine": 85, "capacity": 86, "production_p": 91, "production_r": 96,
    "wage": 88, "workers_p": 90, "workers_r": 95, "eff_p": 92, "eff_r": 97,
    "ebitda": 160, "ebit": 165, "lt_interest": 169, "st_interest": 170, "tax": 172,
    "ocf": 220, "capex": 225, "lt_change": 228, "st_change": 229,
    "total_liab": 203, "ar": 184, "ap": 202, "plant_net": 179, "mach_net": 180,
    "raw_p": 134, "raw_r": 139, "transport": 136,
}


def load_results(name: str):
    path = CS_ROOT / "工具" / "cesim-cheat" / "results" / name
    sh = xlrd.open_workbook(str(path)).sheet_by_index(0)
    teams = [str(sh.cell_value(1, c)).strip() for c in range(2, sh.ncols)]
    layout = R2 if sh.nrows > 240 else EARLY

    def num(r, c):
        v = sh.cell_value(r, c)
        if isinstance(v, (int, float)):
            return float(v)
        text = str(v).strip().replace(",", "").replace(" ", "")
        if text in ("", "-"):
            return None
        try:
            return float(text)
        except ValueError:
            return None

    data = {}
    for idx, team in enumerate(teams):
        c = idx + 2
        m = {}
        for key, r in layout.items():
            m[key] = num(r, c)
        if m["equity"] is not None and m["assets"]:
            m["equity_ratio"] = m["equity"] / m["assets"] * 100.0
        data[team] = m
    return {"file": name, "sha256": sha256(path), "rows": sh.nrows, "teams": teams, "data": data}


def basic_of(m):
    return {
        "revenue": m.get("revenue"), "profit": m.get("profit"),
        "cumulative": m.get("cumulative"), "cash": m.get("cash"),
        "short": m.get("short"), "long": m.get("long"), "rate": m.get("rate"),
        "equity": m.get("equity"), "assets": m.get("assets"), "capex": m.get("capex"),
    }


def build_rounds(results):
    rounds = []
    for rid, label, official, note in [
        ("IR00", "初始回合 0", False, "课程初始基线；全员同值，仅作起点参考"),
        ("PR01", "练习回合 1", False, "练习赛不计分；用于参数校准，不与正式成绩混用"),
        ("R1", "正式 R1", True, "第 19 届初赛正式回合 1（2026-12-21 截止）"),
        ("R2", "正式 R2", True, "第 19 届初赛正式回合 2（2026-12-23 截止）"),
    ]:
        r = results[rid]
        rounds.append({
            "id": rid, "label": label, "official": official, "note": note,
            "file": "工具/cesim-cheat/results/" + r["file"], "sha256": r["sha256"],
            "teams": {t: basic_of(r["data"][t]) for t in r["teams"]},
            "ours": r["data"][TEAM],
        })
    return rounds


# ---------------------------------------------------------------------------
# R3 冻结表与模型输出
# ---------------------------------------------------------------------------
def parse_43_rows(v12_text: str):
    section = v12_text.split("[1] 全 43 行")[1].split("[2] 六情景")[0]
    rows = []
    for line in section.splitlines():
        m = re.match(r"^(\d{2})\|(.+?)\|(.+?)\|(.+?)\|(.+?)\|(.+?)\|(SAME|DIFF)\|(SAME|DIFF)$", line.strip())
        if not m:
            continue
        num, label, tab, v10, v11, v12, d11, d10 = m.groups()
        rows.append({
            "id": int(num), "label": label, "tab": tab,
            "v10": v10, "v11": v11, "v12": v12,
            "diff_v11": d11 == "DIFF", "diff_v10": d10 == "DIFF",
        })
    return rows


def parse_v12_detail(detail_text: str):
    sec = detail_text.split("### 0.2")[1].split("### 0.3")[0]
    out = {}
    for line in sec.splitlines():
        if not re.match(r"^\|\s*\d+\s*\|", line):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 11:
            continue
        rid = int(cells[0])
        out[rid] = {
            "kind": clean_md(cells[1]),
            "tab_cn": clean_md(cells[2]),
            "platform_field": clean_md(cells[3]),
            "unit": clean_md(cells[4]),
            "v11_display": clean_md(cells[5]),
            "v12_display": clean_md(cells[6]),
            "change": clean_md(cells[7]),
            "range": clean_md(cells[8]),
            "fill_order": clean_md(cells[9]),
            "rationale": clean_md(cells[10]),
            "editable": cells[1].strip() == "可填",
        }
    return out


def parse_r1_fields(text: str):
    sec = text.split("### 0.1")[1].split("### 0.2")[0]
    rows = []
    for line in sec.splitlines():
        if not re.match(r"^\|\s*\d+\s*\|", line):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 8:
            continue
        rows.append({
            "id": int(cells[0]), "code": clean_md(cells[1]), "field": clean_md(cells[2]),
            "old": clean_md(cells[3]), "value": clean_md(cells[4]),
            "change": clean_md(cells[5]), "range": clean_md(cells[6]), "rationale": clean_md(cells[7]),
        })
    return rows


def parse_r2_fields(text: str):
    sec = text.split("### 0.1")[1].split("## 1.")[0] if "## 1." in text else text.split("### 0.1")[1].split("## ")[0]
    rows = []
    for line in sec.splitlines():
        if not re.match(r"^\|\s*\d+\s*\|", line):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 6:
            continue
        rows.append({
            "id": int(cells[0]), "field": clean_md(cells[1]),
            "old": clean_md(cells[2]), "value": clean_md(cells[3]),
            "range": clean_md(cells[4]), "rationale": clean_md(cells[5]),
        })
    return rows


def parse_six_scenarios(text: str):
    sec = text.split("[2] 六情景结果")[1].split("[3] 现金桥")[0]
    header = None
    out = []
    for line in sec.splitlines():
        line = line.strip()
        if line.startswith("scenario|"):
            header = line.split("|")
            continue
        if header and "|" in line and len(line.split("|")) == len(header):
            vals = line.split("|")
            rec = {}
            for k, v in zip(header, vals):
                if k == "scenario":
                    rec[k] = v
                else:
                    rec[k] = float(v)
            out.append(rec)
    return out


def parse_ref_share(text: str):
    sec = text.split("[7] 无 A 类实测锚点的敏感性")[1].split("[8] 盈亏平衡")[0]
    out = []
    for line in sec.splitlines():
        m = re.match(r"\s*ref_share=\s*([\d.]+)%:.*?净利\s*([\-\d.]+)\s*\|\s*现金\s*([\-\d.]+)\s*\|\s*短贷\s*([\-\d.]+)", line)
        if m:
            out.append({"ref_share": float(m.group(1)), "profit": float(m.group(2)),
                        "cash": float(m.group(3)), "short": float(m.group(4))})
    return out


def parse_rate_penalty(text: str):
    sec = text.split("[5] 利率惩罚测试")[1].split("[6] 利率曲线")[0]
    out = []
    shift = None
    for line in sec.splitlines():
        m = re.match(r"\s*-- shift \+([\d.]+)pp --", line)
        if m:
            shift = float(m.group(1))
            continue
        m = re.match(r"\s*(\w+)\s*:\s*净利\s*([\-\d.]+)\s*\|\s*现金\s*([\-\d.]+)\s*\|\s*短贷\s*([\-\d.]+)\s*\|\s*利率\s*([\d.]+)%\s*\|\s*权益比\s*([\d.]+)%", line)
        if m and shift is not None:
            out.append({"shift": shift, "scenario": m.group(1), "profit": float(m.group(2)),
                        "cash": float(m.group(3)), "short": float(m.group(4)),
                        "rate": float(m.group(5)), "eq": float(m.group(6))})
    return out


def parse_routes(text: str):
    sec = text.split("[2] R4–R7 三路线对比")[1].split("[2b]")[0]
    scenario = None
    out = []
    for line in sec.splitlines():
        m = re.match(r"^--- 情景：(.+?) ---$", line.strip())
        if m:
            scenario = m.group(1)
            continue
        if scenario and re.match(r"^[ABC] \|", line):
            parts = [p.strip() for p in line.split("|")]
            if len(parts) == 14:
                def f(s):
                    return float(s.replace(",", "").replace("%", ""))
                out.append({
                    "scenario": scenario, "route": parts[0],
                    "r3_profit": f(parts[1]), "r4": f(parts[2]), "r5": f(parts[3]),
                    "r6": f(parts[4]), "r7": f(parts[5]), "r4_r7": f(parts[6]),
                    "r1_r7": f(parts[7]), "cash_end": f(parts[8]), "lt_end": f(parts[9]),
                    "min_eq": f(parts[10]), "max_rate": f(parts[11]),
                    "max_short": f(parts[12]), "min_cash": f(parts[13]),
                })
    return out


# ---------------------------------------------------------------------------
# 跨市场 310 队（2026-12-24 只读查证）
# ---------------------------------------------------------------------------
def build_cross_market():
    path = CS_ROOT / "每日情报" / "2026-12-24" / "原始件" / "12-24_2350_查证_跨市场31市场_R2_队级汇总.json"
    raw = json.loads(read(path))
    recs = raw["records"]

    def vals(key):
        return [float(r[key]) for r in recs if isinstance(r.get(key), (int, float))]

    p_vals = vals("r2_P_price")
    p1_vals = vals("r1_P_price")
    r_vals = [v for v in vals("r2_R_price") if v > 0]
    profit_vals = vals("r2_profit")
    cum_vals = vals("r2_cumulative")
    rev_vals = vals("r2_revenue")
    ad_vals = vals("r2_ad")
    care_vals = vals("r2_care")
    qual_vals = vals("r2_quality")

    ours = next(r for r in recs if r["market"] == MARKET and r["team"] == TEAM)

    # 价格分布直方图：150–340€ 分 10 档 + 尾部并入最后一档
    price_edges = [150, 230, 250, 260, 270, 280, 290, 300, 320, 340, 620]
    cum_edges = [-30000, -2000, 0, 1000, 2000, 3000, 4000, 7000]
    profit_edges = [-16000, -2000, 0, 1000, 2000, 3000, 5000]

    market_groups = defaultdict(list)
    for r in recs:
        market_groups[r["market"]].append(r)
    market_summary = []
    for mkt, rs in market_groups.items():
        market_summary.append({
            "market": mkt,
            "teams": len(rs),
            "median_cumulative": median([r["r2_cumulative"] for r in rs]),
            "median_profit": median([r["r2_profit"] for r in rs]),
            "median_revenue": median([r["r2_revenue"] for r in rs]),
            "median_p_price": median([r["r2_P_price"] for r in rs]),
            "median_r_price": median([r["r2_R_price"] for r in rs if r["r2_R_price"] > 0]),
            "median_ad": median([r["r2_ad"] for r in rs]),
            "median_quality": median([r["r2_quality"] for r in rs]),
        })
    market_summary.sort(key=lambda x: -x["median_cumulative"])
    for i, m in enumerate(market_summary, 1):
        m["rank_by_median_cumulative"] = i

    top_markets = market_summary[:5]
    ref_market = next(m for m in market_summary if m["market"] == 101)
    our_market = next(m for m in market_summary if m["market"] == MARKET)

    m114 = market_groups[MARKET]
    m114_sorted = sorted(m114, key=lambda r: -r["r2_cumulative"])
    ours_rank_in_market = next(i for i, r in enumerate(m114_sorted, 1) if r["team"] == TEAM)

    return {
        "captured_at": raw.get("captured_at"),
        "source_file": rel(path),
        "sha256": sha256(path),
        "teams": len(recs),
        "markets": len(market_groups),
        "our_record": ours,
        "our_rank_in_market": ours_rank_in_market,
        "quantiles": {
            "p_price": {"p10": quantile(p_vals, .1), "p25": quantile(p_vals, .25), "median": quantile(p_vals, .5),
                        "p75": quantile(p_vals, .75), "p90": quantile(p_vals, .9)},
            "r_price": {"p10": quantile(r_vals, .1), "p25": quantile(r_vals, .25), "median": quantile(r_vals, .5),
                        "p75": quantile(r_vals, .75), "p90": quantile(r_vals, .9)},
            "profit": {"p10": quantile(profit_vals, .1), "p25": quantile(profit_vals, .25), "median": quantile(profit_vals, .5),
                       "p75": quantile(profit_vals, .75), "p90": quantile(profit_vals, .9)},
            "cumulative": {"p10": quantile(cum_vals, .1), "p25": quantile(cum_vals, .25), "median": quantile(cum_vals, .5),
                           "p75": quantile(cum_vals, .75), "p90": quantile(cum_vals, .9)},
            "revenue": {"p10": quantile(rev_vals, .1), "p25": quantile(rev_vals, .25), "median": quantile(rev_vals, .5),
                        "p75": quantile(rev_vals, .75), "p90": quantile(rev_vals, .9)},
            "ad": {"median": quantile(ad_vals, .5), "p75": quantile(ad_vals, .75)},
            "care": {"median": quantile(care_vals, .5), "p75": quantile(care_vals, .75)},
            "quality": {"median": quantile(qual_vals, .5), "p75": quantile(qual_vals, .75)},
        },
        "percentiles": {
            "p_price": percentile_rank(p_vals, ours["r2_P_price"]),
            "r_price": percentile_rank(r_vals, ours["r2_R_price"]),
            "profit": percentile_rank(profit_vals, ours["r2_profit"]),
            "cumulative": percentile_rank(cum_vals, ours["r2_cumulative"]),
            "revenue": percentile_rank(rev_vals, ours["r2_revenue"]),
            "ad": percentile_rank(ad_vals, ours["r2_ad"]),
            "quality": percentile_rank(qual_vals, ours["r2_quality"]),
        },
        "histograms": {
            "p_price": histogram(p_vals, price_edges),
            "cumulative": histogram(cum_vals, cum_edges),
            "profit": histogram(profit_vals, profit_edges),
        },
        "price_facts": {
            "p_ge_300": sum(1 for v in p_vals if v >= 300),
            "p_ge_290": sum(1 for v in p_vals if v >= 290),
            "r_ge_300": sum(1 for v in r_vals if v >= 300),
            "r_ge_290": sum(1 for v in r_vals if v >= 290),
            "exact_303": sum(1 for v in p_vals + r_vals if abs(v - 303.0) < 1e-9),
            "raise_ge_30": sum(1 for r in recs if isinstance(r.get("r1_P_price"), (int, float))
                               and isinstance(r.get("r2_P_price"), (int, float))
                               and r["r2_P_price"] - r["r1_P_price"] >= 30),
            "p_median_r1": median(p1_vals),
            "p_median_r2": median(p_vals),
        },
        "our_market": our_market,
        "benchmark_market": ref_market,
        "top_markets": top_markets,
        "market_summary": market_summary,
    }


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------
def main():
    results = {
        "IR00": load_results("results-ir00.xls"),
        "PR01": load_results("results-pr01.xls"),
        "R1": load_results("results-r01.xls"),
        "R2": load_results("results-r02.xls"),
    }
    rounds = build_rounds(results)
    r2 = results["R2"]["data"]
    r1 = results["R1"]["data"]
    ours_r2 = r2[TEAM]
    ours_r1 = r1[TEAM]

    # 导入真实校准模型（只读）
    sys.path.insert(0, str(CS_ROOT / "工具" / "cesim-cheat" / "analysis"))
    M = importlib.import_module("r3_calibrated_model")
    state = M.load_r2_state()
    dec12 = M.make_decision(plant_inv=80.0, mach_inv=20.0, lt_change=6800.0)
    res12 = M.evaluate(dec12, state)
    base12 = res12["base_fi700"]

    # 读取模型输出文本（真值校验与 43 行/六情景/敏感性）
    model_out_path = CS_ROOT / "工具" / "cesim-cheat" / "analysis" / "r3_v12_model_output_20261224.txt"
    v12_text = read(model_out_path)
    six = parse_six_scenarios(v12_text)
    six_by_id = {s["scenario"]: s for s in six}
    for sid, z in res12.items():
        ref = six_by_id[sid]
        assert abs(z["profit"] - ref["profit"]) < 0.02, (sid, z["profit"], ref["profit"])
        assert abs(z["cash_end"] - ref["cash_end"]) < 0.02, (sid, z["cash_end"], ref["cash_end"])
        assert abs(z["short"] - ref["short"]) < 0.02, (sid, z["short"], ref["short"])

    rows43 = parse_43_rows(v12_text)
    detail_v12 = parse_v12_detail(read(CS_ROOT / "分析" / "roundF03_决策表_v1.2.md"))
    for row in rows43:
        d = detail_v12.get(row["id"], {})
        row.update({
            "kind": d.get("kind", ""),
            "tab_cn": d.get("tab_cn", ""),
            "platform_field": d.get("platform_field", ""),
            "unit": d.get("unit", ""),
            "range": d.get("range", ""),
            "fill_order": d.get("fill_order", ""),
            "rationale": d.get("rationale", ""),
            "editable": d.get("editable", False),
        })

    r1_fields = parse_r1_fields(read(CS_ROOT / "分析" / "roundF01_决策表_v0.7.md"))
    r2_fields = parse_r2_fields(read(CS_ROOT / "分析" / "roundF02_决策表_v1.0.md"))

    # ---- 版本与审批链 ----
    def file_hash(rel_path):
        p = CS_ROOT / rel_path
        return sha256(p) if p.exists() else None

    versions = [
        {
            "id": "r1_v06", "round": "R1", "label": "v0.6-cal", "date": "2026-12-20 00:57",
            "kind": "已保存（被 v0.7 取代）", "tone": "muted",
            "fields_count": 17,
            "headline": "价格 263.0€ / 利率估算 5.54% / 长贷变化 −3,000k€",
            "model": {"profit": 1356.96, "cash": 2004.59, "short": 0, "rate": 5.54, "eq": None},
            "actual": None,
            "changes": [
                {"field": "首次正式保存", "from": "R1 初始基线", "to": "v0.6-cal 17 项", "why": "P01 校准后首次正式冻结保存"},
            ],
            "notes": ["只保留版本沿革，不单独作为最终 R1 结果；随后 v0.7 仅改 2 项。"],
            "sha256": None, "source": "分析/roundF01_决策表_v0.7.md §0.3",
        },
        {
            "id": "r1_v07", "round": "R1", "label": "v0.7", "date": "2026-12-20 02:05",
            "kind": "已保存 · 已结算", "tone": "truth",
            "fields_count": 17,
            "headline": "P 芬兰 261.0€ / 长贷变化 −3,000k€ / 利率 5.62%",
            "model": {"profit": 1291.87, "cash": 1946.14, "short": 0, "rate": 5.6192, "eq": 23.85},
            "actual": {"profit": rounds[2]["ours"]["profit"], "cash": rounds[2]["ours"]["cash"],
                       "cumulative": rounds[2]["ours"]["cumulative"], "revenue": rounds[2]["ours"]["revenue"],
                       "short": rounds[2]["ours"]["short"], "rate": rounds[2]["ours"]["rate"]},
            "delta_profit": rounds[2]["ours"]["profit"] - 1291.87,
            "changes": [
                {"field": "Pylenol 芬兰价格", "from": "263.0", "to": "261.0", "why": "多情景更均衡；避免 3 队模仿后滞销，S1–S8 多赚约 11–12k€"},
                {"field": "长期贷款利率估算", "from": "5.54", "to": "5.62", "why": "261 / −3,000 模型实际利率 5.6192%"},
            ],
            "notes": ["R1 实结净利 1,262.60k€，低于模型 1,291.87k€ 约 29.27k€；R1 起作为正式成绩基准。"],
            "sha256": file_hash("分析/roundF01_决策表_v0.7.md"), "source": "分析/roundF01_决策表_v0.7.md；results-r01.xls",
            "fields": r1_fields,
        },
        {
            "id": "r2_v10", "round": "R2", "label": "v1.0", "date": "2026-12-22 00:00",
            "kind": "已保存 · 已结算", "tone": "truth",
            "fields_count": 27,
            "headline": "机器 +30 / 分配 70:30 / P 263€ / R 210€ / 长贷 0",
            "model": {"profit": 1709.23, "cash": 1837.14, "short": 0, "rate": 4.05, "eq": None},
            "actual": {"profit": rounds[3]["ours"]["profit"], "cash": rounds[3]["ours"]["cash"],
                       "cumulative": rounds[3]["ours"]["cumulative"], "revenue": rounds[3]["ours"]["revenue"],
                       "short": rounds[3]["ours"]["short"], "rate": rounds[3]["ours"]["rate"]},
            "delta_profit": rounds[3]["ours"]["profit"] - 1709.23,
            "changes": [
                {"field": "机器投资", "from": "0", "to": "30", "why": "产能 55.31k，CapEx 4,443k；20 少赚、40 尾部现金风险过大"},
                {"field": "产能分配 P/R", "from": "100 / 0", "to": "70 / 30", "why": "P 单位贡献更高，R 新品试水 16.59k"},
                {"field": "Revitalox 芬兰价格", "from": "0.0", "to": "210.0", "why": "兼顾基准利润与尾部风险（220 时尾部短贷 451k）"},
                {"field": "长期贷款变化", "from": "0", "to": "0", "why": "R1 期末现金 1,916.87k；基准自筹 CapEx，不预借高成本长贷"},
            ],
            "notes": [
                "模型净利 1,709.23k€ → 实结 1,592.13k€（−117.10k€）；主因 R 实测效率 2.0753 远低于统一效率假设，工资 +161.15k€。",
                "页面派生 1,685k€ 不是结算预测；R2 复盘已闭环，10/10 队平账。",
            ],
            "sha256": file_hash("分析/roundF02_决策表_v1.0.md"), "source": "分析/roundF02_决策表_v1.0.md；results-r02.xls",
            "fields": r2_fields,
        },
        {
            "id": "r3_v10", "round": "R3", "label": "v1.0", "date": "2026-12-24 00:17",
            "kind": "07:04 已保存 · 后被 v1.1 覆盖", "tone": "warn",
            "fields_count": 43,
            "headline": "厂房 +10 / 机器 +20 / 长贷 0 / 利率 3.23%",
            "model": {"profit": 4843.82, "cash": 5308.52, "short": 0, "rate": 3.23, "eq": 45.03},
            "actual": None,
            "changes": [
                {"field": "厂房投资", "from": "—", "to": "10", "why": "P10 仅为下年产能期权；R3 当年仍 58.37k"},
                {"field": "长期贷款变化", "from": "—", "to": "0", "why": "优先零短贷、保留现金"},
            ],
            "notes": [
                "2026-12-24 07:04 保存为小组决策，07:06 读回 43/43；后平台 15:06 出现两条新保存，团队列实见 v1.1（待总协调核实）。",
                "v1.0 未建大厂房，R4 产能期权不足：这是 v1.1 升版 P80 的直接原因。",
            ],
            "sha256": file_hash("分析/roundF03_决策表_v1.0.md"), "source": "分析/roundF03_决策表_v1.0.md；r3_calibrated_model_output_20261224.txt",
        },
        {
            "id": "r3_v11", "round": "R3", "label": "v1.1", "date": "2026-12-24 11:45",
            "kind": "红队 CONDITIONAL PASS · 团队列实见", "tone": "warn",
            "fields_count": 43,
            "headline": "厂房 +80 / 机器 +20 / 长贷 +5,300k / 利率 4.33%",
            "model": {"profit": 4643.50, "cash": 1028.20, "short": 0, "rate": 4.33, "eq": None},
            "actual": None,
            "changes": [
                {"field": "厂房投资", "from": "10", "to": "80", "why": "买 R4 135.45k 厂房期权，避免被头部 238–267k 厂房甩出前四"},
                {"field": "长期贷款变化", "from": "0", "to": "+5,300", "why": "匹配 P80 CapEx，R4 起始厂房 135.45k"},
                {"field": "长期贷款利率估算", "from": "3.23", "to": "4.33", "why": "权益比下降后 clean+1.0pp 重新定价"},
            ],
            "notes": [
                "11:52 穆琪（队长）个人列预填并读回 43/43（派生 4,645）；平台 15:06 两条新保存后，团队列实见 v1.1。",
                "现金垫 1,028.20k€、零短贷阈值 73.84%，逆风/严重/价格战仍会触发短贷 → 17:30 再升 v1.2。",
            ],
            "sha256": file_hash("分析/roundF03_决策表_v1.1.md"), "source": "分析/roundF03_决策表_v1.1.md；审核/2026-12-24_正式R3_v1.1预填前独立复核_红队裁决.md",
        },
        {
            "id": "r3_v12", "round": "R3", "label": "v1.2", "date": "2026-12-24 17:30",
            "kind": "红队 CONDITIONAL PASS · 个人列已预填 · 待确认/保存", "tone": "focus",
            "fields_count": 43,
            "headline": "厂房 +80 / 机器 +20 / 长贷 +6,800k / 利率 4.64%",
            "model": {"profit": 4594.15, "cash": 2478.86, "short": 0, "rate": 4.64, "eq": 34.17},
            "actual": None,
            "changes": [
                {"field": "利润（派生）", "from": "约 4,644", "to": "约 4,594", "why": "派生联动；平台显示 4,596"},
                {"field": "长期贷款变化", "from": "+5,300", "to": "+6,800", "why": "现金垫 1,028→2,479k；逆风/严重/价格战/加价 1.5pp 短贷归零"},
                {"field": "长期贷款利率估算", "from": "4.33", "to": "4.64", "why": "权益比 34.17%，clean+1.0pp=4.6396%，未重复叠加"},
            ],
            "notes": [
                "17:38 红队 CONDITIONAL PASS（哈希、43/43 行、独立重跑全通过）；17:41 队长个人列预填 43/43 读回（派生 4,596）。",
                "团队列实见仍为 v1.1（4,645）；v1.2 未保存为小组决策、未获委托人正式书面确认（MANIFEST 23:55 口径）。",
                "23:45 定价/产能审计结论：维持 v1.2，不升 v1.3；P130 不选，价格/QC 维持。",
            ],
            "sha256": file_hash("分析/roundF03_决策表_v1.2.md"), "source": "分析/roundF03_决策表_v1.2.md；r3_v12_model_output_20261224.txt；审核/2026-12-24_正式R3_v1.2预填前独立复核_红队裁决.md",
        },
        {
            "id": "r3_v13draft", "round": "R3", "label": "v1.3 草案", "date": "2026-12-24 23:45",
            "kind": "审计后不采纳", "tone": "muted",
            "fields_count": 0,
            "headline": "维持 v1.2；P130 不选；芬兰 290/280 与 QC 加码不取",
            "model": None, "actual": None,
            "changes": [
                {"field": "P130 厂房", "from": "P80", "to": "P130（不选）", "why": "同贷 +6,800k 基准短贷 4,808.79k；匹配现金需 +13,805k、利率 6.03%、净利 −304.59k"},
                {"field": "芬兰价格 290/280", "from": "270/250", "to": "290/280（不取）", "why": "基准仅 +3.64k，美国失效 −170.9k / 短贷 +901.1k"},
                {"field": "质量 700/500", "from": "600/400", "to": "700/500（不取）", "why": "产能封顶期加码 QC 基准 −136.28k"},
            ],
            "notes": ["只读审计报告 `2026-12-24_2330_军师量化_R3定价产能战略审计与v1.3草案.md`；不是冻结表。"],
            "sha256": file_hash("分析/2026-12-24_2330_军师量化_R3定价产能战略审计与v1.3草案.md"),
            "source": "分析/2026-12-24_2330_军师量化_R3定价产能战略审计与v1.3草案.md",
        },
    ]

    # ---- R2 偏差桥（来自假设与复盘台账 §2.2）----
    r2_bridge = [
        {"item": "营业收入", "model": 13667.72, "actual": 13667.72, "delta": 0.0, "note": "量价与冻结一致"},
        {"item": "可变成本", "model": 5836.76, "actual": 5999.25, "delta": 162.49, "note": "工资 +161.15；原料/运输 +1.34"},
        {"item": "毛利", "model": 7830.96, "actual": 7668.47, "delta": -162.49, "note": "成本上修"},
        {"item": "营销和杂项", "model": -2150.00, "actual": -2150.00, "delta": 0.0, "note": "营销 850 + 杂项 1,300 命中"},
        {"item": "EBITDA", "model": 5680.96, "actual": 5518.47, "delta": -162.49, "note": "—"},
        {"item": "折旧", "model": -2796.72, "actual": -2796.72, "delta": 0.0, "note": "命中"},
        {"item": "EBIT", "model": 2884.24, "actual": 2721.75, "delta": -162.49, "note": "—"},
        {"item": "利息净额", "model": -476.87, "actual": -479.31, "delta": -2.44, "note": "现金略低、利率略高"},
        {"item": "税前利润", "model": 2407.37, "actual": 2242.43, "delta": -164.94, "note": "—"},
        {"item": "直接税", "model": -698.14, "actual": -650.31, "delta": 47.83, "note": "税前下降的税盾回补"},
        {"item": "本回合净利", "model": 1709.23, "actual": 1592.13, "delta": -117.10, "note": "主因 R 效率低 → 工资高；页面派生 1,685k 不作预测"},
    ]

    # ---- 决策链路（来自 CURRENT/MANIFEST/审核/台账，逐项标注来源）----
    lineage_r3 = [
        {"n": 1, "stage": "官方市场前景", "owner": "平台", "kind": "A 类 · 实结/官方",
         "status": "已采集", "date": "2026-12-23 23:19",
         "title": "美国正式开放，芬兰饱和，35k R 大客户订单",
         "facts": ["美国 P/R 以美元计价，汇率 1 EUR = 1.127 USD；R3 无美国本地生产字段",
                   "欧洲新止痛药竞品；芬兰饱和；美国消费者更价格敏感",
                   "非洲 35,000 单位 Revitalox，R4 交付；买家承担运费；中标收 10% 预付款",
                   "机器 106.60€（−28%）、工资 42.00k€、基准利率 2.00%、短贷溢价 4.00pp"],
         "source": "每日情报/2026-12-23/原始件/12-23_2319_R3市场前景_全文与参数.md"},
        {"n": 2, "stage": "规则与参数校准", "owner": "军师·量化", "kind": "模型校准",
         "status": "已完成", "date": "2026-12-24 00:17",
         "title": "用 R2 实测重校：产品效率、份额锚点、动态利率",
         "facts": ["R2 实测效率 P 2.6340 / R 2.0753；R 效率 = P × 26/33",
                   "芬兰需求份额以 R2 实际需求为锚；美国 ref_share 10% 为显式假设（无 A 类锚点）",
                   "利率：6 个清洁样本拟合 17.0236×e^(−4.515×权益比) + 1.00pp；R2 异常队不进曲线",
                   "期初：厂房 58.37k、旧机器 41.48k、现金 1,720.15k、长贷 12,240k、无短贷"],
         "source": "工具/cesim-cheat/analysis/r3_calibrated_model.py；分析/假设与复盘台账.md §四–五"},
        {"n": 3, "stage": "候选方案对比", "owner": "军师·量化", "kind": "模型情景",
         "status": "已完成", "date": "2026-12-24 00:17 → 17:30",
         "title": "从 v1.0（P10）到 v1.1（P80）再到 v1.2（P80 + 长贷 6,800）",
         "facts": ["v1.0：P10 + M20 + 长贷 0，基准净利 4,843.82、现金 5,308.52，但 R4 无产能期权",
                   "v1.1：P80 + M20 + 长贷 5,300，基准净利 4,643.50、现金 1,028.20；逆风/严重/价格战仍有短贷",
                   "v1.2：长贷 6,800，基准净利 4,594.15、现金 2,478.86；5/6 情景零短贷，美国失效短贷 1,984.48",
                   "P60 备选：同贷 2,500 深压/美国失效短贷更高；P130：基准短贷 4,808.79，不选"],
         "source": "工具/cesim-cheat/analysis/r3_v12_model_output_20261224.txt；r3_external_review_check_output_20261224.txt"},
        {"n": 4, "stage": "外部核验与独立复算", "owner": "独立评估 + 军师", "kind": "模型校验",
         "status": "已完成 · 采纳", "date": "2026-12-24 11:06 → 23:45",
         "title": "修正利率/份额/厂房+机器成对 CapEx 三类偏差",
         "facts": ["P60 短贷由交接包 1,692k 修正为 1,800.38k；P80 4,618.68k；P150 14,576.64k（v1.1 口径）",
                   "利率 +0.5/+1.0/+1.5pp 全表校验；v1.2 基准 +1.5pp 仍 4,419.43、零短贷",
                   "ref_share 5%/7.5% 均零短贷（净利 2,954.73 / 3,764.27）",
                   "审计结论：维持 v1.2，不升 v1.3；不选 P130；价格/QC 不动"],
         "source": "分析/2026-12-24_军师量化_R3扩厂外部评估核验与辩论.md；分析/2026-12-24_2330_军师量化_R3定价产能战略审计与v1.3草案.md"},
        {"n": 5, "stage": "红队独立复核", "owner": "红队审核员", "kind": "审核 · PASS（有条件）",
         "status": "CONDITIONAL PASS", "date": "2026-12-24 17:38",
         "title": "哈希、43/43 行、独立重跑、全算式全部通过",
         "facts": ["v1.2 文件哈希与模型输出哈希一致；独立重跑逐字一致",
                   "六情景资产负债表平衡误差 0；现金桥闭合误差 0",
                   "放行个人列预填；保存小组决策仍须「红队填后复核 + 委托人书面确认」双前置",
                   "必须提示：美国失效仍 1,984.48k 短贷；R4 不得机械配齐 89.34k 机器"],
         "source": "审核/2026-12-24_正式R3_v1.2预填前独立复核_红队裁决.md"},
        {"n": 6, "stage": "委托人拍板", "owner": "委托人 / 总协调", "kind": "目标函数",
         "status": "方向已定 · 书面确认待齐", "date": "2026-12-24",
         "title": "稳前 4 晋级 + 绝不财务崩溃 > 争第 1",
         "facts": ["初赛评分：模拟成绩 70%（正式 R7 累计收益）+ 团队介绍 30%",
                   "硬底线：基准与温和情景零短贷、保留现金安全垫；尾部可控、可融资",
                   "v1.2 方向拍板为「P80 + 长贷 +6,800k」；冻结表对应的正式书面确认待总协调落盘"],
         "source": "AGENT.md 决策目标；分析/roundF03_决策表_v1.2.md；CURRENT.md"},
        {"n": 7, "stage": "平台执行与读回", "owner": "平台操作员", "kind": "平台实见",
         "status": "团队列 v1.1 ≠ 个人列 v1.2", "date": "2026-12-24 07:04 → 23:57",
         "title": "团队列实见 v1.1（4,645）；队长个人列 v1.2（4,596）；等待确认/保存",
         "facts": ["07:04 保存 v1.0 → 07:06 团队列 43/43 读回（4,845）",
                   "15:06 平台出现两条新保存（非本操作员动作）；17:38 团队列实见 v1.1（4,645 / 长贷 +5,300 / 利率 4.33%）",
                   "17:41 队长个人列按 v1.2 预填并读回 43/43（4,596 / 长贷 +6,800 / 利率 4.64%）；未保存为小组决策",
                   "23:20 与 23:57 两次纯净页读回一致：团队列 v1.1、个人列 v1.2 均未变"],
         "source": "每日情报/2026-12-24/原始记录_平台操作员_2358_跨市场可见性与R3前景等只读查证.md；MANIFEST.md §2.8"},
        {"n": 8, "stage": "结算与复盘", "owner": "平台 → 军师", "kind": "A 类 · 实结",
         "status": "R2 已闭环 · R3 待结算", "date": "2026-12-25 23:00 截止",
         "title": "R3 官方 Results 未出；所有 R3 数字仍是情景，不是实结",
         "facts": ["R3 截止 2026-12-25 23:00；结算后先跑 verify_parser 平账，再校准 R4",
                   "R2 复盘已闭环：模型 1,709.23 → 实结 1,592.13；R 效率偏差进入 R3 模型",
                   "R3 结算后更新：实际美国/芬兰需求、份额、库存、利率、大客户是否中标、机器 CapEx"],
         "source": "CURRENT.md；MANIFEST.md；分析/假设与复盘台账.md"},
    ]

    # ---- 参数表 ----
    params = [
        {"group": "市场", "name": "汇率 EUR→USD", "value": 1.127, "unit": "USD/EUR", "source": "R3 官方前景"},
        {"group": "市场", "name": "芬兰 P 总需求 (R2 锚)", "value": M.FI_MARKET_P_R2, "unit": "千单位", "source": "results-r02.xls"},
        {"group": "市场", "name": "芬兰 R 总需求 (R2 锚)", "value": M.FI_MARKET_R_R2, "unit": "千单位", "source": "results-r02.xls"},
        {"group": "市场", "name": "芬兰 P 份额锚", "value": M.SHARE_P_FI_R2 * 100, "unit": "%", "source": "R2 需求份额（模型锚点）"},
        {"group": "市场", "name": "芬兰 R 份额锚", "value": M.SHARE_R_FI_R2 * 100, "unit": "%", "source": "R2 需求份额（模型锚点）"},
        {"group": "市场", "name": "美国参考份额 P/R", "value": "10 / 10", "unit": "%", "source": "显式假设（无 A 类锚点）"},
        {"group": "弹性", "name": "芬兰 β（价/广告/关怀/质量）P", "value": "−2.30 / 0.08 / 0.05 / 0.13", "unit": "—", "source": "校准近似假设"},
        {"group": "弹性", "name": "芬兰 β（价/广告/关怀/质量）R", "value": "−1.60 / 0.25 / 0.08 / 0.15", "unit": "—", "source": "校准近似假设"},
        {"group": "弹性", "name": "美国 β（价/广告/关怀/质量）P", "value": "−3.00 / 0.09 / 0.06 / 0.13", "unit": "—", "source": "显式假设"},
        {"group": "弹性", "name": "美国 β（价/广告/关怀/质量）R", "value": "−2.50 / 0.28 / 0.10 / 0.15", "unit": "—", "source": "显式假设"},
        {"group": "效率", "name": "R2 实测效率 P / R", "value": f"{M.EFF_P_R2:.4f} / {M.EFF_R_R2:.4f}", "unit": "千单位/人", "source": "results-r02.xls"},
        {"group": "效率", "name": "效率公式 α / scale / power", "value": f"{M.EFF_ALPHA} / {M.EFF_SCALE} / {M.EFF_POWER}", "unit": "—", "source": "r3_calibrated_model.py"},
        {"group": "效率", "name": "R / P 效率比", "value": "26 / 33", "unit": "—", "source": "校准假设（R1–R2 10 队拟合）"},
        {"group": "成本", "name": "原料 P / R", "value": "86.80 / 58.30", "unit": "€/单位", "source": "R3 官方参数"},
        {"group": "成本", "name": "工资基准（3 班均乘 1.736667）", "value": 42.0, "unit": "k€/人", "source": "R3 官方参数"},
        {"group": "成本", "name": "运输 芬兰 / 美国", "value": "1.20 / 5.30", "unit": "€/单位", "source": "R3 官方参数"},
        {"group": "成本", "name": "调研 / 行政", "value": "200 / 600", "unit": "k€", "source": "R3 官方参数"},
        {"group": "成本", "name": "库存持有", "value": 6.10, "unit": "€/单位", "source": "R3 官方参数"},
        {"group": "成本", "name": "厂房 / 机器 CapEx", "value": "134 / 106.60", "unit": "€/千单位", "source": "R3 官方参数"},
        {"group": "财务", "name": "税率 / 最低现金", "value": "29% / 300", "unit": "— / k€", "source": "R3 官方参数"},
        {"group": "财务", "name": "基准利率 / 短贷溢价 / 现金收益", "value": "2.00 / 4.00 / 1.50", "unit": "%", "source": "R3 官方参数"},
        {"group": "财务", "name": "利率曲线系数", "value": "17.0236 · exp(−4.515 × 权益比) + 1.00pp", "unit": "%", "source": "6 清洁样本拟合，RMSE 0.168pp"},
        {"group": "财务", "name": "应收账款 / 应付账款", "value": "30 / 30", "unit": "天", "source": "模型假设 / 平台口径"},
        {"group": "折旧", "name": "厂房 / 机器折旧", "value": "5% / 25%", "unit": "每年", "source": "R3 官方参数"},
        {"group": "需求", "name": "美国基准总需求 P / R", "value": "700 / 707", "unit": "千单位", "source": "模型基准情景（非官方预测）"},
        {"group": "需求", "name": "页面上限 美国总需求 P / R", "value": "900 / 990", "unit": "千单位", "source": "平台初始默认（仅作上行情景）"},
    ]

    routes = parse_routes(read(CS_ROOT / "工具" / "cesim-cheat" / "analysis" / "r4_r7_route_plan_output_20261224.txt"))

    # ---- 竞对情报（R2 实结 + R3 期初承接）----
    r2_teams = []
    for team in results["R2"]["teams"]:
        m = r2[team]
        r2_teams.append({
            "team": team,
            "is_us": team == TEAM,
            "is_gogogo": team == "GoGoGo",
            "revenue": m["revenue"], "profit": m["profit"], "cumulative": m["cumulative"],
            "ebit_margin": m["ebit_margin"], "net_margin": m["net_margin"],
            "cash": m["cash"], "short": m["short"], "long": m["long"], "rate": m["rate"],
            "equity": m["equity"], "assets": m["assets"], "equity_ratio": m["equity_ratio"],
            "roe": m["roe"], "roce": m["roce"], "capex": m["capex"],
            "ad": m["ad"], "care": m["care"], "quality": m["quality"],
            "op": m["op"], "research": m["research"],
            "price_p": m["price_p_fi"], "price_r": m["price_r_fi"],
            "sales_p": m["sales_p"], "sales_r": m["sales_r"],
            "demand_p": m["demand_p"], "demand_r": m["demand_r"],
            "share_p": m["share_p"], "share_r": m["share_r"],
            "inv_p": m["inv_p"], "inv_r": m["inv_r"],
            "factory": m["factory"], "next_factory": m["next_factory"],
            "machine": m["machine"], "capacity": m["capacity"],
            "production_p": m["production_p"], "production_r": m["production_r"],
            "utilization": (m["production_p"] + m["production_r"]) / m["capacity"] * 100.0 if m["capacity"] else None,
            "total_liab": m["total_liab"], "ocf": m["ocf"],
        })
    r2_teams.sort(key=lambda x: -x["cumulative"])
    for i, t in enumerate(r2_teams, 1):
        t["rank_cumulative"] = i
    for i, t in enumerate(sorted(r2_teams, key=lambda x: -x["profit"]), 1):
        t["rank_profit"] = i
    for i, t in enumerate(sorted(r2_teams, key=lambda x: -x["revenue"]), 1):
        t["rank_revenue"] = i
    for i, t in enumerate(sorted(r2_teams, key=lambda x: -x["cash"]), 1):
        t["rank_cash"] = i

    r3_opening = []
    for team in results["R2"]["teams"]:
        m = r2[team]
        new_plant = max(0.0, (m["next_factory"] or 0) - (m["factory"] or 0))
        plant_shell = m["factory"] * 0.95 + new_plant
        old_machine = m["machine"] * 0.75
        r3_opening.append({
            "team": team, "is_us": team == TEAM, "is_gogogo": team == "GoGoGo",
            "plant_shell": plant_shell, "old_machine": old_machine,
            "capacity_no_invest": min(plant_shell, old_machine),
            "new_plant_r2": new_plant,
            "lt": m["long"], "cash": m["cash"], "rate": m["rate"], "capex": m["capex"],
            "equity_ratio": m["equity_ratio"],
        })
    r3_opening.sort(key=lambda x: -x["plant_shell"])

    # 三队 180k 壳的机器缺口（台账 §七）
    big_three = []
    for team in ["熊熊上分队", "极地领航", "GoGoGo"]:
        m = r2[team]
        shell = m["factory"] * 0.95 + max(0.0, m["next_factory"] - m["factory"])
        base = m["machine"] * 0.75
        restore_machine = max(0.0, m["capacity"] - base)
        fill_machine = max(0.0, shell - base)
        big_three.append({
            "team": team, "shell": shell, "machine_base": base,
            "restore_machine": restore_machine, "restore_capex": restore_machine * M.MACH_CAPEX,
            "fill_machine": fill_machine, "fill_capex": fill_machine * M.MACH_CAPEX,
            "maint_machine": shell * M.MACH_DEP,
            "maint_capex": shell * M.MACH_DEP * M.MACH_CAPEX,
        })
    big_three_total = {
        "shell": sum(x["shell"] for x in big_three),
        "machine_base": sum(x["machine_base"] for x in big_three),
        "restore_machine": sum(x["restore_machine"] for x in big_three),
        "restore_capex": sum(x["restore_capex"] for x in big_three),
        "fill_machine": sum(x["fill_machine"] for x in big_three),
        "fill_capex": sum(x["fill_capex"] for x in big_three),
        "maint_capex": sum(x["maint_capex"] for x in big_three),
        "equity_r2": sum(r2[t]["equity"] for t in ["熊熊上分队", "极地领航", "GoGoGo"]),
        "lt_r2": sum(r2[t]["long"] for t in ["熊熊上分队", "极地领航", "GoGoGo"]),
    }

    # ---- 竞对预测（来自 竞对与行情跟踪.md §6.1–6.3，明确标注预测）----
    competitor_forecast = [
        {"team": "熊熊上分队", "archetype": "扩产激进型 / 高价控量型",
         "machine": "M50–M100（55%）", "price": "P 265–300 / R 260–300（55–70%）",
         "market": "美国 + 非洲大单 50%; 广告维持高/加码 60%",
         "risk": "现金 845.80k 最薄；238.37k 厂房壳需继续买机器/融资；高杠杆 9.29%"},
        {"team": "GoGoGo", "archetype": "扩产激进型（头号对手）",
         "machine": "M40–M80（50%）", "price": "P 260–300 / R 235–285（65–70%）",
         "market": "美国 + 非洲大单 50–70%; 不再大幅买厂房 60%",
         "risk": "长贷 42,240k、利率 10.53%；若继续 M50+，利息将压利润"},
        {"team": "极地领航", "archetype": "扩产激进型",
         "machine": "M40–M80（50%）", "price": "P 260–300 / R 235–285（65–70%）",
         "market": "美国 + 非洲大单 50–70%; 广告 600–1,000",
         "risk": "长贷 46,540k、利率 11.24%、产能 85.31k；财务弹性最弱"},
        {"team": "陇途卓航队", "archetype": "稳健跟随型",
         "machine": "M20–M40（60%）", "price": "维持高价高营销",
         "market": "继续用营销与高销量守份额；投大单概率约 40–65%",
         "risk": "累计 #1（3,680.44）、现金 2,617.55k；低杠杆 7.37%"},
        {"team": "承曜队", "archetype": "高价控量型",
         "machine": "M20–M40（50%）", "price": "P 265–300 / R 260–300（55%）",
         "market": "少买厂房、精补机器；投大单 50%",
         "risk": "R2 利润 #2（2,274.35）含去库存；现金 3,288.64k、利率 8.77%"},
        {"team": "逐烽小队 / 三人成行", "archetype": "稳健跟随型",
         "machine": "M20–M60（各 40–50%）", "price": "视美国需求定价",
         "market": "现金厚者可能突然进美国 40–50%；投大单 40–55%",
         "risk": "现金 5,596 / 6,741k、产能 45.31 / 32.81k；若扩产会快速追赶"},
        {"team": "Inner Light / 鼎新队", "archetype": "财务承压型",
         "machine": "不投/少投资产（70%）", "price": "低参与大单 70%",
         "market": "优先现金修复；Inner 高库存/短贷或继续压价或减产",
         "risk": "Inner 短贷 1,854.85 / 利率 15%；鼎新权益比 −2.36%、利润 −2,765.54"},
    ]

    monitoring = [
        {"item": "美国市场需求 / 价格弹性", "fact": "R3 开放；页面初始 900/990；模型基准 700/707、弹性 P −3.0 / R −2.5",
         "gap": "初始值不是预测；美国消费者更价格敏感", "rule": "R3 结算按实际销量/库存校准，不沿用单一 700/707"},
        {"item": "芬兰新竞品", "fact": "欧洲新止痛药、芬兰饱和、长期并存",
         "gap": "无竞品价格/质量/份额定量", "rule": "看芬兰总需求与各队 P 份额；竞争超 1.30 升级价格战情景"},
        {"item": "R 大客户订单", "fact": "35k、非洲、买家运费、10% 预付",
         "gap": "中标概率不明；R4 优先交付占产能", "rule": "看是否中标与预付款；中标后 R4 先保 35k 交付，再排常规销售"},
        {"item": "机器 / 厂房投资", "fact": "机器 106.60、厂房 134；厂房下年生效",
         "gap": "对手 R3 机器投资未知", "rule": "从 R3 Results 看 CapEx、机器/厂房能力、下年厂房"},
        {"item": "利率 / 融资", "fact": "基准利率 2%、短贷溢价 4pp",
         "gap": "高权益比段外推误差", "rule": "R3 导出核对各队长贷/短贷/利率；实际 >5.5–6% 立即复核"},
        {"item": "质量 / 广告 / 关怀跨回合效应", "fact": "R2 高投仍有效，但无滞后参数",
         "gap": "模型未计记忆", "rule": "R3 对比高投/低投队销量与库存，R4 再定系数"},
        {"item": "美国本地生产", "fact": "官方仅称物色基地；R3 无字段",
         "gap": "R4 可能新增", "rule": "任何新增页签/字段按新 A 类证据另立版本"},
    ]

    # ---- 数据来源登记 ----
    source_specs = [
        ("results-ir00.xls", "A 类 · 官方导出", "初始回合 0（不计分）", "工具/cesim-cheat/results/results-ir00.xls"),
        ("results-pr01.xls", "A 类 · 官方导出", "练习回合 1（不计分）", "工具/cesim-cheat/results/results-pr01.xls"),
        ("results-r01.xls", "A 类 · 官方导出", "正式 R1 结算（10 队 × 105 指标，校验 PASS）", "工具/cesim-cheat/results/results-r01.xls"),
        ("results-r02.xls", "A 类 · 官方导出", "正式 R2 结算（10 队 × 110 指标，10/10 平账）", "工具/cesim-cheat/results/results-r02.xls"),
        ("roundF01_决策表_v0.7.md", "冻结决策表", "R1 v0.7：17 项冻结值", "分析/roundF01_决策表_v0.7.md"),
        ("roundF02_决策表_v1.0.md", "冻结决策表", "R2 v1.0：27 项冻结值", "分析/roundF02_决策表_v1.0.md"),
        ("roundF03_决策表_v1.0.md", "冻结决策表", "R3 v1.0：43 行（07:04 已保存，后被 v1.1 覆盖）", "分析/roundF03_决策表_v1.0.md"),
        ("roundF03_决策表_v1.1.md", "冻结决策表", "R3 v1.1：43 行（P80 + 长贷 5,300）", "分析/roundF03_决策表_v1.1.md"),
        ("roundF03_决策表_v1.2.md", "冻结决策表", "R3 v1.2：43 行（P80 + 长贷 6,800，送审候选）", "分析/roundF03_决策表_v1.2.md"),
        ("r3_calibrated_model.py", "校准模型", "R3 校准近似模型源代码（只读复用）", "工具/cesim-cheat/analysis/r3_calibrated_model.py"),
        ("r3_v12_model_output_20261224.txt", "模型输出", "R3 v1.2 六情景、现金桥、敏感性、利率惩罚", "工具/cesim-cheat/analysis/r3_v12_model_output_20261224.txt"),
        ("r3_external_review_check_output_20261224.txt", "模型输出", "外部核验：全队利率、短贷阈值、ref_share", "工具/cesim-cheat/analysis/r3_external_review_check_output_20261224.txt"),
        ("r3_strategy_audit_output_20261224.txt", "模型输出", "R3 定价/产能审计（P80 vs P130、价格敏感度）", "工具/cesim-cheat/analysis/r3_strategy_audit_output_20261224.txt"),
        ("r4_r7_route_plan_output_20261224.txt", "模型输出", "R4–R7 三路线与 180k 供给冲击", "工具/cesim-cheat/analysis/r4_r7_route_plan_output_20261224.txt"),
        ("12-23_2319_R3市场前景_全文与参数.md", "A 类 · 官方前景", "R3 市场前景原文与公开参数", "每日情报/2026-12-23/原始件/12-23_2319_R3市场前景_全文与参数.md"),
        ("12-23_2325_R3决策字段与基线.json", "A 类 · 平台字段", "R3 43 行字段/基线/控件", "每日情报/2026-12-23/原始件/12-23_2325_R3决策字段与基线.json"),
        ("12-23_2317_正式R2_核心横截面.json", "A 类 · 平台导出", "R2 10 队横截面（已与 xls 交叉核对）", "每日情报/2026-12-23/原始件/12-23_2317_正式R2_核心横截面.json"),
        ("12-24_2350_查证_跨市场31市场_R2_队级汇总.json", "A 类 · 跨市场只读", "31 市场 × 10 队 = 310 队 R1/R2 汇总", "每日情报/2026-12-24/原始件/12-24_2350_查证_跨市场31市场_R2_队级汇总.json"),
        ("假设与复盘台账.md", "活台账", "R2 偏差桥、R3 假设与审计结论", "分析/假设与复盘台账.md"),
        ("竞对与行情跟踪.md", "活台账", "R2 横截面、R3 承接、竞对原型与预测区间", "分析/竞对与行情跟踪.md"),
        ("2026-12-24 正式R3_v1.2预填前独立复核_红队裁决.md", "审核 · 红队", "v1.2 CONDITIONAL PASS 与风险提示", "审核/2026-12-24_正式R3_v1.2预填前独立复核_红队裁决.md"),
        ("2026-12-24 正式R3_v1.1预填前独立复核_红队裁决.md", "审核 · 红队", "v1.1 CONDITIONAL PASS", "审核/2026-12-24_正式R3_v1.1预填前独立复核_红队裁决.md"),
        ("2026-12-24 原始记录_平台操作员_2358_跨市场可见性与R3前景等只读查证.md", "A 类 · 平台实见", "31 市场可见性、R3 前景全文、团队列 v1.1 / 个人列 v1.2 读回", "每日情报/2026-12-24/原始记录_平台操作员_2358_跨市场可见性与R3前景等只读查证.md"),
    ]
    sources = []
    for name, kind, scope, rp in source_specs:
        p = CS_ROOT / rp
        sources.append({
            "name": name, "kind": kind, "scope": scope, "path": rp,
            "sha256": sha256(p) if p.exists() else None,
            "bytes": p.stat().st_size if p.exists() else None,
            "updated": datetime.fromtimestamp(p.stat().st_mtime, TZ).strftime("%Y-%m-%d %H:%M") if p.exists() else None,
        })

    cross_market = build_cross_market()

    # ---- 跨回合数据（4 轮）----
    series = []
    for rd in rounds:
        ours = rd["ours"]
        series.append({
            "id": rd["id"], "label": rd["label"], "official": rd["official"],
            "revenue": ours["revenue"], "profit": ours["profit"], "cumulative": ours["cumulative"],
            "cash": ours["cash"], "short": ours["short"], "long": ours["long"],
            "rate": ours["rate"], "roe": ours["roe"], "roce": ours["roce"],
            "ebit_margin": ours["ebit_margin"], "net_margin": ours["net_margin"],
            "ad": ours["ad"], "care": ours["care"], "quality": ours["quality"],
            "capex": ours["capex"],
        })
    rival_series = {}
    for team in results["R2"]["teams"]:
        rival_series[team] = []
        for rd in rounds:
            m = rd["teams"][team]
            rival_series[team].append({
                "id": rd["id"], "revenue": m["revenue"], "profit": m["profit"],
                "cumulative": m["cumulative"], "cash": m["cash"],
            })

    # ---- 沙盘预设（与真实版本/审计候选一致）----
    presets = [
        {"id": "v12", "label": "v1.2 送审候选", "desc": "P80 + M20 + 长贷 +6,800k · 稳前 4 基准",
         "scenario": "base_fi700",
         "dec": {"plant_inv": 80, "mach_inv": 20, "lt_change": 6800, "alloc_p": 53,
                 "price_p_fi": 270, "price_p_us": 390, "price_r_fi": 250, "price_r_us": 370,
                 "ad_p_fi": 300, "ad_p_us": 200, "ad_r_fi": 200, "ad_r_us": 200,
                 "care_p_fi": 150, "care_p_us": 100, "care_r_fi": 100, "care_r_us": 100,
                 "qual_p": 600, "qual_r": 400, "op": 200, "prio_p": "US", "prio_r": "US"}},
        {"id": "p60", "label": "保守 P60", "desc": "P60 + M20 + 长贷 +2,500k · 外部核验备选",
         "scenario": "base_fi700",
         "dec": {"plant_inv": 60, "mach_inv": 20, "lt_change": 2500}},
        {"id": "p130", "label": "激进 P130", "desc": "P130 + M20 + 长贷 +13,800k · 审计否决档",
         "scenario": "base_fi700",
         "dec": {"plant_inv": 130, "mach_inv": 20, "lt_change": 13800}},
        {"id": "pricewar", "label": "价格战", "desc": "美欧价格战情景 + 美欧主动降价",
         "scenario": "race",
         "dec": {"price_p_fi": 250, "price_r_fi": 235, "price_p_us": 350, "price_r_us": 320,
                 "ad_p_fi": 350, "ad_p_us": 250, "ad_r_fi": 250, "ad_r_us": 250}},
        {"id": "usfail", "label": "美国失效", "desc": "仅芬兰市场（尾部压力测试）",
         "scenario": "us_fail", "dec": {}},
        {"id": "headwind", "label": "逆风", "desc": "芬兰走弱 + 美国竞争加剧",
         "scenario": "headwind", "dec": {}},
    ]
    # 把预设的覆盖字典与完整默认值合并（默认 = v1.2）
    base_dec = {
        "price_p_fi": 270.0, "price_p_us": 390.0, "price_r_fi": 250.0, "price_r_us": 370.0,
        "ad_p_fi": 300.0, "ad_p_us": 200.0, "ad_r_fi": 200.0, "ad_r_us": 200.0,
        "care_p_fi": 150.0, "care_p_us": 100.0, "care_r_fi": 100.0, "care_r_us": 100.0,
        "care_r_bulk": 30.0, "price_r_bulk": 320.0, "alloc_p": 53.0, "alloc_r": 47.0,
        "plant_inv": 80.0, "mach_inv": 20.0, "op": 200.0, "qual_p": 600.0, "qual_r": 400.0,
        "lt_change": 6800.0, "prio_p": "US", "prio_r": "US",
    }
    for p in presets:
        merged = dict(base_dec)
        merged.update(p["dec"])
        merged["alloc_r"] = round(100.0 - merged["alloc_p"], 4)
        p["dec"] = merged

    # ---- 平台纯净页读回：与冻结表的模型取整值分开，避免把 4,644 当成平台实见 4,645 ----
    readback_rel = "每日情报/2026-12-24/原始记录_平台操作员_2358_跨市场可见性与R3前景等只读查证.md"
    readback_text = read(CS_ROOT / readback_rel)
    team_match = re.search(r"团队列「末刻奇兵」.*?roundF03_(v[\d.]+).*?派生利润\s*\*\*([\d,]+)\*\*", readback_text)
    personal_match = re.search(r"穆琪个人列.*?roundF03_(v[\d.]+).*?派生利润\s*\*\*([\d,]+)\*\*", readback_text)

    def readback_pair(match, fallback_version, fallback_profit):
        return {
            "version": match.group(1) if match else fallback_version,
            "profit_keur": int(match.group(2).replace(",", "")) if match else fallback_profit,
        }

    data = {
        "meta": {
            "generated_at": datetime.now(TZ).strftime("%Y-%m-%d %H:%M"),
            "data_cutoff": "2026-12-25 00:05",
            "competition": "第 19 届尖烽时刻初赛 · Cesim Firm",
            "market": MARKET,
            "team": TEAM,
            "current_round": "R3",
            "deadline": "2026-12-25 23:00",
            "last_settled": "R2（2026-12-23 23:00）",
            "status_note": "R3 团队列实见 v1.1（利润 4,645）；队长个人列 v1.2（利润 4,596）；v1.2 红队 CONDITIONAL PASS，待委托人正式书面确认与保存；R3 官方 Results 尚未结算。",
            "platform_readback": {
                "source": readback_rel,
                "as_of": "2026-12-24 23:57",
                "team": readback_pair(team_match, "v1.1", 4645),
                "personal": readback_pair(personal_match, "v1.2", 4596),
            },
            "version": "v0.1.0",
        },
        "strategy": {
            "priority": "稳前 4 晋级 + 绝不财务崩溃  >  争第 1",
            "scoring": "初赛最终评分：模拟成绩 70%（正式 R7 累计收益）+ 团队介绍 PDF 30%",
            "levers": ["产能", "定价"],
            "target": "GoGoGo",
            "goals": [
                {"title": "晋级底线", "text": "初赛前 4 晋级；不被单回合名次牵着走"},
                {"title": "财务硬底线", "text": "基准与温和情景零短贷、保留现金安全垫；尾部不现金断裂"},
                {"title": "弹性区", "text": "守住底线后，适度新增低息长贷换 R4 产能期权；不选 P130"},
            ],
        },
        "rounds": rounds,
        "our_series": series,
        "rival_series": rival_series,
        "r2_teams": r2_teams,
        "r3_opening": r3_opening,
        "big_three": {"teams": big_three, "total": big_three_total},
        "versions": versions,
        "lineage_r3": lineage_r3,
        "r2_bridge": r2_bridge,
        "r3_rows43": rows43,
        "model": {
            "constants": {
                k: getattr(M, k) for k in [
                    "FX", "TAX_RATE", "MIN_CASH", "BASE_RATE_R3", "SHORT_PREMIUM", "CASH_YIELD",
                    "PLANT_DEP", "MACH_DEP", "RESEARCH", "ADMIN", "HOLD_UNIT", "RAW_P", "RAW_R",
                    "TR_FI", "TR_US", "WAGE_BASE", "WAGE_MULT_3SHIFT", "DISMISS_RATE", "ATTRITION",
                    "PLANT_CAPEX", "MACH_CAPEX", "AR_DAYS", "AP_DAYS",
                    "FI_MARKET_P_R2", "FI_MARKET_R_R2", "OUR_DEMAND_P_R2", "OUR_DEMAND_R_R2",
                    "SHARE_P_FI_R2", "SHARE_R_FI_R2", "ODDS_P_FI_R2", "ODDS_R_FI_R2",
                    "BETA_P_FI", "BETA_R_FI", "BETA_P_US", "BETA_R_US",
                    "EFF_P_R2", "EFF_R_R2", "EFF_ALPHA", "EFF_SCALE", "EFF_POWER", "R_EFF_RATIO",
                ]
            },
            "state": state,
            "scenario_defs": M.SCENARIOS,
            "scenario_order": ["base_fi700", "page900", "headwind", "severe", "us_fail", "race"],
            "baseline": {
                "decision": dec12,
                "result": {k: base12[k] for k in [
                    "revenue", "variable_cost", "marketing", "misc", "ebitda", "depreciation",
                    "ebit", "int_income", "lt_interest", "st_interest", "pretax", "tax",
                    "profit", "cash_end", "short", "capex", "rate", "eq_ratio", "equity",
                    "assets", "capacity", "prod_p", "prod_r", "sell_p_fi", "sell_p_us",
                    "sell_r_fi", "sell_r_us", "inv_p", "inv_r", "wage", "dismissal",
                    "raw", "transport", "end_inv_val", "holding", "ar", "ap", "lt_end",
                    "prepay", "demand_p_fi", "demand_r_fi", "demand_p_us", "demand_r_us",
                ]},
            },
            "six_scenarios": six,
            "ref_share_sensitivity": parse_ref_share(v12_text),
            "rate_penalty": parse_rate_penalty(v12_text),
            "params": params,
        },
        "routes": routes,
        "competitor_forecast": competitor_forecast,
        "monitoring": monitoring,
        "cross_market": cross_market,
        "presets": presets,
        "sources": sources,
        "glossary": [
            {"term": "A 类 · 实结真值", "def": "官方 Results 导出/平台实见，已结算的数值；页面一切 KPI 默认指 A 类。"},
            {"term": "冻结送审", "def": "军师量化冻结的决策表版本；不等于线上已保存或已获确认。"},
            {"term": "模型情景", "def": "校准近似模型在给定假设下的测算结果；不是平台预测、名次承诺或收益承诺。"},
            {"term": "预测 / 概率区间", "def": "基于对手历史行为的原型判断，只给区间与概率，不做事后改口。"},
            {"term": "校准近似模型", "def": "用 R1/R2 实测参数校准的 R3 单回合模型；未知弹性为显式假设。"},
        ],
    }

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(round_floats(data, 8), ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {OUT_FILE} ({OUT_FILE.stat().st_size:,} bytes)")
    print(f"rounds={len(rounds)} teams={len(r2_teams)} versions={len(versions)} rows43={len(rows43)} sources={len(sources)}")
    print(f"sandbox baseline: profit={base12['profit']:.2f} cash={base12['cash_end']:.2f} short={base12['short']:.2f} rate={base12['rate']:.4f}")


if __name__ == "__main__":
    main()
