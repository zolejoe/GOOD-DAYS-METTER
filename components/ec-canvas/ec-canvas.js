// echarts-for-weixin 组件封装
const WXCanvas = require('./wx-canvas');
const echarts = require('./echarts');

Component({
  properties: {
    canvasId: { type: String, value: 'ec-canvas' },
    ec: { type: Object }
  },

  lifetimes: {
    ready() {
      if (!this.data.ec) {
        console.warn('组件需绑定 ec 变量');
        return;
      }
      if (!this.data.ec.lazyLoad) {
        this.init();
      }
    }
  },

  methods: {
    init(callback) {
      const version = wx.getSystemInfoSync().SDKVersion;
      const canUseNewCanvas = WXCanvas.compareVersion(version, '2.9.0') >= 0;
      const useNewCanvas = canUseNewCanvas;

      if (useNewCanvas) {
        this.initByNewWay(callback);
      } else {
        this.initByOldWay(callback);
      }
    },

    initByNewWay(callback) {
      const query = this.createSelectorQuery();
      query.select('.ec-canvas').fields({ node: true, size: true }).exec(res => {
        if (!res[0]) return;
        const canvasNode = res[0].node;
        this.canvasNode = canvasNode;
        const canvasDpr = wx.getSystemInfoSync().pixelRatio;
        const canvasWidth = res[0].width;
        const canvasHeight = res[0].height;

        const ctx = canvasNode.getContext('2d');
        const canvas = new WXCanvas(ctx, this.data.canvasId, true, canvasNode);
        if (echarts.setCanvasCreator) {
          echarts.setCanvasCreator(() => canvas);
        }

        if (typeof callback === 'function') {
          this.chart = callback(canvas, canvasWidth, canvasHeight, canvasDpr);
        } else if (this.data.ec && typeof this.data.ec.onInit === 'function') {
          this.chart = this.data.ec.onInit(canvas, canvasWidth, canvasHeight, canvasDpr);
        }
        this.triggerEvent('bindinit');
      });
    },

    initByOldWay(callback) {
      const ctx = wx.createCanvasContext(this.data.canvasId, this);
      const canvas = new WXCanvas(ctx, this.data.canvasId, false);
      if (echarts.setCanvasCreator) {
        echarts.setCanvasCreator(() => canvas);
      }

      const canvasDpr = wx.getSystemInfoSync().pixelRatio;
      const canvasWidth = 300;
      const canvasHeight = 300;

      if (typeof callback === 'function') {
        this.chart = callback(canvas, canvasWidth, canvasHeight, canvasDpr);
      } else if (this.data.ec && typeof this.data.ec.onInit === 'function') {
        this.chart = this.data.ec.onInit(canvas, canvasWidth, canvasHeight, canvasDpr);
      }
      this.triggerEvent('bindinit');
    },

    canvasToTempFilePath(opt) {
      if (this.canvasNode) {
        const query = this.createSelectorQuery();
        query.select('.ec-canvas').fields({ node: true, size: true }).exec(res => {
          const canvasNode = res[0].node;
          opt.canvas = canvasNode;
          wx.canvasToTempFilePath(opt);
        });
      } else {
        this._canvasToTempFilePath(opt);
      }
    },

    _canvasToTempFilePath(opt) {
      const query = this.createSelectorQuery();
      query.select('.ec-canvas').node().exec(res => {
        const canvasNode = res[0].node;
        opt.canvas = canvasNode;
        wx.canvasToTempFilePath(opt);
      });
    },

    touchStart(e) {
      if (this.chart && e.touches.length > 0) {
        const touch = e.touches[0];
        const handler = this.chart.getZr().handler;
        handler.dispatch('mousedown', { zrX: touch.x, zrY: touch.y });
        handler.dispatch('mousemove', { zrX: touch.x, zrY: touch.y });
      }
    },

    touchMove(e) {
      if (this.chart && e.touches.length > 0) {
        const touch = e.touches[0];
        this.chart.getZr().handler.dispatch('mousemove', { zrX: touch.x, zrY: touch.y });
      }
    },

    touchEnd(e) {
      if (this.chart) {
        const touch = e.changedTouches ? e.changedTouches[0] : {};
        this.chart.getZr().handler.dispatch('mouseup', { zrX: touch.x, zrY: touch.y });
        this.chart.getZr().handler.dispatch('click', { zrX: touch.x, zrY: touch.y });
      }
    }
  }
});
