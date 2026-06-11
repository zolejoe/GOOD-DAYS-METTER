const util = require('../../utils/util');

Page({
  data: {
    boyDate: '',
    girlDate: '',
    eventTypes: ['见家长', '订婚', '结婚'],
    eventIndex: 0,
    startDate: '',
    endDate: ''
  },
  onBoyDateChange(e) { this.setData({ boyDate: e.detail.value }); },
  onGirlDateChange(e) { this.setData({ girlDate: e.detail.value }); },
  onEventChange(e) { this.setData({ eventIndex: e.detail.value }); },
  onStartDateChange(e) { this.setData({ startDate: e.detail.value }); },
  onEndDateChange(e) { this.setData({ endDate: e.detail.value }); },

  submit() {
    const { boyDate, girlDate, eventIndex, startDate, endDate } = this.data;
    if (!boyDate || !girlDate || !startDate || !endDate) {
      wx.showToast({ title: '请填写完整', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '推算中...' });
    wx.cloud.callFunction({
      name: 'chooseDate',
      data: {
        action: 'choose',
        boyBirth: boyDate,
        girlBirth: girlDate,
        eventType: this.data.eventTypes[eventIndex],
        startDate,
        endDate
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result && res.result.candidates) {
        const app = getApp();
        app.globalData.chooseResult = res.result.candidates;
        wx.navigateBack();
      } else {
        wx.showToast({ title: '未找到合适吉日', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      // 云函数不可用时用本地计算
      const candidates = this.localChoose(boyDate, girlDate, this.data.eventTypes[eventIndex], startDate, endDate);
      if (candidates && candidates.length > 0) {
        const app = getApp();
        app.globalData.chooseResult = candidates;
        wx.navigateBack();
      } else {
        wx.showToast({ title: '推算失败', icon: 'none' });
      }
    });
  },

  localChoose(boyBirth, girlBirth, eventType, startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const candidates = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dayInfo = util.computeDayLocal(util.formatDate(new Date(d)), eventType);
      if (dayInfo.score >= 60) {
        candidates.push(dayInfo);
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, 5);
  }
});