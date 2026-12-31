const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || 3000;
const root = path.join(__dirname, "dist");

const server = http.createServer((req, res) => {

  let filePath = path.join(root, req.url === "/" ? "index.html" : req.url);

  // "/../.env" must not reach files outside dist.
  if (!filePath.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end();
  }

  const ext = path.extname(filePath);

  const mimeTypes = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml"
  };

  const contentType = mimeTypes[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, content) => {

    if (err) {
      fs.readFile(path.join(root, "index.html"), (err2, content2) => {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(content2);
      });
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }

  });

});

server.listen(port, () => {
  console.log("Server running on port", port);
});
