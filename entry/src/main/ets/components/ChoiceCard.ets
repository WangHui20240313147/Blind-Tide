/**
 * 选项卡片（自定义组件）
 * 未满足条件时置灰并显示锁定原因，点击无效果；
 * 满足条件时点击触发 onPick，由页面调用 StoryEngine.choose()。
 */
import { Palette, Dimens } from '../theme/Palette';

@Component
export struct ChoiceCard {
  @Prop index: number = 0;
  @Prop text: string = '';
  @Prop tip: string = '';
  @Prop unlocked: boolean = true;
  @Prop reason: string = '';

  onPick: () => void = () => {
  };

  private letter(): string {
    const letters: string[] = ['A', 'B', 'C', 'D', 'E'];
    if (this.index >= 0 && this.index < letters.length) {
      return letters[this.index];
    }
    return '·';
  }

  build() {
    Row({ space: 12 }) {
      Text(this.letter())
        .fontSize(13)
        .fontWeight(FontWeight.Medium)
        .fontColor(this.unlocked ? Palette.ACCENT : Palette.TEXT_DIM)
        .width(26)
        .height(26)
        .textAlign(TextAlign.Center)
        .borderRadius(13)
        .backgroundColor(this.unlocked ? Palette.ACCENT_DIM : 'rgba(93, 122, 128, 0.12)')

      Column({ space: 4 }) {
        Text(this.text)
          .fontSize(15)
          .fontColor(this.unlocked ? Palette.TEXT_PRIMARY : Palette.TEXT_DIM)
          .lineHeight(22)
          .width('100%')
        if (this.unlocked && this.tip !== '') {
          Text(this.tip)
            .fontSize(11)
            .fontColor(Palette.TEXT_SECONDARY)
            .width('100%')
        }
        if (!this.unlocked) {
          Text('🔒 ' + this.reason)
            .fontSize(11)
            .fontColor(Palette.DANGER)
            .width('100%')
        }
      }
      .layoutWeight(1)
      .alignItems(HorizontalAlign.Start)
    }
    .width('100%')
    .padding(14)
    .borderRadius(Dimens.SMALL_RADIUS)
    .backgroundColor(this.unlocked ? Palette.BG_CARD : 'rgba(18, 48, 58, 0.35)')
    .border({ width: 1, color: this.unlocked ? Palette.LINE : 'rgba(93, 122, 128, 0.14)' })
    .opacity(this.unlocked ? 1 : 0.62)
    .onClick(() => {
      if (this.unlocked) {
        this.onPick();
      }
    })
  }
}
