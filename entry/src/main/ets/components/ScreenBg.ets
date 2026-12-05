/**
 * 全局背景：墨青色渐变 + 两团模糊光晕 + 细网格
 * 放在 Stack 最底层，所有页面共用，保证风格统一。
 */
import { Palette } from '../theme/Palette';

@Component
export struct ScreenBg {
  build() {
    Stack() {
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 165,
          colors: [[Palette.BG_DEEP, 0.0], [Palette.BG_MID, 0.55], [Palette.BG_DEEP, 1.0]]
        })

      // 左上暖光（灯塔）
      Circle({ width: 260, height: 260 })
        .fill(Palette.ACCENT)
        .opacity(0.12)
        .blur(70)
        .position({ x: -80, y: -60 })

      // 右下冷光（海雾）
      Circle({ width: 320, height: 320 })
        .fill(Palette.SANITY)
        .opacity(0.10)
        .blur(80)
        .position({ x: '62%', y: '58%' })
    }
    .width('100%')
    .height('100%')
  }
}
