├── miniprogram/
│   ├── app.js
│   ├── app.json
│   ├── app.wxss
│   ├── pages/
│   │   ├── index/              # 主看板
│   │   │   ├── index.js
│   │   │   ├── index.json
│   │   │   ├── index.wxml
│   │   │   └── index.wxss
│   │   ├── choose/             # 择日输入
│   │   │   ├── choose.js
│   │   │   ├── choose.json
│   │   │   ├── choose.wxml
│   │   │   └── choose.wxss
│   │   ├── detail/             # 吉日详情+分享
│   │   │   ├── detail.js
│   │   │   ├── detail.json
│   │   │   ├── detail.wxml
│   │   │   └── detail.wxss
│   │   └── reference/          # 二十八宿参考页
│   │       ├── reference.js
│   │       ├── reference.json
│   │       ├── reference.wxml
│   │       └── reference.wxss
│   ├── components/
│   │   └── ec-canvas/          # ECharts组件（使用官方）
│   │       ├── ec-canvas.js
│   │       ├── ec-canvas.json
│   │       ├── ec-canvas.wxml
│   │       └── ec-canvas.wxss
│   ├── utils/
│   │   └── util.js             # 毛玻璃背景捕获等工具
│   └── images/                 # 可放置图标等
├── cloudfunctions/
│   ├── chooseDate/             # 择日规则引擎（无AI）
│   │   ├── index.js
│   │   ├── package.json
│   │   └── xiuCalculator.js    # 二十八宿算法
│   └── getWxaCode/             # 小程序码生成
│       ├── index.js
│       └── package.json
└── project.config.json