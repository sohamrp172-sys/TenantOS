const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../../server/.env")
});

const app = require("./app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`TenantOS server running on port ${PORT}`);
});