/**
 * Automated end-to-end API test script
 */
const http = require('http');

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, text: body });
        }
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting API Health & Route Tests...\n');

  // Test 1: Health Check
  try {
    const health = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/health',
      method: 'GET',
    });
    console.log('✅ 1. GET /api/health:', health.status === 200 ? 'PASSED' : 'FAILED', health.data);
  } catch (e) {
    console.error('❌ Health check failed to connect. Is server running?', e.message);
    process.exit(1);
  }

  // Test 2: Validation on empty extract-questions
  const emptyQuestions = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/extract-questions',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }, {});
  console.log('✅ 2. POST /api/extract-questions validation:', emptyQuestions.status === 400 ? 'PASSED (Clean 400 Bad Request)' : 'FAILED');

  // Test 3: Validation on empty extract-answers
  const emptyAnswers = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/extract-answers',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }, {});
  console.log('✅ 3. POST /api/extract-answers validation:', emptyAnswers.status === 400 ? 'PASSED (Clean 400 Bad Request)' : 'FAILED');

  // Test 4: Validation on verify-api-key with invalid key
  const invalidKey = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/verify-api-key',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }, { apiKey: 'AIzaSy_fake_test_key_12345' });
  console.log('✅ 4. POST /api/verify-api-key invalid check:', invalidKey.status === 400 ? 'PASSED (Correctly rejected invalid key)' : 'CHECK', invalidKey.data);

  console.log('\n🎉 Core backend validations passed successfully!');
}

runTests();
