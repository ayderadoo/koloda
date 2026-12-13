importScripts('config.js?v=5', 'demo.js?v=5', 'parse.js?v=5', 'stats.js?v=5', 'analysis.js?v=5');
const analyze = App.createAnalysis();
self.onmessage = async ({ data }) => {
  try { self.postMessage({ result: await analyze(data) }); }
  catch (error) { self.postMessage({ error: error.message || 'Не удалось обработать переписку.' }); }
};
