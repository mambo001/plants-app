// Puts the site live after someone edits the Plants tab. Add it next to main.gs
// under Extensions > Apps Script, save a GitHub token as GITHUB_TOKEN under
// Project Settings > Script Properties, and run startAutoUpdate once.

const QUIET_MS = 30 * 1000; // from the last edit to the deploy
const DEPLOY_URL =
  "https://api.github.com/repos/mambo001/plants-app/actions/workflows/deploy.yml/dispatches";
const NOT_IN_APP = ["source", "checked"];

/** Run this by hand: once to begin, and again after replacing the token. */
function startAutoUpdate() {
  deleteTriggers_("onSheetChange");
  deleteTriggers_("onCountdownEnd");
  deployPlants_(readPlants_()); // shows right away if the token works
  ScriptApp.newTrigger("onSheetChange")
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onChange()
    .create();
}

/** Every edit restarts the countdown, by saving its time. */
function onSheetChange(event) {
  if (event.changeType === "FORMAT") return;
  PropertiesService.getScriptProperties().setProperty(
    "LAST_EDIT",
    String(Date.now()),
  );
  withLock_(() => {
    if (findTriggers_("onCountdownEnd").length === 0) startCountdown_(QUIET_MS);
  });
}

function onCountdownEnd() {
  withLock_(() => {
    deleteTriggers_("onCountdownEnd");
    const properties = PropertiesService.getScriptProperties();
    const left = Number(properties.getProperty("LAST_EDIT")) + QUIET_MS - Date.now();
    if (left > 0) {
      startCountdown_(left); // there was a newer edit
      return;
    }
    const plants = readPlants_();
    if (plants !== properties.getProperty("SENT")) deployPlants_(plants);
  });
}

function startCountdown_(ms) {
  ScriptApp.newTrigger("onCountdownEnd").timeBased().after(ms).create();
}

/** A fingerprint of what the app uses from the Plants tab. */
function readPlants_() {
  const [headers, ...rows] = SpreadsheetApp.getActive()
    .getSheetByName("Plants")
    .getDataRange()
    .getValues();
  const plants = [headers, ...rows]
    .map((row) => row.filter((_, i) => !NOT_IN_APP.includes(headers[i])))
    .filter((row) => row.some((cell) => cell !== ""));
  return Utilities.base64Encode(
    Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      JSON.stringify(plants),
      Utilities.Charset.UTF_8,
    ),
  );
}

/** Starts the Deploy workflow, which reads the sheet and checks every row. */
function deployPlants_(plants) {
  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("GITHUB_TOKEN");
  if (!token) throw new Error("Save GITHUB_TOKEN under Script Properties first.");

  const response = UrlFetchApp.fetch(DEPLOY_URL, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: `Bearer ${token.trim()}` },
    payload: JSON.stringify({ ref: "master" }),
    muteHttpExceptions: true,
  });
  const status = response.getResponseCode();
  if (status < 200 || status > 299) {
    throw new Error(
      `GitHub did not start the deploy (status ${status}). 401, 403 or 404: check that GITHUB_TOKEN has not expired and may write Actions in plants-app.`,
    );
  }
  properties.setProperty("SENT", plants);
}

/** Two people can edit at the same time. */
function withLock_(run) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30 * 1000);
  try {
    run();
  } finally {
    lock.releaseLock();
  }
}

const findTriggers_ = (name) =>
  ScriptApp.getProjectTriggers().filter(
    (trigger) => trigger.getHandlerFunction() === name,
  );

const deleteTriggers_ = (name) =>
  findTriggers_(name).forEach((trigger) => ScriptApp.deleteTrigger(trigger));
