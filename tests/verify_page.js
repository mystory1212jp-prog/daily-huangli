// 用實際頁面程式逐日計算，與 lunar_python 產生的 daily-facts 對照；並確認彩券看板與卡片一致。
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

function fakeElement() {
  return new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === "classList") return { add() {}, remove() {}, toggle() {}, contains: () => false };
      if (k === "querySelectorAll") return () => [];
      if (k === "style" || k === "dataset") return {};
      return () => null;
    }
  });
}

function loadPage() {
  const store = { getItem: () => null, setItem() {} };
  const els = {};
  const ctx = {
    console, Date, URL, setTimeout, setInterval() {},
    addEventListener() {}, scrollTo() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: store, sessionStorage: store,
    navigator: { userAgent: "", platform: "", language: "zh" },
    document: {
      getElementById: (id) => (els[id] ||= fakeElement()),
      querySelector: fakeElement, querySelectorAll: () => [],
      createElement: fakeElement, addEventListener() {},
      documentElement: fakeElement(), body: fakeElement()
    },
    fetch: async (u) => ({ ok: true, json: async () => JSON.parse(read(u)) })
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const [, src, code] of read("index.html").matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
    if (src) vm.runInContext(read(src), ctx, { filename: src });
    else if (code.includes("const TIAN_GAN")) {
      vm.runInContext(code + `
        window.__page = { computeAlmanac, computeDay, scanLotteryWindow, getJieQi, flowDayPillars };`,
        ctx, { filename: "index.html" });
    }
  }
  return ctx;
}

(async () => {
  const ctx = loadPage();
  const page = ctx.__page;
  const settings = JSON.parse(read("config/settings.json"));
  const errors = [];
  const eq = (day, what, got, want) => {
    if (got !== want) errors.push(`${day} ${what}: 頁面 ${got} / 精算 ${want}`);
  };
  let count = 0;

  for (let y = settings.dataYears[0]; y <= settings.dataYears[1]; y++) {
    const facts = JSON.parse(read(`data/daily-facts-${y}.json`));
    const cards = {};
    const seen = new Set();
    for (const [key, { fact }] of Object.entries(facts)) {
      const [yy, m, d] = key.split("-").map(Number);
      const date = new Date(yy, m - 1, d, 12);
      const a = page.computeAlmanac(date);
      const flow = page.flowDayPillars(date);
      eq(key, "日柱", a.dayGZ.full, fact.dayGZ);
      eq(key, "月柱", a.monthGZ.full, fact.monthGZ);
      eq(key, "流日年柱", flow.yearGZ.full, fact.yearGZ);
      eq(key, "流日月柱", flow.monthGZ.full, fact.monthGZ);
      eq(key, "建除", a.jianchu, fact.zhiXing);
      eq(key, "值神", a.qinglong.name, fact.tianShen);
      eq(key, "納音", a.nayin, fact.naYin);
      eq(key, "節氣", page.getJieQi(date).name, fact.prevJieQi);
      eq(key, "四絕四離", a.siJueLi?.jieqi, fact.siJueLi?.jieqi);
      const day = await page.computeDay(date);
      for (const p of day.personals) {
        const id = p.person.id;
        (cards[id] ||= {})[key] = p.lottery.tier;
        eq(key, `${id} 分數`, p.score, facts[key].personals[id].score);
        const side = p.aspects.find((x) => x.key === "side").score;
        const want = { jackpot: side >= 80, buy: side >= 55 && side < 80, avoid: side < 55 }[p.lottery.tier];
        eq(key, `${id} 偏財分 ${side} 與${p.lottery.tier}一致`, want, true);
      }
      // 同一件事不可同時出現在宜與忌
      const all = ["yy", "y1", "sp", "j1", "jj"].flatMap((k) => fact.xj[k]);
      eq(key, "宜忌不重複", new Set(all).size, all.length);
      const strings = [];
      JSON.stringify([day.dailyAnalysis, ctx.Daily.yangsheng(fact), day.personals], (k, v) => {
        if (typeof v === "string") strings.push(v);
        return k === "person" || k === "huangji" ? undefined : v;
      });
      const text = strings.join("\n");
      const bad = text.match(/undefined|NaN|null|\[object/);
      eq(key, "畫面文字完整", bad && text.slice(Math.max(0, bad.index - 60), bad.index + 20), null);
      seen.add(JSON.stringify(day.personals.map((p) => [p.summary, p.yi, p.ji])));
      count++;
    }
    const days = Object.keys(facts).length;
    // 同一年內，兩人整段建議完全相同的日子應低於 2%
    eq(y, "建議內容不重複", seen.size / days > 0.98 ? "是" : `${seen.size}／${days}`, "是");
    for (const row of await page.scanLotteryWindow(new Date(y, 0, 1, 12), days)) {
      const board = Object.fromEntries(row.days.map((x) => [x.key, x.tier]));
      for (const key of Object.keys(facts)) eq(key, `${row.id} 看板`, board[key] || "avoid", cards[row.id][key]);
    }
  }

  // 超出資料年份時仍能開啟，只是不顯示分數
  const far = await page.computeDay(new Date(settings.dataYears[1] + 1, 5, 1, 12));
  eq("超出年份", "不給分數", far.personals.every((p) => p.score === null), true);

  // 頭獎日錨點：幫身天干＋三合財局；以及月破必須排除
  const tiers = async (key) => {
    const { personals } = await page.computeDay(new Date(`${key}T12:00:00`));
    return Object.fromEntries(personals.map((p) => [p.person.id, p.lottery.tier]));
  };
  eq("2027-04-27", "先生丙子日", (await tiers("2027-04-27")).p1985, "jackpot");
  eq("2027-08-19", "太太庚午日", (await tiers("2027-08-19")).p1995, "jackpot");
  eq("2027-01-03", "太太壬午日逢月破", (await tiers("2027-01-03")).p1995, "avoid");

  // 六壬、奇門排盤：對照獨立引擎（其盤面已與 app.bazi.hk 核對）
  const { Shushu } = ctx;
  const samples = JSON.parse(read("tests/fixtures/shushu.json"));
  for (const x of samples) {
    const [dayGan, dayZhi] = x.day;
    const at = `${x.day}日${x.hour}時`;
    const lr = Shushu.liuren({ dayGan, dayZhi, hourZhi: x.hour, jieqi: x.jieqi });
    eq(at, "三傳", lr.chuan.join(""), x.chuan);
    eq(at, "天將", lr.chuan.map(lr.general).join(" "), x.jiang);
    const qm = Shushu.qimen({ dayGan, dayZhi, pillar: Shushu.hourPillar(dayGan, x.hour), jieqi: x.jieqi });
    const gongs = [1, 2, 3, 4, 6, 7, 8, 9];
    eq(at, "奇門局", qm.ju, x.ju);
    eq(at, "八門", gongs.map((g) => qm.door[g]).join(""), x.door);
    eq(at, "九星", gongs.map((g) => qm.star[g]).join(""), x.star);
    eq(at, "八神", gongs.map((g) => qm.shen[g]).join(""), x.shen);
    eq(at, "天盤", gongs.map((g) => qm.tian[g].slice().sort().join("")).join(" "), x.tian);
  }
  // 日家奇門：古書一百二十張盤圖，以及圖旁寫明的吉門方位
  const rijia = JSON.parse(read("tests/fixtures/rijia.json"));
  const GONG = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 乾: 6, 兌: 7, 艮: 8, 離: 9 };
  const dayPan = (x) => Shushu.qimenDay({ dayGan: x.day[0], dayZhi: x.day[1], jieqi: x.dun === "陽" ? "冬至" : "夏至" });
  eq("日家", "盤圖張數", rijia.charts.length, 120);
  for (const x of rijia.charts) {
    const q = dayPan(x);
    const at = `日家${x.dun}遁${x.day}`;
    eq(at, "中宮星", q.star[5], x.center);
    if (x.li) eq(at, "離宮星", q.star[9], x.li);
    eq(at, "休門", q.restGong, GONG[x.xiu]);
  }
  for (const x of rijia.captions) eq(`日家${x.dun}遁${x.day}`, `${x.door}門`, dayPan(x).door[GONG[x.gong]], x.door);
  for (const [key, dun] of [["2026-06-20", true], ["2026-06-21", false], ["2026-12-21", false], ["2026-12-22", true]]) {
    const [y, m, d] = key.split("-").map(Number);
    eq(key, "日家陽遁", (await page.computeDay(new Date(y, m - 1, d, 12))).qimen.dunLabel.startsWith("陽"), dun);
  }

  const hourOf = async (key, id) =>
    (await page.computeDay(new Date(`${key}T12:00:00`))).personals.find((p) => p.person.id === id).lottery.hour;
  eq("2027-11-05", "先生三式同吉", (await hourOf("2027-11-05", "p1985")).agree, true);
  eq("2027-02-20", "太太三式同吉", (await hourOf("2027-02-20", "p1995")).agree, true);
  eq("2027-04-27", "先生三式未同吉", (await hourOf("2027-04-27", "p1985")).agree, false);

  console.log(`比對 ${count} 天，錯誤 ${errors.length}`);
  errors.slice(0, 20).forEach((e) => console.log("  ✗", e));
  process.exit(errors.length ? 1 : 0);
})();
