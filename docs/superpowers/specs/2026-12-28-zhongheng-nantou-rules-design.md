# 中橫支線與南投路過收租規則設計

## 需求與目標
1. **中橫進入限制**：只有玩家上一回合**停在**台中市 (`taichung`) 或花蓮縣 (`hualien`)，下回合擲骰出發時才可以選擇走中橫支線進入南投縣 (`nantou`)；移動途中路過台中或花蓮時，一律沿環島主線前進，不彈出岔路選擇。
2. **南投路過收租**：南投縣 (`nantou`) 只要已有地主，其他玩家在移動途中**路過**南投縣時立即支付過路費（不用剛好停在該格）。若剛好停在南投縣，僅在抵達結算時收租一次，不重複扣款。

## 方案比較與選擇
- **方案 A（採用）：下回合從台中／花蓮出發擲骰時選擇走中橫**
  - 保留玩家擲出 1 點時剛好停在南投買地／升級的機會，也符合原本的骰子步數移動節奏。
- **方案 B（捨棄）：停在台中／花蓮當回合立即詢問是否穿越中橫**
  - 會使玩家幾乎無法停在南投買地，且打亂回合結束與步數移動的一致性。

## 細節與邊界處理
- **出發點判斷**：在 `Engine.rollDice` 記錄 `state.turnStartNodeId = player.nodeId`（於 `nextTurn` 重置為 `null`）。`State.getAvailableNextEdges` 僅在 `state.stepsRemaining === state.lastDice?.total && state.turnStartNodeId === player.nodeId` 時保留 `kind === 'branch'` 的邊（從 `taichung` / `hualien` 往 `nantou`），其餘路過情境過濾掉該支線邊。
- **南投路過收租**：在 `Engine.stepOnce` 進入 `nantou` 且仍有剩餘步數（`state.stepsRemaining > 0`）且未被路障攔停時，若 `state.properties.nantou.ownerId` 存在且非當前玩家，依 `State.calcRent(state, 'nantou')` 扣款並交由 `settleDebtOrBankrupt` 處理。
- **路過欠債**：若路過南投時現金不足，`settleDebtOrBankrupt` 設為 `DEBT` 階段並保留剩餘 `state.stepsRemaining`；於 `main.js` 還清債務後，若 `state.stepsRemaining > 0` 則恢復 `MOVING` 繼續走完剩餘步數。
