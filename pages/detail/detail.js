const util = require('../../utils/util');

Page({
  data: {
    detail: {},
    blurBg: '',
    shareImagePath: '',
    currentDate: ''
  },

  onLoad(options) {
    const date = options.date || util.formatDate(new Date());
    this.setData({ currentDate: date });
    this.fetchDetail(date);
    this.generateBlurBg();
  },

  fetchDetail(date) {
    wx.showLoading({ title: '加载中...' });
    wx.cloud.callFunction({
      name: 'chooseDate',
      data: { action: 'detail', date: date }
    }).then(res => {
      wx.hideLoading();
      if (res.result && res.result.detail) {
        this.setData({ detail: res.result.detail, currentDate: date }, () => {
          this.drawScoreRing();
        });
      } else {
        this.setData({ detail: util.computeDayLocal(date, '结婚'), currentDate: date }, () => {
          this.drawScoreRing();
        });
      }
    }).catch(() => {
      wx.hideLoading();
      this.setData({ detail: util.computeDayLocal(date, '结婚'), currentDate: date }, () => {
        this.drawScoreRing();
      });
    });
  },

  goPrev() {
    const d = new Date(this.data.currentDate);
    d.setDate(d.getDate() - 1);
    const dateStr = util.formatDate(d);
    this.fetchDetail(dateStr);
  },

  goNext() {
    const d = new Date(this.data.currentDate);
    d.setDate(d.getDate() + 1);
    const dateStr = util.formatDate(d);
    this.fetchDetail(dateStr);
  },

  async generateBlurBg() {
    try {
      const path = await util.captureAndBlurBackground(this, 'blurCanvas');
      this.setData({ blurBg: path });
    } catch (e) { console.warn(e); }
  },

  drawScoreRing() {
    const query = wx.createSelectorQuery().in(this);
    query.select('#detailRing').node().exec(res => {
      if (!res[0]) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const size = 160;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.scale(dpr, dpr);
      const score = this.data.detail.score || 0;
      // 先清空再绘制
      ctx.clearRect(0, 0, size, size);
      // 背景圆环
      ctx.beginPath();
      ctx.arc(size/2, size/2, 56, 0, 2 * Math.PI);
      ctx.strokeStyle = '#2C2C2E';
      ctx.lineWidth = 8;
      ctx.stroke();
      // 分数圆环
      const endAngle = (score / 100) * 2 * Math.PI - 0.5 * Math.PI;
      ctx.beginPath();
      ctx.arc(size/2, size/2, 56, -0.5 * Math.PI, Math.min(endAngle, 1.5 * Math.PI));
      ctx.strokeStyle = score >= 80 ? '#30D158' : score >= 60 ? '#FFD700' : '#FF453A';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
  },

  async shareCard() {
    wx.showLoading({ title: '生成中...' });
    try {
      const sharePath = await this.drawShareImage(null);
      this.setData({ shareImagePath: sharePath });
      wx.hideLoading();
      wx.previewImage({ urls: [sharePath] });
    } catch (e) {
      wx.hideLoading();
      console.error('分享卡生成失败', e);
      wx.showToast({ title: '生成失败', icon: 'none' });
    }
  },

  async drawShareImage() {
    try {
      const res = await new Promise((resolve, reject) => {
        const query = wx.createSelectorQuery();
        query.select('#shareCanvas').fields({ node: true, size: true }).exec(res => {
          if (!res[0]) return reject('Canvas not found');
          resolve(res[0]);
        });
      });
      const canvas = res.node;
      const ctx = canvas.getContext('2d');
      const wid = 600, hei = 900;
      const dpr = wx.getSystemInfoSync().pixelRatio;
      canvas.width = Math.floor(wid * dpr);
      canvas.height = Math.floor(hei * dpr);
      ctx.scale(dpr, dpr);

      const d = this.data.detail;

      // === 素雅底色 ===
      const bg = ctx.createLinearGradient(0, 0, 0, hei);
      bg.addColorStop(0, '#F7F4EE');
      bg.addColorStop(0.5, '#F0EBE0');
      bg.addColorStop(1, '#EDE6D6');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, wid, hei);

      // === 顶部金线装饰 ===
      ctx.strokeStyle = '#C9A96E';
      ctx.lineWidth = 2;
      const decoX = 60;
      ctx.beginPath();
      ctx.moveTo(decoX, 100);
      ctx.lineTo(wid - decoX, 100);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(decoX, 108);
      ctx.lineTo(wid - decoX, 108);
      ctx.stroke();

      // === 标题 ===
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8B1A1A';
      ctx.font = '42px "PingFang SC","STKaiti",serif';
      ctx.fillText('吉 日', wid / 2, 170);
      ctx.font = '20px "PingFang SC"';
      ctx.fillStyle = '#B8860B';
      ctx.fillText('—— 良辰吉日 · 佳偶天成 ——', wid / 2, 210);

      // === 日期 ===
      ctx.fillStyle = '#1C1C1E';
      ctx.font = 'bold 52px "PingFang SC"';
      ctx.fillText(d.solar || d.date || '', wid / 2, 300);
      ctx.font = '24px "PingFang SC"';
      ctx.fillStyle = '#636366';
      ctx.fillText(`${d.lunar || ''} · ${d.ganzhi || ''}`, wid / 2, 340);

      // === 评分圈 ===
      const cx = wid / 2, cy = 430, r = 56;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#C9A96E';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#1C1C1E';
      ctx.font = 'bold 36px "PingFang SC"';
      ctx.fillText(String(d.score || ''), cx, cy + 13);

      // === 宜忌 ===
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2C2C2E';
      ctx.font = '22px "PingFang SC"';
      const labelX = 70;
      const yiLabel = '宜  ' + (d.yi || '');
      const jiLabel = '忌  ' + (d.ji || '');
      ctx.fillStyle = '#1C6B3C';
      ctx.fillText(yiLabel, labelX, 540);
      ctx.fillStyle = '#A12B2B';
      ctx.fillText(jiLabel, labelX, 575);

      // === 星宿与评语 ===
      ctx.font = '20px "PingFang SC"';
      ctx.fillStyle = '#8B7340';
      ctx.fillText(d.xiu ? `值日星宿  ${d.xiu}  ${d.xiuLucky ? '吉' : '凶'}` : '', labelX, 625);
      ctx.fillStyle = '#636366';
      ctx.font = '18px "PingFang SC"';
      ctx.fillText(d.reason || '', labelX, 665);

      // === 底部装饰线 ===
      ctx.strokeStyle = '#C9A96E';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(decoX, hei - 80);
      ctx.lineTo(wid - decoX, hei - 80);
      ctx.stroke();
      ctx.fillStyle = '#B8860B';
      ctx.font = '18px "PingFang SC"';
      ctx.textAlign = 'center';
      ctx.fillText('吉日看板 · 择吉避凶', wid / 2, hei - 50);

      const tmp = await new Promise((resolve, reject) => {
        wx.canvasToTempFilePath({ canvas, success: r => resolve(r), fail: reject });
      });
      return tmp.tempFilePath;
    } catch (e) {
      console.error('drawShareImage 失败:', e);
      throw e;
    }
  },

  goBack() { wx.navigateBack(); }
});