/**
 * 玩家档案：跨存档的长期数据（结局图鉴、成就、统计）
 * 与 GameState 分开存储，删档不会清空图鉴。
 */

export class PlayerProfile {
  /** 已解锁的结局 id */
  unlockedEndings: string[] = [];
  /** 已解锁的成就 id */
  unlockedAchievements: string[] = [];
  /** 累计做出的选择次数 */
  totalChoices: number = 0;
  /** 累计通关次数 */
  playthroughs: number = 0;
  /** 历史最高探索度 */
  bestProgress: number = 0;
  lastPlayedAt: number = 0;

  /** 解锁结局，返回是否为新解锁 */
  unlockEnding(id: string): boolean {
    if (id === '' || this.unlockedEndings.indexOf(id) >= 0) {
      return false;
    }
    this.unlockedEndings.push(id);
    return true;
  }

  unlockAchievement(id: string): boolean {
    if (id === '' || this.unlockedAchievements.indexOf(id) >= 0) {
      return false;
    }
    this.unlockedAchievements.push(id);
    return true;
  }

  hasEnding(id: string): boolean {
    return this.unlockedEndings.indexOf(id) >= 0;
  }

  hasAchievement(id: string): boolean {
    return this.unlockedAchievements.indexOf(id) >= 0;
  }

  clone(): PlayerProfile {
    const p: PlayerProfile = new PlayerProfile();
    p.unlockedEndings = this.unlockedEndings.slice();
    p.unlockedAchievements = this.unlockedAchievements.slice();
    p.totalChoices = this.totalChoices;
    p.playthroughs = this.playthroughs;
    p.bestProgress = this.bestProgress;
    p.lastPlayedAt = this.lastPlayedAt;
    return p;
  }
}
