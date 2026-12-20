/**
 * 大六壬與奇門遁甲排盤（純函式，頁面與測試共用）。
 * 六壬：月將加時、九宗門取三傳。時家奇門：拆補定局、轉盤法。
 * 日家奇門：《古今圖書集成》藝術典卷七一三（陽遁）、七一四（陰遁），與時家是兩套排法。
 * 節氣由呼叫端傳入；求財規則在 wealthHour()，加減分在 config/settings.json。
 */
(function (root) {
  const GAN = [..."甲乙丙丁戊己庚辛壬癸"];
  const ZHI = [..."子丑寅卯辰巳午未申酉戌亥"];
  const WX_GAN = { 甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };
  const WX_ZHI = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };
  const SHENG = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
  const KE = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };
  const mod = (n, m) => ((n % m) + m) % m;
  const zi = (z) => ZHI.indexOf(z);
  const zhiAt = (i) => ZHI[mod(i, 12)];
  const yangGan = (g) => GAN.indexOf(g) % 2 === 0;
  const yangZhi = (z) => zi(z) % 2 === 0;

  function jiaZi(gan, zhi) {
    for (let i = 0; i < 60; i++) if (GAN[i % 10] === gan && ZHI[i % 12] === zhi) return i;
    throw new Error(`干支不合：${gan}${zhi}`);
  }
  function xunKong(gan, zhi) {
    const head = Math.floor(jiaZi(gan, zhi) / 10) * 10;
    return [zhiAt(head + 10), zhiAt(head + 11)];
  }
  function hourPillar(dayGan, hourZhi) {
    const i = zi(hourZhi);
    return { gan: GAN[((GAN.indexOf(dayGan) % 5) * 2 + i) % 10], zhi: hourZhi };
  }
  /** 六親：以日干為我 */
  function liuQin(gan, zhi) {
    const me = WX_GAN[gan], it = WX_ZHI[zhi];
    if (it === me) return "兄弟";
    if (SHENG[it] === me) return "父母";
    if (SHENG[me] === it) return "子孫";
    return KE[it] === me ? "官鬼" : "妻財";
  }

  /* ===== 大六壬 ===== */
  const JIEQI = ["冬至", "小寒", "大寒", "立春", "雨水", "驚蟄", "春分", "清明", "穀雨", "立夏", "小滿", "芒種",
    "夏至", "小暑", "大暑", "立秋", "處暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪"];
  const YUE_JIANG = { 子: "神后", 丑: "大吉", 寅: "功曹", 卯: "太沖", 辰: "天罡", 巳: "太乙", 午: "勝光", 未: "小吉", 申: "傳送", 酉: "從魁", 戌: "河魁", 亥: "登明" };
  const JI_GONG = { 甲: "寅", 乙: "辰", 丙: "巳", 丁: "未", 戊: "巳", 己: "未", 庚: "申", 辛: "戌", 壬: "亥", 癸: "丑" };
  // 晝貴、夜貴
  const GUI_REN = { 甲: "丑未", 戊: "丑未", 庚: "丑未", 乙: "子申", 己: "子申", 丙: "亥酉", 丁: "亥酉", 壬: "巳卯", 癸: "巳卯", 辛: "午寅" };
  const TIAN_JIANG = ["貴人", "螣蛇", "朱雀", "六合", "勾陳", "青龍", "天空", "白虎", "太常", "玄武", "太陰", "天后"];
  const XING = { 子: "卯", 卯: "子", 寅: "巳", 巳: "申", 申: "寅", 丑: "戌", 戌: "未", 未: "丑", 辰: "辰", 午: "午", 酉: "酉", 亥: "亥" };
  const GAN_HE = { 甲: "己", 己: "甲", 乙: "庚", 庚: "乙", 丙: "辛", 辛: "丙", 丁: "壬", 壬: "丁", 戊: "癸", 癸: "戊" };
  const YI_MA = { 寅: "申", 午: "申", 戌: "申", 申: "寅", 子: "寅", 辰: "寅", 巳: "亥", 酉: "亥", 丑: "亥", 亥: "巳", 卯: "巳", 未: "巳" };

  function liuren({ dayGan, dayZhi, hourZhi, jieqi }) {
    const term = JIEQI.indexOf(jieqi);
    if (term < 0) throw new Error(`未知節氣：${jieqi}`);
    const zhongqi = term - (term % 2); // 月將以中氣換
    const jiang = zhiAt(11 - (zhongqi - 4) / 2);
    const offset = mod(zi(jiang) - zi(hourZhi), 12);
    const over = (z) => zhiAt(zi(z) + offset);   // 地盤 z 上的天盤神
    const under = (z) => zhiAt(zi(z) - offset);  // 天盤 z 所臨地盤

    const a = over(JI_GONG[dayGan]), b = over(a), c = over(dayZhi), d = over(c);
    const ke = [
      { upper: a, lower: dayGan }, { upper: b, lower: a },
      { upper: c, lower: dayZhi }, { upper: d, lower: c }
    ];

    const isDay = "卯辰巳午未申".includes(hourZhi);
    const gui = GUI_REN[dayGan][isDay ? 0 : 1];
    const guiGong = under(gui);
    const shun = "亥子丑寅卯辰".includes(guiGong);
    const general = (z) => TIAN_JIANG[mod(shun ? zi(under(z)) - zi(guiGong) : zi(guiGong) - zi(under(z)), 12)];

    const { chuan, method } = sanChuan(dayGan, dayZhi, offset, ke, over, under);
    return {
      yueJiang: jiang, yueJiangName: YUE_JIANG[jiang], zhongqi: JIEQI[zhongqi], hourZhi,
      ke, chuan, method, isDay, gui, shun, general, over,
      jiGong: JI_GONG[dayGan], kong: xunKong(dayGan, dayZhi)
    };
  }

  /** 九宗門：伏吟／返吟 → 賊剋 → 比用／知一 → 涉害 → 八專 → 遙剋 → 別責 → 昴星 */
  function sanChuan(dayGan, dayZhi, offset, ke, over, under) {
    const yang = yangGan(dayGan);
    const ganUp = ke[0].upper, zhiUp = ke[2].upper;
    const chain = (z) => [z, over(z), over(over(z))];
    const wxOf = (x) => WX_ZHI[x] || WX_GAN[x];
    const pick = (zei) => {
      const seen = new Set();
      return ke.map((k, n) => ({ up: k.upper, low: k.lower, n }))
        .filter(({ up, low }) => (zei ? KE[wxOf(low)] === WX_ZHI[up] : KE[WX_ZHI[up]] === wxOf(low)))
        .filter(({ up }) => !seen.has(up) && seen.add(up));
    };
    const harm = (z, dir, len) => {
      let n = 0;
      for (let s = 1; s <= len; s++) if (KE[WX_ZHI[zhiAt(zi(z) + dir * s)]] === WX_ZHI[z]) n++;
      return n;
    };
    const meng = (z) => ("寅申巳亥".includes(under(z)) ? 0 : "子午卯酉".includes(under(z)) ? 1 : 2);

    function byClash() {
      const zei = pick(true);
      const pool = zei.length ? zei : pick(false);
      if (!pool.length) return null;
      if (pool.length === 1) return { z: pool[0].up, method: zei.length ? "重審（下賊上）" : "元首（上剋下）" };
      const kin = pool.filter((x) => yangZhi(x.up) === yang);
      if (kin.length === 1) return { z: kin[0].up, method: zei.length ? "比用" : "知一" };
      // 涉害：各家深淺計法不一，此處順行受剋少者為深，再比孟仲季
      const target = yang ? ganUp : zhiUp;
      const key = (x) => [harm(x.up, 1, 12 - offset), meng(x.up), -harm(x.up, -1, offset), x.up === target ? 0 : 1, x.n];
      const best = (kin.length ? kin : pool).slice().sort((p, q) => {
        const kp = key(p), kq = key(q);
        const i = kp.findIndex((v, j) => v !== kq[j]);
        return i < 0 ? 0 : kp[i] - kq[i];
      })[0];
      return { z: best.up, method: "涉害" };
    }

    const hit = byClash();
    if (offset === 0) {
      const chu = hit ? hit.z : yang ? ganUp : zhiUp;
      let zhong = XING[chu];
      if (zhong === chu) zhong = chu === ganUp ? zhiUp : ganUp;
      let mo = XING[zhong];
      if (mo === zhong || mo === chu) mo = zhiAt(zi(zhong) + 6);
      return { chuan: [chu, zhong, mo], method: "伏吟" };
    }
    if (offset === 6) {
      return { chuan: hit ? chain(hit.z) : [YI_MA[dayZhi], zhiUp, ganUp], method: "返吟" };
    }
    if (hit) return { chuan: chain(hit.z), method: hit.method };
    if (JI_GONG[dayGan] === dayZhi) {
      const chu = yang ? zhiAt(zi(ganUp) + 2) : zhiAt(zi(ke[3].upper) - 2);
      return { chuan: [chu, ganUp, ganUp], method: "八專" };
    }
    const ups = [...new Set(ke.map((k) => k.upper))];
    const me = WX_GAN[dayGan];
    const attack = ups.filter((z) => KE[WX_ZHI[z]] === me);
    const pool = attack.length ? attack : ups.filter((z) => KE[me] === WX_ZHI[z]);
    if (pool.length) {
      return { chuan: chain(pool.find((z) => yangZhi(z) === yang) || pool[0]), method: "遙剋" };
    }
    if (ups.length <= 3) {
      const chu = yang ? over(JI_GONG[GAN_HE[dayGan]]) : zhiAt(zi(dayZhi) + 4);
      return { chuan: [chu, ganUp, ganUp], method: "別責" };
    }
    return { chuan: yang ? [over("酉"), zhiUp, ganUp] : [under("酉"), ganUp, zhiUp], method: "昴星" };
  }

  /* ===== 時家奇門：宮位一律用洛書數 1–9，中五寄坤二 ===== */
  const JU = {
    冬至: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6], 立春: [8, 5, 2], 雨水: [9, 6, 3], 驚蟄: [1, 7, 4],
    春分: [3, 9, 6], 清明: [4, 1, 7], 穀雨: [5, 2, 8], 立夏: [4, 1, 7], 小滿: [5, 2, 8], 芒種: [6, 3, 9],
    夏至: [9, 3, 6], 小暑: [8, 2, 5], 大暑: [7, 1, 4], 立秋: [2, 5, 8], 處暑: [1, 4, 7], 白露: [9, 3, 6],
    秋分: [7, 1, 4], 寒露: [6, 9, 3], 霜降: [5, 8, 2], 立冬: [6, 9, 3], 小雪: [5, 8, 2], 大雪: [4, 7, 1]
  };
  const YI_QI = [..."戊己庚辛壬癸丁丙乙"];
  const RING = [1, 8, 3, 4, 9, 2, 7, 6];
  const STAR = ["", "天蓬", "天芮", "天沖", "天輔", "天禽", "天心", "天柱", "天任", "天英"];
  const DOOR = ["", "休", "死", "傷", "杜", "死", "開", "驚", "生", "景"];
  const SHEN = ["值符", "螣蛇", "太陰", "六合", "白虎", "玄武", "九地", "九天"];
  const GONG_WX = ["", "水", "土", "木", "木", "土", "金", "金", "土", "火"];
  const GONG_ZHI = ["", "子", "未申", "卯", "辰巳", "", "戌亥", "酉", "丑寅", "午"];
  const host = (g) => (g === 5 ? 2 : g);

  /** pillar 為時柱 */
  function qimen({ dayGan, dayZhi, pillar, jieqi }) {
    const yang = JIEQI.indexOf(jieqi) < 12;
    const dayIdx = jiaZi(dayGan, dayZhi);
    const fu = dayIdx - (dayIdx % 5);
    const yuan = fu % 15 / 5; // 甲子、己卯…為上元
    const ju = JU[jieqi][yuan];
    const di = {};
    YI_QI.forEach((g, i) => { di[mod(ju - 1 + (yang ? i : -i), 9) + 1] = g; });

    const idx = jiaZi(pillar.gan, pillar.zhi);
    const xunYi = YI_QI[Math.floor(idx / 10)];
    const gongOf = (gan) => +Object.keys(di).find((g) => di[g] === gan);
    const home = gongOf(xunYi);
    const lead = pillar.gan === "甲" ? xunYi : pillar.gan;
    const fuGong = host(gongOf(lead));
    const ringAt = (g) => RING.indexOf(host(g));
    const diAll = (g) => (g === 2 ? [di[2], di[5]] : [di[g]]);

    const star = {}, tian = {}, door = {}, shen = {};
    const shift = mod(ringAt(fuGong) - ringAt(home), 8);
    const shiGong = host(mod(home - 1 + (yang ? 1 : -1) * (idx % 10), 9) + 1);
    const doorShift = mod(ringAt(shiGong) - ringAt(home), 8);
    RING.forEach((g, i) => {
      const s = RING[(i + shift) % 8];
      star[s] = STAR[g];
      tian[s] = diAll(g);
      door[RING[(i + doorShift) % 8]] = DOOR[g];
    });
    SHEN.forEach((name, i) => { shen[RING[mod(ringAt(fuGong) + (yang ? i : -i), 8)]] = name; });

    const kong = xunKong(pillar.gan, pillar.zhi);
    return {
      yang, ju, yuan: "上中下"[yuan], jieqi, fuTou: GAN[fu % 10] + ZHI[fu % 12],
      xunShou: "甲" + ZHI[Math.floor(idx / 10) * 10 % 12], xunYi, kong,
      dutyStar: STAR[home], dutyDoor: DOOR[home], fuGong, shiGong,
      di, diAll, star, tian, door, shen, lead,
      fuYin: shift === 0, fanYin: shift === 4,
      isKong: (g) => [...GONG_ZHI[g]].some((z) => kong.includes(z))
    };
  }

  /* ===== 日家奇門 ===== */
  const DAY_STAR = ["太乙", "攝提", "軒轅", "招搖", "天符", "青龍", "咸池", "太陰", "天乙"];
  const DAY_LUCK = ["吉", "凶", "平", "平", "凶", "吉", "凶", "吉", "吉"];
  const DAY_REST = [1, 2, 3, 4, 6, 7, 8, 9];        // 陽遁休門逐宮，不入中五；陰遁反行
  const DAY_DOOR = ["休", "生", "傷", "杜", "景", "死", "驚", "開"];

  /**
   * 冬至後陽遁、夏至後陰遁。太乙一日一宮：陽遁甲子起艮順飛，陰遁甲子起坤逆飛。
   * 休門三日一宮：陽遁甲子起坎，陰遁甲子起離；其餘七門兩遁都順時針排。
   */
  function qimenDay({ dayGan, dayZhi, jieqi }) {
    const term = JIEQI.indexOf(jieqi);
    if (term < 0) throw new Error(`未知節氣：${jieqi}`);
    const yang = term < 12;
    const idx = jiaZi(dayGan, dayZhi);
    const dir = yang ? 1 : -1;
    const palace = (n) => mod(n - 1, 9) + 1;
    const taiYi = palace((yang ? 8 : 2) + dir * idx);
    const step = Math.floor(idx / 3) % 8;
    const restGong = DAY_REST[yang ? step : 7 - step];
    const star = {}, luck = {}, door = {};
    DAY_STAR.forEach((name, i) => {
      const g = palace(taiYi + dir * i);
      star[g] = name;
      luck[g] = DAY_LUCK[i];
    });
    DAY_DOOR.forEach((name, i) => { door[RING[(RING.indexOf(restGong) + i) % 8]] = name; });
    return { yang, taiYi, restGong, star, luck, door };
  }

  /**
   * 某一時辰的求財吉凶，六壬與奇門分開計分。
   * 奇門依《神奇之門》經營求財、測抽獎兩節；六壬書庫無專書，用通行的財爻取法。
   */
  function wealthHour({ dayGan, dayZhi, monthZhi, hourZhi, jieqi, birthZhi }, w) {
    const lr = liuren({ dayGan, dayZhi, hourZhi, jieqi });
    const good = [], bad = [];
    let liurenScore = 0;
    const isCai = (z) => liuQin(dayGan, z) === "妻財";
    const cai = lr.chuan.filter(isCai);
    const solid = cai.filter((z) => !lr.kong.includes(z));
    if (solid.length) { liurenScore += w.chuanCai; good.push("caiInChuan"); }
    else if (cai.length) { liurenScore += w.caiKong; bad.push("caiKong"); }
    if (solid.some((z) => lr.general(z) === "青龍")) { liurenScore += w.qingLong; good.push("qingLong"); }
    const last = lr.chuan[2];
    if (isCai(last) && solid.includes(last)) liurenScore += w.moCai;
    if (liuQin(dayGan, last) === "兄弟") { liurenScore += w.moXiong; bad.push("jieCai"); }
    const mine = lr.over(birthZhi); // 本命上神，兩人不同處
    if (isCai(mine) && !lr.kong.includes(mine)) { liurenScore += w.mingCai; good.push("mingCai"); }
    else if (liuQin(dayGan, mine) === "官鬼") liurenScore += w.mingGui;
    if (lr.method === "伏吟" || lr.method === "返吟") { liurenScore += w.yin; bad.push("lrYin"); }

    const pillar = hourPillar(dayGan, hourZhi);
    const qm = qimen({ dayGan, dayZhi, pillar, jieqi });
    let qimenScore = 0;
    const find = (o, v) => +Object.keys(o).find((g) => (Array.isArray(o[g]) ? o[g].includes(v) : o[g] === v));
    const sheng = find(qm.door, "生"), kai = find(qm.door, "開");
    const wu = find(qm.tian, "戊"), shi = find(qm.tian, qm.lead);
    const wx = (g) => GONG_WX[g];
    if (qm.isKong(sheng)) { qimenScore += w.shengKong; bad.push("shengKong"); }
    if (qm.tian[sheng].some((g) => "乙丙丁".includes(g))) { qimenScore += w.shengQi; good.push("shengQi"); }
    if (["天心", "天任", "天輔"].includes(qm.star[sheng])) qimenScore += w.shengXing;
    if (wx(sheng) === WX_ZHI[monthZhi] || SHENG[WX_ZHI[monthZhi]] === wx(sheng)) qimenScore += w.shengWang;
    if (SHENG[wx(sheng)] === wx(wu)) { qimenScore += w.shengWu; good.push("shengWu"); }
    else if (wx(sheng) === wx(wu)) qimenScore += w.biHe;
    else if (KE[wx(sheng)] === wx(wu)) { qimenScore += w.keWu; bad.push("keWu"); }
    if (qm.isKong(wu)) { qimenScore += w.wuKong; bad.push("wuKong"); }
    if (KE[wx(shi)] === wx(kai)) { qimenScore += w.shiKeKai; good.push("shiKeKai"); }
    else if (KE[wx(kai)] === wx(shi)) { qimenScore += w.kaiKeShi; bad.push("kaiKeShi"); }
    if ("甲乙丙丁戊".includes(pillar.gan)) { qimenScore += w.yangShi; good.push("yangShi"); }
    else qimenScore += w.yinShi;
    if (qm.fuYin) { qimenScore += w.fuYin; bad.push("qmFuYin"); }

    return { hourZhi, pillar, liurenScore, qimenScore, total: liurenScore + qimenScore, good, bad, shengGong: sheng, lr, qm };
  }

  root.Shushu = { liuren, qimen, qimenDay, wealthHour, hourPillar, xunKong, liuQin, YI_QI };
})(typeof window !== "undefined" ? window : globalThis);
