/**
 * 应用级单例服务：把「剧情引擎 + 存档仓库 + 玩家档案」粘在一起，
 * 页面只调用这里的方法，不直接碰 preferences，方便统一异常处理。
 */
import { common } from '@kit.AbilityKit';
import { GameState } from '../model/GameState';
import { PlayerProfile } from '../model/PlayerProfile';
import { AchievementService } from '../model/Achievement';
import { AttrKey } from '../model/StoryTypes';
import { StoryEngine, StoryError } from '../engine/StoryEngine';
import { createEngine } from '../data/story/StoryData';
import { AUTO_SLOT, SaveRepository, SaveSlotInfo } from './SaveRepository';
import { PreferencesStore } from './PreferencesStore';

/** 一局结束时的结算结果 */
export class RunResult {
  /** 是否首次达成该结局 */
  newEnding: boolean = false;
  /** 本次新解锁的成就 id */
  achievements: string[] = [];
  /** 是否首次通关 */
  firstClear: boolean = false;
}

export class GameService {
  private static instance: GameService | null = null;
  private repo: SaveRepository | null = null;
  private engine: StoryEngine = createEngine();
  profile: PlayerProfile = new PlayerProfile();

  private constructor() {
  }

  static getInstance(): GameService {
    if (GameService.instance === null) {
      GameService.instance = new GameService();
    }
    return GameService.instance;
  }

  /** 应用启动时调用一次（EntryAbility.onCreate） */
  async init(context: common.UIAbilityContext): Promise<void> {
    if (this.repo !== null) {
      return;
    }
    const store: PreferencesStore = await PreferencesStore.create(context);
    this.repo = new SaveRepository(store);
    this.profile = await this.repo.loadProfile();
  }

  private requireRepo(): SaveRepository {
    if (this.repo === null) {
      throw new StoryError('NOT_INIT', '存储尚未初始化');
    }
    return this.repo;
  }

  getEngine(): StoryEngine {
    return this.engine;
  }

  // ------------------------------------------------------------------
  // 开局 / 读档 / 存档
  // ------------------------------------------------------------------

  async startNew(): Promise<GameState> {
    const state: GameState = this.engine.start(Date.now());
    await this.autoSave(state);
    return state;
  }

  /** 读取指定槽位；节点已被剧情删改时抛出 MISSING_NODE，由页面提示「存档已失效」 */
  async load(slot: number): Promise<GameState | null> {
    const repo: SaveRepository = this.requireRepo();
    const state: GameState | null = await repo.load(slot);
    if (state !== null) {
      // 校验存档指向的节点仍然存在，避免读到旧版本数据后白屏
      this.engine.currentNode(state);
    }
    return state;
  }

  async autoSave(state: GameState): Promise<void> {
    if (this.repo === null) {
      return;
    }
    await this.repo.save(AUTO_SLOT, state, this.engine.progress(state),
      StoryEngine.chapterLabel(state.chapter), Date.now());
  }

  async saveToSlot(slot: number, state: GameState): Promise<void> {
    const repo: SaveRepository = this.requireRepo();
    await repo.save(slot, state, this.engine.progress(state),
      StoryEngine.chapterLabel(state.chapter), Date.now());
  }

  async listSlots(): Promise<SaveSlotInfo[]> {
    return this.requireRepo().listSlots();
  }

  async deleteSlot(slot: number): Promise<void> {
    await this.requireRepo().delete(slot);
  }

  async autoMeta(): Promise<SaveSlotInfo> {
    return this.requireRepo().loadMeta(AUTO_SLOT);
  }

  async hasAutoSave(): Promise<boolean> {
    return this.requireRepo().hasAutoSave();
  }

  async loadProfile(): Promise<PlayerProfile> {
    this.profile = await this.requireRepo().loadProfile();
    return this.profile;
  }

  // ------------------------------------------------------------------
  // 结局结算
  // ------------------------------------------------------------------

  /**
   * 达成结局时调用：写入图鉴、累计选择次数、判定成就
   * 幂等：同一结局重复进入不会重复累计通关次数
   */
  async completeRun(state: GameState): Promise<RunResult> {
    const result: RunResult = new RunResult();
    if (this.repo === null || state.endingId === '') {
      return result;
    }
    const profile: PlayerProfile = await this.repo.loadProfile();
    result.newEnding = profile.unlockEnding(state.endingId);
    if (result.newEnding) {
      profile.playthroughs = profile.playthroughs + 1;
      result.firstClear = profile.playthroughs === 1;
    }
    profile.totalChoices = profile.totalChoices + state.choiceLog.length;
    const progress: number = this.engine.progress(state);
    if (progress > profile.bestProgress) {
      profile.bestProgress = progress;
    }
    profile.lastPlayedAt = Date.now();

    const candidates: string[] = AchievementService.evaluate(profile, state);
    for (let i = 0; i < candidates.length; i++) {
      if (profile.unlockAchievement(candidates[i])) {
        result.achievements.push(candidates[i]);
      }
    }
    await this.repo.saveProfile(profile);
    this.profile = profile;
    return result;
  }

  async resetAll(): Promise<void> {
    await this.requireRepo().clearAll();
    this.profile = new PlayerProfile();
  }

  /** 供界面显示：当前理智值（读不到时给 0，仅用于保护性展示） */
  sanityOf(state: GameState): number {
    return state.attr(AttrKey.SANITY);
  }
}
