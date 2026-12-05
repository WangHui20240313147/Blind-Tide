/**
 * 测试辅助：用「只写选择、自动推进」的方式跑完一条剧情线，
 * 这样用例描述接近玩家视角，也避免手数 advance 次数出错。
 */
import { GameState } from '../entry/src/main/ets/model/GameState';
import { NodeKind } from '../entry/src/main/ets/model/StoryTypes';
import { NodeView, StoryEngine } from '../entry/src/main/ets/engine/StoryEngine';

export const FIXED_NOW: number = 1767225600000; // 2026-01-01 00:00:00 UTC+8

export function autoPlay(engine: StoryEngine, choices: string[]): GameState {
  const state: GameState = engine.start(FIXED_NOW);
  let idx: number = 0;
  for (let guard = 0; guard < 400; guard++) {
    const view: NodeView = engine.view(state);
    if (view.ended) {
      break;
    }
    if (view.kind === NodeKind.CHOICE) {
      if (idx >= choices.length) {
        break;
      }
      engine.choose(state, choices[idx]);
      idx++;
    } else {
      engine.advance(state);
    }
  }
  return state;
}

/** 推进到指定节点（只按 continue），用于观察某一节点的呈现 */
export function advanceTo(engine: StoryEngine, state: GameState, nodeId: string): NodeView {
  for (let guard = 0; guard < 100; guard++) {
    const view: NodeView = engine.view(state);
    if (view.nodeId === nodeId || view.ended) {
      return view;
    }
    if (view.kind === NodeKind.CHOICE) {
      return view;
    }
    engine.advance(state);
  }
  return engine.view(state);
}

export function latestNodeId(engine: StoryEngine, state: GameState): string {
  return engine.view(state).nodeId;
}
