App({
  onLaunch() {
    wx.cloud.init({
      env: 'balabal', // 替换为你的云环境ID
      traceUser: true
    });
  },
  globalData: {
    chooseResult: [] // 存放择日结果
  }
});
