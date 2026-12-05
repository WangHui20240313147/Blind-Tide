/**
 * 成就系统（纯逻辑，可单元测试）
 * 成就判定依赖「长期档案 PlayerProfile」与「当前局 GameState」两类输入，
 * 因此可以先解锁「做出第一次选择」，也可以在结局时解锁「听见回声」。
 */

import { GameState } from './GameState';
import { PlayerProfile } from './PlayerProfile';

export class AchievementDef {
  readonly id: string;
  readonly title: string;
  readonly desc: string;

  constructor(id: string, title: string, desc: string) {
    this.id = id;
    this.title = title;
    this.desc = desc;
  }
}

export const ACHIEVEMENTS: AchievementDef[] = [
  new AchievementDef('A_FIRST_CHOICE', '第一次呼吸', '做出第一个改变走向的选择'),
  new AchievementDef('A_TREASURE', '拾遗者', '在同一局中集齐闸房钥匙、水位记载簿与胶片'),
  new AchievementDef('A_TRUTH', '看见钟点', '达成真相结局「决口之夜」'),
  new AchievementDef('A_COLLECTOR', '退潮的读者', '解锁全部五个结局')
];

export class AchievementService {
  /** 返回本次可解锁的成就 id 列表（不修改 profile，由调用方落库） */
  static evaluate(profile: PlayerProfile, state: GameState | null): string[] {
    const result: string[] = [];
    if (profile.totalChoices >= 1) {
      result.push('A_FIRST_CHOICE');
    }
    if (state !== null && state.hasItem('sluice_key') && state.hasItem('gauge_book') && state.hasItem('film_roll')) {
      result.push('A_TREASURE');
    }
    if (profile.hasEnding('E_NIGHT')) {
      result.push('A_TRUTH');
    }
    if (profile.unlockedEndings.length >= 5) {
      result.push('A_COLLECTOR');
    }
    return result;
  }

  static byId(id: string): AchievementDef | null {
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) {
        return ACHIEVEMENTS[i];
      }
    }
    return null;
  }
}
