const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
let catalog;
vm.runInNewContext(
  fs.readFileSync(
    path.resolve(
      __dirname,
      "../../src/webparts/spfxPermissionAudit/loc/en-us.js",
    ),
    "utf8",
  ),
  {
    define: (_dependencies, factory) => {
      catalog = factory();
    },
  },
);
module.exports = catalog;
