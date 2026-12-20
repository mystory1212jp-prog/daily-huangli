/**
 * 節氣、月建、十神查詢 — 基於 HUANGLI_DB
 * 須在 huangli-db.js 之後載入
 */
(function (global) {
  "use strict";
  const DB = global.HUANGLI_DB;
  if (!DB) {
    console.warn("[analysis-engine] HUANGLI_DB missing");
    return;
  }

  const WX_G = DB.huangli.wuxingGan;

  /** 依預計算節氣表取當前節氣名 */
  function currentJieQiName(y, m, d) {
    const arr = DB.jieqi[String(y)];
    if (!arr) return null;
    let cur = "冬至";
    const prev = DB.jieqi[String(y - 1)];
    if (prev) cur = prev[23].n; // 前一年冬至後
    for (const item of arr) {
      if (m > item.m || (m === item.m && d >= item.d)) cur = item.n;
    }
    return cur;
  }

  function yueJian(jieqiName) {
    return DB.jieqiYuejian[jieqiName] || "寅";
  }

  /** 日主 vs 流日干 → 十神 */
  function shiShen(dayMaster, dayGan) {
    const me = WX_G[dayMaster];
    const other = WX_G[dayGan];
    const meY = "甲丙戊庚壬".includes(dayMaster);
    const oY = "甲丙戊庚壬".includes(dayGan);
    const sameYinYang = meY === oY;
    if (me === other) return sameYinYang ? "比肩" : "劫財";
    // 我生
    const sheng = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
    // 我克
    const ke = { 木: "土", 火: "金", 土: "水", 金: "木", 水: "火" };
    if (sheng[me] === other) return sameYinYang ? "食神" : "傷官";
    if (ke[me] === other) return sameYinYang ? "偏財" : "正財";
    if (ke[other] === me) return sameYinYang ? "七殺" : "正官";
    if (sheng[other] === me) return sameYinYang ? "偏印" : "正印";
    return "比肩";
  }

  global.HuangliEngine = { shiShen, currentJieQiName, yueJian, DB };
})(typeof window !== "undefined" ? window : globalThis);
