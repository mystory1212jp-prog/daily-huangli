#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""快速檢驗節氣表與兩人八字／日課（供 Docker / CI 使用）。"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    errors: list[str] = []
    ok: list[str] = []

    def check(cond: bool, msg: str) -> None:
        (ok if cond else errors).append(msg)

    settings = json.loads((ROOT / "config" / "settings.json").read_text(encoding="utf-8"))
    db_path = ROOT / "data" / "core-db.json"
    check(db_path.is_file(), f"core-db exists: {db_path}")
    db = json.loads(db_path.read_text(encoding="utf-8"))
    check(db.get("meta", {}).get("jieqiEngine") == "lunar_python", "jieqiEngine=lunar_python")

    liqiu = next(x for x in db["jieqi"]["2026"] if x["n"] == "立秋")
    check(liqiu["m"] == 8 and liqiu["d"] == 7, f"2026 立秋 = {liqiu['m']}-{liqiu['d']} (expect 8-7)")

    try:
        from lunar_python import Solar
    except ImportError:
        errors.append("lunar_python not installed")
        Solar = None  # type: ignore

    if Solar:
        jq = Solar.fromYmd(2026, 8, 7).getLunar().getJieQi()
        check(jq == "立秋", f"lunar_python 2026-08-07 jieqi={jq}")

        def pillars(ymd: str, hour: int):
            y, m, d = map(int, ymd.split("-"))
            ec = Solar.fromYmdHms(y, m, d, hour, 0, 0).getLunar().getEightChar()
            return ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()

        for prof in settings["profiles"]:
            got = pillars(prof["solar"], prof["hour"])
            check(list(got) == prof["expectedBazi"], f"bazi {prof['id']} {''.join(got)}")

    # 建置產物必須與設定一致（防止改了設定卻忘記重建）
    bazi = json.loads((ROOT / "data" / "personal-bazi.json").read_text(encoding="utf-8"))
    for cfg, built in zip(settings["profiles"], bazi["profiles"], strict=True):
        stale = [k for k, v in cfg.items() if k != "expectedBazi" and built.get(k) != v]
        check(not stale, f"{cfg['id']} 設定已重建 {stale or ''}")

    sys.path.insert(0, str(ROOT / "scripts"))
    import fortune
    from build_personal_system import S2T, day_fact, personal_day_payload, to_trad
    from stamp_sw import main as check_stamp

    y0, y1 = settings["dataYears"]
    simplified = {chr(k) for k, v in S2T.items() if chr(k).translate(S2T) != chr(k)} - set("后采谷舍")
    for y in range(y0, y1 + 1):
        path = ROOT / "data" / f"daily-facts-{y}.json"
        check(path.is_file(), f"daily-facts-{y}.json exists")
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        left = sorted(simplified & set(text))
        check(not left, f"{y} 無殘留簡體字 {''.join(left)}")
        # 每月抽一天重算，確認檔案是用目前規則與權重產生
        days = json.loads(text)
        for m in range(1, 13):
            fact = day_fact(y, m, 15)
            want = {p["id"]: personal_day_payload(p, fact) for p in bazi["profiles"]}
            if days[fact["date"]] != {"fact": fact, "personals": want}:
                errors.append(f"{fact['date']} 日課與目前規則不符，請重建")
    # 十神另以 lunar_python 的表核對
    from lunar_python.util import LunarUtil
    wrong = [a + b for a in fortune.STEMS for b in fortune.STEMS
             if to_trad(LunarUtil.SHI_SHEN[a + b]) != fortune.ten_god(a, b)]
    check(not wrong, f"十神與 lunar_python 一致 {wrong or ''}")
    if y1 - date.today().year < 2:
        print(f"WARN 日課資料只到 {y1} 年，請調高 config/settings.json 的 dataYears 後重建")

    sys.argv.append("--check")
    check(check_stamp() == 0, "sw.js VERSION 與內容一致")

    facts_path = ROOT / "data" / "daily-facts-2026.json"
    check(facts_path.is_file(), "daily-facts-2026.json exists")
    if facts_path.is_file():
        facts = json.loads(facts_path.read_text(encoding="utf-8"))
        f07 = facts["2026-08-07"]["fact"]
        check(f07.get("prevJieQi") == "立秋", f"facts 8/7 prevJieQi={f07.get('prevJieQi')}")
        f06 = facts["2026-08-06"]["fact"]
        check(
            f06.get("siJueLi") and f06["siJueLi"].get("jieqi") in ("立秋",),
            f"facts 8/6 四絕日 si={f06.get('siJueLi')}",
        )
        check(f07["hou"] == 0 and facts["2026-08-12"]["fact"]["hou"] == 1, "立秋初候五日後入二候")
        # 《素問・藏氣法時論》：脾病愈在庚辛、加於甲乙；腎病愈在甲乙、加於戊己
        for pid, good, bad in (("p1985", "庚辛", "甲乙"), ("p1995", "甲乙", "戊己")):
            avg = lambda stems: (lambda v: sum(v) / len(v))(
                [x["personals"][pid]["aspects"]["health"][0] for x in facts.values() if x["fact"]["dayGan"] in stems])
            check(avg(good) > 55 > 45 > avg(bad), f"{pid} 健康分：{good}日 {avg(good):.0f}、{bad}日 {avg(bad):.0f}")
        # 兩套來源都收錄的要事，神煞必須互相印證
        for god in ("月破", "天赦", "四相", "驛馬", "劫煞"):
            names = [g for x in facts.values() for g in x["fact"]["jiShen"] + x["fact"]["xiongSha"] if g.rstrip("*") == god]
            check(names and all(g.endswith("*") for g in names), f"神煞{god}兩套來源一致（{len(names)} 天）")

    # 當前節氣函式（與前端 HuangliEngine 相同邏輯）
    def current_jq(y: int, m: int, d: int) -> str:
        arr = db["jieqi"][str(y)]
        cur = "冬至"
        prev = db["jieqi"].get(str(y - 1))
        if prev:
            cur = prev[23]["n"]
        for item in arr:
            if m > item["m"] or (m == item["m"] and d >= item["d"]):
                cur = item["n"]
        return cur

    check(current_jq(2026, 8, 6) == "大暑", "8/6 → 大暑")
    check(current_jq(2026, 8, 7) == "立秋", "8/7 → 立秋")
    check(current_jq(2026, 8, 8) == "立秋", "8/8 → 立秋")

    print(f"OK {len(ok)}")
    for m in ok:
        print("  ✓", m)
    if errors:
        print(f"FAIL {len(errors)}")
        for m in errors:
            print("  ✗", m)
        return 1
    print("ALL PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
