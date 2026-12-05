/**
 * 剧情引擎 / 核心业务逻辑 测试
 * 覆盖：图校验、状态推进、条件门控、文案变体、五个结局、属性边界、优先级、异常分支。
 */
import { Harness } from './harness';
import { autoPlay, advanceTo, FIXED_NOW } from './helpers';
import { createEngine, STORY_NODES, ENDINGS, ENDING_RULES, START_NODE_ID, INITIAL_ATTRS } from '../entry/src/main/ets/data/story/StoryData';
import { StoryEngine, StoryError, NodeView, ChoiceView } from '../entry/src/main/ets/engine/StoryEngine';
import { GameState } from '../entry/src/main/ets/model/GameState';
import { AttrKey, Condition, Effect, NodeKind, StoryNode } from '../entry/src/main/ets/model/StoryTypes';

function endingOf(engine: StoryEngine, state: GameState): string {
  const view: NodeView = engine.view(state);
  if (view.ending === null) {
    return '(无结局)';
  }
  return state.endingId + '|' + view.ending.title;
}

function findChoice(view: NodeView, id: string): ChoiceView | null {
  for (let i = 0; i < view.choices.length; i++) {
    if (view.choices[i].choice.id === id) {
      return view.choices[i];
    }
  }
  return null;
}

export function runStoryTests(h: Harness): void {
  const engine: StoryEngine = createEngine();

  // ---------------- 正常 ----------------
  h.check('T01', '正常', '剧情图可完整加载并完成校验',
    'createEngine()', '42 个节点 / 5 个结局',
    engine.totalNodes() + ' 个节点 / ' + engine.allEndings().length + ' 个结局');

  const start: GameState = engine.start(FIXED_NOW);
  h.check('T02', '正常', '开新档的初始属性与起始节点',
    'engine.start(now)',
    START_NODE_ID + '|60|40|0|1',
    start.currentNodeId + '|' + start.attr(AttrKey.SANITY) + '|' + start.attr(AttrKey.TRUST) + '|' +
      start.attr(AttrKey.CLUE) + '|' + start.chapter);

  const toChoice: GameState = engine.start(FIXED_NOW);
  engine.advance(toChoice);
  engine.advance(toChoice);
  const choiceView: NodeView = engine.view(toChoice);
  h.check('T03', '正常', '连续「继续」后进入第一个选项节点',
    'advance() × 2', 'c1_shed_ask|choice|3',
    choiceView.nodeId + '|' + choiceView.kind + '|' + choiceView.choices.length);

  // 真相路线：先拿钥匙、下井、看过胶片
  const truthPath: string[] = ['guard_truth', 'hatch_key', 'walk_together', 'stairs_pit', 'pit_key',
    'case_open', 'dev_self', 'last_leave'];
  const truthState: GameState = autoPlay(engine, truthPath);
  h.check('T04', '正常', '真相路线：拿到钥匙 + 看过胶片 + 线索≥6',
    truthPath.join(' → '), 'E_NIGHT|决口之夜', endingOf(engine, truthState));

  // 隐藏路线：先上楼拿日志，集齐三件信物，线索≥8，再点灯
  const hiddenPath: string[] = ['guard_truth', 'hatch_key', 'walk_together', 'stairs_sluice', 'room_book',
    'pit_key', 'case_open', 'dev_self', 'last_gate'];
  const hiddenState: GameState = autoPlay(engine, hiddenPath);
  h.check('T05', '正常', '隐藏路线：集齐三件信物并开闸泄水',
    hiddenPath.join(' → '), 'E_KEEPER|守堤人', endingOf(engine, hiddenState));

  // 普通结局：不冲洗胶片
  const dawnPath: string[] = ['guard_truth', 'hatch_key', 'walk_together', 'stairs_pit', 'pit_key',
    'case_open', 'dev_keep', 'last_leave'];
  const dawnState: GameState = autoPlay(engine, dawnPath);
  h.check('T06', '正常', '普通路线：带走未冲洗的胶片',
    dawnPath.join(' → '), 'E_EBB|潮退之后', endingOf(engine, dawnState));

  // 独行结局：全程保持距离
  const alonePath: string[] = ['guard_lie', 'hatch_climb', 'walk_apart', 'stairs_pit', 'pit_wait',
    'case_open', 'dev_keep', 'last_leave'];
  const aloneState: GameState = autoPlay(engine, alonePath);
  h.check('T07', '正常', '独行路线：信任≤25 且从未合作',
    alonePath.join(' → '), 'E_WALKER|独行者', endingOf(engine, aloneState));

  // 溺者结局：理智被打到 25 以下
  const lostPath: string[] = ['guard_lie', 'hatch_walk', 'hatch_climb', 'walk_apart', 'stairs_pit',
    'pit_pry', 'case_open', 'dev_self', 'last_gate'];
  const lostState: GameState = autoPlay(engine, lostPath);
  h.check('T08', '正常', '失控路线：理智降到 15，触发掉落结局',
    lostPath.join(' → '), 'E_WHITE|白潮', endingOf(engine, lostState));

  // 文案变体：有钥匙 / 没钥匙，同一节点叙述不同
  const keyState: GameState = engine.start(FIXED_NOW);
  engine.advance(keyState);
  engine.advance(keyState);
  engine.choose(keyState, 'guard_truth');
  const keyGate: NodeView = advanceTo(engine, keyState, 'c1_hatch');
  const noKeyState: GameState = engine.start(FIXED_NOW);
  engine.advance(noKeyState);
  engine.advance(noKeyState);
  engine.choose(noKeyState, 'guard_lie');
  const noKeyGate: NodeView = advanceTo(engine, noKeyState, 'c1_hatch');
  h.check('T09', '正常', '文案变体：持钥匙时 c1_hatch 呈现不同叙述',
    '持 sluice_key / 未持 sluice_key',
    'true|false',
    (keyGate.text.indexOf('闸房钥匙') >= 0).toString() + '|' + (noKeyGate.text.indexOf('闸房钥匙') >= 0).toString());

  // 条件门控：无钥匙时「用闸房钥匙开门」锁定并给出原因
  const keyGateChoice: NodeView = advanceTo(engine, keyState, 'c1_hatch_choice');
  const noKeyGateChoice: NodeView = advanceTo(engine, noKeyState, 'c1_hatch_choice');
  const lockedChoice: ChoiceView | null = findChoice(noKeyGateChoice, 'hatch_key');
  const unlockedChoice: ChoiceView | null = findChoice(keyGateChoice, 'hatch_key');
  h.check('T10', '正常', '未持钥匙时选项被锁定并显示原因，持钥匙时可选',
    'view(c1_hatch_choice) 有/无 sluice_key',
    'false|需要道具：闸房钥匙|true',
    (lockedChoice === null ? 'null' : lockedChoice.unlocked + '|' + lockedChoice.reason) + '|' +
      (unlockedChoice === null ? 'null' : unlockedChoice.unlocked.toString()));

  // 一次性标记：绕塔只能绕一次，第二次该选项锁定
  const aroundState: GameState = engine.start(FIXED_NOW);
  engine.advance(aroundState);
  engine.advance(aroundState);
  engine.choose(aroundState, 'guard_lie');
  advanceTo(engine, aroundState, 'c1_hatch_choice');
  engine.choose(aroundState, 'hatch_walk');
  const aroundView: NodeView = advanceTo(engine, aroundState, 'c1_hatch_choice');
  const aroundChoice: ChoiceView | null = findChoice(aroundView, 'hatch_walk');
  h.check('T11', '正常', '节点效果只生效一次：绕塔后该选项不再可选',
    '连续两次进入 c1_hatch_choice',
    'false|需要前置选择条件|2',
    (aroundChoice === null ? 'null' : aroundChoice.unlocked + '|' + aroundChoice.reason) + '|' +
      aroundState.attr(AttrKey.CLUE));

  // 结局优先级：真相(80) 高于 独行者(70)
  const priorityState: GameState = autoPlay(engine, truthPath);
  priorityState.setFlag('kept_distance', true);
  priorityState.setAttr(AttrKey.TRUST, 10);
  h.check('T12', '正常', '结局规则按优先级匹配：真相结局优先于独行结局',
    'truth 存档 + kept_distance=true + trust=10',
    'E_NIGHT', engine.resolveEnding(priorityState).id);

  // 结局优先级：隐藏(100) 高于 溺者(90)
  const hiddenLowSanity: GameState = autoPlay(engine, hiddenPath);
  hiddenLowSanity.setAttr(AttrKey.SANITY, 10);
  h.check('T13', '正常', '隐藏结局优先级高于失控结局',
    'hidden 存档 + sanity=10', 'E_KEEPER', engine.resolveEnding(hiddenLowSanity).id);

  // 选择日志
  h.check('T14', '正常', '每次选择都写入决策日志',
    'truthPath 共 8 次选择', '8', truthState.choiceLog.length.toString());

  // ---------------- 边界 ----------------
  const capState: GameState = new GameState();
  capState.setAttr(AttrKey.SANITY, 95);
  const capped: number = capState.addAttr(AttrKey.SANITY, 20);
  h.check('T15', '边界', '属性上限裁剪：95 + 20 只生效 5 点',
    'sanity=95, delta=+20', '5|100', capped + '|' + capState.attr(AttrKey.SANITY));

  const floorState: GameState = new GameState();
  floorState.setAttr(AttrKey.CLUE, 3);
  const floored: number = floorState.addAttr(AttrKey.CLUE, -10);
  h.check('T16', '边界', '属性下限裁剪：3 - 10 只扣 3 点，不会出现负数',
    'clue=3, delta=-10', '-3|0', floored + '|' + floorState.attr(AttrKey.CLUE));

  const thresholdState: GameState = new GameState();
  thresholdState.setAttr(AttrKey.CLUE, 2);
  const atThreshold: boolean = engine.evaluate(Condition.attrGte(AttrKey.CLUE, 2), thresholdState);
  thresholdState.setAttr(AttrKey.CLUE, 1);
  const belowThreshold: boolean = engine.evaluate(Condition.attrGte(AttrKey.CLUE, 2), thresholdState);
  h.check('T17', '边界', '阈值条件取等号时视为满足',
    'clue=2 / clue=1, 条件 clue≥2', 'true|false', atThreshold + '|' + belowThreshold);

  const itemState: GameState = new GameState();
  const firstAdd: boolean = itemState.addItem('film_roll');
  const secondAdd: boolean = itemState.addItem('film_roll');
  h.check('T18', '边界', '重复获得同一道具不产生副本',
    'addItem(film_roll) 两次', 'true|false|1',
    firstAdd + '|' + secondAdd + '|' + itemState.items.length);

  const endingCount: number = engine.allEndings().length;
  h.check('T19', '边界', '图鉴按序号排序且数量为 5',
    'allEndings()', 'E_KEEPER|5',
    engine.allEndings()[0].id + '|' + endingCount);

  const p: number = engine.progress(hiddenState);
  h.check('T20', '边界', '结局存档的探索度落在 0~100 之间（未走遍互斥分支）',
    'hidden 存档 progress()', 'true', (p > 0 && p < 100).toString());

  // ---------------- 异常 ----------------
  h.expectErrorCode('T21', '异常', '叙事节点上调用 choose() 抛出 NOT_CHOICE',
    'choose(c1_dike 上的任意选项)', 'NOT_CHOICE', () => {
      const s: GameState = engine.start(FIXED_NOW);
      engine.choose(s, 'hatch_key');
    });

  h.expectErrorCode('T22', '异常', '选项 id 不存在时抛出 UNKNOWN_CHOICE',
    'choose(c1_shed_ask, "not_exist")', 'UNKNOWN_CHOICE', () => {
      const s: GameState = engine.start(FIXED_NOW);
      engine.advance(s);
      engine.advance(s);
      engine.choose(s, 'not_exist');
    });

  h.expectErrorCode('T23', '异常', '条件未满足的选项无法强行选择',
    'choose(c1_hatch_choice, "hatch_key") 无钥匙', 'CHOICE_LOCKED', () => {
      const s: GameState = engine.start(FIXED_NOW);
      engine.advance(s);
      engine.advance(s);
      engine.choose(s, 'guard_lie');
      engine.advance(s);
      engine.advance(s);
      engine.choose(s, 'hatch_key');
    });

  h.expectErrorCode('T24', '异常', '选项节点上调用 advance() 抛出 NEED_CHOICE',
    'advance(c1_shed_ask)', 'NEED_CHOICE', () => {
      const s: GameState = engine.start(FIXED_NOW);
      engine.advance(s);
      engine.advance(s);
      engine.advance(s);
    });

  h.expectErrorCode('T25', '异常', '剧情节点 id 重复时构造引擎失败',
    '两个 id 均为 dup 的节点', 'DUP_NODE', () => {
      const a: StoryNode = new StoryNode({ id: 'dup', chapter: 1, kind: NodeKind.DIALOGUE, text: 'a', nextId: 'dup2' });
      const b: StoryNode = new StoryNode({ id: 'dup', chapter: 1, kind: NodeKind.DIALOGUE, text: 'b', nextId: 'dup2' });
      const c: StoryNode = new StoryNode({ id: 'dup2', chapter: 1, kind: NodeKind.DIALOGUE, text: 'c', nextId: 'dup' });
      new StoryEngine([a, b, c], ENDINGS, ENDING_RULES, 'dup', INITIAL_ATTRS);
    });

  h.expectErrorCode('T26', '异常', '节点指向不存在的目标时构造引擎失败',
    'nextId = "ghost"', 'DANGLING_TARGET', () => {
      const a: StoryNode = new StoryNode({ id: 'a', chapter: 1, kind: NodeKind.DIALOGUE, text: 'a', nextId: 'ghost' });
      new StoryEngine([a], ENDINGS, ENDING_RULES, 'a', INITIAL_ATTRS);
    });

  h.expectErrorCode('T27', '异常', '起始节点不存在时构造引擎失败',
    'startNodeId = "nowhere"', 'BAD_START', () => {
      const a: StoryNode = new StoryNode({ id: 'a', chapter: 1, kind: NodeKind.DIALOGUE, text: 'a', nextId: '' });
      new StoryEngine([a], ENDINGS, ENDING_RULES, 'nowhere', INITIAL_ATTRS);
    });

  h.expectErrorCode('T28', '异常', '存档指向的节点被删除后读取报 MISSING_NODE',
    'state.currentNodeId = "removed"', 'MISSING_NODE', () => {
      const s: GameState = engine.start(FIXED_NOW);
      s.currentNodeId = 'removed';
      engine.view(s);
    });

  // 章节标签
  h.check('T29', '正常', '章节标签与进度随状态变化',
    'chapter=2 / chapter=4', '第二章 · 井下刻度|终章 · 退潮',
    StoryEngine.chapterLabel(2) + '|' + StoryEngine.chapterLabel(4));

  // 空条件组视为满足（兜底结局依赖这一点）
  const emptyCond: boolean = engine.allPass([], engine.start(FIXED_NOW));
  h.check('T30', '边界', '空条件组视为满足，保证兜底结局可命中',
    'allPass([])', 'true', emptyCond.toString());
}
