const util = require('../utils/util');
const app = getApp();

Page({
  data: {
    selectedDay: {},
    selectedDate: '',
    dates: [],
    activeTab: 'all',
    filteredDates: [],
    // 日历相关
    calendarYear: 0,
    calendarMonth: 0,
    calendarWeeks: [],
    weekDays: ['一', '二', '三', '四', '五', '六', '日'],
    monthScoreMap: {}  // key: 'MM-DD' → score
  },

  onLoad() {
    // 1. 先渲染本地数据（立即显示界面）
    const todayStr = util.formatDate(new Date());
    const localToday = util.computeDayLocal(todayStr, '结婚');
    if (!localToday.solar) localToday.solar = localToday.date || todayStr;
    this.setData({
      selectedDay: localToday,
      selectedDate: todayStr
    });
    
    // 2. 异步加载数据（不阻塞界面）
    setTimeout(() => {
      this.fetchDay(todayStr);
      this.fetchDates();
      this.initCalendar();
    }, 100);
  },

  onReady() {
    this.drawScoreRing();
    this.drawTrendChart();
  },

  async generateBlurBackground() {
    try {
      const path = await util.captureAndBlurBackground(this, 'blurCanvas');
      this.setData({ blurBgPath: path });
    } catch (e) {
      console.warn('毛玻璃背景生成失败', e);
    }
  },

  // ========== 选中某天，获取数据并刷新卡片 ==========
  fetchDay(dateStr) {
    // 先立即显示本地计算结果（毫秒级）
    const localData = util.computeDayLocal(dateStr, '结婚');
    if (!localData.solar) localData.solar = localData.date || dateStr;
    this.setData({ selectedDay: localData, selectedDate: dateStr }, () => {
      this.drawScoreRing();
      this.buildCalendar();
    });
    // 然后异步尝试云函数（后台悄悄更新更精确的数据）
    wx.cloud.callFunction({
      name: 'chooseDate',
      data: { action: 'detail', date: dateStr }
    }).then(res => {
      if (res.result && res.result.detail) {
        let cloudData = res.result.detail;
        if (!cloudData.solar) cloudData.solar = cloudData.date || dateStr;
        this.setData({ selectedDay: cloudData, selectedDate: dateStr }, () => {
          this.drawScoreRing();
        });
      }
    }).catch(() => {
      // 云函数失败也无所谓，本地数据已经显示了
    });
  },

  fetchDates() {
    // 本地计算 3 个月数据（减少内存占用）
    const today = new Date();
    const start = util.formatDate(today);
    const endDate = new Date(today);
    endDate.setMonth(endDate.getMonth() + 3); // 只拉 3 个月
    const end = util.formatDate(endDate);
    const localDates = util.computeRangeLocal(start, end);
    this.setData({ dates: localDates });
    this.filterDates();
    // 建立当月评分映射
    const monthPrefix = start.substring(0, 7);
    const map = {};
    localDates.filter(d => d.date && d.date.startsWith(monthPrefix)).forEach(d => {
      map[d.date.substring(5)] = d.score;
    });
    this.setData({ monthScoreMap: map }, () => this.buildCalendar());
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.key;
    this.setData({ activeTab: tab });
    this.filterDates();
  },

  filterDates() {
    let { dates, activeTab } = this.data;
    let filtered = dates;
    if (activeTab !== 'all') {
      filtered = dates.filter(d => d.type === activeTab);
    }
    filtered.sort((a, b) => b.score - a.score);
    this.setData({ filteredDates: filtered.slice(0, 10) });
  },

  initChart(canvas, width, height, dpr) {
    const chart = echarts.init(canvas, null, {
      width: width, height: height, devicePixelRatio: dpr
    });
    canvas.setChart(chart);
    this.chart = chart;
    this.updateChart();
    return chart;
  },

  updateChart() {
    if (!this.chart) return;
    const dates = this.data.dates;
    if (!dates.length) return;
    const scores = dates.map(d => d.score);
    const labels = dates.map(d => d.date.substring(5));

    this.chart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 20, right: 20, top: 20, bottom: 20 },
      xAxis: {
        type: 'category', data: labels,
        axisLine: { lineStyle: { color: '#3A3A3C' } },
        axisLabel: { color: '#8E8E93', fontSize: 10 }
      },
      yAxis: {
        type: 'value', min: 0, max: 100,
        splitLine: { lineStyle: { color: '#2C2C2E' } },
        axisLabel: { color: '#8E8E93' }
      },
      series: [{
        data: scores, type: 'line', smooth: true, symbol: 'none',
        lineStyle: { color: '#30D158' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0,0,0,1,[
            {offset:0, color:'rgba(48,209,88,0.4)'},
            {offset:1, color:'rgba(48,209,88,0)'}
          ])
        }
      }]
    });
  },

  // ========== 月历日历 ==========
  initCalendar() {
    const now = new Date();
    this.setData({
      calendarYear: now.getFullYear(),
      calendarMonth: now.getMonth() + 1
    });
    this.fetchMonthScores();
  },

  buildCalendar() {
    const { calendarYear, calendarMonth, monthScoreMap } = this.data;
    const firstDay = new Date(calendarYear, calendarMonth - 1, 1);
    const lastDay = new Date(calendarYear, calendarMonth, 0);
    const daysInMonth = lastDay.getDate();
    // 周一=1, 周日=7，起始星期几（0=周日→调整为 7=周日）
    let startWeekDay = firstDay.getDay();
    startWeekDay = startWeekDay === 0 ? 7 : startWeekDay;

    const weeks = [];
    let week = [];

    // 填充上月末尾的空白格
    const prevMonthLastDay = new Date(calendarYear, calendarMonth - 1, 0).getDate();
    for (let i = startWeekDay - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;
      week.push({ day, month: 'prev', dateStr: this.makeDateStr(calendarYear, calendarMonth - 1, day) });
    }

    // 填充本月日期
    for (let d = 1; d <= daysInMonth; d++) {
      week.push({ day: d, month: 'curr', dateStr: this.makeDateStr(calendarYear, calendarMonth, d) });
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }

    // 填充下月开头的空白格
    if (week.length > 0) {
      let nextDay = 1;
      while (week.length < 7) {
        week.push({ day: nextDay, month: 'next', dateStr: this.makeDateStr(calendarYear, calendarMonth + 1, nextDay) });
        nextDay++;
      }
      weeks.push(week);
    }

    // 为每个格子附加评分和选中态
    const enriched = weeks.map(w => w.map(cell => ({
      ...cell,
      score: monthScoreMap[cell.dateStr.substring(5)] || null,
      isToday: cell.dateStr === util.formatDate(new Date()),
      isSelected: cell.dateStr === this.data.selectedDate
    })));

    this.setData({ calendarWeeks: enriched });
  },

  makeDateStr(year, month, day) {
    // 处理月份溢出
    const d = new Date(year, month - 1, day);
    return util.formatDate(d);
  },

  prevMonth() {
    let { calendarYear, calendarMonth } = this.data;
    if (calendarMonth === 1) {
      calendarYear--;
      calendarMonth = 12;
    } else {
      calendarMonth--;
    }
    this.setData({ calendarYear, calendarMonth });
    this.fetchMonthScores();
  },

  nextMonth() {
    let { calendarYear, calendarMonth } = this.data;
    if (calendarMonth === 12) {
      calendarYear++;
      calendarMonth = 1;
    } else {
      calendarMonth++;
    }
    this.setData({ calendarYear, calendarMonth });
    this.fetchMonthScores();
  },

  fetchMonthScores() {
    const { calendarYear, calendarMonth } = this.data;
    const start = util.formatDate(new Date(calendarYear, calendarMonth - 1, 1));
    const end = util.formatDate(new Date(calendarYear, calendarMonth, 0));
    
    // 1. 先用本地计算（立即显示）
    const localDates = util.computeRangeLocal(start, end);
    const map = {};
    localDates.forEach(d => { map[d.date.substring(5)] = d.score; });
    this.setData({ monthScoreMap: map }, () => this.buildCalendar());
    
    // 2. 异步尝试云函数（覆盖更精确数据）
    wx.cloud.callFunction({
      name: 'chooseDate',
      data: { action: 'range', startDate: start, endDate: end }
    }).then(res => {
      if (res.result && res.result.dates && res.result.dates.length > 0) {
        const cloudMap = {};
        res.result.dates.forEach(d => { cloudMap[d.date.substring(5)] = d.score; });
        this.setData({ monthScoreMap: cloudMap }, () => this.buildCalendar());
      }
    }).catch(() => { /* 本地数据已显示，无需处理 */ });
  },

  onCalendarDayTap(e) {
    const dateStr = e.currentTarget.dataset.date;
    if (dateStr) {
      this.setData({ selectedDate: dateStr });
      this.fetchDay(dateStr);
    }
  },

  // ========== 原有方法 ==========

  drawScoreRing() {
    const query = wx.createSelectorQuery().in(this);
    query.select('#scoreRing').node().exec(res => {
      if (!res[0]) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const size = 88;
      canvas.width = Math.floor(size * dpr);
      canvas.height = Math.floor(size * dpr);
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);
      const score = this.data.selectedDay.score || 0;
      const cx = size / 2, cy = size / 2, r = 32;
      // 背景环
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.strokeStyle = '#2C2C2E';
      ctx.lineWidth = 5;
      ctx.stroke();
      // 进度环
      const end = (score / 100) * 2 * Math.PI - 0.5 * Math.PI;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.5 * Math.PI, Math.min(end, 1.5 * Math.PI));
      ctx.strokeStyle = score >= 80 ? '#30D158' : score >= 60 ? '#FFD700' : '#FF453A';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
  },

  // ========== 走势图 ==========
  drawTrendChart() {
    const dates = this.data.dates;
    if (!dates || dates.length < 2) return;
    const query = wx.createSelectorQuery().in(this);
    query.select('#trendChart').fields({ node: true, size: true }).exec(res => {
      if (!res[0]) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const cw = res[0].width || 300;
      const ch = res[0].height || 180;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cw, ch);
  
      const pad = { t: 15, r: 10, b: 20, l: 30 };
      const plotW = cw - pad.l - pad.r;
      const plotH = ch - pad.t - pad.b;
      const scores = dates.map(d => d.score);
      const maxScore = Math.max(...scores, 60);
      const minScore = Math.min(...scores, 40);
      const range = maxScore - minScore || 1;
  
      // 网格线
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(cw - pad.r, y);
        ctx.stroke();
      }
  
      // 绘图
      ctx.beginPath();
      const stepX = plotW / (scores.length - 1 || 1);
      scores.forEach((s, i) => {
        const x = pad.l + stepX * i;
        const y = pad.t + (1 - (s - minScore) / range) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#30D158';
      ctx.lineWidth = 2;
      ctx.stroke();
  
      // 面积填充
      ctx.lineTo(pad.l + stepX * (scores.length - 1), pad.t + plotH);
      ctx.lineTo(pad.l, pad.t + plotH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(48,209,88,0.08)';
      ctx.fill();
  
      // 高/低分标记
      const maxI = scores.indexOf(maxScore);
      const minI = scores.indexOf(minScore);
      const highX = pad.l + stepX * maxI;
      const highY = pad.t + (1 - (maxScore - minScore) / range) * plotH;
      const lowX = pad.l + stepX * minI;
      const lowY = pad.t + (1 - (minScore - minScore) / range) * plotH;
  
      ctx.beginPath();
      ctx.arc(highX, highY, 4, 0, 2 * Math.PI);
      ctx.fillStyle = '#30D158';
      ctx.fill();
      ctx.font = '18px "PingFang SC"';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#30D158';
      ctx.fillText(`高 ${maxScore}`, highX, highY - 12);
  
      ctx.beginPath();
      ctx.arc(lowX, lowY, 4, 0, 2 * Math.PI);
      ctx.fillStyle = '#FF453A';
      ctx.fill();
      ctx.fillStyle = '#FF453A';
      ctx.fillText(`低 ${minScore}`, lowX, lowY - 12);
  
      // 保存数据用于点击
      this._trendData = { scores, stepX, pad, minScore, range, dates, plotH };
    });
  },
  
  onTrendTap(e) {
    const td = this._trendData;
    if (!td) return;
    const x = e.detail.x || (e.touches && e.touches[0] && e.touches[0].x) || 0;
    const idx = Math.round((x - td.pad.l) / td.stepX);
    if (idx < 0 || idx >= td.dates.length) return;
    const dateStr = td.dates[idx].date;
    if (dateStr) {
      this.setData({ selectedDate: dateStr });
      this.fetchDay(dateStr);
    }
  },

  goDetail(e) {
    const date = e.currentTarget.dataset.date || this.data.selectedDate;
    wx.navigateTo({ url: `/pages/detail/detail?date=${date}` });
  },

  onListTap(e) {
    const dateStr = e.currentTarget.dataset.date;
    if (dateStr) {
      this.setData({ selectedDate: dateStr });
      this.fetchDay(dateStr);
    }
  },

  goReference() {
    wx.navigateTo({ url: '/pages/reference/reference' });
  }
});
