/**
 * 第一章剧情数据：雾中来客
 * 剧情节点只描述内容，分支判定全部交给 StoryEngine。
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

export const CHAPTER_ONE: StoryNode[] = [
  new StoryNode({
    id: 'c1_ferry',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '渡轮熄了引擎，靠着惯性撞上旧码头。雾比记忆里更厚，能见度不到十米，只有灯塔的光在远处一明一灭，' +
      '像有人正缓慢地眨眼。',
    nextId: 'c1_pier',
    effects: [Effect.tag('arrived_island')]
  }),
  new StoryNode({
    id: 'c1_pier',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老周',
    text: '“末班船三年前就停了。”守塔人老周把烟按灭在缆桩上，火星落进水里，“岛上现在只有我一个活人。' +
      '你来做什么？”',
    nextId: 'c1_pier_ask'
  }),
  new StoryNode({
    id: 'c1_pier_ask',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '海风从两个人中间穿过去。',
    choices: [
      new Choice('zhou_truth', '“我来找沈汀。三年前她在这里失踪。”', 'c1_zhou_truth', [],
        [Effect.attr(AttrKey.CLUE, 1), Effect.tag('asked_truth')], '把目的说清楚，也许能换到真话'),
      new Choice('zhou_lie', '“地质勘测。最近这一带潮汐异常。”', 'c1_zhou_lie', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('lied_to_zhou', true)], '少一个敌人，也少一个知情者'),
      new Choice('zhou_silent', '什么也不说，绕过他走向灯塔', 'c1_zhou_silent', [],
        [Effect.attr(AttrKey.SANITY, -5), Effect.flag('silent_start', true)], '有些问题，问出口就会得到答案')
    ]
  }),
  new StoryNode({
    id: 'c1_zhou_truth',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老周',
    text: '老周盯着你看了很久，从抽屉里摸出一把发黑的铜钥匙：“她走之前把它留在我这儿，说如果有一天有人带着' +
      '她的声音来，就把钥匙给他。”他顿了顿，“你身上有她的味道。”',
    nextId: 'c1_gate',
    effects: [Effect.item('brass_key'), Effect.attr(AttrKey.CLUE, 1)]
  }),
  new StoryNode({
    id: 'c1_zhou_lie',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老周',
    text: '“勘测？”老周笑了一声，那笑没有到眼睛里，“上一个这么说的人，把船停在了礁石上。你要上去就上去，' +
      '灯塔的锁三年前就锈死了。”',
    nextId: 'c1_gate'
  }),
  new StoryNode({
    id: 'c1_zhou_silent',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '你什么也没说。老周在你背后看了很久，海风把他的叹息吹散：“灯还亮着，就说明还有人在等。”',
    nextId: 'c1_gate'
  }),
  new StoryNode({
    id: 'c1_gate',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '铁门上的锁孔塞满了盐晶，你推了一下，整座塔都在响。',
    nextId: 'c1_gate_choice',
    variants: [
      new NodeVariant([Condition.item('brass_key')], '旁白',
        '铜钥匙插进锁孔，盐晶簌簌落下，锁芯转动的声响像有人在你耳边松了一口气。', 'c1_gate_choice')
    ]
  }),
  new StoryNode({
    id: 'c1_gate_choice',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '潮水还有半小时漫上台阶。',
    choices: [
      new Choice('gate_key', '用铜钥匙开门', 'c1_hall_key', [Condition.item('brass_key')],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, 5)], '直接、安静，也不会留下痕迹'),
      new Choice('gate_window', '从侧面的破窗翻进去', 'c1_hall_window', [],
        [Effect.attr(AttrKey.SANITY, -10), Effect.flag('entered_by_window', true)], '快，但要付点代价'),
      new Choice('gate_around', '先绕着塔基走一圈', 'c1_around', [Condition.flag('walked_around', false)],
        [Effect.attr(AttrKey.CLUE, 2), Effect.flag('walked_around', true)], '灯为什么一直亮着？答案也许在塔外')
    ]
  }),
  new StoryNode({
    id: 'c1_around',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '塔基东侧有一道新刷的水泥，和塔的年纪格格不入。你用指节敲了敲，声音是空的——下面有空间。',
    nextId: 'c1_gate_choice'
  }),
  new StoryNode({
    id: 'c1_hall_key',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '门轴惨叫。塔内比外面更冷，空气里浮着铁锈和陈年灯油的味道，楼梯一圈一圈往上，看不到头。',
    nextId: 'c1_meet'
  }),
  new StoryNode({
    id: 'c1_hall_window',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '玻璃在手背上划开一道口子。落地时你听见楼上有椅子拖动的声音——可这里本该没有人。',
    nextId: 'c1_meet'
  }),
  new StoryNode({
    id: 'c1_meet',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '林夏',
    text: '一束手电光从楼梯上扫下来。“别动。”是个女人的声音，“沈砚？你姐姐没说过，这地方不能一个人来吗？”' +
      '她叫林夏，三年前和沈汀一起上岛的电台记者。',
    nextId: 'c1_meet_choice'
  }),
  new StoryNode({
    id: 'c1_meet_choice',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '她的手电光一直照着我的眼睛，没有移开。',
    choices: [
      new Choice('meet_share', '把手电分她一半，一起走', 'c1_together', [],
        [Effect.attr(AttrKey.TRUST, 20), Effect.flag('with_lin', true)], '雾里两个人比一个人活得久'),
      new Choice('meet_apart', '保持距离，让她走在前面', 'c1_apart', [],
        [Effect.attr(AttrKey.TRUST, -10), Effect.flag('alone', true)], '我谁都不信，包括她'),
      new Choice('meet_ask', '先问她：“你为什么还留在这里？”', 'c1_question', [],
        [Effect.attr(AttrKey.TRUST, -5), Effect.attr(AttrKey.CLUE, 1)], '答案可能比人更可靠')
    ]
  }),
  new StoryNode({
    id: 'c1_question',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '林夏',
    text: '“因为我在等一段录音。”林夏说，“你姐姐录完它之后，就再也没从地下室上来。”',
    nextId: 'c1_apart'
  }),
  new StoryNode({
    id: 'c1_together',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '林夏',
    text: '“跟紧我。”她把绳梯放下来，“上面是灯室，下面是水。你选。”',
    nextId: 'c1_stairs'
  }),
  new StoryNode({
    id: 'c1_apart',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '林夏没再说话，只把手电举高。光柱里全是缓慢翻涌的尘，像另一种雾。',
    nextId: 'c1_stairs'
  }),
  new StoryNode({
    id: 'c1_stairs',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '铁梯向上是灯室，向下是水声。',
    choices: [
      new Choice('stairs_up', '沿铁梯上楼，先去灯室', 'c2_lamp', [],
        [Effect.flag('went_up_first', true)], '灯还亮着，说明电路有人维护'),
      new Choice('stairs_down', '先下地下室', 'c2_basement_door', [],
        [Effect.flag('went_down_first', true), Effect.attr(AttrKey.SANITY, -5)], '水声已经回答了“她在哪”')
    ]
  })
];
