import { describe, expect, it } from "vitest";
import {
  findMatchConflicts,
  matchRecordingToStudent,
  normalizeRecordingFilename,
} from "../filenameMatch";

const students = [
  { id: "ahmet-yilmaz", fullName: "Ahmet Yılmaz" },
  { id: "ahmet-yildiz", fullName: "Ahmet Yıldız" },
  { id: "zeynep", fullName: "Zeynep Demir" },
  { id: "selin", fullName: "Selin Özdemir" },
  { id: "mehmet", fullName: "Mehmet Çelik" },
  { id: "ece", fullName: "Ece Koç" },
];

describe("normalizeRecordingFilename", () => {
  it.each([
    ["audioAhmetYilmaz11234567890.m4a", "ahmet yilmaz"],
    ["audioSelinÖzdemir21234.m4a", "selin ozdemir"],
    ["Mehmet_Çelik-3.mp3", "mehmet celik"],
    ["ece koç 2026.wav", "ece koc"],
    ["AUDIOzeynepDemir.M4A", "zeynep demir"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeRecordingFilename(input)).toBe(expected);
  });
});

describe("matchRecordingToStudent (H-02)", () => {
  it.each([
    ["audioAhmetYilmaz11234567890.m4a", "ahmet-yilmaz"],
    ["audioAhmetYildiz2223334445.m4a", "ahmet-yildiz"],
    ["audioSelinOzdemir11.m4a", "selin"],
    ["Mehmet Çelik.m4a", "mehmet"],
    ["audioEceKoc12345.m4a", "ece"],
    ["zeynep_demir_01.ogg", "zeynep"],
    ["audioZeynepDemr123.m4a", "zeynep"], // typo → levenshtein
  ])("%s → %s", (file, id) => {
    const r = matchRecordingToStudent(file, students);
    expect(r.studentId).toBe(id);
    expect(r.confidence).toBeGreaterThan(0.5);
    expect(r.candidates.length).toBeLessThanOrEqual(3);
  });

  it("exact match has confidence 1 and the similar name is a lower candidate", () => {
    const r = matchRecordingToStudent("audioAhmetYilmaz1.m4a", students);
    expect(r.confidence).toBe(1);
    expect(r.candidates[1].studentId).toBe("ahmet-yildiz");
    expect(r.candidates[1].confidence).toBeLessThan(1);
  });

  it("returns null for an unknown speaker (e.g. the teacher)", () => {
    expect(matchRecordingToStudent("audioAyseOgretmen99.m4a", students).studentId).toBeNull();
  });

  it("returns null when only an ambiguous first name is present", () => {
    const r = matchRecordingToStudent("audioAhmet123.m4a", students);
    expect(r.studentId).toBeNull();
    expect(
      r.candidates
        .map((c) => c.studentId)
        .slice(0, 2)
        .sort(),
    ).toEqual(["ahmet-yildiz", "ahmet-yilmaz"]);
  });

  /**
   * SETUP.md step 11: paste real Zoom filenames here once a test meeting has been recorded.
   * Format: [filename, expected student id from the `students` list above].
   */
  const REAL_ZOOM_FILENAMES: Array<[string, string]> = [];
  it.skipIf(REAL_ZOOM_FILENAMES.length === 0).each(REAL_ZOOM_FILENAMES)(
    "real Zoom file %s",
    (file, id) => {
      expect(matchRecordingToStudent(file, students).studentId).toBe(id);
    },
  );
});

describe("findMatchConflicts", () => {
  it("flags files mapped to the same student, ignoring ignored files", () => {
    const c = findMatchConflicts([
      { key: "f1", studentId: "a" },
      { key: "f2", studentId: "a" },
      { key: "f3", studentId: "b" },
      { key: "f4", studentId: "b", ignored: true },
      { key: "f5", studentId: null },
    ]);
    expect([...c].sort()).toEqual(["f1", "f2"]);
  });
});
