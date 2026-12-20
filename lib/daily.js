/**
 * 每日文案層：把 data/daily-facts-*.json 的計算結果寫成白話。
 * 只做轉述，不另外計分；每句話都對應到當天的干支、神煞、宜忌或分數。
 */
(function (global) {
  "use strict";

  const isJa = () => !!(global.I18N && global.I18N.isJa());
  const say = (zh, ja) => (isJa() ? ja : zh);
  const ZHI = "子丑寅卯辰巳午未申酉戌亥";
  const opposite = (z) => ZHI[(ZHI.indexOf(z) + 6) % 12];
  const ASPECT = {
    career: ["事業", "仕事"], wealth: ["財運", "財運"], people: ["人際", "対人"],
    love: ["感情", "恋愛"], health: ["健康", "健康"], total: ["整體", "全体"]
  };

  /* ---------- 生活用事 ---------- */
  const TOPIC_JA = {
    祭拜祖先: "先祖供養", 祈福許願: "祈願", 結婚登記: "結婚・入籍", 提親訂婚: "結納・婚約", 聚餐會友: "会食・友人",
    出門遠行: "遠出", 搬家入宅: "引っ越し", 安床換床: "寝具の配置", 開張開市: "開業", 簽約交易: "契約・取引",
    收款存錢: "入金・貯蓄", 大筆付款: "大きな支払い", 裝修動土: "改装・着工", 大掃除: "大掃除", 上任面試: "着任・面接",
    入學拜師: "入学・入門", 看診療養: "診療・療養", 剪髮修容: "散髪", 種花植栽: "植え付け", 裁衣添裝: "衣類の新調",
    接寵物回家: "ペットを迎える", 清理舊物: "不用品の整理", 安葬修墳: "埋葬・墓の修繕"
  };
  // 看診依醫師安排不挑日子；婚喪大事另外擇日，都不列入每日行動
  const RARE = new Set(["看診療養", "結婚登記", "提親訂婚", "安葬修墳"]);
  const topicName = (n) => say(n, TOPIC_JA[n] || n);
  const topicList = (xs) => xs.map(topicName).join("、");

  /* ---------- 十神：天干看對外的事，地支看落到實處的事 ---------- */
  const GOD = {
    比肩: { theme: "同輩、夥伴", out: ["找同伴分工，一起把事做完", "把自己的立場講清楚"], inn: "照自己的步調做熟悉的事", no: "為了面子搶功或比較" },
    劫財: { theme: "分享與爭奪並存", out: ["先談好費用怎麼分，再開始合作", "幫忙可以，量力而為"], inn: "盯緊自動扣款和零碎開銷", no: "借錢、作保、衝動下單" },
    食神: { theme: "表達、享受、慢工細活", out: ["分享想法或作品", "好好吃一頓飯，放鬆心情"], inn: "做需要手感和耐心的事", no: "光顧著享受，忘了時間" },
    傷官: { theme: "創意強、說話直", out: ["提出改善辦法，同時附上做法", "動手做點新東西"], inn: "把不滿寫下來，整理後再說", no: "頂撞長輩主管、當眾糾正別人" },
    偏財: { theme: "流動的錢、外面的機會", out: ["聯絡久未往來的人", "比較報價、談條件"], inn: "檢查手上有哪些閒置資源", no: "看到機會就加碼" },
    正財: { theme: "固定收入、踏實做事", out: ["對帳、開單、收款", "處理保險、稅務、帳單"], inn: "把家用和預算理一遍", no: "為小錢耗掉一整天" },
    七殺: { theme: "壓力、期限、競爭", out: ["先解決最急的一件事", "困難的事找人一起扛"], inn: "留體力，行程排鬆一點", no: "硬碰硬、逞強熬夜" },
    正官: { theme: "規矩、責任、名聲", out: ["跑公文、見主管、辦正式手續", "準時赴約，把承諾做到"], inn: "照流程走，文件備齊", no: "抄捷徑、踩規定的邊線" },
    偏印: { theme: "鑽研、獨處、靈感", out: ["查資料、研究冷門問題", "學一項新技能"], inn: "留一段不被打擾的時間", no: "想太多不動手、胡亂猜疑" },
    正印: { theme: "學習、長輩、保護", out: ["請教前輩或長輩", "讀書、進修、整理文件"], inn: "早點休息，把基礎補齊", no: "凡事等別人替你決定" }
  };

  /* ---------- 建除十二神 ---------- */
  const JIANCHU = {
    建: "一月之氣初立，適合起頭、定計畫，不適合動土開倉", 除: "除舊布新，適合清理、療養、結束拖延的事",
    滿: "豐收圓滿，適合聚會與收成，別再往上加", 平: "平平之日，適合修整、例行事務",
    定: "安定下來，適合定案、簽約，不適合打官司和遠行", 執: "守成執行，適合照計畫推進、追回東西",
    破: "月建相冲，大事不取，只適合拆除和治療", 危: "高處危險，適合安靜穩妥的事",
    成: "事情容易有結果，適合開始與交付，不適合爭訟", 收: "收成入庫，適合收款、歸檔、學習",
    開: "氣機打開，適合開業、見人、出門，不適合喪葬", 閉: "氣機收束，適合補漏洞、存東西、休息"
  };
  const JIANCHU_JA = {
    建: "物事の始まりに向く日", 除: "片付けと療養に向く日", 滿: "収穫と集まりに向く日", 平: "日常の手入れに向く日",
    定: "決定と契約に向く日", 執: "計画どおり進める日", 破: "大事を避け、解体と治療だけの日", 危: "慎重に静かに過ごす日",
    成: "物事がまとまりやすい日", 收: "回収と整理に向く日", 開: "開始と面会に向く日", 閉: "閉じて休む日"
  };

  /* ---------- 神煞白話（只收常見且影響日常安排的） ---------- */
  const SPIRIT = {
    天德: "百事可為，能化解小麻煩", 月德: "氣氛平和，利溝通", 天德合: "合作、文書較順", 月德合: "人際潤滑，利聚會",
    天恩: "利施恩、送禮、聚會", 天赦: "寬恕之日，適合和解", 天願: "大吉，利喜慶與交易", 月恩: "利求助、上任、裝修",
    四相: "得時令相助，利修造栽種", 時德: "利聚會與送禮", 母倉: "利存錢、栽種", 三合: "人和，利合作簽約",
    六合: "利聚會、簽約、結婚", 五合: "利聚會與訂婚", 天喜: "有喜氣，利婚姻聚會", 驛馬: "利出行搬遷",
    天馬: "利出行", 生氣: "生機盛，忌殺生伐木", 五富: "利開市、收款", 天倉: "利存糧存錢", 福生: "利祈福",
    聖心: "利祈福祭祀", 解神: "利清理、和解、治病", 除神: "利清掃、治病", 天醫: "利求醫", 普護: "利祈福、療養", 不將: "利結婚",
    月破: "與當月相冲，大事不取", 大耗: "防破財，大額開銷緩一緩", 小耗: "防小破財", 五虛: "財氣虛，忌開倉付款",
    劫煞: "防耗損失物", 災煞: "防意外，少冒險", 月煞: "忌裝修與喜慶", 月刑: "易起口角", 月害: "易有誤會",
    月厭: "忌遠行與結婚", 血忌: "忌針灸等見血之事", 血支: "忌針灸等見血之事", 天賊: "防失竊，忌遠行付款", 九空: "財物易空，忌付款開市",
    歸忌: "忌搬家、遠行歸來", 往亡: "忌遠行、上任", 重日: "事情易重複，忌喪葬", 復日: "事情易重複，忌喪葬",
    四廢: "氣力最弱，百事不取", 四窮: "財氣盡，忌開市付款", 四耗: "忌開市、付款", 死神: "忌求醫與生育之事", 死氣: "忌求醫栽種",
    天吏: "阻滯多，大事緩辦", 致死: "阻滯多，大事緩辦", 大時: "衰敗之氣，忌開創", 咸池: "防酒色誤事", 遊禍: "忌求醫服藥", 五離: "易分離，忌訂婚簽約",
    天火: "防火", 九坎: "忌乘船涉水", 土府: "忌動土", 土符: "忌動土", 地囊: "忌動土", 觸水龍: "忌涉水乘船"
  };
  const bare = (g) => g.replace("*", "");
  const spiritText = (names, n) => names.map(bare).filter((g) => SPIRIT[g]).slice(0, n).map((g) => `${g}：${SPIRIT[g]}`);

  /* ---------- 七十二候（《月令七十二候集解》） ---------- */
  const HOU = {
    立春: ["東風解凍|春風吹化了冰", "蟄蟲始振|冬眠的蟲開始動", "魚陟負冰|魚游近水面的薄冰"],
    雨水: ["獺祭魚|水獺開始大量捕魚", "候雁北|雁群飛回北方", "草木萌動|草木冒出新芽"],
    驚蟄: ["桃始華|桃花開了", "倉庚鳴|黃鸝開始叫", "鷹化為鳩|鷹少見、布穀鳥多了"],
    春分: ["玄鳥至|燕子飛回來", "雷乃發聲|開始打雷", "始電|開始看得見閃電"],
    清明: ["桐始華|白桐開花", "田鼠化為鴽|田鼠躲回洞裡，鵪鶉出來", "虹始見|雨後看得到彩虹"],
    穀雨: ["萍始生|水面長出浮萍", "鳴鳩拂其羽|布穀鳥催人播種", "戴勝降于桑|戴勝停在桑樹，蠶要出生"],
    立夏: ["螻蟈鳴|螻蛄在土裡叫", "蚯蚓出|蚯蚓鑽出地面", "王瓜生|王瓜藤蔓長起來"],
    小滿: ["苦菜秀|苦菜長得茂盛", "靡草死|怕熱的細草枯萎", "麥秋至|麥子成熟"],
    芒種: ["螳螂生|小螳螂破卵而出", "鵙始鳴|伯勞鳥開始叫", "反舌無聲|百舌鳥安靜下來"],
    夏至: ["鹿角解|鹿角脫落，一陰初生", "蜩始鳴|蟬開始叫", "半夏生|半夏長出來"],
    小暑: ["溫風至|吹來的風都是熱的", "蟋蟀居壁|蟋蟀躲到牆邊避暑", "鷹始擊|鷹開始練習捕獵"],
    大暑: ["腐草為螢|草叢裡出現螢火蟲", "土潤溽暑|土地潮濕，天氣悶熱", "大雨時行|常有大雨，暑氣稍退"],
    立秋: ["涼風至|風開始變涼", "白露降|清晨起了白霧", "寒蟬鳴|秋蟬開始叫"],
    處暑: ["鷹乃祭鳥|鷹大量捕鳥", "天地始肅|天地之氣轉為肅靜", "禾乃登|穀物成熟收割"],
    白露: ["鴻雁來|大雁南飛", "玄鳥歸|燕子離開", "群鳥養羞|鳥類儲存過冬的食物"],
    秋分: ["雷始收聲|不再打雷", "蟄蟲坏戶|蟲子用細土封住洞口", "水始涸|水量開始減少"],
    寒露: ["鴻雁來賓|最後一批雁群到來", "雀入大水為蛤|雀鳥少見，海邊蛤蜊多了", "菊有黃華|菊花開了"],
    霜降: ["豺祭獸|豺狼儲備獵物", "草木黃落|葉子變黃掉落", "蟄蟲咸俯|蟲子低頭不食，準備冬眠"],
    立冬: ["水始冰|水面開始結冰", "地始凍|土地開始結凍", "雉入大水為蜃|野雞少見，大蛤多了"],
    小雪: ["虹藏不見|看不到彩虹", "天氣上升地氣下降|天地之氣不再相交", "閉塞而成冬|萬物閉藏，進入冬天"],
    大雪: ["鶡鴠不鳴|寒號鳥也不叫了", "虎始交|陽氣微動，老虎求偶", "荔挺出|馬藺草冒出新芽"],
    冬至: ["蚯蚓結|蚯蚓在土裡縮成一團", "麋角解|麋鹿角脫落，一陽初生", "水泉動|地下泉水開始流動"],
    小寒: ["雁北鄉|大雁準備往北飛", "鵲始巢|喜鵲開始築巢", "雉雊|野雞開始鳴叫"],
    大寒: ["雞乳|母雞開始孵小雞", "征鳥厲疾|鷹隼迅猛捕食", "水澤腹堅|湖水凍到最深處"]
  };

  /* ---------- 日干與五臟（《素問》藏氣法時論、宣明五氣） ---------- */
  const ZANG = {
    肝: { days: "甲乙", taste: "甘", food: "米飯、牛肉、紅棗、葵菜", guard: "肝惡風，外出擋風，別在風口久待", labor: "久行傷筋，走多了要拉筋休息",
      ja: ["甘", "米・牛肉・なつめ", "肝は風を嫌う。風に当たりすぎない", "歩きすぎは筋を傷める"] },
    心: { days: "丙丁", taste: "酸", food: "紅豆、李子、韭菜", guard: "心惡熱，別待在悶熱處，也別太激動", labor: "久視傷血，看螢幕記得讓眼睛休息",
      ja: ["酸", "小豆・すもも・にら", "心は熱を嫌う。蒸し暑さと興奮を避ける", "目の使いすぎは血を傷める"] },
    脾: { days: "戊己", taste: "鹹", food: "黃豆製品、豬肉、栗子", guard: "脾惡濕，少吃生冷，濕衣服早點換", labor: "久坐傷肉，每小時起來走一走",
      ja: ["鹹", "大豆・豚肉・栗", "脾は湿を嫌う。生冷を控える", "座りすぎは肉を傷める"] },
    肺: { days: "庚辛", taste: "苦", food: "麥類、羊肉、杏仁、蕗蕎", guard: "肺惡寒，顧好口鼻和後頸，少喝冰的", labor: "久臥傷氣，別賴床，起來活動",
      ja: ["苦", "麦・羊肉・杏・らっきょう", "肺は寒を嫌う。首と喉を冷やさない", "寝すぎは気を傷める"] },
    腎: { days: "壬癸", taste: "辛", food: "小米、雞肉、桃子、蔥", guard: "腎惡燥，記得喝水，少吃燒烤炸物", labor: "久立傷骨，站久了要坐下休息",
      ja: ["辛", "きび・鶏肉・桃・ねぎ", "腎は燥を嫌う。水分をとる", "立ちすぎは骨を傷める"] }
  };
  /* 逐月攝養（《遵生八牋》引孫真人《攝養論》），以節氣月計 */
  const MONTH = {
    寅: "減鹹酸、增辛味，助腎補肺，別太早脫厚衣", 卯: "戒酸增辛，助腎補肝，讓身體微微出汗", 辰: "減甘增辛，補精益氣，放鬆身心、避西風",
    巳: "增酸減苦，補腎助肝，靜養心神", 午: "減酸增苦，益肝補腎，早睡早起，少動氣", 未: "增鹹減甘，滋養腎氣，少吃肥膩",
    申: "增鹹減辛，助氣補筋養脾胃，別貪涼、別大汗", 酉: "減苦增辛，助筋補血，避開秋風", 戌: "減苦增甘，補肝益腎助脾胃，別喝醉、別吃撐",
    亥: "減辛苦，養腎氣，少動筋骨、少出汗", 子: "增苦減鹹，補心肺，少出門、少說話，迎接初陽", 丑: "減甘增苦，補心助肺，避霜雪、別過勞"
  };

  /* ---------- 吉時：黃道時辰 ---------- */
  const HOUR_START = { 寅: "子", 申: "子", 卯: "寅", 酉: "寅", 辰: "辰", 戌: "辰", 巳: "午", 亥: "午", 子: "申", 午: "申", 丑: "戌", 未: "戌" };
  const HUANG = { 0: "青龍", 1: "明堂", 4: "金匱", 5: "天德", 7: "玉堂", 10: "司命" };
  const GUIREN = { 甲: "丑未", 戊: "丑未", 庚: "丑未", 乙: "子申", 己: "子申", 丙: "亥酉", 丁: "亥酉", 壬: "卯巳", 癸: "卯巳", 辛: "寅午" };
  const LIUHE = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
  const WX_Z = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };

  function span(z) {
    const s = ZHI.indexOf(z) * 2 - 1;
    return `${s}–${s + 2}${say("點", "時")}`;
  }

  /** 白天（5–21 點）的黃道時辰 */
  function goodHours(dayZhi) {
    const start = ZHI.indexOf(HOUR_START[dayZhi]);
    return [..."卯辰巳午未申酉戌"]
      .map((z) => ({ zhi: z, god: HUANG[(ZHI.indexOf(z) - start + 12) % 12] }))
      .filter((h) => h.god);
  }

  /** 黃道時辰裡最合本人的一個：避開冲日支、年支，優先貴人、喜用、相合 */
  function personalHour(prof, dayZhi) {
    const rows = goodHours(dayZhi).map((h) => {
      const why = [];
      let s = 0;
      if (GUIREN[prof.dayMaster].includes(h.zhi)) { s += 3; why.push(say("天乙貴人時", "天乙貴人")); }
      if (prof.xiYong.includes(WX_Z[h.zhi])) { s += 2; why.push(say(`${WX_Z[h.zhi]}合喜用`, `喜用の${WX_Z[h.zhi]}`)); }
      if (LIUHE[h.zhi] === prof.dayZhi) { s += 1; why.push(say("與日柱相合", "日柱と合")); }
      if (prof.jiYong.includes(WX_Z[h.zhi])) s -= 1;
      if ([prof.dayZhi, prof.yearZhi].includes(opposite(h.zhi))) s -= 5;
      return { ...h, s, why: why.length ? why : [say(`${h.god}黃道`, `${h.god}・黄道`)] };
    });
    return rows.sort((a, b) => b.s - a.s)[0];
  }

  /* ---------- 每日分析 ---------- */
  const LEVEL = [
    { key: "open", zh: "諸事可行", ja: "概ね可", tip: "吉神足以壓過凶神，可以放手辦事" },
    { key: "steady", zh: "有宜有忌", ja: "宜忌半ば", tip: "吉凶相抵，照下面的宜忌挑事情做" },
    { key: "careful", zh: "以忌為主", ja: "忌を優先", tip: "凶多於吉，忌的事先避開，其餘照常" },
    { key: "guard", zh: "大事緩辦", ja: "大事は延期", tip: "凶上加凶，大事改天，日常照舊" }
  ];

  function analysis(data, fact) {
    const x = fact.xj;
    const lv = LEVEL[x.lv];
    const si = data.siJueLi;
    const lr = data.liuren;
    const hours = goodHours(fact.dayZhi);
    const hourText = hours.map((h) => `${h.zhi}${say("時", "刻")}${span(h.zhi)}（${h.god}）`).join("、");
    const gods = [...spiritText(fact.jiShen, 2), ...spiritText(fact.xiongSha, 2)];
    const best = data.qimen.best;
    const door = best.length
      ? say(`日家奇門以${best.map((b) => `${b.dir}（${b.men}門逢${b.star}）`).join("、")}為佳`, `日家奇門は${best.map((b) => `${b.dir}（${b.men}門・${b.star}）`).join("、")}が吉`)
      : say("日家奇門今天沒有吉門逢吉星的方位", "日家奇門では吉門と吉星の重なる方位なし");
    const steps = [
      {
        title: say("日課等第", "日の等級"),
        content: say(
          `《協紀辨方書》列為「${lv.zh}」：${lv.tip}。${fact.zhiXing}日，${JIANCHU[fact.zhiXing]}。值神${fact.tianShen}，屬${fact.tianShenType}。`,
          `『協紀弁方書』では「${lv.ja}」。${fact.zhiXing}の日：${JIANCHU_JA[fact.zhiXing]}。値神は${fact.tianShen}（${fact.tianShenType}）。`)
      },
      {
        title: say("今日神煞", "今日の神煞"),
        content: isJa() ? [...fact.jiShen, ...fact.xiongSha].slice(0, 6).map(bare).join("、")
          : gods.length ? gods.join("；") + "。" : "沒有影響日常安排的特殊神煞。"
      },
      {
        title: say("吉時吉方", "吉時・吉方"),
        content: say(
          `黃道時辰：${hourText}。喜神${fact.posXi}、財神${fact.posCai}、福神${fact.posFu}。${door}。煞在${fact.sha}方。`,
          `黄道の時刻：${hourText}。喜神${fact.posXi}・財神${fact.posCai}・福神${fact.posFu}。${door}。煞は${fact.sha}。`)
      },
      {
        title: say("六壬日課", "六壬"),
        content: say(
          `三傳${lr.sanchuan.chu}（${lr.chuJiang}）→${lr.sanchuan.zhong}（${lr.zhongJiang}）→${lr.sanchuan.mo}（${lr.moJiang}），${lr.sanchuan.method}。${liurenTip(lr)}`,
          `三伝 ${lr.sanchuan.chu}→${lr.sanchuan.zhong}→${lr.sanchuan.mo}（${lr.sanchuan.method}）。`)
      }
    ];
    if (si) steps[0].content = `${si.label}（${say("明日", "明日は")}${si.jieqi}）。${steps[0].content}`;

    const actions = [];
    const everyday = (xs) => xs.filter((n) => !RARE.has(n));
    const both = everyday(x.yy);
    const advised = both.length ? both : everyday(x.y1);
    if (si) {
      actions.push(say(`今天是${si.label}，開張、結婚、動土、遠行改到${si.jieqi}之後`, `${si.label}。開業・婚姻・着工・遠出は${si.jieqi}以降に`));
    } else if (advised.length && x.lv < 3) {
      const src = both.length ? say("兩套曆書都說宜", "両書とも宜") : say("其中一套曆書說宜", "一書のみ宜");
      actions.push(`${topicList(advised.slice(0, 3))}：${src}${hours.length ? say(`，排在${span(hours[0].zhi)}較好`, `。${span(hours[0].zhi)}がよい`) : ""}`);
    }
    const bothBad = everyday(x.jj);
    const bad = bothBad.length ? bothBad : everyday(x.j1);
    if (x.lv === 3) actions.push(say("今天不挑大事，做例行工作、整理、休息就好", "大事は避け、日常の仕事と休息を"));
    else if (bad.length) actions.push(`${topicList(bad.slice(0, 3))}：${bothBad.length ? say("兩套曆書都說忌，能改期就改期", "両書とも忌。できれば延期を") : say("其中一套曆書說忌，不急就緩一緩", "一書のみ忌。急がなければ後日に")}`);
    const split = everyday(x.sp).slice(0, 3);
    if (split.length) actions.push(say(`${topicList(split)}：兩套曆書說法相反，不必太在意，照你的需要決定`, `${topicList(split)}：両書で逆の見解。必要に応じて判断を`));
    actions.push(...teamwork(data.personals || []));
    return { mode: si ? `${si.label}・${LEVEL[3][isJa() ? "ja" : "zh"]}` : say(lv.zh, lv.ja), modeKey: si ? "guard" : lv.key, steps, actions: actions.slice(0, 5) };
  }

  function liurenTip(lr) {
    const m = lr.sanchuan.method;
    const good = ["青龍", "六合", "太常", "貴人", "天后", "太陰"].includes(lr.moJiang);
    const end = good ? `末傳見${lr.moJiang}，收尾較順` : `末傳見${lr.moJiang}，收尾多留餘地`;
    if (m.includes("伏吟")) return `伏吟主停滯，事情先放一放；${end}。`;
    if (m.includes("返吟")) return `返吟主反覆，約定再確認一次；${end}。`;
    return `${end}。`;
  }

  /** 兩人今天誰出面比較順 */
  function teamwork(personals) {
    const ps = personals.filter((p) => p.aspects && p.score != null);
    if (ps.length !== 2) return [];
    const who = (p) => say(`屬${p.person.xiao}的`, `${p.person.xiao}年の方`);
    const gap = ["wealth", "career", "health"].map((k) => {
      const [a, b] = ps.map((p) => p.aspects.find((x) => x.key === k).score);
      return { k, d: Math.abs(a - b), hi: a >= b ? 0 : 1, a: Math.max(a, b), b: Math.min(a, b) };
    }).sort((m, n) => n.d - m.d)[0];
    if (gap.d < 12) return [say("你們兩人今天各方面差不多，大事一起商量就好", "お二人の運勢は近い。大事は一緒に相談を")];
    const what = { wealth: ["談錢、付款由", "お金の話は"], career: ["跑手續、對外聯絡由", "手続きや連絡は"], health: ["家事和體力活由", "力仕事は"] }[gap.k];
    return [say(
      `兩人分工：${what[0]}${who(ps[gap.hi])}出面較順（${ASPECT[gap.k][0]} ${gap.a} 比 ${gap.b}），另一位今天多休息或支援`,
      `分担：${what[1]}${who(ps[gap.hi])}が向く（${gap.a} 対 ${gap.b}）`)];
  }

  /* ---------- 節氣養生的每日部分 ---------- */
  function yangsheng(fact) {
    const jq = fact.prevJieQi;
    const [name, gloss] = HOU[jq][fact.hou].split("|");
    const zang = Object.keys(ZANG).find((k) => ZANG[k].days.includes(fact.dayGan));
    const z = ZANG[zang];
    const nth = say(["初候", "二候", "三候"], ["初候", "次候", "末候"])[fact.hou];
    const rows = isJa() ? [
      ["七十二候", `${jq}${nth}「${name}」`],
      ["今日の臓", `${fact.dayGan}の日は${zang}が主る（素問）。${z.ja[0]}味：${z.ja[1]}`],
      ["起居", `${z.ja[2]}。${z.ja[3]}`]
    ] : [
      ["七十二候", `${jq}${nth}「${name}」：${gloss}`],
      ["今日臟腑", `${fact.dayGan}日由${zang}當令。《素問》列${zang}宜${z.taste}味：${z.food}，擇一入菜即可`],
      ["今日起居", `${z.guard}；${z.labor}`],
      ["本月飲食", `${MONTH[fact.monthGZ[1]]}（孫真人攝養論）`]
    ];
    if (!isJa() && MONTH[fact.monthGZ[1]].includes("增鹹") || !isJa() && z.taste === "鹹") {
      rows.push(["提醒", "古人說的鹹味是指食材，不是多加鹽；有高血壓或腎臟病請照醫囑"]);
    }
    return rows;
  }

  /* ---------- 個人 ---------- */
  const COLOR = { 木: ["綠", "緑"], 火: ["紅", "赤"], 土: ["黃、棕", "黄・茶"], 金: ["白、金", "白・金"], 水: ["黑、深藍", "黒・紺"] };
  const WX5 = "木火土金水";
  const WX_G = { 甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };

  /** 當日日干為忌神時，選喜用中能洩它或剋它的顏色；否則取與時令較遠的喜用色 */
  function luckyColor(prof, dayGan) {
    const i = WX5.indexOf(WX_G[dayGan]);
    const drain = WX5[(i + 1) % 5];
    const check = WX5[(i + 3) % 5];
    const el = prof.xiYong.find((w) => w === drain) || prof.xiYong.find((w) => w === check) || prof.xiYong.find((w) => w !== WX_G[dayGan]);
    return { el, name: COLOR[el][isJa() ? 1 : 0] };
  }

  const reasonText = (rows, min) => rows.filter((r) => Math.abs(r[1]) >= min).map((r) => `${r[1] > 0 ? "＋" : "－"}${r[0]}`);

  function person(prof, pay, fact, lottery) {
    const female = prof.gender === "female";
    const aspectName = (k) => ASPECT[k === "people" && female ? "love" : k][isJa() ? 1 : 0];
    const aspects = ["career", "wealth", "people", "health"].map((k) => ({
      key: k, name: aspectName(k), score: pay.aspects[k][0], why: reasonText(pay.aspects[k][1], 1).slice(0, 2)
    }));
    aspects.splice(2, 0, { key: "side", name: say("偏財", "偏財"), score: sideScore(lottery), why: sideWhy(lottery) });
    const scoreOf = { ...Object.fromEntries(aspects.map((a) => [a.key, a.score])), total: pay.score };

    const ups = pay.why.filter((r) => r[1] >= 1);
    const downs = pay.why.filter((r) => r[1] <= -1);
    const outer = GOD[pay.shiShen];
    const inner = GOD[pay.zhiShen];
    const hour = personalHour(prof, fact.dayZhi);
    const color = luckyColor(prof, fact.dayGan);
    const x = fact.xj;
    const topics = global.PERSONAL_SYSTEM.topics;
    const fit = (list, test) => list.filter((n) => topics[n] && n !== "看診療養" && test(scoreOf[topics[n]]));
    const label = (n) => `${aspectName(topics[n]) || ""} ${scoreOf[topics[n]]} ${say("分", "点")}`;

    const yi = [...outer.out, inner.inn];
    const ji = [outer.no];
    if (inner !== outer) ji.push(inner.no);
    if (!fact.siJueLi && x.lv < 3) {
      fit([...x.yy, ...x.y1], (s) => s >= 55).slice(0, 2)
        .forEach((n) => yi.push(`${n}：${x.yy.includes(n) ? "兩套曆書同宜" : "一套曆書說宜"}，你的${label(n)}也撐得住`));
      fit([...x.yy, ...x.y1], (s) => s < 38).slice(0, 1)
        .forEach((n) => ji.push(`${n}：曆書說宜，但你的${label(n)}偏低，簡單做就好，或改天`));
    }
    fit([...x.jj, ...x.j1], (s) => s < 45).slice(0, 1)
      .forEach((n) => ji.push(`${n}：曆書說忌，你的${label(n)}也偏低`));

    const notes = [];
    const pair = global.PERSONAL_SYSTEM.mapping.relationPair;
    const seen = new Set();
    for (const r of pay.relations.slice(0, 3)) {
      const text = pair[r.natalZhi + fact.dayZhi] || pair[fact.dayZhi + r.natalZhi] || SAME[r.type];
      if (text && !seen.has(text)) notes.push(`${PILLAR[r.pillar]}：${r.detail}。${text}`);
      seen.add(text);
    }
    if (!notes.length) notes.push("日支與你的四柱沒有刑冲合害，情緒和行程比較平穩。");
    const low = aspects.filter((a) => a.key !== "side").sort((a, b) => a.score - b.score)[0];
    if (low.score < 40) notes.push(LOW[low.key === "people" && female ? "love" : low.key]);

    const pct = pay.rank;
    const place = pct >= 50 ? say(`比你 ${pct}% 的日子好`, `普段の${pct}%の日より良い`) : say(`比你 ${100 - pct}% 的日子差`, `普段の${100 - pct}%の日より弱い`);
    const upText = ups.slice(0, 2).map((r) => r[0]).join("、");
    const downText = downs.slice(0, 2).map((r) => r[0]).join("、");
    const summary = say(
      `${place}。${upText ? `加分來自${upText}` : "沒有明顯加分"}；${downText ? `扣分來自${downText}` : "沒有明顯扣分"}。${firm(pay)}`,
      `${place}。プラス：${upText || "なし"}。マイナス：${downText || "なし"}。`);

    return {
      score: pay.score, level: pay.level, rank: pct, aspects, yi, ji, notes, summary,
      why: pay.why.filter((r) => Math.abs(r[1]) >= 1),
      theme: say(inner === outer ? `內外都是${pay.shiShen}（${outer.theme}），氣很集中` : `對外是${pay.shiShen}（${outer.theme}），對內是${pay.zhiShen}（${inner.theme}）`, `天干は${pay.shiShen}、地支は${pay.zhiShen}`),
      tip: say(
        `重要的事排在${span(hour.zhi)}（${hour.zhi}時，${hour.why.join("、")}）；穿戴${color.name}色，${prof.jiYong.includes(WX_G[fact.dayGan]) ? `用${color.el}化解今天偏重的${WX_G[fact.dayGan]}` : `${color.el}是你的喜用`}。`,
        `大切な用事は${span(hour.zhi)}（${hour.why.join("・")}）。色は${color.name}。`)
    };
  }

  const SAME = { 自刑: "容易跟自己過不去，先完成再求完美。", 值: "同一個字重逢，適合回頭檢查進度。" };
  const PILLAR = { 年: "年柱（長輩、外緣）", 月: "月柱（工作、手足）", 日: "日柱（自己、伴侶）", 時: "時柱（晚輩、成果）" };
  const LOW = {
    career: "事業分偏低：今天別急著要結果，重要文件請人再看一遍。",
    wealth: "財運分偏低：大額支出放一晚再決定，不借不保。",
    people: "人際分偏低：訊息寫好先放十分鐘再送。",
    love: "感情分偏低：先講感受再講道理，別翻舊帳。",
    health: "健康分偏低：早點睡、吃清淡些；身體不舒服就看醫生，不用等日子。"
  };

  function firm(p) {
    if (p.stable >= 90) return "換一種權重算，結論仍相同。";
    if (p.stable >= 70) return "換一種權重算，結論大致相同。";
    return "這天接近平常，換個權重好壞就可能對調，別太放在心上。";
  }

  /* 偏財分與頭獎日共用同一套計算，門檻對齊，避免兩處說法不一 */
  function sideScore(l) {
    const { jackpotMin, buyMin } = global.PERSONAL_SYSTEM.lottery;
    if (l.tier === "jackpot") return Math.min(95, Math.round(80 + 4 * (l.score - jackpotMin)));
    if (l.tier === "buy") return Math.round(58 + 18 * (l.score - buyMin) / (jackpotMin - buyMin));
    return Math.max(12, Math.min(52, Math.round(34 + 4 * l.score - 8 * l.vetoes)));
  }
  const sideWhy = (l) => (l.tier === "avoid" ? l.blocks.map((b) => `－${b}`) : l.reasons.map((r) => `＋${r}`)).slice(0, 2);

  global.Daily = { analysis, yangsheng, person, goodHours, personalHour, topicName, bare, SPIRIT, HOU };
})(typeof window !== "undefined" ? window : globalThis);
