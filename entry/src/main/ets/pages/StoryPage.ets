/**
 * 剧情页（核心页面）
 * ------------------------------------------------------------------
 * 页面本身不含任何剧情规则，所有判定都委托给 StoryEngine：
 *   - 打字机逐字显示当前节点文本，点击可跳过；
 *   - 选项节点的可选项 / 锁定项由引擎给出，锁定项显示未满足原因；
 *   - 每次推进后写自动存档，退出或杀进程都能恢复；
 *   - 到达结局时调用 GameService.completeRun() 写入图鉴与成就。
 */
import { router, promptAction } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { GameState } from '../model/GameState';
import { ChoiceView, NodeView, StoryEngine, StepResult, StoryError } from '../engine/StoryEngine';
import { AttrKey, NodeKind, itemLabel } from '../model/StoryTypes';
import { GameService, RunResult } from '../service/GameService';
import { SaveError, SaveSlotInfo } from '../service/SaveRepository';
import { AchievementService } from '../model/Achievement';
import { Palette, Dimens } from '../theme/Palette';
import { ScreenBg } from '../components/ScreenBg';
import { StatBar } from '../components/StatBar';
import { ChoiceCard } from '../components/ChoiceCard';

interface StoryParams {
  mode: string;
  slot: number;
}

@Entry
@Component
struct StoryPage {
  @State speaker: string = '';
  @State fullText: string = '';
  @State shownText: string = '';
  @State choices: ChoiceView[] = [];
  @State chapterLabel: string = '';
  @State progress: number = 0;
  @State sanity: number = 0;
  @State trust: number = 0;
  @State clue: number = 0;
  @State items: string[] = [];
  @State isChoice: boolean = false;
  @State isEnding: boolean = false;
  @State endingTitle: string = '';
  @State endingRank: string = '';
  @State endingSummary: string = '';
  @State notices: string[] = [];
  @State loading: boolean = true;
  @State typing: boolean = false;
  @State showSavePanel: boolean = false;
  @State slots: SaveSlotInfo[] = [];
  @State fatal: string = '';

  private engine: StoryEngine = GameService.getInstance().getEngine();
  private state: GameState | null = null;
  private timerId: number = -1;
  private endingReported: boolean = false;
  private slotIndexes: number[] = [0, 1, 2];

  aboutToAppear(): void {
    this.initGame();
  }

  aboutToDisappear(): void {
    if (this.timerId >= 0) {
      clearInterval(this.timerId);
      this.timerId = -1;
    }
  }

  onBackPress(): boolean {
    this.quietSave();
    return false;
  }

  // ------------------------------------------------------------------
  // 初始化
  // ------------------------------------------------------------------

  private async initGame(): Promise<void> {
    let loaded: GameState | null = null;
    try {
      const params: StoryParams = router.getParams() as StoryParams;
      if (params !== undefined && params !== null && params.mode === 'load') {
        loaded = await GameService.getInstance().load(params.slot);
        if (loaded === null) {
          promptAction.showToast({ message: '该存档位是空的，已开始新的一局' });
        }
      } else if (params !== undefined && params !== null && params.mode === 'continue') {
        loaded = await GameService.getInstance().load(-1);
        if (loaded === null) {
          promptAction.showToast({ message: '没有找到自动存档，已开始新的一局' });
        }
      }
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '读取存档失败（' + err.code + '），已开始新的一局' });
      loaded = null;
    }

    if (loaded === null) {
      try {
        loaded = await GameService.getInstance().startNew();
      } catch (e) {
        // 存储不可用时的兜底：内存中仍可完整游玩，只是不能存档
        this.fatal = '存储不可用，本局进度无法保存';
        loaded = this.engine.start(Date.now());
      }
    }
    this.state = loaded;
    this.render();
    this.loading = false;
  }

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  private render(): void {
    if (this.state === null) {
      return;
    }
    const view: NodeView = this.engine.view(this.state);
    this.chapterLabel = view.chapterLabel;
    this.progress = view.progress;
    this.sanity = this.state.attr(AttrKey.SANITY);
    this.trust = this.state.attr(AttrKey.TRUST);
    this.clue = this.state.attr(AttrKey.CLUE);
    this.items = this.state.items.slice();
    this.speaker = view.speaker;
    this.fullText = view.text;
    this.choices = view.choices;
    this.isChoice = view.kind === NodeKind.CHOICE;
    this.isEnding = view.ended;
    if (view.ended && view.ending !== null) {
      this.endingTitle = view.ending.title;
      this.endingRank = view.ending.rank;
      this.endingSummary = view.ending.summary;
      this.reportEnding();
    }
    this.typeText(view.text);
  }

  private typeText(text: string): void {
    if (this.timerId >= 0) {
      clearInterval(this.timerId);
      this.timerId = -1;
    }
    this.shownText = '';
    if (text === '') {
      this.typing = false;
      return;
    }
    this.typing = true;
    let cursor: number = 0;
    this.timerId = setInterval(() => {
      cursor = cursor + 2;
      if (cursor >= text.length) {
        this.shownText = text;
        this.typing = false;
        if (this.timerId >= 0) {
          clearInterval(this.timerId);
          this.timerId = -1;
        }
      } else {
        this.shownText = text.substring(0, cursor);
      }
    }, 26);
  }

  private skipTyping(): void {
    if (!this.typing) {
      return;
    }
    if (this.timerId >= 0) {
      clearInterval(this.timerId);
      this.timerId = -1;
    }
    this.shownText = this.fullText;
    this.typing = false;
  }

  // ------------------------------------------------------------------
  // 业务动作
  // ------------------------------------------------------------------

  private applyResult(result: StepResult): void {
    this.notices = result.notices;
    this.render();
    this.quietSave();
  }

  private onAdvance(): void {
    if (this.state === null) {
      return;
    }
    if (this.typing) {
      this.skipTyping();
      return;
    }
    try {
      const result: StepResult = this.engine.advance(this.state);
      this.applyResult(result);
    } catch (e) {
      const err: StoryError = e as StoryError;
      promptAction.showToast({ message: err.message === undefined ? '操作失败' : err.message });
    }
  }

  private onPick(choiceId: string): void {
    if (this.state === null) {
      return;
    }
    try {
      const result: StepResult = this.engine.choose(this.state, choiceId);
      this.applyResult(result);
    } catch (e) {
      const err: StoryError = e as StoryError;
      promptAction.showToast({ message: err.message === undefined ? '操作失败' : err.message });
    }
  }

  private quietSave(): void {
    if (this.state === null) {
      return;
    }
    const s: GameState = this.state;
    GameService.getInstance().autoSave(s).catch((e: BusinessError) => {
      promptAction.showToast({ message: '自动存档失败：' + e.code });
    });
  }

  private async reportEnding(): Promise<void> {
    if (this.endingReported || this.state === null) {
      return;
    }
    this.endingReported = true;
    const s: GameState = this.state;
    try {
      const result: RunResult = await GameService.getInstance().completeRun(s);
      const msgs: string[] = [];
      if (result.newEnding) {
        msgs.push('结局收录：《' + this.endingTitle + '》');
      }
      for (let i = 0; i < result.achievements.length; i++) {
        const def = AchievementService.byId(result.achievements[i]);
        if (def !== null) {
          msgs.push('成就解锁：' + def.title);
        }
      }
      if (msgs.length > 0) {
        this.notices = msgs;
      }
    } catch (e) {
      const err: BusinessError = e as BusinessError;
      promptAction.showToast({ message: '结算失败：' + err.code });
    }
  }

  // ------------------------------------------------------------------
  // 手动存档面板
  // ------------------------------------------------------------------

  private async openSavePanel(): Promise<void> {
    try {
      this.slots = await GameService.getInstance().listSlots();
    } catch (e) {
      this.slots = [];
    }
    this.showSavePanel = true;
  }

  private async saveToSlot(slot: number): Promise<void> {
    if (this.state === null) {
      return;
    }
    try {
      await GameService.getInstance().saveToSlot(slot, this.state);
      this.slots = await GameService.getInstance().listSlots();
      promptAction.showToast({ message: '已保存到存档 ' + (slot + 1) });
      this.showSavePanel = false;
    } catch (e) {
      const err: SaveError = e as SaveError;
      promptAction.showToast({ message: '保存失败：' + (err.message === undefined ? '未知错误' : err.message) });
    }
  }

  // ------------------------------------------------------------------
  // UI
  // ------------------------------------------------------------------

  build() {
    Stack() {
      ScreenBg()

      if (this.loading) {
        Column({ space: 12 }) {
          LoadingProgress().width(48).height(48).color(Palette.ACCENT)
          Text('正在靠岸…').fontSize(13).fontColor(Palette.TEXT_SECONDARY)
        }
        .width('100%')
        .height('100%')
        .justifyContent(FlexAlign.Center)
      } else if (this.isEnding) {
        this.endingView()
      } else {
        this.gameView()
      }

      if (this.showSavePanel) {
        this.savePanel()
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Palette.BG_DEEP)
  }

  @Builder
  gameView() {
    Column() {
      // 顶部：章节 + 探索度 + 存档
      Row() {
        Text('◀')
          .fontSize(16)
          .fontColor(Palette.TEXT_SECONDARY)
          .width(30)
          .onClick(() => {
            this.quietSave();
            router.back();
          })
        Column({ space: 4 }) {
          Text(this.chapterLabel)
            .fontSize(13)
            .fontColor(Palette.TEXT_PRIMARY)
          Row({ space: 6 }) {
            Row()
              .width(Math.max(4, this.progress) + '%')
              .height(3)
              .borderRadius(2)
              .backgroundColor(Palette.ACCENT)
            Text('探索 ' + this.progress + '%')
              .fontSize(9)
              .fontColor(Palette.TEXT_DIM)
          }
          .width('100%')
        }
        .layoutWeight(1)
        .alignItems(HorizontalAlign.Start)

        Text('存档')
          .fontSize(12)
          .fontColor(Palette.ACCENT)
          .padding({ left: 10, right: 10, top: 4, bottom: 4 })
          .borderRadius(6)
          .border({ width: 1, color: Palette.ACCENT_DIM })
          .onClick(() => {
            this.openSavePanel();
          })
      }
      .width('100%')
      .padding({ top: 12, bottom: 10 })

      // 属性
      Row({ space: 14 }) {
        Column({ space: 6 }) {
          StatBar({ label: '理智', value: this.sanity, color: Palette.SANITY })
          StatBar({ label: '信任', value: this.trust, color: Palette.TRUST })
          StatBar({ label: '线索', value: this.clue, color: Palette.CLUE })
        }
        .layoutWeight(1)
      }
      .padding(12)
      .borderRadius(Dimens.SMALL_RADIUS)
      .backgroundColor('rgba(18, 48, 58, 0.45)')
      .border({ width: 1, color: Palette.LINE })

      // 道具
      if (this.items.length > 0) {
        Scroll() {
          Row({ space: 6 }) {
            ForEach(this.items, (item: string) => {
              Text(itemLabel(item))
                .fontSize(10)
                .fontColor(Palette.CLUE)
                .padding({ left: 8, right: 8, top: 3, bottom: 3 })
                .borderRadius(10)
                .backgroundColor('rgba(155, 227, 155, 0.10)')
            }, (item: string) => item)
          }
        }
        .scrollable(ScrollDirection.Horizontal)
        .scrollBar(BarState.Off)
        .width('100%')
        .margin({ top: 8 })
      }

      // 正文
      Scroll() {
        Column({ space: 12 }) {
          Row({ space: 8 }) {
            Text(this.speaker)
              .fontSize(11)
              .fontColor(Palette.ACCENT)
              .letterSpacing(1)
            Divider()
              .layoutWeight(1)
              .strokeWidth(1)
              .color(Palette.LINE)
          }
          .width('100%')

          Text(this.shownText)
            .fontSize(16)
            .lineHeight(28)
            .fontColor(Palette.TEXT_PRIMARY)
            .width('100%')
            .textAlign(TextAlign.Start)

          if (this.typing) {
            Text('轻触可跳过 ▸')
              .fontSize(10)
              .fontColor(Palette.TEXT_DIM)
          }
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
        .padding(18)
        .borderRadius(Dimens.CARD_RADIUS)
        .backgroundColor(Palette.BG_CARD)
        .border({ width: 1, color: Palette.LINE })
        .onClick(() => {
          this.skipTyping();
        })
      }
      .layoutWeight(1)
      .align(Alignment.Top)
      .scrollBar(BarState.Off)
      .margin({ top: 12 })
      .edgeEffect(EdgeEffect.Spring)

      // 反馈文案
      if (this.notices.length > 0) {
        Column({ space: 2 }) {
          ForEach(this.notices, (n: string) => {
            Text('· ' + n)
              .fontSize(11)
              .fontColor(Palette.ACCENT)
          }, (n: string, i: number) => n + i)
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
        .margin({ top: 8, bottom: 4 })
      }

      // 底部交互
      if (this.isChoice) {
        Scroll() {
          Column({ space: 8 }) {
            ForEach(this.choices, (item: ChoiceView, index: number) => {
              ChoiceCard({
                index: index,
                text: item.choice.text,
                tip: item.choice.tip,
                unlocked: item.unlocked,
                reason: item.reason,
                onPick: () => {
                  this.onPick(item.choice.id);
                }
              })
            }, (item: ChoiceView) => item.choice.id)
          }
          .width('100%')
        }
        .constraintSize({ maxHeight: 300 })
        .scrollBar(BarState.Off)
        .width('100%')
        .margin({ bottom: 12 })
      } else {
        Column() {
          Text('继 续 ▸')
            .fontSize(15)
            .fontColor(Palette.BG_DEEP)
            .fontWeight(FontWeight.Medium)
            .width('100%')
            .height(48)
            .textAlign(TextAlign.Center)
        }
        .width('100%')
        .borderRadius(Dimens.SMALL_RADIUS)
        .backgroundColor(Palette.ACCENT)
        .margin({ bottom: 16 })
        .onClick(() => {
          this.onAdvance();
        })
      }
    }
    .width('100%')
    .height('100%')
    .padding({ left: Dimens.PAGE_PADDING, right: Dimens.PAGE_PADDING })
    .alignItems(HorizontalAlign.Start)
  }

  @Builder
  endingView() {
    Column() {
      Row() {
        Text('◀')
          .fontSize(16)
          .fontColor(Palette.TEXT_SECONDARY)
          .width(30)
          .onClick(() => {
            router.back();
          })
        Text('结局达成')
          .fontSize(12)
          .fontColor(Palette.TEXT_SECONDARY)
          .letterSpacing(3)
        Blank()
      }
      .width('100%')
      .padding({ top: 12, bottom: 8 })

      Scroll() {
        Column({ space: 14 }) {
          Text(this.endingRank)
            .fontSize(12)
            .fontColor(Palette.BG_DEEP)
            .width(26)
            .height(26)
            .textAlign(TextAlign.Center)
            .borderRadius(13)
            .backgroundColor(Palette.ACCENT)
            .margin({ top: 10 })

          Text(this.endingTitle)
            .fontSize(30)
            .fontWeight(FontWeight.Bold)
            .letterSpacing(2)
            .fontColor(Palette.TEXT_PRIMARY)

          Text(this.endingSummary)
            .fontSize(12)
            .lineHeight(20)
            .fontColor(Palette.TEXT_SECONDARY)
            .padding(12)
            .borderRadius(Dimens.SMALL_RADIUS)
            .backgroundColor('rgba(18, 48, 58, 0.55)')
            .width('100%')

          Text(this.shownText)
            .fontSize(15)
            .lineHeight(27)
            .fontColor(Palette.TEXT_PRIMARY)
            .width('100%')

          if (this.notices.length > 0) {
            Column({ space: 3 }) {
              ForEach(this.notices, (n: string) => {
                Text('· ' + n).fontSize(11).fontColor(Palette.ACCENT)
              }, (n: string, i: number) => n + i)
            }
            .width('100%')
            .alignItems(HorizontalAlign.Start)
          }

          Row({ space: 10 }) {
            Text('结局图鉴')
              .fontSize(14)
              .fontColor(Palette.ACCENT)
              .layoutWeight(1)
              .height(44)
              .textAlign(TextAlign.Center)
              .borderRadius(Dimens.SMALL_RADIUS)
              .border({ width: 1, color: Palette.ACCENT_DIM })
              .onClick(() => {
                router.pushUrl({ url: 'pages/GalleryPage' });
              })
            Text('回到首页')
              .fontSize(14)
              .fontColor(Palette.BG_DEEP)
              .layoutWeight(1)
              .height(44)
              .textAlign(TextAlign.Center)
              .borderRadius(Dimens.SMALL_RADIUS)
              .backgroundColor(Palette.ACCENT)
              .onClick(() => {
                router.back();
              })
          }
          .width('100%')
          .margin({ top: 10, bottom: 20 })
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
      }
      .layoutWeight(1)
      .scrollBar(BarState.Off)
      .edgeEffect(EdgeEffect.Spring)
      .align(Alignment.Top)
    }
    .width('100%')
    .height('100%')
    .padding({ left: Dimens.PAGE_PADDING, right: Dimens.PAGE_PADDING })
  }

  @Builder
  savePanel() {
    Column() {
      Column({ space: 12 }) {
        Row() {
          Text('保存进度')
            .fontSize(16)
            .fontColor(Palette.TEXT_PRIMARY)
          Blank()
          Text('关闭')
            .fontSize(12)
            .fontColor(Palette.TEXT_SECONDARY)
            .onClick(() => {
              this.showSavePanel = false;
            })
        }
        .width('100%')

        ForEach(this.slotIndexes, (slot: number) => {
          Row() {
            Column({ space: 3 }) {
              Text('存档 ' + (slot + 1))
                .fontSize(14)
                .fontColor(Palette.TEXT_PRIMARY)
              Text(this.slotText(slot))
                .fontSize(10)
                .fontColor(Palette.TEXT_DIM)
            }
            .alignItems(HorizontalAlign.Start)
            .layoutWeight(1)

            Text(this.slotExists(slot) ? '覆盖' : '保存')
              .fontSize(12)
              .fontColor(Palette.ACCENT)
          }
          .width('100%')
          .padding(12)
          .borderRadius(Dimens.SMALL_RADIUS)
          .backgroundColor('rgba(11, 26, 32, 0.55)')
          .border({ width: 1, color: Palette.LINE })
          .onClick(() => {
            this.saveToSlot(slot);
          })
        }, (slot: number) => slot.toString())

        if (this.fatal !== '') {
          Text(this.fatal).fontSize(10).fontColor(Palette.DANGER)
        }
      }
      .width('100%')
      .padding(18)
      .borderRadius(Dimens.CARD_RADIUS)
      .backgroundColor(Palette.BG_CARD_SOLID)
      .border({ width: 1, color: Palette.LINE })
    }
    .width('100%')
    .height('100%')
    .padding(Dimens.PAGE_PADDING)
    .justifyContent(FlexAlign.Center)
    .backgroundColor('rgba(4, 10, 13, 0.72)')
    .onClick(() => {
      this.showSavePanel = false;
    })
  }

  private slotExists(slot: number): boolean {
    return slot < this.slots.length && this.slots[slot].exists;
  }

  private slotText(slot: number): string {
    if (slot >= this.slots.length || !this.slots[slot].exists) {
      return '空存档位';
    }
    const s: SaveSlotInfo = this.slots[slot];
    return s.chapterLabel + ' · ' + s.progress + '% · ' + this.formatTime(s.savedAt);
  }

  private formatTime(ts: number): string {
    if (ts <= 0) {
      return '';
    }
    const d: Date = new Date(ts);
    const m: number = d.getMonth() + 1;
    const day: number = d.getDate();
    const h: number = d.getHours();
    const min: number = d.getMinutes();
    return m + '/' + day + ' ' + (h < 10 ? '0' + h : h.toString()) + ':' + (min < 10 ? '0' + min : min.toString());
  }
}
