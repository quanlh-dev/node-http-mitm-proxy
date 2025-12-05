const port = 8081;
import net from "net";
import assert from "assert";
import { Proxy } from "../";
const proxy = new Proxy();
import { exec } from "child_process";
console.log("Starting HTTPS forward proxy example...");
// proxy.onConnect((req, socket, head) => {
//   if (!req.url) {
//     console.log("No url in request");
//     return;
//   }
//   const host = req.url.split(":")[0];
//   const port = parseInt(req.url.split(":")[1]);

//   console.log("Tunnel to", req.url);
//   const conn = net.connect(
//     {
//       port,
//       host,
//       allowHalfOpen: true,
//     },
//     () => {
//       conn.on("finish", () => {
//         socket.destroy();
//       });
//       socket.on("close", () => {
//         conn.end();
//       });
//       socket.write("HTTP/1.1 200 OK\r\n\r\n", "utf-8", () => {
//         conn.pipe(socket);
//         socket.pipe(conn);
//       });
//     }
//   );

//   conn.on("error", (err) => {
//     filterSocketConnReset(err, "PROXY_TO_SERVER_SOCKET");
//   });
//   socket.on("error", (err) => {
//     filterSocketConnReset(err, "CLIENT_TO_PROXY_SOCKET");
//   });
// });

// Since node 0.9.9, ECONNRESET on sockets are no longer hidden
function filterSocketConnReset(err, socketDescription) {
  if (err.errno === "ECONNRESET") {
    console.log(`Got ECONNRESET on ${socketDescription}, ignoring.`);
  } else {
    console.log(`Got unexpected error on ${socketDescription}`, err);
  }
}
proxy.use(Proxy.gunzip);
proxy.onRequest((ctx, callback) => {
  console.log('--- NEW REQUEST ---');
  console.log('Request URL:', ctx.clientToProxyRequest.url);
  console.log('Request Method:', ctx.clientToProxyRequest.method);
  console.log('Request Headers:', ctx.clientToProxyRequest.headers);
  console.log(ctx.serverToProxyResponse?.url);
  console.log(ctx.serverToProxyResponse?.method);

  // listen comming response data from server
  // console.log("🚀 ~ ctx.clientToProxyRequest:", ctx.clientToProxyRequest);
  // ctx.proxyToClientResponse.addListener('finish', () => {
  //     console.log('Response finished for ', ctx.clientToProxyRequest.url);
  // })
  // ctx.proxyToClientResponse.end('Hello World from MITM Proxy!');
  let data = '';

  // ctx.serverToProxyResponse?.on('data', (chunk) => {
  //     data += chunk;
  // });

  // ctx.serverToProxyResponse?.on('end', () => {
  //     console.log('Response Body:', data);
  // });

  const chunks = new Array<Buffer>();
  ctx.onResponseData((ctx, chunk, callback) => {
    chunks.push(chunk);
    return callback(null, chunk); // don't write chunks to client response
  });
  ctx.onResponseEnd((ctx, callback) => {
    let body: string | Buffer = Buffer.concat(chunks as any);
    console.log('Response Body:', body.toString());
    console.log('Response Header', ctx.serverToProxyResponse?.headers)
    // ctx.proxyToClientResponse.
    return callback(null, body);
  });
  // ctx.clientToProxyRequest.on('response', (res) => {
  //   console.log('--- RESPONSE FOR REQUEST ---');
  //   console.log('STATUS:', res.statusCode, res.statusMessage);
  //   console.log('RESPONSE HEADERS:', res.headers);

  //   const resChunks: any = [];
  //   res.on('data', (chunk) => {
  //     resChunks.push(chunk);
  //   });
  //   res.on('end', () => {
  //     const resBody = Buffer.concat(resChunks).toString('utf8');
  //     console.log('RESPONSE BODY:', resBody);
  //   });
  // });

  return callback();
})
proxy.listen({ port, httpsPort: 8089, host: '0.0.0.0', forceSNI: true }, () => {
  console.log(`Proxy server listening on ${port}`);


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
