/**
 * 第三章 + 终章：胶片背面 / 退潮
 * 本章包含结局判定节点（EVALUATE）与五个结局节点。
 */

import {
  Choice,
  Condition,
  Effect,
  NodeKind,
  StoryNode,
  AttrKey
} from '../../model/StoryTypes';

export const CHAPTER_THREE: StoryNode[] = [
  new StoryNode({
    id: 'c3_dev',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '井壁的凹龛里藏着冲洗罐、显影粉和一枚放大镜，都用防水布裹着。水到膝盖，你还有不到二十分钟。',
    nextId: 'c3_dev_choice'
  }),
  new StoryNode({
    id: 'c3_dev_choice',
    chapter: 3,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '胶片卷在手里，比想象中沉。',
    choices: [
      new Choice('dev_self', '自己冲洗，一格一格看', 'c3_rec_self',
        [Condition.attrGte(AttrKey.SANITY, 30)],
        [Effect.flag('heard_film', true), Effect.attr(AttrKey.CLUE, 2), Effect.attr(AttrKey.SANITY, -15),
          Effect.tag('heard_film')], '我需要亲眼看见，哪怕看见的是我自己'),
      new Choice('dev_lin', '让程雨来冲', 'c3_rec_lin',
        [Condition.flag('with_her', true)],
        [Effect.flag('heard_film', true), Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.TRUST, 10),
          Effect.attr(AttrKey.SANITY, -10), Effect.tag('heard_film')], '有些画面，应该由等得最久的人先看'),
      new Choice('dev_keep', '把胶片收好，先离开', 'c3_pocket', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('kept_film', true), Effect.attr(AttrKey.TRUST, -5)],
        '现在冲它，我可能走不出这口井')
    ]
  }),
  new StoryNode({
    id: 'c3_rec_self',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '胶片',
    text: '第十二格：闸房的启闭机，摇把停在原位，旁边的时钟指向 23:40。第十三格：闸门还是关着的，' +
      '堤外的水面已经高过堤顶。你数了三遍，两格之间隔了整整四十分钟。',
    nextId: 'c3_last_choice'
  }),
  new StoryNode({
    id: 'c3_rec_lin',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '胶片',
    text: '程雨把放大镜举到眼前，一格一格看。第十二格上，摇把是空的；第十三格，水已经翻过堤顶。' +
      '她很久没有说话，最后只说了一句：“他们晚了四十分钟。”她没有哭，只是把手电关掉了。',
    nextId: 'c3_last_choice'
  }),
  new StoryNode({
    id: 'c3_pocket',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '你把胶片塞进防水袋，铁皮箱留在水里。上井的时候，身后传来一声很轻的“咔哒”，' +
      '像有人替你合上了箱盖。',
    nextId: 'c3_last_choice',
    effects: [Effect.tag('left_film')]
  }),
  new StoryNode({
    id: 'c3_last_choice',
    chapter: 3,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '堤外，雨停了，远处有一列货车的灯在雾里挪动。',
    choices: [
      new Choice('last_gate', '上楼开闸，把水放出去', 'c4_eval', [],
        [Effect.attr(AttrKey.SANITY, -5), Effect.flag('opened_sluice', true)], '闸门开了，低圩就还有时间'),
      new Choice('last_leave', '带着胶片离开北堤', 'c4_eval', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('left_site', true)], '把证据交给外面的人'),
      new Choice('last_face', '去问老韩：那四十分钟', 'c4_eval', [Condition.item('film_roll')],
        [Effect.attr(AttrKey.SANITY, -10), Effect.attr(AttrKey.CLUE, 1), Effect.flag('asked_guard', true)],
        '当面问他，看他敢不敢看我的眼睛'),
      new Choice('last_wait', '留下来，等下一次涨潮', 'c4_eval', [Condition.attrGte(AttrKey.CLUE, 5)],
        [Effect.attr(AttrKey.CLUE, 1), Effect.flag('stayed_tide', true)], '我还差最后一块拼图')
    ]
  }),
  new StoryNode({
    id: 'c4_eval',
    chapter: 4,
    kind: NodeKind.EVALUATE,
    speaker: '旁白',
    text: '',
    nextId: 'end_ebb'
  }),
  new StoryNode({
    id: 'end_keeper',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '守堤人',
    endingId: 'E_KEEPER',
    text: '你把三件东西并排在操作台上：闸房钥匙、水位记载簿、胶片。闸灯烧到最亮的那一刻，雨真的停了，' +
      '堤外的水面退下去半尺，露出二十九年没人见过的旧闸槽。\n\n老韩站在门口，没有进来。“你姑姑也这样开过一次闸。”' +
      '他说，“开完她说，她要留下来，替低圩那十一个人看着水。”\n\n你伸手握住启闭机的摇把，铁是温的。' +
      '身后传来程雨的声音：“这次，换我等你。”'
  }),
  new StoryNode({
    id: 'end_night',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '决口之夜',
    endingId: 'E_NIGHT',
    text: '胶片在天亮前被送上了岸。县里的调查组第三次上堤时，老韩坐在闸房门口等他们，烟抽了一半就灭了。' +
      '他没有辩解，只说了一句：“那四十分钟，我以为水不会上来。”\n\n姑姑的名字出现在结案报告的第三页，' +
      '不再是“失踪”，而是“记录者”。程雨把那卷胶片做成了专题，结尾留了整整四十分钟的空白——' +
      '她说，那是给没听见警报的人留的。'
  }),
  new StoryNode({
    id: 'end_ebb',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '潮退之后',
    endingId: 'E_EBB',
    text: '你带着没有冲洗的答案离开了北堤。班车开出很远，观测站的顶灯还在原地亮着，一明一灭，' +
      '像一句没说完的话。\n\n有些故事不会给你真相，只给你一个可以继续活下去的版本。你把胶片放在窗边，' +
      '任海风把它吹凉，直到天亮，潮退了，滩面平得像一张没有写过的记录纸。'
  }),
  new StoryNode({
    id: 'end_walker',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '独行者',
    endingId: 'E_WALKER',
    text: '你一个人走出北堤。程雨站在堤尾，手电一直没有打开。你们之间隔着二十米和二十九年，谁都没有先开口。\n\n' +
      '班车离站时，你回头看了一眼——闸灯灭了。不是坏了，是有人亲手关掉了它。你忽然明白，' +
      '那盏灯从来不是在给船指路，它只是在等一个愿意留下来的人。而你们两个，都选择了走。'
  }),
  new StoryNode({
    id: 'end_white',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '白潮',
    endingId: 'E_WHITE',
    text: '水漫过胸口的时候，你还在数胶片的格数。一格，两格，三格——姑姑的声音变得很慢，' +
      '慢得像从很深的地方浮上来。\n\n' +
      '最后你听见的不是水，是闸房里启闭机在头顶转动：咔、咔、咔。有人在你耳边说“别让闸灯灭”，' +
      '你分不清那是姑姑，还是你自己。\n\n北堤的潮水每天涨落两次，从不迟到。'
  })
];
