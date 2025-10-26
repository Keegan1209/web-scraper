const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const { PrismaClient } = require('@prisma/client');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3000;

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Store current scraped data for chat context
const currentScrapedData = new Map();

// Scrape URL function
async function scrapeUrl(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    
    // Remove script and style elements
    $('script, style').remove();
    
    // Extract title
    const title = $('title').text().trim() || 'No Title';
    
    // Extract main content
    const content = $('body').text().replace(/\s+/g, ' ').trim();
    
    // Extract links
    const links = [];
    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      const text = $(elem).text().trim();
      if (text && href) {
        const absoluteUrl = new URL(href, url).href;
        links.push({ url: absoluteUrl, text });
      }
    });

    return {
      url,
      title,
      content,
      links,
      wordCount: content.split(' ').length,
      statusCode: response.status
    };
  } catch (error) {
    console.error('Scraping error:', error.message);
    throw new Error(`Failed to scrape URL: ${error.message}`);
  }
}

// Generate AI summary
async function generateSummary(scrapedData) {
  try {
    const prompt = `Please provide a brief 2-3 sentence summary of the following website content:

Title: ${scrapedData.title}
Content: ${scrapedData.content.substring(0, 3000)}...

Focus on the main topic and key information.`;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('Summary generation error:', error);
    return `Summary generation failed: ${error.message}`;
  }
}

// Routes
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

app.post('/api/scrape', async (req, res) => {
  try {
    let { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    // Scrape the URL
    const scrapedData = await scrapeUrl(url);
    
    // Generate AI summary
    const summary = await generateSummary(scrapedData);
    
    // Save to database
    const savedPage = await prisma.scrapedPage.upsert({
      where: { url },
      update: {
        title: scrapedData.title,
        content: scrapedData.content,
        wordCount: scrapedData.wordCount,
        statusCode: scrapedData.statusCode,
        scrapedAt: new Date()
      },
      create: {
        url,
        title: scrapedData.title,
        content: scrapedData.content,
        wordCount: scrapedData.wordCount,
        statusCode: scrapedData.statusCode
      }
    });

    // Save links
    await prisma.pageLink.deleteMany({
      where: { sourceUrl: url }
    });

    if (scrapedData.links.length > 0) {
      await prisma.pageLink.createMany({
        data: scrapedData.links.map(link => ({
          sourceUrl: url,
          targetUrl: link.url,
          linkText: link.text
        }))
      });
    }

    // Store for chat context
    currentScrapedData.set(url, scrapedData);

    res.json({
      success: true,
      url,
      title: scrapedData.title,
      wordCount: scrapedData.wordCount,
      linksCount: scrapedData.links.length,
      summary,
      scrapedAt: savedPage.scrapedAt
    });

  } catch (error) {
    console.error('Scrape endpoint error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, url } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!url || !currentScrapedData.has(url)) {
      return res.status(400).json({ error: 'No scraped data available for this URL' });
    }

    const scrapedData = currentScrapedData.get(url);
    
    const contextPrompt = `You are an AI assistant that can only answer questions about the following scraped website content. 
Do not provide information beyond what's contained in this scraped data.

Website URL: ${scrapedData.url}
Website Title: ${scrapedData.title}
Content: ${scrapedData.content.substring(0, 4000)}...

User Question: ${message}

Please answer the user's question based only on the scraped content above. If the information is not available in the scraped content, say so clearly.`;

    const result = await model.generateContent(contextPrompt);
    const aiResponse = result.response.text();

    res.json({
      success: true,
      response: aiResponse
    });

  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: `AI response error: ${error.message}` });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const pages = await prisma.scrapedPage.findMany({
      orderBy: { scrapedAt: 'desc' },
      take: 50
    });

    res.json({ history: pages });
  } catch (error) {
    console.error('History endpoint error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(port, () => {
  console.log('🚀 AI Web Scraper Server Started!');
  console.log(`📱 Open your browser and go to: http://localhost:${port}`);
  console.log('🤖 AI chat powered by Gemini is ready!');
});