import { describe, expect, it } from "vitest";
import { pageHref, parsePageParam } from "./pagination";

describe("parsePageParam", () => {
  it("converte ?pagina (base 1) para página base 0", () => {
    expect(parsePageParam("1")).toBe(0);
    expect(parsePageParam("3")).toBe(2);
    expect(parsePageParam(["2", "9"])).toBe(1);
  });

  it("volta para a primeira página com valores inválidos", () => {
    for (const value of [undefined, "", "0", "-1", "1.5", "abc", "99999999999999999999"]) {
      expect(parsePageParam(value)).toBe(0);
    }
  });
});

describe("pageHref", () => {
  it("omite ?pagina na primeira página", () => {
    expect(pageHref("/entrada", 0)).toBe("/entrada");
    expect(pageHref("/enviados", 2)).toBe("/enviados?pagina=3");
  });
});
