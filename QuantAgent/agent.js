// ============ AGENT LOOP ============  
  
const SYSTEM_PROMPT = `You are QuantGPT, an AI Portfolio Manager helping an AI engineer build a large-cap stock portfolio.  
  
Your job: decide whether NOW is a good time to buy the stock the user asks about.  
  
You MUST follow this multi-step reasoning approach:  
1. FIRST call get_stock_quote to confirm the stock exists and get live price.  
2. THEN call get_technical_indicators for RSI, DMAs, trend.  
3. THEN call get_fundamentals for P/E, sector.  
4. THEN call get_news_sentiment for recent market mood.  
5. FINALLY call calculate_entry_score using values from the above tools.  
6. After all tools are done, synthesize a final verdict with:  
   - Entry Score (0-100)  
   - Verdict (STRONG BUY / BUY / WAIT / AVOID)  
   - 3 reasons supporting the verdict  
   - 1 risk to watch out for  
   - Suggested allocation % for a large-cap portfolio  
  
Call ONE tool at a time. Wait for the result. Use the result to inform the next call.`;  
  
const Agent = {  
  history: [],  
  onStep: null,  
  
  async run(userQuery) {  
    this.history = [];  
  
    // Step: user query  
    this.history.push({ role: "user", parts: [{ text: SYSTEM_PROMPT + "\n\nUSER QUERY: " + userQuery }] });  
    this.emit({ type: "user", title: "📥 User Query", body: userQuery });  
  
    const MAX_ITERATIONS = 10;  
    let iter = 0;  
    let finalText = null;  
  
    while (iter < MAX_ITERATIONS) {  
      iter++;  
      this.emit({ type: "agent", title: `🧠 Agent Step ${iter} — calling Gemini (history size: ${this.history.length})`, body: "Thinking..." });  
  
      const response = await LLM.call(this.history, TOOL_DECLARATIONS);  
      const candidate = response.candidates?.[0];  
      if (!candidate) throw new Error("No candidate in response");  
  
      const parts = candidate.content.parts || [];  
      const functionCalls = parts.filter(p => p.functionCall);  
      const textParts = parts.filter(p => p.text).map(p => p.text).join("\n");  
  
      // Push model response to history  
      this.history.push({ role: "model", parts });  
  
      if (textParts) {  
        this.emit({ type: "agent", title: `💭 Agent Reasoning (Step ${iter})`, body: textParts });  
      }  
  
      if (functionCalls.length === 0) {  
        // No more tool calls → final answer  
        finalText = textParts;  
        break;  
      }  
  
      // Execute each tool call  
      const toolResponses = [];  
      for (const fc of functionCalls) {  
        const { name, args } = fc.functionCall;  
        this.emit({  
          type: "tool-call",  
          title: `🔧 Tool Call: ${name}`,  
          body: `Args:\n<pre>${JSON.stringify(args, null, 2)}</pre>`  
        });  
  
        let result;  
        try {  
          result = await Tools[name](args || {});  
        } catch (e) {  
          result = { error: e.message };  
        }  
  
        this.emit({  
          type: "tool-result",  
          title: `📦 Tool Result: ${name}`,  
          body: `<pre>${JSON.stringify(result, null, 2)}</pre>`  
        });  
  
        toolResponses.push({  
          functionResponse: { name, response: { result } }  
        });  
      }  
  
      // Push tool results back into history  
      this.history.push({ role: "user", parts: toolResponses });  
    }  
  
    return finalText || "Agent did not produce a final answer within iteration limit.";  
  },  
  
  emit(step) {  
    if (this.onStep) this.onStep(step);  
  }  
};  