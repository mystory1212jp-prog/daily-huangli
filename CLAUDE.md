# 每日黃曆 — 維護說明

純靜態 PWA，兩位使用者每天用 iPhone 主畫面開啟。推上 `main` 就會由 GitHub Actions 發布到正式站，所以推送前要先得到使用者同意。

## 要改什麼，去哪裡改

| 想調整 | 位置 | 改完要跑 |
|---|---|---|
| 命主、喜用忌神、運勢權重與等級、彩券門檻、資料年份 | `config/settings.json`（唯一來源） | `make rebuild` |
| 運勢計分規則（總分與各面向） | `scripts/fortune.py` | `make rebuild` |
| 宜忌用事對照、地支關係文案、簡繁對照 | `scripts/build_personal_system.py` | `make rebuild` |
| 十神、神煞、七十二候、五臟、每日行動文案 | `lib/daily.js` | `make stamp` |
| 節氣養生 | `data/jieqi-yangsheng.json` | `make rebuild` |
| 畫面、干支推算、彩券判斷流程 | `index.html` | `make stamp` |
| 六壬、奇門排盤與求財計分 | `lib/shushu.js` | `make stamp` |
| 皇極讖言（值日卦、今年卦、本月卦） | `lib/yijing.js` | `make stamp` |
| 日文介面 | `lib/i18n.js` | `make stamp` |

最後一律跑 `make test`。第一次使用先跑 `make setup`（建立 `.venv`）。

## 規則

- `lib/huangli-db.js`、`lib/personal-system.js`、`lib/jieqi-yangsheng.js` 與 `data/` 其餘檔案都是產物，勿手改。
- `sw.js` 的 `VERSION` 是內容雜湊；沒更新的話手機會一直用舊版，`make test` 會擋下。
- 看板與個人卡片都必須走 `computeDay()`，不要另寫一套。
- 月柱與流日年柱以立春換年；畫面上方的年干支與生肖以農曆新年換年。兩者在一、二月不同是刻意的。
- 節氣當日整天算新節氣，不看交節時刻。
- 宜忌與神煞有兩套獨立來源：`lunar_python`（通書）與 `cnlunar`（協紀辨方書）。兩者相同才標為實心／`*`，相反就照實標示，不要擇一掩蓋。
- 畫面力求精簡：不放書名出處、公式與重複的免責文字，來源只記在程式註解與本檔；頁尾保留一句民俗參考與就醫提醒。
- 運勢不得加入亂數；每個加減分都要有名稱，畫面才能說明來源。古書只給規則，分數大小是本站設定。
- 50 分是本人平常的一天（以 `fortune.refYears` 為基準換算）。偏財分由頭獎日計算換算，不另外計分。
- 健康與節氣養生只引述《素問》與孫真人攝養論，不寫療效；看診不挑日子，神煞文案也不可寫「忌求醫」。
- `lunar_python`、`cnlunar` 鎖定版本；升級後要重建並檢視 `data/` 差異。
- 頭獎日依《淵海子平》論財：日干不幫身、地支無財、月破、四絕四離一律不取，其餘依 `lottery.weights` 計分；`helpStems` 是各人的幫身天干。每人一年約 10 天。
- 兩人都判為身弱，喜用只取印、比（先生火土、太太金水）。使用者已同意採用這套規則。
- 超出 `dataYears` 的日期只顯示干支與頭獎日，不給分數；剩不到兩年時 `make test` 會提醒。
- 六壬、奇門排盤在 `lib/shushu.js`，`tests/fixtures/shushu.json` 是獨立引擎的對照盤面（該引擎已與 app.bazi.hk 核對），改動後必須全數相符。這份只核對六壬與時家奇門。
- 日家奇門（`qimenDay`）與時家是兩套排法，依《古今圖書集成》藝術典卷 713、714；`tests/fixtures/rijia.json` 是書中 120 張盤圖的判讀。陰遁九星逆飛、八門仍順時針，勿改成反排。
- 皇極讖言用《周易》爻辭原文：值年卦、值日爻依《皇極經世》先天六十卦圓圖；個人今年卦、本月卦依《河洛理數》由八字推算。`tests/fixtures/heluo.json` 是書中例題。找不到流日卦的可靠起法，所以沒有個人每日卦，勿自編。
- 值年卦只支援 1984–2043（鼎卦一世）；《河洛理數》的至尊卦與異性純卦例外未實作，兩位命主用不到，遇到會直接報錯。
- 頭獎日由八字決定；六壬、奇門只選當天時辰並標示「三式同吉」（兩者都達 `lottery.shushu.agreeMin`），不改變日期。
- 倉庫是公開的，勿寫入姓名、信箱、主機位址等資料。

VPS 是另一條選用的部署線，見 `DEPLOY-VPS.md`，不會隨 GitHub 自動更新。
