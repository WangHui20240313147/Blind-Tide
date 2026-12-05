/**
 * 故障注入版存储：put/get 直接抛错，用于验证存档失败时的异常处理。
 */
import { KeyValueStore } from '../../entry/src/main/ets/service/KeyValueStore';

export class FailingStore extends KeyValueStore {
  private failOnWrite: boolean;

  constructor(failOnWrite: boolean) {
    super();
    this.failOnWrite = failOnWrite;
  }

  async getString(key: string, defaultValue: string): Promise<string> {
    if (!this.failOnWrite) {
      throw new Error('disk read error');
    }
    return defaultValue;
  }

  async putString(key: string, value: string): Promise<void> {
    if (this.failOnWrite) {
      throw new Error('disk write error');
    }
  }

  async deleteKey(key: string): Promise<void> {
    throw new Error('disk delete error');
  }
}
