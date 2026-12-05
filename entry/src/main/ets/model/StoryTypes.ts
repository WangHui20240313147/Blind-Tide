/**
 * 剧情领域模型
 * ------------------------------------------------------------------
 * 本文件为纯 TypeScript（不引用任何 HarmonyOS API），因此既能被 ArkTS
 * 页面直接 import，也能被 tests/ 下的 Node 单元测试直接加载，便于 Mock 打桩。
 *
 * 设计要点：
 * 1. 用「条件 Condition」与「效果 Effect」把剧情分支逻辑从文案中剥离，
 *    剧情数据只描述“说什么/给什么”，判定交给 StoryEngine，便于扩展与测试。
 * 2. 属性、标记、道具、足迹全部集中在 GameState，可整体序列化，实现存档。
 */

/** 节点类型 */
export enum NodeKind {
  /** 纯叙事节点：点击继续，走到 nextId */
  DIALOGUE = 'dialogue',
  /** 选项节点：玩家必须做出选择才能继续 */
  CHOICE = 'choice',
  /** 判定节点：按结局规则优先级自动裁决，不显示给玩家 */
  EVALUATE = 'evaluate',
  /** 结局节点：流程终点 */
  ENDING = 'ending'
}

/** 条件类型 */
export enum CondKind {
  /** 数值属性比较，如 理智 >= 40 */
  ATTR = 'attr',
  /** 布尔标记，如 with_lin == true */
  FLAG = 'flag',
  /** 是否持有道具 */
  ITEM = 'item',
  /** 是否访问过某节点 */
  VISITED = 'visited',
  /** 是否带有某个剧情标记（用于记录“做过某事”） */
  TAG = 'tag'
}

/** 比较运算符 */
export enum CompareOp {
  GTE = 'gte',
  LTE = 'lte',
  GT = 'gt',
  LT = 'lt',
  EQ = 'eq',
  NEQ = 'neq'
}

/** 效果类型 */
export enum EffectKind {
  /** 修改数值属性（带上下限裁剪） */
  ATTR = 'attr',
  /** 设置布尔标记 */
  FLAG = 'flag',
  /** 获得道具 */
  ITEM = 'item',
  /** 失去道具 */
  REMOVE_ITEM = 'removeItem',
  /** 打上剧情标记 */
  TAG = 'tag'
}

/** 三个核心属性键 */
export enum AttrKey {
  SANITY = 'sanity',
  TRUST = 'trust',
  CLUE = 'clue'
}

/** 属性中文名，用于界面与效果提示 */
export function attrLabel(key: string): string {
  if (key === AttrKey.SANITY) {
    return '理智';
  }
  if (key === AttrKey.TRUST) {
    return '信任';
  }
  if (key === AttrKey.CLUE) {
    return '线索';
  }
  return key;
}

/** 道具中文名，用于效果提示与背包 */
export function itemLabel(key: string): string {
  if (key === 'sluice_key') {
    return '闸房钥匙';
  }
  if (key === 'gauge_book') {
    return '水位记载簿';
  }
  if (key === 'film_roll') {
    return '胶片';
  }
  return key;
}

/**
 * 条件：一个可判定的布尔表达式
 * 使用静态工厂方法构造，避免在剧情数据里写大量可选参数。
 */
export class Condition {
  readonly kind: CondKind;
  readonly key: string;
  readonly op: CompareOp;
  readonly numValue: number;
  readonly boolValue: boolean;

  private constructor(kind: CondKind, key: string, op: CompareOp, numValue: number, boolValue: boolean) {
    this.kind = kind;
    this.key = key;
    this.op = op;
    this.numValue = numValue;
    this.boolValue = boolValue;
  }

  /** 属性 >= 阈值 */
  static attrGte(key: string, value: number): Condition {
    return new Condition(CondKind.ATTR, key, CompareOp.GTE, value, false);
  }

  /** 属性 <= 阈值 */
  static attrLte(key: string, value: number): Condition {
    return new Condition(CondKind.ATTR, key, CompareOp.LTE, value, false);
  }

  /** 属性 >= 阈值（clue 等语义更自然的写法） */
  static attrAtLeast(key: string, value: number): Condition {
    return new Condition(CondKind.ATTR, key, CompareOp.GTE, value, false);
  }

  /** 布尔标记等于指定值 */
  static flag(key: string, value: boolean): Condition {
    return new Condition(CondKind.FLAG, key, CompareOp.EQ, 0, value);
  }

  /** 持有道具 */
  static item(key: string): Condition {
    return new Condition(CondKind.ITEM, key, CompareOp.EQ, 1, true);
  }

  /** 访问过节点 */
  static visited(nodeId: string): Condition {
    return new Condition(CondKind.VISITED, nodeId, CompareOp.EQ, 1, true);
  }

  /** 带有剧情标记 */
  static tag(key: string): Condition {
    return new Condition(CondKind.TAG, key, CompareOp.EQ, 1, true);
  }

  /** 生成给玩家看的锁定原因 */
  describe(): string {
    if (this.kind === CondKind.ITEM) {
      return '需要道具：' + itemLabel(this.key);
    }
    if (this.kind === CondKind.ATTR) {
      if (this.op === CompareOp.GTE) {
        return '需要 ' + attrLabel(this.key) + ' ≥ ' + this.numValue;
      }
      if (this.op === CompareOp.LTE) {
        return '需要 ' + attrLabel(this.key) + ' ≤ ' + this.numValue;
      }
      return '需要 ' + attrLabel(this.key);
    }
    if (this.kind === CondKind.FLAG) {
      return '需要前置选择条件';
    }
    if (this.kind === CondKind.VISITED) {
      return '需要先经历对应剧情';
    }
    return '需要前置线索';
  }
}

/**
 * 效果：对 GameState 的一次作用
 */
export class Effect {
  readonly kind: EffectKind;
  readonly key: string;
  /** 属性变化量；布尔标记用 1/0 表示 true/false */
  readonly delta: number;

  private constructor(kind: EffectKind, key: string, delta: number) {
    this.kind = kind;
    this.key = key;
    this.delta = delta;
  }

  static attr(key: string, delta: number): Effect {
    return new Effect(EffectKind.ATTR, key, delta);
  }

  static flag(key: string, value: boolean): Effect {
    return new Effect(EffectKind.FLAG, key, value ? 1 : 0);
  }

  static item(key: string): Effect {
    return new Effect(EffectKind.ITEM, key, 1);
  }

  static removeItem(key: string): Effect {
    return new Effect(EffectKind.REMOVE_ITEM, key, 1);
  }

  static tag(key: string): Effect {
    return new Effect(EffectKind.TAG, key, 1);
  }
}

/**
 * 选项：一次玩家决策
 */
export class Choice {
  readonly id: string;
  readonly text: string;
  readonly targetId: string;
  readonly conditions: Condition[];
  readonly effects: Effect[];
  /** 选项下方的补充说明，可为空 */
  readonly tip: string;

  constructor(id: string, text: string, targetId: string, conditions: Condition[], effects: Effect[], tip: string) {
    this.id = id;
    this.text = text;
    this.targetId = targetId;
    this.conditions = conditions;
    this.effects = effects;
    this.tip = tip;
  }
}

/**
 * 节点文案变体：同一节点根据存档状态呈现不同叙述
 * 条件命中第一条即使用，用于体现“状态驱动剧情”。
 */
export class NodeVariant {
  readonly conditions: Condition[];
  readonly speaker: string;
  readonly text: string;
  /** 变体可以改写去向；为空则沿用节点的 nextId */
  readonly nextId: string;

  constructor(conditions: Condition[], speaker: string, text: string, nextId: string) {
    this.conditions = conditions;
    this.speaker = speaker;
    this.text = text;
    this.nextId = nextId;
  }
}

/** 构造 StoryNode 的参数包（避免超长构造函数） */
export interface StoryNodeParam {
  id: string;
  chapter: number;
  kind: NodeKind;
  speaker?: string;
  text?: string;
  nextId?: string;
  choices?: Choice[];
  variants?: NodeVariant[];
  /** 节点出现条件：不满足则静默跳到 nextId */
  conditions?: Condition[];
  /** 进入节点时一次性生效（重复进入不再叠加） */
  effects?: Effect[];
  endingId?: string;
}

/** 剧情节点 */
export class StoryNode {
  readonly id: string;
  readonly chapter: number;
  readonly kind: NodeKind;
  readonly speaker: string;
  readonly text: string;
  readonly nextId: string;
  readonly choices: Choice[];
  readonly variants: NodeVariant[];
  readonly conditions: Condition[];
  readonly effects: Effect[];
  readonly endingId: string;

  constructor(param: StoryNodeParam) {
    this.id = param.id;
    this.chapter = param.chapter;
    this.kind = param.kind;
    this.speaker = param.speaker === undefined ? '' : param.speaker;
    this.text = param.text === undefined ? '' : param.text;
    this.nextId = param.nextId === undefined ? '' : param.nextId;
    this.choices = param.choices === undefined ? [] : param.choices;
    this.variants = param.variants === undefined ? [] : param.variants;
    this.conditions = param.conditions === undefined ? [] : param.conditions;
    this.effects = param.effects === undefined ? [] : param.effects;
    this.endingId = param.endingId === undefined ? '' : param.endingId;
  }
}

/** 结局定义（图鉴条目） */
export class EndingDef {
  readonly id: string;
  readonly nodeId: string;
  /** 图鉴序号 */
  readonly no: number;
  readonly title: string;
  readonly rank: string;
  readonly summary: string;

  constructor(id: string, nodeId: string, no: number, title: string, rank: string, summary: string) {
    this.id = id;
    this.nodeId = nodeId;
    this.no = no;
    this.title = title;
    this.rank = rank;
    this.summary = summary;
  }
}

/** 结局判定规则：priority 大者优先，条件全部满足才命中 */
export class EndingRule {
  readonly endingId: string;
  readonly priority: number;
  readonly conditions: Condition[];

  constructor(endingId: string, priority: number, conditions: Condition[]) {
    this.endingId = endingId;
    this.priority = priority;
    this.conditions = conditions;
  }
}
