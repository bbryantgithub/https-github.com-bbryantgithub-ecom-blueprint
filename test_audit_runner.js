const { runAudit } = require('./dist/index.cjs');
// Direct call to test
console.log('Starting audit runner test...');
// Since we can't easily import ESM, let's just run the Python script directly with output piped to storage
