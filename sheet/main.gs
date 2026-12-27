// The script behind the plant sheet (Extensions > Apps Script, file main.gs).
// The app's nightly update reads the Plants tab through it.
//
// After a change, publish it with Deploy > Manage deployments > Edit > Version:
// New version. A "New deployment" gets another address, which the update does
// not know.
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Plants");
  // Reads up to the last row. getDataRegion() would stop at a blank row.
  const [headers, ...rows] = sheet.getDataRange().getValues();
  const plants = rows
    .filter((row) => row.some((cell) => cell !== "" && cell !== false))
    .map((row) =>
      Object.fromEntries(headers.map((header, i) => [header, row[i]])),
    );
  return ContentService.createTextOutput(JSON.stringify(plants)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
