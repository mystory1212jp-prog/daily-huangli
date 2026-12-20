# 每日黃曆

傳統風格每日黃曆網頁 App：國曆／農曆、宜忌、干支，以及兩位個人專屬運勢。

可安裝到 iPhone 主畫面（PWA），離線也能查。

## 線上使用

**網站：** https://mystory1212jp-prog.github.io/daily-huangli/

**倉庫：** https://github.com/mystory1212jp-prog/daily-huangli

### 加到 iPhone 主畫面

1. 用 **Safari** 開啟上方網站  
2. 點 **分享** → **加入主畫面** → 加入  
3. 之後從桌面圖示開啟即可（第一次連網後可離線使用）

詳見 [IPHONE安裝說明.md](./IPHONE安裝說明.md)

## 本機預覽

### 方式 A：Docker（建議開發用）

線上 GitHub Pages **不依賴** Docker；Docker 只隔離本機開發與資料重建。詳見 [DOCKER.md](./DOCKER.md)。

```bash
make docker-build    # 首次
make docker-up       # http://localhost:8765
make docker-test     # 節氣／八字／運勢檢驗
make docker-rebuild-all   # 重建 data/ + lib/
make docker-down
```

### 方式 B：直接本機（與以前相同）

```bash
python3 -m http.server 8765
# 開啟 http://localhost:8765
```

## 功能

- 國曆／農曆（約 1900–2100）
- 年月日干支、生肖、建除宜忌
- 五行、納音、冲煞、方位、彭祖百忌
- 日家奇門（依《古今圖書集成》）、六壬日課
- **個人運勢**（1985.08.28 辰時、1995.11.08 寅時）
  - 計算：依《淵海子平》《素問》規則計分，每個加減分都列出來源，沒有亂數
  - 宜忌：通書（`lunar_python`）與《協紀辨方書》（`cnlunar`）兩套對照，不一致時照實標示
  - 結構化 `llmPayload` 可直接餵 Batch LLM
- 開源天時資料庫（`data/` + `lib/`）
- 每日分析與行動方案
- **節氣養生提醒**（二十四節氣：重點／飲食／起居／情志／本草參考；交節日標「今日交節」；中日雙語）
- **日文介面切換**（右上角；`localStorage` 記憶；`lib/i18n.js`）
- PWA 離線快取（今年與明年日課自動預載；資料涵蓋 2024–2031）

## 資料庫重建

```bash
# Docker（建議）
make docker-rebuild-all

# 或本機 Python
pip3 install -r requirements.txt
make rebuild   # 依 config/settings.json 重建全部資料並更新 sw.js 版號
make test      # 曆法、設定、頁面計算逐日對照
```

體積約 **7 MB**，遠低於 500 MB。

## 上傳 GitHub Pages

### 建議：背後 Docker 運營、正面用法不變

推上 `main` 後由 **GitHub Actions + Docker** 檢驗並發布靜態站；訪客仍開同一網址，無需 Docker。

1. **Settings → Pages → Source** 選 **GitHub Actions**（只需設一次）  
2. 之後：

```bash
git add -A && git commit -m "..." && git push origin main
```

- 工作流：`.github/workflows/docker-pages.yml`  
- 詳細： [DOCKER.md](./DOCKER.md)

### 舊方式（僅 branch 部署）

若 Pages 仍設成 “Deploy from a branch / main”，推送靜態檔也會上線，但不會走 Docker 建置管線。

## 說明

宜忌與運勢依民俗算法與開源曆法套件簡化，**僅供趣味參考**，不宜作為正式擇日或重大決策依據。
