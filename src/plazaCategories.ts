// 首页快捷分类的顺序与筛选条件。公开目录另外提供动态合集及玩法。
export const shortcuts = [
  { field: 'listing', value: 'featured', label: 'plazaFeatured' },
  { field: 'stage', value: 'preschool', label: 'plazaPreschool' },
  { field: 'contentType', value: 'picture-book', label: 'plazaBooks' },
  { field: 'contentType', value: 'interactive-simulation', label: 'plazaLessons' },
  { field: 'contentType', value: 'three-d-demo', label: 'plazaDemo' },
  { field: 'contentType', value: 'knowledge-game', label: 'plazaGames' },
  { field: 'section', value: 'lab', label: 'plazaLab' },
  { field: 'contentType', value: 'animation', label: 'plazaAnimation' },
  { field: 'section', value: 'practice', label: 'plazaPractice' },
  { field: 'topic', value: 'chinese', label: 'plazaChinese' },
  { field: 'topic', value: 'mathematics', label: 'plazaMath' },
  { field: 'topic', value: 'foreign-language', label: 'plazaLanguages' },
  { field: 'topic', value: 'science-introduction', label: 'plazaScience' },
  { field: 'topic', value: 'physics', label: 'plazaPhysics' },
  { field: 'topic', value: 'chemistry', label: 'plazaChemistry' },
  { field: 'topic', value: 'biology', label: 'plazaBiology' },
  { field: 'section', value: 'tech', label: 'plazaTech' },
] as const;

export interface Category {
  field: typeof shortcuts[number]['field'];
  value: string;
}

export function shortcutFor(field: string, value: string) {
  return shortcuts.find(item => item.field === field && item.value === value);
}
