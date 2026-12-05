/**
 * 内存版 KeyValueStore：Mock 真实 preferences，让存档逻辑可脱离设备测试。
 */
import { KeyValueStore } from '../../entry/src/main/ets/service/KeyValueStore';

export class MemoryStore extends KeyValueStore {
  data: Map<string, string> = new Map<string, string>();
  /** 记录写盘次数，用于验证「每次推进都会落盘」 */
  putCount: number = 0;

  constructor() {
    super();
  }

  async getString(key: string, defaultValue: string): Promise<string> {
    const v: string | undefined = this.data.get(key);
    return v === undefined ? defaultValue : v;
  }

  async putString(key: string, value: string): Promise<void> {
    this.putCount++;
    this.data.set(key, value);
  }

  async deleteKey(key: string): Promise<void> {
    this.data.delete(key);
  }

  /** 模拟「应用被杀后重新打开」：同一份存储被新的仓储实例读取 */
  clone(): MemoryStore {
    const copy: MemoryStore = new MemoryStore();
    this.data.forEach((v: string, k: string) => copy.data.set(k, v));
    return copy;
  }
}
