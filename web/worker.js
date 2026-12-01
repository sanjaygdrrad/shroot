// Shroot's checks (the Python package, run by Pyodide) in a background thread, so a long thesis never
// freezes the page: scrolling, the progress steps and the buttons keep working while it is checked.
// Messages in:  {id, fn, args}     Messages out: {ready: true} | {failed: msg} | {id, result} | {id, error}
/* global loadPyodide */
'use strict';
importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');

const ready = (async () => {
  const py = await loadPyodide();
  const files = await (await fetch('py/manifest.json')).json();
  py.FS.mkdirTree('/home/pyodide/shroot');
  await Promise.all(files.map(async (f) => {
    py.FS.writeFile('/home/pyodide/shroot/' + f, await (await fetch('py/shroot/' + f)).text());
  }));
  py.runPython('import sys, json\nsys.path.insert(0, "/home/pyodide")\nimport shroot.portal as portal');
  return py;
})();

ready.then(() => postMessage({ ready: true }), (e) => postMessage({ failed: String(e && e.message || e) }));

self.onmessage = async (e) => {
  const { id, fn, args } = e.data;
  if (!/^[a-z_]+$/.test(fn)) { postMessage({ id, error: 'bad function name' }); return; }
  let py;
  try { py = await ready; } catch (err) { postMessage({ id, error: 'not loaded' }); return; }
  py.globals.set('_args', py.toPy(args));
  try {
    postMessage({ id, result: JSON.parse(py.runPython('json.dumps(portal.' + fn + '(**_args), ensure_ascii=False)')) });
  } catch (err) {
    postMessage({ id, error: String(err && err.message || err) });
  } finally {
    py.globals.delete('_args');
  }
};
