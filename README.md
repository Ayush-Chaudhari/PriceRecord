# PriceRecord
**Know what it cost before you buy.** PriceRecord is a self-hosted price tracker: paste a product link, and it records the price over time and alerts you when it drops.

**Live demo:** https://pricerecord-1.onrender.com

Price checks run from a local machine, as some stores block requests from cloud servers. The demo's first load can take about a minute.

![PriceRecord home page](screenshots/home.png)
![Tracked products](screenshots/products.png)

## Features

- Track products by URL and confirm the correct price when adding them
- Price history chart, previous prices with dates, and the lowest recorded price
- Trending section based on what users of the site are tracking
- Price drop, target price and back-in-stock alerts (Telegram, Discord, Pushover, ntfy, Gotify)
- Optional AI price checking (Anthropic, OpenAI, Gemini or Ollama)
- Multiple user accounts with an admin panel
- Light and dark themes, responsive layout

## Tech stack

React, TypeScript and Vite on the front end; Node.js and Express on the back end; PostgreSQL; Cheerio and Puppeteer for reading product pages; Docker Compose to run it all.

## Run it locally

You need Git and Docker Desktop.

```bash
git clone https://github.com/Ayush-Chaudhari/PriceRecord.git
cd PriceRecord
```

Create a `.env` file containing a long random secret:

```
JWT_SECRET=replace-with-a-long-random-string
```

Start the app:

```bash
docker compose up -d --build
```

Open http://localhost:8089 and register. The first account becomes the admin.

The default database password and open ports are for local use only. Change them before putting the app on a public server.

## My changes

- Renamed and redesigned the app
- Added previous prices to product cards and product pages
- Added the trending section
- Added the rupee symbol for INR prices

## Credits

PriceRecord is based on [PriceGhost](https://github.com/clucraft/PriceGhost) by clucraft, which its README releases under the MIT License.
