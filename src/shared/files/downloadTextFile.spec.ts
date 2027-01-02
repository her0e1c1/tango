import saveAs from "file-saver";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createBlobConstructor } from "@/test/factories";

import { downloadTextFile } from ".";

vi.mock("file-saver", () => ({ default: vi.fn() }));

describe("downloadTextFile", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    vi.clearAllMocks();
  });

  it("PLAYWRIGHT-DECK-LIST-07 starts the saved file with the UTF-8 byte order mark that Excel needs", async () => {
    // Given: Japanese CSV content.
    const content = "食べる,eat,,key-1";

    // When: The content is downloaded.
    downloadTextFile(content, "verbs.csv", "text/plain;charset=utf-8");

    // Then: The saved bytes are one byte order mark followed by the unchanged UTF-8 content.
    const [blob] = vi.mocked(saveAs).mock.calls[0] ?? [];
    if (!(blob instanceof Blob)) throw new Error("A saved Blob was expected");
    expect(Buffer.from(await blob.arrayBuffer())).toEqual(
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(content)])
    );
  });

  it("downloads the supplied text with its file metadata", () => {
    // Given: Prepare `blob`, `blobConstructor` and any shared test state below.
    const blob = new Blob();
    const blobConstructor = vi.spyOn(global, "Blob");
    blobConstructor.mockImplementation(createBlobConstructor(blob));

    // When: Exercise `downloadTextFile` with the prepared inputs.
    downloadTextFile("contents", "example.txt", "text/plain;charset=utf-8");

    // Then: Verify the expected result in the assertions below.
    expect(blobConstructor).toHaveBeenCalledWith(["\uFEFF", "contents"], { type: "text/plain;charset=utf-8" });
    expect(saveAs).toHaveBeenCalledWith(blob, "example.txt", { autoBom: false });
  });
});
