const fs = require("node:fs");
const vm = require("node:vm");
let catalog;
vm.runInNewContext(
  fs.readFileSync(
    require.resolve("@spfx-permission-audit/audit-ui/loc/en-us.js"),
    "utf8",
  ),
  {
    define: (_dependencies, factory) => {
      catalog = factory();
    },
  },
);
module.exports = catalog;
