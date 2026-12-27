/* ============================================================
   i18n.js  中英两种文字写在一处，切换时立刻生效
   say(中文, English)   现用现取
   both(中文, English)  写在数据表里，由 live() 换成随语言变的属性
   Both languages live side by side. say() picks one on the spot;
   both() sits in the data tables and live() turns it into a getter.
   ============================================================ */
const DEFAULT_LANG = 'en';
const Lang = { now: DEFAULT_LANG };
const say = (zh, en) => Lang.now === 'en' ? en : zh;
class Both { constructor(zh, en) { this.zh = zh; this.en = en; } }
const both = (zh, en) => new Both(zh, en);
function live(o) {
  for (const k of Object.keys(o)) { const v = o[k]; if (v instanceof Both) Object.defineProperty(o, k, { enumerable: true, configurable: true, get: () => say(v.zh, v.en) }); else if (v && typeof v === 'object') live(v); }
  return o;
}
/* 页面里写死的字：中文是原文，英文放在 data-en、data-en-title、data-en-label */
Lang.apply = function () {
  const en = this.now === 'en', d = document; d.documentElement.lang = en ? 'en' : 'zh-CN'; d.getElementById('css-en').media = en ? 'all' : 'not all'; d.title = say('守岁 影子塔防', 'Shou Sui: Shadow Tower Defense');
  const swap = (e, key, get, set) => { const z = '_zh' + key; if (e[z] === undefined) e[z] = get(); set(en ? e.dataset[key] : e[z]); };
  d.querySelectorAll('[data-en]').forEach(e => swap(e, 'en', () => e.innerHTML, v => { e.innerHTML = v; }));
  d.querySelectorAll('[data-en-title]').forEach(e => swap(e, 'enTitle', () => e.getAttribute('title') || '', v => { e.setAttribute('title', v); }));
  d.querySelectorAll('[data-en-label]').forEach(e => swap(e, 'enLabel', () => e.getAttribute('aria-label') || '', v => { e.setAttribute('aria-label', v); }));
};
Lang.set = function (v) { this.now = v; try { localStorage.setItem('shousui.lang', v); } catch (e) { } this.apply(); };
try { const q = new URLSearchParams(location.search).get('lang'), s = localStorage.getItem('shousui.lang'); Lang.now = ['zh', 'en'].includes(q) ? q : ['zh', 'en'].includes(s) ? s : DEFAULT_LANG; } catch (e) { }
