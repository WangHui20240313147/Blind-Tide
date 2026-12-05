/**
 * 剧情总装配
 * 把三章节点、结局图鉴、判定规则与初始属性组装成可运行的 StoryEngine。
 */

import {
  Condition,
  EndingDef,
  EndingRule,
  StoryNode,
  AttrKey
} from '../../model/StoryTypes';
import { StoryEngine } from '../../engine/StoryEngine';
import { CHAPTER_ONE } from './ChapterOne';
import { CHAPTER_TWO } from './ChapterTwo';
import { CHAPTER_THREE } from './ChapterThree';

/** 起始节点 */
export const START_NODE_ID: string = 'c1_ferry';

/** 初始属性：理智 60 / 信任 40 / 线索 0 */
export const INITIAL_ATTRS: Map<string, number> = new Map<string, number>();
INITIAL_ATTRS.set(AttrKey.SANITY, 60);
INITIAL_ATTRS.set(AttrKey.TRUST, 40);
INITIAL_ATTRS.set(AttrKey.CLUE, 0);

/** 全部剧情节点（38 个） */
export const STORY_NODES: StoryNode[] = CHAPTER_ONE.concat(CHAPTER_TWO).concat(CHAPTER_THREE);

/** 结局图鉴：no 决定图鉴展示顺序 */
export const ENDINGS: EndingDef[] = [
  new EndingDef('E_HIDDEN', 'end_hidden', 1, '灯塔守夜人', 'S',
    '集齐铜钥匙、航海日志与录音带，并点亮灯塔。雾港的灯从此由你亲手维护。'),
  new EndingDef('E_TRUTH', 'end_truth', 2, '潮汐的回声', 'A',
    '听过磁带并掌握足够线索，让 1999 年的七分钟见光。'),
  new EndingDef('E_DAWN', 'end_dawn', 3, '晨雾将散', 'B',
    '带着未解开的答案离开，故事给出一个可以继续活下去的版本。'),
  new EndingDef('E_ALONE', 'end_alone', 4, '独行者', 'C',
    '始终与人保持距离，最终一个人走出雾港，灯塔由别人关掉。'),
  new EndingDef('E_LOST', 'end_lost', 5, '雾中溺者', 'D',
    '理智跌破 25，在潮水与幻听中失去方向。')
];

/**
 * 结局判定规则：priority 越大越先匹配
 * 判定顺序 E_HIDDEN → E_LOST → E_TRUTH → E_ALONE → E_DAWN（兜底）
 */
export const ENDING_RULES: EndingRule[] = [
  new EndingRule('E_HIDDEN', 100, [
    Condition.item('brass_key'),
    Condition.item('sea_log'),
    Condition.item('tape'),
    Condition.flag('played', true),
    Condition.attrGte(AttrKey.CLUE, 8)
  ]),
  new EndingRule('E_LOST', 90, [
    Condition.attrLte(AttrKey.SANITY, 25)
  ]),
  new EndingRule('E_TRUTH', 80, [
    Condition.flag('played', true),
    Condition.attrGte(AttrKey.CLUE, 6)
  ]),
  new EndingRule('E_ALONE', 70, [
    Condition.flag('alone', true),
    Condition.attrLte(AttrKey.TRUST, 25)
  ]),
  new EndingRule('E_DAWN', 0, [])
];

/** 创建引擎（构造函数内部会做整图校验，数据写错会立刻抛 StoryError） */
export function createEngine(): StoryEngine {
  return new StoryEngine(STORY_NODES, ENDINGS, ENDING_RULES, START_NODE_ID, INITIAL_ATTRS);
}
