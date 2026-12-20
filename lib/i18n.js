/**
 * 輕量 i18n（無外部套件）
 * 使用：I18N.t('key') / I18N.setLang('ja') / data-i18n / data-i18n-aria / data-i18n-html
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "huangli-lang";

  const ZH = {
    langToggle: "日本語",
    langToggleTitle: "切換為日本語",
    docTitle: "每日黃曆",
    appTitle: "每日黃曆",
    seal: "曆",
    today: "今日",
    prevDay: "前一天",
    nextDay: "後一天",
    installTitle: "加到 iPhone 主畫面",
    installBody:
      "，之後可像 App 一樣點開查詢（離線也能用）：",
    installStep1: "1. 點 Safari 底部",
    installShare: "分享",
    installStep1b: "（方框＋向上箭頭）",
    installStep2: "2. 往下滑選",
    installAdd: "加入主畫面",
    installStep2b: "→ 加入",
    gotIt: "知道了",
    neverShow: "不再顯示",
    zodiac: "生肖",
    constellation: "星座",
    jieqi: "節氣",
    siTipDefault: "忌開張、嫁娶、動土、遠行；宜守成、靜養",
    dailyAnalysis: "每日分析",
    dailyAnalysisAria: "每日分析與今日行動",
    todayActions: "今日行動",
    jysTitlePrefix: "節氣養生",
    jysToday: "今日交節",
    jysEmpty: "養生資料未載入",
    jysEmptyTerm: "暫無此節氣養生資料",
    jysFocus: "養生重點",
    jysDiet: "飲食建議",
    jysRoutine: "作息／起居",
    jysEmotion: "情志注意",
    richenTitle: "日辰要覽",
    richenHint: "神煞 · 六壬 · 奇門",
    labelWuxing: "五行",
    labelNayin: "納音",
    labelChongsha: "冲煞",
    labelJianchu: "建除",
    labelQinglong: "值神",
    labelJishen: "吉神",
    labelXiongshen: "凶神",
    liurenTitle: "大六壬日課",
    lrChu: "初傳",
    lrZhong: "中傳",
    lrMo: "末傳",
    qimenTitle: "日家奇門",
    qmDun: "用遁",
    qmYang: "陽遁（冬至後）",
    qmYin: "陰遁（夏至後）",
    qmLucky: "吉門方位（開／休／生）",
    qmBest: "吉門又逢吉星",
    yijiTitle: "今日宜忌",
    yi: "宜",
    ji: "忌",
    pengzuTitle: "彭祖百忌",
    personalTitle: "個人運勢",
    personalAria: "個人運勢列表",
    footer: "民俗參考，不保證中獎；身體不適請就醫",
    // chips / personal
    gender: "性別",
    male: "男",
    female: "女",
    pillars: "四柱",
    born: "出生",
    lunar: "農曆",
    dayMaster: "日主",
    shiShen: "流日十神",
    xiu28: "二十八宿",
    huangjiTitle: "皇極讖言",
    guaDay: "今日卦",
    guaMonth: "本月卦",
    guaYear: "今年",
    guaWorldYear: "今年值卦",
    doTitle: "● 適合做",
    dontTitle: "● 不適合做",
    noteTitle: "● 今日注意",
    tijiLabel: "趨吉避凶",
    weekdayFmt: "星期{d}",
    weekdays: ["日", "一", "二", "三", "四", "五", "六"],
    solarFmt: "{y}年{m}月{d}日",
    tomorrowJieqi: "明日節氣",
    siJue: "四絕日",
    siLi: "四離日",
    todayJieqi: "今日{name}",
    jieqiAfter: "{name} · {n}日後{next}",
    chong: "冲",
    sha: "煞",
    // analysis step titles
    // common
    lotteryTopTitle: "樂透／頭獎日",
    lotteryUpcoming: "未來 21 日可買",
    lotteryNoneSoon: "這 21 天內沒有頭獎疊加日",
    lotteryTodayBuy: "今日可買",
    lotteryTodayNo: "今日不宜",
    none: "無",
    yijiSplit: "說法不一：",
    yijiLegend: "深色＝兩套曆書一致",
    jysMore: "{name}養生通則",
    backdrop: "大環境",
    daYun: "大運",
    flowYear: "流年",
    flowMonth: "流月",
    whyTitle: "這個分數怎麼來的",
    whyNote: "50 分＝你平常的一天",
    noFacts: "這一天沒有運勢資料；請連上網路再試",
    lotteryTodayJackpot: "今日拚頭獎",
  };

  const JA = {
    langToggle: "繁體中文",
    langToggleTitle: "繁体中国語に切り替え",
    docTitle: "毎日黄暦",
    appTitle: "毎日黄暦",
    seal: "暦",
    today: "今日",
    prevDay: "前日",
    nextDay: "翌日",
    installTitle: "iPhoneのホーム画面に追加",
    installBody: "。アプリのように開き、オフラインでも使えます：",
    installStep1: "1. Safari下部の",
    installShare: "共有",
    installStep1b: "（四角と上矢印）をタップ",
    installStep2: "2. 下にスクロールして",
    installAdd: "ホーム画面に追加",
    installStep2b: "→ 追加",
    gotIt: "了解",
    neverShow: "今後表示しない",
    zodiac: "十二支",
    constellation: "星座",
    jieqi: "節気",
    siTipDefault: "開業・婚姻・着工・遠出を控え、静養を",
    dailyAnalysis: "毎日の分析",
    dailyAnalysisAria: "毎日の分析と今日の行動",
    todayActions: "今日の行動",
    jysTitlePrefix: "節気養生",
    jysToday: "今日は交節",
    jysEmpty: "養生データ未読込",
    jysEmptyTerm: "この節気の養生データがありません",
    jysFocus: "養生の要点",
    jysDiet: "食事のすすめ",
    jysRoutine: "起居・生活リズム",
    jysEmotion: "情志（こころ）の注意",
    richenTitle: "日辰要覧",
    richenHint: "神煞 · 六壬 · 奇門",
    labelWuxing: "五行",
    labelNayin: "納音",
    labelChongsha: "冲煞",
    labelJianchu: "建除",
    labelQinglong: "値神",
    labelJishen: "吉神",
    labelXiongshen: "凶神",
    liurenTitle: "大六壬 日課",
    lrChu: "初伝",
    lrZhong: "中伝",
    lrMo: "末伝",
    qimenTitle: "日家奇門",
    qmDun: "用遁",
    qmYang: "陽遁（冬至後）",
    qmYin: "陰遁（夏至後）",
    qmLucky: "吉門の方位（開／休／生）",
    qmBest: "吉門と吉星が重なる方位",
    yijiTitle: "今日の宜忌",
    yi: "宜",
    ji: "忌",
    pengzuTitle: "彭祖百忌",
    personalTitle: "個人の運勢",
    personalAria: "個人運勢リスト",
    footer: "民俗の参考です。当選は保証しません。体調不良は受診を",
    gender: "性別",
    male: "男",
    female: "女",
    pillars: "四柱",
    born: "出生",
    lunar: "旧暦",
    dayMaster: "日主",
    shiShen: "流日の十神",
    xiu28: "二十八宿",
    huangjiTitle: "皇極の易占",
    guaDay: "今日の卦",
    guaMonth: "今月の卦",
    guaYear: "今年",
    guaWorldYear: "今年の値卦",
    doTitle: "● 向いていること",
    dontTitle: "● 控えたいこと",
    noteTitle: "● 今日の注意",
    tijiLabel: "開運のヒント",
    weekdayFmt: "{d}曜日",
    weekdays: ["日", "月", "火", "水", "木", "金", "土"],
    solarFmt: "{y}年{m}月{d}日",
    tomorrowJieqi: "明日の節気",
    siJue: "四絶日",
    siLi: "四離日",
    todayJieqi: "今日は{name}",
    jieqiAfter: "{name} · {n}日後に{next}",
    chong: "冲",
    sha: "煞",
    lotteryTopTitle: "宝くじ／頭賞日",
    lotteryUpcoming: "今後21日の購入日",
    lotteryNoneSoon: "21日以内に頭賞重ね日なし",
    lotteryTodayBuy: "購入可",
    lotteryTodayNo: "控えめ",
    none: "なし",
    yijiSplit: "見解が分かれる：",
    yijiLegend: "濃い札＝両書が一致",
    jysMore: "{name}の養生",
    backdrop: "大きな流れ",
    daYun: "大運",
    flowYear: "流年",
    flowMonth: "流月",
    whyTitle: "点数の内訳",
    whyNote: "50点＝普段の一日",
    noFacts: "この日のデータがありません。接続して再度お試しください",
    lotteryTodayJackpot: "頭賞向き",
  };

  /** 彭祖白話日文 */
  const PENGZU_ADVICE_JA = {
    甲: "預金の取り崩しや大きな支出を控える", 乙: "植え替えを控える", 丙: "かまど・ガス設備の修理を控える", 丁: "散髪を控える",
    戊: "不動産の契約を控える", 己: "契約や書類を破棄しない", 庚: "織物・縫い物を控える", 辛: "味噌や漬物を仕込まない",
    壬: "水路をいじらず、水漏れに注意", 癸: "訴訟をしない",
    子: "占いを繰り返さない", 丑: "就任や成人の儀式を控える", 寅: "祭祀を控える", 卯: "井戸掘り・掘削を控える",
    辰: "昔のことで泣かない", 巳: "遠出を控え、貴重品をしまう", 午: "屋根の修理を控える", 未: "新しい薬を勝手に試さない（常用薬は続ける）",
    申: "ベッドを動かさない", 酉: "宴会や深酒を控える", 戌: "犬肉を食べない", 亥: "婚礼を控える"
  };

  const dicts = { "zh-Hant": ZH, ja: JA };

  const I18N = {
    lang: "zh-Hant",
    dicts,
    pengzuAdviceJa: PENGZU_ADVICE_JA,
    listeners: [],

    t(key, params) {
      const d = dicts[this.lang] || ZH;
      let s = d[key];
      if (s == null) s = ZH[key];
      if (s == null) return key;
      if (params && typeof s === "string") {
        s = s.replace(/\{(\w+)\}/g, (_, k) =>
          params[k] != null ? String(params[k]) : ""
        );
      }
      return s;
    },

    weekday(i) {
      const arr = (dicts[this.lang] || ZH).weekdays || ZH.weekdays;
      return arr[i] || ZH.weekdays[i];
    },

    formatSolar(y, m, d) {
      return this.t("solarFmt", { y, m, d });
    },

    isJa() {
      return this.lang === "ja";
    },

    getLang() {
      return this.lang;
    },

    setLang(lang, opts) {
      const next = lang === "ja" ? "ja" : "zh-Hant";
      if (this.lang === next && !(opts && opts.force)) return;
      this.lang = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
      document.documentElement.lang = next === "ja" ? "ja" : "zh-Hant";
      this.applyDom();
      this.listeners.forEach((fn) => {
        try {
          fn(next);
        } catch (e) {
          console.warn(e);
        }
      });
    },

    onChange(fn) {
      if (typeof fn === "function") this.listeners.push(fn);
    },

    loadSaved() {
      let saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch (e) {}
      if (saved === "ja" || saved === "zh-Hant") this.lang = saved;
      document.documentElement.lang = this.lang === "ja" ? "ja" : "zh-Hant";
    },

    applyDom() {
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (!key) return;
        const val = this.t(key);
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          el.placeholder = val;
        } else {
          el.textContent = val;
        }
      });
      document.querySelectorAll("[data-i18n-html]").forEach((el) => {
        const key = el.getAttribute("data-i18n-html");
        if (key) el.innerHTML = this.t(key);
      });
      document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        const key = el.getAttribute("data-i18n-aria");
        if (key) el.setAttribute("aria-label", this.t(key));
      });
      document.querySelectorAll("[data-i18n-title]").forEach((el) => {
        const key = el.getAttribute("data-i18n-title");
        if (key) el.setAttribute("title", this.t(key));
      });
      const title = this.t("docTitle");
      if (title && typeof document !== "undefined") document.title = title;
      // 切換按鈕顯示「另一種語言」
      if (typeof document !== "undefined" && typeof document.getElementById === "function") {
        const btn = document.getElementById("langToggle");
        if (btn) {
          btn.textContent = this.t("langToggle");
          btn.setAttribute("title", this.t("langToggleTitle"));
          btn.setAttribute("aria-label", this.t("langToggleTitle"));
        }
      }
    },

    /** 節氣養生引擎用 locale 代碼 */
    jieqiLocale() {
      return this.lang === "ja" ? "ja" : "zh-Hant";
    },
  };

  I18N.loadSaved();
  global.I18N = I18N;
})(typeof window !== "undefined" ? window : globalThis);
