importScripts('config.js?v=6', 'demo.js?v=6', 'parse.js?v=6', 'stats.js?v=6', 'analysis.js?v=6');
const analyze = App.createAnalysis();
self.onmessage = async ({ data }) => {
  try { self.postMessage({ result: await analyze(data) }); }
  catch (error) { self.postMessage({ error: error.message || 'Не удалось обработать переписку.' }); }
};
