# BDT Customisations

A little self-rolled WP plugin to customise my rubbish blog in a non-themey way.

## Custom Post Types -> GraphQL

- defines custom types for Weight, Film Watches, and Podcast Listens.
  - an IFTTT hook pushes weight data in from Withings API
  - Pulls in Film watches are using letterboxd's RSS feed, before furnishing it with extra metadata using TMDB
  - a Lambda function in bdt-cdk sends in the most recent podcast listens. The plugin downloads data about the podcast feed using its feed URL.

An example film query might look like:

```graphql
{
  films(where: { orderby: { field: DATE_WATCHED, order: DESC } }) {
    nodes {
      watchedDate
      filmTitle
      year
      rating
      reviewLink
      content(format: RAW)
      meta {
        image
        runtime
        original_language
      }
    }
  }
}
```

## Building

To build, run `pnpm build`. And then upload to WP blog manually.

## Lint

```
bin/lint-docker.sh
```

This runs PHP_CodeSniffer with the rules in `.phpcs.xml.dist`. Arguments go to `phpcs`. It needs one earlier run of `bin/test-docker.sh`, which builds its image and fills `vendor/`.

## PHPUnit Tests

With Docker running, from this folder:

```
bin/test-docker.sh
bin/test-docker.sh --filter test_weighin_filter_rejects_nulls
```

Arguments go to `phpunit`. The script reads the PHP version and MySQL image from the `php-test` job in `.github/workflows/test.yml`, so it runs the same versions as CI. It installs Composer dependencies into `vendor/` here, and keeps WordPress and its test library in the `bdt-phpunit-wp` Docker volume, so runs after the first take seconds; `docker volume rm bdt-phpunit-wp` makes the next run fetch the latest. Its MySQL container and network are removed when it exits.

The package folder is bind-mounted into the container, so with Colima the repo must be under `$HOME`.
