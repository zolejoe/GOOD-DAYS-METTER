const XIU_DATA = [
  { name: '角木蛟', lucky: true,  marry: true },
  { name: '亢金龙', lucky: false, marry: false },
  { name: '氐土貉', lucky: true,  marry: true },
  { name: '房日兔', lucky: true,  marry: true },
  { name: '心月狐', lucky: false, marry: false },
  { name: '尾火虎', lucky: true,  marry: true },
  { name: '箕水豹', lucky: false, marry: true },
  { name: '斗木獬', lucky: true,  marry: true },
  { name: '牛金牛', lucky: false, marry: false },
  { name: '女土蝠', lucky: false, marry: false },
  { name: '虚日鼠', lucky: false, marry: false },
  { name: '危月燕', lucky: false, marry: false },
  { name: '室火猪', lucky: true,  marry: true },
  { name: '壁水貐', lucky: true,  marry: true },
  { name: '奎木狼', lucky: false, marry: false },
  { name: '娄金狗', lucky: true,  marry: true },
  { name: '胃土雉', lucky: false, marry: false },
  { name: '昴日鸡', lucky: false, marry: false },
  { name: '毕月乌', lucky: true,  marry: true },
  { name: '觜火猴', lucky: false, marry: false },
  { name: '参水猿', lucky: false, marry: false },
  { name: '井木犴', lucky: false, marry: false },
  { name: '鬼金羊', lucky: false, marry: false },
  { name: '柳土獐', lucky: true,  marry: true },
  { name: '星日马', lucky: true,  marry: true },
  { name: '张月鹿', lucky: true,  marry: true },
  { name: '翼火蛇', lucky: false, marry: false },
  { name: '轸水蚓', lucky: true,  marry: true }
];

// 星期歌诀：星期一至星期日固定对应
const WEEK_SONG = [
  { week: 1, xiu: '虚日鼠', lucky: false, desc: '虚星造作主灾殃，男女婚嫁不宜当' },
  { week: 2, xiu: '危月燕', lucky: false, desc: '危星造作最凶险，婚姻嫁娶主伤亡' },
  { week: 3, xiu: '室火猪', lucky: true,  desc: '室星造作主荣华，婚姻嫁娶大吉昌' },
  { week: 4, xiu: '壁水貐', lucky: true,  desc: '壁星造作旺蚕桑，嫁娶婚姻大吉昌' },
  { week: 5, xiu: '奎木狼', lucky: false, desc: '奎星造作主灾殃，婚姻嫁娶不宜良' },
  { week: 6, xiu: '娄金狗', lucky: true,  desc: '娄星造作主丰盈，嫁娶婚姻宜吉昌' },
  { week: 0, xiu: '胃土雉', lucky: false, desc: '胃星造作主孤凉，婚姻嫁娶主离乡' }
];

module.exports = { XIU_DATA, WEEK_SONG };