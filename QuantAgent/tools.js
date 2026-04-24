// ============ 5 CUSTOM TOOLS ============  
  
const Tools = {  
  // TOOL 1: Live price, change%, volume  
  async get_stock_quote({ symbol }) {  
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=5d`;  
    const res = await fetch(url);  
    const data = await res.json();  
    const r = data.chart.result[0];  
    const meta = r.meta;  
    const closes = r.indicators.quote[0].close;  
    const latest = meta.regularMarketPrice;  
    const prev = meta.chartPreviousClose;  
    const change = ((latest - prev) / prev) * 100;  
    return {  
      symbol,  
      price: +latest.toFixed(2),  
      change_percent: +change.toFixed(2),  
      day_high: meta.regularMarketDayHigh,  
      day_low: meta.regularMarketDayLow,  
      volume: meta.regularMarketVolume,  
      currency: meta.currency  
    };  
  },  
  
  // TOOL 2: Technicals (RSI, 50/200 DMA, distance from 52w high)  
  async get_technical_indicators({ symbol }) {  
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1y`;  
    const res = await fetch(url);  
    const data = await res.json();  
    const r = data.chart.result[0];  
    const closes = r.indicators.quote[0].close.filter(x => x != null);  
    const latest = closes[closes.length - 1];  
  
    const sma = (arr, n) => {  
      if (arr.length < n) return null;  
      const slice = arr.slice(-n);  
      return slice.reduce((a, b) => a + b, 0) / n;  
    };  
  
    // RSI (14)  
    const gains = [], losses = [];  
    for (let i = 1; i < closes.length; i++) {  
      const diff = closes[i] - closes[i-1];  
      gains.push(diff > 0 ? diff : 0);  
      losses.push(diff < 0 ? -diff : 0);  
    }  
    const last14G = gains.slice(-14).reduce((a,b)=>a+b,0)/14;  
    const last14L = losses.slice(-14).reduce((a,b)=>a+b,0)/14;  
    const rs = last14L === 0 ? 100 : last14G / last14L;  
    const rsi = 100 - (100 / (1 + rs));  
  
    const high52w = Math.max(...closes);  
    const low52w = Math.min(...closes);  
    const distFromHigh = ((latest - high52w) / high52w) * 100;  
  
    return {  
      symbol,  
      price: +latest.toFixed(2),  
      sma_50: +sma(closes, 50).toFixed(2),  
      sma_200: +sma(closes, 200).toFixed(2),  
      rsi_14: +rsi.toFixed(2),  
      high_52w: +high52w.toFixed(2),  
      low_52w: +low52w.toFixed(2),  
      distance_from_52w_high_pct: +distFromHigh.toFixed(2),  
      trend: latest > sma(closes, 50) && sma(closes, 50) > sma(closes, 200)  
              ? "BULLISH" : latest < sma(closes, 200) ? "BEARISH" : "NEUTRAL"  
    };  
  },  
  
  // TOOL 3: Basic fundamentals snapshot  
  async get_fundamentals({ symbol }) {  
    // Yahoo v7 quote endpoint (lightweight, CORS-friendly)  
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbol}`;  
    try {  
      const res = await fetch(url);  
      const data = await res.json();  
      const q = data.quoteResponse?.result?.[0];  
      if (!q) throw new Error("No data");  
      return {  
        symbol,  
        name: q.longName || q.shortName,  
        market_cap: q.marketCap,  
        pe_ratio: q.trailingPE,  
        forward_pe: q.forwardPE,  
        pb_ratio: q.priceToBook,  
        dividend_yield_pct: q.dividendYield ? +(q.dividendYield * 100).toFixed(2) : null,  
        eps: q.epsTrailingTwelveMonths,  
        book_value: q.bookValue,  
        sector: q.sector || "N/A"  
      };  
    } catch (e) {  
      return { symbol, error: "Fundamentals unavailable", note: "Use technicals + news only" };  
    }  
  },  
  
  // TOOL 4: News + simple sentiment (keyword-based)  
  async get_news_sentiment({ symbol, query }) {  
    const q = query || symbol.replace(/\.NS|\.BO/g, '');  
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN`;  
    const res = await fetch(url);  
    const xml = await res.text();  
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6);  
    const headlines = items.map(m => {  
      const title = (m[1].match(/<title>(.*?)<\/title>/) || [,''])[1]  
                     .replace(/<!$CDATA\[|$\]>/g, '');  
      const date = (m[1].match(/<pubDate>(.*?)<\/pubDate>/) || [,''])[1];  
      return { title, date };  
    });  
  
    const positive = ['surge','jump','gain','beat','growth','profit','buy','upgrade','bullish','rally','record','strong'];  
    const negative = ['fall','drop','loss','miss','decline','sell','downgrade','bearish','crash','weak','fraud','probe'];  
    let posScore = 0, negScore = 0;  
    headlines.forEach(h => {  
      const t = h.title.toLowerCase();  
      positive.forEach(w => { if (t.includes(w)) posScore++; });  
      negative.forEach(w => { if (t.includes(w)) negScore++; });  
    });  
    const total = posScore + negScore;  
    const sentiment = total === 0 ? "NEUTRAL"  
                    : posScore > negScore ? "POSITIVE"  
                    : negScore > posScore ? "NEGATIVE" : "MIXED";  
    return {  
      symbol,  
      headlines: headlines.map(h => h.title),  
      positive_signals: posScore,  
      negative_signals: negScore,  
      overall_sentiment: sentiment  
    };  
  },  
  
  // TOOL 5: Weighted entry score 0–100  
  async calculate_entry_score({ rsi, distance_from_high, trend, sentiment, pe_ratio }) {  
    let score = 50;  
    // RSI contribution (oversold good, overbought bad)  
    if (rsi < 30) score += 20;  
    else if (rsi < 45) score += 10;  
    else if (rsi > 70) score -= 20;  
    else if (rsi > 60) score -= 10;  
  
    // Distance from 52w high (pullback is good entry)  
    if (distance_from_high < -15) score += 15;  
    else if (distance_from_high < -5) score += 5;  
    else if (distance_from_high > -2) score -= 10;  
  
    // Trend  
    if (trend === "BULLISH") score += 10;  
    else if (trend === "BEARISH") score -= 15;  
  
    // Sentiment  
    if (sentiment === "POSITIVE") score += 10;  
    else if (sentiment === "NEGATIVE") score -= 10;  
  
    // Valuation  
    if (pe_ratio && pe_ratio < 20) score += 5;  
    else if (pe_ratio && pe_ratio > 40) score -= 10;  
  
    score = Math.max(0, Math.min(100, score));  
    const verdict = score >= 70 ? "STRONG BUY"  
                  : score >= 55 ? "BUY"  
                  : score >= 40 ? "WAIT"  
                  : "AVOID";  
    return { entry_score: score, verdict, scale: "0-100" };  
  }  
};  
  
// Function declarations for Gemini  
const TOOL_DECLARATIONS = [  
  {  
    name: "get_stock_quote",  
    description: "Get live price, % change, volume for a stock. Use Yahoo ticker (e.g., RELIANCE.NS for NSE India, AAPL for US).",  
    parameters: { type: "object", properties: { symbol: { type: "string" } }, required: ["symbol"] }  
  },  
  {  
    name: "get_technical_indicators",  
    description: "Get RSI(14), 50/200 DMA, 52-week high/low, trend classification for a stock.",  
    parameters: { type: "object", properties: { symbol: { type: "string" } }, required: ["symbol"] }  
  },  
  {  
    name: "get_fundamentals",  
    description: "Get P/E, P/B, market cap, dividend yield, sector for a stock.",  
    parameters: { type: "object", properties: { symbol: { type: "string" } }, required: ["symbol"] }  
  },  
  {  
    name: "get_news_sentiment",  
    description: "Fetch recent news headlines and compute sentiment (POSITIVE/NEGATIVE/NEUTRAL).",  
    parameters: {  
      type: "object",  
      properties: {  
        symbol: { type: "string" },  
        query: { type: "string", description: "Optional search query override" }  
      },  
      required: ["symbol"]  
    }  
  },  
  {  
    name: "calculate_entry_score",  
    description: "Compute a weighted buy-timing score (0-100) from technicals + sentiment + valuation. Call AFTER gathering the other data.",  
    parameters: {  
      type: "object",  
      properties: {  
        rsi: { type: "number" },  
        distance_from_high: { type: "number", description: "Negative % distance from 52w high" },  
        trend: { type: "string", description: "BULLISH | BEARISH | NEUTRAL" },  
        sentiment: { type: "string", description: "POSITIVE | NEGATIVE | NEUTRAL | MIXED" },  
        pe_ratio: { type: "number" }  
      },  
      required: ["rsi", "distance_from_high", "trend", "sentiment"]  
    }  
  }  
];  