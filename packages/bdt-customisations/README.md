# BDT Customisations

A little self-rolled WP plugin to customise my rubbish blog in a non-themey way.

## Custom Post Types -> GraphQL

- defines custom types for Weight, Film Watches, and Podcast Listens.
  - an IFTTT hook pushes weight data in from Withings API
  - an hourly import pulls in film watches from Letterboxd's RSS feed, and stores each film's details from TMDB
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

## Film details

A film's poster, runtime and original language are stored on it as post meta when it's imported, along with its TMDB ID and whether that's the ID of a film or a TV programme (`tmdb_type`: `movie` or `tv`, and `movie` when it isn't set). Both come from the Letterboxd feed. An item without an ID is searched for among TMDB's films by title and year. A TV programme's runtime is stored as 0. Each hourly import also tries again for the films that have an ID and no details. GraphQL's `meta` returns the stored details, and is empty for a film without any.

To fill in every film without details, run this with WP-CLI. It returns the films it filled in, those TMDB couldn't find, and those whose lookup failed. Running it again looks up only the films still without details.

```
wp eval 'echo wp_json_encode(bdt_fill_in_film_details(), JSON_PRETTY_PRINT), PHP_EOL;'
```

To correct a film matched to the wrong one, change its `tmdb_id`, and its `tmdb_type` when that differs, then run `bdt_fill_in_film_details(<post ID>)` the same way, which replaces that film's stored details.

## Post formats

WordPress's editor offers a post's format when the theme declares support for it. The plugin declares support for `link`, `aside` and `status`.

## Hidden tags

A tag is shown to everyone only once it's on a published post. Until then REST, GraphQL, the sitemap and the tag's own page treat it as missing, except for users who can edit posts. Media Library Assistant's tags and categories for photos work the same way: one is shown when it's on a photo in a published post, or in none.

## GraphQL limits

One request can ask for up to 1,000 nodes, and holds one query. A query over the limit gets an error in place of its data. Each connection counts its `first` or `last`, or 10 without either. A connection that holds one node, such as a post's `author`, counts 1, and so does any other field at the top of a query, such as `podcast(id: …)`. A connection inside another counts again for each node around it: `posts(first: 40)` with each post's `tags` and `categories` is 40 + 40 × 20 = 840 nodes.

## Podcast feed names and artwork

A listen's feed name and artwork come from its feed when the listen arrives. If the feed can't be fetched or has no title, each comes from the most recent listen to the same feed that has one.

To fill in the listens still without a name, run this with WP-CLI. It returns the IDs it filled in and the IDs it couldn't. `bdt_fill_in_feed_details(1)` stops after the most recent one.

```
wp eval 'echo wp_json_encode(bdt_fill_in_feed_details()), PHP_EOL;'
```

## Private podcast feeds

A listen is private when its feed is listed under Settings > Reading > Private podcast feeds, or when its feed URL or title looks like a subscriber's own (`bdt_is_private_podcast` has the rules). GraphQL's `isPrivate` and REST's `is_private` say so. GraphQL gives everyone a private listen's feed name and none of its links. So does REST, except to users who can edit the listen, who get what's stored.

## Held weigh-ins

A weigh-in created over REST is held as a draft when its weight or body fat is far from the median of the most recent published weigh-ins, and the site's admin gets an email with a link to publish or delete it. The limits are the constants in `lib/held-weighins.php`. Until there are enough published weigh-ins to compare with, none is held.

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

## Mutation tests

```
bin/write-mutants.mjs <mutants-dir> < replacements.txt
bin/mutate-docker.sh <mutants-dir>
bin/mutate-docker.sh <mutants-dir> --filter Weighin
```

Each file in `<mutants-dir>` is a patch holding one mutant, with paths from this folder. `write-mutants.mjs` makes them from a list of replacements:

```
lib/register-weighins.php
<<<<
            if ($date) {
====
            if (!$date) {
>>>>
```

Each replacement makes one mutant. The text above `====` must be in the file exactly once. Leaving nothing below `====` deletes it. A replacement without a file name uses the one before it.

`mutate-docker.sh` runs the tests without a mutant first, and stops if they fail or none run. It then prints `killed`, `survived` or `invalid` for each mutant. An invalid one doesn't apply, isn't valid PHP, or ends the tests early.

It works on a copy taken at the start, so you can keep editing while it runs. Everything runs in one set of containers, with the same versions as `bin/test-docker.sh`, and they're removed when it exits.
