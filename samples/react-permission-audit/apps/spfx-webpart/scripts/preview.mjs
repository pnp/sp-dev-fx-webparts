import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const catalogs = {
  SpfxPermissionAuditWebPartStrings: await readFile(
    resolve(root, "src/webparts/spfxPermissionAudit/loc/en-us.js"),
    "utf8",
  ),
  AuditUiStrings: await readFile(
    resolve(root, "node_modules/@spfx-permission-audit/audit-ui/loc/en-us.js"),
    "utf8",
  ),
};
const result = await build({
  entryPoints: [resolve(root, "tests/preview/index.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  sourcemap: "inline",
  target: "es2020",
  loader: { ".svg": "dataurl" },
  define: { "process.env.NODE_ENV": '"development"' },
  plugins: [
    {
      name: "isolated-preview-host",
      setup(builder) {
        builder.onResolve(
          {
            filter:
              /^(SpfxPermissionAuditWebPartStrings|AuditUiStrings|@microsoft\/sp-core-library)$/,
          },
          (args) => ({ path: args.path, namespace: "preview-host" }),
        );
        builder.onLoad({ filter: /.*/, namespace: "preview-host" }, (args) => {
          if (args.path in catalogs)
            return {
              contents: `let catalog;const define=(_,factory)=>{catalog=factory()};${catalogs[args.path]}\nexport const Ui=catalog.Ui;`,
            };
          if (args.path === "@microsoft/sp-core-library")
            return {
              contents:
                "export const Log={error:(context,error)=>console.error(context,error)};",
            };
          throw new Error(`Unknown preview host module: ${args.path}`);
        });
      },
    },
  ],
});
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SPFx Permission Audit - React preview</title></head><body style="margin:0"><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer((request, response) => {
  response.setHeader("Cache-Control", "no-store");
  if (request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html" });
    response.end(html);
  } else if (request.url === "/app.js") {
    response.writeHead(200, { "Content-Type": "text/javascript" });
    response.end(result.outputFiles[0].contents);
  } else {
    response.writeHead(404);
    response.end();
  }
});
server.listen(4322, "127.0.0.1", () =>
  console.log(
    "Isolated React preview: http://127.0.0.1:4322 (synthetic data only; no Microsoft 365 connection).",
  ),
);
