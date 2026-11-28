import { describe, expect, it } from "vitest";
import { buildMaskMap, maskText, unmaskLabel, unmaskText } from "../masking";

const students = [
  { id: "3", fullName: "Selin Özdemir" },
  { id: "1", fullName: "Ahmet Yılmaz" },
  { id: "2", fullName: "Ahmet Yıldız" },
  { id: "4", fullName: "Can Yıldırım" },
];

describe("buildMaskMap (H-06)", () => {
  it("assigns labels deterministically by Turkish name order", () => {
    const m = buildMaskMap(students);
    expect(m.entries.map((e) => [e.fullName, e.label])).toEqual([
      ["Ahmet Yıldız", "Öğrenci_1"],
      ["Ahmet Yılmaz", "Öğrenci_2"],
      ["Can Yıldırım", "Öğrenci_3"],
      ["Selin Özdemir", "Öğrenci_4"],
    ]);
    expect(buildMaskMap([...students].reverse())).toEqual(m);
  });
  it("round-trips labels", () => {
    const m = buildMaskMap(students);
    expect(unmaskLabel("Öğrenci_4", m)).toBe("3");
    expect(unmaskLabel(" Öğrenci_2 ", m)).toBe("1");
    expect(unmaskLabel("Öğrenci_9", m)).toBeNull();
  });
});

describe("maskText", () => {
  const m = buildMaskMap(students);
  it("masks full names, single unique parts and Turkish suffixes", () => {
    expect(maskText("Selin'e sordum, Selin Özdemir de katıldı.", m)).toBe(
      "Öğrenci_4'e sordum, Öğrenci_4 de katıldı.",
    );
    expect(maskText("ahmet yılmaz haklı", m)).toBe("Öğrenci_2 haklı");
    expect(maskText("YILDIRIM dedi ki", m)).toBe("Öğrenci_3 dedi ki");
  });
  it("uses a generic label for a first name shared by two students", () => {
    expect(maskText("Ahmet sen ne düşünüyorsun?", m)).toBe("Öğrenci sen ne düşünüyorsun?");
  });
  it("does not touch words that merely contain a name", () => {
    expect(maskText("Selinler ve Özdemirler", m)).toBe("Selinler ve Özdemirler");
  });
  it("unmasks labels in LLM text for the teacher", () => {
    expect(unmaskText("Öğrenci_4, Öğrenci_1'e yardım etti.", m)).toBe(
      "Selin Özdemir, Ahmet Yıldız'e yardım etti.",
    );
  });
});
