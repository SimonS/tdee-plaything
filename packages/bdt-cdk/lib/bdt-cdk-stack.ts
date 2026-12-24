import { Stack, type App, type StackProps, Duration } from "aws-cdk-lib";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { RetentionDays } from "aws-cdk-lib/aws-logs";
import { Effect, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Topic } from "aws-cdk-lib/aws-sns";
import {
  Alarm,
  ComparisonOperator,
  type IMetric,
  MathExpression,
  TreatMissingData,
} from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import * as path from "path";
import {
  BATCH_SIZE,
  PROCESSOR_TIMEOUT_MS,
} from "../lambda/strava-processor/limits.ts";

const lambdaRuntime = Runtime.NODEJS_26_X;
const logRetention = RetentionDays.THREE_MONTHS;
const lambdaEntry = (file: string) =>
  path.join(import.meta.dirname, "../lambda", file);

export class BdtCdkStack extends Stack {
  constructor(scope: App, id: string, props?: StackProps) {
    super(scope, id, props);

    const overcastLambda = new NodejsFunction(this, "OvercastLambda", {
      entry: lambdaEntry("overcast.ts"),
      functionName: "overcastLambda",
      handler: "handler",
      memorySize: 512,
      runtime: lambdaRuntime,
      logRetention,
      timeout: Duration.seconds(60),
      // Stryker disable next-line ObjectLiteral: bundling, which the tests skip
      bundling: {
        // Stryker disable next-line ArrayDeclaration,StringLiteral: bundling, which the tests skip
        externalModules: ["deasync"],
      },
      environment: {
        OVERCAST_EMAIL_PARAM_NAME: "/overcast/email",
        OVERCAST_PASSWORD_PARAM_NAME: "/overcast/password",
        BDT_AUTH_TOKEN_PARAM_NAME: "/bdt/auth_token",
      },
    });

    const eventRule = new Rule(this, "scheduleRule", {
      schedule: Schedule.cron({ minute: "4", hour: "3" }),
    });

    eventRule.addTarget(new LambdaFunction(overcastLambda));

    const overcastEmailParamName = "/overcast/email";
    const overcastPasswordParamName = "/overcast/password";
    const overcastBdtAuthTokenParamName = "/bdt/auth_token";

    const overcastEmailParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${overcastEmailParamName}`;
    const overcastPasswordParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${overcastPasswordParamName}`;
    const overcastBdtAuthTokenParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${overcastBdtAuthTokenParamName}`;

    overcastLambda.addToRolePolicy(
      new PolicyStatement({
        // Stryker disable next-line StringLiteral: CDK name, sid or description
        sid: "ReadOvercastSSMParams",
        effect: Effect.ALLOW,
        actions: ["ssm:GetParameter", "ssm:GetParameters"],
        resources: [
          overcastEmailParamArn,
          overcastPasswordParamArn,
          overcastBdtAuthTokenParamArn,
        ],
      }),
    );

    overcastLambda.addToRolePolicy(
      new PolicyStatement({
        // Stryker disable next-line StringLiteral: CDK name, sid or description
        sid: "DecryptOvercastSecureParams",
        effect: Effect.ALLOW,
        actions: ["kms:Decrypt"],
        resources: ["*"],
      }),
    );

    // Stryker disable next-line ObjectLiteral: CDK name, sid or description
    const httpApi = new HttpApi(this, "StravaWebhookApi", {
      // Stryker disable next-line StringLiteral: CDK name, sid or description
      apiName: "StravaWebhookApi",
    });

    const processorTimeout = Duration.millis(PROCESSOR_TIMEOUT_MS);

    const webhookDeadLetterQueue = new Queue(this, "StravaWebhookDLQ", {
      queueName: "strava-webhook-dlq",
      retentionPeriod: Duration.days(14),
    });

    const webhookQueue = new Queue(this, "StravaWebhookQueue", {
      queueName: "strava-webhook-queue",
      visibilityTimeout: Duration.seconds(processorTimeout.toSeconds() * 6),
      deadLetterQueue: { queue: webhookDeadLetterQueue, maxReceiveCount: 5 },
    });

    const receiverLambda = new NodejsFunction(
      this,
      "StravaWebhookReceiverLambda",
      {
        entry: lambdaEntry("strava-receiver/index.ts"),
        functionName: "stravaWebhookReceiverLambda",
        runtime: lambdaRuntime,
        logRetention,
        handler: "handler",
        environment: {
          QUEUE_URL: webhookQueue.queueUrl,
          // Stryker disable next-line StringLiteral: config value; a test would only repeat it
          STRAVA_VERIFY_TOKEN: "averysecuretokenwithnospaces",
          STRAVA_ATHLETE_ID: "2764169",
          STRAVA_SUBSCRIPTION_ID: "281030",
        },
      },
    );

    webhookQueue.grantSendMessages(receiverLambda);

    const stravaWebhookIntegration = new HttpLambdaIntegration(
      "StravaWebhookIntegration",
      receiverLambda,
    );

    httpApi.addRoutes({
      path: "/strava/webhook",
      methods: [HttpMethod.POST, HttpMethod.GET],
      integration: stravaWebhookIntegration,
    });

    const processorLambda = new NodejsFunction(
      this,
      "StravaEventProcessorLambda",
      {
        entry: lambdaEntry("strava-processor/index.ts"),
        functionName: "stravaEventProcessorLambda",
        runtime: lambdaRuntime,
        logRetention,
        handler: "index.handler",
        timeout: processorTimeout,
        environment: {
          STRAVA_CLIENT_ID_PARAM_NAME: "/strava/client_id",
          STRAVA_SECRET_PARAM_NAME: "/strava/client_secret",
          STRAVA_REFRESH_TOKEN_PARAM_NAME: "/strava/refresh_token",
          BDT_AUTH_TOKEN_PARAM_NAME: "/bdt/auth_token",
          WORDPRESS_API_BASE_URL:
            "https://breakfastdinnertea.co.uk/wp-json/wp/v2",
        },
      },
    );

    processorLambda.addEventSource(
      new SqsEventSource(webhookQueue, {
        batchSize: BATCH_SIZE,
        reportBatchItemFailures: true,
      }),
    );

    const overcastErrorTopic = Topic.fromTopicArn(
      this,
      "OvercastErrorTopic",
      `arn:${this.partition}:sns:eu-west-1:${this.account}:Overcast_Error`,
    );
    const errorAlarmAction = new SnsAction(overcastErrorTopic);

    const alarmWhenAboveZero = (
      id: string,
      alarmDescription: string,
      metric: IMetric,
    ) =>
      new Alarm(this, id, {
        alarmDescription,
        metric,
        comparisonOperator: ComparisonOperator.GREATER_THAN_THRESHOLD,
        threshold: 0,
        evaluationPeriods: 1,
        treatMissingData: TreatMissingData.NOT_BREACHING,
      }).addAlarmAction(errorAlarmAction);

    alarmWhenAboveZero(
      "StravaWebhookDLQAlarm",
      // Stryker disable next-line StringLiteral: CDK name, sid or description
      "A Strava event is waiting in strava-webhook-dlq.",
      // Stryker disable next-line ObjectLiteral: the same as CDK's defaults
      webhookDeadLetterQueue.metricApproximateNumberOfMessagesVisible({
        period: Duration.minutes(5),
        statistic: "Maximum",
      }),
    );

    alarmWhenAboveZero(
      "StravaEventProcessorErrorsAlarm",
      // Stryker disable next-line StringLiteral: CDK name, sid or description
      "stravaEventProcessorLambda threw or timed out.",
      // Stryker disable next-line ObjectLiteral: the same as CDK's defaults
      processorLambda.metricErrors({
        period: Duration.minutes(5),
        statistic: "Sum",
      }),
    );

    alarmWhenAboveZero(
      "OvercastSyncErrorsAlarm",
      // Stryker disable next-line StringLiteral: CDK name, sid or description
      "overcastLambda failed to sync listens, threw or timed out.",
      // Stryker disable next-line ObjectLiteral: the same as CDK's defaults
      overcastLambda.metricErrors({
        period: Duration.minutes(5),
        statistic: "Sum",
      }),
    );

    const hourlySum = { period: Duration.hours(1), statistic: "Sum" };
    const hoursWithoutASuccessfulSync = 24 + 1;
    new Alarm(this, "OvercastSyncNotRunAlarm", {
      // Stryker disable next-line StringLiteral: CDK name, sid or description
      alarmDescription: `overcastLambda has not synced successfully in ${hoursWithoutASuccessfulSync} hours.`,
      metric: new MathExpression({
        expression: "FILL(invocations, 0) - FILL(errors, 0)",
        usingMetrics: {
          invocations: overcastLambda.metricInvocations(hourlySum),
          errors: overcastLambda.metricErrors(hourlySum),
        },
        period: hourlySum.period,
      }),
      comparisonOperator: ComparisonOperator.LESS_THAN_THRESHOLD,
      threshold: 1,
      evaluationPeriods: hoursWithoutASuccessfulSync,
      datapointsToAlarm: hoursWithoutASuccessfulSync,
      treatMissingData: TreatMissingData.BREACHING,
    }).addAlarmAction(errorAlarmAction);

    const clientIdParamName = "/strava/client_id";
    const clientSecretParamName = "/strava/client_secret";
    const refreshTokenParamName = "/strava/refresh_token";
    const bdtAuthTokenParamName = "/bdt/auth_token";

    const clientIdParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${clientIdParamName}`;
    const clientSecretParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${clientSecretParamName}`;
    const refreshTokenParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${refreshTokenParamName}`;
    const bdtAuthTokenParamArn = `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${bdtAuthTokenParamName}`;

    processorLambda.addToRolePolicy(
      new PolicyStatement({
        // Stryker disable next-line StringLiteral: CDK name, sid or description
        sid: "ReadProcessorSSMParams",
        effect: Effect.ALLOW,
        actions: ["ssm:GetParameter", "ssm:GetParameters"],
        resources: [
          clientIdParamArn,
          clientSecretParamArn,
          refreshTokenParamArn,
          bdtAuthTokenParamArn,
        ],
      }),
    );

    processorLambda.addToRolePolicy(
      new PolicyStatement({
        // Stryker disable next-line StringLiteral: CDK name, sid or description
        sid: "DecryptStravaSecureParams",
        effect: Effect.ALLOW,
        actions: ["kms:Decrypt"],
        resources: ["*"],
      }),
    );
  }
}
