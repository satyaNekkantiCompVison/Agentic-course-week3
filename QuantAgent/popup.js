// ============ POPUP CONTROLLER ============  
  
const $ = id => document.getElementById(id);  
  
// Load API key  
chrome.storage.local.get(["geminiKey"], (r) => {  
  if (r.geminiKey) {  
    $("apiKey").value = r.geminiKey;  
    LLM.apiKey = r.geminiKey;
    $("modelSection").style.display = "flex";
    populateModels();
  }  
});  

async function populateModels() {
  const select = $("modelSelect");
  select.innerHTML = '<option disabled>Loading...</option>';
  try {
    const models = await LLM.getModels();
    select.innerHTML = "";
    models.forEach(m => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.displayName;
      if (m.id === LLM.model) opt.selected = true;
      select.appendChild(opt);
    });
    // If none matched default, pick first
    if (!select.value) select.selectedIndex = 0;
    LLM.model = select.value;
  } catch (e) {
    select.innerHTML = `<option disabled>Error: ${e.message}</option>`;
  }
}

$("loadModels").onclick = populateModels;

$("modelSelect").onchange = () => {
  LLM.model = $("modelSelect").value;
};
  
$("saveKey").onclick = () => {  
  const k = $("apiKey").value.trim();  
  if (!k) return alert("Enter a key");  
  chrome.storage.local.set({ geminiKey: k });  
  LLM.apiKey = k;
  $("modelSection").style.display = "flex";
  populateModels();
  alert("✅ Saved!");  
};  
  
// Example buttons  
document.querySelectorAll(".example").forEach(btn => {  
  btn.onclick = () => { $("query").value = btn.textContent; };  
});  
  
// Render agent step  
function renderStep(step) {  
  const chain = $("reasoningChain");  
  const div = document.createElement("div");  
  div.className = `step ${step.type}`;  
  div.innerHTML = `<div class="step-title">${step.title}</div>  
                   <div class="step-body">${step.body}</div>`;  
  chain.appendChild(div);  
  div.scrollIntoView({ behavior: "smooth", block: "end" });  
}  
  
// Run agent  
$("runAgent").onclick = async () => {  
  const q = $("query").value.trim();  
  if (!q) return alert("Enter a query");  
  if (!LLM.apiKey) return alert("Save your Gemini API key first");  
  
  $("reasoningChain").innerHTML = "";  
  $("finalVerdict").classList.add("hidden");  
  $("runAgent").disabled = true;  
  $("runAgent").innerHTML = '<span class="loader"></span> Running agent...';  
  
  Agent.onStep = renderStep;  
  
  try {  
    const final = await Agent.run(q);  
    $("finalVerdict").classList.remove("hidden");  
    $("finalVerdict").innerHTML = `<h3>🎯 Final Verdict</h3>  
                                   <div class="verdict-text">${final.replace(/\n/g, '<br>')}</div>`;
    $("exportSection").classList.remove("hidden");
  } catch (e) {  
    renderStep({ type: "agent", title: "❌ Error", body: e.message });  
  } finally {  
    $("runAgent").disabled = false;  
    $("runAgent").innerHTML = "🚀 Run Agent";  
  }  
};

// ============ EXPORT LOGS ============

function buildLogText() {
  return JSON.stringify(Agent.history, null, 2);
}

$("copyLogs").onclick = async () => {
  try {
    await navigator.clipboard.writeText(buildLogText());
    $("copyLogs").textContent = "✅ Copied!";
    setTimeout(() => { $("copyLogs").textContent = "📋 Copy Logs"; }, 2000);
  } catch (e) {
    alert("Copy failed: " + e.message);
  }
};

$("downloadLogs").onclick = () => {
  const blob = new Blob([buildLogText()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  a.href = url;
  a.download = `llm-logs-${timestamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
};  