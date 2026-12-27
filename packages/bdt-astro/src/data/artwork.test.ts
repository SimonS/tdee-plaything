import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nock from "nock";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vitest";
import { withLocalArtwork } from "./artwork";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return { ...actual, writeFile: vi.fn(actual.writeFile) };
});
const { writeFile: write } =
  await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");

const listen = (feedImage: string) => ({
  listenDate: "2022-03-08T20:35:16.000Z",
  podcastTitle: "An episode",
  content: "",
  overcastURL: null,
  feedURL: null,
  episodeURL: null,
  feedTitle: "A feed",
  feedImage,
});

const cover = (width = 900, height = 900) =>
  sharp({ create: { width, height, channels: 3, background: "#336699" } })
    .png()
    .toBuffer();

let dir: string;

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

beforeEach(async () => {
  dir = join(await mkdtemp(join(tmpdir(), "artwork-")), "covers");
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(async () => {
  nock.cleanAll();
  vi.restoreAllMocks();
  await rm(join(dir, ".."), { recursive: true });
});

test("points a podcast at square AVIF copies of its artwork", async () => {
  nock("https://covers.example.com")
    .get("/show.png")
    .reply(200, await cover(900, 600));

  const { podcasts, files } = await withLocalArtwork(
    [listen("https://covers.example.com/show.png")],
    dir,
  );

  const [small, medium, large] = files;
  expect(small).toMatch(/^[0-9a-f]{16}-224\.avif$/);
  expect(podcasts).toEqual([
    {
      ...listen(`/artwork/${medium}`),
      feedImageSrcSet: `/artwork/${small} 224w, /artwork/${medium} 320w, /artwork/${large} 640w`,
    },
  ]);
  const sizes = await Promise.all(
    files.map(async (file) => {
      const { format, compression, width, height } = await sharp(
        await readFile(join(dir, file)),
      ).metadata();
      return { format, compression, width, height };
    }),
  );
  expect(sizes).toEqual(
    [224, 320, 640].map((side) => ({
      format: "heif",
      compression: "av1",
      width: side,
      height: side,
    })),
  );
});

test("downloads artwork that podcasts share once", async () => {
  nock("https://covers.example.com")
    .get("/show.png")
    .once()
    .reply(200, await cover());
  const shared = listen("https://covers.example.com/show.png");

  const { podcasts, files } = await withLocalArtwork([shared, shared], dir);

  expect(podcasts[1]).toEqual(podcasts[0]);
  expect(podcasts[1]!.feedImage).toMatch(/^\/artwork\//);
  expect(files).toHaveLength(3);
});

test("keeps the copies from an earlier build, without downloading", async () => {
  nock("https://covers.example.com")
    .get("/show.png")
    .once()
    .reply(200, await cover());
  const listens = [listen("https://covers.example.com/show.png")];
  const first = await withLocalArtwork(listens, dir);
  await writeFile(join(dir, first.files[0]!), "kept");

  const second = await withLocalArtwork(listens, dir);

  expect(second).toEqual(first);
  expect(await readFile(join(dir, first.files[0]!), "utf8")).toBe("kept");
  expect(console.log).toHaveBeenLastCalledWith(
    "Podcast artwork: 1 covers, 1 kept from an earlier build, 0 unavailable",
  );
});

test("makes the copies again when any size is missing", async () => {
  nock("https://covers.example.com")
    .get("/show.png")
    .twice()
    .reply(200, await cover());
  const listens = [listen("https://covers.example.com/show.png")];
  const { files } = await withLocalArtwork(listens, dir);
  await rm(join(dir, files[2]!));

  await withLocalArtwork(listens, dir);

  expect((await readdir(dir)).sort()).toEqual([...files].sort());
});

test.each([
  ["is gone", 404, "Not found"],
  ["is an error page with a picture in it", 500, "picture"],
  ["isn't a picture", 200, "<html>Sign in</html>"],
])(
  "leaves a podcast without artwork when its cover %s, and keeps the others",
  async (_, status, body) => {
    const picture = await cover();
    nock("https://covers.example.com")
      .get("/lost.png")
      .reply(status, body === "picture" ? picture : body)
      .get("/show.png")
      .reply(200, picture);

    const { podcasts, files } = await withLocalArtwork(
      [
        listen("https://covers.example.com/lost.png"),
        listen("https://covers.example.com/show.png"),
      ],
      dir,
    );

    expect(podcasts[0]).toEqual(listen(""));
    expect(podcasts[1]!.feedImage).toMatch(/^\/artwork\//);
    expect((await readdir(dir)).sort()).toEqual([...files].sort());
    expect(files).toHaveLength(3);
    expect(console.log).toHaveBeenLastCalledWith(
      "Podcast artwork: 2 covers, 0 kept from an earlier build, 1 unavailable",
    );
  },
);

test("gives up on a cover that takes too long", async () => {
  const limit = vi
    .spyOn(AbortSignal, "timeout")
    .mockReturnValue(AbortSignal.abort());
  nock("https://covers.example.com")
    .get("/slow.png")
    .reply(200, await cover());

  const { podcasts } = await withLocalArtwork(
    [listen("https://covers.example.com/slow.png")],
    dir,
  );

  expect(podcasts).toEqual([listen("")]);
  expect(limit).toHaveBeenCalledWith(60_000);
});

test("downloads at most eight covers at once", async () => {
  const picture = await cover(10, 10);
  let inFlight = 0;
  let mostInFlight = 0;
  nock("https://covers.example.com")
    .get(/show/)
    .times(20)
    .reply(200, async () => {
      inFlight += 1;
      mostInFlight = Math.max(mostInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 20));
      inFlight -= 1;
      return picture;
    });

  const { files } = await withLocalArtwork(
    Array.from({ length: 20 }, (_, i) =>
      listen(`https://covers.example.com/show-${i}.png`),
    ),
    dir,
  );

  expect(files).toHaveLength(60);
  expect(mostInFlight).toBe(8);
});

test("makes a copy again when writing it was cut off", async () => {
  nock("https://covers.example.com")
    .get("/show.png")
    .twice()
    .reply(200, await cover());
  const listens = [listen("https://covers.example.com/show.png")];
  vi.mocked(writeFile).mockImplementationOnce(async (path, copy) => {
    await write(path, (copy as Buffer).subarray(0, 100));
    throw new Error("ENOSPC: no space left on device");
  });

  const cutOff = await withLocalArtwork(listens, dir);
  const { files } = await withLocalArtwork(listens, dir);

  expect(cutOff.podcasts).toEqual([listen("")]);
  await Promise.all(
    files.map(async (file) => sharp(await readFile(join(dir, file))).stats()),
  );
  expect(files).toHaveLength(3);
});

test("asks for nothing when a podcast has no artwork", async () => {
  expect(await withLocalArtwork([listen("")], dir)).toEqual({
    podcasts: [listen("")],
    files: [],
  });
  expect(console.log).toHaveBeenLastCalledWith(
    "Podcast artwork: 0 covers, 0 kept from an earlier build, 0 unavailable",
  );
});
