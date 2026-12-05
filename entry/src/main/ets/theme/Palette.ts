/**
 * 主题配色与统一尺寸
 * 统一在这里定义，页面里不写死颜色，保证整体风格一致（墨青 + 暖光）。
 */
export class Palette {
  static readonly BG_DEEP: string = '#0B1A20';
  static readonly BG_MID: string = '#12303A';
  static readonly BG_CARD: string = 'rgba(18, 48, 58, 0.72)';
  static readonly BG_CARD_SOLID: string = '#132E37';
  static readonly LINE: string = 'rgba(143, 174, 180, 0.22)';
  static readonly TEXT_PRIMARY: string = '#E8F1F2';
  static readonly TEXT_SECONDARY: string = '#8FAEB4';
  static readonly TEXT_DIM: string = '#5D7A80';
  static readonly ACCENT: string = '#F2B563';
  static readonly ACCENT_DIM: string = 'rgba(242, 181, 99, 0.16)';
  static readonly SANITY: string = '#7EC8E3';
  static readonly TRUST: string = '#F2B563';
  static readonly CLUE: string = '#9BE39B';
  static readonly DANGER: string = '#E37E7E';
}

export class Dimens {
  static readonly PAGE_PADDING: number = 20;
  static readonly CARD_RADIUS: number = 18;
  static readonly SMALL_RADIUS: number = 10;
  static readonly GAP: number = 12;
}
