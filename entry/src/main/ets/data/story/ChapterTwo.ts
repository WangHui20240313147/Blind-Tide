/**
 * 第二章剧情数据：井下刻度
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
    id: 'c2_room',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '闸房里立着三台手摇启闭机，摇把上挂着干枯的水草。墙上的刻度盘停在 3.4 米，指针背面被人用红漆点了三个小点，' +
      '像某种只有本人才懂的记号。',
    nextId: 'c2_room_search'
  }),
  new StoryNode({
    id: 'c2_room_search',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '操作台上积了厚厚一层灰，只有一处干净，是长方形的。',
    choices: [
      new Choice('room_book', '翻操作台下的值班簿', 'c2_book_read', [],
        [Effect.attr(AttrKey.CLUE, 2), Effect.item('gauge_book')], '纸比人诚实'),
      new Choice('room_gauge', '拆开自动记录仪的后盖', 'c2_gauge', [],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, -5)], '指针停在三米四，是谁让它停的？'),
      new Choice('room_flask', '先找柴油，把闸灯点上', 'c2_flask', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('filled_oil', true)], '先让灯亮着，别的事以后再说')
    ]
  }),
  new StoryNode({
    id: 'c2_book_read',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '值班簿最后一页写着：7 月 23 日 22:00 三米四二；23:40 三米四八；次日 00:20 三米五一。' +
      '可 23:40 那一格的数字被橡皮擦过，纸面磨穿了，背面能看见更深的铅笔印：四点零八。',
    nextId: 'c2_to_pit'
  }),
  new StoryNode({
    id: 'c2_gauge',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '记录仪里没有齿轮组，只有一卷纸带。纸带在 23:37 到 24:17 之间是空的——整整四十分钟，' +
      '笔尖离开纸面，像这段时间从来没有发生。',
    nextId: 'c2_to_pit'
  }),
  new StoryNode({
    id: 'c2_flask',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '柴油桶底下压着一张对折的便条，字是陆素云的：别让闸灯灭。你把便条展平塞进衣兜，' +
      '闸灯在头顶重新亮起来，把整间屋子照成一种旧黄色。',
    nextId: 'c2_to_pit'
  }),
  new StoryNode({
    id: 'c2_to_pit',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '楼梯尽头是观测井。井壁嵌着一排铜刻度，从上往下数，每十厘米一道，最下面那道被人用凿子敲平了。' +
      '潮水大约四十分钟后漫到井口。',
    nextId: 'c2_pit_gate'
  }),
  new StoryNode({
    id: 'c2_pit_gate',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '井盖被水泥封过，后来又被人凿开，凿口很新，边缘还挂着没干透的水泥屑。',
    nextId: 'c2_pit_choice',
    variants: [
      new NodeVariant([Condition.item('sluice_key')], '旁白',
        '闸房钥匙和井盖上的锁扣咬合的一瞬间，井里传上来一声轻响，像有人在下面往后退了一步。',
        'c2_pit_choice')
    ]
  }),
  new StoryNode({
    id: 'c2_pit_choice',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '井口冒出来的水汽是温的。',
    choices: [
      new Choice('pit_key', '用闸房钥匙开锁扣', 'c2_pit_in', [Condition.item('sluice_key')],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, 5)], '不破坏现场，也不惊动下面的东西'),
      new Choice('pit_pry', '用撬棍把井盖顶开', 'c2_pit_in', [Condition.attrGte(AttrKey.CLUE, 2)],
        [Effect.attr(AttrKey.SANITY, -10), Effect.flag('forced_pit', true)], '线索够了，能判断井盖的受力点'),
      new Choice('pit_wait', '先退回闸房，等退潮', 'c2_wait_lin', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.attr(AttrKey.TRUST, -5)], '活着比真相重要')
    ]
  }),
  new StoryNode({
    id: 'c2_wait_lin',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '程雨',
    text: '“等？”程雨把手电塞进你手里，“我等了二十九年。”她一个人下去了，脚步声在铁梯上敲了很久，' +
      '久得不像只有一个人。',
    nextId: 'c2_pit_in',
    effects: [Effect.flag('she_went_alone', true), Effect.attr(AttrKey.TRUST, -10)]
  }),
  new StoryNode({
    id: 'c2_pit_in',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '水已经漫到小腿。手电扫过去，井壁上钉着一只铁皮箱，箱盖用钢印刻着三个字：陆素云。' +
      '下面还有一行更小的：给敢对钟的人。',
    nextId: 'c2_case'
  }),
  new StoryNode({
    id: 'c2_case',
    chapter: 2,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '箱扣没有锁，水面上浮着一层薄薄的油光。',
    choices: [
      new Choice('case_open', '直接打开铁皮箱', 'c2_film_found', [],
        [Effect.item('film_roll'), Effect.attr(AttrKey.CLUE, 2), Effect.attr(AttrKey.SANITY, -5)], '她在等一个敢打开它的人'),
      new Choice('case_snap', '先拍下现场，再打开', 'c2_snap', [],
        [Effect.attr(AttrKey.CLUE, 1)], '如果我没能出去，这些照片就是证词')
    ]
  }),
  new StoryNode({
    id: 'c2_snap',
    chapter: 2,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '闪光灯亮起的一瞬，你在水面上看见了第二个影子。它抬手比你晚了半秒。',
    nextId: 'c2_film_found',
    effects: [Effect.attr(AttrKey.SANITY, -8), Effect.item('film_roll'), Effect.attr(AttrKey.CLUE, 1)]
  }),
  new StoryNode({
    id: 'c2_film_found',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '程雨',
    text: '铁皮箱里只有一卷 135 胶片，铁盒上贴着一条医用胶布，写着“北堤·7·23”。程雨的手在抖：' +
      '“她说她拍了十三格。前十二格都是水位，最后一格……”',
    nextId: 'c3_dev'
  })
];
