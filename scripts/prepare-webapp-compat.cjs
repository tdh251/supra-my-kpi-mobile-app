// Generates a separate reviewable copy. Never modifies the user's zip/source.
const fs = require("node:fs");
const path = require("node:path");
const input = process.argv[2];
if (!input)
  throw new Error(
    "Dùng: node scripts/prepare-webapp-compat.cjs <đường-dẫn-Code.gs-gốc>",
  );
let source = fs.readFileSync(input, "utf8");
const old =
  "try { hours = kpiHours_(checkin, checkout); } catch (e) { hours = 0; }";
if (!source.includes(old))
  throw new Error("Mã nguồn khác V12.12 đã kiểm tra. Dừng để tránh sửa sai.");
source = source.replace(
  old,
  "try { hours = mkLegacyHoursForRow_(r) || kpiHours_(checkin, checkout); } catch (e) { hours = 0; }",
);
// Shared G duration includes actual break and explicit overnight end date.
const lines = source.split("\n");
const i = lines.findIndex((l) => l.includes("const actual=arr("));
if (i < 0) throw new Error("Không thấy công thức lịch sử V12.12.");
lines[i] =
  "  const actual=arr(`IFERROR(IF(AND(${worked},LEN(${last(a('D'),attendanceKeys)})>0,LEN(${last(a('E'),attendanceKeys)})>0),N(${last(a('G'),attendanceKeys)})*24,0),0)`);";
const out = path.resolve("artifacts/webapp-compat");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "Code.gs"), lines.join("\n"));
console.log(
  "Đã tạo artifacts/webapp-compat/Code.gs; xem diff trước khi triển khai.",
);
