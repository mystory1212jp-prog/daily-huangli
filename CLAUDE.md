# 每日黃曆 — 維護說明

純靜態 PWA，兩位使用者每天用 iPhone 主畫面開啟。推上 `main` 就會由 GitHub Actions 發布到正式站，所以推送前要先得到使用者同意。

## 要改什麼，去哪裡改

| 想調整 | 位置 | 改完要跑 |
|---|---|---|
| 命主、喜用忌神、幸運色、評分權重、彩券門檻、資料年份 | `config/settings.json`（唯一來源） | `make rebuild` |
| 十神／神煞／關係文案、簡繁對照 | `scripts/build_personal_system.py` | `make rebuild` |
| 節氣養生 | `data/jieqi-yangsheng.json` | `make rebuild` |
| 畫面、黃曆推算、彩券加減分 | `index.html` | `make stamp` |
| 日文介面 | `lib/i18n.js` | `make stamp` |

最後一律跑 `make test`。

## 規則

- `lib/huangli-db.js`、`lib/personal-system.js`、`lib/jieqi-yangsheng.js` 與 `data/` 其餘檔案都是產物，勿手改。
- `sw.js` 的 `VERSION` 是內容雜湊；沒更新的話手機會一直用舊版，`make test` 會擋下。
- 看板與個人卡片都必須走 `computeDay()`，不要另寫一套。
- 月柱與流日年柱以立春換年；畫面上方的年干支與生肖以農曆新年換年。兩者在一、二月不同是刻意的。
- 節氣當日整天算新節氣，不看交節時刻。
- `lunar_python` 鎖定版本；升級後要重建並檢視 `data/` 差異。
- 彩券 `jackpotMin` 比對未封頂分數，`buyMin` 比對 0–99 分；目標是頭獎日每人每月約 2 天。
- 超出 `dataYears` 的日期會退回頁面內的簡化評分；剩不到兩年時 `make test` 會提醒。
- 六壬、奇門、皇極為簡化算法，沒有外部基準可對照。
- 倉庫是公開的，勿寫入姓名、信箱、主機位址等資料。

VPS 是另一條選用的部署線，見 `DEPLOY-VPS.md`，不會隨 GitHub 自動更新。
