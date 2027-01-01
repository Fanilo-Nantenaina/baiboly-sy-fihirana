import { describe, expect, it } from "vitest";
import { CODE, publishedApp } from "./release";

const file = (name: string, state = "uploaded") => ({
  name,
  state,
  browser_download_url: `${CODE}/releases/download/v1.2.3/${name}`,
});

describe("the latest Android app", () => {
  it("is the file of the release", () => {
    const answer = { tag_name: "v1.2.3", assets: [file("notes.txt"), file("app.apk")] };
    expect(publishedApp(answer)).toEqual({
      version: "1.2.3",
      address: `${CODE}/releases/download/v1.2.3/app.apk`,
    });
  });

  it("waits for a file that GitHub has not fully received", () => {
    expect(publishedApp({ tag_name: "v1.2.3", assets: [file("app.apk", "starter")] })).toBeNull();
  });

  it("refuses an address outside the repository", () => {
    const elsewhere = { ...file("app.apk"), browser_download_url: "https://example.org/app.apk" };
    expect(publishedApp({ tag_name: "v1.2.3", assets: [elsewhere] })).toBeNull();
    expect(publishedApp({ message: "API rate limit exceeded" })).toBeNull();
  });
});
