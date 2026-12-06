# Changelog

## 1.0.0 (2026-12-06)


### Features

* add conversation topic to bookings ([#6](https://github.com/coffeeplanter/ai-for-developers-project-387/issues/6), [#7](https://github.com/coffeeplanter/ai-for-developers-project-387/issues/7)) ([03f8c1a](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/03f8c1a7543a95369a0d9d419c8559a6935f4bb8))
* тема разговора при бронировании и в списке записей ([#6](https://github.com/coffeeplanter/ai-for-developers-project-387/issues/6), [#7](https://github.com/coffeeplanter/ai-for-developers-project-387/issues/7)) ([0806756](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/080675665978b751c474818e049f37e02da037fe))


### Bug Fixes

* cap topic input length ([394223e](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/394223e38cbd4ed6f1e5fd9eecaa65131aa4d092))
* count budget artifacts via jq stream and report infra failures ([44fbf5c](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/44fbf5ca6e1a6786b53a4d305ee788fde4f91535))
* evaluate opencode job condition when budget skipped ([5ac3aa7](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/5ac3aa70d33894d561669f979dcc40faae5f63e6))
* report PR comments require pull-requests write ([af8e318](https://github.com/coffeeplanter/ai-for-developers-project-387/commit/af8e318545a541c8ee968ed607586f88a7fce570))

## [1.1.0](https://github.com/coffeeplanter/ai-for-developers-project-386/compare/v1.0.0...v1.1.0) (2026-12-06)


### Features

* serve the built client from the server ([#20](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/20)) ([fa3c94f](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/fa3c94f75fe46be5faf2062789a42b3c06a1b5b2))

## 1.0.0 (2026-12-06)


### Features

* accept only grid slot starts when booking ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([c7f4151](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/c7f4151f681fae831dfee591d7c6b30b23adcab5))
* add availabilities endpoint to the api contract ([#13](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/13)) ([2a51a30](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/2a51a30a8003c2aa1e58f77c8016070d3c2d7546))
* add booking creation to the api contract ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([13e5ccb](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/13e5ccb35005857f117edc5d137c0c1f103adafc))
* add event type creation to the api contract ([#12](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/12)) ([e2609e0](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/e2609e0a7536fe3bba02607583aecdbfddba8c4a))
* add home page with booking stub ([a464bf3](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/a464bf349273451d6ba90c984ef97a7b00bba9d5))
* add owner page with event type creation form ([#12](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/12)) ([ba6dce4](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/ba6dce4d4cae8e57c6e30bc67890706f9800026a))
* add the booking list to the api contract ([#17](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/17)) ([9aa8a31](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/9aa8a316f717ecc6f512c085e773bfc2c902d783))
* complete guest booking flow on the booking page ([#15](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/15)) ([5082149](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/508214988a015b5616be9bb7ffc15a1163936cc9))
* compute available slots over the booking window ([#13](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/13)) ([83795db](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/83795db8cb9e5fb17df871808267348087d09dbe))
* create a booking via POST /api/bookings ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([046a75c](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/046a75c9ee38f52704f8a2ac6dbb80e5d3c7cd68))
* create event types via POST /api/event-types ([#12](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/12)) ([c23d575](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/c23d575a84afebb6891d991f298a822ba97a3253))
* generate openapi and client sdk from typespec contract ([#11](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/11)) ([d02864b](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/d02864b6b193e649bd4435b7f9803310643bfb3e))
* list bookings via GET /api/bookings ([#17](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/17)) ([7d1f341](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/7d1f341e82f061c6cb2895448abf0aa015fa9035))
* reject overlapping bookings without a race window ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([94e06ef](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/94e06efb874102cce3ed3592b88550caa90e576b))
* scaffold application skeleton ([6e27712](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/6e27712028e5540e0454cd9e4332414d3a47d10f))
* serve event types list from in-memory store ([#11](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/11)) ([92ee85c](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/92ee85c255f7db5a1a0954ae5d032108f981e814))
* show event types on booking page ([#11](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/11)) ([b29408c](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/b29408c10628633b8a2abf582a6d775aadae77d6))
* show the slots calendar on the booking page ([#13](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/13)) ([343e227](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/343e227f0be078a7307fc7120754be664d3b624d))
* show upcoming bookings on the owner page ([#17](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/17)) ([e96c77b](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/e96c77b3fa346e4a40074db1473c0b69e0116edd))
* validate the booking guest name ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([4e9bcc7](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/4e9bcc71659da9a18401558cdafa04bdd3935472))
* validate the booking start format ([#14](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/14)) ([1bb47d4](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/1bb47d4e3bd5855649607256004365a1f3916172))


### Bug Fixes

* ignore unknown event-type fields and surface list errors ([#10](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/10)) ([b9b0a37](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/b9b0a3711cdaaf04562160e4cd8df3082a7039dd))
* make home page CTA button larger ([83ff418](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/83ff418372794270cbfe2df8724a9ecd4b8c648e))
* run e2e happy path from clean state ([#10](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/10)) ([7f2b72f](https://github.com/coffeeplanter/ai-for-developers-project-386/commit/7f2b72ffb2b6e3383147e3f07fb8e9c12309fcde))
