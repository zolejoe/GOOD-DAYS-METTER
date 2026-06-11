function formatDate(date) {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ========== 本地黄历计算（云函数不可用时的回退方案） ==========
const { XIU_DATA, WEEK_SONG } = require('./xiuData');

// 计算某天的二十八宿
function getXiuLocal(dateStr) {
  const d = new Date(dateStr);
  const base = new Date(1900, 0, 1);
  const diff = Math.floor((d - base) / (1000 * 60 * 60 * 24));
  const index = ((diff % 28) + 28) % 28;
  return XIU_DATA[index];
}

// 天干地支表（简化版，用于显示）
const TIAN_GAN = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const DI_ZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const SHENG_XIAO = ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];

// 获取星期对应的星宿和描述
function getWeekInfo(dateStr) {
  const d = new Date(dateStr);
  const week = d.getDay(); // 0=周日
  return WEEK_SONG.find(w => w.week === week) || WEEK_SONG[0];
}

// 本地计算某天的完整黄历信息
function computeDayLocal(dateStr, eventType) {
  const xiu = getXiuLocal(dateStr);
  const weekInfo = getWeekInfo(dateStr);
  const d = new Date(dateStr);
  const dayOfMonth = d.getDate();

  // 根据星宿吉凶生成宜忌内容
  let yi = [], ji = [];
  if (xiu.lucky) {
    yi.push('嫁娶', '纳采', '出行', '开业', '入宅', '安床');
    if (xiu.marry) yi.push('订婚', '合婚');
  } else {
    ji.push('嫁娶', '动土', '安葬', '开市', '出行');
  }

  // 根据星期补充
  if (!weekInfo.lucky) {
    if (!ji.includes('嫁娶')) ji.push('嫁娶');
    ji.push('远行');
  } else {
    if (!yi.includes('出行')) yi.push('出行');
  }

  // 传统忌日（农历近似：公历日作为参考）
  if (dayOfMonth === 5 || dayOfMonth === 14 || dayOfMonth === 23) {
    ji.push('诸事不宜(月忌)');
    yi = yi.filter(y => y !== '嫁娶' && y !== '开业');
  }

  // 计算评分
  let score = 50;
  let reasons = [];
  if (xiu.lucky && xiu.marry) {
    score += 20;
    reasons.push(`${xiu.name}值日吉`);
  } else if (!xiu.lucky) {
    score -= 20;
    reasons.push(`${xiu.name}值日凶`);
  }
  if (weekInfo.lucky) {
    score += 10;
    reasons.push('星期吉日');
  } else {
    score -= 5;
  }
  if (dayOfMonth === 5 || dayOfMonth === 14 || dayOfMonth === 23) {
    score -= 15;
    reasons.push('月忌日');
  }
  score = Math.max(0, Math.min(100, score));

  // 生成干支（简化）
  const dayIndex = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / (1000 * 60 * 60 * 24));
  const ganzhi = TIAN_GAN[dayIndex % 10] + DI_ZHI[dayIndex % 12];

  // 农历月日近似显示
  const lunarMonths = ['正','二','三','四','五','六','七','八','九','十','冬','腊'];
  const lunarDays = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
                     '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
                     '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
  const approxLunarMonth = ((d.getMonth() + 10) % 12); // 公历月+1 ≈ 农历月（近似）
  const approxLunarDay = Math.min(dayOfMonth - 1, 29);
  const lunarDisplay = `${lunarMonths[approxLunarMonth]}月${lunarDays[approxLunarDay] || '三十'}`;

  const typeMap = { '结婚': 'marry', '订婚': 'engage', '见家长': 'meet' };

  return {
    date: dateStr,
    solar: dateStr,
    lunar: lunarDisplay,
    ganzhi: ganzhi,
    yi: yi.join('、'),
    ji: ji.join('、'),
    xiu: xiu.name,
    xiuLucky: xiu.lucky,
    score: score,
    reason: reasons.join('，') || '综合评估',
    type: typeMap[eventType] || 'marry',
    weekDay: d.getDay() === 0 ? 7 : d.getDay(),
    weekXiu: weekInfo.xiu
  };
}

// 本地计算日期范围内的评分（用于月历）
function computeRangeLocal(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const dates = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dates.push(computeDayLocal(formatDate(new Date(d)), '结婚'));
  }
  return dates;
}

function captureAndBlurBackground(pageContext, canvasId) {
  return new Promise((resolve, reject) => {
    const query = wx.createSelectorQuery().in(pageContext);
    query.select(`#${canvasId}`).node().exec(res => {
      if (!res[0]) return reject('Canvas not found');
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const { windowWidth, windowHeight, pixelRatio } = wx.getSystemInfoSync();
      canvas.width = windowWidth * pixelRatio;
      canvas.height = windowHeight * pixelRatio;
      ctx.scale(pixelRatio, pixelRatio);
      // 用深色渐变模拟模糊效果
      const gradient = ctx.createLinearGradient(0, 0, 0, windowHeight);
      gradient.addColorStop(0, 'rgba(44,44,46,0.7)');
      gradient.addColorStop(1, 'rgba(28,28,30,0.9)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, windowWidth, windowHeight);
      wx.canvasToTempFilePath({
        canvas,
        success: (res) => resolve(res.tempFilePath),
        fail: reject
      });
    });
  });
}

module.exports = {
  formatDate,
  captureAndBlurBackground,
  computeDayLocal,
  computeRangeLocal
};