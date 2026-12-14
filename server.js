const http = require("http");
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

require("dotenv").config();

const client = new MongoClient(process.env.MONGO_URI);

const PORT = process.env.PORT || 5000;
const publicFolder = path.join(__dirname, "public");

async function startServer() {
  // Connect to MongoDB
  await client.connect();

  console.log("MongoDB connected successfully!");

  const db = client.db("FilmDeck");
  const moviesCollection = db.collection("movies");

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://localhost:${PORT}`);

      // ---------------------------------
      // 1. Redirect homepage to /movies
      // ---------------------------------

      if (url.pathname === "/") {
        res.writeHead(302, {
          Location: "/movies",
        });

        res.end();
        return;
      }

      // ---------------------------------
      // 2. Movies API
      // ---------------------------------

      if (url.pathname === "/api/movies" && req.method === "GET") {
        const search = url.searchParams.get("search") || "";

        const page = Math.max(1, Number(url.searchParams.get("page")) || 1);

        const limit = 20;
        const skip = (page - 1) * limit;
        const filter = search
          ? {
              $or: [
                {
                  title: {
                    $regex: search,
                    $options: "i",
                  },
                },
                {
                  Title: {
                    $regex: search,
                    $options: "i",
                  },
                },
              ],
            }
          : {};

        const [movies, total] = await Promise.all([
          moviesCollection.find(filter).skip(skip).limit(limit).toArray(),

          moviesCollection.countDocuments(filter),
        ]);

        res.writeHead(200, {
          "Content-Type": "application/json",
        });

        res.end(
          JSON.stringify({
            success: true,
            page,
            total,
            totalPages: Math.ceil(total / limit),
            movies,
          }),
        );

        return;
      }

      // ---------------------------------
      // 3. Serve movies pages
      // ---------------------------------

      if (/^\/movies(?:\/\d+)?\/?$/.test(url.pathname)) {
        const filePath = path.join(publicFolder, "index.html");

        if (!fs.existsSync(filePath)) {
          res.writeHead(404);
          res.end("index.html not found");
          return;
        }

        res.writeHead(200, {
          "Content-Type": "text/html",
        });

        fs.createReadStream(filePath).pipe(res);

        return;
      }

      // ---------------------------------
      // 4. Serve static files
      // ---------------------------------

      const requestedPath = decodeURIComponent(url.pathname).slice(1);

      const filePath = path.resolve(publicFolder, requestedPath);

      // Prevent access outside public folder
      if (!filePath.startsWith(publicFolder + path.sep)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404);
        res.end("File not found");
        return;
      }

      const ext = path.extname(filePath);

      const contentTypes = {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "application/javascript",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon",
      };

      res.writeHead(200, {
        "Content-Type": contentTypes[ext] || "application/octet-stream",
      });

      fs.createReadStream(filePath).pipe(res);
    } catch (error) {
      console.error("Server error:", error);

      res.writeHead(500, {
        "Content-Type": "application/json",
      });

      res.end(
        JSON.stringify({
          success: false,
          message: "Internal server error",
        }),
      );
    }
  });

  // ---------------------------------
  // 5. Start server
  // ---------------------------------

  server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

// Start application
startServer().catch((error) => {
  console.error("Unable to start server:", error);
});
