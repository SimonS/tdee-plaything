import {
  loginToOvercast,
  getOvercastListens,
  type IncompleteEpisode,
  type OvercastListens,
} from "@tdee/overcast-functions/src/getOvercastListens.ts";
import axios, { type AxiosError } from "axios";
import { SSMClient, GetParametersCommand } from "@aws-sdk/client-ssm";

const ssmClient = new SSMClient({});

interface OvercastSecrets {
  email: string;
  password: string;
  bdtAuthToken: string;
}

async function getOvercastSecrets(): Promise<OvercastSecrets> {
  const emailParamName = process.env.OVERCAST_EMAIL_PARAM_NAME;
  const passwordParamName = process.env.OVERCAST_PASSWORD_PARAM_NAME;
  const bdtAuthTokenParamName = process.env.BDT_AUTH_TOKEN_PARAM_NAME;

  if (!emailParamName || !passwordParamName || !bdtAuthTokenParamName) {
    throw new Error(
      // Stryker disable next-line StringLiteral: response or error text
      "Missing required SSM parameter name environment variables (OVERCAST_EMAIL_PARAM_NAME, OVERCAST_PASSWORD_PARAM_NAME, BDT_AUTH_TOKEN_PARAM_NAME).",
    );
  }

  const command = new GetParametersCommand({
    Names: [emailParamName, passwordParamName, bdtAuthTokenParamName],
    WithDecryption: true,
  });

  const { Parameters: params, InvalidParameters } =
    await ssmClient.send(command);
  if (InvalidParameters && InvalidParameters.length > 0) {
    // Stryker disable next-line StringLiteral: response or error text
    throw new Error(`Invalid SSM parameters: ${InvalidParameters.join(", ")}`);
  }
  if (!params || params.length !== 3) {
    throw new Error("Failed to retrieve all overcast secrets from SSM.");
  }

  const email = params.find((p) => p.Name === emailParamName)?.Value ?? "";
  const password =
    params.find((p) => p.Name === passwordParamName)?.Value ?? "";
  const bdtAuthToken =
    params.find((p) => p.Name === bdtAuthTokenParamName)?.Value ?? "";

  if (!email || !password || !bdtAuthToken) {
    throw new Error("One or more overcast secrets were empty in SSM.");
  }

  console.log("Successfully fetched overcast secrets from SSM.");
  return { email, password, bdtAuthToken };
}

class OvercastSyncError extends Error {
  readonly statusCode: number;
  readonly body: unknown;

  constructor(statusCode: number, body: unknown) {
    super(`${statusCode}: ${JSON.stringify(body)}`);
    this.statusCode = statusCode;
    this.body = body;
  }
}

const wordPressError = (data: unknown) => {
  if (typeof data !== "object" || data === null) return {};
  const { code, message } = data as Record<string, unknown>;
  return typeof code === "string" && typeof message === "string"
    ? { code, wp_message: message }
    : {};
};

const describeFailure = (error: unknown) => {
  const { response, message } = error as AxiosError;
  return {
    status: response?.status,
    message,
    ...wordPressError(response?.data),
  };
};

const describeIncomplete = ({ episode, missing }: IncompleteEpisode) => ({
  message: `Overcast episode ${episode} is missing ${missing.join(", ")}`,
});

const getYesterday = () => {
  const since = new Date();
  since.setDate(since.getDate() - 1);
  since.setHours(0, 0, 0, 0);
  return since;
};

export const handler = async function (event: { since?: string }) {
  let secrets: OvercastSecrets;
  try {
    secrets = await getOvercastSecrets();
  } catch (error) {
    console.error("Failed to retrieve overcast secrets from SSM:", error);
    throw new OvercastSyncError(500, "Failed to retrieve secrets from SSM");
  }

  const since = event.since ? new Date(event.since) : getYesterday();

  let loggedIn: boolean;
  try {
    loggedIn = await loginToOvercast(secrets.email, secrets.password);
  } catch (error) {
    throw new OvercastSyncError(502, describeFailure(error));
  }

  if (!loggedIn) {
    throw new OvercastSyncError(401, "Login failed");
  }

  let parsed: OvercastListens;
  try {
    parsed = await getOvercastListens(since);
  } catch (error) {
    throw new OvercastSyncError(502, describeFailure(error));
  }
  const { listens, incomplete } = parsed;

  if (listens.length === 0 && incomplete.length === 0) {
    return {
      statusCode: 200,
      headers: { "content-type": "text/plain" },
      body: "no new listens",
    };
  }

  const results = await Promise.allSettled(
    listens.map(
      ({
        title,
        overcastUrl,
        sourceUrl,
        url,
        userUpdatedDate,
        pubDate,
        feedUrl,
      }) =>
        axios.post(
          "https://breakfastdinnertea.co.uk/wp-json/wp/v2/bdt_podcast_listen",
          {
            meta: {
              podcast_title: title,
              publish_date: pubDate.toISOString(),
              overcast_url: overcastUrl,
              source_url: sourceUrl,
              url,
              listen_date: userUpdatedDate.toISOString(),
              feed_url: feedUrl,
            },
            status: "publish",
          },
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${secrets.bdtAuthToken}`,
            },
          },
        ),
    ),
  );

  const statuses = [
    ...results.map((result) => {
      if (result.status === "fulfilled") {
        return {
          status: result.value.status,
          post_link: result.value.data.link,
          title: result.value.data.meta.podcast_title,
        };
      }

      return describeFailure(result.reason);
    }),
    ...incomplete.map(describeIncomplete),
  ];

  const hasErrors =
    incomplete.length > 0 ||
    results.some(
      (result) =>
        result.status === "rejected" && result.reason.response?.status !== 409,
    );

  if (hasErrors) {
    throw new OvercastSyncError(500, statuses);
  }

  return {
    statusCode: 200,
    // Stryker disable next-line ObjectLiteral,StringLiteral: response header
    headers: { "content-type": "text/json" },
    body: statuses,
  };
};
