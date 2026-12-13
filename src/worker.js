importScripts('config.js?v=4', 'demo.js?v=4', 'parse.js?v=4', 'stats.js?v=4', 'analysis.js?v=4');
const analyze = App.createAnalysis();
self.onmessage = async ({ data }) => {
  try { self.postMessage({ result: await analyze(data) }); }
  catch (error) { self.postMessage({ error: error.message || 'Не удалось обработать переписку.' }); }
};
