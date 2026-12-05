/**
 * 第一章剧情数据：雨夜旧账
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
    id: 'c1_dike',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '北堤的堤面被潮水啃出一道豁口，芦苇从裂缝里长出来，比人还高。堤尽头那座两层的观测站，铁皮屋顶在雨里响得' +
      '像有人在敲盆。二十九年了，它还在原地站着，只是不再报数。',
    nextId: 'c1_shed',
    effects: [Effect.tag('arrived_site')]
  }),
  new StoryNode({
    id: 'c1_shed',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老韩',
    text: '“这儿封了。”老头把网兜里的螺蛳倒进铁桶，桶底沉着半桶泥。“院里早就撤编了，站没人管。你找谁？”',
    nextId: 'c1_shed_ask'
  }),
  new StoryNode({
    id: 'c1_shed_ask',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '雨顺着他的帽檐滴成一条线，正好落在我们中间。',
    choices: [
      new Choice('guard_truth', '“我是陆素云的侄女。1997 年 7 月 23 日，她在这里值守。”', 'c1_guard_truth', [],
        [Effect.attr(AttrKey.CLUE, 1), Effect.tag('asked_duty')], '把来意说清楚，也许能换到真话'),
      new Choice('guard_lie', '“院里派来清点资产的，登记一下设备。”', 'c1_guard_lie', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('told_lie', true)], '少一个敌人，也少一个知情的人'),
      new Choice('guard_mute', '什么也不说，绕过他往站里去', 'c1_guard_silent', [],
        [Effect.attr(AttrKey.SANITY, -5), Effect.flag('said_nothing', true)], '有些问题，问出口就会得到答案')
    ]
  }),
  new StoryNode({
    id: 'c1_guard_truth',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老韩',
    text: '老韩的手停在半空，铁桶晃了一下，螺蛳全洒了。他从裤兜里摸出一把钥匙，铜的，齿口磨得发亮：' +
      '“她走那天把钥匙塞给我，说如果有一天有人问起 7 月 23 号，就给他。”他抬头看你，“你眼睛像她。”',
    nextId: 'c1_hatch',
    effects: [Effect.item('sluice_key'), Effect.attr(AttrKey.CLUE, 1)]
  }),
  new StoryNode({
    id: 'c1_guard_lie',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '老韩',
    text: '“清点？”老韩笑了一声，那笑没有到眼睛，“上一个说清点的，把闸开晚了四十分钟。你要进去就进去，' +
      '闸房的门锁锈了二十九年，钥匙早不知道扔哪儿去了。”',
    nextId: 'c1_hatch'
  }),
  new StoryNode({
    id: 'c1_guard_silent',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '你什么也没说。老韩在你背后站了很久，雨把他的烟浇灭了：“灯还亮着。”他忽然说，“二十九年，' +
      '我每天都给它通电。总得有个东西亮着。”',
    nextId: 'c1_hatch'
  }),
  new StoryNode({
    id: 'c1_hatch',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '闸房的铁门嵌在观测站侧面，锁孔被盐晶和铁锈堵成实心，你推了一下，整面铁皮都在抖。',
    nextId: 'c1_hatch_choice',
    variants: [
      new NodeVariant([Condition.item('sluice_key')], '旁白',
        '闸房钥匙插进去，盐晶簌簌落下来，锁芯转动的声音闷而长，像有人在你耳边替一座堤叹了口气。',
        'c1_hatch_choice')
    ]
  }),
  new StoryNode({
    id: 'c1_hatch_choice',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '雨大起来了，堤外的水已经漫到台阶第三级。',
    choices: [
      new Choice('hatch_key', '用闸房钥匙开门', 'c1_in_key', [Condition.item('sluice_key')],
        [Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.SANITY, 5)], '直接、安静，也不会破坏现场'),
      new Choice('hatch_climb', '从侧墙的破窗翻进去', 'c1_in_climb', [],
        [Effect.attr(AttrKey.SANITY, -10), Effect.flag('came_in_side', true)], '快，但要付点代价'),
      new Choice('hatch_walk', '先绕堤走一圈', 'c1_walk', [Condition.flag('walked_dikes', false)],
        [Effect.attr(AttrKey.CLUE, 2), Effect.flag('walked_dikes', true)], '二十九年没人维护，堤身可能藏着别的东西')
    ]
  }),
  new StoryNode({
    id: 'c1_walk',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '堤内侧立着一根水尺桩，桩身的红漆只剩最上面两格。你蹲下去，发现桩脚被锯短了整整十厘米，' +
      '断面上缠着一圈铁丝——不是风化，是有人用锯子做的。水位读数会因此低十厘米。',
    nextId: 'c1_hatch_choice'
  }),
  new StoryNode({
    id: 'c1_in_key',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '门轴发出一声长叫。屋里比外面更冷，空气里是石灰、柴油和陈年报纸的味道，水泥地上印着两排旧鞋印。',
    nextId: 'c1_meet'
  }),
  new StoryNode({
    id: 'c1_in_climb',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '碎玻璃在手背上划开一道口子。落地时，你听见楼上有椅子被拖动的声音——可这栋楼里本该没有人。',
    nextId: 'c1_meet'
  }),
  new StoryNode({
    id: 'c1_meet',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '程雨',
    text: '一束手电光从楼梯上扫下来，正照在你眼睛上。“别动。”是女人的声音，很平，“陆遥？你姑姑当年没说过，' +
      '这栋楼不能一个人进来吗？”她叫程雨，县电台记者，1997 年跟着闸工上堤，被困了三天。',
    nextId: 'c1_meet_choice'
  }),
  new StoryNode({
    id: 'c1_meet_choice',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '她的手电一直照着我的脸，没有移开。',
    choices: [
      new Choice('walk_together', '把雨衣分她一半，一起走', 'c1_with', [],
        [Effect.attr(AttrKey.TRUST, 20), Effect.flag('with_her', true)], '堤上两个人比一个人活得久'),
      new Choice('walk_apart', '保持距离，让她走在前面', 'c1_apart', [],
        [Effect.attr(AttrKey.TRUST, -10), Effect.flag('kept_distance', true)], '我谁都不信，包括她'),
      new Choice('walk_ask', '先问她：“你为什么还留在这里？”', 'c1_ask_her', [],
        [Effect.attr(AttrKey.TRUST, -5), Effect.attr(AttrKey.CLUE, 1)], '答案可能比人更可靠')
    ]
  }),
  new StoryNode({
    id: 'c1_ask_her',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '程雨',
    text: '“因为我把那卷胶片弄丢了。”程雨说，“你姑姑把它交给我的时候说，等哪天有人敢把 7 月 23 号的钟点' +
      '重新对一遍，就拿出来。可我没等到那一天，胶片先丢了。”',
    nextId: 'c1_apart'
  }),
  new StoryNode({
    id: 'c1_with',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '程雨',
    text: '“跟紧我。”她把雨衣帽子扣上，“楼上闸房，楼下观测井。你选。”',
    nextId: 'c1_stairs'
  }),
  new StoryNode({
    id: 'c1_apart',
    chapter: 1,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '程雨没再说话，只把手电举高。光柱里全是缓慢下沉的雨丝，像另一种更细的堤。',
    nextId: 'c1_stairs'
  }),
  new StoryNode({
    id: 'c1_stairs',
    chapter: 1,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '铁梯向上是闸房，向下是观测井，井里有水声。',
    choices: [
      new Choice('stairs_sluice', '先上闸房，看启闭机', 'c2_room', [],
        [Effect.flag('room_first', true)], '闸门开没开，机器上留得住'),
      new Choice('stairs_pit', '先下观测井', 'c2_pit_gate', [],
        [Effect.flag('pit_first', true), Effect.attr(AttrKey.SANITY, -5)], '水声已经回答了“她在哪”')
    ]
  })
];
