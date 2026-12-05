/**
 * 存档页：自动存档 + 三个手动存档位
 * 支持读取、删除（带二次确认），损坏的槽位会显示为不可用而不是让页面崩溃。
 */
import { router, promptAction } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { Palette, Dimens } from '../theme/Palette';
import { ScreenBg } from '../components/ScreenBg';
import { GameService } from '../service/GameService';
import { SaveSlotInfo } from '../service/SaveRepository';

interface StoryParams {
  mode: string;
  slot: number;
}

@Entry
@Component
struct ArchivePage {
  @State slots: SaveSlotInfo[] = [];
  @State autoSlot: SaveSlotInfo = new SaveSlotInfo();
  @State loading: boolean = true;

  aboutToAppear(): void {
    this.reload();
  }

  onPageShow(): void {
    this.reload();
  }

  private async reload(): Promise<void> {
    try {
      this.slots = await GameService.getInstance().listSlots();
      this.autoSlot = await GameService.getInstance().autoMeta();
      this.loading = false;
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '读取存档列表失败：' + err.code });
      this.loading = false;
    }
  }

  private openSlot(slot: number): void {
    const params: StoryParams = { mode: 'load', slot: slot };
    router.pushUrl({ url: 'pages/StoryPage', params: params }).catch((err: BusinessError) => {
      promptAction.showToast({ message: '打开存档失败：' + err.code });
    });
  }

  private confirmDelete(slot: number, label: string): void {
    AlertDialog.show({
      title: '删除存档',
      message: '确定删除「' + label + '」吗？删除后无法恢复。',
      primaryButton: {
        value: '取消',
        action: () => {
        }
      },
      secondaryButton: {
        value: '删除',
        fontColor: Palette.DANGER,
        action: () => {
          this.deleteSlot(slot);
        }
      }
    });
  }

  private async deleteSlot(slot: number): Promise<void> {
    try {
      await GameService.getInstance().deleteSlot(slot);
      promptAction.showToast({ message: '已删除' });
      this.reload();
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '删除失败：' + err.code });
    }
  }

  private formatTime(ts: number): string {
    if (ts <= 0) {
      return '—';
    }
    const d: Date = new Date(ts);
    const m: number = d.getMonth() + 1;
    const day: number = d.getDate();
    const h: number = d.getHours();
    const min: number = d.getMinutes();
    return m + '月' + day + '日 ' + (h < 10 ? '0' + h : h.toString()) + ':' +
      (min < 10 ? '0' + min : min.toString());
  }

  @Builder
  slotCard(info: SaveSlotInfo, label: string, deletable: boolean) {
    Column({ space: 10 }) {
      Row() {
        Text(label)
          .fontSize(15)
          .fontColor(Palette.TEXT_PRIMARY)
        Blank()
        Text(info.endingId !== '' ? '已完结' : (info.exists ? '进行中' : '空'))
          .fontSize(10)
          .fontColor(info.endingId !== '' ? Palette.ACCENT : Palette.TEXT_DIM)
      }
      .width('100%')

      if (info.exists) {
        Row({ space: 14 }) {
          Text(info.chapterLabel)
            .fontSize(12)
            .fontColor(Palette.TEXT_SECONDARY)
          Text(this.formatTime(info.savedAt))
            .fontSize(12)
            .fontColor(Palette.TEXT_DIM)
        }
        .width('100%')

        Row({ space: 10 }) {
          Text('读取')
            .fontSize(12)
            .fontColor(Palette.ACCENT)
            .padding({ left: 12, right: 12, top: 5, bottom: 5 })
            .borderRadius(6)
            .border({ width: 1, color: Palette.ACCENT_DIM })
            .onClick(() => {
              this.openSlot(info.slot);
            })
          if (deletable) {
            Text('删除')
              .fontSize(12)
              .fontColor(Palette.DANGER)
              .padding({ left: 12, right: 12, top: 5, bottom: 5 })
              .borderRadius(6)
              .border({ width: 1, color: 'rgba(227, 126, 126, 0.28)' })
              .onClick(() => {
                this.confirmDelete(info.slot, label);
              })
          }
        }
        .width('100%')
      } else {
        Text('这一格还空着')
          .fontSize(12)
          .fontColor(Palette.TEXT_DIM)
      }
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
          Text('存 档')
            .fontSize(15)
            .letterSpacing(2)
            .fontColor(Palette.TEXT_PRIMARY)
          Blank()
        }
        .width('100%')
        .padding({ top: 14, bottom: 14 })

        if (this.loading) {
          LoadingProgress().width(32).height(32).color(Palette.ACCENT).margin({ top: 60 })
        } else {
          Scroll() {
            Column({ space: 12 }) {
              this.slotCard(this.autoSlot, '自动存档', false)
              ForEach(this.slots, (info: SaveSlotInfo) => {
                this.slotCard(info, '存档 ' + (info.slot + 1), true)
              }, (info: SaveSlotInfo) => info.slot.toString())

              Text('自动存档在每次推进剧情后覆盖写入，用于意外退出后恢复。')
                .fontSize(10)
                .fontColor(Palette.TEXT_DIM)
                .width('100%')
                .margin({ top: 6 })
            }
            .width('100%')
            .padding({ bottom: 24 })
          }
          .layoutWeight(1)
          .scrollBar(BarState.Off)
          .align(Alignment.Top)
        }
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
