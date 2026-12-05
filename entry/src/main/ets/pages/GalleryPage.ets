/**
 * 结局图鉴 + 成就页
 * 数据来自跨存档的 PlayerProfile：删档不会清空图鉴，鼓励反复通关。
 */
import { router, promptAction } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { Palette, Dimens } from '../theme/Palette';
import { ScreenBg } from '../components/ScreenBg';
import { GameService } from '../service/GameService';
import { PlayerProfile } from '../model/PlayerProfile';
import { EndingDef } from '../model/StoryTypes';
import { ACHIEVEMENTS, AchievementDef } from '../model/Achievement';

@Entry
@Component
struct GalleryPage {
  @State endings: EndingDef[] = [];
  @State profile: PlayerProfile = new PlayerProfile();

  aboutToAppear(): void {
    this.load();
  }

  onPageShow(): void {
    this.load();
  }

  private async load(): Promise<void> {
    this.endings = GameService.getInstance().getEngine().allEndings();
    try {
      this.profile = await GameService.getInstance().loadProfile();
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '读取档案失败：' + err.code });
    }
  }

  private unlockedCount(): number {
    return this.profile.unlockedEndings.length;
  }

  @Builder
  endingCard(item: EndingDef) {
    Column({ space: 8 }) {
      Row() {
        Text(item.rank)
          .fontSize(11)
          .fontColor(this.profile.hasEnding(item.id) ? Palette.BG_DEEP : Palette.TEXT_DIM)
          .width(22)
          .height(22)
          .textAlign(TextAlign.Center)
          .borderRadius(11)
          .backgroundColor(this.profile.hasEnding(item.id) ? Palette.ACCENT : 'rgba(93, 122, 128, 0.18)')
        Blank()
        Text('0' + item.no)
          .fontSize(10)
          .fontColor(Palette.TEXT_DIM)
      }
      .width('100%')

      Text(this.profile.hasEnding(item.id) ? item.title : '？？？')
        .fontSize(16)
        .fontWeight(FontWeight.Medium)
        .fontColor(this.profile.hasEnding(item.id) ? Palette.TEXT_PRIMARY : Palette.TEXT_DIM)

      Text(this.profile.hasEnding(item.id) ? item.summary : '尚未抵达的结局。换一种选择，也许雾会散开一点。')
        .fontSize(11)
        .lineHeight(18)
        .fontColor(this.profile.hasEnding(item.id) ? Palette.TEXT_SECONDARY : Palette.TEXT_DIM)
        .maxLines(4)
        .textOverflow({ overflow: TextOverflow.Ellipsis })
    }
    .width('100%')
    .padding(14)
    .borderRadius(Dimens.CARD_RADIUS)
    .backgroundColor(this.profile.hasEnding(item.id) ? Palette.BG_CARD : 'rgba(18, 48, 58, 0.30)')
    .border({
      width: 1,
      color: this.profile.hasEnding(item.id) ? 'rgba(242, 181, 99, 0.35)' : Palette.LINE
    })
    .alignItems(HorizontalAlign.Start)
  }

  @Builder
  achievementRow(item: AchievementDef) {
    Row({ space: 10 }) {
      Text(this.profile.hasAchievement(item.id) ? '✦' : '◇')
        .fontSize(14)
        .fontColor(this.profile.hasAchievement(item.id) ? Palette.ACCENT : Palette.TEXT_DIM)
      Column({ space: 2 }) {
        Text(item.title)
          .fontSize(13)
          .fontColor(this.profile.hasAchievement(item.id) ? Palette.TEXT_PRIMARY : Palette.TEXT_DIM)
        Text(item.desc)
          .fontSize(10)
          .fontColor(Palette.TEXT_DIM)
      }
      .alignItems(HorizontalAlign.Start)
      .layoutWeight(1)
    }
    .width('100%')
    .padding({ top: 10, bottom: 10 })
  }

  build() {
    Stack() {
      ScreenBg()

      Column() {
        Row() {
          Text('◀')
            .fontSize(16)
            .fontColor(Palette.TEXT_SECONDARY)
            .width(30)
            .onClick(() => {
              router.back();
            })
          Text('结 局 图 鉴')
            .fontSize(15)
            .letterSpacing(2)
            .fontColor(Palette.TEXT_PRIMARY)
          Blank()
          Text(this.unlockedCount() + ' / ' + this.endings.length)
            .fontSize(12)
            .fontColor(Palette.ACCENT)
        }
        .width('100%')
        .padding({ top: 14, bottom: 10 })

        Scroll() {
          Column({ space: 12 }) {
            Row() {
              this.summaryCell(this.unlockedCount().toString(), '已解锁结局')
              this.summaryCell(this.profile.playthroughs.toString(), '通关次数')
              this.summaryCell(this.profile.bestProgress + '%', '最高探索度')
            }
            .width('100%')
            .padding(14)
            .borderRadius(Dimens.CARD_RADIUS)
            .backgroundColor('rgba(18, 48, 58, 0.45)')
            .border({ width: 1, color: Palette.LINE })

            ForEach(this.endings, (item: EndingDef) => {
              this.endingCard(item)
            }, (item: EndingDef) => item.id)

            Text('成 就')
              .fontSize(12)
              .letterSpacing(2)
              .fontColor(Palette.TEXT_SECONDARY)
              .width('100%')
              .margin({ top: 10 })

            Column() {
              ForEach(ACHIEVEMENTS, (item: AchievementDef) => {
                this.achievementRow(item)
              }, (item: AchievementDef) => item.id)
            }
            .width('100%')
            .padding({ left: 14, right: 14 })
            .borderRadius(Dimens.CARD_RADIUS)
            .backgroundColor('rgba(18, 48, 58, 0.45)')
            .border({ width: 1, color: Palette.LINE })

            Text('图鉴与成就保存在独立的玩家档案中，删除存档不会清空。')
              .fontSize(10)
              .fontColor(Palette.TEXT_DIM)
              .width('100%')
              .margin({ top: 4, bottom: 24 })
          }
          .width('100%')
        }
        .layoutWeight(1)
        .scrollBar(BarState.Off)
        .align(Alignment.Top)
      }
      .width('100%')
      .height('100%')
      .padding({ left: Dimens.PAGE_PADDING, right: Dimens.PAGE_PADDING })
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Palette.BG_DEEP)
  }

  @Builder
  summaryCell(value: string, label: string) {
    Column({ space: 3 }) {
      Text(value)
        .fontSize(17)
        .fontWeight(FontWeight.Medium)
        .fontColor(Palette.ACCENT)
      Text(label)
        .fontSize(10)
        .fontColor(Palette.TEXT_DIM)
    }
    .layoutWeight(1)
  }
}
