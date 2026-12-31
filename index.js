const express = require("express");
const { createClient } = require("redis");
const crypto = require("crypto");

const app = express();

app.use(express.json());

// Create Redis client
const redisClient = createClient({
    url: "redis://localhost:6379"
});

// Handle Redis errors
redisClient.on("error", (err) => {
    console.log("Redis Error:", err);
});

// Start application
async function startServer() {

    await redisClient.connect();

    console.log("Connected to Redis!");

    app.listen(3000, () => {
        console.log("Server running on port 3000");
    });
}

// // learning redis commands

// // redis fundamentals and data structures (lists, sets, sorted sets, hashes)

// app.post("/set", async (req, res) => {

//     const { key, value } = req.body;

//     await redisClient.set(key, value);

//     res.json({
//         message: "Data stored successfully!"
//     });
// });

// app.get("/get/:key", async (req, res) => {

//     const key = req.params.key;

//     const value = await redisClient.get(key);

//     if (value === null) {
//         return res.status(404).json({
//             message: "Key not found"
//         });
//     }

//     res.json({
//         key: key,
//         value: value
//     });
// });

// app.post("/delete/:key", async (req, res) => {

//     const key = req.params.key;

//     const value = await redisClient.del(key);

//     if (value === 0) {
//         return res.status(404).json({
//             message: "Key not found"
//         });
//     }

//     res.json({
//         message: "Key deleted successfully!"
//     });
// });

// app.post("/increment/:key", async (req, res) => {

//     const key = req.params.key;

//     const value = await redisClient.incr(key);

//     res.json({
//         message: "Key incremented successfully!",
//         key: key,
//         value: value
//     });
// });

// app.post("/expire/:key", async (req, res) => {

//     const key = req.params.key;

//     const value = await redisClient.expire(key, 60);

//     if (value === 0) {
//         return res.status(404).json({
//             message: "Key not found"
//         });
//     }

//     res.json({
//         message: "Key expiration set successfully!",
//         key: key,
//         expiresIn: 60
//     });
// });

// // redis caching

// async function getProductFromDatabase(id) {

//     console.log("Fetching product from database...");

//     // Simulate database delay of 2 seconds
//     await new Promise(resolve => setTimeout(resolve, 2000));

//     const products = {
//         "101": {
//             id: 101,
//             name: "Laptop",
//             price: 65000
//         },
//         "102": {
//             id: 102,
//             name: "Keyboard",
//             price: 2500
//         }
//     };

//     return products[id] || null;
// }

// app.get("/products/:id", async (req, res) => {

//     const id = req.params.id;

//     const cacheKey = `product:${id}`;

//     // Step 1: Check Redis cache
//     const cachedProduct = await redisClient.get(cacheKey);

//     // Step 2: If cache exists, return it
//     if (cachedProduct !== null) {

//         console.log("CACHE HIT!");

//         return res.json({
//             source: "Redis Cache",
//             product: JSON.parse(cachedProduct)
//         });
//     }

//     // Step 3: Cache miss - fetch from database
//     console.log("CACHE MISS!");

//     const product = await getProductFromDatabase(id);

//     if (product === null) {
//         return res.status(404).json({
//             message: "Product not found"
//         });
//     }

//     // Step 4: Store product in Redis for 60 seconds
//     await redisClient.set(
//         cacheKey,
//         JSON.stringify(product),
//         {
//             EX: 60
//         }
//     );

//     // Step 5: Return product
//     res.json({
//         source: "Database",
//         product: product
//     });

// });

// URL Shortener

app.post("/shorten", async (req, res) => {

    const { originalUrl, expirySeconds } = req.body;

    // Validate URL
    let parsedUrl;

    try {
        parsedUrl = new URL(originalUrl);
    } catch {
        return res.status(400).json({
            message: "Invalid URL"
        });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return res.status(400).json({
            message: "Only HTTP and HTTPS URLs are allowed"
        });
    }

    // Validate optional expiry
    if (
        expirySeconds !== undefined &&
        (!Number.isInteger(expirySeconds) || expirySeconds <= 0)
    ) {
        return res.status(400).json({
            message: "Expiry must be a positive integer"
        });
    }

    // Generate unique short ID
    let shortId;

    do {
        shortId = crypto.randomBytes(4).toString("hex");
    } while (await redisClient.exists(`url:${shortId}`));

    // Store URL in Redis
    const key = `url:${shortId}`;

    if (expirySeconds !== undefined) {
        await redisClient.set(key, originalUrl, {
            EX: expirySeconds
        });
        await redisClient.set(`visits:${shortId}`, 0, {
            EX: expirySeconds
        });
    } else {
        await redisClient.set(key, originalUrl);
        await redisClient.set(`visits:${shortId}`, 0);
    }

    res.json({
        message: "URL shortened successfully!",
        shortId: shortId,
        shortUrl: `http://localhost:3000/${shortId}`
    });

});

app.get("/:shortId", async (req, res) => {

    const { shortId } = req.params;

    const originalUrl = await redisClient.get(`url:${shortId}`);

    if (originalUrl === null) {
        return res.status(404).json({
            message: "Short URL not found or expired"
        });
    }

    await redisClient.incr(`visits:${shortId}`);

    res.redirect(originalUrl);

});

app.get("/stats/:shortId", async (req, res) => {

    const { shortId } = req.params;

    const urlKey = `url:${shortId}`;
    const visitsKey = `visits:${shortId}`;

    const originalUrl = await redisClient.get(urlKey);

    if (originalUrl === null) {
        return res.status(404).json({
            message: "Short URL not found or expired"
        });
    }

    const visits = await redisClient.get(visitsKey);

    res.json({
        shortId,
        originalUrl,
        visits: Number(visits || 0)
    });
});

startServer();