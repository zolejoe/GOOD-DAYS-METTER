class WxCanvas {
  constructor(ctx, canvasId, isNew, canvasNode) {
    this.ctx = ctx;
    this.canvasId = canvasId;
    this.chart = null;
    this.isNew = isNew;
    if (isNew) {
      this.canvasNode = canvasNode;
    }
  }

  setChart(chart) {
    this.chart = chart;
  }

  getContext(contextType) {
    if (contextType === '2d') {
      return this.ctx;
    }
  }

  attachEvent() {}

  detachEvent() {}

  // 模拟 DOM canvas 的一些方法
  set width(w) {
    if (this.canvasNode) this.canvasNode.width = w;
  }
  set height(h) {
    if (this.canvasNode) this.canvasNode.height = h;
  }
  get width() {
    if (this.canvasNode) return this.canvasNode.width;
    return 0;
  }
  get height() {
    if (this.canvasNode) return this.canvasNode.height;
    return 0;
  }

  static compareVersion(v1, v2) {
    const arr1 = v1.split('.');
    const arr2 = v2.split('.');
    const len = Math.max(arr1.length, arr2.length);
    for (let i = 0; i < len; i++) {
      const a = parseInt(arr1[i] || '0');
      const b = parseInt(arr2[i] || '0');
      if (a > b) return 1;
      if (a < b) return -1;
    }
    return 0;
  }
}

module.exports = WxCanvas;
