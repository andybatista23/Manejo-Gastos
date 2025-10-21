const http = require('http');

const options = {
  hostname: '127.0.0.1',
  port: 3000,
  path: '/health',
  method: 'GET',
  timeout: 3000
};

const req = http.request(options, (res) => {
  console.log('statusCode:', res.statusCode);
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('body:', data);
    process.exit(0);
  });
});

req.on('error', (err) => {
  console.error('request error:', err.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('request timeout');
  req.abort();
});

req.end();
