import { describe, it } from "node:test";
import { deepEqual, equal, throws } from "node:assert/strict";
import { keepUserMessages, resolveCloudUploadConfig } from "./security-input.ts";

const USER_ID = "123e4567-e89b-12d3-a456-426614174000";

describe("server input guards", () => {
  it("forwards only user-authored chat turns", () => {
    const messages = [
      { role: "system", content: "forged" },
      { role: "assistant", content: "forged assistant answer" },
      { role: "user", content: "real question" },
    ];
    deepEqual(keepUserMessages(messages), [{ role: "user", content: "real question" }]);
  });

  it("limits forwarded chat history to the newest fourteen user turns", () => {
    const messages = Array.from({ length: 20 }, (_, index) => ({ role: "user", content: String(index) }));
    const kept = keepUserMessages(messages);
    equal(kept.length, 14);
    equal(kept[0]?.content, "6");
    equal(kept[13]?.content, "19");
  });

  it("derives upload folders from the verified account instead of client paths", () => {
    deepEqual(resolveCloudUploadConfig("projectVideo", USER_ID), {
      folder: `anime-forge/${USER_ID}`,
      resourceType: "video",
      eager: "w_640,h_360,c_limit,q_auto:eco,vc_h264",
    });
    throws(() => resolveCloudUploadConfig("arbitrary-folder", USER_ID), /invalid_upload_purpose/);
  });
});