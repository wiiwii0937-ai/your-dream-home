import { describe, expect, test } from "bun:test";
import { oauthReturnPath } from "./oauth-return-path";

describe("OAuth return paths", () => {
  test("preserves consent authorization and fragment", () => {
    const path = "/.lovable/oauth/consent?authorization_id=request-123#approve";
    expect(oauthReturnPath(path)).toBe(path);
  });
  test("rejects external, network, backslash and control-character redirects", () => {
    for (const value of ["https://outside.invalid", "//outside.invalid", "/\\outside.invalid", "/\nnext", "/a/..//outside.invalid", null]) {
      expect(oauthReturnPath(value)).toBe("/");
    }
  });
});