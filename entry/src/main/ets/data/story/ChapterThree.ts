/**
 * 第三章 + 终章：磁带背面 / 潮汐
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
    id: 'c3_tape',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '地下室角落有一台老式录音机，插头被人拔了，线头却被仔细缠好。潮水已经到膝盖，你还有不到二十分钟。',
    nextId: 'c3_play_choice'
  }),
  new StoryNode({
    id: 'c3_play_choice',
    chapter: 3,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '磁带在手里比想象中沉。',
    choices: [
      new Choice('play_alone', '自己按下播放键', 'c3_voice',
        [Condition.attrGte(AttrKey.SANITY, 30)],
        [Effect.flag('played', true), Effect.attr(AttrKey.CLUE, 2), Effect.attr(AttrKey.SANITY, -15),
          Effect.tag('heard_tape')], '我需要亲耳听见，哪怕听见的是我自己'),
      new Choice('play_lin', '让林夏来按', 'c3_voice_lin',
        [Condition.flag('with_lin', true)],
        [Effect.flag('played', true), Effect.attr(AttrKey.CLUE, 1), Effect.attr(AttrKey.TRUST, 10),
          Effect.attr(AttrKey.SANITY, -10), Effect.tag('heard_tape')], '有些声音，应该由等得最久的人先听见'),
      new Choice('play_keep', '把磁带收好，先离开', 'c3_leave', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('kept_tape', true), Effect.attr(AttrKey.TRUST, -5)],
        '现在听，我可能走不出这间地下室')
    ]
  }),
  new StoryNode({
    id: 'c3_voice',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '录音',
    text: '磁带转起来，先是三分钟的海声。然后姐姐的声音：“沈砚，如果你听到这里，说明灯还亮着。1999年那晚，' +
      '是老周把灯调暗了七分钟。他以为不会有人知道。”',
    nextId: 'c3_final_choice'
  }),
  new StoryNode({
    id: 'c3_voice_lin',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '录音',
    text: '林夏的手指按下去。姐姐的声音从劣质喇叭里挤出来：“……七分钟。老周说那只是省油。四十七个人，' +
      '是因为七分钟的省油。”林夏没有哭，只是把手电关掉了。',
    nextId: 'c3_final_choice'
  }),
  new StoryNode({
    id: 'c3_leave',
    chapter: 3,
    kind: NodeKind.DIALOGUE,
    speaker: '旁白',
    text: '你把磁带塞进内袋，铁盒留在水里。上楼梯时，身后传来一声很轻的“咔哒”，像有人替你按下了播放键。',
    nextId: 'c3_final_choice',
    effects: [Effect.tag('left_tape_unplayed')]
  }),
  new StoryNode({
    id: 'c3_final_choice',
    chapter: 3,
    kind: NodeKind.CHOICE,
    speaker: '我',
    text: '塔外，雾里有一艘船的汽笛，隔很久才响一次。',
    choices: [
      new Choice('final_light', '上楼点亮灯塔，让那艘船看见', 'c4_eval', [],
        [Effect.attr(AttrKey.SANITY, -5), Effect.flag('lit_lamp', true)], '灯亮着，就说明还有人在等'),
      new Choice('final_leave', '带着磁带离开雾港', 'c4_eval', [],
        [Effect.attr(AttrKey.SANITY, 5), Effect.flag('left_island', true)], '把真相交给外面的人'),
      new Choice('final_confront', '去问老周：那七分钟', 'c4_eval', [Condition.item('tape')],
        [Effect.attr(AttrKey.SANITY, -10), Effect.attr(AttrKey.CLUE, 1), Effect.flag('confronted_zhou', true)],
        '当面问他，看他敢不敢看我的眼睛'),
      new Choice('final_stay', '留下来，等下一次潮汐', 'c4_eval', [Condition.attrGte(AttrKey.CLUE, 5)],
        [Effect.attr(AttrKey.CLUE, 1), Effect.flag('stayed', true)], '我还差最后一块拼图')
    ]
  }),
  new StoryNode({
    id: 'c4_eval',
    chapter: 4,
    kind: NodeKind.EVALUATE,
    speaker: '旁白',
    text: '',
    nextId: 'end_dawn'
  }),
  new StoryNode({
    id: 'end_hidden',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '灯塔守夜人',
    endingId: 'E_HIDDEN',
    text: '你把三件东西并排放在操作台上：铜钥匙、航海日志、磁带。灯芯烧到最亮的那一刻，雾被推开一个圆形的洞，' +
      '洞里没有船，只有一片很安静的、不属于这个季节的星空。\n\n老周站在门口，没有进来。“你姐姐也这样点过一次灯。”' +
      '他说，“然后她说，她要留在这里，替那四十七个人看着海。”\n\n你伸手握住灯机的转轮，铁是温的。' +
      '身后传来林夏的声音：“这次，换我等你。”'
  }),
  new StoryNode({
    id: 'end_truth',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '潮汐的回声',
    endingId: 'E_TRUTH',
    text: '磁带在天亮前被送上了岸。海事调查组第三次上岛时，老周坐在码头等他们，烟抽了一半就灭了。' +
      '他没有辩解，只说了一句：“那七分钟，我以为海上什么都没有。”\n\n姐姐的名字出现在结案报告的第三页，' +
      '不再是“失踪”，而是“记录者”。林夏把那段录音剪进了节目，结尾留了整整七分钟的空白——' +
      '她说，那是给听不见的人留的。'
  }),
  new StoryNode({
    id: 'end_dawn',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '晨雾将散',
    endingId: 'E_DAWN',
    text: '你带着没有被打开的答案离开了雾港。船开出很远，灯塔还在原地眨眼，一明一灭，像一句没说完的话。\n\n' +
      '有些故事不会给你真相，只给你一个可以继续活下去的版本。你把磁带放在窗边，任海风把它吹凉，' +
      '直到天亮，雾散了，海面平得像一张没有写过的纸。'
  }),
  new StoryNode({
    id: 'end_alone',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '独行者',
    endingId: 'E_ALONE',
    text: '你一个人走出雾港。林夏站在码头尽头，手电一直没有打开。你们之间隔着二十米和三年，谁都没有先开口。\n\n' +
      '船离岸时，你回头看了一眼——灯塔的光灭了。不是坏了，是有人亲手关掉了它。你忽然明白，' +
      '这座塔从来不是在为船指路，它只是在等一个愿意留下来的人。而你们两个，都选择了走。'
  }),
  new StoryNode({
    id: 'end_lost',
    chapter: 4,
    kind: NodeKind.ENDING,
    speaker: '雾中溺者',
    endingId: 'E_LOST',
    text: '水漫过胸口的时候，你还在数磁带的转数。一圈，两圈，三圈——姐姐的声音变得很慢，' +
      '慢得像从很深的地方浮上来。\n\n' +
      '最后你听见的不是海，是灯塔的灯机在头顶转动：咔、咔、咔。有人在你耳边说“别让灯灭”，' +
      '你分不清那是姐姐，还是你自己。\n\n雾港的潮水每天涨落两次，从不迟到。'
  })
];
