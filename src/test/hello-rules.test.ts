import { describe, expect, it } from "vitest";
import { FEED_TABS, formatCompactCount, getStatusTheme } from "@/lib/sample-assets";

describe("Hello App core rules", () => {
  it("exposes all required Home Feed language and category tabs", () => {
    expect(FEED_TABS).toEqual(["For You", "Hindi", "English", "Bhojpuri", "Shayari"]);
  });

  it("formats follower and like counts compactly", () => {
    expect(formatCompactCount(420)).toBe("420");
    expect(formatCompactCount(14200)).toBe("14.2K");
    expect(formatCompactCount(2000)).toBe("2K");
    expect(formatCompactCount(1500000)).toBe("1.5M");
  });

  it("falls back safely to the default saffron theme for unknown status backgrounds", () => {
    expect(getStatusTheme("marigold").id).toBe("marigold");
    expect(getStatusTheme("nonexistent").id).toBe("sunset-orange");
    expect(getStatusTheme(null).id).toBe("sunset-orange");
  });
});