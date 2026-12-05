/**
 * 第二章剧情数据：水下回声
 */

import {
  Choice,
  Condition,
  Effect,
  NodeKind,
  NodeVariant,
  StoryNode,
  AttrKey
} from '../../model/StoryTypes';

export const CHAPTER_TWO: StoryNode[] = [
  new StoryNode({
    id: 'c2_lamp',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '灯室的玻璃裂了三块，用胶带粘着。透镜还在转，转速却不对——它转得太稳了，稳得不像一台坏了的灯。',
    nextId: 'c2_lamp_search'
  }),
  new StoryNode({
    id: 'c2_lamp_search',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '操作台上落着一层盐，只有一处没有灰。',
    choices: [
      new Choice('lamp_log', '翻找操作台下的航海日志', 'c2_log_read', [],
        [Effect.attr(AttrKey.CLUE, 2), Effect.item('sea_log')], '纸比人诚实'),
      new Choice('lamp_machine', '拆开灯机后盖', 'c2_machine', [],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, -5)], '灯为什么转得这么稳？'),
      new Choice('lamp_oil', '先找备用灯油，把灯点亮', 'c2_oil', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('lamp_oiled', true)], '先让灯亮着，别的事以后再说')
    ]
  }),
  new StoryNode({
    id: 'c2_log_read',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '日志最后一页写着：1999年11月17日，“回声号”在雾中触礁，四十七人。记录者的名字被撕掉了，' +
      '撕口很新，边缘还挂着纸毛。',
    nextId: 'c2_to_basement'
  }),
  new StoryNode({
    id: 'c2_machine',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '后盖里没有齿轮，只有一卷铜线和一个用胶布固定的定时器。有人把灯塔改成了信标——每隔七分钟，' +
      '向同一个坐标闪一次。',
    nextId: 'c2_to_basement'
  }),
  new StoryNode({
    id: 'c2_oil',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '灯油桶下压着一块布，布上是姐姐的字：别让灯灭。你把布折好塞进口袋，灯芯在你身后重新烧起来。',
    nextId: 'c2_to_basement'
  }),
  new StoryNode({
    id: 'c2_to_basement',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '楼梯尽头传来水声。不是海浪，是水在狭窄空间里被反复搅动的声音。潮水大约四十分钟后涨到最高。',
    nextId: 'c2_basement_door'
  }),
  new StoryNode({
    id: 'c2_basement_door',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '地下室的门是铁的，锁已经被撬坏，但门后有什么东西顶着，推不开。',
    nextId: 'c2_basement_choice',
    variants: [
      new NodeVariant([Condition.item('brass_key')], '旁白',
        '铜钥匙和锁孔咬合的一瞬间，门后传来一声轻响，像有人在里面往后退了一步。', 'c2_basement_choice')
    ]
  }),
  new StoryNode({
    id: 'c2_basement_choice',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '门缝里渗出来的水是温的。',
    choices: [
      new Choice('base_key', '用铜钥匙开锁', 'c2_basement_in', [Condition.item('brass_key')],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, 5)], '不破坏现场，也不惊动门后的东西'),
      new Choice('base_force', '用铁棍撬开', 'c2_basement_in', [Condition.attrGte(AttrKey.CLUE, 2)],
        [Effect.attr(AttrKey.SANITY, -10), Effect.flag('forced_door', true)], '线索够了，能判断门后的支撑点'),
      new Choice('base_retreat', '先退回灯室，等潮水退', 'c2_retreat', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.attr(AttrKey.TRUST, -5)], '活着比真相重要')
    ]
  }),
  new StoryNode({
    id: 'c2_retreat',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '林夏',
    text: '“等？”林夏把手电塞进你手里，“我等了三年。”她一个人下去了，脚步声在铁梯上敲了很久，' +
      '久得不像只有一个人。',
    nextId: 'c2_basement_in',
    effects: [Effect.flag('lin_went_alone', true), Effect.attr(AttrKey.TRUST, -10)]
  }),
  new StoryNode({
    id: 'c2_basement_in',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '水已经漫到小腿。手电扫过去，墙上钉着一只铁盒，盒盖刻着姐姐的名字，下面还有一行更小的字：' +
      '给听得见的人。',
    nextId: 'c2_box'
  }),
  new StoryNode({
    id: 'c2_box',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '铁盒没有上锁。水面上浮着一层薄薄的光。',
    choices: [
      new Choice('box_open', '直接打开铁盒', 'c2_tape_found', [],
        [Effect.item('tape'), Effect.attr(AttrKey.CLUE, 2), Effect.attr(AttrKey.SANITY, -5)], '她在等我打开它'),
      new Choice('box_photo', '先拍下现场，再打开', 'c2_tape_photo', [],
        [Effect.attr(AttrKey.CLUE, 1)], '如果我没能出去，这些照片就是证词')
    ]
  }),
  new StoryNode({
    id: 'c2_tape_photo',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '闪光灯亮起的一瞬，你在水面上看见了第二个影子。它抬手比你晚了半秒。',
    nextId: 'c2_tape_found',
    effects: [Effect.attr(AttrKey.SANITY, -8), Effect.item('tape'), Effect.attr(AttrKey.CLUE, 1)]
  }),
  new StoryNode({
    id: 'c2_tape_found',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '林夏',
    text: '铁盒里只有一盘磁带，标签上是姐姐的字：“雾港·第七次”。林夏的手在抖：“她录了七次。前六次，' +
      '她都说自己没听见任何东西。”',
    nextId: 'c3_tape'
  })
];
