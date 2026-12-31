# Basic URL Shortener

A small learning project that uses Express and Redis to create short URLs, redirect them, and track visit counts.

## Prerequisites

- Node.js
- Redis running on `localhost:6379`

## Setup

```bash
npm install
```

Start Redis locally, then run:

```bash
node index.js
```

The server listens on `http://localhost:3000`.

## API

### Create a short URL

```bash
curl -X POST http://localhost:3000/shorten \
  -H "Content-Type: application/json" \
  -d "{\"originalUrl\":\"https://example.com\",\"expirySeconds\":3600}"
```

`expirySeconds` is optional. If omitted, the short URL does not expire.

### Open a short URL

```text
GET http://localhost:3000/<shortId>
```

This redirects to the original URL and increments its visit count.

### View statistics

```bash
curl http://localhost:3000/stats/<shortId>
```

Returns the original URL and the number of visits.

## Note

This project is for learning Redis and is not production-grade.