// ============ Gemini API Wrapper ============  
  
const LLM = {  
  apiKey: null,  
  model: "gemini-2.0-flash",  
  
  async getModels() {
    if (!this.apiKey) throw new Error("API key not set");
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${this.apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini API: ${res.status} — ${err}`);
    }
    const data = await res.json();
    // Filter to models that support generateContent
    return (data.models || [])
      .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent"))
      .map(m => ({ id: m.name.replace("models/", ""), displayName: m.displayName || m.name }));
  },

  async call(contents, tools) {  
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;  
    const body = {  
      contents,  
      tools: tools ? [{ functionDeclarations: tools }] : undefined,  
      generationConfig: { temperature: 0.3 }  
    };  
    const res = await fetch(url, {  
      method: "POST",  
      headers: { "Content-Type": "application/json" },  
      body: JSON.stringify(body)  
    });  
    if (!res.ok) {  
      const err = await res.text();  
      throw new Error(`Gemini API: ${res.status} — ${err}`);  
    }  
    return await res.json();  
  }  
};  