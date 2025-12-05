const port = 8081;
import net from "net";
import assert from "assert";
import { Proxy } from "../";
const proxy = new Proxy();
import { exec } from "child_process";
console.log("Starting HTTPS forward proxy example...");
proxy.onConnect((req, socket, head) => {
  if (!req.url) {
    console.log("No url in request");
    return;
  }
  const host = req.url.split(":")[0];
  const port = parseInt(req.url.split(":")[1]);

  console.log("Tunnel to", req.url);
  const conn = net.connect(
    {
      port,
      host,
      allowHalfOpen: true,
    },
    () => {
      conn.on("finish", () => {
        socket.destroy();
      });
      socket.on("close", () => {
        conn.end();
      });
      socket.write("HTTP/1.1 200 OK\r\n\r\n", "utf-8", () => {
        conn.pipe(socket);
        socket.pipe(conn);
      });
    }
  );

  conn.on("error", (err) => {
    filterSocketConnReset(err, "PROXY_TO_SERVER_SOCKET");
  });
  socket.on("error", (err) => {
    filterSocketConnReset(err, "CLIENT_TO_PROXY_SOCKET");
  });
});

// Since node 0.9.9, ECONNRESET on sockets are no longer hidden
function filterSocketConnReset(err, socketDescription) {
  if (err.errno === "ECONNRESET") {
    console.log(`Got ECONNRESET on ${socketDescription}, ignoring.`);
  } else {
    console.log(`Got unexpected error on ${socketDescription}`, err);
  }
}

proxy.listen({ port, host: '172.25.0.4' }, () => {
  console.log(`Proxy server listening on ${port}`);
  console.log("Proxy is ready for debugging. You can set breakpoints and inspect the code.");
  console.log("Waiting for 30 seconds before closing...");

  // Use findstr for Windows, grep for Unix/Linux/Mac
  const isWindows = process.platform === "win32";
  const cmd = isWindows
    ? `curl -x http://localhost:${port} https://github.com/ | findstr html`
    : `curl -x http://localhost:${port} https://github.com/ | grep html`;
  console.log(`> ${cmd}`);

  // Set a 30 second timeout for debugging
  // const debugTimeout = setTimeout(() => {
  //   console.log("Debug timeout reached, closing proxy...");
  //   proxy.close();
  // }, 30000);

  // exec(cmd, (error, stdout, stderr) => {
  //   clearTimeout(debugTimeout);
  //   if (error) {
  //     console.error(`exec error: ${error}`);
  //     console.log("Continuing anyway for debugging...");
  //     console.log("stdout:", stdout);
  //     console.log("stderr:", stderr);
  //     // Don't return, keep running
  //   } else {
  //     console.log(`${stdout}`);
  //     assert(/DOCTYPE/.test(stdout));
  //   }
  //   proxy.close();
  // });
});
