# TradeZella Canvas: Institutional Backtesting & Visualization System

Welcome to TradeZella Canvas, a high-performance market analysis and backtesting tool designed to visualize and validate institutional trading concepts. This application allows traders to load historical price data, configure complex trading models, and observe how they perform in a dynamic playback environment.

---

## Understanding the Core Concept: Liquidity

The entire application is built around the institutional concept of **liquidity**. Understanding this is the key to using the strategies effectively. Stop-losses getting hit is often not a trader’s fault but due to a lack of understanding of how liquidity drives the market. Liquidity is the fuel of the market, and without recognizing where it lies, traders often end up on the wrong side of a move.

### How Institutions Manipulate the Market

1.  **Creating Liquidity**: Large traders and institutions cannot execute massive orders without someone on the other side. To create this counterparty liquidity, they often push price in the opposite direction temporarily. This induces false breakouts, tricking retail traders into entering trades and placing stop-loss orders.

2.  **Forming Liquidity Pools**: These clustered stop-loss orders, typically placed around obvious technical levels (like breakout points, session highs/lows, or chart patterns), become **liquidity pools**.

3.  **The Liquidity Sweep**: Institutions then engineer a **liquidity sweep**—a sharp, false move designed to trigger these stop-loss pools. This causes a cascade of panic selling or buying, which provides the necessary volume for the institutions to enter or exit their large positions at favorable prices.

By understanding this behavior, we can avoid common traps and develop strategies that align with the underlying market structure.

### Where to Find Liquidity Pools

The strategies in this tool are designed to automatically identify these key zones:

*   **Equal Highs and Equal Lows**: The simplest and most reliable liquidity zones. They act as natural magnets for price.
*   **Obvious Support and Resistance**: Levels that have been tested multiple times are often targets for a sweep.
*   **Trading Session Highs/Lows**: The highs and lows of the Asia, London, and New York sessions are critical areas where resting liquidity accumulates.
*   **Classic Chart Patterns**: Patterns like Head and Shoulders often act as sophisticated liquidity traps.
*   **Round Number Price Levels**: Psychological levels (like $3000 in gold) attract many limit orders and stop-losses.

By using the visualizers and strategies in this tool, you can train your eye to see the market from an institutional perspective.

---

## Core Features

- **High-Performance Canvas Charting**: Smooth, interactive candlestick chart rendering using HTML5 Canvas.
- **Dynamic Playback Engine**: Replay historical price action with controls for speed, stepping, and seeking.
- **Modular Strategy Engine**: Enable, disable, and combine multiple institutional trading models.
- **Multi-Timeframe Confluence Analysis**: A central engine that scores and filters signals for higher probability.
- **Deep Configuration**: Fine-tune dozens of parameters to match your specific trading plan.
- **In-Memory Trade Log**: See a live-updating log of all generated signals, which can be exported to CSV.

---

## The Confluence Matrix: The Central Engine

The core of the application is the **Confluence Matrix**, a central decision-making engine that validates signals from all other active strategies. It replicates institutional decision-making by waiting for multiple factors to align before approving a trade.

### How It Works
1.  **Gathers Signals**: It collects all *potential* trade signals from the individual strategies you have enabled.
2.  **Scores Confluence**: It applies a weighted scoring system based on alignment with Higher-Timeframe (HTF) analysis and other factors.
3.  **Approves/Suppresses**: It only approves signals that meet a minimum score, filtering out low-probability setups.

### Key Settings (`Multi-Timeframe Confluence Engine`)
- **Enable MTF Engine**: The master switch for the Confluence Matrix. When ON, all signals are filtered through it.
- **HTF for Analysis**: The higher timeframe (`1h`, `4h`, `1D`) used for trend and key level analysis.
- **Confluence Score Threshold**: The minimum score a signal must achieve to be approved.
- **Show SL/TP Lines**: When enabled, automatically calculates and displays Stop Loss and Take Profit levels for approved signals.

---

## Implemented Trading Strategies

You can enable and combine the following strategies. They all feed potential signals into the Confluence Matrix for final validation.

### 1. Liquidity Sweep & Qualified Sweep
- **Concept**: Identifies when price wicks above a recent high or below a recent low to "sweep" liquidity, then closes back within the range, signaling a potential reversal.
- **Enhancement ("Qualified Sweep")**: To reduce false signals, this filter validates sweeps based on:
    - **Minimum Wick Size**: Ensures the sweep wick is significant relative to the candle's range.
    - **Volume Confirmation**: Checks if the sweep occurred with above-average volume.
- **Key Settings**:
    - `Enable Qualified Filters`: Activates the advanced sweep validation.
    - `Min. Wick Size (%)`: The threshold for the wick-to-range ratio.
    - `Volume MA Period`: The lookback for the volume moving average.

### 2. OB + MSS & Strength-Based Validation
- **Concept**: An ICT-style model that looks for a **Market Structure Shift (MSS)** following the creation of a **Order Block (OB)**.
- **Enhancement ("Strength-Based Validation")**: Grades Order Blocks on a 5-point scale to prioritize high-quality ones. Points are awarded for:
    - Large candle body.
    - High volume.
    - Alignment with HTF trend and key levels.
    - Strong displacement move after creation.
- **Key Settings**:
    - `Enable OB Scoring`: Activates the scoring system. Only OBs meeting the minimum score will generate signals.
    - `Minimum OB Score`: The score an OB needs to be considered valid for a trade setup.

### 3. FVG Imbalance & Institutional FVG Cluster
- **Concept**: Identifies **Fair Value Gaps (FVGs)**—inefficiencies in price delivery—and looks for trades when price returns to re-balance them.
- **Enhancement ("Institutional FVG Cluster")**: Merges adjacent or overlapping FVGs into a single, large **Imbalance Zone (IZ)**. These zones represent significant areas of imbalance and are higher-probability targets.
- **Key Settings**:
    - `Detect Imbalance Zones`: Activates the clustering logic.
    - `Min FVGs per Zone`: The minimum number of FVGs required to form a valid Imbalance Zone.

### 4. Continuation Order Block (COB) + MSS
- **Concept**: A trend-following model that enters after a retracement into a valid **Continuation Order Block (COB)**, confirmed by a **Market Structure Shift (MSS)**.
- **Rationale**: This strategy capitalizes on the institutional practice of accumulating positions during pullbacks within an established trend. It waits for price to revisit a key area (the COB) and then looks for a confirmation (the MSS) that smart money is ready to resume the trend.
- **Key Settings**:
  - `COB Lookback Period`: Controls how far back the engine searches for a valid COB.
  - `Min COB Body (%)`: Ensures the Order Block candle has a significant body, filtering out weak or indecisive candles.
  - `Require MSS Confirmation`: Toggles whether a strict Market Structure Shift is required after the retracement for the signal to be valid.

### 5. Breaker Blocks
- **Concept**: An ICT-style strategy where a failed Order Block that is broken by a strong price move flips its role from support to resistance (or vice-versa). The model looks for entries when price returns to retest this "broken" zone.

### 6. Institutional Range (Dealing Range)
- **Concept**: Defines the current **Dealing Range** between a significant swing high and swing low. It then identifies the **Premium** (upper half) and **Discount** (lower half) zones. The strategy looks for sell setups in the Premium zone and buy setups in the Discount zone, typically entering on an OB or FVG within that zone.

### 7. Asian Range
- **Concept**: Defines the high and low of the Asian trading session (00:00 - 05:00 UTC). It then looks for liquidity sweeps of the Asian high or low during the London or New York "killzones," anticipating a reversal.

### 8. London Breakout Strategy
- **Concept**: A classic session-based strategy that trades the breakout of the Asian session range at the start of the London open.
- **Rationale**: It capitalizes on the volatility that floods the market when London institutions come online, often breaking the tight consolidation of the lower-volume Asian session.
- **Key Settings**:
  - Requires a strong candle close outside the Asian range (00:00-08:00 GMT).
  - Confirms the breakout with a spike in volume.

### 9. Liquidity Void & BOS/ChoCH
- **Liquidity Void**: Identifies large, single-candle displacement moves that leave behind significant inefficiency, and looks for entries on a retest.
- **BOS/ChoCH**: A classic market structure strategy that identifies a **Break of Structure (BOS)** for trend continuation trades.

---

## How to Use the Application

1.  **Configuration**:
    - Use the **Top Bar** to select your `Symbol`, `Timeframe`, and `Date Range`.
    - Click **Load Data**.

2.  **Strategy Selection**:
    - Open the **Strategy Settings** panel.
    - For the highest-quality analysis, it's recommended to **Enable the MTF Engine**.
    - Start by enabling just one or two **Active Strategies** (e.g., `Liquidity Sweep` and `OB + MSS`).
    - Enable their corresponding enhancements (e.g., `Enable Qualified Filters` and `Enable OB Scoring`) for better signal quality.

3.  **Analysis & Playback**:
    - Use the **Playback Controls** to navigate the chart candle-by-candle (`Step Forward`) or play automatically (`Play`).
    - As the playback index moves, signals that are triggered will appear on the chart and be added to the **Trade Log**.
    - Pan the chart by clicking and dragging. Zoom with the mouse wheel or the `+ / -` buttons.

4.  **Review**:
    - The **Trade Log** provides a detailed record of every signal, including its type, price, and the confluence reasons for its approval (if the MTF Engine is on).
    - Use the **Export CSV** button to save your trade log for external analysis.
    - Toggle chart display settings (e.g., `Show Liquidity`, `Show FVG`) to customize the visualization and reduce clutter.
