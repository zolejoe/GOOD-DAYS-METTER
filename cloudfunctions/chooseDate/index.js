const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const { Lunar, Solar } = require('lunar-javascript');
const { getXiu } = require('./xiuCalculator');

// 规则引擎打分
function scoreDay(d, boyBirth, girlBirth, eventType) {
  const solar = Solar.fromDate(d);
  const lunar = solar.getLunar();
  const xiu = getXiu(solar.toYmd());
  
  let score = 50;
  let reasons = [];

  // 1. 黄历宜忌
  const yi = lunar.getDayYi();
  const ji = lunar.getDayJi();
  const yiStr = (yi && yi.length > 0) ? yi.join('、') : '无特别宜忌';
  const jiStr = (ji && ji.length > 0) ? ji.join('、') : '无特别忌讳';
  const marryYi = yi.includes('嫁娶') || yi.includes('结婚') || yi.includes('纳采');
  const marryJi = ji.includes('嫁娶') || ji.includes('结婚');
  if (marryYi && !marryJi) {
    score += 20;
    reasons.push('黄历宜嫁娶');
  } else if (marryJi) {
    score -= 30;
    reasons.push('黄历忌嫁娶');
  }

  // 2. 二十八宿
  if (xiu.info.lucky && xiu.info.marry) {
    score += 15;
    reasons.push(`${xiu.name}值日吉`);
  } else if (!xiu.info.lucky) {
    score -= 20;
    reasons.push(`${xiu.name}值日凶`);
  }

  // 3. 冲煞（与双方生肖）
  const dayZodiac = lunar.getDayZodiac(); // 当日冲的生肖，如'虎'
  if (boyBirth) {
    const boySolar = Solar.fromYmd(boyBirth);
    const boyZodiac = boySolar.getLunar().getYearZodiac();
    if (dayZodiac === boyZodiac) {
      score -= 30;
      reasons.push(`冲男方生肖(${boyZodiac})`);
    }
  }
  if (girlBirth) {
    const girlSolar = Solar.fromYmd(girlBirth);
    const girlZodiac = girlSolar.getLunar().getYearZodiac();
    if (dayZodiac === girlZodiac) {
      score -= 30;
      reasons.push(`冲女方生肖(${girlZodiac})`);
    }
  }

  // 4. 五行相生（年柱）
  if (boyBirth && girlBirth) {
    const boyYearGan = Solar.fromYmd(boyBirth).getLunar().getYearGan(); // 天干
    const girlYearGan = Solar.fromYmd(girlBirth).getLunar().getYearGan();
    const wuxing = { '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土','己':'土','庚':'金','辛':'金','壬':'水','癸':'水' };
    const boyWx = wuxing[boyYearGan];
    const girlWx = wuxing[girlYearGan];
    const dayGan = lunar.getDayGan();
    const dayWx = wuxing[dayGan];
    // 日干生年干或年干同日干为吉
    if (dayWx === boyWx || dayWx === girlWx) {
      score += 5;
      reasons.push('日干与年生人比和');
    } else if ((dayWx === '木' && boyWx === '火') || (dayWx === '火' && boyWx === '土') || 
               (dayWx === '土' && boyWx === '金') || (dayWx === '金' && boyWx === '水') ||
               (dayWx === '水' && boyWx === '木')) {
      score += 5;
      reasons.push('日干生年干');
    } else {
      // 克则减分
      score -= 5;
    }
  }

  // 5. 月忌日（农历每月初五、十四、廿三）
  const day = lunar.getDay();
  if (day === 5 || day === 14 || day === 23) {
    score -= 10;
    reasons.push('月忌日');
  }

  // 6. 杨公忌日（简单版，仅列出几个）
  const yangGong = {
    '1-13': true, '2-11': true, '3-9': true, '4-7': true, '5-5': true,
    '6-3': true, '7-1': true, '7-29': true, '8-27': true, '9-25': true,
    '10-23': true, '11-21': true, '12-19': true
  };
  const lunarMonth = lunar.getMonth();
  const lunarDay = lunar.getDay();
  if (yangGong[`${lunarMonth}-${lunarDay}`]) {
    score -= 20;
    reasons.push('杨公忌日');
  }

  score = Math.max(0, Math.min(100, score));
  return {
    date: solar.toYmd(),
    solar: solar.toYmd(),
    lunar: lunar.getDayInChinese(),
    ganzhi: lunar.getDayInGanZhi(),
    yi: yiStr,
    ji: jiStr,
    xiu: xiu.name,
    xiuLucky: xiu.info.lucky,
    score,
    reason: reasons.join('，') || '综合评估',
    type: eventType === '结婚' ? 'marry' : (eventType === '订婚' ? 'engage' : 'meet'),
    weekDay: solar.getWeek() === 0 ? 7 : solar.getWeek(), // 转换为周一~日
    weekXiu: getWeekXiu(solar)
  };
}

function getWeekXiu(solar) {
  const week = solar.getWeek(); // 0=周日
  const mapping = ['胃土雉','虚日鼠','危月燕','室火猪','壁水貐','奎木狼','娄金狗'];
  return mapping[week];
}

exports.main = async (event, context) => {
  const { action } = event;
  console.log('chooseDate 被调用, action:', action, 'event:', JSON.stringify(event));
  
  try {
    if (action === 'today') {
      const d = new Date();
      const detail = scoreDay(d, null, null, '结婚');
      console.log('today 结果:', JSON.stringify(detail));
      return { today: detail };
    }
    
    if (action === 'range') {
      const { startDate, endDate } = event;
      const start = new Date(startDate);
      const end = new Date(endDate);
      const dates = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(scoreDay(new Date(d), null, null, '结婚'));
      }
      console.log('range 结果数量:', dates.length);
      return { dates };
    }
    
    if (action === 'detail') {
      const d = new Date(event.date);
      const detail = scoreDay(d, null, null, '结婚');
      return { detail };
    }
    
    if (action === 'choose') {
      const { boyBirth, girlBirth, eventType, startDate, endDate } = event;
      const start = new Date(startDate);
      const end = new Date(endDate);
      const candidates = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const s = scoreDay(new Date(d), boyBirth, girlBirth, eventType);
        if (s.score >= 60) {
          candidates.push(s);
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      return { candidates: candidates.slice(0, 5) };
    }
    
    return { error: 'Unknown action' };
  } catch (err) {
    console.error('chooseDate 执行错误:', err.message, err.stack);
    return { error: err.message, stack: err.stack };
  }
};