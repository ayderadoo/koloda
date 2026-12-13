importScripts('config.js?v=3', 'demo.js?v=3', 'parse.js?v=3', 'stats.js?v=3', 'analysis.js?v=3');
const analyze = App.createAnalysis();
self.onmessage = async ({ data }) => {
  try { self.postMessage({ result: await analyze(data) }); }
  catch (error) { self.postMessage({ error: error.message || 'Не удалось обработать переписку.' }); }
};
