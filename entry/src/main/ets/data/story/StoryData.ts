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
export const START_NODE_ID: string = 'c1_dike';

/** 初始属性：清醒 60 / 信任 40 / 线索 0 */
export const INITIAL_ATTRS: Map<string, number> = new Map<string, number>();
INITIAL_ATTRS.set(AttrKey.SANITY, 60);
INITIAL_ATTRS.set(AttrKey.TRUST, 40);
INITIAL_ATTRS.set(AttrKey.CLUE, 0);

/** 全部剧情节点（42 个） */
export const STORY_NODES: StoryNode[] = CHAPTER_ONE.concat(CHAPTER_TWO).concat(CHAPTER_THREE);

/** 结局图鉴：no 决定图鉴展示顺序 */
export const ENDINGS: EndingDef[] = [
  new EndingDef('E_KEEPER', 'end_keeper', 1, '守堤人', 'S',
    '集齐闸房钥匙、水位记载簿与胶片，并亲手开闸。北堤的闸从此由你值守。'),
  new EndingDef('E_NIGHT', 'end_night', 2, '决口之夜', 'A',
    '看过胶片并掌握足够线索，让 1997 年那四十分钟见光。'),
  new EndingDef('E_EBB', 'end_ebb', 3, '潮退之后', 'B',
    '带着没有冲洗的答案离开，故事给出一个可以继续活下去的版本。'),
  new EndingDef('E_WALKER', 'end_walker', 4, '独行者', 'C',
    '始终与人保持距离，最终一个人离开北堤，闸灯由别人关掉。'),
  new EndingDef('E_WHITE', 'end_white', 5, '白潮', 'D',
    '清醒跌破 25，在井水与幻听中失去方向。')
];

/**
 * 结局判定规则：priority 越大越先匹配
 * 判定顺序 E_KEEPER → E_WHITE → E_NIGHT → E_WALKER → E_EBB（兜底）
 */
export const ENDING_RULES: EndingRule[] = [
  new EndingRule('E_KEEPER', 100, [
    Condition.item('sluice_key'),
    Condition.item('gauge_book'),
    Condition.item('film_roll'),
    Condition.flag('heard_film', true),
    Condition.attrGte(AttrKey.CLUE, 8)
  ]),
  new EndingRule('E_WHITE', 90, [
    Condition.attrLte(AttrKey.SANITY, 25)
  ]),
  new EndingRule('E_NIGHT', 80, [
    Condition.flag('heard_film', true),
    Condition.attrGte(AttrKey.CLUE, 6)
  ]),
  new EndingRule('E_WALKER', 70, [
    Condition.flag('kept_distance', true),
    Condition.attrLte(AttrKey.TRUST, 25)
  ]),
  new EndingRule('E_EBB', 0, [])
];

/** 创建引擎（构造函数内部会做整图校验，数据写错会立刻抛 StoryError） */
export function createEngine(): StoryEngine {
  return new StoryEngine(STORY_NODES, ENDINGS, ENDING_RULES, START_NODE_ID, INITIAL_ATTRS);
}
