App({
  onLaunch() {
    wx.cloud.init({
      env: 'weiting-cloud-d2g9hkewu873c5f15', // 替换为你的云环境ID
      traceUser: true
    });
  },
  globalData: {
    chooseResult: [] // 存放择日结果
  }
});