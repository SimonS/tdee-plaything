import {
  expect,
  test,
  describe,
  afterEach,
  vi,
  type Mock,
  type MockInstance,
  afterAll,
  beforeEach,
} from "vitest";

import {
  handler,
  stravaToWordpress,
  postExerciseToWordpress,
  type StravaActivity,
  type WordPressExercisePayload,
} from "../lambda/strava-processor/index.ts";
import type { SQSEvent, SQSRecord } from "aws-lambda";
import {
  SSMClient,
  GetParametersCommand,
  GetParameterCommand,
  type Parameter,
} from "@aws-sdk/client-ssm";

import axios, { AxiosError } from "axios";
import { mockClient } from "aws-sdk-client-mock";

vi.mock("axios", async (importOriginal) => {
  const mockPost = vi.fn();
  const mockGet = vi.fn();
  const { isAxiosError, AxiosError } =
    await importOriginal<typeof import("axios")>();
  return {
    __esModule: true,

    default: { post: mockPost, get: mockGet, isAxiosError },
    post: mockPost,
    get: mockGet,
    isAxiosError,
    AxiosError,
  };
});

const wordPressError = (status: number) => {
  return new AxiosError(
    `Request failed with status code ${status}`,
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    { status, statusText: "", headers: {}, config: {} as any, data: {} },
  );
};
type AxiosCallMock = Mock<(...args: any[]) => Promise<any>>;
const mockedAxiosPost = axios.post as AxiosCallMock;
const mockedAxiosGet = axios.get as AxiosCallMock;

beforeEach(() => {
  vi.clearAllMocks();
});

const dummyCredentials = {
  clientId: "TEST_CLIENT_ID",
  clientSecret: "TEST_CLIENT_SECRET",
  refreshToken: "TEST_REFRESH_TOKEN",
};

const paramNames = {
  clientId: "/strava/client_id",
  clientSecret: "/strava/client_secret",
  refreshToken: "/strava/refresh_token",
  bdtAuthToken: "/bdt/auth_token",
};

const stravaCredentialParams = (): Parameter[] => [
  {
    Name: paramNames.clientId,
    Value: dummyCredentials.clientId,
    Type: "String",
  },
  {
    Name: paramNames.clientSecret,
    Value: dummyCredentials.clientSecret,
    Type: "SecureString",
  },
  {
    Name: paramNames.refreshToken,
    Value: dummyCredentials.refreshToken,
    Type: "SecureString",
  },
];

const mockStravaAuth = () => {
  process.env.STRAVA_CLIENT_ID_PARAM_NAME = paramNames.clientId;
  process.env.STRAVA_SECRET_PARAM_NAME = paramNames.clientSecret;
  process.env.STRAVA_REFRESH_TOKEN_PARAM_NAME = paramNames.refreshToken;
  process.env.BDT_AUTH_TOKEN_PARAM_NAME = paramNames.bdtAuthToken;

  const dummyAccessToken = "DUMMY_ACCESS_TOKEN_456";

  mockedAxiosPost.mockImplementation(async () => {
    return Promise.resolve({
      data: { access_token: dummyAccessToken },
      status: 200,
      statusText: "OK",
      headers: { "content-type": "application/json" },
      config: {} as any,
    });
  });

  const ssmMock = mockClient(SSMClient);
  ssmMock.on(GetParametersCommand).resolves({
    Parameters: stravaCredentialParams(),
    InvalidParameters: [],
  });
  ssmMock.on(GetParameterCommand).resolves({
    Parameter: {
      Name: paramNames.bdtAuthToken,
      Value: "dummy-bdt-token",
      Type: "SecureString",
    } as Parameter,
  });
  return ssmMock;
};

mockStravaAuth();

const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

const createPartialMockSqsRecord = (
  body: string,
  messageId: string = `test-partial-msg-${Math.random().toString(36).substring(7)}`,
): Partial<SQSRecord> => {
  return {
    messageId: messageId,
    body: body,
  };
};

const createPartialSqsEventWithBodies = (
  bodies: string[],
): Partial<SQSEvent> => {
  const records = bodies.map((body) => createPartialMockSqsRecord(body));
  return { Records: records as SQSRecord[] };
};

afterEach(() => {
  consoleLogSpy.mockClear();
});

afterAll(() => {
  consoleLogSpy.mockRestore();
});

const exampleStravaActivity: StravaActivity = {
  id: 17954327092,
  name: "Evening Run",
  description: "",
  distance: 5040.2,
  moving_time: 1956,
  elapsed_time: 1956,
  total_elevation_gain: 46,
  type: "Run",
  sport_type: "Run",
  start_date: "2026-04-02T19:30:39Z",
  start_date_local: "2026-04-02T20:30:39Z",
  map: { summary_polyline: "encodedPolyline123" },
};

test("stravaToWordpress maps Strava fields to WordPress exercise payload", () => {
  const result = stravaToWordpress(exampleStravaActivity);
  expect(result.title).toBe("Evening Run");
  expect(result.status).toBe("publish");
  expect(result.meta.source_platform).toBe("strava");
  expect(result.meta.source_id).toBe("17954327092");
  expect(result.meta.activity_type).toBe("Run");
  expect(result.meta.distance_meters).toBe(5040.2);
  expect(result.meta.moving_time_seconds).toBe(1956);
  expect(result.meta.elapsed_time_seconds).toBe(1956);
  expect(result.meta.total_elevation_gain_meters).toBe(46);
  expect(result.meta.start_date_local_iso).toBe("2026-04-02T20:30:39Z");
  expect(result.meta.map_summary_polyline).toBe("encodedPolyline123");
  expect(result.meta._raw_data_json).toBe(
    JSON.stringify(exampleStravaActivity),
  );
});

test("stravaToWordpress uses activity id as fallback title when name is absent", () => {
  const result = stravaToWordpress({ ...exampleStravaActivity, name: "" });
  expect(result.title).toBe("Strava Activity 17954327092");
});

test("stravaToWordpress uses type (not sport_type) as activity_type", () => {
  const result = stravaToWordpress({
    ...exampleStravaActivity,
    type: "Ride",
    sport_type: "MountainBikeRide",
  });
  expect(result.meta.activity_type).toBe("Ride");
});

test("stravaToWordpress uses empty string for map_summary_polyline when map is absent", () => {
  const result = stravaToWordpress({
    ...exampleStravaActivity,
    map: undefined,
  });
  expect(result.meta.map_summary_polyline).toBe("");
});

test.each([
  ["the description", "Legs heavy after Sunday", "Legs heavy after Sunday"],
  ["an empty string when the description is absent", undefined, ""],
])("stravaToWordpress sets content to %s", (_case, description, content) => {
  const result = stravaToWordpress({ ...exampleStravaActivity, description });
  expect(result.content).toBe(content);
});

describe("postExerciseToWordpress", () => {
  const wpPayload: WordPressExercisePayload = {
    title: "Evening Run",
    content: "",
    status: "publish",
    meta: {
      source_platform: "strava",
      source_id: "17954327092",
      activity_type: "Run",
      distance_meters: 5040.2,
      moving_time_seconds: 1956,
      elapsed_time_seconds: 1956,
      total_elevation_gain_meters: 46,
      start_date_local_iso: "2026-04-02T20:30:39Z",
      map_summary_polyline: "encodedPolyline123",
      _raw_data_json: "{}",
    },
  };

  beforeEach(() => {
    process.env.WORDPRESS_API_BASE_URL = "https://example.com/wp-json/wp/v2";
  });

  afterEach(() => {
    delete process.env.WORDPRESS_API_BASE_URL;
  });

  test("POSTs the exercise payload to WordPress with Bearer auth", async () => {
    mockedAxiosPost.mockResolvedValueOnce({ data: { id: 999 }, status: 201 });
    await postExerciseToWordpress(wpPayload, "test-wp-token");
    expect(mockedAxiosPost).toHaveBeenCalledWith(
      "https://example.com/wp-json/wp/v2/bdt_exercises",
      wpPayload,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-wp-token",
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  test("throws if WORDPRESS_API_BASE_URL env var is missing", async () => {
    delete process.env.WORDPRESS_API_BASE_URL;
    await expect(
      postExerciseToWordpress(wpPayload, "test-wp-token"),
    ).rejects.toThrow("Missing WordPress configuration.");
  });

  test("resolves when WordPress already has the Exercise (409)", async () => {
    mockedAxiosPost.mockRejectedValueOnce(wordPressError(409));
    await expect(
      postExerciseToWordpress(wpPayload, "test-wp-token"),
    ).resolves.toBeUndefined();
  });

  test("rejects when WordPress fails (500)", async () => {
    mockedAxiosPost.mockRejectedValueOnce(wordPressError(500));
    await expect(
      postExerciseToWordpress(wpPayload, "test-wp-token"),
    ).rejects.toThrow("Request failed with status code 500");
  });
});

test("log the body of each received SQS message", async () => {
  const testBody1 = JSON.stringify({ activityId: 123, detail: "message one" });
  const testBody2 = JSON.stringify({ activityId: 456, detail: "message two" });
  const mockEvent = createPartialSqsEventWithBodies([testBody1, testBody2]);

  await handler(mockEvent as SQSEvent);

  expect(consoleLogSpy).toHaveBeenCalledWith("Body:", testBody1);
  expect(consoleLogSpy).toHaveBeenCalledWith("Body:", testBody2);

  expect(consoleLogSpy).toHaveBeenCalledWith(
    "Processing SQS message:",
    expect.any(String),
  );
  expect(consoleLogSpy).toHaveBeenCalledWith("Processing complete.");
});

test("Processor Lambda attempts Strava token refresh using credentials from SSM", async () => {
  const mockEvent = createPartialSqsEventWithBodies([
    '{"message":"trigger auth"}',
  ]);

  await handler(mockEvent as SQSEvent);

  const expectedTokenUrl = "https://www.strava.com/oauth/token";
  const expectedFormData = new URLSearchParams();
  expectedFormData.append("client_id", dummyCredentials.clientId);
  expectedFormData.append("client_secret", dummyCredentials.clientSecret);
  expectedFormData.append("refresh_token", dummyCredentials.refreshToken);
  expectedFormData.append("grant_type", "refresh_token");

  expect(mockedAxiosPost).toHaveBeenCalledWith(
    expectedTokenUrl,
    expectedFormData,
    expect.objectContaining({
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 10_000,
    }),
  );
});

test("fetches activity details from Strava API", async () => {
  const activityId = 9876543210;
  const dummyActivityData = {
    id: activityId,
    name: "Test Activity for Logging",
    distance: 1609,
    moving_time: 300,
    type: "Run",
    start_date_local: new Date().toISOString(),
  };

  mockedAxiosGet.mockImplementation(async (url: string, _config: unknown) => {
    console.log(`--- MOCK GET returning data for ${url} ---`);
    return Promise.resolve({
      data: dummyActivityData,
      status: 200,
      statusText: "OK",
      headers: {},
      config: {},
    });
  });

  const sqsMessageBody = JSON.stringify({
    object_type: "activity",
    object_id: activityId,
    aspect_type: "create",
    owner_id: 12345,
  });
  const mockEvent = createPartialSqsEventWithBodies([sqsMessageBody]);

  await handler(mockEvent as SQSEvent);

  expect(consoleLogSpy).toHaveBeenCalledWith(
    "Fetched Strava activity data:",
    dummyActivityData,
  );

  expect(consoleLogSpy).toHaveBeenCalledWith("Processing complete.");
});

test("handler fetches Strava activity and posts it to WordPress", async () => {
  process.env.WORDPRESS_API_BASE_URL = "https://example.com/wp-json/wp/v2";

  mockedAxiosPost.mockResolvedValueOnce({
    data: { access_token: "DUMMY_ACCESS_TOKEN_456" },
    status: 200,
  });
  mockedAxiosPost.mockResolvedValueOnce({ data: { id: 999 }, status: 201 });

  mockedAxiosGet.mockResolvedValueOnce({
    data: exampleStravaActivity,
    status: 200,
  });

  const sqsMessageBody = JSON.stringify({
    object_type: "activity",
    object_id: exampleStravaActivity.id,
    aspect_type: "create",
    owner_id: 12345,
  });
  await handler(createPartialSqsEventWithBodies([sqsMessageBody]) as SQSEvent);

  expect(mockedAxiosGet).toHaveBeenCalledWith(
    `https://www.strava.com/api/v3/activities/${exampleStravaActivity.id}`,
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer DUMMY_ACCESS_TOKEN_456",
      }),
      timeout: 10_000,
    }),
  );
  expect(mockedAxiosPost).toHaveBeenCalledWith(
    "https://example.com/wp-json/wp/v2/bdt_exercises",
    expect.objectContaining({
      title: "Evening Run",
      meta: expect.objectContaining({ source_platform: "strava" }),
    }),
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer dummy-bdt-token",
      }),
    }),
  );

  delete process.env.WORDPRESS_API_BASE_URL;
});

describe("handler: one Exercise per activity", () => {
  const activityEvent = (aspect_type: string) =>
    createPartialSqsEventWithBodies([
      JSON.stringify({
        object_type: "activity",
        object_id: exampleStravaActivity.id,
        aspect_type,
        owner_id: 12345,
      }),
    ]) as SQSEvent;

  beforeEach(() => {
    process.env.WORDPRESS_API_BASE_URL = "https://example.com/wp-json/wp/v2";
  });

  afterEach(() => {
    delete process.env.WORDPRESS_API_BASE_URL;
  });

  test.each(["update", "delete"])(
    "skips a %s event: no Strava fetch and no WordPress post",
    async (aspect_type) => {
      await handler(activityEvent(aspect_type));

      expect(mockedAxiosGet).not.toHaveBeenCalled();
      expect(mockedAxiosPost).not.toHaveBeenCalledWith(
        expect.stringContaining("/bdt_exercises"),
        expect.anything(),
        expect.anything(),
      );
    },
  );

  test("skips a create event for an athlete: no Strava fetch and no WordPress post", async () => {
    await handler(
      createPartialSqsEventWithBodies([
        JSON.stringify({
          object_type: "athlete",
          object_id: 12345,
          aspect_type: "create",
          owner_id: 12345,
        }),
      ]) as SQSEvent,
    );

    expect(mockedAxiosGet).not.toHaveBeenCalled();
    expect(mockedAxiosPost).not.toHaveBeenCalledWith(
      expect.stringContaining("/bdt_exercises"),
      expect.anything(),
      expect.anything(),
    );
  });

  test("logs no error when WordPress already has the Exercise (409)", async () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockedAxiosPost.mockResolvedValueOnce({
      data: { access_token: "DUMMY_ACCESS_TOKEN_456" },
      status: 200,
    });
    mockedAxiosPost.mockRejectedValueOnce(wordPressError(409));
    mockedAxiosGet.mockResolvedValueOnce({
      data: exampleStravaActivity,
      status: 200,
    });

    await handler(activityEvent("create"));

    expect(mockedAxiosPost).toHaveBeenCalledWith(
      "https://example.com/wp-json/wp/v2/bdt_exercises",
      expect.anything(),
      expect.anything(),
    );
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});

describe("getBdtAuthToken error paths (via handler)", () => {
  const minimalEvent = createPartialSqsEventWithBodies([
    '{"message":"trigger auth"}',
  ]);

  test("handler throws when BDT_AUTH_TOKEN_PARAM_NAME env var is absent", async () => {
    const original = process.env.BDT_AUTH_TOKEN_PARAM_NAME;
    delete process.env.BDT_AUTH_TOKEN_PARAM_NAME;

    await expect(handler(minimalEvent as SQSEvent)).rejects.toThrow(
      "Missing BDT_AUTH_TOKEN_PARAM_NAME environment variable.",
    );

    process.env.BDT_AUTH_TOKEN_PARAM_NAME = original;
  });

  test("handler throws when SSM returns no value for BDT auth token param", async () => {
    const ssmMock = mockClient(SSMClient);
    ssmMock.on(GetParameterCommand).resolves({ Parameter: undefined });

    await expect(handler(minimalEvent as SQSEvent)).rejects.toThrow(
      "Failed to retrieve BDT auth token from SSM.",
    );

    ssmMock.reset();
    mockStravaAuth();
  });
});

describe("Strava credentials from SSM (via handler)", () => {
  const minimalEvent = createPartialSqsEventWithBodies([
    '{"message":"trigger auth"}',
  ]) as SQSEvent;

  let silencedErrorLog: MockInstance<typeof console.error>;

  beforeEach(() => {
    silencedErrorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    silencedErrorLog.mockRestore();
    mockStravaAuth();
  });

  test("asks SSM for the three Strava credentials and the BDT auth token, decrypted", async () => {
    const ssmMock = mockStravaAuth();

    await handler(minimalEvent);

    expect(ssmMock).toHaveReceivedCommandWith(GetParametersCommand, {
      Names: [
        "/strava/client_id",
        "/strava/client_secret",
        "/strava/refresh_token",
      ],
      WithDecryption: true,
    });
    expect(ssmMock).toHaveReceivedCommandWith(GetParameterCommand, {
      Name: "/bdt/auth_token",
      WithDecryption: true,
    });
  });

  test.each([
    "STRAVA_CLIENT_ID_PARAM_NAME",
    "STRAVA_SECRET_PARAM_NAME",
    "STRAVA_REFRESH_TOKEN_PARAM_NAME",
  ])("throws without asking SSM when %s is missing", async (envVar) => {
    const ssmMock = mockStravaAuth();
    delete process.env[envVar];

    await expect(handler(minimalEvent)).rejects.toThrow(
      "Missing Strava credential configuration.",
    );
    expect(ssmMock).not.toHaveReceivedCommand(GetParametersCommand);
  });

  test("throws, naming it, when SSM reports an invalid parameter", async () => {
    mockStravaAuth()
      .on(GetParametersCommand)
      .resolves({
        Parameters: stravaCredentialParams().filter(
          (param) => param.Name !== "/strava/client_secret",
        ),
        InvalidParameters: ["/strava/client_secret"],
      });

    await expect(handler(minimalEvent)).rejects.toThrow(
      "Invalid parameters: /strava/client_secret",
    );
  });

  test.each([
    ["only two parameters", stravaCredentialParams().slice(0, 2)],
    ["no parameters", undefined],
  ])("throws when SSM returns %s", async (_description, parameters) => {
    mockStravaAuth()
      .on(GetParametersCommand)
      .resolves({ Parameters: parameters, InvalidParameters: [] });

    await expect(handler(minimalEvent)).rejects.toThrow(
      "Failed to retrieve all params.",
    );
  });

  describe.each([
    "/strava/client_id",
    "/strava/client_secret",
    "/strava/refresh_token",
  ])("when SSM has no value for %s", (missingName) => {
    test.each([
      ["empty", (param: Parameter) => ({ ...param, Value: "" })],
      [
        "under another name",
        (param: Parameter) => ({ ...param, Name: "/strava/other" }),
      ],
    ])("throws when it comes back %s", async (_shape, alter) => {
      mockStravaAuth()
        .on(GetParametersCommand)
        .resolves({
          Parameters: stravaCredentialParams().map((param) =>
            param.Name === missingName ? alter(param) : param,
          ),
          InvalidParameters: [],
        });

      await expect(handler(minimalEvent)).rejects.toThrow(
        "Failed to retrieve all credential values.",
      );
    });
  });
});

describe("handler: failed records are reported for retry", () => {
  const createRecord = (messageId: string, activityId: number) =>
    createPartialMockSqsRecord(
      JSON.stringify({
        object_type: "activity",
        object_id: activityId,
        aspect_type: "create",
        owner_id: 12345,
      }),
      messageId,
    ) as SQSRecord;

  let consoleErrorSpy: MockInstance<typeof console.error>;

  beforeEach(() => {
    process.env.WORDPRESS_API_BASE_URL = "https://example.com/wp-json/wp/v2";
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    delete process.env.WORDPRESS_API_BASE_URL;
    consoleErrorSpy.mockRestore();
    mockStravaAuth();
  });

  test("returns only the failed record's message ID", async () => {
    mockedAxiosGet.mockImplementation(async (url: string) => ({
      data: { ...exampleStravaActivity, id: Number(url.split("/").pop()) },
      status: 200,
    }));
    mockedAxiosPost.mockImplementation(async (url: string, body: any) => {
      if (url.endsWith("/oauth/token")) {
        return {
          data: { access_token: "DUMMY_ACCESS_TOKEN_456" },
          status: 200,
        };
      }
      if (body.meta.source_id === "111") {
        throw wordPressError(500);
      }
      return { data: { id: 999 }, status: 201 };
    });

    const result = await handler({
      Records: [createRecord("msg-fails", 111), createRecord("msg-posts", 222)],
    } as SQSEvent);

    expect(result).toEqual({
      batchItemFailures: [{ itemIdentifier: "msg-fails" }],
    });
    expect(mockedAxiosPost).toHaveBeenCalledWith(
      "https://example.com/wp-json/wp/v2/bdt_exercises",
      expect.objectContaining({
        meta: expect.objectContaining({ source_id: "222" }),
      }),
      expect.anything(),
    );
  });

  const stravaNotFound = new AxiosError(
    "Request failed with status code 404",
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    {
      status: 404,
      statusText: "",
      headers: {},
      config: {} as any,
      data: { message: "Record Not Found" },
    },
  );

  test.each([
    ["Strava's error body", stravaNotFound, { message: "Record Not Found" }],
    [
      "the error message when there is no response",
      new Error("socket hang up"),
      "socket hang up",
    ],
  ])(
    "reports the record as failed when the activity fetch fails, logging %s",
    async (_case, fetchError, loggedDetail) => {
      mockedAxiosGet.mockRejectedValueOnce(fetchError);

      const result = await handler({
        Records: [createRecord("msg-fails", 111)],
      } as SQSEvent);

      expect(result).toEqual({
        batchItemFailures: [{ itemIdentifier: "msg-fails" }],
      });
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Error fetching activity 111 from Strava:",
        loggedDetail,
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Error processing SQS message msg-fails:",
        fetchError,
      );
      expect(mockedAxiosPost).not.toHaveBeenCalledWith(
        expect.stringContaining("/bdt_exercises"),
        expect.anything(),
        expect.anything(),
      );
    },
  );

  test("throws, so the whole batch is retried, when the Strava token refresh fails", async () => {
    mockedAxiosPost.mockRejectedValueOnce(
      new Error("timeout of 10000ms exceeded"),
    );

    await expect(
      handler({
        Records: [createRecord("msg-one", 111), createRecord("msg-two", 222)],
      } as SQSEvent),
    ).rejects.toThrow("Failed to refresh Strava access token.");
    expect(mockedAxiosGet).not.toHaveBeenCalled();
  });

  test.each([
    ["a body without access_token", { token_type: "Bearer" }],
    ["no body", undefined],
  ])(
    "throws, logging why, when Strava's token response has %s",
    async (_case, data) => {
      mockedAxiosPost.mockResolvedValueOnce({ data, status: 200 });

      await expect(
        handler({ Records: [createRecord("msg-one", 111)] } as SQSEvent),
      ).rejects.toThrow("Failed to refresh Strava access token.");
      expect(mockedAxiosGet).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Error refreshing Strava token:",
        "Access token not found in Strava response.",
      );
    },
  );
});
