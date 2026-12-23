import * as overcast from "@tdee/overcast-functions/src/getOvercastListens.ts";
import { describe, expect, vi, test, afterEach } from "vitest";

import { handler } from "../lambda/overcast.ts";
import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  SSMClient,
  GetParametersCommand,
  type Parameter,
} from "@aws-sdk/client-ssm";
import { mockClient } from "aws-sdk-client-mock";
import { inspect } from "util";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete process.env.OVERCAST_EMAIL_PARAM_NAME;
  delete process.env.OVERCAST_PASSWORD_PARAM_NAME;
  delete process.env.BDT_AUTH_TOKEN_PARAM_NAME;
});

const secretParams = (): Parameter[] => [
  { Name: "/overcast/email", Value: "test@example.com", Type: "String" },
  { Name: "/overcast/password", Value: "testpassword", Type: "SecureString" },
  { Name: "/bdt/auth_token", Value: "test-bdt-token", Type: "SecureString" },
];

const mockSSM = (
  response: { Parameters?: Parameter[]; InvalidParameters?: string[] } = {
    Parameters: secretParams(),
    InvalidParameters: [],
  },
) => {
  process.env.OVERCAST_EMAIL_PARAM_NAME = "/overcast/email";
  process.env.OVERCAST_PASSWORD_PARAM_NAME = "/overcast/password";
  process.env.BDT_AUTH_TOKEN_PARAM_NAME = "/bdt/auth_token";

  const ssmMock = mockClient(SSMClient);
  ssmMock.on(GetParametersCommand).resolves(response);
  return ssmMock;
};

const spyOnErrorLog = () =>
  vi.spyOn(console, "error").mockImplementation(() => {});

const loggedSecretsFailure = (message: string) => [
  "Failed to retrieve overcast secrets from SSM:",
  expect.objectContaining({ message }),
];

const mockLogin = (successful: boolean) =>
  vi
    .spyOn(overcast, "loginToOvercast")
    .mockImplementation(async () => successful);

const mockListens = (
  listens: overcast.OvercastListen[],
  incomplete: overcast.IncompleteEpisode[] = [],
) =>
  vi
    .spyOn(overcast, "getOvercastListens")
    .mockImplementation(async () => ({ listens, incomplete }));

const mockAxios = () =>
  vi.spyOn(axios, "post").mockImplementation(async () => {
    return {
      status: 200,
      data: { link: "", meta: { podcast_title: "title" } },
    };
  });

const failureOf = (invocation: Promise<unknown>) =>
  invocation.then(
    () => {
      throw new Error("expected the invocation to fail");
    },
    (error: unknown) => error,
  );

const failsFetchingSecrets = {
  statusCode: 500,
  message: expect.stringContaining("Failed to retrieve secrets from SSM"),
};

test.each([
  "OVERCAST_EMAIL_PARAM_NAME",
  "OVERCAST_PASSWORD_PARAM_NAME",
  "BDT_AUTH_TOKEN_PARAM_NAME",
])(
  "fails the invocation without asking SSM when %s is missing",
  async (envVar) => {
    const ssmMock = mockSSM();
    mockLogin(true);
    mockListens([]);
    delete process.env[envVar];

    await expect(handler({})).rejects.toMatchObject(failsFetchingSecrets);
    expect(ssmMock).not.toHaveReceivedCommand(GetParametersCommand);
  },
);

test("fails the invocation, logging the name, when SSM reports an invalid parameter", async () => {
  mockSSM({
    Parameters: secretParams().filter(
      (param) => param.Name !== "/overcast/password",
    ),
    InvalidParameters: ["/overcast/password"],
  });
  mockLogin(true);
  mockListens([]);
  const errorLog = spyOnErrorLog();

  await expect(handler({})).rejects.toMatchObject(failsFetchingSecrets);
  expect(errorLog).toHaveBeenCalledWith(
    ...loggedSecretsFailure("Invalid SSM parameters: /overcast/password"),
  );
});

test.each([
  ["only two parameters", secretParams().slice(0, 2)],
  ["no parameters", undefined],
])(
  "fails the invocation when SSM returns %s",
  async (_description, parameters) => {
    mockSSM({ Parameters: parameters, InvalidParameters: [] });
    mockLogin(true);
    mockListens([]);
    const errorLog = spyOnErrorLog();

    await expect(handler({})).rejects.toMatchObject(failsFetchingSecrets);
    expect(errorLog).toHaveBeenCalledWith(
      ...loggedSecretsFailure(
        "Failed to retrieve all overcast secrets from SSM.",
      ),
    );
  },
);

describe.each(["/overcast/email", "/overcast/password", "/bdt/auth_token"])(
  "when SSM has no value for %s",
  (missingName) => {
    test.each([
      ["empty", (param: Parameter) => ({ ...param, Value: "" })],
      [
        "under another name",
        (param: Parameter) => ({ ...param, Name: "/overcast/other" }),
      ],
    ])("fails the invocation when it comes back %s", async (_shape, alter) => {
      mockSSM({
        Parameters: secretParams().map((param) =>
          param.Name === missingName ? alter(param) : param,
        ),
        InvalidParameters: [],
      });
      mockLogin(true);
      mockListens([]);
      const errorLog = spyOnErrorLog();

      await expect(handler({})).rejects.toMatchObject(failsFetchingSecrets);
      expect(errorLog).toHaveBeenCalledWith(
        ...loggedSecretsFailure(
          "One or more overcast secrets were empty in SSM.",
        ),
      );
    });
  },
);

test("asks SSM for its three secrets, decrypted", async () => {
  const ssmMock = mockSSM();
  mockLogin(true);
  mockListens([]);

  await handler({});

  expect(ssmMock).toHaveReceivedCommandWith(GetParametersCommand, {
    Names: ["/overcast/email", "/overcast/password", "/bdt/auth_token"],
    WithDecryption: true,
  });
});

test("fails the invocation when Overcast rejects the login", async () => {
  mockSSM();
  mockLogin(false);

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 401,
    message: expect.stringContaining("Login failed"),
  });
});

test("login successful", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([]);
  mockAxios();

  const result = await handler({});

  expect(result.statusCode).toEqual(200);
});

test("says there are no new listens, posting nothing, when Overcast has none", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([]);
  const axiosSpy = mockAxios();

  const result = await handler({});

  expect(result).toEqual({
    statusCode: 200,
    headers: { "content-type": "text/plain" },
    body: "no new listens",
  });
  expect(axiosSpy).not.toHaveBeenCalled();
});

test("login uses credentials fetched from SSM", async () => {
  mockSSM();
  const loginSpy = vi
    .spyOn(overcast, "loginToOvercast")
    .mockImplementation(async () => true);
  mockListens([]);

  await handler({});

  expect(loginSpy).toHaveBeenCalledWith("test@example.com", "testpassword");
});

test("asks for listens since the start of yesterday, local time", async () => {
  mockSSM();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2020, 0, 2, 15, 30, 45, 500));

  mockLogin(true);
  mockAxios();
  const listenSpy = mockListens([]);

  await handler({});

  expect(listenSpy).toHaveBeenCalledWith(new Date(2020, 0, 1, 0, 0, 0, 0));
});

test("calls listen getter with custom date", async () => {
  mockSSM();
  mockLogin(true);
  mockAxios();
  const listenSpy = mockListens([]);

  await handler({ since: "2019-01-01" });

  expect(listenSpy).toHaveBeenCalledWith(new Date("2019-01-01"));
});

test("posts listens to wordpress with BDT auth token from SSM", async () => {
  mockSSM();
  mockLogin(true);

  const listens = [
    {
      pubDate: new Date("2021-02-18T07:00:00-05:00"),
      title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
      url: "https://url",
      overcastUrl: "https://overcast.fm/+b1V0WLux0",
      sourceUrl:
        "https://www.buzzsprout.com/1121972/7901239-ep-72-habit-tune-up-excessive-planning-syndrome.mp3",
      userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
      feedUrl: "https://feeds.buzzsprout.com/1121972.rss",
    },
  ];

  mockListens(listens);

  const axiosSpy = mockAxios();

  await handler({});

  expect(axiosSpy).toHaveBeenCalledWith(
    "https://breakfastdinnertea.co.uk/wp-json/wp/v2/bdt_podcast_listen",
    {
      meta: {
        podcast_title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
        publish_date: "2021-02-18T12:00:00.000Z",
        overcast_url: "https://overcast.fm/+b1V0WLux0",
        source_url:
          "https://www.buzzsprout.com/1121972/7901239-ep-72-habit-tune-up-excessive-planning-syndrome.mp3",
        url: "https://url",
        listen_date: "2021-09-05T13:51:05.000Z",
        feed_url: "https://feeds.buzzsprout.com/1121972.rss",
      },
      status: "publish",
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-bdt-token",
      },
    },
  );
});

test("posts all listens to wordpress", async () => {
  mockSSM();
  mockLogin(true);

  const listen = {
    pubDate: new Date("2021-02-18T07:00:00-05:00"),
    title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
    url: "https://url",
    overcastUrl: "https://overcast.fm/+b1V0WLux0",
    sourceUrl:
      "https://www.buzzsprout.com/1121972/7901239-ep-72-habit-tune-up-excessive-planning-syndrome.mp3",
    userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
    feedUrl: "https://feeds.buzzsprout.com/1121972.rss",
  };

  mockListens([listen, listen, listen]);

  const axiosSpy = mockAxios();

  await handler({});

  expect(axiosSpy).toHaveBeenCalledTimes(3);
});

test("fails the invocation if any posts to BDT fail", async () => {
  mockSSM();
  mockLogin(true);

  const listens = [
    {
      pubDate: new Date("2021-02-18T07:00:00-05:00"),
      title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
      url: "https://url",
      overcastUrl: "https://overcast.fm/+b1V0WLux0",
      sourceUrl:
        "https://www.buzzsprout.com/1121972/7901239-ep-72-habit-tune-up-excessive-planning-syndrome.mp3",
      userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
      feedUrl: "https://feeds.buzzsprout.com/1121972.rss",
    },
  ];

  mockListens(listens);

  vi.spyOn(axios, "post").mockImplementation(async () =>
    Promise.reject(new Error("Connection refused")),
  );

  await expect(handler({})).rejects.toMatchObject({ statusCode: 500 });
});

const aListen = (sourceUrl: string): overcast.OvercastListen => ({
  pubDate: new Date("2021-02-18T07:00:00-05:00"),
  title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
  url: "https://url",
  overcastUrl: "https://overcast.fm/+b1V0WLux0",
  sourceUrl,
  userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
  feedUrl: "https://feeds.buzzsprout.com/1121972.rss",
});

const anHttpError = (
  status: number,
  config: InternalAxiosRequestConfig,
  data: unknown = {},
) =>
  new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    config,
    undefined,
    { status, data, config } as AxiosResponse,
  );

const mockPostsBySourceUrl = (
  outcomes: Record<string, number>,
  errorBody: unknown = {},
) =>
  vi.spyOn(axios, "post").mockImplementation(async (url, body, options) => {
    const sourceUrl = (body as { meta: { source_url: string } }).meta
      .source_url;
    const outcome = outcomes[sourceUrl];
    if (outcome === undefined) throw new Error(`no outcome for ${sourceUrl}`);
    const config = {
      ...options,
      url,
      method: "post",
      data: JSON.stringify(body),
    } as InternalAxiosRequestConfig;
    if (outcome >= 400) throw anHttpError(outcome, config, errorBody);
    return {
      status: outcome,
      data: { link: "", meta: { podcast_title: "title" } },
    };
  });

test("returns a 200 when WordPress already has every listen", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3"), aListen("https://b.mp3")]);
  mockPostsBySourceUrl({ "https://a.mp3": 409, "https://b.mp3": 409 });

  const result = await handler({});

  expect(result.statusCode).toEqual(200);
});

test("fails the invocation when a post fails alongside one WordPress already has", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3"), aListen("https://b.mp3")]);
  mockPostsBySourceUrl({ "https://a.mp3": 409, "https://b.mp3": 401 });

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 500,
    body: [
      { status: 409, message: "Request failed with status code 409" },
      { status: 401, message: "Request failed with status code 401" },
    ],
  });
});

test("returns a 200 when new listens post alongside ones WordPress already has", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3"), aListen("https://b.mp3")]);
  mockPostsBySourceUrl({ "https://a.mp3": 201, "https://b.mp3": 409 });

  const result = await handler({});

  expect(result.statusCode).toEqual(200);
});

test("reports a rejected post by its status and message", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3")]);
  mockPostsBySourceUrl({ "https://a.mp3": 409 });

  const result = await handler({});

  expect(result.body).toEqual([
    { status: 409, message: "Request failed with status code 409" },
  ]);
});

test("posts complete listens and fails the invocation naming an incomplete episode", async () => {
  mockSSM();
  mockLogin(true);
  mockListens(
    [aListen("https://a.mp3")],
    [{ episode: "Ep. 2", missing: ["title", "pubDate"] }],
  );
  const axiosSpy = mockPostsBySourceUrl({ "https://a.mp3": 201 });

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 500,
    body: [
      { status: 201, post_link: "", title: "title" },
      { message: "Overcast episode Ep. 2 is missing title, pubDate" },
    ],
  });
  expect(axiosSpy).toHaveBeenCalledTimes(1);
});

test("fails the invocation when every new episode is incomplete", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([], [{ episode: "Ep. 5", missing: ["userUpdatedDate"] }]);
  const axiosSpy = mockAxios();

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 500,
    body: [{ message: "Overcast episode Ep. 5 is missing userUpdatedDate" }],
  });
  expect(axiosSpy).not.toHaveBeenCalled();
});

test("reports a post that got no response by its message alone", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3")]);
  vi.spyOn(axios, "post").mockImplementation(async () =>
    Promise.reject(new Error("Connection refused")),
  );

  const error = await failureOf(handler({}));

  expect((error as { body: unknown }).body).toEqual([
    { status: undefined, message: "Connection refused" },
  ]);
});

const anOvercastError = (status: number) => {
  const config = {
    url: "https://overcast.fm/login",
    method: "post",
    data: "then=podcasts&email=test%40example.com&password=testpassword",
    jar: { cookies: [{ key: "o", value: "test-session-cookie" }] },
  } as unknown as InternalAxiosRequestConfig;
  return anHttpError(status, config);
};

const spyOnConsole = () =>
  (["log", "error", "warn"] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => {}),
  );

const everythingLogged = (spies: ReturnType<typeof spyOnConsole>) =>
  inspect(
    spies.map((spy) => spy.mock.calls),
    { depth: null },
  );

test("keeps the Overcast password and session cookie out of the error and logs when login fails", async () => {
  mockSSM();
  vi.spyOn(overcast, "loginToOvercast").mockRejectedValue(anOvercastError(503));
  const consoleSpies = spyOnConsole();

  const error = await failureOf(handler({}));

  expect(error).toMatchObject({ statusCode: 502 });
  for (const secret of ["testpassword", "test-session-cookie"]) {
    expect(inspect(error, { depth: null })).not.toContain(secret);
    expect(everythingLogged(consoleSpies)).not.toContain(secret);
  }
});

test("keeps the Overcast password and session cookie out of the error and logs when fetching listens fails", async () => {
  mockSSM();
  mockLogin(true);
  vi.spyOn(overcast, "getOvercastListens").mockRejectedValue(
    anOvercastError(503),
  );
  const consoleSpies = spyOnConsole();

  const error = await failureOf(handler({}));

  expect(error).toMatchObject({ statusCode: 502 });
  for (const secret of ["testpassword", "test-session-cookie"]) {
    expect(inspect(error, { depth: null })).not.toContain(secret);
    expect(everythingLogged(consoleSpies)).not.toContain(secret);
  }
});

test("reports a failed Overcast request by its status and message", async () => {
  mockSSM();
  vi.spyOn(overcast, "loginToOvercast").mockRejectedValue(anOvercastError(503));

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 502,
    body: { status: 503, message: "Request failed with status code 503" },
  });
});

test("reports an Overcast request that got no response by its message alone", async () => {
  mockSSM();
  vi.spyOn(overcast, "loginToOvercast").mockRejectedValue(
    new AxiosError("Network Error", AxiosError.ERR_NETWORK),
  );

  await expect(handler({})).rejects.toMatchObject({
    statusCode: 502,
    body: { status: undefined, message: "Network Error" },
  });
});

const aWordPressRestError = {
  code: "rest_meta_database_error",
  message: "Could not update the meta value of podcast_title in database.",
  data: { status: 500 },
};

test("reports WordPress's error code and message beside the status of a rejected post", async () => {
  mockSSM();
  mockLogin(true);
  mockListens([aListen("https://a.mp3")]);
  mockPostsBySourceUrl({ "https://a.mp3": 500 }, aWordPressRestError);

  const error = await failureOf(handler({}));

  expect(error).toMatchObject({ statusCode: 500 });
  expect((error as { body: unknown }).body).toEqual([
    {
      status: 500,
      message: "Request failed with status code 500",
      code: "rest_meta_database_error",
      wp_message:
        "Could not update the meta value of podcast_title in database.",
    },
  ]);
});

test.each([
  ["an HTML page", "<html><body>Internal Server Error</body></html>"],
  ["no body", undefined],
  ["null", null],
  ["a code without a message", { code: "internal_server_error" }],
  ["a message without a code", { message: "Something went wrong." }],
  ["a code that isn't a string", { code: 500, message: "Server error" }],
  [
    "a message that isn't a string",
    { code: "oops", message: ["Server error"] },
  ],
])(
  "reports a rejected post whose body is %s by its status and message alone",
  async (_, data) => {
    mockSSM();
    mockLogin(true);
    mockListens([aListen("https://a.mp3")]);
    mockPostsBySourceUrl({ "https://a.mp3": 500 }, data);

    const error = await failureOf(handler({}));

    expect((error as { body: unknown }).body).toEqual([
      { status: 500, message: "Request failed with status code 500" },
    ]);
  },
);

test.each([
  ["with no explanation", {}],
  ["that WordPress explains", aWordPressRestError],
])(
  "leaves the WordPress token out of the error and logs when a post is rejected %s",
  async (_, errorBody) => {
    mockSSM();
    mockLogin(true);
    mockListens([aListen("https://a.mp3"), aListen("https://b.mp3")]);
    mockPostsBySourceUrl(
      { "https://a.mp3": 409, "https://b.mp3": 401 },
      errorBody,
    );
    const consoleSpies = spyOnConsole();

    const error = await failureOf(handler({}));

    expect(inspect(error, { depth: null })).not.toContain("test-bdt-token");
    expect(everythingLogged(consoleSpies)).not.toContain("test-bdt-token");
  },
);
