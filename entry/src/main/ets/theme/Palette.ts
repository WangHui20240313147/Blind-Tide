/**
 * 主题配色与统一尺寸
 * 统一在这里定义，页面里不写死颜色，保证整体风格一致（墨绿 + 潮青）。
 */
export class Palette {
  static readonly BG_DEEP: string = '#07110F';
  static readonly BG_MID: string = '#102420';
  static readonly BG_CARD: string = 'rgba(16, 36, 32, 0.74)';
  static readonly BG_CARD_SOLID: string = '#102420';
  static readonly LINE: string = 'rgba(120, 165, 150, 0.22)';
  static readonly TEXT_PRIMARY: string = '#EAF3EC';
  static readonly TEXT_SECONDARY: string = '#8AA79A';
  static readonly TEXT_DIM: string = '#5C766C';
  static readonly ACCENT: string = '#7FD9C4';
  static readonly ACCENT_DIM: string = 'rgba(127, 217, 196, 0.16)';
  static readonly SANITY: string = '#8FD3E8';
  static readonly TRUST: string = '#7FD9C4';
  static readonly CLUE: string = '#E8C97A';
  static readonly DANGER: string = '#E37E7E';
}

export class Dimens {
  static readonly PAGE_PADDING: number = 20;
  static readonly CARD_RADIUS: number = 18;
  static readonly SMALL_RADIUS: number = 10;
  static readonly GAP: number = 12;
}
