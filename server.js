const express = require('express');
const puppeteer = require('puppeteer');
const path = require('path');
const app = express();
const fs = require('fs');

// 静态资源
// app.use(express.static(path.join(__dirname, 'public')));

// 根路径处理
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 模拟页面
app.get('/b.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'b.html'));
});

// 拟真接口
app.get('/simulate/product_create', async (req, res) => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config', 'product_create.json')));
  const formData = JSON.parse(decodeURIComponent(req.query.data));

  const browser = await puppeteer.launch({
    headless: false, // 非无头模式，用户可以看到浏览器
    defaultViewport: null,
    args: ['--start-maximized']
  });

  const page = await browser.newPage();
  await page.goto(config.url);

  // 填写表单字段
  for (const field in config.fields) {
    const fieldConfig = config.fields[field];
    const value = formData[field];

    if (!value) continue;

    switch (fieldConfig.type) {
      case 'text':
        await page.type(fieldConfig.selector, value, { delay: 100 });
        break;
      case 'number':
        await page.type(fieldConfig.selector, String(value), { delay: 100 });
        break;
      case 'select':
        const mappedValue = fieldConfig.mapping[value] || value;
        await page.select(fieldConfig.selector, mappedValue);
        break;
    }

    await page.waitForTimeout(500); // 模拟人工停顿
  }

  // 提交表单
  await page.click(config.fields.submitBtn.selector);

  // 返回页面内容（iframe 会加载这个页面）
  res.send(`
    <html>
      <body style="margin:0;padding:0;">
        <h3 style="padding:10px;">正在模拟填写商品信息...</h3>
        <script>
          window.onload = () => {
            window.scrollTo(0, document.body.scrollHeight);
          }
        </script>
      </body>
    </html>
  `);
});

// 启动服务
app.listen(3000, () => {
  console.log('服务运行在 http://localhost:3000');
});