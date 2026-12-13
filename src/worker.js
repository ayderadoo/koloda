importScripts('config.js?v=2', 'demo.js?v=2', 'parse.js?v=2', 'stats.js?v=2', 'analysis.js?v=2');
const analyze = App.createAnalysis();
self.onmessage = async ({ data }) => {
  try { self.postMessage({ result: await analyze(data) }); }
  catch (error) { self.postMessage({ error: error.message || 'Не удалось обработать переписку.' }); }
};
