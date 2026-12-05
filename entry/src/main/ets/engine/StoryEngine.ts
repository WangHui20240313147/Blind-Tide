/**
 * 剧情引擎（核心业务逻辑）
 * ------------------------------------------------------------------
 * 纯 TypeScript 实现，不依赖 ArkUI / 任何系统能力，因此：
 *   1) 可以被页面直接调用；
 *   2) 可以被 tests/ 下的 Node 脚本直接实例化做单元测试（Mock 输入 → 断言输出）。
 *
 * 引擎负责四件事：
 *   A. 图校验：重复节点、悬空跳转、空去向、未知结局（数据错误在启动时暴露）；
 *   B. 条件求值：属性 / 标记 / 道具 / 足迹 / 剧情标记五类条件；
 *   C. 状态推进：应用效果（带上下限裁剪、去重）、记录足迹、节点只生效一次；
 *   D. 结局裁决：按规则优先级匹配，返回结局对象。
 */

import {
  Choice,
  CompareOp,
  CondKind,
  Condition,
  Effect,
  EffectKind,
  EndingDef,
  EndingRule,
  NodeKind,
  NodeVariant,
  StoryNode,
  attrLabel,
  itemLabel
} from '../model/StoryTypes';
import { ChoiceRecord, GameState } from '../model/GameState';

/** 业务异常：带错误码，便于界面分支提示与单元测试断言 */
export class StoryError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'StoryError';
    this.code = code;
  }
}

/** 一个选项在界面上的呈现状态（含未满足原因的锁定态） */
export class ChoiceView {
  readonly choice: Choice;
  readonly unlocked: boolean;
  readonly reason: string;

  constructor(choice: Choice, unlocked: boolean, reason: string) {
    this.choice = choice;
    this.unlocked = unlocked;
    this.reason = reason;
  }
}

/** 当前节点渲染所需的全部数据（界面只读这个对象） */
export class NodeView {
  nodeId: string = '';
  chapter: number = 1;
  chapterLabel: string = '';
  kind: NodeKind = NodeKind.DIALOGUE;
  speaker: string = '';
  text: string = '';
  choices: ChoiceView[] = [];
  endingId: string = '';
  ending: EndingDef | null = null;
  progress: number = 0;
  /** 是否已经走到结局 */
  ended: boolean = false;
}

/** 一次操作（继续 / 选择）的结果 */
export class StepResult {
  readonly view: NodeView;
  /** 本次操作产生的反馈文案，如「理智 -10」「获得道具：闸房钥匙」 */
  readonly notices: string[];

  constructor(view: NodeView, notices: string[]) {
    this.view = view;
    this.notices = notices;
  }
}

export class StoryEngine {
  private nodes: Map<string, StoryNode> = new Map<string, StoryNode>();
  private endings: Map<string, EndingDef> = new Map<string, EndingDef>();
  private rules: EndingRule[] = [];
  private startNodeId: string = '';
  private initialAttrs: Map<string, number> = new Map<string, number>();
  private maxJump: number = 32;

  constructor(nodes: StoryNode[], endings: EndingDef[], rules: EndingRule[],
    startNodeId: string, initialAttrs: Map<string, number>) {
    for (let i = 0; i < nodes.length; i++) {
      if (this.nodes.has(nodes[i].id)) {
        throw new StoryError('DUP_NODE', '节点 id 重复：' + nodes[i].id);
      }
      this.nodes.set(nodes[i].id, nodes[i]);
    }
    for (let i = 0; i < endings.length; i++) {
      this.endings.set(endings[i].id, endings[i]);
    }
    // 规则按优先级从高到低排序，保证「更苛刻的结局优先命中」
    const sorted: EndingRule[] = rules.slice();
    sorted.sort((a: EndingRule, b: EndingRule) => b.priority - a.priority);
    this.rules = sorted;
    this.startNodeId = startNodeId;
    this.initialAttrs = initialAttrs;
    this.validate();
  }

  // ------------------------------------------------------------------
  // 图校验
  // ------------------------------------------------------------------

  private validate(): void {
    if (this.nodes.size === 0) {
      throw new StoryError('EMPTY_STORY', '剧情数据为空');
    }
    if (!this.nodes.has(this.startNodeId)) {
      throw new StoryError('BAD_START', '起始节点不存在：' + this.startNodeId);
    }
    this.nodes.forEach((node: StoryNode) => {
      if (node.kind === NodeKind.DIALOGUE && node.nextId === '' && node.variants.length === 0) {
        throw new StoryError('EMPTY_NEXT', '叙事节点缺少去向：' + node.id);
      }
      this.checkRef(node.id, node.nextId);
      for (let i = 0; i < node.variants.length; i++) {
        this.checkRef(node.id, node.variants[i].nextId);
      }
      if (node.kind === NodeKind.CHOICE) {
        if (node.choices.length === 0) {
          throw new StoryError('EMPTY_CHOICE', '选项节点没有任何选项：' + node.id);
        }
        for (let i = 0; i < node.choices.length; i++) {
          this.checkRef(node.id, node.choices[i].targetId);
        }
      }
      if (node.kind === NodeKind.ENDING) {
        if (node.endingId === '') {
          throw new StoryError('UNKNOWN_ENDING', '结局节点未绑定结局 id：' + node.id);
        }
        if (!this.endings.has(node.endingId)) {
          throw new StoryError('UNKNOWN_ENDING', '结局未定义：' + node.endingId);
        }
      }
    });
    for (let i = 0; i < this.rules.length; i++) {
      const rule: EndingRule = this.rules[i];
      const ending: EndingDef | undefined = this.endings.get(rule.endingId);
      if (ending === undefined) {
        throw new StoryError('UNKNOWN_ENDING', '结局规则引用了未定义的结局：' + rule.endingId);
      }
      if (!this.nodes.has(ending.nodeId)) {
        throw new StoryError('MISSING_NODE', '结局节点不存在：' + ending.nodeId);
      }
    }
    if (this.rules.length === 0) {
      throw new StoryError('NO_ENDING', '缺少结局判定规则');
    }
  }

  private checkRef(fromId: string, targetId: string): void {
    if (targetId !== '' && !this.nodes.has(targetId)) {
      throw new StoryError('DANGLING_TARGET', '节点 ' + fromId + ' 指向了不存在的节点 ' + targetId);
    }
  }

  // ------------------------------------------------------------------
  // 条件与效果
  // ------------------------------------------------------------------

  /** 单个条件求值 */
  evaluate(cond: Condition, state: GameState): boolean {
    if (cond.kind === CondKind.ATTR) {
      return this.compare(state.attr(cond.key), cond.numValue, cond.op);
    }
    if (cond.kind === CondKind.FLAG) {
      return state.flag(cond.key) === cond.boolValue;
    }
    if (cond.kind === CondKind.ITEM) {
      return state.hasItem(cond.key);
    }
    if (cond.kind === CondKind.VISITED) {
      return state.isVisited(cond.key);
    }
    if (cond.kind === CondKind.TAG) {
      return state.hasTag(cond.key);
    }
    return false;
  }

  private compare(left: number, right: number, op: CompareOp): boolean {
    if (op === CompareOp.GTE) {
      return left >= right;
    }
    if (op === CompareOp.LTE) {
      return left <= right;
    }
    if (op === CompareOp.GT) {
      return left > right;
    }
    if (op === CompareOp.LT) {
      return left < right;
    }
    if (op === CompareOp.EQ) {
      return left === right;
    }
    if (op === CompareOp.NEQ) {
      return left !== right;
    }
    return false;
  }

  /** 条件组求值：全部满足才为 true（空数组视为满足） */
  allPass(conditions: Condition[], state: GameState): boolean {
    for (let i = 0; i < conditions.length; i++) {
      if (!this.evaluate(conditions[i], state)) {
        return false;
      }
    }
    return true;
  }

  /** 应用效果，返回给玩家看的反馈文案（无变化返回空串） */
  private applyEffect(effect: Effect, state: GameState): string {
    if (effect.kind === EffectKind.ATTR) {
      const real: number = state.addAttr(effect.key, effect.delta);
      if (real === 0) {
        return '';
      }
      const sign: string = real > 0 ? '+' : '';
      return attrLabel(effect.key) + ' ' + sign + real;
    }
    if (effect.kind === EffectKind.FLAG) {
      state.setFlag(effect.key, effect.delta !== 0);
      return '';
    }
    if (effect.kind === EffectKind.ITEM) {
      return state.addItem(effect.key) ? '获得道具：' + itemLabel(effect.key) : '';
    }
    if (effect.kind === EffectKind.REMOVE_ITEM) {
      return state.removeItem(effect.key) ? '失去道具：' + itemLabel(effect.key) : '';
    }
    if (effect.kind === EffectKind.TAG) {
      state.addTag(effect.key);
      return '';
    }
    return '';
  }

  private applyEffects(effects: Effect[], state: GameState, notices: string[]): void {
    for (let i = 0; i < effects.length; i++) {
      const text: string = this.applyEffect(effects[i], state);
      if (text !== '') {
        notices.push(text);
      }
    }
  }

  // ------------------------------------------------------------------
  // 流程推进
  // ------------------------------------------------------------------

  /** 开新档 */
  start(now: number): GameState {
    const state: GameState = GameState.create(this.initialAttrs, this.startNodeId, now);
    this.enter(state, this.startNodeId, []);
    return state;
  }

  /**
   * 进入某节点：处理「节点出现条件 → 跳过」「首次进入效果」「判定节点 → 结局」
   * @returns 本次进入产生的反馈文案
   */
  private enter(state: GameState, nodeId: string, notices: string[]): string[] {
    let cursor: string = nodeId;
    for (let guard = 0; guard < this.maxJump; guard++) {
      const node: StoryNode | undefined = this.nodes.get(cursor);
      if (node === undefined) {
        throw new StoryError('MISSING_NODE', '节点不存在：' + cursor);
      }
      // 条件不满足的节点静默跳过
      if (!this.allPass(node.conditions, state)) {
        if (node.nextId === '') {
          throw new StoryError('DEAD_END', '条件未满足且无备用去向：' + node.id);
        }
        cursor = node.nextId;
        continue;
      }
      // 效果只在该节点首次进入时生效，重复进入不会刷属性
      const firstVisit: boolean = !state.isVisited(cursor);
      if (firstVisit) {
        this.applyEffects(node.effects, state, notices);
      }
      state.markVisited(cursor);
      state.currentNodeId = cursor;
      state.chapter = node.chapter;
      state.updatedAt = Date.now();

      if (node.kind === NodeKind.EVALUATE) {
        const ending: EndingDef = this.resolveEnding(state);
        state.endingId = ending.id;
        cursor = ending.nodeId;
        continue;
      }
      if (node.kind === NodeKind.ENDING && node.endingId !== '') {
        state.endingId = node.endingId;
      }
      return notices;
    }
    throw new StoryError('LOOP_LIMIT', '剧情跳转次数超过上限，疑似存在循环引用');
  }

  /** 点击「继续」推进叙事节点 */
  advance(state: GameState): StepResult {
    const node: StoryNode = this.currentNode(state);
    if (node.kind === NodeKind.CHOICE) {
      throw new StoryError('NEED_CHOICE', '当前节点需要先做出选择');
    }
    if (node.kind === NodeKind.ENDING) {
      return new StepResult(this.view(state), []);
    }
    const next: string = this.effectiveNextId(node, state);
    if (next === '') {
      throw new StoryError('EMPTY_NEXT', '当前节点没有后续节点：' + node.id);
    }
    const notices: string[] = [];
    this.enter(state, next, notices);
    return new StepResult(this.view(state), notices);
  }

  /** 做出选择 */
  choose(state: GameState, choiceId: string): StepResult {
    const node: StoryNode = this.currentNode(state);
    if (node.kind !== NodeKind.CHOICE) {
      throw new StoryError('NOT_CHOICE', '当前节点不是选项节点：' + node.id);
    }
    let picked: Choice | null = null;
    for (let i = 0; i < node.choices.length; i++) {
      if (node.choices[i].id === choiceId) {
        picked = node.choices[i];
        break;
      }
    }
    if (picked === null) {
      throw new StoryError('UNKNOWN_CHOICE', '选项不存在：' + choiceId);
    }
    if (!this.allPass(picked.conditions, state)) {
      throw new StoryError('CHOICE_LOCKED', '该选项的前置条件未满足：' + picked.id);
    }
    const notices: string[] = [];
    this.applyEffects(picked.effects, state, notices);
    state.logChoice(new ChoiceRecord(node.id, picked.id, picked.text, state.chapter, Date.now()));
    this.enter(state, picked.targetId, notices);
    return new StepResult(this.view(state), notices);
  }

  /** 取当前节点，越界立即报错而不是静默返回空节点 */
  currentNode(state: GameState): StoryNode {
    const node: StoryNode | undefined = this.nodes.get(state.currentNodeId);
    if (node === undefined) {
      throw new StoryError('MISSING_NODE', '存档指向的节点已不存在：' + state.currentNodeId);
    }
    return node;
  }

  /** 变体可能改写去向，取实际去向 */
  private effectiveNextId(node: StoryNode, state: GameState): string {
    for (let i = 0; i < node.variants.length; i++) {
      const v: NodeVariant = node.variants[i];
      if (this.allPass(v.conditions, state) && v.nextId !== '') {
        return v.nextId;
      }
    }
    return node.nextId;
  }

  /**
   * 结局裁决：规则已按优先级倒序，命中第一条即返回；
   * 若全部未命中则使用优先级最低的兜底规则。
   */
  resolveEnding(state: GameState): EndingDef {
    for (let i = 0; i < this.rules.length; i++) {
      const rule: EndingRule = this.rules[i];
      if (this.allPass(rule.conditions, state)) {
        const ending: EndingDef | undefined = this.endings.get(rule.endingId);
        if (ending !== undefined) {
          return ending;
        }
      }
    }
    const fallback: EndingDef | undefined = this.endings.get(this.rules[this.rules.length - 1].endingId);
    if (fallback === undefined) {
      throw new StoryError('NO_ENDING', '没有任何结局可以命中');
    }
    return fallback;
  }

  // ------------------------------------------------------------------
  // 视图
  // ------------------------------------------------------------------

  /** 生成界面渲染数据（不修改状态） */
  view(state: GameState): NodeView {
    const node: StoryNode = this.currentNode(state);
    const view: NodeView = new NodeView();
    view.nodeId = node.id;
    view.chapter = node.chapter;
    view.chapterLabel = StoryEngine.chapterLabel(node.chapter);
    view.kind = node.kind;
    view.progress = this.progress(state);

    // 文案变体：让同一段剧情随状态产生不同叙述
    let speaker: string = node.speaker;
    let text: string = node.text;
    for (let i = 0; i < node.variants.length; i++) {
      if (this.allPass(node.variants[i].conditions, state)) {
        speaker = node.variants[i].speaker;
        text = node.variants[i].text;
        break;
      }
    }
    view.speaker = speaker;
    view.text = text;

    for (let i = 0; i < node.choices.length; i++) {
      const c: Choice = node.choices[i];
      let unlocked: boolean = true;
      let reason: string = '';
      for (let j = 0; j < c.conditions.length; j++) {
        if (!this.evaluate(c.conditions[j], state)) {
          unlocked = false;
          reason = c.conditions[j].describe();
          break;
        }
      }
      view.choices.push(new ChoiceView(c, unlocked, reason));
    }

    if (node.kind === NodeKind.ENDING) {
      view.ended = true;
      view.endingId = node.endingId;
      const ending: EndingDef | undefined = this.endings.get(node.endingId);
      view.ending = ending === undefined ? null : ending;
    }
    return view;
  }

  /** 进度百分比（已访问节点 / 全部节点） */
  progress(state: GameState): number {
    const total: number = this.nodes.size;
    if (total === 0) {
      return 0;
    }
    let visited: number = 0;
    state.visited.forEach((id: string) => {
      if (this.nodes.has(id)) {
        visited++;
      }
    });
    return Math.round(visited * 100 / total);
  }

  totalNodes(): number {
    return this.nodes.size;
  }

  allEndings(): EndingDef[] {
    const list: EndingDef[] = [];
    this.endings.forEach((e: EndingDef) => list.push(e));
    list.sort((a: EndingDef, b: EndingDef) => a.no - b.no);
    return list;
  }

  endingById(id: string): EndingDef | null {
    const e: EndingDef | undefined = this.endings.get(id);
    return e === undefined ? null : e;
  }

  static chapterLabel(chapter: number): string {
    if (chapter === 1) {
      return '第一章 · 雨夜旧账';
    }
    if (chapter === 2) {
      return '第二章 · 井下刻度';
    }
    if (chapter === 3) {
      return '第三章 · 胶片背面';
    }
    if (chapter === 4) {
      return '终章 · 退潮';
    }
    return '第' + chapter + '章';
  }
}
