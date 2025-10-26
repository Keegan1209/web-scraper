# 🤖 AI Web Scraper

A modern Node.js web application that scrapes websites and provides an AI-powered chat interface to discuss the scraped content using Google's Gemini API.

## ✨ Features

- **Modern Web Interface**: Clean, responsive React-like UI
- **Website Scraping**: Extract content, title, and links from any URL using Cheerio
- **AI-Powered Summaries**: Automatic content summarization using Gemini AI
- **Contextual Chat**: Chat with AI about the scraped content only
- **Prisma Database**: SQLite database with Prisma ORM for data persistence
- **Real-time Processing**: Live scraping and AI responses

## 🚀 Installation

1. **Install Node.js dependencies**:
```bash
npm install
```

2. **Set up your Gemini API key**:
   - Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Update the `.env` file with your API key:
   ```
   GEMINI_API_KEY=your-actual-api-key
   PORT=3000
   ```

3. **Set up the database**:
```bash
npm run db:generate
npm run db:push
```

## 🎯 Usage

1. **Start the server**:
```bash
npm start
```

2. **Open your browser** and go to `http://localhost:3000`

3. **Scrape a website**:
   - Enter any URL in the input field
   - Click "Scrape Website"
   - Wait for the AI-generated summary

4. **Chat with AI**:
   - Use the chat interface below the summary
   - Ask questions about the scraped content
   - AI responses are limited to the scraped data only

## 📡 API Endpoints

### POST /api/scrape
Scrape a website URL
```json
{
  "url": "https://example.com"
}
```

### POST /api/chat
Chat with AI about scraped content
```json
{
  "message": "What is this website about?",
  "url": "https://example.com"
}
```

### GET /api/history
Get scraping history

## 🗄️ Database Schema (Prisma)

### ScrapedPage
- `id` - Auto-increment primary key
- `url` - Website URL (unique)
- `title` - Page title
- `content` - Extracted text content
- `wordCount` - Number of words in content
- `statusCode` - HTTP response code
- `scrapedAt` - Timestamp when scraped

### PageLink
- `id` - Auto-increment primary key
- `sourceUrl` - URL where link was found
- `targetUrl` - Link destination
- `linkText` - Anchor text
- `scrapedAt` - Timestamp when scraped

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite + Prisma ORM
- **Web Scraping**: Axios + Cheerio
- **AI**: Google Gemini API
- **Frontend**: Vanilla JavaScript + Modern CSS

## 📝 Scripts

- `npm start` - Start the production server
- `npm run dev` - Start development server with nodemon
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Prisma Studio

## 🔧 Environment Variables

- `GEMINI_API_KEY`: Your Google Gemini API key (required)
- `PORT`: Server port (default: 3000)

## 🌟 Key Features

- **Context-Aware AI**: AI only knows about the scraped content
- **Responsive Design**: Works on desktop and mobile
- **Error Handling**: Graceful error handling throughout
- **Real-time Chat**: Live chat interface with thinking indicators
- **Data Persistence**: All scraped data saved with Prisma
- **Modern Architecture**: Clean Node.js/Express setup