export const V = 'b1';
// স্ক্রিন বদলের হিসাব (ট্যাব ও ভেতরের স্ক্রিনের স্তূপ)
export const state = { tab: 'dash', stack: [] };
export const ui = { busy: false, err: '', test: null };
let renderer = () => {};
export const setRenderer = fn => { renderer = fn; };
export const redraw = () => renderer();
const mark = () => { try { history.pushState({ jn: 1 }, ''); } catch (e) { /* চলবে */ } };
export const push = fn => { state.stack.push(fn); ui.err = ''; ui.test = null; mark(); redraw(); };
export const go = tab => { state.tab = tab; state.stack = []; ui.err = ''; ui.test = null; mark(); redraw(); };
export function goBack() {
  if (state.stack.length) state.stack.pop(); else if (state.tab !== 'dash') state.tab = 'dash'; else return false;
  ui.err = ''; redraw(); return true;
}
export const back = () => { if (history.length > 1) history.back(); else goBack(); };
export const canGoBack = () => state.stack.length > 0 || state.tab !== 'dash';
export function resetNav() { state.tab = 'dash'; state.stack = []; ui.busy = false; ui.err = ''; ui.test = null; }
