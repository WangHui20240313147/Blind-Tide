/**
 * 关于页：玩法说明、技术说明、数据管理
 */
import { router, promptAction } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { Palette, Dimens } from '../theme/Palette';
import { ScreenBg } from '../components/ScreenBg';
import { GameService } from '../service/GameService';

@Entry
@Component
struct AboutPage {
  @State clearing: boolean = false;

  private resetData(): void {
    AlertDialog.show({
      title: '清空全部数据',
      message: '将删除 3 个手动存档、自动存档、结局图鉴与成就，且无法恢复。确定继续吗？',
      primaryButton: {
        value: '取消',
        action: () => {
        }
      },
      secondaryButton: {
        value: '清空',
        fontColor: Palette.DANGER,
        action: () => {
          this.doReset();
        }
      }
    });
  }

  private async doReset(): Promise<void> {
    this.clearing = true;
    try {
      await GameService.getInstance().resetAll();
      promptAction.showToast({ message: '已清空全部数据' });
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '清空失败：' + err.code });
    }
    this.clearing = false;
  }

  @Builder
  section(title: string, lines: string[]) {
    Column({ space: 8 }) {
      Text(title)
        .fontSize(12)
        .letterSpacing(2)
        .fontColor(Palette.ACCENT)
      ForEach(lines, (line: string) => {
        Text(line)
          .fontSize(12)
          .lineHeight(20)
          .fontColor(Palette.TEXT_SECONDARY)
          .width('100%')
      }, (line: string, i: number) => title + i)
    }
    .width('100%')
    .padding(16)
    .borderRadius(Dimens.CARD_RADIUS)
    .backgroundColor(Palette.BG_CARD)
    .border({ width: 1, color: Palette.LINE })
    .alignItems(HorizontalAlign.Start)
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
          Text('关 于')
            .fontSize(15)
            .letterSpacing(2)
            .fontColor(Palette.TEXT_PRIMARY)
          Blank()
        }
        .width('100%')
        .padding({ top: 14, bottom: 10 })

        Scroll() {
          Column({ space: 12 }) {
            this.section('玩法', [
              '1. 点击对话推进剧情，轻触正文可跳过打字动画；',
              '2. 遇到选项时，不同选择会改变「理智 / 信任 / 线索」三项属性；',
              '3. 部分选项需要道具或属性达标才能选择，未达标会显示原因；',
              '4. 属性、道具与足迹共同决定最终结局，共 5 种结局；',
              '5. 游戏每次推进都会自动存档，也可以手动存到 3 个存档位。'
            ])

            this.section('技术实现', [
              '· 开发环境：DevEco Studio 5.0.5 / HarmonyOS SDK API 17 / ArkTS + ArkUI',
              '· 架构：数据层（剧情节点）→ 引擎层（条件 / 效果 / 结局判定）→ 服务层（存档、档案）→ 视图层（页面与自定义组件）',
              '· 状态管理：@State / @Prop / @Builder，业务状态驱动界面刷新',
              '· 页面导航：@ohos.router（首页 ↔ 剧情 ↔ 存档 ↔ 图鉴）',
              '· 数据持久化：@ohos.data.preferences 用户首选项，JSON 序列化 + 版本号校验'
            ])

            this.section('数据管理', [
              '存档与图鉴保存在应用沙箱的用户首选项中，卸载应用后清除。',
              '若需要重新体验全部流程，可点击下方「清空全部数据」。'
            ])

            Column() {
              Text(this.clearing ? '正在清空…' : '清空全部数据')
                .fontSize(13)
                .fontColor(Palette.DANGER)
            }
            .width('100%')
            .height(44)
            .justifyContent(FlexAlign.Center)
            .borderRadius(Dimens.SMALL_RADIUS)
            .border({ width: 1, color: 'rgba(227, 126, 126, 0.28)' })
            .onClick(() => {
              if (!this.clearing) {
                this.resetData();
              }
            })

            Text('《雾港回声》 v1.0.0  ·  王慧  ·  移动应用开发基础期末大作业')
              .fontSize(10)
              .fontColor(Palette.TEXT_DIM)
              .textAlign(TextAlign.Center)
              .width('100%')
              .margin({ top: 10, bottom: 24 })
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
}
