/**
 * 游戏运行时状态
 * ------------------------------------------------------------------
 * GameState 是唯一的“真相来源”：属性、标记、道具、足迹、决策日志都在这里，
 * StoryEngine 只负责读它、改它，界面只负责显示它。
 * 该对象可以整体序列化为 JSON，因此“关闭应用后重新打开”能精确恢复进度。
 */

import { AttrKey } from './StoryTypes';

/** 一次选项的历史记录，用于「回顾」与报告中的行为统计 */
export class ChoiceRecord {
  readonly nodeId: string;
  readonly choiceId: string;
  readonly text: string;
  readonly chapter: number;
  readonly at: number;

  constructor(nodeId: string, choiceId: string, text: string, chapter: number, at: number) {
    this.nodeId = nodeId;
    this.choiceId = choiceId;
    this.text = text;
    this.chapter = chapter;
    this.at = at;
  }
}

/** 属性取值上下限，超出会被裁剪（边界处理） */
export const ATTR_MIN: number = 0;
export const ATTR_MAX: number = 100;

export class GameState {
  currentNodeId: string = '';
  chapter: number = 1;
  /** 属性表：sanity / trust / clue */
  attrs: Map<string, number> = new Map<string, number>();
  /** 布尔标记表 */
  flags: Map<string, boolean> = new Map<string, boolean>();
  /** 道具背包（按获得顺序） */
  items: string[] = [];
  /** 已访问节点 id（同时用于“节点效果只生效一次”的防刷判定） */
  visited: string[] = [];
  /** 剧情标记 */
  tags: string[] = [];
  /** 选项日志 */
  choiceLog: ChoiceRecord[] = [];
  /** 已达成结局 id，空串表示尚未结束 */
  endingId: string = '';
  startedAt: number = 0;
  updatedAt: number = 0;

  /** 读取属性，未初始化返回 0 */
  attr(key: string): number {
    const v: number | undefined = this.attrs.get(key);
    return v === undefined ? 0 : v;
  }

  /** 修改属性并裁剪到 [0,100]，返回实际变化量 */
  addAttr(key: string, delta: number): number {
    const before: number = this.attr(key);
    let next: number = before + delta;
    if (next < ATTR_MIN) {
      next = ATTR_MIN;
    }
    if (next > ATTR_MAX) {
      next = ATTR_MAX;
    }
    this.attrs.set(key, next);
    return next - before;
  }

  setAttr(key: string, value: number): void {
    let next: number = value;
    if (next < ATTR_MIN) {
      next = ATTR_MIN;
    }
    if (next > ATTR_MAX) {
      next = ATTR_MAX;
    }
    this.attrs.set(key, next);
  }

  flag(key: string): boolean {
    const v: boolean | undefined = this.flags.get(key);
    return v === undefined ? false : v;
  }

  setFlag(key: string, value: boolean): void {
    this.flags.set(key, value);
  }

  hasItem(key: string): boolean {
    return this.items.indexOf(key) >= 0;
  }

  addItem(key: string): boolean {
    if (this.hasItem(key)) {
      return false;
    }
    this.items.push(key);
    return true;
  }

  removeItem(key: string): boolean {
    const i: number = this.items.indexOf(key);
    if (i < 0) {
      return false;
    }
    this.items.splice(i, 1);
    return true;
  }

  hasTag(key: string): boolean {
    return this.tags.indexOf(key) >= 0;
  }

  addTag(key: string): boolean {
    if (this.hasTag(key)) {
      return false;
    }
    this.tags.push(key);
    return true;
  }

  isVisited(nodeId: string): boolean {
    return this.visited.indexOf(nodeId) >= 0;
  }

  markVisited(nodeId: string): void {
    if (!this.isVisited(nodeId)) {
      this.visited.push(nodeId);
    }
  }

  logChoice(record: ChoiceRecord): void {
    this.choiceLog.push(record);
  }

  /** 深拷贝，用于测试隔离与「结局预览」等只读场景 */
  clone(): GameState {
    const copy: GameState = new GameState();
    copy.currentNodeId = this.currentNodeId;
    copy.chapter = this.chapter;
    this.attrs.forEach((value: number, key: string) => copy.attrs.set(key, value));
    this.flags.forEach((value: boolean, key: string) => copy.flags.set(key, value));
    copy.items = this.items.slice();
    copy.visited = this.visited.slice();
    copy.tags = this.tags.slice();
    for (let i = 0; i < this.choiceLog.length; i++) {
      const r: ChoiceRecord = this.choiceLog[i];
      copy.choiceLog.push(new ChoiceRecord(r.nodeId, r.choiceId, r.text, r.chapter, r.at));
    }
    copy.endingId = this.endingId;
    copy.startedAt = this.startedAt;
    copy.updatedAt = this.updatedAt;
    return copy;
  }

  /** 一局开始时初始化初始属性 */
  static create(initial: Map<string, number>, startNodeId: string, now: number): GameState {
    const s: GameState = new GameState();
    initial.forEach((value: number, key: string) => s.attrs.set(key, value));
    if (!s.attrs.has(AttrKey.SANITY)) {
      s.attrs.set(AttrKey.SANITY, 60);
    }
    if (!s.attrs.has(AttrKey.TRUST)) {
      s.attrs.set(AttrKey.TRUST, 40);
    }
    if (!s.attrs.has(AttrKey.CLUE)) {
      s.attrs.set(AttrKey.CLUE, 0);
    }
    s.currentNodeId = startNodeId;
    s.startedAt = now;
    s.updatedAt = now;
    return s;
  }
}
