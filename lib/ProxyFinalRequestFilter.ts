import events from "events";
import { Proxy } from "./proxy";
import { IContext } from "./types";

export class ProxyFinalRequestFilter extends events.EventEmitter {
  writable: boolean;
  write: any;
  end: any;

  constructor(proxy: Proxy, ctx:IContext) {
    super();
    this.writable = true;
    this.write = (chunk) => {
      proxy._onRequestData(ctx, chunk, (err, chunk) => {
        if (err) {
          return proxy._onError("ON_REQUEST_DATA_ERROR", ctx, err);
        }
        if (chunk) {
          return ctx.proxyToServerRequest?.write(chunk);
        }
      });
      return true;
    };

    this.end = (chunk) => {
      if (chunk) {
        return proxy._onRequestData(ctx, chunk, (err, chunk) => {
          if (err) {
            return proxy._onError("ON_REQUEST_DATA_ERROR", ctx, err);
          }

          return proxy._onRequestEnd(ctx, (err) => {
            if (err) {
              return proxy._onError("ON_REQUEST_END_ERROR", ctx, err);
            }
            return ctx.proxyToServerRequest?.end(chunk);
          });
        });
      } else {
        return proxy._onRequestEnd(ctx, (err) => {
          if (err) {
            return proxy._onError("ON_REQUEST_END_ERROR", ctx, err);
          }
          return ctx.proxyToServerRequest?.end(chunk || undefined);
        });
      }
    };
  }
}
