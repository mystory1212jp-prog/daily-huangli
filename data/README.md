# 黃曆／奇門／六壬／個人運勢 開源知識庫

## 體積

| 檔案 | 約略大小 |
|------|----------|
| `core-db.json` | ~55 KB |
| `lib/huangli-db.js` | ~55 KB |
| `mapping-db.json` | ~5 KB |
| `personal-bazi.json` | ~2 KB |
| `daily-facts-2024..2031.json` | 各 ~1 MB |
| `lib/personal-system.js` | ~8 KB |
| **合計** | **~9 MB**（遠低於 500 MB 上限） |

## 計算與文案

### 計算（`scripts/build_personal_system.py`、`scripts/fortune.py`）

- 干支、節氣、通書宜忌與神煞：`lunar_python`
- 協紀辨方書宜忌與等第：`cnlunar`，作為第二套獨立來源；兩套都有的神煞加 `*`
- `xj`：`lv` 為等第 0–3；`yy` 同宜、`y1` 一書宜、`sp` 說法相反、`j1` 一書忌、`jj` 同忌
- `hou`：七十二候的第幾候（0–2）
- `personals`：總分、等級、名次 `rank`、穩定度 `stable`、加減分明細 `why`、各面向分數與理由

輸出：`daily-facts-YYYY.json`、`personal-bazi.json`。沒有亂數，同樣設定重建結果相同。

### 文案（`lib/daily.js`）

把上面的結果寫成白話，不另外計分。

## 節氣養生庫

| 檔案 | 說明 |
|------|------|
| `jieqi-yangsheng.json` | 二十四節氣養生全文（zh-Hant + 預留 ja） |
| `lib/jieqi-yangsheng.js` | 嵌入同源資料 + `JieqiYangsheng` 引擎 |

依 `HUANGLI_DB.jieqi`／`HuangliEngine.currentJieQiName` 判定當前節氣與「今日交節」。

## 重建

```bash
make setup     # 第一次使用
make rebuild   # 命主、權重、彩券門檻、年份都在 config/settings.json
```

## 授權說明

表內為傳統曆法／術數**事實與通用口訣結構**（不可著作權的知識），演算法移植自開源黃曆／奇門／六壬／`lunar_python` 通行做法，供學習與民俗參考。
