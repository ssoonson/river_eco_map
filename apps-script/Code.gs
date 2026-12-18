/**
 * 우리 동네 물길 탐험 — 관찰 일기 저장용 구글 Apps Script
 *
 * 사용법은 README.md 의 "관찰 일기 공유 설정"을 보세요.
 *  · 관찰 일기는 이 스크립트가 연결된 구글 시트의 "관찰일기" 탭에 쌓입니다.
 *  · 사진은 구글 드라이브의 "물길탐험_관찰사진" 폴더에 저장됩니다.
 *  · 학생 실명·번호는 시트에만 저장되고, 웹 게시판에는 성만 보입니다(김○○).
 */

// true 이면 선생님이 시트의 "승인" 칸을 체크해야 게시판에 보입니다.
var REQUIRE_APPROVAL = true;

var SHEET_NAME = "관찰일기";
var FOLDER_NAME = "물길탐험_관찰사진";
var HEADERS = ["올린 시각", "학년", "반", "번호", "이름", "생물ID", "생물 이름", "장소ID", "본 날", "내용", "사진 파일ID", "승인", "글ID", "현장 확인"];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#dff0fa");
  }
  if (!sh.getRange(1, 14).getValue()) sh.getRange(1, 14).setValue("현장 확인");
  return sh;
}

function getFolder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function mask_(name) {
  name = String(name || "").trim();
  if (!name || name === "탐험가") return "탐험가";
  if (name.length <= 1) return name;
  return name.charAt(0) + new Array(name.length).join("○");
}

function clean_(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "list";
  if (action !== "list") return json_({ ok: false, error: "unknown action" });

  var sh = getSheet_();
  var rows = sh.getDataRange().getValues().slice(1);
  var items = [];
  for (var i = rows.length - 1; i >= 0 && items.length < 300; i--) {
    var r = rows[i];
    var approved = r[11] === true || String(r[11]).toUpperCase() === "TRUE";
    if (REQUIRE_APPROVAL && !approved) continue;
    var date = r[8] instanceof Date ? Utilities.formatDate(r[8], "Asia/Seoul", "yyyy-MM-dd") : String(r[8]);
    items.push({
      id: r[12], verified: approved && (r[13] === true || String(r[13]).toUpperCase() === "TRUE"),
      ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      grade: r[1], cls: r[2],
      maskedName: mask_(r[4]),
      species: r[5], speciesName: r[6], zone: r[7], date: date, text: r[9],
      photoUrl: r[10] ? "https://drive.google.com/thumbnail?id=" + r[10] + "&sz=w800" : ""
    });
  }
  return json_({ ok: true, items: items });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.action !== "add") return json_({ ok: false, error: "unknown action" });

    var name = clean_(d.name, 10), text = clean_(d.text, 400);
    if (!name || !text) return json_({ ok: false, error: "이름과 내용을 적어 주세요." });

    var fileId = "";
    if (d.photo && String(d.photo).indexOf("data:image/") === 0) {
      var m = String(d.photo).match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (m && m[2].length < 4000000) {
        var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1],
          clean_(d.grade, 2) + "-" + clean_(d.cls, 2) + "-" + clean_(d.num, 3) + "_" + new Date().getTime() + ".jpg");
        var file = getFolder_().createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        fileId = file.getId();
      }
    }

    var id = Utilities.getUuid();
    var sh = getSheet_();
    sh.appendRow([
      new Date(), clean_(d.grade, 2), clean_(d.cls, 2), clean_(d.num, 3), name,
      clean_(d.species, 30), clean_(d.speciesName, 30), clean_(d.zone, 30), clean_(d.date, 10),
      text, fileId, !REQUIRE_APPROVAL, id, false
    ]);
    sh.getRange(sh.getLastRow(), 12).insertCheckboxes();
    sh.getRange(sh.getLastRow(), 14).insertCheckboxes();
    if (!REQUIRE_APPROVAL) sh.getRange(sh.getLastRow(), 12).check();

    return json_({ ok: true, id: id, pending: REQUIRE_APPROVAL });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
