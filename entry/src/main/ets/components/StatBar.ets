/**
 * 属性条：理智 / 信任 / 线索
 * 数值由页面通过 @Prop 传入，数值变化后进度条与文字同步刷新。
 */
import { Palette } from '../theme/Palette';

@Component
export struct StatBar {
  @Prop label: string = '';
  @Prop value: number = 0;
  @Prop color: string = Palette.ACCENT;

  build() {
    Row({ space: 8 }) {
      Text(this.label)
        .fontSize(11)
        .fontColor(Palette.TEXT_SECONDARY)
        .width(26)
      Stack({ alignContent: Alignment.Start }) {
        Row()
          .width('100%')
          .height(5)
          .borderRadius(3)
          .backgroundColor('rgba(255, 255, 255, 0.10)')
        Row()
          .width(this.value + '%')
          .height(5)
          .borderRadius(3)
          .backgroundColor(this.color)
          .animation({ duration: 320, curve: Curve.EaseOut })
      }
      .layoutWeight(1)
      .height(5)

      Text(this.value.toString())
        .fontSize(11)
        .fontColor(this.color)
        .width(24)
        .textAlign(TextAlign.End)
    }
    .width('100%')
  }
}
