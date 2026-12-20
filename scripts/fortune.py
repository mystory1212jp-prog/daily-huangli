#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
兩人每日運勢計分。規則取自古書，加減分的大小是本站設定（config/settings.json 的 fortune）。

- 十神、身弱喜印比、財多身弱、女命以官為夫星：《淵海子平》
- 健康依日干與臟腑的愈、起、持、加：《素問・藏氣法時論》
- 日課等第、月破、四離四絕：《欽定協紀辨方書》卷十

每個因素都留下名稱與分數；沒有亂數。原始分再換算成「相對於本人平常日子」的 0–100 分，50 為平常。
"""
from __future__ import annotations

import bisect
import math
import random

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"
WX5 = "木火土金水"  # 相鄰相生，隔一相剋
WX = dict(zip(STEMS, "木木火火土土金金水水"))
WX_Z = dict(zip(BRANCHES, "水土木木土火火土金金土水"))
# 藏干依本氣、中氣、餘氣排列
HIDDEN = {
    "子": "癸", "丑": "己癸辛", "寅": "甲丙戊", "卯": "乙", "辰": "戊乙癸", "巳": "丙庚戊",
    "午": "丁己", "未": "己丁乙", "申": "庚壬戊", "酉": "辛", "戌": "戊辛丁", "亥": "壬甲",
}
HIDDEN_W = {1: (1.0,), 2: (0.7, 0.3), 3: (0.6, 0.3, 0.1)}
TRINES = {"申子辰": "水", "亥卯未": "木", "寅午戌": "火", "巳酉丑": "金"}
GUIREN = {  # 天乙貴人：甲戊庚牛羊
    "甲": "丑未", "戊": "丑未", "庚": "丑未", "乙": "子申", "己": "子申",
    "丙": "亥酉", "丁": "亥酉", "壬": "卯巳", "癸": "卯巳", "辛": "寅午",
}
WENCHANG = dict(zip(STEMS, "巳午申酉申酉亥子寅卯"))
TAOHUA = {z: t for g, t in (("申子辰", "酉"), ("亥卯未", "子"), ("寅午戌", "卯"), ("巳酉丑", "午")) for z in g}
YIMA = {z: t for g, t in (("申子辰", "寅"), ("亥卯未", "巳"), ("寅午戌", "申"), ("巳酉丑", "亥")) for z in g}


def opposite(z: str) -> str:
    return BRANCHES[(BRANCHES.index(z) + 6) % 12]


def hongluan(year_zhi: str) -> str:
    """卯上起子，逆數至生年支。"""
    return BRANCHES[(3 - BRANCHES.index(year_zhi)) % 12]


def wx_step(a: str, b: str) -> int:
    """b 相對於 a：0 同、1 我生、2 我剋、3 剋我、4 生我。"""
    return (WX5.index(b) - WX5.index(a)) % 5


def ten_god(dm: str, gan: str) -> str:
    same = STEMS.index(dm) % 2 == STEMS.index(gan) % 2
    pair = (("比肩", "劫財"), ("食神", "傷官"), ("偏財", "正財"), ("七殺", "正官"), ("偏印", "正印"))
    return pair[wx_step(WX[dm], WX[gan])][0 if same else 1]


def season(el: str, month_zhi: str) -> str:
    """五行在月令的旺、相、休、囚、死。"""
    return {0: "旺", 1: "相", 4: "休", 3: "囚", 2: "死"}[wx_step(WX_Z[month_zhi], el)]


def day_factors(prof: dict, fact: dict, cfg: dict, relations: list[dict]) -> dict:
    """回傳 {總分／各面向: [(組別, 說明, 分數), …]}。"""
    dm = prof["dayMaster"]
    gan, zhi = fact["dayGan"], fact["dayZhi"]
    mgan, mzhi = fact["monthGZ"]
    w = cfg["weights"]
    natal = {"年": prof["yearZhi"], "月": prof["monthZhi"], "日": prof["dayZhi"], "時": prof["timeZhi"]}

    def fav(el: str) -> int:
        return 1 if el in prof["xiYong"] else -1 if el in prof["jiYong"] else 0

    def power(el: str) -> float:
        return cfg["season"][season(el, mzhi)]

    hidden = list(zip(HIDDEN[zhi], HIDDEN_W[len(HIDDEN[zhi])]))
    star = dict.fromkeys(("比肩", "劫財", "食神", "傷官", "偏財", "正財", "七殺", "正官", "偏印", "正印"), 0.0)
    star[ten_god(dm, gan)] += 0.5 * power(WX[gan])
    for h, share in hidden:
        star[ten_god(dm, h)] += 0.5 * share * power(WX[h])
    support = star["比肩"] + star["劫財"] + star["偏印"] + star["正印"]

    out: dict[str, list] = {k: [] for k in ("total", "career", "wealth", "people", "health")}

    def add(aspect: str, group: str, label: str, pts: float) -> None:
        if abs(pts) >= 0.05:
            out[aspect].append((group, label, round(pts, 2)))

    # ---------- 總分 ----------
    add("total", "干", f"日干{gan}為{ten_god(dm, gan)}", w["stem"] * fav(WX[gan]) * power(WX[gan]))
    add("total", "支", f"日支{zhi}藏{HIDDEN[zhi]}", w["branch"] * sum(fav(WX[h]) * s * power(WX[h]) for h, s in hidden))
    rel_pts = {p: 0.0 for p in natal}
    rel_kind = {p: "" for p in natal}
    for r in relations:
        if r["pillar"] not in natal or r["type"] == "值":
            continue
        pts = cfg["relations"][r["type"]]
        rel_pts[r["pillar"]] += pts
        rel_kind[r["pillar"]] += r["type"]
        add("total", "冲合", f"日支{zhi}{r['type']}{r['pillar']}柱{r['natalZhi']}", pts * cfg["pillars"][r["pillar"]])

    def touch(p: str) -> str:
        return f"日支{zhi}{rel_kind[p]}{p}柱{natal[p]}"

    for trio, el in TRINES.items():
        rest = set(trio) - {zhi}
        if zhi in trio and rest <= set(natal.values()) and fav(el):
            add("total", "局", f"{trio}三合{el}局", w["trine"] * fav(el))
    guiren = zhi in GUIREN[dm] + GUIREN[prof["yearGan"]]
    if guiren:
        add("total", "神煞", "天乙貴人日", w["guiren"])
    if zhi in prof["xunKong"]:
        add("total", "神煞", "日支落本命空亡", w["void"])
    lv = fact["xj"]["lv"]
    add("total", "日課", f"協紀等第「{cfg['levelNames'][lv]}」", cfg["levels"][lv])
    add("total", "日課", f"{fact['tianShenType']}日（{fact['tianShen']}）", w["tianShen"] * (1 if fact["tianShenLuck"] == "吉" else -1))
    po = opposite(mzhi) == zhi
    if po:
        add("total", "日課", "月破日", w["yuePo"])
    if opposite(fact["yearGZ"][1]) == zhi:
        add("total", "日課", "歲破日", w["suiPo"])
    if fact["siJueLi"]:
        add("total", "日課", fact["siJueLi"]["label"], w["siJueLi"])
    add("total", "流月", f"流月{mgan}{mzhi}", w["month"] * (0.4 * fav(WX[mgan]) + 0.6 * fav(WX_Z[mzhi])))

    # ---------- 事業：官、印為主，月柱為事業宮 ----------
    seal = star["正印"] + star["偏印"]
    add("career", "", "印星護身", 14 * seal)
    add("career", "", "正官當值" + ("，有印比可承擔" if support >= 0.25 else "，身弱壓力大"),
        star["正官"] * (12 if support >= 0.25 else -4))
    add("career", "", "七殺" + ("有印化解" if seal >= 0.1 else "無印，壓力直衝"), star["七殺"] * (6 if seal >= 0.1 else -14))
    add("career", "", "傷官心直口快", -8 * star["傷官"])
    add("career", "", "同輩幫手", 6 * (star["比肩"] + star["劫財"]))
    add("career", "", touch("月"), 1.4 * rel_pts["月"])
    if zhi == WENCHANG[dm]:
        add("career", "", "文昌日，利文書考試", 4)
    jc = fact["zhiXing"]
    add("career", "", f"建除{jc}日", {"成": 4, "開": 4, "定": 3, "建": 2, "執": 1, "破": -5, "閉": -4, "危": -1}.get(jc, 0))

    # ---------- 財運：財星要身能任 ----------
    cai = star["正財"] + star["偏財"]
    bear = max(-1.0, min(1.0, (support - 0.3) / 0.25))
    if cai:
        add("wealth", "", "見財且有幫身" if bear > 0 else "財多身弱，難任財", 14 * cai * bear)
    add("wealth", "", "食傷生財", 5 * (star["食神"] + star["傷官"]) * (1 if support >= 0.25 else 0.3))
    add("wealth", "", "劫財分奪", -9 * star["劫財"])
    add("wealth", "", "比肩同心出力", 4 * star["比肩"])
    add("wealth", "", "印星守成", 4 * seal)
    add("wealth", "", touch("年"), 0.6 * rel_pts["年"])
    add("wealth", "", touch("時"), 0.6 * rel_pts["時"])
    add("wealth", "", f"建除{jc}日", {"滿": 3, "成": 4, "收": 4, "開": 3, "定": 1, "破": -6, "閉": -2, "平": 0}.get(jc, 0))
    if fact["tianShen"] == "金匱":
        add("wealth", "", "值金匱，利錢財契約", 3)
    if cai and zhi in prof["xunKong"]:
        add("wealth", "", "財落空亡", -4)

    # ---------- 感情／人際 ----------
    female = prof["gender"] == "female"
    add("people", "", touch("日"), (1.8 if female else 1.2) * rel_pts["日"])
    if female:  # 女命以正官為夫星，日支為夫妻宮
        add("people", "", "正官為夫星當值", 12 * star["正官"])
        add("people", "", "七殺混雜，易有壓力", -8 * star["七殺"])
        add("people", "", "傷官剋官，話易傷人", -12 * star["傷官"])
        add("people", "", "財星生官", 4 * cai)
    else:
        add("people", "", touch("年"), 0.8 * rel_pts["年"])
        add("people", "", touch("月"), 0.6 * rel_pts["月"])
        add("people", "", "比肩同氣", 8 * star["比肩"])
        add("people", "", "劫財相爭", -5 * star["劫財"])
        add("people", "", "傷官直言", -9 * star["傷官"])
        add("people", "", "七殺對峙", -7 * star["七殺"])
        add("people", "", "正官守禮", 5 * star["正官"])
    add("people", "", "食神溫和", 7 * star["食神"])
    add("people", "", "正印得長輩助", 5 * star["正印"])
    add("people", "", "偏印孤僻", -3 * star["偏印"])
    if guiren:
        add("people", "", "天乙貴人", 5)
    if zhi in (TAOHUA[prof["yearZhi"]], TAOHUA[prof["dayZhi"]]):
        add("people", "", "桃花日，人緣活絡", 4)
    if zhi == hongluan(prof["yearZhi"]):
        add("people", "", "紅鸞日", 4)
    if zhi == opposite(hongluan(prof["yearZhi"])):
        add("people", "", "天喜日", 4)
    if fact["tianShen"] in ("朱雀", "天刑"):
        add("people", "", f"值{fact['tianShen']}，防口舌", -3)

    # ---------- 健康：藏氣法時論 ----------
    zang = dict(zip(WX5, "肝心脾肺腎"))[WX[dm]]
    phase = {1: ("愈", 7), 0: ("起", 5), 4: ("持", 1), 3: ("加", -9), 2: ("", 0)}
    p_day, p_mon = phase[wx_step(WX[dm], WX[gan])], phase[wx_step(WX[dm], WX_Z[mzhi])]
    if p_day[0]:
        add("health", "", f"{zang}病「{p_day[0]}」在{gan}日", p_day[1])
    if p_mon[0]:
        add("health", "", f"時令{WX_Z[mzhi]}，{zang}氣{'受剋' if p_mon[0] == '加' else '得養'}", 0.4 * p_mon[1])
    add("health", "", touch("日"), 0.7 * min(0, rel_pts["日"]))
    branch_wx = wx_step(WX[dm], WX_Z[zhi])
    add("health", "", f"日支{zhi}" + {0: "為根", 4: "生身", 3: "剋身", 1: "洩身", 2: "耗身"}[branch_wx],
        {0: 4, 4: 4, 3: -4, 1: -1, 2: -1.5}[branch_wx])
    if po:
        add("health", "", "月破日宜養", -3)
    if fact["siJueLi"]:
        add("health", "", f"{fact['siJueLi']['label']}，節氣轉換", -4)
    return out


def relation_groups(rows: list) -> dict:
    g: dict[str, float] = {}
    for group, _, pts in rows:
        g[group] = g.get(group, 0.0) + pts
    return g


class Scale:
    """把原始分換成相對於本人平常日子的分數，並提供名次與穩定度。"""

    def __init__(self, days: list[dict], cfg: dict):
        self.stats = {}
        for aspect in days[0]:
            raw = [sum(p for _, _, p in d[aspect]) for d in days]
            mean = sum(raw) / len(raw)
            sd = math.sqrt(sum((x - mean) ** 2 for x in raw) / len(raw))
            self.stats[aspect] = (mean, sd)
        self.sorted_total = sorted(round(sum(p for _, _, p in d["total"]), 2) for d in days)
        # 穩定度：各組權重隨機乘 0.5–2 倍，看高於或低於平常的結論是否不變
        groups = [relation_groups(d["total"]) for d in days]
        names = sorted({k for g in groups for k in g})
        gmean = {k: sum(g.get(k, 0) for g in groups) / len(groups) for k in names}
        rng = random.Random(20261220)  # 固定種子，重建結果不變
        self.draws = [{k: 2 ** rng.uniform(-1, 1) for k in names} for _ in range(cfg["stabilityDraws"])]
        self.gmean = gmean

    def score(self, aspect: str, rows: list) -> int:
        mean, sd = self.stats[aspect]
        z = (sum(p for _, _, p in rows) - mean) / sd
        return round(50 + 45 * math.tanh(0.45 * z))

    def rank(self, rows: list) -> int:
        """比本人百分之幾的日子好。"""
        return round(100 * bisect.bisect_left(self.sorted_total, round(sum(p for _, _, p in rows), 2)) / len(self.sorted_total))

    def stable(self, rows: list) -> int:
        g = relation_groups(rows)
        dev = {k: g.get(k, 0) - m for k, m in self.gmean.items()}
        up = sum(sum(v * d[k] for k, v in dev.items()) > 0 for d in self.draws)
        return round(100 * max(up, len(self.draws) - up) / len(self.draws))


def top_rows(rows: list, n: int) -> list:
    rows = sorted(rows, key=lambda r: -abs(r[2]))[:n]
    return [[label, pts] for _, label, pts in rows]


def level_of(score: int, cfg: dict) -> str:
    return next(name for name, low in cfg["scoreLevels"] if score >= low)
