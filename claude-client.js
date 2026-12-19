/* ---------- ClaudeClient: one wrapper for every Claude call ----------
   Backends, in the order they're picked:
     "artifact": inside the Claude app, the artifact's sample capability (the viewer's own Claude account).
     "api":      the user's own Anthropic key, called straight from the browser.
     "proxy":    the signed-in user's coach server function (Supabase Edge Function holding the owner's key, with a daily cap).
   All expose the same two methods:
     text(input, {system, onText, signal, quick}) -> Promise<string>
     json(input, {system, signal, quick})         -> Promise<any>
   input is a prompt string or [{role:"user"|"assistant", content}] ending on a user turn.
   Errors always reject as {code, message, text?, reason?}. */
class ClaudeClient{
  static KEY="liftlog.anthropicKey";static MODEL="liftlog.anthropicModel";
  static MODELS=[["claude-sonnet-5-5","Sonnet 5.5 (balanced)"],["claude-haiku-5-5","Haiku 5.5 (fast, cheapest)"],["claude-opus-5-5","Opus 5.5 (smartest, priciest)"]];
  static URL="https://api.anthropic.com/v1/messages";
  static proxy=null; /* set by backend.js: {url, headers: async () => ({...}), ready: () => bool} */
  constructor(){this.sample=null;this.mode=null;this.remaining=null;this.cap=null;this.siteOpen=true}
  async init(){try{if(window.claude&&claude.use&&!window.claude.__shim)this.sample=await claude.use("sample")}catch(e){this.sample=null}return this.refresh()}
  refresh(){const P=ClaudeClient.proxy||window.LIFTLOG_PROXY;this.mode=this.sample?"artifact":this.key?"api":P&&P.ready()?"proxy":null;return this.mode}
  get key(){try{return localStorage.getItem(ClaudeClient.KEY)||""}catch(e){return""}}
  get model(){try{return localStorage.getItem(ClaudeClient.MODEL)||ClaudeClient.MODELS[0][0]}catch(e){return ClaudeClient.MODELS[0][0]}}
  setKey(k,model){try{k?localStorage.setItem(ClaudeClient.KEY,k):localStorage.removeItem(ClaudeClient.KEY);if(model)localStorage.setItem(ClaudeClient.MODEL,model)}catch(e){}return this.refresh()}
  get ready(){return!!this.mode}
  /* proxy only: today's remaining requests, without calling Claude. Returns null if unknown. */
  async peek(){if(this.mode!=="proxy")return null;const P=ClaudeClient.proxy||window.LIFTLOG_PROXY;if(!P||!P.ready())return null;
    try{const res=await fetch(P.url,{method:"POST",headers:{"content-type":"application/json",...(await P.headers())},body:JSON.stringify({peek:true})});if(!res.ok)return null;const j=await res.json();
      if(j&&j.remaining!=null){this.remaining=Number(j.remaining);this.cap=Number(j.cap)||this.cap;this.siteOpen=j.siteOpen!==false}return j}catch(e){return null}}
  static turns(input){return typeof input==="string"?[{role:"user",content:input}]:input.map(m=>({role:m.role,content:String(m.content)}))}
  async text(input,o={}){if(!this.mode)throw{code:"no_backend",message:"No Claude backend"};
    if(this.mode==="artifact"){const t=ClaudeClient.turns(input),msgs=o.system?[{role:"user",content:o.system},{role:"assistant",content:"Understood."},...t]:t;
      const r=await this.sample(msgs,{cache:false,signal:o.signal,onText:o.onText,modelTier:o.quick?"quick":"default"});return r.text}
    return this._remote(input,o)}
  async json(input,o={}){const fmt="\n\nReply with only the JSON value, no other text.";
    if(this.mode==="artifact"){const t=ClaudeClient.turns(input),msgs=o.system?[{role:"user",content:o.system},{role:"assistant",content:"Understood."},...t]:t;
      return this.sample.json(msgs,{cache:false,signal:o.signal,modelTier:o.quick?"quick":"default"})}
    const t=ClaudeClient.turns(input);t[t.length-1].content+=fmt;const raw=await this._remote(t,{...o,onText:null});const v=ClaudeClient.parseJSON(raw);if(v===undefined)throw{code:"invalid_json",message:"Reply was not JSON",text:raw};return v}
  static parseJSON(s){const tries=[s,(s.match(/```(?:json)?\s*([\s\S]*?)```/)||[])[1],(()=>{const a=s.search(/[\[{]/),b=Math.max(s.lastIndexOf("}"),s.lastIndexOf("]"));return a>=0&&b>a?s.slice(a,b+1):null})()];
    for(const x of tries){if(!x)continue;try{return JSON.parse(x)}catch(e){}}return undefined}
  async _remote(input,o){let url,headers,body;const messages=ClaudeClient.turns(input),maxTokens=o.maxTokens||1500;
    if(this.mode==="api"){const key=this.key;if(!key)throw{code:"no_key",message:"No API key"};url=ClaudeClient.URL;
      headers={"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"};
      body={model:o.quick?"claude-haiku-5-5":this.model,max_tokens:maxTokens,stream:true,...(o.system?{system:o.system}:{}),messages}}
    else{const P=ClaudeClient.proxy||window.LIFTLOG_PROXY;if(!P||!P.ready())throw{code:"session_expired",message:"Sign in to use the coach"};url=P.url;headers={"content-type":"application/json",...(await P.headers())};body={system:o.system||undefined,messages,quick:!!o.quick,maxTokens}}
    let res;try{res=await fetch(url,{method:"POST",signal:o.signal,headers,body:JSON.stringify(body)})}
    catch(e){throw e&&e.name==="AbortError"?{code:"cancelled",message:"Stopped"}:{code:"upstream_error",message:"Network error"}}
    if(!res.ok){let m="",t="";try{const j=await res.json();m=(j.error||{}).message||"";t=(j.error||{}).type||""}catch(e){}
      if(t==="daily_limit"){this.remaining=0;throw{code:"rate_limited",reason:"daily_limit",message:m}}if(t==="site_limit"){this.siteOpen=false;throw{code:"rate_limited",reason:"site_limit",message:m}}
      throw{code:res.status===401?(this.mode==="api"?"bad_key":"session_expired"):res.status===403?"bad_key":res.status===429?"rate_limited":res.status===400?"invalid_request":"upstream_error",message:m||("HTTP "+res.status)}}
    const rem=res.headers.get("x-coach-remaining"),cap=res.headers.get("x-coach-cap");if(rem!=null)this.remaining=Number(rem);if(cap!=null)this.cap=Number(cap);
    const rd=res.body.getReader(),dec=new TextDecoder();let buf="",text="";
    try{for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
      while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith("data:"))continue;let ev;try{ev=JSON.parse(line.slice(5))}catch(e){continue}
        if(ev.type==="content_block_delta"&&ev.delta&&ev.delta.type==="text_delta"&&ev.delta.text){text+=ev.delta.text;if(o.onText)try{o.onText({text,delta:ev.delta.text})}catch(e){}}
        else if(ev.type==="error")throw{code:"upstream_error",message:(ev.error&&ev.error.message)||"Stream error",text}}}}
    catch(e){if(e&&e.code)throw e;throw e&&e.name==="AbortError"?{code:"cancelled",message:"Stopped",text}:{code:"upstream_error",message:"Stream broke",text}}
    if(!text.trim())throw{code:"empty_completion",message:"Empty reply"};return text}
}
