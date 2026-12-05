/**
 * KeyValueStore 的 HarmonyOS 实现：基于 @ohos.data.preferences（用户首选项）
 * 用 preferences 而不是文件读写的原因：
 *   1) 键值存储足够保存「几个 JSON 字符串」，且自带线程安全与落盘；
 *   2) flush() 可显式保证进程被杀前数据已持久化。
 */
import { preferences } from '@kit.ArkData';
import { common } from '@kit.AbilityKit';
import { KeyValueStore } from './KeyValueStore';

const STORE_NAME: string = 'mistharbor_store';

export class PreferencesStore extends KeyValueStore {
  private prefs: preferences.Preferences;

  private constructor(prefs: preferences.Preferences) {
    super();
    this.prefs = prefs;
  }

  static async create(context: common.UIAbilityContext): Promise<PreferencesStore> {
    const p: preferences.Preferences = await preferences.getPreferences(context, STORE_NAME);
    return new PreferencesStore(p);
  }

  async getString(key: string, defaultValue: string): Promise<string> {
    const value: preferences.ValueType = await this.prefs.get(key, defaultValue);
    if (typeof value === 'string') {
      return value;
    }
    return defaultValue;
  }

  async putString(key: string, value: string): Promise<void> {
    await this.prefs.put(key, value);
    await this.prefs.flush();
  }

  async deleteKey(key: string): Promise<void> {
    await this.prefs.delete(key);
    await this.prefs.flush();
  }
}
