# 🤖 QuantGPT Lite — AI Portfolio Agent

A Chrome Extension that acts as an agentic AI portfolio manager, helping you decide whether **now is a good time to buy a large-cap stock** using multi-step tool-calling with Google Gemini.

---

## 📌 Features

- 🔍 **Live stock data** via Yahoo Finance (price, volume, 52-week range)
- 📊 **Technical indicators** — RSI, 50-DMA, 200-DMA, trend signal
- 📈 **Fundamentals** — P/E ratio, sector, market cap category
- 📰 **News sentiment** — recent headlines and market mood score
- 🧮 **Entry score calculator** — weighted scoring (0–100) combining all signals
- 🤖 **Agentic loop** — Gemini calls tools one-by-one, reasons at each step
- 🔄 **Dynamic model selector** — fetch all available Gemini models and choose one
- 📋 **Export logs** — copy full LLM conversation history to clipboard or download as JSON

---

## 🗂️ File Structure

```
QuantAgent/
├── manifest.json      # Chrome Extension manifest (MV3)
├── popup.html         # Extension UI
├── popup.js           # UI controller — handles inputs, rendering, export
├── styles.css         # Styling
├── llm.js             # Gemini API wrapper (call, getModels)
├── agent.js           # Agentic loop with SYSTEM_PROMPT and tool orchestration
└── tools.js           # Tool definitions and implementations
```

---

## 🚀 Setup & Installation

### 1. Get a Gemini API Key
1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Create a new API key (free tier is sufficient)

### 2. Load the Extension in Chrome
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer Mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `QuantAgent/` folder

### 3. Use the Extension
1. Click the QuantGPT icon in the Chrome toolbar
2. Paste your Gemini API key and click **Save**
3. The extension will auto-load available Gemini models into the dropdown
4. Select your preferred model (default: `gemini-2.0-flash`)
5. Type a query or click an example, then click **🚀 Run Agent**

---

## 💬 Example Queries

- `Is it a good time to buy RELIANCE.NS?`
- `Should I add HDFCBANK.NS to my large-cap portfolio now?`
- `Analyze TCS.NS for long-term investment`

---

## 🔧 Agent Reasoning Flow

```
User Query
    ↓
get_stock_quote          ← confirms stock exists, live price
    ↓
get_technical_indicators ← RSI, 50-DMA, 200-DMA, trend
    ↓
get_fundamentals         ← P/E ratio, sector
    ↓
get_news_sentiment       ← recent headlines, mood score
    ↓
calculate_entry_score    ← weighted 0–100 score
    ↓
Final Verdict            ← BUY / WAIT / AVOID + reasoning
```

---

## 📋 Exporting LLM Logs

After running an agent query:
- Click **📋 Copy Logs** to copy the full conversation history (JSON) to your clipboard
- Click **⬇️ Download Logs** to save it as a `.json` file

The exported log contains the complete Gemini conversation: user turns, model reasoning, tool calls, and tool responses.

---

## 📦 Permissions Used

| Permission | Purpose |
|---|---|
| `storage` | Save your API key locally (never sent anywhere except Gemini) |
| `query1/2.finance.yahoo.com` | Fetch live stock data |
| `generativelanguage.googleapis.com` | Call Gemini API |
| `news.google.com` | Fetch news headlines |

---

## ⚠️ Disclaimer

This tool is for **educational purposes only**. It is not financial advice. Always do your own research before making investment decisions.
