const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: event.scene || 'detail',
      page: 'pages/detail/detail',
      width: 280,
      autoColor: false,
      lineColor: { r: 255, g: 215, b: 0 },
      isHyaline: true
    });
    return { code: result.buffer.toString('base64') };
  } catch (err) {
    return { error: err.message };
  }
};