const XIU_NAMES = [
  '角木蛟','亢金龙','氐土貉','房日兔','心月狐','尾火虎','箕水豹',
  '斗木獬','牛金牛','女土蝠','虚日鼠','危月燕','室火猪','壁水貐',
  '奎木狼','娄金狗','胃土雉','昴日鸡','毕月乌','觜火猴','参水猿',
  '井木犴','鬼金羊','柳土獐','星日马','张月鹿','翼火蛇','轸水蚓'
];

const XIU_INFO = {
  '角木蛟': { lucky: true, marry: true },
  '亢金龙': { lucky: false, marry: false },
  '氐土貉': { lucky: true, marry: true },
  '房日兔': { lucky: true, marry: true },
  '心月狐': { lucky: false, marry: false },
  '尾火虎': { lucky: true, marry: true },
  '箕水豹': { lucky: false, marry: true },
  '斗木獬': { lucky: true, marry: true },
  '牛金牛': { lucky: false, marry: false },
  '女土蝠': { lucky: false, marry: false },
  '虚日鼠': { lucky: false, marry: false },
  '危月燕': { lucky: false, marry: false },
  '室火猪': { lucky: true, marry: true },
  '壁水貐': { lucky: true, marry: true },
  '奎木狼': { lucky: false, marry: false },
  '娄金狗': { lucky: true, marry: true },
  '胃土雉': { lucky: false, marry: false },
  '昴日鸡': { lucky: false, marry: false },
  '毕月乌': { lucky: true, marry: true },
  '觜火猴': { lucky: false, marry: false },
  '参水猿': { lucky: false, marry: false },
  '井木犴': { lucky: false, marry: false },
  '鬼金羊': { lucky: false, marry: false },
  '柳土獐': { lucky: true, marry: true },
  '星日马': { lucky: true, marry: true },
  '张月鹿': { lucky: true, marry: true },
  '翼火蛇': { lucky: false, marry: false },
  '轸水蚓': { lucky: true, marry: true }
};

function getXiu(dateStr) {
  const d = new Date(dateStr);
  const base = new Date(1900, 0, 1);
  const diff = Math.floor((d - base) / (1000 * 60 * 60 * 24));
  const index = ((diff % 28) + 28) % 28;
  const name = XIU_NAMES[index];
  return { index, name, info: XIU_INFO[name] };
}

module.exports = { getXiu };