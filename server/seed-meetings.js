const {DatabaseSync} = require("node:sqlite");
const db = new DatabaseSync("/opt/takvim_takip/server/data/takvim.db");

db.exec(`CREATE TABLE IF NOT EXISTS meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);
db.exec("CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(date)");

const s = db.prepare("INSERT INTO meetings (title, date, time, note) VALUES (?, ?, ?, ?)");

s.run("COP31 Koordinasyon Toplantısı","2026-04-13","10:30","FV");
s.run("Kaan Kaba Bu Bu Ajans","2026-04-13","12:00","CFV");
s.run("Jebru Özdemir","2026-04-13","13:00","FV");
s.run("Cambridge Üniversitesi Heyeti","2026-04-13","14:00",null);
s.run("Etiyopya Ankara Büyükelçisi Sn. Adem Muhammed MAHMUD","2026-04-13","15:00",null);
s.run("Ticaret Bakan Yardımcısı Sn. Mustafa TUZCU","2026-04-13","15:00","FV");
s.run("Atay Uslu Akparti Antalya Milletvekili COP31 Sunumu","2026-04-14","13:00","FV");
s.run("COP31'e Doğru Türkiye'de İklim Değişikliği Gündem Etkinliği (SETA)","2026-04-14","14:00",null);
s.run("UNFCCC Online Görüşme","2026-04-14","14:30",null);
s.run("Dr. Ömer Fatih Sayan Ulaştırma Bakan Yardımcısı Eylem Ajandası","2026-04-14","16:00","FV");
s.run("COP31 İletişim Toplantısı","2026-04-14","17:30",null);
s.run("UNFCCC Online Görüşmesi (Programming)","2026-04-15","13:00",null);
s.run("Sağlık Bakanlığı AB Dış İlişkiler Genel Müdürü Sn. Aziz Alper BİTEN","2026-04-15","15:00",null);
s.run("Leman Yenigün Aile Bakan Yardımcısı Eylem Ajandası","2026-04-15","17:00","FV");
s.run("UNFCCC Online Görüşmesi (Stocktake Meeting)","2026-04-16","13:00",null);
s.run("İstanbul Sanayi Odası COP31 İstişare Toplantısı","2026-04-16","13:00","FV");
s.run("ADF öncesi Fransa Başbakanı ile Laurent FABIUS ile Telefon Görüşmesi T.M","2026-04-17",null,null);
s.run("Antalya Diplomasi Forumu","2026-04-18",null,null);

console.log("18 toplanti eklendi.");
const r = db.prepare("SELECT COUNT(*) as c FROM meetings").get();
console.log("Toplam:", r.c);
