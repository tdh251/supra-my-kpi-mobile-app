const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:8087");
  await page.getByTestId("kpi-value").waitFor();
  const add = async (category, value, pcb) => {
    await page
      .getByRole("button", { name: `Thêm ${category}`, exact: true })
      .click();
    if (pcb)
      await page
        .getByRole("textbox", { name: "PCB", exact: true })
        .fill(String(pcb));
    await page
      .getByRole("textbox", {
        name: category === "Mix Lẻ" ? "Số lượng (Units)" : "Số thùng",
        exact: true,
      })
      .fill(String(value));
    await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  };
  await add("Chẵn", 792);
  assert.equal(await page.getByTestId("kpi-value").innerText(), "100,00%");
  await page.getByRole("tab", { name: "Cài đặt", exact: true }).click();
  await page.getByRole("tab", { name: "KPI", exact: true }).click();
  assert.equal(await page.getByTestId("kpi-value").innerText(), "100,00%");
  await add("Mix Lẻ", 2000);
  await add("Mix Chẵn", 10, 12);
  await add("Mix Chẵn", 5, 24);
  await add("Mix Chẵn", 10, 6);
  await page
    .getByRole("button", { name: "Chi tiết Mix Lẻ", exact: true })
    .click();
  await page.getByText("1.700 Units", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await page
    .getByRole("button", { name: "Chi tiết Chẵn", exact: true })
    .click();
  await page.getByRole("button", { name: "Sửa lần nhập 1" }).click();
  await page.getByRole("textbox", { name: "Số thùng", exact: true }).fill("99");
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await page.getByRole("button", { name: "Xóa lần nhập 1" }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await page
    .getByText("Chưa có sản lượng. Thêm lần nhập đầu tiên.", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await page.getByRole("tab", { name: "Cài đặt", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Định mức Chẵn", exact: true })
    .fill("100,5");
  await page.getByRole("button", { name: "Lưu định mức", exact: true }).click();
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  await page.getByRole("tab", { name: "KPI", exact: true }).click();
  fs.mkdirSync("artifacts/screenshots", { recursive: true });
  await page.screenshot({ path: "artifacts/screenshots/kpi-dark.png" });
  await page.reload();
  await page.getByTestId("kpi-value").waitFor();
  assert.equal(await page.getByTestId("kpi-value").innerText(), "0,00%");
  await page.getByRole("tab", { name: "Cài đặt", exact: true }).click();
  assert.equal(
    await page
      .getByRole("textbox", { name: "Định mức Chẵn", exact: true })
      .inputValue(),
    "100,5",
  );
  await page.getByRole("button", { name: "Sáng", exact: true }).click();
  await page.getByRole("tab", { name: "Chấm công", exact: true }).click();
  await page.getByRole("button", { name: "Mở cài đặt kết nối" }).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Check-in", exact: true })
      .getAttribute("aria-disabled"),
    "true",
  );
  await page.screenshot({
    path: "artifacts/screenshots/attendance-disconnected.png",
  });
  for (const width of [320, 360, 430]) {
    await page.setViewportSize({ width, height: 740 });
    await page.getByRole("tab", { name: "KPI", exact: true }).click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(overflow, false, `Horizontal overflow at ${width}`);
    await page.screenshot({ path: `artifacts/screenshots/kpi-${width}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: CRUD, khấu trừ 1700, giữ dữ liệu qua tab, khởi động mới reset KPI, lưu định mức, theme, chưa kết nối, màn hình 320/360/430px; no JS errors.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
