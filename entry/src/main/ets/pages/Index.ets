/**
 * 首页：标题 / 继续旅程 / 开始新的旅程 / 存档 / 结局图鉴 / 关于
 * 交互：有自动存档时显示「继续」，避免玩家误覆盖进度。
 */
import { router, promptAction } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { Palette, Dimens } from '../theme/Palette';
import { ScreenBg } from '../components/ScreenBg';
import { GameService } from '../service/GameService';

interface StoryParams {
  mode: string;
  slot: number;
}

@Entry
@Component
struct Index {
  @State hasSave: boolean = false;
  @State lightOn: boolean = true;
  private lightTimer: number = -1;

  aboutToAppear(): void {
    this.refreshSave();
    // 灯塔呼吸灯：每 1.6s 切换一次透明度
    this.lightTimer = setInterval(() => {
      this.lightOn = !this.lightOn;
    }, 1600);
  }

  aboutToDisappear(): void {
    if (this.lightTimer >= 0) {
      clearInterval(this.lightTimer);
      this.lightTimer = -1;
    }
  }

  onPageShow(): void {
    this.refreshSave();
  }

  private async refreshSave(): Promise<void> {
    try {
      this.hasSave = await GameService.getInstance().hasAutoSave();
    } catch (e) {
      this.hasSave = false;
    }
  }

  private gotoStory(mode: string, slot: number): void {
    const params: StoryParams = { mode: mode, slot: slot };
    router.pushUrl({ url: 'pages/StoryPage', params: params }).catch((err: BusinessError) => {
      promptAction.showToast({ message: '页面跳转失败：' + err.code });
    });
  }

  private confirmNewGame(): void {
    if (!this.hasSave) {
      this.gotoStory('new', -1);
      return;
    }
    AlertDialog.show({
      title: '开始新的旅程',
      message: '当前有一份自动存档，开始新游戏不会删除它，但进度会从头开始。确定吗？',
      primaryButton: {
        value: '取消',
        action: () => {
        }
      },
      secondaryButton: {
        value: '开始',
        fontColor: Palette.ACCENT,
        action: () => {
          this.gotoStory('new', -1);
        }
      }
    });
  }

  @Builder
  titleButton(label: string, sub: string, primary: boolean, action: () => void) {
    Column({ space: 4 }) {
      Text(label)
        .fontSize(17)
        .fontWeight(primary ? FontWeight.Medium : FontWeight.Normal)
        .fontColor(primary ? Palette.BG_DEEP : Palette.TEXT_PRIMARY)
      if (sub !== '') {
        Text(sub)
          .fontSize(11)
          .fontColor(primary ? 'rgba(11, 26, 32, 0.62)' : Palette.TEXT_DIM)
      }
    }
    .width('100%')
    .padding({ top: 14, bottom: 14 })
    .borderRadius(Dimens.SMALL_RADIUS)
    .backgroundColor(primary ? Palette.ACCENT : 'rgba(18, 48, 58, 0.55)')
    .border({ width: primary ? 0 : 1, color: Palette.LINE })
    .onClick(action)
  }

  build() {
    Stack() {
      ScreenBg()

      Column() {
        // 顶部标识
        Row({ space: 8 }) {
          Circle({ width: 8, height: 8 })
            .fill(Palette.ACCENT)
            .opacity(this.lightOn ? 1.0 : 0.25)
          Text('INTERACTIVE FICTION · 2026')
            .fontSize(10)
            .letterSpacing(2)
            .fontColor(Palette.TEXT_DIM)
        }
        .width('100%')
        .justifyContent(FlexAlign.Start)
        .margin({ top: 24 })

        Blank()

        // 标题区
        Column({ space: 6 }) {
          Text('雾港回声')
            .fontSize(52)
            .fontWeight(FontWeight.Bold)
            .letterSpacing(6)
            .fontColor(Palette.TEXT_PRIMARY)
          Text('ECHOES OF MIST HARBOR')
            .fontSize(11)
            .letterSpacing(3)
            .fontColor(Palette.ACCENT)
            .opacity(0.85)
          Divider()
            .width(56)
            .strokeWidth(1)
            .color(Palette.ACCENT)
            .margin({ top: 14, bottom: 14 })
          Text('一封来自三年前的信，\n一座不肯熄灯的塔。')
            .fontSize(14)
            .lineHeight(24)
            .textAlign(TextAlign.Center)
            .fontColor(Palette.TEXT_SECONDARY)
        }
        .width('100%')
        .alignItems(HorizontalAlign.Center)

        Blank()

        // 数据概览
        Row() {
          this.statCell('5', '结局')
          Divider().vertical(true).height(22).color(Palette.LINE)
          this.statCell('3', '属性')
          Divider().vertical(true).height(22).color(Palette.LINE)
          this.statCell('42', '剧情节点')
        }
        .width('100%')
        .justifyContent(FlexAlign.Center)
        .margin({ bottom: 26 })

        // 按钮组
        Column({ space: 10 }) {
          if (this.hasSave) {
            this.titleButton('继续旅程', '读到上次停下的那一句', true, () => this.gotoStory('continue', -1))
          } else {
            this.titleButton('开始新的旅程', '雾里没有回头路', true, () => this.gotoStory('new', -1))
          }
          if (this.hasSave) {
            this.titleButton('开始新的旅程', '从头再走一次', false, () => this.confirmNewGame())
          } else {
            this.titleButton('读取存档', '三个手动存档位', false, () => {
              router.pushUrl({ url: 'pages/ArchivePage' });
            })
          }
          Row({ space: 10 }) {
            Column() {
              Text('结局图鉴').fontSize(14).fontColor(Palette.TEXT_PRIMARY)
            }
            .layoutWeight(1)
            .height(44)
            .justifyContent(FlexAlign.Center)
            .borderRadius(Dimens.SMALL_RADIUS)
            .backgroundColor('rgba(18, 48, 58, 0.55)')
            .border({ width: 1, color: Palette.LINE })
            .onClick(() => {
              router.pushUrl({ url: 'pages/GalleryPage' });
            })

            Column() {
              Text('关于').fontSize(14).fontColor(Palette.TEXT_PRIMARY)
            }
            .layoutWeight(1)
            .height(44)
            .justifyContent(FlexAlign.Center)
            .borderRadius(Dimens.SMALL_RADIUS)
            .backgroundColor('rgba(18, 48, 58, 0.55)')
            .border({ width: 1, color: Palette.LINE })
            .onClick(() => {
              router.pushUrl({ url: 'pages/AboutPage' });
            })
          }
          .width('100%')
        }
        .width('100%')

        Text('王慧 · 物联网工程（华为班） · v1.0.0')
          .fontSize(10)
          .fontColor(Palette.TEXT_DIM)
          .margin({ top: 22, bottom: 18 })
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
  statCell(value: string, label: string) {
    Column({ space: 2 }) {
      Text(value)
        .fontSize(18)
        .fontWeight(FontWeight.Medium)
        .fontColor(Palette.ACCENT)
      Text(label)
        .fontSize(10)
        .fontColor(Palette.TEXT_DIM)
    }
    .layoutWeight(1)
  }
}
