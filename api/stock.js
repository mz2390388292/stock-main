// api/stock.js
// Vercel 会自动处理 Serverless 请求，不需要 app.listen
import axios from 'axios';

// 辅助函数
const convertToSinaCode = (inputCode) => {
  if (!inputCode || typeof inputCode !== 'string') return 'sh600519';
  if (inputCode.includes('.')) {
    const [code, market] = inputCode.split('.');
    return `${market.toLowerCase()}${code}`;
  }
  return inputCode.startsWith('6') ? `sh${inputCode}` : `sz${inputCode}`;
};

export default async function handler(req, res) {
  // 1. 允许跨域 (重要)
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // 处理 OPTIONS 请求 (浏览器预检)
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { ts_code } = req.body;
    const sinaCode = convertToSinaCode(ts_code);
    
    const url = `https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketDataService.getKLineData?symbol=${sinaCode}&scale=240&ma=no&datalen=1023`;
    
    const response = await axios.get(url);
    const rawData = response.data;

    if (!Array.isArray(rawData)) {
         return res.status(500).json({ msg: "API Error or Stock Halted" });
    }

    const formattedData = rawData.map(item => ({
      date: item.day,
      open: parseFloat(item.open),
      high: parseFloat(item.high),
      low: parseFloat(item.low),
      close: parseFloat(item.close),
      volume: parseFloat(item.volume)
    }));

    res.status(200).json(formattedData);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}