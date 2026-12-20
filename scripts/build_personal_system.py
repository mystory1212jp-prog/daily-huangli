#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
日課與兩人運勢的建置。

- lunar_python：干支、節氣、通書宜忌與神煞
- cnlunar：依《欽定協紀辨方書》的宜忌與等第，作為第二套獨立來源
- fortune.py：兩人計分規則

輸出：
  data/mapping-db.json
  data/personal-bazi.json
  data/daily-facts-YYYY.json  (按年拆分)
  lib/personal-system.js      (命主設定與對照表，供前端)
"""
from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from functools import lru_cache
from pathlib import Path

import cnlunar
import fortune
from lunar_python import Solar

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
LIB = ROOT / "lib"
SETTINGS = json.loads((ROOT / "config" / "settings.json").read_text(encoding="utf-8"))
FORTUNE = SETTINGS["fortune"]
DATA.mkdir(exist_ok=True)
LIB.mkdir(exist_ok=True)

# 八節（四絕四離相關）
BA_JIE = {"立春", "立夏", "立秋", "立冬", "春分", "夏至", "秋分", "冬至"}
SI_JUE = {"立春", "立夏", "立秋", "立冬"}
SI_LI = {"春分", "夏至", "秋分", "冬至"}

# 傳統地支刑衝合害（確定性邏輯寫死）
CHONG = {
    "子": "午", "午": "子", "丑": "未", "未": "丑",
    "寅": "申", "申": "寅", "卯": "酉", "酉": "卯",
    "辰": "戌", "戌": "辰", "巳": "亥", "亥": "巳",
}
LIUHE = {
    "子": "丑", "丑": "子", "寅": "亥", "亥": "寅",
    "卯": "戌", "戌": "卯", "辰": "酉", "酉": "辰",
    "巳": "申", "申": "巳", "午": "未", "未": "午",
}
LIUHAI = {
    "子": "未", "未": "子", "丑": "午", "午": "丑",
    "寅": "巳", "巳": "寅", "卯": "辰", "辰": "卯",
    "申": "亥", "亥": "申", "酉": "戌", "戌": "酉",
}
# 三刑：寅巳申、丑戌未、子卯、辰午酉亥自刑簡化
SANXING_GROUPS = [
    {"寅", "巳", "申"},
    {"丑", "戌", "未"},
    {"子", "卯"},
]
ZIXING = {"辰", "午", "酉", "亥"}


# lunar_python 多為簡體，前端繁體 UI 需對齊（單字表）
S2T = str.maketrans({
    "执": "執", "满": "滿", "开": "開", "闭": "閉",
    "黄": "黃", "龙": "龍", "贵": "貴", "禄": "祿", "库": "庫",
    "马": "馬", "鸣": "鳴", "对": "對", "时": "時", "败": "敗",
    "丧": "喪", "门": "門", "岁": "歲", "斋": "齋",
    "启": "啟", "钻": "鑽", "彻": "徹", "扫": "掃", "舍": "捨",
    "粪": "糞", "厕": "廁", "阳": "陽", "阴": "陰", "杀": "殺",
    "灾": "災", "恶": "惡", "剑": "劍", "锋": "鋒",
    "为": "為", "与": "與", "无": "無", "东": "東",
    "宠": "寵", "帅": "帥", "进": "進", "产": "產", "纳": "納",
    "财": "財", "词": "詞", "讼": "訟", "远": "遠", "动": "動",
    "盖": "蓋", "竖": "豎", "种": "種", "养": "養", "礼": "禮",
    "仪": "儀", "订": "訂", "会": "會", "亲": "親", "医": "醫",
    "疗": "療", "坏": "壞", "涂": "塗", "货": "貨", "酝": "醞",
    "酿": "釀", "经": "經", "络": "絡", "猎": "獵", "渔": "漁",
    "结": "結", "补": "補", "断": "斷", "蚁": "蟻", "筑": "築",
    "硙": "磑", "绘": "繪", "齐": "齊", "采": "採", "习": "習",
    "艺": "藝", "坟": "墳", "谢": "謝", "诸": "諸", "机": "機",
    "械": "械", "车": "車", "复": "復", "虚": "虛", "飞": "飛",
    "驿": "驛", "华": "華", "红": "紅", "鸾": "鸞", "陈": "陳",
    "惊": "驚", "蛰": "蟄", "谷": "穀", "处": "處", "种": "種",
    "匮": "匱", "敛": "殮", "伤": "傷", "偏": "偏", "正": "正",
    "印": "印", "比": "比", "劫": "劫", "食": "食", "神": "神",
    "官": "官", "杀": "殺", "肩": "肩", "财": "財",
})


FIXUPS = {
    "納採": "納采", "掃捨": "掃舍", "理發": "理髮", "天後": "天后", "餘事勿取": "餘事勿取",
    "馀事勿取": "餘事勿取",
}

# 傳統黃曆用語補齊（宜忌、神煞、彭祖百忌、納音）
S2T.update(str.maketrans(
    "剃头疮鸟将丑见临树离户饰垣墙学专风厌参寿帐击废穷圣头提难挂匾摇仓愿贼娄张归宝问卜祸寝尝织买户田并游两涧炉杨药气续毕死浆养网轸阵庙桥颠针钗钏长问错佣霹雳火余灯冈颠发绝酱触闭护后继强敌饮",
    "剃頭瘡鳥將丑見臨樹離戶飾垣牆學專風厭參壽帳擊廢窮聖頭提難掛匾搖倉願賊婁張歸寶問卜禍寢嘗織買戶田並遊兩澗爐楊藥氣續畢死漿養網軫陣廟橋顛針釵釧長問錯傭霹靂火餘燈岡顛發絕醬觸閉護後繼強敵飲"))
S2T.update(str.maketrans("单蜡带还乡肠鸡猪纯", "單蠟帶還鄉腸雞豬純"))


def to_trad(s: str) -> str:
    if not s:
        return s
    # 多字詞先替換
    multi = {
        "鸣吠对": "鳴吠對", "大时": "大時", "大败": "大敗",
        "开市": "開市", "出火": "出火", "入宅": "入宅", "移徙": "移徙",
        "斋醮": "齋醮", "启钻": "啟攢", "破土": "破土",
        "整手足甲": "整手足甲", "安床": "安床", "沐浴": "沐浴",
        "入殓": "入殮", "移柩": "移柩", "嫁娶": "嫁娶",
        "作灶": "作灶", "安门": "安門", "伐木": "伐木",
        "黄道": "黃道", "黑道": "黑道", "天乙贵人": "天乙貴人",
        "月德合": "月德合", "天德合": "天德合",
        "金匮": "金匱", "玉堂": "玉堂", "明堂": "明堂",
        "天牢": "天牢", "玄武": "玄武", "白虎": "白虎",
        "朱雀": "朱雀", "勾陈": "勾陳", "青龙": "青龍",
        "天刑": "天刑", "司命": "司命", "咸池": "咸池",
        "小耗": "小耗", "大耗": "大耗", "月害": "月害",
        "月空": "月空", "金堂": "金堂", "解神": "解神",
        "驿马": "驛馬", "华盖": "華蓋", "文昌": "文昌",
        "羊刃": "羊刃", "飞刃": "飛刃", "灾煞": "災煞",
        "劫煞": "劫煞", "岁破": "歲破", "月破": "月破",
        "天火": "天火", "五虚": "五虛", "血忌": "血忌",
        "重日": "重日", "复日": "復日", "阴德": "陰德",
        "三合": "三合", "天喜": "天喜", "红鸾": "紅鸞",
        "天德": "天德", "月德": "月德",
        "立春": "立春", "雨水": "雨水", "惊蛰": "驚蟄",
        "春分": "春分", "清明": "清明", "谷雨": "穀雨",
        "立夏": "立夏", "小满": "小滿", "芒种": "芒種",
        "夏至": "夏至", "小暑": "小暑", "大暑": "大暑",
        "立秋": "立秋", "处暑": "處暑", "白露": "白露",
        "秋分": "秋分", "寒露": "寒露", "霜降": "霜降",
        "立冬": "立冬", "小雪": "小雪", "大雪": "大雪",
        "冬至": "冬至", "小寒": "小寒", "大寒": "大寒",
        "祭祀": "祭祀", "祈福": "祈福", "解除": "解除",
        "出行": "出行", "求嗣": "求嗣", "开光": "開光",
        "塑绘": "塑繪", "齐醮": "齊醮", "订盟": "訂盟",
        "纳采": "納采", "冠笄": "冠笄", "裁衣": "裁衣",
        "会亲友": "會親友", "进人口": "進人口", "纳财": "納財",
        "捕捉": "捕捉", "畋猎": "畋獵", "习艺": "習藝",
        "经络": "經絡", "酝酿": "醞釀", "开仓": "開倉",
        "出货财": "出貨財", "安机械": "安機械", "造车器": "造車器",
        "经络": "經絡", "竖柱上梁": "豎柱上梁",
        "平治道涂": "平治道塗", "修造": "修造", "动土": "動土",
        "上梁": "上梁", "安葬": "安葬", "修坟": "修墳",
        "立碑": "立碑", "谢土": "謝土", "斋醮": "齋醮",
        "词讼": "詞訟", "远行": "遠行", "诸事不宜": "諸事不宜",
    }
    out = s
    for a, b in multi.items():
        out = out.replace(a, b)
    out = out.translate(S2T)
    # 單字表無法判斷語境的詞，最後校正
    for a, b in FIXUPS.items():
        out = out.replace(a, b)
    return out


def trad_list(xs) -> list:
    return [to_trad(x) if isinstance(x, str) else x for x in (xs or [])]


SANHE_GROUPS = [{"申", "子", "辰"}, {"亥", "卯", "未"}, {"寅", "午", "戌"}, {"巳", "酉", "丑"}]
SANHUI_GROUPS = [{"寅", "卯", "辰"}, {"巳", "午", "未"}, {"申", "酉", "戌"}, {"亥", "子", "丑"}]


def zhi_relations(my_zhi: str, day_zhi: str) -> list[dict]:
    """本命一支與流日支的關係。"""
    rels = []

    def add(kind: str, detail: str) -> None:
        rels.append({"type": kind, "detail": detail})

    def same_group(groups) -> bool:
        return my_zhi != day_zhi and any(my_zhi in g and day_zhi in g for g in groups)

    if my_zhi == day_zhi:
        add("值", f"日支同本命{my_zhi}")
    if CHONG.get(my_zhi) == day_zhi:
        add("冲", f"{my_zhi}冲{day_zhi}")
    if LIUHE.get(my_zhi) == day_zhi:
        add("合", f"{my_zhi}合{day_zhi}")
    if LIUHAI.get(my_zhi) == day_zhi:
        add("害", f"{my_zhi}害{day_zhi}")
    if same_group(SANHE_GROUPS):
        add("三合", f"{my_zhi}與{day_zhi}三合")
    if same_group(SANXING_GROUPS):
        add("刑", f"{my_zhi}與{day_zhi}相刑")
    if my_zhi in ZIXING and my_zhi == day_zhi:
        add("自刑", f"{my_zhi}自刑")
    # 僅兩支同方、未成全局，力量弱；已有其他關係時不重複計
    if not rels and same_group(SANHUI_GROUPS):
        add("三會", f"{my_zhi}與{day_zhi}三會")
    return rels


def build_mapping_db() -> dict:
    """地支關係與六神的白話對照。"""
    return {
        "meta": {
            "name": "personal-mapping-db",
            "version": "3.0.0",
        },
        "relationPair": {
            "子午": "水火不容，情緒起伏大，行程易突變；大事緩一天。",
            "丑未": "庫沖庫，開銷易放大，少追根究底硬辯。",
            "寅申": "驛馬相冲，奔波車關，六親緣淡；少開快車。",
            "卯酉": "桃花冲，心神不定，人緣好但易變。",
            "辰戌": "庫沖庫，不服輸、投資宜緩，少將錯就錯。",
            "巳亥": "口才好也易禍從口出，訊息先過目再送。",
            "子未": "天地害，貌合神離，易換跑道；合作先寫清楚。",
            "丑午": "耐性差、易動氣，貌合神離時先停一停。",
            "寅巳": "驛馬害，是非多、人情薄，少欠人情債。",
            "卯辰": "身邊人易扯後腿，手足少助；關鍵事自己核對。",
            "申亥": "驛馬害，見面易吵、不見又念；給彼此空間。",
            "酉戌": "同類相嫉，合作需白紙黑字。",
            "子丑": "能共事但慢熱，把一件事做完再開下一件。",
            "寅亥": "想法多，選一件落地，勿計劃一堆。",
            "卯戌": "熱情助人，防前熱後冷。",
            "辰酉": "講義氣、契約較順，適合對帳簽字。",
            "巳申": "善變機靈，定錨再動，少臨時改口。",
            "午未": "有收成象，宜守成結案，勿再加碼冒險。",
            "申子": "水局半合，智慮多、善變，冷眼旁觀後再決定。",
            "子辰": "水局半合，謀略流動，防臨時變卦。",
            "申辰": "水局半合，庫與生地互動，財事宜緩不急。",
            "亥卯": "木局半合，構想多，選一件做完。",
            "卯未": "木局半合，心地軟，計劃勿貪多。",
            "亥未": "木局半合，幻想多，先做最小可行。",
            "寅午": "火局半合，急性子行動派，見好就收。",
            "午戌": "火局半合，前熱後冷，決策留冷卻時間。",
            "寅戌": "火局半合，有衝勁，防過勞。",
            "巳酉": "金局半合，決斷力強，言詞修飾、勿傷人。",
            "酉丑": "金局半合，講義氣，契約宜清楚。",
            "巳丑": "金局半合，有肅殺氣，少硬碰。",
            "寅卯": "東方木會，事易發動，身弱得助、身旺宜收。",
            "寅辰": "東方木會，有執行力，先排優先級。",
            "巳午": "南方火會，節奏加快，防口舌與過熱。",
            "巳未": "南方火會，忙中留白。",
            "申酉": "西方金會，決斷與收斂，適合收尾。",
            "申戌": "西方金會，肅殺決斷，少意氣。",
            "亥子": "北方水會，謀略與流動，防漂不定。",
            "亥丑": "北方水會，智慮深，落地一件即可。",
            "丑戌": "丑戌未三刑，內心急躁易執拗，先深呼吸再回覆。",
            "未戌": "丑戌未三刑，鑽牛角尖時把事先寫下來。",
            "子卯": "子卯無禮之刑，言詞易衝，溝通放柔。",
        },
        "liuShenByGan": {
            "甲": {"name": "青龍", "wx": "木", "dir": "東", "luck": "吉", "hint": "百事較順，宜主動推進、求財見貴"},
            "乙": {"name": "青龍", "wx": "木", "dir": "東", "luck": "吉", "hint": "百事較順，宜主動推進、求財見貴"},
            "丙": {"name": "朱雀", "wx": "火", "dir": "南", "luck": "中", "hint": "文書口舌，訊息先過目再送"},
            "丁": {"name": "朱雀", "wx": "火", "dir": "南", "luck": "中", "hint": "文書口舌，訊息先過目再送"},
            "戊": {"name": "勾陳", "wx": "土", "dir": "中", "luck": "凶", "hint": "田土糾纏、進度偏慢，清一件積壓"},
            "己": {"name": "螣蛇", "wx": "土", "dir": "中", "luck": "中", "hint": "虛驚怪異，合約防圈套，少疑神疑鬼"},
            "庚": {"name": "白虎", "wx": "金", "dir": "西", "luck": "凶", "hint": "驚厄口舌，避爭鬥血光，操作宜穩"},
            "辛": {"name": "白虎", "wx": "金", "dir": "西", "luck": "凶", "hint": "驚厄口舌，避爭鬥血光，操作宜穩"},
            "壬": {"name": "玄武", "wx": "水", "dir": "北", "luck": "凶", "hint": "暗昧失財，防詐騙、檢查權限與備份"},
            "癸": {"name": "玄武", "wx": "水", "dir": "北", "luck": "凶", "hint": "暗昧失財，防詐騙、檢查權限與備份"},
        },
    }


def compute_bazi(solar_ymd: str, hour: int, minute: int = 0) -> dict:
    y, m, d = map(int, solar_ymd.split("-"))
    s = Solar.fromYmdHms(y, m, d, hour, minute, 0)
    l = s.getLunar()
    ec = l.getEightChar()
    return {
        "solar": solar_ymd,
        "hour": hour,
        "year": ec.getYear(),
        "month": ec.getMonth(),
        "day": ec.getDay(),
        "time": ec.getTime(),
        "dayMaster": ec.getDayGan(),
        "dayZhi": ec.getDayZhi(),
        "dayMasterWx": fortune.WX[ec.getDayGan()],
        "yearGan": ec.getYearGan(),
        "yearZhi": ec.getYearZhi(),
        "monthGan": ec.getMonthGan(),
        "monthZhi": ec.getMonthZhi(),
        "timeGan": ec.getTimeGan(),
        "timeZhi": ec.getTimeZhi(),
        "dayNaYin": ec.getDayNaYin(),
        "xunKong": ec.getDayXunKong(),
        "taiYuan": ec.getTaiYuan(),
        "mingGong": ec.getMingGong(),
    }


def da_yun(cfg: dict) -> list[dict]:
    """大運：每步十年，陽男陰女順行、陰男陽女逆行。"""
    y, m, d = map(int, cfg["solar"].split("-"))
    yun = Solar.fromYmdHms(y, m, d, cfg["hour"], 0, 0).getLunar().getEightChar().getYun(1 if cfg["gender"] == "male" else 0)
    return [{"from": x.getStartYear(), "to": x.getEndYear(), "gz": x.getGanZhi()} for x in yun.getDaYun()[1:9]]


# 生活用事 → (面向, 通書用語, 協紀用語)。兩套來源各自判斷，再比較是否一致。
TOPICS = {
    "祭拜祖先": ("", "祭祀", "祭祀"),
    "祈福許願": ("", "祈福", "祈福"),
    "結婚登記": ("", "嫁娶", "嫁娶"),
    "提親訂婚": ("", "納采 訂盟", "納采 結婚姻"),
    "聚餐會友": ("people", "會親友", "宴會"),
    "出門遠行": ("health", "出行", "出行"),
    "搬家入宅": ("total", "移徙 入宅", "搬移 入宅"),
    "安床換床": ("health", "安床", "安床"),
    "開張開市": ("wealth", "開市", "開市 開張"),
    "簽約交易": ("wealth", "交易 立券", "立券交易 立券"),
    "收款存錢": ("wealth", "納財", "納財"),
    "大筆付款": ("wealth", "開倉 出貨財", "開倉"),
    "裝修動土": ("total", "動土 修造", "修造"),
    "大掃除": ("", "掃舍", "掃舍宇"),
    "上任面試": ("career", "赴任", "上官 赴任"),
    "入學拜師": ("career", "入學 習藝", "入學"),
    "看診療養": ("health", "求醫 治病", "求醫療病"),
    "剪髮修容": ("", "理髮", "剃頭 整容"),
    "種花植栽": ("", "栽種", "栽種"),
    "裁衣添裝": ("", "裁衣", "裁制"),
    "接寵物回家": ("", "納畜", "納畜"),
    "清理舊物": ("", "解除", "解除"),
    "安葬修墳": ("", "安葬 修墳", "安葬"),
}


def verdict(words: str, yi: set, ji: set, all_bad: bool) -> int:
    """1 宜、-1 忌、0 未提；同一來源內宜忌並見視為未定。"""
    names = set(words.split())
    good, bad = bool(names & yi), bool(names & ji) or all_bad
    return 0 if good and bad and not all_bad else -1 if bad else 1 if good else 0


def cross_check(tongshu: tuple[list, list], xieji: tuple[list, list]) -> dict:
    """比對兩套宜忌：yy 同宜、jj 同忌、sp 說法相反、y1／j1 只有一書提到。"""
    (ty, tj), (xy, xj) = [tuple(map(set, pair)) for pair in (tongshu, xieji)]
    out: dict[str, list] = {"yy": [], "y1": [], "sp": [], "j1": [], "jj": []}
    for name, (_, tw, xw) in TOPICS.items():
        a = verdict(tw, ty, tj, "諸事不宜" in tj)
        b = verdict(xw, xy, xj, "諸事不宜" in xj)
        if a or b:
            key = "sp" if a * b < 0 else "yy" if a + b == 2 else "jj" if a + b == -2 else "y1" if a + b > 0 else "j1"
            out[key].append(name)
    return out


def build_personal_bazi() -> dict:
    """命主設定唯一來源：config/settings.json；四柱由 lunar_python 精算。"""
    profiles = []
    for cfg in SETTINGS["profiles"]:
        prof = compute_bazi(cfg["solar"], cfg["hour"])
        got = [prof["year"], prof["month"], prof["day"], prof["time"]]
        if got != cfg["expectedBazi"]:
            raise SystemExit(f"{cfg['id']} 四柱不符：{got} != {cfg['expectedBazi']}")
        prof.update({k: v for k, v in cfg.items() if k != "expectedBazi"})
        prof["daYun"] = da_yun(cfg)
        profiles.append(prof)
    return {"profiles": profiles, "source": "lunar_python EightChar"}


LEVEL_INDEX = {"从宜不从忌": 0, "从宜亦从忌": 1, "从忌不从宜": 2, "诸事皆忌": 3}


def god_list(names: list, xieji: set) -> list:
    """神煞名稱；兩套來源都有的排前面並加 *。"""
    rows = [g for g in trad_list(names) if g != "無"]
    return [g + "*" for g in rows if g in xieji] + [g for g in rows if g not in xieji]


def day_fact(y: int, m: int, d: int) -> dict:
    s = Solar.fromYmd(y, m, d)
    l = s.getLunar()
    prev_jq = l.getPrevJieQi()
    next_jq = l.getNextJieQi()
    today_jq = l.getJieQi()  # 交節當日會回傳節氣名

    # 當前所在節氣：交節當日全日歸新節（交節時刻常在午後／晚間）
    if today_jq:
        prev_name = today_jq
        # 下一節：從明日起算的 next
        tmr = date(y, m, d) + timedelta(days=1)
        n2 = Solar.fromYmd(tmr.year, tmr.month, tmr.day).getLunar().getNextJieQi()
        next_name = n2.getName() if n2 else (next_jq.getName() if next_jq else "")
    elif next_jq and next_jq.getSolar().getYear() == y and next_jq.getSolar().getMonth() == m and next_jq.getSolar().getDay() == d:
        # 少數情況 getJieQi 空但 next 落在今天
        prev_name = next_jq.getName()
        tmr = date(y, m, d) + timedelta(days=1)
        n2 = Solar.fromYmd(tmr.year, tmr.month, tmr.day).getLunar().getNextJieQi()
        next_name = n2.getName() if n2 else ""
    else:
        prev_name = prev_jq.getName() if prev_jq else ""
        next_name = next_jq.getName() if next_jq else ""

    # 四絕四離：八節「前一日」（今天的 next 在明天）
    tomorrow = date(y, m, d) + timedelta(days=1)
    si = None
    nq = next_jq
    if nq:
        ns = nq.getSolar()
        if ns.getYear() == tomorrow.year and ns.getMonth() == tomorrow.month and ns.getDay() == tomorrow.day:
            nn = nq.getName()
            if nn in SI_JUE:
                si = {"type": "jue", "label": "四絕日", "jieqi": nn}
            elif nn in SI_LI:
                si = {"type": "li", "label": "四離日", "jieqi": nn}

    si_out = None
    if si:
        si_out = {
            "type": si["type"],
            "label": to_trad(si["label"]),
            "jieqi": to_trad(si["jieqi"]),
        }

    x = cnlunar.Lunar(datetime(y, m, d, 12), godType="8char")
    yi = [w for w in trad_list(l.getDayYi()) if w != "無"]
    ji = [w for w in trad_list(l.getDayJi()) if w != "無"]
    xieji = trad_list(sorted(x.goodThing)), trad_list(sorted(x.badThing))
    xieji_gods = {to_trad(g) for g in x.goodGodName + x.badGodName}
    jie = l.getPrevJieQi(True)  # 依日計，交節當日即算新節
    hou = min(2, (date(y, m, d) - date(*map(int, jie.getSolar().toYmd().split("-")))).days // 5)

    return {
        "date": f"{y:04d}-{m:02d}-{d:02d}",
        "yearGZ": to_trad(l.getYearInGanZhiByLiChun()),
        "monthGZ": to_trad(l.getMonthInGanZhi()),
        "dayGZ": to_trad(l.getDayInGanZhi()),
        "dayGan": to_trad(l.getDayGan()),
        "dayZhi": to_trad(l.getDayZhi()),
        "zhiXing": to_trad(l.getZhiXing()),  # 建除
        "tianShen": to_trad(l.getDayTianShen()),
        "tianShenType": to_trad(l.getDayTianShenType()),
        "tianShenLuck": to_trad(l.getDayTianShenLuck()),
        "xiu": to_trad(l.getXiu()),
        "xiuLuck": to_trad(l.getXiuLuck()),
        "yi": yi,
        "ji": ji,
        "jiShen": god_list(l.getDayJiShen(), xieji_gods),
        "xiongSha": god_list(l.getDayXiongSha(), xieji_gods),
        "chong": to_trad(l.getDayChong()),
        "chongShengXiao": to_trad(l.getDayChongShengXiao()),
        "sha": to_trad(l.getDaySha()),
        "naYin": to_trad(l.getDayNaYin()),
        "pengZuGan": to_trad(l.getPengZuGan()),
        "pengZuZhi": to_trad(l.getPengZuZhi()),
        "posXi": to_trad(l.getDayPositionXiDesc()),
        "posFu": to_trad(l.getDayPositionFuDesc()),
        "posCai": to_trad(l.getDayPositionCaiDesc()),
        "prevJieQi": to_trad(prev_name),
        "nextJieQi": to_trad(next_name),
        "siJueLi": si_out,
        "hou": hou,
        "xj": {"lv": LEVEL_INDEX[x.thingLevelName], **cross_check((yi, ji), xieji)},
    }


def natal_relations(profile: dict, day_zhi: str) -> list[dict]:
    """流日支與本命四柱的關係，影響大的排前面。"""
    pillars = {"年": profile["yearZhi"], "月": profile["monthZhi"], "日": profile["dayZhi"], "時": profile["timeZhi"]}
    rels = [
        {**r, "detail": to_trad(r["detail"]), "pillar": name, "natalZhi": z}
        for name, z in pillars.items() for r in zhi_relations(z, day_zhi)
    ]
    weight = lambda r: abs(FORTUNE["relations"].get(r["type"], 0)) * FORTUNE["pillars"][r["pillar"]]
    return sorted(rels, key=lambda r: -weight(r))


_scales: dict[str, fortune.Scale] = {}


def factors(profile: dict, fact: dict) -> tuple[dict, list]:
    rels = natal_relations(profile, fact["dayZhi"])
    return fortune.day_factors(profile, fact, FORTUNE, rels), rels


def scale_of(profile: dict) -> fortune.Scale:
    """基準期固定用 refYears，日後延長 dataYears 不會改變既有分數。"""
    if profile["id"] not in _scales:
        y0, y1 = FORTUNE["refYears"]
        span = (date(y1, 12, 31) - date(y0, 1, 1)).days + 1
        days = (date(y0, 1, 1) + timedelta(days=i) for i in range(span))
        _scales[profile["id"]] = fortune.Scale(
            [factors(profile, cached_fact(d.year, d.month, d.day))[0] for d in days], FORTUNE)
    return _scales[profile["id"]]


@lru_cache(maxsize=None)
def cached_fact(y: int, m: int, d: int) -> dict:
    return day_fact(y, m, d)


def personal_day_payload(profile: dict, fact: dict) -> dict:
    rows, rels = factors(profile, fact)
    scale = scale_of(profile)
    dm = profile["dayMaster"]
    score = scale.score("total", rows["total"])
    return {
        "score": score,
        "level": fortune.level_of(score, FORTUNE),
        "rank": scale.rank(rows["total"]),
        "stable": scale.stable(rows["total"]),
        "shiShen": fortune.ten_god(dm, fact["dayGan"]),
        "zhiShen": fortune.ten_god(dm, fortune.HIDDEN[fact["dayZhi"]][0]),
        "relations": rels,
        "why": fortune.top_rows(rows["total"], 6),
        "aspects": {k: [scale.score(k, rows[k]), fortune.top_rows(rows[k], 3)] for k in rows if k != "total"},
    }


def build_daily_years(start_year: int, end_year: int, profiles: list) -> dict:
    """逐年輸出，控制單檔大小。"""
    sizes = {}
    for y in range(start_year, end_year + 1):
        days = {}
        d0 = date(y, 1, 1)
        d1 = date(y, 12, 31)
        cur = d0
        while cur <= d1:
            fact = cached_fact(cur.year, cur.month, cur.day)
            personals = {p["id"]: personal_day_payload(p, fact) for p in profiles}
            days[fact["date"]] = {"fact": fact, "personals": personals}
            cur += timedelta(days=1)
        path = DATA / f"daily-facts-{y}.json"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(days, f, ensure_ascii=False, separators=(",", ":"))
        sizes[path.name] = path.stat().st_size
        print(f"  wrote {path.name} {sizes[path.name]/1024:.1f} KB, days={len(days)}")
    return sizes


def write_personal_system_js(mapping: dict, bazi: dict) -> None:
    payload = {
        "mapping": mapping,
        "bazi": bazi,
        "dailyFactsYears": list(range(SETTINGS["dataYears"][0], SETTINGS["dataYears"][1] + 1)),
        "topics": {name: aspect for name, (aspect, _, _) in TOPICS.items()},
        "lottery": SETTINGS["lottery"],
    }
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    (LIB / "personal-system.js").write_text(
        "/* Auto-generated by scripts/build_personal_system.py */\n"
        f"window.PERSONAL_SYSTEM = {text};\n", encoding="utf-8")


def main():
    print("Building mapping DB...")
    mapping = build_mapping_db()
    with open(DATA / "mapping-db.json", "w", encoding="utf-8") as f:
        json.dump(mapping, f, ensure_ascii=False, indent=2)

    print("Building personal bazi via lunar_python...")
    bazi = build_personal_bazi()
    with open(DATA / "personal-bazi.json", "w", encoding="utf-8") as f:
        json.dump(bazi, f, ensure_ascii=False, indent=2)
    print(json.dumps(bazi["profiles"], ensure_ascii=False, indent=2)[:800])

    y0, y1 = SETTINGS["dataYears"]
    print(f"Building daily facts {y0}-{y1} (deterministic)...")
    sizes = build_daily_years(y0, y1, bazi["profiles"])

    print("Writing personal-system.js ...")
    write_personal_system_js(mapping, bazi)

    total = sum(p.stat().st_size for p in DATA.glob("**/*") if p.is_file())
    total += sum(p.stat().st_size for p in LIB.glob("**/*") if p.is_file())
    report = {
        "total_bytes": total,
        "total_MB": round(total / 1024 / 1024, 3),
        "under_500MB": total < 500 * 1024 * 1024,
        "daily_files": sizes,
        "profiles": [p["id"] + " " + p["year"] + " " + p["month"] + " " + p["day"] + " " + p["time"] for p in bazi["profiles"]],
    }
    with open(DATA / "PERSONAL_BUILD_REPORT.json", "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print("DONE")


if __name__ == "__main__":
    main()
