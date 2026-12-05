/**
 * 存档仓库 / 玩家档案 / 成就 测试
 * 关键：用 MemoryStore 模拟 preferences，用 FailingStore 注入磁盘故障，
 *      并用 store.clone() 模拟「杀掉进程后重新打开应用」。
 */
import { Harness } from './harness';
import { autoPlay, FIXED_NOW } from './helpers';
import { MemoryStore } from './mock/MemoryStore';
import { FailingStore } from './mock/FailingStore';
import { createEngine } from '../entry/src/main/ets/data/story/StoryData';
import { GameState } from '../entry/src/main/ets/model/GameState';
import { PlayerProfile } from '../entry/src/main/ets/model/PlayerProfile';
import { AchievementService } from '../entry/src/main/ets/model/Achievement';
import { AttrKey } from '../entry/src/main/ets/model/StoryTypes';
import { StoryEngine } from '../entry/src/main/ets/engine/StoryEngine';
import { AUTO_SLOT, SaveError, SaveRepository, SaveSlotInfo } from '../entry/src/main/ets/service/SaveRepository';

async function rejectCode(p: Promise<Object>): Promise<string> {
  try {
    await p;
    return '(没有抛出异常)';
  } catch (e) {
    const err: Error = e as Error;
    const code: string = (e as Record<string, string>)['code'];
    return code === undefined ? err.message : code;
  }
}

const truthPath: string[] = ['guard_truth', 'hatch_key', 'walk_together', 'stairs_pit', 'pit_key',
  'case_open', 'dev_self', 'last_leave'];

export async function runSaveTests(h: Harness): Promise<void> {
  const engine: StoryEngine = createEngine();

  // ---------------- 正常：往返 ----------------
  const store: MemoryStore = new MemoryStore();
  const repo: SaveRepository = new SaveRepository(store);
  const state: GameState = autoPlay(engine, truthPath);
  const progress: number = engine.progress(state);
  await repo.save(1, state, progress, '第二章 · 水下回声', FIXED_NOW);

  const loaded: GameState | null = await repo.load(1);
  const same: boolean = loaded !== null && loaded.currentNodeId === state.currentNodeId &&
    loaded.attr(AttrKey.SANITY) === state.attr(AttrKey.SANITY) &&
    loaded.attr(AttrKey.CLUE) === state.attr(AttrKey.CLUE) &&
    loaded.items.length === state.items.length &&
    loaded.tags.length === state.tags.length &&
    loaded.choiceLog.length === state.choiceLog.length;
  h.check('T31', '正常', '存档往返：节点、属性、道具、决策日志完全一致',
    'save(slot=1) → load(1)', 'true', same.toString());

  // 模拟重启：新进程只有磁盘上的数据
  const restarted: SaveRepository = new SaveRepository(store.clone());
  const reopened: GameState | null = await restarted.load(1);
  h.check('T32', '正常', '关闭应用后重启仍能恢复进度（模拟杀进程）',
    'store.clone() → new SaveRepository.load(1)',
    'true|' + state.currentNodeId,
    (reopened !== null).toString() + '|' + (reopened === null ? 'null' : reopened.currentNodeId));

  const meta: SaveSlotInfo = await repo.loadMeta(1);
  h.check('T33', '正常', '存档卡片元信息可读（章节、探索度、理智）',
    'loadMeta(1)', 'true|第二章 · 水下回声|' + state.attr(AttrKey.SANITY),
    meta.exists + '|' + meta.chapterLabel + '|' + meta.sanity);

  // 自动存档
  await repo.save(AUTO_SLOT, state, progress, '第二章 · 水下回声', FIXED_NOW);
  h.check('T34', '正常', '自动存档（slot = -1）写入并可检测',
    'save(-1) → hasAutoSave()', 'true', (await repo.hasAutoSave()).toString());

  // 玩家档案
  const profile: PlayerProfile = new PlayerProfile();
  profile.unlockEnding('E_NIGHT');
  profile.unlockAchievement('A_TRUTH');
  profile.totalChoices = 8;
  profile.playthroughs = 1;
  profile.bestProgress = 76;
  await repo.saveProfile(profile);
  const profile2: PlayerProfile = await new SaveRepository(store.clone()).loadProfile();
  h.check('T35', '正常', '玩家档案（图鉴 / 成就 / 统计）持久化',
    'saveProfile → 新实例 loadProfile', 'true|E_NIGHT|8|76',
    profile2.hasEnding('E_NIGHT') + '|' + profile2.unlockedEndings[0] + '|' + profile2.totalChoices + '|' +
      profile2.bestProgress);

  // ---------------- 边界 ----------------
  const emptyRepo: SaveRepository = new SaveRepository(new MemoryStore());
  const emptyLoaded: GameState | null = await emptyRepo.load(0);
  h.check('T36', '边界', '空存档位返回 null 而不是抛异常',
    'load(0) 空库', 'null', emptyLoaded === null ? 'null' : 'object');

  await emptyRepo.save(0, state, progress, '第二章 · 水下回声', FIXED_NOW);
  await emptyRepo.save(2, state, progress, '第二章 · 水下回声', FIXED_NOW);
  const slotList: SaveSlotInfo[] = await emptyRepo.listSlots();
  h.check('T37', '边界', '三槽位列表：写入 0/2 后只有槽 1 为空',
    'listSlots()', 'true|false|true',
    slotList[0].exists + '|' + slotList[1].exists + '|' + slotList[2].exists);

  h.check('T38', '边界', '槽位越界（3）被拒绝',
    'load(3)', 'BAD_SLOT', await rejectCode(emptyRepo.load(3) as Promise<Object>));

  h.check('T39', '边界', '自动存档槽位不参与手动槽位越界校验',
    'load(-1) 空库', 'null', (await emptyRepo.load(AUTO_SLOT)) === null ? 'null' : 'object');

  // ---------------- 异常 ----------------
  const corruptStore: MemoryStore = new MemoryStore();
  await corruptStore.putString('save_slot_0', '{not a json');
  h.check('T40', '异常', '存档 JSON 损坏时抛出 CORRUPT_SAVE',
    '"save_slot_0" = "{not a json"',
    'CORRUPT_SAVE', await rejectCode(new SaveRepository(corruptStore).load(0) as Promise<Object>));

  const newerStore: MemoryStore = new MemoryStore();
  await newerStore.putString('save_slot_0',
    JSON.stringify({ version: 99, savedAt: 1, slot: 0, meta: {}, state: { currentNodeId: 'c1_dike' } }));
  h.check('T41', '异常', '存档版本高于当前应用时拒绝读取',
    'version = 99', 'NEWER_VERSION',
    await rejectCode(new SaveRepository(newerStore).load(0) as Promise<Object>));

  const noStateStore: MemoryStore = new MemoryStore();
  await noStateStore.putString('save_slot_0', JSON.stringify({ version: 1, savedAt: 1, slot: 0 }));
  h.check('T42', '异常', '存档缺少 state 字段时抛出 CORRUPT_SAVE',
    'payload 无 state', 'CORRUPT_SAVE',
    await rejectCode(new SaveRepository(noStateStore).load(0) as Promise<Object>));

  const failRepo: SaveRepository = new SaveRepository(new FailingStore(true));
  h.check('T43', '异常', '磁盘写入失败时 save() 明确抛出错误',
    'FailingStore.putString throws', 'disk write error',
    await rejectCode(failRepo.save(0, state, progress, '第二章', FIXED_NOW) as Promise<Object>));

  const readFailRepo: SaveRepository = new SaveRepository(new FailingStore(false));
  h.check('T44', '异常', '磁盘读取失败时不会吞掉异常',
    'FailingStore.getString throws', 'disk read error',
    await rejectCode(readFailRepo.load(0) as Promise<Object>));

  const badProfileStore: MemoryStore = new MemoryStore();
  await badProfileStore.putString('profile', 'broken');
  const recovered: PlayerProfile = await new SaveRepository(badProfileStore).loadProfile();
  h.check('T45', '异常', '玩家档案损坏时降级为空档案，应用仍可用',
    'profile = "broken"', '0',
    recovered.unlockedEndings.length.toString());

  // 清空
  await repo.clearAll();
  const afterClear: GameState | null = await repo.load(1);
  const afterProfile: PlayerProfile = await repo.loadProfile();
  h.check('T46', '正常', '清空数据后存档与档案都为空',
    'clearAll()', 'null|0',
    (afterClear === null ? 'null' : 'object') + '|' + afterProfile.unlockedEndings.length);

  // ---------------- 成就 ----------------
  const p1: PlayerProfile = new PlayerProfile();
  p1.totalChoices = 1;
  const a1: string[] = AchievementService.evaluate(p1, null);
  h.check('T47', '正常', '做出第一次选择解锁成就',
    'totalChoices = 1', 'A_FIRST_CHOICE', a1.join(','));

  const treasure: GameState = engine.start(FIXED_NOW);
  treasure.addItem('sluice_key');
  treasure.addItem('gauge_book');
  treasure.addItem('film_roll');
  const a2: string[] = AchievementService.evaluate(new PlayerProfile(), treasure);
  h.check('T48', '正常', '集齐三件信物解锁「拾遗者」',
    'items = sluice_key/gauge_book/film_roll', 'A_TREASURE', a2.join(','));

  const p3: PlayerProfile = new PlayerProfile();
  p3.unlockedEndings = ['E_KEEPER', 'E_NIGHT', 'E_EBB', 'E_WALKER', 'E_WHITE'];
  const a3: string[] = AchievementService.evaluate(p3, null);
  h.check('T49', '边界', '集齐五个结局才解锁「潮汐的读者」',
    'unlockedEndings.length = 5', 'A_TRUTH,A_COLLECTOR', a3.join(','));

  const p4: PlayerProfile = new PlayerProfile();
  p4.unlockedEndings = ['E_EBB'];
  const a4: string[] = AchievementService.evaluate(p4, null);
  h.check('T50', '边界', '结局不足五个时不误发成就',
    'unlockedEndings.length = 1', '0', a4.length.toString());

  // SaveError 类型自检验证
  const e: SaveError = new SaveError('X', 'msg');
  h.check('T51', '正常', 'SaveError 携带错误码与消息',
    'new SaveError("X","msg")', 'X|msg', e.code + '|' + e.message);
}
