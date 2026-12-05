/**
 * 存档仓库（纯逻辑）
 * ------------------------------------------------------------------
 * 职责：GameState / PlayerProfile 与 JSON 字符串之间的双向转换、槽位管理、
 * 版本校验与损坏存档的容错。不直接接触 HarmonyOS API。
 *
 * 槽位约定：
 *   0、1、2  —— 三个手动存档位
 *   -1       —— 自动存档（每次推进后覆盖写）
 */

import { ChoiceRecord, GameState } from '../model/GameState';
import { PlayerProfile } from '../model/PlayerProfile';
import { AttrKey } from '../model/StoryTypes';
import { KeyValueStore } from './KeyValueStore';

/** 存档格式版本，升级时用于迁移 */
export const SAVE_VERSION: number = 1;
export const SLOT_COUNT: number = 3;
export const AUTO_SLOT: number = -1;

/** 存档异常：带错误码，界面据此给出不同提示 */
export class SaveError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'SaveError';
    this.code = code;
  }
}

/** 序列化用的小结构，避免直接序列化 Map */
export interface AttrItem {
  key: string;
  value: number;
}

export interface FlagItem {
  key: string;
  value: boolean;
}

export interface LogItem {
  nodeId: string;
  choiceId: string;
  text: string;
  chapter: number;
  at: number;
}

/** 存档元信息，用于存档页卡片展示 */
export interface SaveMeta {
  chapter: number;
  chapterLabel: string;
  progress: number;
  sanity: number;
  endingId: string;
}

export interface StatePayload {
  currentNodeId: string;
  chapter: number;
  attrs: AttrItem[];
  flags: FlagItem[];
  items: string[];
  visited: string[];
  tags: string[];
  choiceLog: LogItem[];
  endingId: string;
  startedAt: number;
  updatedAt: number;
}

export interface SavePayload {
  version: number;
  savedAt: number;
  slot: number;
  meta: SaveMeta;
  state: StatePayload;
}

/** 存档槽位的展示信息 */
export class SaveSlotInfo {
  slot: number = 0;
  exists: boolean = false;
  chapter: number = 1;
  chapterLabel: string = '';
  progress: number = 0;
  sanity: number = 0;
  endingId: string = '';
  savedAt: number = 0;
}

export class SaveRepository {
  private store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  private keyOf(slot: number): string {
    if (slot === AUTO_SLOT) {
      return 'save_auto';
    }
    return 'save_slot_' + slot;
  }

  private checkSlot(slot: number): void {
    if (slot !== AUTO_SLOT && (slot < 0 || slot >= SLOT_COUNT)) {
      throw new SaveError('BAD_SLOT', '存档位非法：' + slot);
    }
  }

  // ------------------------------------------------------------------
  // 序列化
  // ------------------------------------------------------------------

  toPayload(slot: number, state: GameState, progress: number, chapterLabel: string, now: number): SavePayload {
    const attrs: AttrItem[] = [];
    state.attrs.forEach((value: number, key: string) => {
      const item: AttrItem = { key: key, value: value };
      attrs.push(item);
    });
    const flags: FlagItem[] = [];
    state.flags.forEach((value: boolean, key: string) => {
      const item: FlagItem = { key: key, value: value };
      flags.push(item);
    });
    const logs: LogItem[] = [];
    for (let i = 0; i < state.choiceLog.length; i++) {
      const r: ChoiceRecord = state.choiceLog[i];
      const item: LogItem = { nodeId: r.nodeId, choiceId: r.choiceId, text: r.text, chapter: r.chapter, at: r.at };
      logs.push(item);
    }
    const meta: SaveMeta = {
      chapter: state.chapter,
      chapterLabel: chapterLabel,
      progress: progress,
      sanity: state.attr(AttrKey.SANITY),
      endingId: state.endingId
    };
    const statePayload: StatePayload = {
      currentNodeId: state.currentNodeId,
      chapter: state.chapter,
      attrs: attrs,
      flags: flags,
      items: state.items.slice(),
      visited: state.visited.slice(),
      tags: state.tags.slice(),
      choiceLog: logs,
      endingId: state.endingId,
      startedAt: state.startedAt,
      updatedAt: state.updatedAt
    };
    const payload: SavePayload = {
      version: SAVE_VERSION,
      savedAt: now,
      slot: slot,
      meta: meta,
      state: statePayload
    };
    return payload;
  }

  /** 反序列化，任何缺字段/版本不符都抛出 SaveError，绝不返回半个状态 */
  fromPayload(text: string): SavePayload {
    if (text === '') {
      throw new SaveError('EMPTY_SAVE', '存档内容为空');
    }
    let data: SavePayload;
    try {
      data = JSON.parse(text) as SavePayload;
    } catch (e) {
      throw new SaveError('CORRUPT_SAVE', '存档 JSON 解析失败');
    }
    if (data === null || data === undefined) {
      throw new SaveError('CORRUPT_SAVE', '存档内容为 null');
    }
    if (data.version === undefined || data.version <= 0) {
      throw new SaveError('BAD_VERSION', '存档缺少版本号');
    }
    if (data.version > SAVE_VERSION) {
      throw new SaveError('NEWER_VERSION', '存档来自更高版本应用，无法读取');
    }
    if (data.state === undefined || data.state === null) {
      throw new SaveError('CORRUPT_SAVE', '存档缺少 state 字段');
    }
    if (data.state.currentNodeId === undefined || data.state.currentNodeId === '') {
      throw new SaveError('CORRUPT_SAVE', '存档缺少当前节点');
    }
    return data;
  }

  toState(payload: SavePayload): GameState {
    const s: GameState = new GameState();
    const sp: StatePayload = payload.state;
    s.currentNodeId = sp.currentNodeId;
    s.chapter = sp.chapter === undefined ? 1 : sp.chapter;
    s.endingId = sp.endingId === undefined ? '' : sp.endingId;
    s.startedAt = sp.startedAt;
    s.updatedAt = sp.updatedAt;
    const attrs: AttrItem[] = sp.attrs === undefined ? [] : sp.attrs;
    for (let i = 0; i < attrs.length; i++) {
      s.setAttr(attrs[i].key, attrs[i].value);
    }
    const flags: FlagItem[] = sp.flags === undefined ? [] : sp.flags;
    for (let i = 0; i < flags.length; i++) {
      s.setFlag(flags[i].key, flags[i].value);
    }
    s.items = sp.items === undefined ? [] : sp.items.slice();
    s.visited = sp.visited === undefined ? [] : sp.visited.slice();
    s.tags = sp.tags === undefined ? [] : sp.tags.slice();
    const logs: LogItem[] = sp.choiceLog === undefined ? [] : sp.choiceLog;
    for (let i = 0; i < logs.length; i++) {
      s.logChoice(new ChoiceRecord(logs[i].nodeId, logs[i].choiceId, logs[i].text, logs[i].chapter, logs[i].at));
    }
    return s;
  }

  // ------------------------------------------------------------------
  // 读写
  // ------------------------------------------------------------------

  async save(slot: number, state: GameState, progress: number, chapterLabel: string,
    now: number): Promise<void> {
    this.checkSlot(slot);
    const payload: SavePayload = this.toPayload(slot, state, progress, chapterLabel, now);
    const text: string = JSON.stringify(payload);
    await this.store.putString(this.keyOf(slot), text);
  }

  /** 读取存档；没有存档返回 null；存档损坏抛出 SaveError */
  async load(slot: number): Promise<GameState | null> {
    this.checkSlot(slot);
    const text: string = await this.store.getString(this.keyOf(slot), '');
    if (text === '') {
      return null;
    }
    const payload: SavePayload = this.fromPayload(text);
    return this.toState(payload);
  }

  async loadMeta(slot: number): Promise<SaveSlotInfo> {
    const info: SaveSlotInfo = new SaveSlotInfo();
    info.slot = slot;
    const text: string = await this.store.getString(this.keyOf(slot), '');
    if (text === '') {
      return info;
    }
    try {
      const payload: SavePayload = this.fromPayload(text);
      info.exists = true;
      info.chapter = payload.meta.chapter;
      info.chapterLabel = payload.meta.chapterLabel;
      info.progress = payload.meta.progress;
      info.sanity = payload.meta.sanity;
      info.endingId = payload.meta.endingId;
      info.savedAt = payload.savedAt;
    } catch (e) {
      // 损坏的槽位在列表里标记为不可用，而不是让整页崩掉
      info.exists = false;
    }
    return info;
  }

  async listSlots(): Promise<SaveSlotInfo[]> {
    const list: SaveSlotInfo[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      list.push(await this.loadMeta(i));
    }
    return list;
  }

  async delete(slot: number): Promise<void> {
    this.checkSlot(slot);
    await this.store.deleteKey(this.keyOf(slot));
  }

  async hasAutoSave(): Promise<boolean> {
    const text: string = await this.store.getString('save_auto', '');
    return text !== '';
  }

  // ------------------------------------------------------------------
  // 玩家档案
  // ------------------------------------------------------------------

  async loadProfile(): Promise<PlayerProfile> {
    const text: string = await this.store.getString('profile', '');
    const p: PlayerProfile = new PlayerProfile();
    if (text === '') {
      return p;
    }
    try {
      const raw: PlayerProfile = JSON.parse(text) as PlayerProfile;
      p.unlockedEndings = raw.unlockedEndings === undefined ? [] : raw.unlockedEndings.slice();
      p.unlockedAchievements = raw.unlockedAchievements === undefined ? [] : raw.unlockedAchievements.slice();
      p.totalChoices = raw.totalChoices === undefined ? 0 : raw.totalChoices;
      p.playthroughs = raw.playthroughs === undefined ? 0 : raw.playthroughs;
      p.bestProgress = raw.bestProgress === undefined ? 0 : raw.bestProgress;
      p.lastPlayedAt = raw.lastPlayedAt === undefined ? 0 : raw.lastPlayedAt;
    } catch (e) {
      // 档案损坏时降级为空档案，保证应用可用
      return p;
    }
    return p;
  }

  async saveProfile(profile: PlayerProfile): Promise<void> {
    await this.store.putString('profile', JSON.stringify(profile));
  }

  /** 清空全部存档与档案（设置页「重置数据」） */
  async clearAll(): Promise<void> {
    await this.store.deleteKey('profile');
    await this.store.deleteKey('save_auto');
    for (let i = 0; i < SLOT_COUNT; i++) {
      await this.store.deleteKey(this.keyOf(i));
    }
  }
}
