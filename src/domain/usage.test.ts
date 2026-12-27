import { describe, expect, it } from "vitest";
import { usageOf } from "./usage";

const asset = (name: string, download_count: number) => ({ name, download_count });

describe("how much the app is used", () => {
  it("adds up every published package, and the visits of the site apart", () => {
    const releases = [
      { tag_name: "v0.8.0", assets: [asset("Baiboly-0.8.0-arm64.apk", 5)] },
      { tag_name: "v0.7.0", assets: [asset("a-arm64.apk", 2), asset("a-x86_64.apk", 1)] },
      { tag_name: "web", assets: [asset("site.tar.gz", 9), asset("fitsidihana.txt", 40)] },
    ];
    expect(usageOf(releases)).toEqual({ downloads: 8, visits: 40 });
  });
});
