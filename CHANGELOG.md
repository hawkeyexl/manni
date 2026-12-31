# Changelog

`manni` continues the history of `docmeta`, which it was published as up to
4.13.1. Entries below that version are docmeta releases; the repository
history is the same one.

# [4.36.0](https://github.com/hawkeyexl/manni/compare/v4.35.3...v4.36.0) (2026-12-31)


### Features

* **cite:** cite a page in another system as a source ([#341](https://github.com/hawkeyexl/manni/issues/341)) ([be1dd28](https://github.com/hawkeyexl/manni/commit/be1dd280210ff2b16661a390cbe0683968996eef))
* **cite:** cite claims in Confluence pages ([#339](https://github.com/hawkeyexl/manni/issues/339)) ([982ef84](https://github.com/hawkeyexl/manni/commit/982ef84c1000e9faf7bb8cd6a12747ee40050762))
* **cite:** cite claims in Word files, and encrypt a claim's hash on request ([#334](https://github.com/hawkeyexl/manni/issues/334)) ([e0b5e14](https://github.com/hawkeyexl/manni/commit/e0b5e148cc8618372e1b5cbed9d47f3bf217140f))
* **cite:** read any other format or system through a command ([#340](https://github.com/hawkeyexl/manni/issues/340)) ([98ccb05](https://github.com/hawkeyexl/manni/commit/98ccb052794a89caca910983a8832a9f6bd6396b))
* **cite:** read Notion pages without a script ([#342](https://github.com/hawkeyexl/manni/issues/342)) ([895c03e](https://github.com/hawkeyexl/manni/commit/895c03ee6834c4210e37eb1fed5265115763ad9b))

## [4.35.3](https://github.com/hawkeyexl/manni/compare/v4.35.2...v4.35.3) (2026-12-31)


### Bug Fixes

* **meta:** keep a page's lines in place when its first frontmatter is added ([#338](https://github.com/hawkeyexl/manni/issues/338)) ([d126ab2](https://github.com/hawkeyexl/manni/commit/d126ab2bf22c14950545fc9a8cbf1ec7687b0890))

## [4.35.2](https://github.com/hawkeyexl/manni/compare/v4.35.1...v4.35.2) (2026-12-31)


### Bug Fixes

* **cite:** record where a claim lands on a page with no frontmatter ([#333](https://github.com/hawkeyexl/manni/issues/333)) ([eba4c9b](https://github.com/hawkeyexl/manni/commit/eba4c9bca25a858b6d6abe0225dc6e7af1caf136))

## [4.35.1](https://github.com/hawkeyexl/manni/compare/v4.35.0...v4.35.1) (2026-12-28)


### Bug Fixes

* **term:** read TBX entries in linear time ([#313](https://github.com/hawkeyexl/manni/issues/313)) ([946e0c2](https://github.com/hawkeyexl/manni/commit/946e0c26032e770662691d8b788bc730b98e8c19))

# [4.35.0](https://github.com/hawkeyexl/manni/compare/v4.34.0...v4.35.0) (2026-12-12)


### Features

* **test:** pass Doc Detective's own options through, and shard the docs-as-tests job ([#317](https://github.com/hawkeyexl/manni/issues/317)) ([bf7098f](https://github.com/hawkeyexl/manni/commit/bf7098f596a20ab7b54e154aa117dc3b7e19b4dd))

# [4.34.0](https://github.com/hawkeyexl/manni/compare/v4.33.0...v4.34.0) (2026-12-11)


### Features

* **term:** write Vale rules from the whole term entry ([#314](https://github.com/hawkeyexl/manni/issues/314)) ([69d5a1b](https://github.com/hawkeyexl/manni/commit/69d5a1ba7fba21d27b2f67bfdf37dea650412e15))

# [4.33.0](https://github.com/hawkeyexl/manni/compare/v4.32.0...v4.33.0) (2026-12-08)


### Features

* **term:** sort term write output by label ([#310](https://github.com/hawkeyexl/manni/issues/310)) ([276b340](https://github.com/hawkeyexl/manni/commit/276b34005b90b6fe42135a131e4d40632701c9f6)), closes [#309](https://github.com/hawkeyexl/manni/issues/309)

# [4.32.0](https://github.com/hawkeyexl/manni/compare/v4.31.0...v4.32.0) (2026-12-04)


### Features

* **vector:** build and query embeddings without a graph, with a top-level baseIri ([#291](https://github.com/hawkeyexl/manni/issues/291)) ([f669b5c](https://github.com/hawkeyexl/manni/commit/f669b5ccf1a8740d9a11baf709e1d7c6c127e166))

# [4.31.0](https://github.com/hawkeyexl/manni/compare/v4.30.0...v4.31.0) (2026-11-26)


### Features

* **lint:** resolve includes before assessing prose ([#302](https://github.com/hawkeyexl/manni/issues/302)) ([8e78f71](https://github.com/hawkeyexl/manni/commit/8e78f71d526391c0e653180d9fcf2dfb64b91379))

# [4.30.0](https://github.com/hawkeyexl/manni/compare/v4.29.0...v4.30.0) (2026-11-26)


### Features

* **a11y:** disable axe rules from config or --disable-rules ([#301](https://github.com/hawkeyexl/manni/issues/301)) ([00f0945](https://github.com/hawkeyexl/manni/commit/00f09450e60c3ce8f7f857c6bd604bd080e195f2))

# [4.29.0](https://github.com/hawkeyexl/manni/compare/v4.28.0...v4.29.0) (2026-11-26)


### Features

* **docevals:** grade lint templates' evals on the pages they route ([#299](https://github.com/hawkeyexl/manni/issues/299)) ([5dcd8bd](https://github.com/hawkeyexl/manni/commit/5dcd8bd3af795a01356ac6ccd1d6575ae327f43f))

# [4.28.0](https://github.com/hawkeyexl/manni/compare/v4.27.2...v4.28.0) (2026-11-02)


### Features

* **cite:** add adopts a marker written ahead of its entry ([#276](https://github.com/hawkeyexl/manni/issues/276)) ([debc3de](https://github.com/hawkeyexl/manni/commit/debc3dea5aaf60801ff49aecaac43d26630fbb65))

## [4.27.2](https://github.com/hawkeyexl/manni/compare/v4.27.1...v4.27.2) (2026-10-28)


### Bug Fixes

* **term:** fill follows .htm, .markdown and .asciidoc pages ([#263](https://github.com/hawkeyexl/manni/issues/263)) ([34b1b7a](https://github.com/hawkeyexl/manni/commit/34b1b7a9c3ccdb1c30c50e46c4da26fe67520e05))

## [4.27.1](https://github.com/hawkeyexl/manni/compare/v4.27.0...v4.27.1) (2026-10-28)


### Bug Fixes

* **meta:** read colon prose as text in every native format ([#262](https://github.com/hawkeyexl/manni/issues/262)) ([4a5e569](https://github.com/hawkeyexl/manni/commit/4a5e5697635999d1fea28c8f9d9eb502c3c0e138))

# [4.27.0](https://github.com/hawkeyexl/manni/compare/v4.26.2...v4.27.0) (2026-10-28)


### Features

* **docevals:** read every format meta reads ([#260](https://github.com/hawkeyexl/manni/issues/260)) ([d0a978f](https://github.com/hawkeyexl/manni/commit/d0a978f906142f29b4dde031cd5c30d1587c5a0f))
* read and write MadCap Flare topics and snippets ([#257](https://github.com/hawkeyexl/manni/issues/257)) ([2b9e662](https://github.com/hawkeyexl/manni/commit/2b9e6622836a194bf54d6749e1a3742e2b95b05c))
* read Flare glossaries and meta tag sets ([#259](https://github.com/hawkeyexl/manni/issues/259)) ([274968e](https://github.com/hawkeyexl/manni/commit/274968ec19cc4c7aeda7ea06c63bb834b5e8e6c5))
* read Flare topics as their target builds them ([#258](https://github.com/hawkeyexl/manni/issues/258)) ([b60199d](https://github.com/hawkeyexl/manni/commit/b60199d5502c05d76f69b965b6b382ca927c44ba))
* **site:** build and preview a Flare project ([#261](https://github.com/hawkeyexl/manni/issues/261)) ([12225b6](https://github.com/hawkeyexl/manni/commit/12225b68a574580436cf0e8e1e7e12d1bf9bf722))

## [4.26.2](https://github.com/hawkeyexl/manni/compare/v4.26.1...v4.26.2) (2026-10-28)


### Bug Fixes

* **family:** skip docevals where no collection member is a page it reads ([#255](https://github.com/hawkeyexl/manni/issues/255)) ([801dbe7](https://github.com/hawkeyexl/manni/commit/801dbe750fcc54efeaf9c9091571665fd1d54eb1))

## [4.26.1](https://github.com/hawkeyexl/manni/compare/v4.26.0...v4.26.1) (2026-10-25)


### Bug Fixes

* **graph:** retain links from documents to specialty nodes ([#253](https://github.com/hawkeyexl/manni/issues/253)) ([aa67c8b](https://github.com/hawkeyexl/manni/commit/aa67c8be0ff02a66ec439279cb4448586bf87be6))

# [4.26.0](https://github.com/hawkeyexl/manni/compare/v4.25.0...v4.26.0) (2026-10-25)


### Features

* **docs:** add mobile-friendly D3 graph explorer ([#252](https://github.com/hawkeyexl/manni/issues/252)) ([d68c336](https://github.com/hawkeyexl/manni/commit/d68c336e517fdecac47385233286fcfe5923016b))

# [4.25.0](https://github.com/hawkeyexl/manni/compare/v4.24.0...v4.25.0) (2026-10-24)


### Features

* **strategy:** borrowed records resolve references and report nothing (0112) ([#249](https://github.com/hawkeyexl/manni/issues/249)) ([f3aa0c5](https://github.com/hawkeyexl/manni/commit/f3aa0c54045b9eacfc21af097f4c6aafc95f23eb)), closes [#242](https://github.com/hawkeyexl/manni/issues/242)

# [4.24.0](https://github.com/hawkeyexl/manni/compare/v4.23.0...v4.24.0) (2026-10-24)


### Features

* **cite:** a claim can be a metadata value (0108) ([#242](https://github.com/hawkeyexl/manni/issues/242)) ([e938831](https://github.com/hawkeyexl/manni/commit/e9388316c721185044c2c16f35a31b957c3e1d41)), closes [#244](https://github.com/hawkeyexl/manni/issues/244)
* **docevals:** an eval can ask the judge to read a page as its personas (0111) ([#244](https://github.com/hawkeyexl/manni/issues/244)) ([e0a0233](https://github.com/hawkeyexl/manni/commit/e0a0233ee7dca26e7bb6511a7e0c16338de274c0))

# [4.23.0](https://github.com/hawkeyexl/manni/compare/v4.22.0...v4.23.0) (2026-10-24)


### Features

* **cite:** a citation finding names the readers of its page (0105) ([#240](https://github.com/hawkeyexl/manni/issues/240)) ([9bae0b6](https://github.com/hawkeyexl/manni/commit/9bae0b61238cacda61d680ec39caf453fc235e1e)), closes [#243](https://github.com/hawkeyexl/manni/issues/243)
* **family:** manni check ranks findings by the readers they reach (0109) ([#243](https://github.com/hawkeyexl/manni/issues/243)) ([1edcb14](https://github.com/hawkeyexl/manni/commit/1edcb14c93a0d0f8db5863c67e686c32735d80d9))

# [4.22.0](https://github.com/hawkeyexl/manni/compare/v4.21.0...v4.22.0) (2026-10-24)


### Features

* **graph:** author-facing content in the graph, on by default (0110) ([#247](https://github.com/hawkeyexl/manni/issues/247)) ([c28c88d](https://github.com/hawkeyexl/manni/commit/c28c88d7663fbe618df0168d88e43b8812c20bab))
* **plugin:** a page read names the records the page names (0107) ([#241](https://github.com/hawkeyexl/manni/issues/241)) ([d514081](https://github.com/hawkeyexl/manni/commit/d51408180e3a84fe04f2ce51a202377b0a0b70fd)), closes [#247](https://github.com/hawkeyexl/manni/issues/247)
* **test:** synthetic users attempt tasks in the docs (0104) ([#246](https://github.com/hawkeyexl/manni/issues/246)) ([73f8f17](https://github.com/hawkeyexl/manni/commit/73f8f170de06d857ce0f2ca48780cb48bbc841a1)), closes [#238](https://github.com/hawkeyexl/manni/issues/238)

# [4.21.0](https://github.com/hawkeyexl/manni/compare/v4.20.1...v4.21.0) (2026-10-24)


### Features

* **plugin:** the tracevals hooks run only for a user who turns them on (0113) ([#248](https://github.com/hawkeyexl/manni/issues/248)) ([048725a](https://github.com/hawkeyexl/manni/commit/048725a4e2244369ae829951826000453ec65311))
* **strategy:** a journey's steps name the pages that carry it (0106) ([#239](https://github.com/hawkeyexl/manni/issues/239)) ([909b6f4](https://github.com/hawkeyexl/manni/commit/909b6f4a1ce153d0eb9e407f27dec0b535f798f3))

## [4.20.1](https://github.com/hawkeyexl/manni/compare/v4.20.0...v4.20.1) (2026-10-24)


### Bug Fixes

* **plugin:** run a worktree's own manni, not the main checkout's ([#245](https://github.com/hawkeyexl/manni/issues/245)) ([1e20b79](https://github.com/hawkeyexl/manni/commit/1e20b79fa48d2d3952008fbb2f7cfc44d6e6f9d9))

# [4.20.0](https://github.com/hawkeyexl/manni/compare/v4.19.0...v4.20.0) (2026-10-23)


### Features

* **strategy:** audiences, personas and journeys as records, checked by manni strategy ([#232](https://github.com/hawkeyexl/manni/issues/232)) ([544bb2a](https://github.com/hawkeyexl/manni/commit/544bb2afeed952d29440ecbcf3628ee4d33eee54))

# [4.19.0](https://github.com/hawkeyexl/manni/compare/v4.18.1...v4.19.0) (2026-10-23)


### Features

* **plugin:** serve the docs graph and hand the agent each page's metadata (0103) ([#235](https://github.com/hawkeyexl/manni/issues/235)) ([0d3d8a7](https://github.com/hawkeyexl/manni/commit/0d3d8a74bd17fce503520bb2313a412ca60aeeca))

## [4.18.1](https://github.com/hawkeyexl/manni/compare/v4.18.0...v4.18.1) (2026-10-23)


### Bug Fixes

* **cite:** one block rule for markers and statements, fences, AsciiDoc blocks and the DITA carrier ([#236](https://github.com/hawkeyexl/manni/issues/236)) ([8bc91cb](https://github.com/hawkeyexl/manni/commit/8bc91cbb324501b261d13991c52a479685e0a686))

# [4.18.0](https://github.com/hawkeyexl/manni/compare/v4.17.1...v4.18.0) (2026-10-22)


### Features

* **cite:** cite sources from more than one checkout with cite.repos (0100) ([#231](https://github.com/hawkeyexl/manni/issues/231)) ([ddba725](https://github.com/hawkeyexl/manni/commit/ddba7252337859626421b6060ae8952f93f61653))

## [4.17.1](https://github.com/hawkeyexl/manni/compare/v4.17.0...v4.17.1) (2026-10-22)


### Bug Fixes

* **meta:** a statement's pin ignores every statement inside its lines (0101) ([#233](https://github.com/hawkeyexl/manni/issues/233)) ([c5e6491](https://github.com/hawkeyexl/manni/commit/c5e6491b5acbbc90621ada5b33239eb054b7453f))

# [4.17.0](https://github.com/hawkeyexl/manni/compare/v4.16.0...v4.17.0) (2026-10-22)


### Features

* **graph:** export chunks, each passage with its provenance record (0090) ([#224](https://github.com/hawkeyexl/manni/issues/224)) ([0d820b1](https://github.com/hawkeyexl/manni/commit/0d820b1d84abfce2a260cafda7df4226c73c4644)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)
* **graph:** graph publish, the cited row and llms.txt (0090) ([#227](https://github.com/hawkeyexl/manni/issues/227)) ([2027322](https://github.com/hawkeyexl/manni/commit/20273228572da96c30b807edb06b6c3d9f750e77)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)
* **graph:** graph serve answers lookup, retrieve, traverse and impact over MCP (0090) ([#226](https://github.com/hawkeyexl/manni/issues/226)) ([3ade689](https://github.com/hawkeyexl/manni/commit/3ade6890016fab0ac4e4b432510ca63df900991b)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)
* **graph:** lookup, retrieve and createRetriever serve passages with their proof (0090) ([#225](https://github.com/hawkeyexl/manni/issues/225)) ([599d8d5](https://github.com/hawkeyexl/manni/commit/599d8d5baa7049dd502ca3d66f7cba8b66b9955f)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)
* **meta:** inline metadata statements pinned to the blocks they describe (0099) ([#223](https://github.com/hawkeyexl/manni/issues/223)) ([db834cd](https://github.com/hawkeyexl/manni/commit/db834cdfdee0b31eaa81bf0c2a69801ec866624d)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)
* **meta:** verification metadata, and a guide for tools that write it (0098) ([#222](https://github.com/hawkeyexl/manni/issues/222)) ([cb74827](https://github.com/hawkeyexl/manni/commit/cb74827009894c38f8646504ae9eb4a2745761a9))
* **site:** site annotate joins each pin to its built block, as data (0095) ([#229](https://github.com/hawkeyexl/manni/issues/229)) ([6a890ff](https://github.com/hawkeyexl/manni/commit/6a890ff3738bec93fb412faf0977e22c6eccc7b4)), closes [#222](https://github.com/hawkeyexl/manni/issues/222)

# [4.16.0](https://github.com/hawkeyexl/manni/compare/v4.15.0...v4.16.0) (2026-10-22)


### Features

* **action:** run any manni command from the GitHub Action, check by default ([#219](https://github.com/hawkeyexl/manni/issues/219)) ([e11739b](https://github.com/hawkeyexl/manni/commit/e11739b7674773faf7d661b20556e580e5ca1b1f))

# [4.15.0](https://github.com/hawkeyexl/manni/compare/v4.14.0...v4.15.0) (2026-10-21)


### Bug Fixes

* **cite:** a pin's source end survives squash merges (0097) ([#220](https://github.com/hawkeyexl/manni/issues/220)) ([b9712a2](https://github.com/hawkeyexl/manni/commit/b9712a2920c49c2b7e247108d80b629a4dc6ef9b)), closes [#221](https://github.com/hawkeyexl/manni/issues/221)
* **docevals:** report missing judge examples as a notice, not a warning ([#218](https://github.com/hawkeyexl/manni/issues/218)) ([ac7876a](https://github.com/hawkeyexl/manni/commit/ac7876a94856ffb643feb94bee18c15fab86d95e))


### Features

* **cite:** manni cite history, how long each pin stood stale (0092) ([#221](https://github.com/hawkeyexl/manni/issues/221)) ([37e4699](https://github.com/hawkeyexl/manni/commit/37e469983251cfdc5d44759c166a4b415191a46f)), closes [#220](https://github.com/hawkeyexl/manni/issues/220)

# [4.14.0](https://github.com/hawkeyexl/manni/compare/v4.13.0...v4.14.0) (2026-10-20)


### Features

* findings say what to do, across the family (0089) ([#206](https://github.com/hawkeyexl/manni/issues/206)) ([99ba4b5](https://github.com/hawkeyexl/manni/commit/99ba4b5a814756e6128e04857976d798ac6e3560)), closes [#207](https://github.com/hawkeyexl/manni/issues/207) [#208](https://github.com/hawkeyexl/manni/issues/208) [#209](https://github.com/hawkeyexl/manni/issues/209)

# [4.13.0](https://github.com/hawkeyexl/manni/compare/v4.12.4...v4.13.0) (2026-10-20)


### Features

* **lint:** show authors what a template asks for, and report misplaced sections ([#205](https://github.com/hawkeyexl/manni/issues/205)) ([6bb777e](https://github.com/hawkeyexl/manni/commit/6bb777e8b0815174c6914dc7c29e0308bf3d9674)), closes [#202](https://github.com/hawkeyexl/manni/issues/202)

## [4.12.4](https://github.com/hawkeyexl/manni/compare/v4.12.3...v4.12.4) (2026-10-19)


### Bug Fixes

* **lint:** let a TGDP reference page end with See also without Commands ([#204](https://github.com/hawkeyexl/manni/issues/204)) ([ed878fc](https://github.com/hawkeyexl/manni/commit/ed878fcb43c48672d1fa6e21c511a8bb2b3ad1de)), closes [#203](https://github.com/hawkeyexl/manni/issues/203)

## [4.12.3](https://github.com/hawkeyexl/manni/compare/v4.12.2...v4.12.3) (2026-10-19)


### Bug Fixes

* **a11y:** stop waiting on a page close that Chrome can lose ([#201](https://github.com/hawkeyexl/manni/issues/201)) ([c87d5ca](https://github.com/hawkeyexl/manni/commit/c87d5ca0745927b7e094c8b3d4cbef6f1ac62e4c))

## [4.12.2](https://github.com/hawkeyexl/manni/compare/v4.12.1...v4.12.2) (2026-10-19)


### Bug Fixes

* **cite:** match a page to a keyless manifest that keeps none of its citations ([#199](https://github.com/hawkeyexl/manni/issues/199)) ([c4c8820](https://github.com/hawkeyexl/manni/commit/c4c8820ad03b39bd78625127e699a02af7e46588)), closes [#198](https://github.com/hawkeyexl/manni/issues/198)

## [4.12.1](https://github.com/hawkeyexl/manni/compare/v4.12.0...v4.12.1) (2026-10-19)


### Bug Fixes

* **graph:** keep a page's own YAML style when graph fill writes it ([#196](https://github.com/hawkeyexl/manni/issues/196)) ([60dd903](https://github.com/hawkeyexl/manni/commit/60dd9036eb11107fcd9d52d371e216ff349df24f))

# [4.12.0](https://github.com/hawkeyexl/manni/compare/v4.11.0...v4.12.0) (2026-10-19)


### Features

* one concept scheme, term fill, SKOS and golden-set questions (0086, 0087) ([#183](https://github.com/hawkeyexl/manni/issues/183)) ([5f05739](https://github.com/hawkeyexl/manni/commit/5f05739873cc71822eb1e6650ac3ccc937c05d55))

# [4.11.0](https://github.com/hawkeyexl/manni/compare/v4.10.0...v4.11.0) (2026-10-18)


### Features

* **test:** manni test run, which runs Doc Detective and reports in the family contract ([#160](https://github.com/hawkeyexl/manni/issues/160)) ([1f74e68](https://github.com/hawkeyexl/manni/commit/1f74e683fc25a937666751b9d8887f49afa0ce97))

# [4.10.0](https://github.com/hawkeyexl/manni/compare/v4.9.0...v4.10.0) (2026-10-18)


### Features

* **site:** add manni site start, build and preview ([#161](https://github.com/hawkeyexl/manni/issues/161)) ([ee1c69e](https://github.com/hawkeyexl/manni/commit/ee1c69e814744fd77107656e6ccfd1bd21ff0443))

# [4.9.0](https://github.com/hawkeyexl/manni/compare/v4.8.1...v4.9.0) (2026-10-18)


### Features

* **term:** read and write TBX losslessly, with multilingual terms (0084) ([#180](https://github.com/hawkeyexl/manni/issues/180)) ([df75e58](https://github.com/hawkeyexl/manni/commit/df75e58da9c2ffb383db63ef9e4f7aeb6c30d0ad))

## [4.8.1](https://github.com/hawkeyexl/manni/compare/v4.8.0...v4.8.1) (2026-10-11)


### Bug Fixes

* **tracevals:** show the per-turn judge the whole session, and record runtime-evals hill-climb 2 ([#177](https://github.com/hawkeyexl/manni/issues/177)) ([1363156](https://github.com/hawkeyexl/manni/commit/1363156f008002adffde360209908bdf3dcd61d9))

# [4.8.0](https://github.com/hawkeyexl/manni/compare/v4.7.0...v4.8.0) (2026-10-11)


### Features

* **tracevals:** rename the tracevals.conformance section to tracevals.runtime ([#176](https://github.com/hawkeyexl/manni/issues/176)) ([905a4eb](https://github.com/hawkeyexl/manni/commit/905a4ebcc7c057fca9d377d659971ba1c52087df))

# [4.7.0](https://github.com/hawkeyexl/manni/compare/v4.6.0...v4.7.0) (2026-10-07)


### Features

* **tracevals:** read the system prompt the session ran under (0081) ([#171](https://github.com/hawkeyexl/manni/issues/171)) ([58d7c97](https://github.com/hawkeyexl/manni/commit/58d7c97b4a22ae5df932de5200bcff53da2a446a))

# [4.6.0](https://github.com/hawkeyexl/manni/compare/v4.5.0...v4.6.0) (2026-10-07)


### Features

* **tracevals:** check each turn against the rules it read, and hold a session to what it was asked (0079, 0080) ([#163](https://github.com/hawkeyexl/manni/issues/163)) ([cd72f3a](https://github.com/hawkeyexl/manni/commit/cd72f3aabe74d9c450a9c34f12de8f1aef407391)), closes [#169](https://github.com/hawkeyexl/manni/issues/169)

# [4.5.0](https://github.com/hawkeyexl/manni/compare/v4.4.1...v4.5.0) (2026-10-06)


### Features

* **graph:** read html, xml, asciidoc and restructuredtext ([#158](https://github.com/hawkeyexl/manni/issues/158)) ([0a24836](https://github.com/hawkeyexl/manni/commit/0a2483616fe8f79ac5f7ab88244a74e8c4e34759)), closes [#element](https://github.com/hawkeyexl/manni/issues/element)

## [4.4.1](https://github.com/hawkeyexl/manni/compare/v4.4.0...v4.4.1) (2026-10-06)


### Bug Fixes

* **plugin:** run the project's own manni, and fetch it where it is set up but missing ([#168](https://github.com/hawkeyexl/manni/issues/168)) ([ed2925d](https://github.com/hawkeyexl/manni/commit/ed2925dc7c4ddfe0f17c3deabe75b50b24e777e4))

# [4.4.0](https://github.com/hawkeyexl/manni/compare/v4.3.1...v4.4.0) (2026-10-06)


### Features

* manni check, manni status and the manni Claude Code plugin ([#162](https://github.com/hawkeyexl/manni/issues/162)) ([0589010](https://github.com/hawkeyexl/manni/commit/0589010cca6fee14110a88dcf0c7e2c60fd0377e))

## [4.3.1](https://github.com/hawkeyexl/manni/compare/v4.3.0...v4.3.1) (2026-10-05)


### Bug Fixes

* **a11y:** give each page its own browser page so a late redirect cannot abort the next load ([#159](https://github.com/hawkeyexl/manni/issues/159)) ([a47a744](https://github.com/hawkeyexl/manni/commit/a47a74489105e77a82f35af1613faddc7a0670d9)), closes [#160](https://github.com/hawkeyexl/manni/issues/160)

# [4.3.0](https://github.com/hawkeyexl/manni/compare/v4.2.0...v4.3.0) (2026-10-05)


### Features

* **tracevals:** fold moose-tracevals in as `manni tracevals` ([#12](https://github.com/hawkeyexl/manni/issues/12)) ([922dea4](https://github.com/hawkeyexl/manni/commit/922dea44962f188cfa8119a67aa5c744ce824710))

# [4.2.0](https://github.com/hawkeyexl/manni/compare/v4.1.0...v4.2.0) (2026-10-04)


### Bug Fixes

* **a11y:** follow a page that redirects in the browser instead of failing the run ([#157](https://github.com/hawkeyexl/manni/issues/157)) ([80f14fd](https://github.com/hawkeyexl/manni/commit/80f14fda27c0fd002fd9ef92b9ccb35d56fe289c))


### Features

* **graph:** fold moose-kg in as `manni graph` ([#13](https://github.com/hawkeyexl/manni/issues/13)) ([28eb9b0](https://github.com/hawkeyexl/manni/commit/28eb9b0f7e41597b81234a624d5d286ae3880ff5)), closes [#10](https://github.com/hawkeyexl/manni/issues/10) [#s](https://github.com/hawkeyexl/manni/issues/s)

# [4.1.0](https://github.com/hawkeyexl/manni/compare/v4.0.3...v4.1.0) (2026-10-04)


### Features

* **docevals:** fold moose-docevals in as `manni docevals` ([#10](https://github.com/hawkeyexl/manni/issues/10)) ([a589e08](https://github.com/hawkeyexl/manni/commit/a589e08250dee7efaee7ed0f58df01986fad8d1d))

## [4.0.3](https://github.com/hawkeyexl/manni/compare/v4.0.2...v4.0.3) (2026-10-02)


### Bug Fixes

* **meta:** date a merge's body by the parent that held it ([#148](https://github.com/hawkeyexl/manni/issues/148)) ([c30b37e](https://github.com/hawkeyexl/manni/commit/c30b37e5f50c6a92760d0ac5b221fd30aff39f28)), closes [#144](https://github.com/hawkeyexl/manni/issues/144) [#144](https://github.com/hawkeyexl/manni/issues/144)

## [4.0.2](https://github.com/hawkeyexl/manni/compare/v4.0.1...v4.0.2) (2026-10-02)


### Bug Fixes

* **meta:** date derived stamps by the UTC day ([#147](https://github.com/hawkeyexl/manni/issues/147)) ([30495c3](https://github.com/hawkeyexl/manni/commit/30495c382596db3c5116c0b8cf70416f79aa7047))

## [4.0.1](https://github.com/hawkeyexl/manni/compare/v4.0.0...v4.0.1) (2026-10-02)


### Bug Fixes

* **meta:** date a body only a merge produced by that merge ([#144](https://github.com/hawkeyexl/manni/issues/144)) ([c5ce878](https://github.com/hawkeyexl/manni/commit/c5ce87824597da3e13cdbf909de024522dce3b9f)), closes [#11](https://github.com/hawkeyexl/manni/issues/11)

# [4.0.0](https://github.com/hawkeyexl/manni/compare/v3.0.0...v4.0.0) (2026-10-02)


### Features

* **lint:** fold doc-structure-lint in as `manni lint` (0050) ([#11](https://github.com/hawkeyexl/manni/issues/11)) ([9c50f60](https://github.com/hawkeyexl/manni/commit/9c50f60641f3e5d70caafec7ea270a995285dbc9)), closes [#99](https://github.com/hawkeyexl/manni/issues/99) [#102](https://github.com/hawkeyexl/manni/issues/102) [#99](https://github.com/hawkeyexl/manni/issues/99) [#97](https://github.com/hawkeyexl/manni/issues/97) [#129](https://github.com/hawkeyexl/manni/issues/129)


### BREAKING CHANGES

* **lint:** the template format is replaced. manni lint has not shipped,
so no published template exists to migrate.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(lint): rules for every kind a page is made of

v1 could count paragraphs, code blocks and lists. A reference page is defined
by its tables, which is why the shipped tgdp:reference template asserts nothing
about content at all.

Each kind now has a rule, keyed in a template by its plural because the key
carries a count: tables with their header columns in order, admonitions with a
variant, images, block quotes, definition lists, and elements with a tag and
literal attributes. codeBlocks gained language and fenceInfo, lists gained
ordered.

Two container keys replace v1's split spelling. contains is a map of kind to
count, in any order. sequence is the ordered form, keeping the maximal-run
grouping and the bail-on-length-mismatch reasoning v1's sequence had, and its
several finding types collapse into one content_order_error.

Messages say what a reader would say: "Expected at least 1 table, but found 0"
rather than v1's "at least 1 paragraphs". heading_error replaces the const and
pattern pair and gains the one-of and no-heading forms the format now allows.

No parser emits the new kinds yet, so a table rule finds nothing until the
parser chunk. The rules are tested against constructed sections, as they
already were.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(lint): align sections to rules by cost, rather than claiming them in order

The v1 matcher walked the rules left to right with no backtracking, and needed
eight compensating heuristics to do it: a lookahead that asked whether a later
rule could claim a section, a second flag for whether that later rule was
required, a bounded forward scan, a check that enough sections remained before
coercing, and a fast path that had to repeat the lookahead. Each guarded a real
bug, and each is a way of approximating the question the pass never asked: what
pairing of sections to rules has the fewest problems?

The rule list is now compiled to an automaton and aligned against the document
by minimum cost. A match is free, coercing a rule onto a section its heading
rejects costs 1, a missing required occurrence or an unexpected section costs 2.
Ties break toward the rule that names its heading, then toward keeping a
repeating rule's sections adjacent, then toward the earlier rule.

Every v1 behaviour now falls out of those weights or out of the construction,
and the table in the header says which produces which. A wrong heading still
reads "expected X, found Y" rather than a missing section plus an unexpected
one, because coercing costs less than both. A repeating rule still stops at a
heading a later rule names, because taking it would force that rule to go
missing. enoughSectionsRemain is gone: it was counting toward the comparison
the alignment now makes exactly.

The weights and the tie-break order are interface, not implementation. Changing
them changes which findings appear on documents nobody edited, so they are
exported, documented and pinned.

A repeat that is absent reports one missing_group rather than one missing
section per member, and a missing occurrence anchors where the gap is rather
than at line 1.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(lint): the validator describes the page, and says when a rule cannot run

The validator was a stub that wired the matcher to the rules and left three
things open.

A template is a rule, so it describes the page: its heading constrains the
page's own title, its sequence and contains describe what sits before the first
heading, and its sections are the headings under it. A page with no H1 gets an
implicit lead section, which is what heading: false matches.

A rule about a kind the file's format cannot emit is now reported once, as a
warning, and removed before matching. Removing it is the point: left standing,
a rule counting tables in a format with no tables fails the page while the
report says the rule was not checked.

The occurrence default was wrong for the one case that matters. max: 0 is how a
template forbids a kind, and min defaulting to 1 made that unsatisfiable.

Also: a warning never moves the exit code, and the state-cap message now names
the template a reader wrote rather than a placeholder.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(lint): show a warning instead of swallowing it

lint produced its first warning-severity finding this week, and three reporters
were written when every finding was an error.

Pretty returned as soon as a file passed, before it printed anything, so a file
whose only finding was a warning printed a tick and nothing else. It now has a
mark of its own: the file passed, and there is something to read. The summary
names the warning count when there is one, as meta and cite do.

The JSON reporter omitted severity entirely, so a consumer saw success: true
beside a non-empty errors array with no way to tell why. Adding the key is
additive, which is the half of that contract that is safe.

A template fragment is now spelled the same way in every message lint prints,
including the one about a template too large to compile.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(lint): the seven built-ins, rewritten as grammars

Each TGDP template wrapped everything in a title section standing for the
page's H1. A template is the page now, so that wrapper is gone and what sat
under it is the template's own sections.

Two of them stop apologising. Troubleshooting could not repeat a pair of rules
in v1, so it matched either the word Cause or the word Solution anywhere,
losing the order the doctype actually asks for. It now repeats the pair, one
required cause followed by an optional solution, as many times as a symptom
needs. Reference carried no content rules at all because the parser could not
see a table; it asks for one now, and the run stays green with a warning
saying the rule did not run, which is the honest answer until a parser reports
tables.

Nothing in the format cries wolf on its own built-ins any more. Ajv's strict
mode was printing two lines to stderr on every load, and the new ambiguity
warning fired on two adjacent wildcards that differ in how many sections they
take. It now fires only when the two are genuinely indistinguishable, which is
when nothing but their order separates them.

The vendored upstream pages lint clean against every rewritten template, and no
fixture was edited to make that true.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(lint): proposal 0054, the template format as a grammar

The record for the format the last six commits implement. It states the four
defects of the v1 map, the decision list, the alignment's cost table and the
tie-breaks, and the eight stress tests the plan called for, including why an
element is a block rather than a transparency and what a heading inside one
costs.

It also records what the DITA survey found, which is that DITA-OT is the wrong
second structure tool: none of its 162 message codes is about section shape,
and the rules its DTD cannot state are exactly the ones this format states.
Two follow-ups fall out of it, each its own proposal.

Sara's S7 joins the CUJ list, since describing a doctype is now a journey the
tool serves rather than a thing the format half-says.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(proposals): shorten the two index rows Vale failed on

Both new rows in the proposals index ran to 32 words, and 0053's opened with
a colon reveal. The local run covered the proposal files and not the index
they are listed in.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(lint): a headless section reports no heading, not an empty one

`sectionContext` handed content rules `section.title` unchanged, so a section
matched with no heading of its own produced findings with `heading: ""` where
`match.ts` and `validator.ts` both produce `null`. The JSON reporter's shape is
an API: `manni docevals` parses that key rather than validating it, so two
spellings of "no heading" reach it as two different facts.

`loadBuiltin` now applies the same top-level guard `loadTemplateFile` has. A
built-in should never fail it, which is why it belongs here: if one ever does,
the error names the file and what it held instead of surfacing as something
opaque from `dereference`.

A multi-tag element count reads `1 "Note" or "Tip" element` rather than a comma
list, which parsed as two nouns under a singular verb.

Two comments rather than code. The heap's `?? 0` fallbacks are a concession to
`noUncheckedIndexedAccess` and would invert the heap order rather than throw
if one were ever reached, which is worth saying out loud. And `compilePattern`
now records that it checks syntax and nothing else: a template fetched over
HTTP can supply a pattern that backtracks catastrophically, and capping the
input length does not bound that, because the blow-up is exponential in the
length. The boundary that holds is the one 0015 drew for schemas.

Reported by the review bot on #99.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(lint): the CI page shows where a missing section is annotated

The alignment anchors a gap at the end of a document at the end of the file,
not on the parent's heading, so a finding about the bottom of a page no longer
sorts to the top of the report. The page still documented the old position, in
its example annotation, in its verification checklist, and in the embedded test
that runs the command.

The example now shows `line=22` and the page says why: a missing section is
anchored where it would go.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(lint): one spelling of "no heading", and no rule runs unasked

# [3.0.0](https://github.com/hawkeyexl/manni/compare/v2.12.1...v3.0.0) (2026-10-01)


* feat(schemas)!: the manni vocabularies at 1.0.0 with strict overlays (0066, 0067) ([#129](https://github.com/hawkeyexl/manni/issues/129)) ([bf72da9](https://github.com/hawkeyexl/manni/commit/bf72da9029a7ad0f3800a37939ab3c91afa944c1))


### BREAKING CHANGES

* a derive: block without fields now manages the
merge-safe fields its pages' schemas claim; write fields: [] for the
old behaviour. A run with no config requires title and description,
and meta.schemas adds to the default set (meta.defaults: false
restores replacing it).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [2.12.1](https://github.com/hawkeyexl/manni/compare/v2.12.0...v2.12.1) (2026-09-24)


### Bug Fixes

* **cite:** re-record pins whose commit main never took ([#122](https://github.com/hawkeyexl/manni/issues/122)) ([e104d88](https://github.com/hawkeyexl/manni/commit/e104d8893a42fb936959cae6314e775b8f5a88d7)), closes [#120](https://github.com/hawkeyexl/manni/issues/120)

# [2.12.0](https://github.com/hawkeyexl/manni/compare/v2.11.1...v2.12.0) (2026-09-24)


### Features

* **term:** the graph vocabulary (0063) ([#121](https://github.com/hawkeyexl/manni/issues/121)) ([6beca83](https://github.com/hawkeyexl/manni/commit/6beca83bdb036aa11f11830e7e908e75d9ffc012))

## [2.11.1](https://github.com/hawkeyexl/manni/compare/v2.11.0...v2.11.1) (2026-09-24)


### Bug Fixes

* **meta:** a page write changes only the keys it writes ([#120](https://github.com/hawkeyexl/manni/issues/120)) ([61af7d5](https://github.com/hawkeyexl/manni/commit/61af7d5c22359f6848e997d052b9cbf5854b3afe))

# [2.11.0](https://github.com/hawkeyexl/manni/compare/v2.10.2...v2.11.0) (2026-09-24)


### Features

* **meta:** a manifest per page ([#117](https://github.com/hawkeyexl/manni/issues/117)) ([44a071e](https://github.com/hawkeyexl/manni/commit/44a071e287c84efebd1833089263ddf77fb7d6b9))

## [2.10.2](https://github.com/hawkeyexl/manni/compare/v2.10.1...v2.10.2) (2026-09-22)


### Bug Fixes

* **cite:** a commit-sha that supports its own pin ([#116](https://github.com/hawkeyexl/manni/issues/116)) ([f649886](https://github.com/hawkeyexl/manni/commit/f649886e0dcb0bf422859d78210719ea53aaa295))

## [2.10.1](https://github.com/hawkeyexl/manni/compare/v2.10.0...v2.10.1) (2026-09-22)


### Bug Fixes

* **term:** reach the signal branch when Vale is killed ([#115](https://github.com/hawkeyexl/manni/issues/115)) ([c5616b4](https://github.com/hawkeyexl/manni/commit/c5616b418980ae745f864dc5aadd54a028d390f3)), closes [#114](https://github.com/hawkeyexl/manni/issues/114)

# [2.10.0](https://github.com/hawkeyexl/manni/compare/v2.9.0...v2.10.0) (2026-09-22)


### Features

* **cite:** let one marker carry several ids ([#112](https://github.com/hawkeyexl/manni/issues/112)) ([e1b98dd](https://github.com/hawkeyexl/manni/commit/e1b98dd36721566d90d1fb76cbe08cc90e3af7f3)), closes [#111](https://github.com/hawkeyexl/manni/issues/111) [#111](https://github.com/hawkeyexl/manni/issues/111)

# [2.9.0](https://github.com/hawkeyexl/manni/compare/v2.8.5...v2.9.0) (2026-09-22)


### Features

* **cite:** follow a source across files, and re-mint a range that grew ([#111](https://github.com/hawkeyexl/manni/issues/111)) ([892e2a5](https://github.com/hawkeyexl/manni/commit/892e2a58b5c86f3c18e61f76ec5b9871632450bf))

## [2.8.5](https://github.com/hawkeyexl/manni/compare/v2.8.4...v2.8.5) (2026-09-21)


### Bug Fixes

* **cite:** advance a pin's commit when its source moves ([#107](https://github.com/hawkeyexl/manni/issues/107)) ([ab01f4d](https://github.com/hawkeyexl/manni/commit/ab01f4db5441f7c3187d5b7d7e7195cd7bf688a7)), closes [#106](https://github.com/hawkeyexl/manni/issues/106)

## [2.8.4](https://github.com/hawkeyexl/manni/compare/v2.8.3...v2.8.4) (2026-09-21)


### Bug Fixes

* **cite:** re-pin a claim that lives inside a fenced block ([#106](https://github.com/hawkeyexl/manni/issues/106)) ([7a6eb28](https://github.com/hawkeyexl/manni/commit/7a6eb280efa865bbed56a3b498f4361c1fc35dfe)), closes [#96](https://github.com/hawkeyexl/manni/issues/96)


### Performance Improvements

* **meta:** parse each manifest once per run ([#101](https://github.com/hawkeyexl/manni/issues/101)) ([5c95119](https://github.com/hawkeyexl/manni/commit/5c95119bcc24b2bda95a4cfb16d7e9761a9bae3c)), closes [#98](https://github.com/hawkeyexl/manni/issues/98) [#98](https://github.com/hawkeyexl/manni/issues/98)

## [2.8.3](https://github.com/hawkeyexl/manni/compare/v2.8.2...v2.8.3) (2026-09-21)


### Bug Fixes

* **meta:** stop concurrent writes losing filled and derived metadata ([#103](https://github.com/hawkeyexl/manni/issues/103)) ([6ca9252](https://github.com/hawkeyexl/manni/commit/6ca9252ebfd59d8879579a1599d4d3a5d00125c3)), closes [#98](https://github.com/hawkeyexl/manni/issues/98)

## [2.8.2](https://github.com/hawkeyexl/manni/compare/v2.8.1...v2.8.2) (2026-09-21)


### Bug Fixes

* **cite:** stop concurrent writes losing citations ([#98](https://github.com/hawkeyexl/manni/issues/98)) ([29a58ff](https://github.com/hawkeyexl/manni/commit/29a58ff26669edd6bba0b86ca048336eb23004ef))

## [2.8.1](https://github.com/hawkeyexl/manni/compare/v2.8.0...v2.8.1) (2026-09-20)


### Bug Fixes

* **cite:** refuse an accept that would pin text the claim never made ([#96](https://github.com/hawkeyexl/manni/issues/96)) ([7c0197c](https://github.com/hawkeyexl/manni/commit/7c0197cf9fcc1a964aa778b16a0f0a4bf7e64b57))

# [2.8.0](https://github.com/hawkeyexl/manni/compare/v2.7.1...v2.8.0) (2026-09-18)


### Features

* **a11y:** --exclude keeps the crawl out of part of a site ([#91](https://github.com/hawkeyexl/manni/issues/91)) ([cac43a4](https://github.com/hawkeyexl/manni/commit/cac43a4a3190b4eb7d0a110e9c20ca427839104b)), closes [#80](https://github.com/hawkeyexl/manni/issues/80) [#58a6ff](https://github.com/hawkeyexl/manni/issues/58a6ff)

## [2.7.1](https://github.com/hawkeyexl/manni/compare/v2.7.0...v2.7.1) (2026-09-18)


### Bug Fixes

* **cite:** a table row is its own claim, not the whole table ([#90](https://github.com/hawkeyexl/manni/issues/90)) ([489d126](https://github.com/hawkeyexl/manni/commit/489d126d52dd0e04886a4760095a562ca5d89bd9)), closes [#87](https://github.com/hawkeyexl/manni/issues/87)

# [2.7.0](https://github.com/hawkeyexl/manni/compare/v2.6.0...v2.7.0) (2026-09-18)


### Features

* **cite:** gate the docs on cite check, and publish a manni-cite hook ([#76](https://github.com/hawkeyexl/manni/issues/76)) ([71cb32f](https://github.com/hawkeyexl/manni/commit/71cb32fa93970acedfd7e6fc8ce7176ac7ab4ef7)), closes [#60](https://github.com/hawkeyexl/manni/issues/60) [#61](https://github.com/hawkeyexl/manni/issues/61) [#61](https://github.com/hawkeyexl/manni/issues/61) [#60](https://github.com/hawkeyexl/manni/issues/60) [#61](https://github.com/hawkeyexl/manni/issues/61) [#61](https://github.com/hawkeyexl/manni/issues/61)

# [2.6.0](https://github.com/hawkeyexl/manni/compare/v2.5.2...v2.6.0) (2026-09-18)


### Features

* **cite:** read the page's history for a changed claim ([#73](https://github.com/hawkeyexl/manni/issues/73)) ([114208e](https://github.com/hawkeyexl/manni/commit/114208e908bd271f1bc33ee462c0754a15347ab9)), closes [#68](https://github.com/hawkeyexl/manni/issues/68) [#43](https://github.com/hawkeyexl/manni/issues/43) [#68](https://github.com/hawkeyexl/manni/issues/68) [#60](https://github.com/hawkeyexl/manni/issues/60)

## [2.5.2](https://github.com/hawkeyexl/manni/compare/v2.5.1...v2.5.2) (2026-09-18)


### Bug Fixes

* **a11y:** let the CLI turn crawling and the page cap back on ([#85](https://github.com/hawkeyexl/manni/issues/85)) ([6358e7e](https://github.com/hawkeyexl/manni/commit/6358e7e907182bb125ac81ee4dea5e4b71e7cd3b)), closes [#79](https://github.com/hawkeyexl/manni/issues/79)

## [2.5.1](https://github.com/hawkeyexl/manni/compare/v2.5.0...v2.5.1) (2026-09-18)


### Bug Fixes

* **a11y:** stop crediting a sitemap that supplied no pages ([#86](https://github.com/hawkeyexl/manni/issues/86)) ([ba0a661](https://github.com/hawkeyexl/manni/commit/ba0a661874ec608f2a99f5d5bf2d2cbc8ec94040)), closes [#77](https://github.com/hawkeyexl/manni/issues/77)

# [2.5.0](https://github.com/hawkeyexl/manni/compare/v2.4.0...v2.5.0) (2026-09-18)


### Features

* **cite:** re-anchor a misplaced marker ([#68](https://github.com/hawkeyexl/manni/issues/68)) ([c6918af](https://github.com/hawkeyexl/manni/commit/c6918afec1ee9300522abd9e2bb03e6e099f68c4)), closes [#43](https://github.com/hawkeyexl/manni/issues/43) [pre-#43](https://github.com/pre-/issues/43) [#43](https://github.com/hawkeyexl/manni/issues/43)

# [2.4.0](https://github.com/hawkeyexl/manni/compare/v2.3.10...v2.4.0) (2026-09-17)


### Features

* **cite:** manni cite remove ([#71](https://github.com/hawkeyexl/manni/issues/71)) ([e14f4ab](https://github.com/hawkeyexl/manni/commit/e14f4abe8bc08f6c06c407aa30a5dbd516ea4cfd))

## [2.3.10](https://github.com/hawkeyexl/manni/compare/v2.3.9...v2.3.10) (2026-09-17)


### Bug Fixes

* **cite:** refuse a duplicate or empty claim, and name the pinned source line ([#67](https://github.com/hawkeyexl/manni/issues/67)) ([4774b48](https://github.com/hawkeyexl/manni/commit/4774b4894c88117de6cd7bcdfc52568491a6faf3)), closes [#65](https://github.com/hawkeyexl/manni/issues/65) [#61](https://github.com/hawkeyexl/manni/issues/61) [#61](https://github.com/hawkeyexl/manni/issues/61) [#61](https://github.com/hawkeyexl/manni/issues/61)

## [2.3.9](https://github.com/hawkeyexl/manni/compare/v2.3.8...v2.3.9) (2026-09-17)


### Bug Fixes

* **cite:** sarif and junit describe cite rules, not schema keywords ([#60](https://github.com/hawkeyexl/manni/issues/60)) ([f026967](https://github.com/hawkeyexl/manni/commit/f02696717b8553587b1f01fa2e6c4cd59d075b6f))
* **collections:** honour --collection with stdin beside it ([#61](https://github.com/hawkeyexl/manni/issues/61)) ([541b63e](https://github.com/hawkeyexl/manni/commit/541b63e5caae981cc8278f8557a60990633e1d9e))

## [2.3.8](https://github.com/hawkeyexl/manni/compare/v2.3.7...v2.3.8) (2026-09-17)


### Bug Fixes

* **cite:** refuse a marker paragraph over the 5,000-line limit ([#62](https://github.com/hawkeyexl/manni/issues/62)) ([4a4cdb2](https://github.com/hawkeyexl/manni/commit/4a4cdb200b41cc6949b9e39725744475cf6ac9fe))

## [2.3.7](https://github.com/hawkeyexl/manni/compare/v2.3.6...v2.3.7) (2026-09-17)


### Bug Fixes

* **cite:** read the reports in one order ([#65](https://github.com/hawkeyexl/manni/issues/65)) ([3ba88fb](https://github.com/hawkeyexl/manni/commit/3ba88fb5bc65fca47b8ae4ac77094eb4979ea508))

## [2.3.6](https://github.com/hawkeyexl/manni/compare/v2.3.5...v2.3.6) (2026-09-17)


### Bug Fixes

* **shared:** exit quietly when stdout's reader closes early ([#58](https://github.com/hawkeyexl/manni/issues/58)) ([289fcd4](https://github.com/hawkeyexl/manni/commit/289fcd45db96f50f91fedfaaa36378170186d520))

## [2.3.5](https://github.com/hawkeyexl/manni/compare/v2.3.4...v2.3.5) (2026-09-17)


### Bug Fixes

* **cite:** refuse a page whose frontmatter fence never closes ([#56](https://github.com/hawkeyexl/manni/issues/56)) ([04ef174](https://github.com/hawkeyexl/manni/commit/04ef1747dd8eb3e0ac8afd636690641c31081f11))

## [2.3.4](https://github.com/hawkeyexl/manni/compare/v2.3.3...v2.3.4) (2026-09-17)


### Bug Fixes

* **cite:** refuse a missing --root on add ([#49](https://github.com/hawkeyexl/manni/issues/49)) ([9121f1f](https://github.com/hawkeyexl/manni/commit/9121f1fc144dd17faa495aa07446b94326c3d3f4))

## [2.3.3](https://github.com/hawkeyexl/manni/compare/v2.3.2...v2.3.3) (2026-09-17)


### Bug Fixes

* **cite:** enforce the 5,000-line range limit ([#50](https://github.com/hawkeyexl/manni/issues/50)) ([58fef71](https://github.com/hawkeyexl/manni/commit/58fef71afe5d80b53526f3bbee0544c853b5876a))
* **cite:** indent add --marker to the paragraph it anchors ([#52](https://github.com/hawkeyexl/manni/issues/52)) ([93733e4](https://github.com/hawkeyexl/manni/commit/93733e4b697473b06c3223c3067101606c6432e0))

## [2.3.2](https://github.com/hawkeyexl/manni/compare/v2.3.1...v2.3.2) (2026-09-17)


### Bug Fixes

* **term:** compare ids ignoring case, and describe --allow-empty ([#48](https://github.com/hawkeyexl/manni/issues/48)) ([b70661b](https://github.com/hawkeyexl/manni/commit/b70661bcd479b1a4b2cf1af07e894a84d2baa70c))

## [2.3.1](https://github.com/hawkeyexl/manni/compare/v2.3.0...v2.3.1) (2026-09-17)


### Bug Fixes

* **cite:** anchor stacked markers, and place add --marker above its paragraph ([#43](https://github.com/hawkeyexl/manni/issues/43)) ([6f3df3c](https://github.com/hawkeyexl/manni/commit/6f3df3cfc43742bd0a6cd67edfb444253a89267d))

# [2.3.0](https://github.com/hawkeyexl/manni/compare/v2.2.0...v2.3.0) (2026-09-17)


### Features

* **term:** the manni term domain, for terms held in any format ([#40](https://github.com/hawkeyexl/manni/issues/40)) ([a73a7da](https://github.com/hawkeyexl/manni/commit/a73a7daea122b9ad2178187909363166f1ca61d1))

# [2.2.0](https://github.com/hawkeyexl/manni/compare/v2.1.0...v2.2.0) (2026-09-15)


### Features

* **meta:** x-manni-location and manni meta relocate (0047) ([#37](https://github.com/hawkeyexl/manni/issues/37)) ([221970e](https://github.com/hawkeyexl/manni/commit/221970edbe879b72de398bf08b1aa96cfd1d8ecb))

# [2.1.0](https://github.com/hawkeyexl/manni/compare/v2.0.1...v2.1.0) (2026-09-13)


### Features

* **meta:** provenance pins, meta-provenance from fill, and the derive hook (0046) ([#34](https://github.com/hawkeyexl/manni/issues/34)) ([8291827](https://github.com/hawkeyexl/manni/commit/829182775c1941ba9c6863c5caf219b977ff39ab))

## [2.0.1](https://github.com/hawkeyexl/manni/compare/v2.0.0...v2.0.1) (2026-09-13)


### Bug Fixes

* run the newest CLI from the hook and the Action, and keep copied versions current ([#33](https://github.com/hawkeyexl/manni/issues/33)) ([28994e7](https://github.com/hawkeyexl/manni/commit/28994e7e097ebdd80ea310009ac7777baff19e85))

# [2.0.0](https://github.com/hawkeyexl/manni/compare/v1.1.1...v2.0.0) (2026-09-12)


### Features

* citation tracking and a family encryption key (proposals 0044, 0045) ([#17](https://github.com/hawkeyexl/manni/issues/17)) ([fe9d7e8](https://github.com/hawkeyexl/manni/commit/fe9d7e89c078552621d9c5d8aaf71cc58483d4af)), closes [#78](https://github.com/hawkeyexl/manni/issues/78) [#18](https://github.com/hawkeyexl/manni/issues/18) [#19](https://github.com/hawkeyexl/manni/issues/19)


### BREAKING CHANGES

* `cite.paths` and `cite.exclude` are removed. Document
sets are declared once under the top-level `collections:` list.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>

* docs(meta): give the local-model fill steps three minutes

Doc Detective caps a shell step at 60 s. The two `fill --provider
llama-cpp` steps on the CLI reference run a 3B model on a CPU-only
runner, and a cold inference there has crossed that cap on two of five
runs of this branch, with the weights already cached and prefetched.
The step now allows 180 s, which is the inference's cost rather than a
download's.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>

* test: give three spawn-heavy tests a minute on slow runners

A Windows runner tipped three tests past vitest's 5 s default: the
cite --show-diff case that builds a two-commit repo and spawns the CLI,
and two meta cases that export a SQLite database. Each now carries the
60 s allowance the other timed tests in these files already have. The
previous run passed every matrix entry, so this is runner speed, not a
regression.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>

* feat(cite): a global, rotatable salt, and sources obfuscate whenever one is set

A token derived from a path alone is only as private as the path is
guessable, so the salt becomes a first-class setting rather than a flag
to remember. `manni cite salt set` writes `cite.salt` into the config,
generating 32 hex characters when none is given, and refuses to
overwrite one. `manni cite salt rotate` re-keys every obfuscated token
and pin under a new salt, atomically: pages and the salt are written
only when every entry could be re-keyed, and a changed entry is skipped
with the `update --accept` it needs first. A salt that comes from
MANNI_CITE_SALT rotates through the environment: `--to` is required and
the config is never written, so a public docs checkout never carries the
secret. With a salt configured, `add` obfuscates every source it writes;
the `obfuscate` config key is refused with a pointer to `salt set`.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>

* docs(cite): title the caution asides on the CLI reference

Starlight names an untitled aside by its type, so two untitled cautions
on one page are two landmarks called "Caution", which axe reports as
landmark-unique and the Docs a11y job fails at the notice floor. Each
* `cite.salt`, MANNI_CITE_SALT, `manni cite salt set` and
`manni cite salt rotate` are removed, and `--obfuscate` is `--encrypt`.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(meta): fill --dry-run needs no encryption key

A dry run writes nothing and reports a marked value as "(encrypted)",
so it neither asks for a key nor refuses without one, as `query
--dry-run` already does. The citations proposal page presents the
proposal.2 draft, whose private sources are encrypted.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(key): manni key set and rotate manage the family encryption key

`manni key set` writes a generated or given key to the top of the
family config, and refuses to replace one. `manni key rotate`
re-encrypts every encrypted value in the family, metadata and
citations alike, found by its ciphertext rather than by schema marks,
and writes pages and the key only when every value could be
re-encrypted. It writes the new key first and keeps the old one as
`encryptionKeyPrevious` until the pages are written, so a rotation that
is interrupted is finished by running it again. A run over part of the
family needs --to and never writes the key; an environment key rotates
with --to and leaves the config alone.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(cite): --no-color turns colour off under the umbrella

Colour was resolved from the top-most program, which under `manni` is
the umbrella and never declares --no-color, so `manni cite --no-color
check` still printed colour on a terminal. It is now read from the
nearest command that declares the flag, the cite program wherever it
is mounted.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(cite): follow the CLI reference's own citation to its new lines

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* ci: exclude the encrypted-metadata fixtures from the SARIF fixture run

The pages under test/fixtures/encrypted exercise x-manni-encrypt, not
OKF, so each one would open a code-scanning alert for a missing type.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* ci: restore the line continuation in the SARIF fixture run

The previous commit's exclusion lost its trailing backslash, which ended
the validate command before --allow-empty and the redirect.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(cite): a move then a change reads changed, not never-true

The get-started aside and the fix page still described the classifier
from before the history search was widened. A pin that update moved
is found at its old line in the recorded commit, so a later edit
reads changed; never-true is left for a pin that matches nowhere in
the file at that commit.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(meta): report notice findings as notices in github, sarif and pretty

The family scale is notice | warning | error, but meta's reporters sent every
non-error to warning: `::warning` in GitHub output and level `warning` in
SARIF. A notice is now `::notice` and SARIF level `note`; JUnit already
treated it as a passing testcase and now has a test for it. The run summary
counts notices apart from warnings (`summary.notices`, omitted at zero), and
pretty prints the word `notice` dim. Meta's own validation emits neither, so
its output is unchanged.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(cite): use git when it is available, rename sources to checkSources, accept notice

Three changes to the cite: section and its flags, recorded as stress test 24
in proposal 0044. Cite is unreleased, so there are no aliases.

- `cite.git` and `--no-git` (check, add, update, key rotate) are removed. Git
  is used whenever it is on PATH and the root is inside a work tree; sources
  are indexed by `git ls-files`, else by a walk. A run that wanted git and
  cannot use it warns once: without history for check, update and key rotate,
  with no recorded commit for add and update --accept. Programmatic callers
  pass `gitClient: noGit()`.
- `cite.sources` / `--no-sources` become `checkSources` / `--no-check-sources`.
- `cite.severity` accepts `error | warning | notice | off`, the family scale
  plus `off`. A notice is reported and never fails a run; pretty marks it `ℹ`.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(meta): locate a manifest finding at the entry's own line

A value an external-metadata manifest supplies was located only at the owned
key's line, so a finding at /citations/3/source/file pointed at `citations:`.
The loader now records the line of every node inside an owned value, and
`locate` answers with the deepest node a pointer reaches, falling back to the
nearest ancestor. `additionalProperties` asks the stray key's own line first.

Adds `spliceManifestValue`, which rewrites one owned value for one entry of a
manifest and changes no other byte: it replaces a single text range, so
comments, key order, quoting and line endings survive, and it reads the result
back before returning it. Both are exported through the family-internal barrel
for `manni cite`, which keeps citations in a manifest. `meta fill` and
`meta query` stay read-only on manifests.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* ci: exclude the manifest-line fixtures from the formats demo

test/fixtures/external-metadata-items/ carries its own config and schema, and
its two pages exist to be located: a finding on a manifest-supplied value must
report the manifest line of that list item, in block and in flow style. Judged
against this workflow's default set they are standing code-scanning alerts for
files doing their job, as every other fixture directory with its own contract
already is.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* ci: give the review job 100 turns

The review ran out of turns on this pull request four times, twice on re-runs,
at 50. A review that cannot finish reports nothing, so the budget is the whole
check. 100 is the smallest raise that fits a change this size.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(cite): pin the claim like the source, in two blocks

An entry no longer copies its sentence. It has two ends with one shape, and
each is a line range plus a hash:

  citations:
    - id: fetch-timeout
      claim:  { lines: 3, integrity: sha256-… }
      source: { file: lib/limits.ts, lines: 2, integrity: sha256-…,
                commit-sha: 3f9c2a1e… }

- The claim end is classified by the source's own machinery: `claim-moved`
  (notice), `claim-moved-ambiguous` (warning) and `claim-changed` (warning),
  which `update` repairs and `update --accept` re-pins. `claim-missing` and
  `claim-ambiguous` are gone.
- Claim lines count from the first line after the frontmatter, so writing an
  entry, or adding a tag by hand, never moves another claim. Commands and
  reports speak file lines.
- Markers stay as the easier anchor, id only, renamed to `marker-orphan`,
  `marker-invalid` and `marker-repeated`. A marker-anchored entry may carry a
  claim `integrity`, which pins the text the marker anchors. The inline JSON
  entry is gone: an entry is never written into the body.
- Source rules are renamed `source-*`, and anchors that cannot work are
  `anchor-invalid`.
- `source.file` is the path alone, encrypted as a value, and the keyed pin now
  reads `hmac-sha256-`. A prefix that does not match the file is a finding.
- `commit` becomes `source.commit-sha`, page-level `citation-commit` is gone,
  and `add --no-commit` is `--no-commit-sha`.
- `cite add <page>[:L|:L1-L2] <src>` takes the claim's lines where `--claim`
  took its text; `--marker` records a marker; `--inline` is gone. `-:L` is
  stdin with lines, normalized for the whole family in the bin runner.

The vocabulary draft is `manni:citations:1.0.0-proposal.3`; `proposal.1` and
`.2` are kept as written.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(key): rotate encrypted values in local manifests too

`key rotate` walked page files and nothing else. An external-metadata
manifest is not a page: it registers no extractor and appears in no
`docs` row. So a value marked `x-manni-encrypt` that a manifest supplied
stayed under the old key while every page moved, and it decrypted under
neither key afterwards. The next rotation could not repair it either: it
skipped the value and refused to write anything at all.

That is the likeliest place for the failure rather than an unlikely one.
A manifest is private by construction, which is the whole reason a value
would be encrypted rather than published.

A rotation now loads the local manifests of the collections it covers
and re-encrypts their values with the pages. Three things bound it.

- A URL manifest is read-only, so it is never loaded and a rotation
  reaches no network.
- The `citations` key is skipped, in a manifest as on a page. Cite
  re-keys a citation's source with its pin under its own context, and
  re-encrypting the source alone would break every encrypted citation.
- One value is spliced at a time by `spliceManifestValue`, which
  replaces that value's range, keeps every other byte, and reads the
  result back. A manifest's comments and key order survive.

Rotation stays atomic. Pages and manifests are re-encrypted in memory
first, one skip anywhere means nothing is written, and the key still
goes first with `encryptionKeyPrevious:` so an interrupted run resumes.
A narrowed run covers the manifests of the collections it selected:
`--collection` names them, and positional paths select the collections
those files belong to.

The result gains a `manifests` array beside `pages`, in the core and in
`-f json`. A manifest value is named by its entry and its pointer, so
`pretty` prints `private/site.yaml: docs/handbook.md/owner`.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(meta): read a manifest-supplied encrypted value, not its token

`encryptionView` skipped every pointer `locate()` answered for, and
`locate()` answers for every value an external-metadata manifest
supplied. A property marked `x-manni-encrypt` whose value lives in a
manifest was therefore validated as raw ciphertext: its `enum`,
`pattern` or `format` failed against the token, a stale token never
reported `encrypted:unreadable`, and a run with no key dropped nothing
and warned about nothing.

The exemption was only ever about `encrypted:plain`, which a manifest
value is exempt from because the manifest is private by construction.
Narrow it to that. A manifest-supplied ciphertext is decrypted,
validated as its plaintext against the property's full schema, and
reported under proposal 0045's rules.

`settleFindings` and `encryptionFindings` take the locator too, so an
encryption finding names the manifest and the entry's own line, the
way a schema finding on the same pointer already did.

The schema-resolution reference described the fixed behaviour already;
it gains one row saying the manifest exemption covers plain values
alone.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(cite): rewrite the citation docs and records for two-ended entries

The citations reference is rewritten around the two ends, body lines against
file lines, the file grammar that replaces the src grammar, markers, quotes,
the sidecar, and the statuses and the fourteen rules. The CLI reference gets
the new output shapes, the `add` ladder and the refusals. Get started, fix,
CI and the two-repository set-up follow, as do the key pages for rotation and
meta's configuration reference for a manifest that owns citations.

Records: 0044 gains the shipped entry shape, a sidecar section and stress
test 25, which records the five decisions and the adversarial review that
moved claim lines to the body and kept cite's own encryption context. 0045
covers the encrypted source value, the hmac-sha256- pin, and rotation
reaching citation manifests.

Both ladder scripts are rewritten for proposal.3 and run clean, and the one
real citation in these docs is re-pinned over the paragraph it anchors.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* feat(cite): keep citations in an external-metadata manifest

A collection that declares a manifest owning `citations` keeps its pages'
entries there, so a page carries no citation metadata at all, and a public
page need not carry encrypted tokens. The manifest is the family's existing
sidecar (0037, 0039, 0041), read through meta's merge.

- `check`, `update`, `add` and `manni key rotate` read a page's citations from
  the manifest that owns them. Membership comes from every declared
  collection, so a page named by path still finds its sidecar.
- `add`, `update` and `key rotate` write the manifest in place, splicing one
  value so no other byte moves, once per manifest per run. A page is left
  untouched unless a marker goes into it.
- A finding about an entry names the manifest and the entry's own line; one
  about a claim or a marker stays on the page. A manifest outside the tree
  falls back to the page, which is what SARIF can resolve.
- Refused: a URL manifest owning citations, a page whose two collections both
  keep citations in a manifest, `add` from stdin when a manifest is keyed by
  path, and two pages sharing one join value. A page that still carries its
  own `citations:` is `entry-invalid`, in meta's words.

The dogfood citation in the CLI reference is re-pinned, since these changes
moved its source.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs: rewrite five colon reveals the house voice refuses

Vale's Voices.ColonReveal fired on a heading, a glossary row, and the
claim-changed description in three places. Each is now a plain sentence.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(cite): assert what pretty prints, not the message text

The docs-as-tests steps for claim-moved, claim-moved-ambiguous and
claim-changed expected a finding's message. Pretty prints one row per
citation and carries the message only in the github and json formats, so the
steps could not match. They now assert the row, with the line numbers the
fixtures really produce.

Three example blocks on the fix page showed that message as a second pretty
line, which the reporter never prints. Removed.

Verified by running Doc Detective over the cite pages against the local build.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs: give every persona a journey through every tool they touch

The docs grew tool by tool, so coverage was uneven per person rather than per
tool. Maya could pin a claim but not keep citations out of her pages, and had
no path to an accessible site. Devin had no rotation runbook and no CI page for
accessibility. Sara had no journey into either new tool. Theo had no way to fix
an accessibility failure.

Seven journeys are added to the content strategy (M6, M7, D6, D7, S4, S5, T3),
and nine pages carry them:

- cite: a set-up index for the single-repository path, keeping citations in a
  sidecar manifest, and requiring citations in the standard.
- key: where the key lives, and a six-step rotation runbook that keeps CI green.
- meta: requiring a field while keeping its value private, promoted out of the
  schema-authoring page.
- a11y: get started, gate it in CI, and fix one violation. The overview is
  trimmed back to an overview, with its two inbound links repointed.

Accessibility gets no fifth persona. Maya, Devin and Theo own it, as they own
the same work elsewhere.

Also: `## Severity across the family` in the output reference, the seam that had
no home; the citation journeys corrected to the shipped surface; the information
architecture corrected where it described the old entry shape, the superseded
schema draft, two domains instead of four, and pre-monorepo source paths.

Examples are captured from real runs. The cite, key and meta pages carry 45 Doc
Detective steps; the a11y pages carry none, because a crawl needs a browser and
a served site, and each says so.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* docs(cite): name the first column of the sidecar comparison table

axe reported `empty-table-header` on the frontmatter-against-sidecar table:
its first header cell was blank, so a screen reader announces a column with no
name. The column holds what differs between the two, and now says so.

Worth noting for the severity work already filed: this finding is a notice, and
it still failed the a11y run, which is the inconsistency with the family scale.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

## [1.1.1](https://github.com/hawkeyexl/manni/compare/v1.1.0...v1.1.1) (2026-09-11)


### Bug Fixes

* keep NaN and the infinities in errorMessage ([#28](https://github.com/hawkeyexl/manni/issues/28)) ([5e1e959](https://github.com/hawkeyexl/manni/commit/5e1e959b51ef3d0f3757bceff70030d9002440d7))

# [1.1.0](https://github.com/hawkeyexl/manni/compare/v1.0.1...v1.1.0) (2026-09-11)


### Features

* **meta:** derive managed metadata from git, CODEOWNERS, GitHub and GitLab ([#19](https://github.com/hawkeyexl/manni/issues/19)) ([19784e1](https://github.com/hawkeyexl/manni/commit/19784e191ef4b731d4c94d74691cd1e4eccb1b20)), closes [#21](https://github.com/hawkeyexl/manni/issues/21) [#22](https://github.com/hawkeyexl/manni/issues/22)

## [1.0.1](https://github.com/hawkeyexl/manni/compare/v1.0.0...v1.0.1) (2026-09-11)


### Bug Fixes

* **meta:** pass collection memberships through query's writes ([#26](https://github.com/hawkeyexl/manni/issues/26)) ([eb4a4e1](https://github.com/hawkeyexl/manni/commit/eb4a4e15b00933e889018662838654def4f00923))
* **meta:** prefix the override-collection error with its section ([#25](https://github.com/hawkeyexl/manni/issues/25)) ([272946a](https://github.com/hawkeyexl/manni/commit/272946a0d01fb76d7b567268b05d5534e0c39a66))
* say what was thrown, and close the docs table's transaction ([#27](https://github.com/hawkeyexl/manni/issues/27)) ([c6765d6](https://github.com/hawkeyexl/manni/commit/c6765d6bd58a77737cf79a47b2c7c0c7e659879e))

# [1.0.0](https://github.com/hawkeyexl/manni/compare/v0.3.0...v1.0.0) (2026-09-11)


* feat(meta)!: collections declare document sets for every tool ([#20](https://github.com/hawkeyexl/manni/issues/20)) ([3f559dc](https://github.com/hawkeyexl/manni/commit/3f559dc898ceacaae9e803d36968152df46968a1))


### BREAKING CHANGES

* `meta.paths`, `meta.exclude`, `meta.sidecars` and
`overrides[].name` are removed. Each is refused with a message naming where it
went: document sets go in the top-level `collections:` list, manifests become
`collections[].externalMetadata`, and an override points at a collection with
`collection:` instead of carrying a name of its own. There is no alias, because
an alias is a permanent second way to say one thing.

The two external-metadata finding identities are renamed, so the SARIF and JUnit
rule ids become `external:owned/external` and `external:duplicate/external`. A
baseline recorded before this stops matching those two findings: they reappear
and the run exits 1 until the baseline is regenerated.

Config `exclude:` no longer filters a path given on the command line. It shapes
the collection, so it applies when a run reads the collections; `--exclude` is
what filters a path you typed. With several collections there is no principled
way to choose whose exclusions apply to a directory someone named.

Every `Sidecar*` export is renamed to its `ExternalMetadata*` spelling, and
`SidecarConfig` moves to `src/shared/` as `ExternalMetadataConfig`.

Config discovery now stops at a family file carrying `collections:` even when it
has no section for the tool being run.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(meta): extended globs count as globs, and three messages say more

# [0.3.0](https://github.com/hawkeyexl/manni/compare/v0.2.0...v0.3.0) (2026-09-08)


### Features

* **meta:** sidecar manifests keep frontmatter values outside the document ([ec786d4](https://github.com/hawkeyexl/manni/commit/ec786d4cb125796696221d6684bc4e0277b69c92))

# [0.2.0](https://github.com/hawkeyexl/manni/compare/v0.1.0...v0.2.0) (2026-09-07)


### Features

* **a11y:** add manni a11y check, an axe-core crawl of a site ([#15](https://github.com/hawkeyexl/manni/issues/15)) ([6dd17aa](https://github.com/hawkeyexl/manni/commit/6dd17aa98c604205ff06b4f5112ff28d30711bbe))

# [0.1.0](https://github.com/hawkeyexl/manni/compare/v0.0.0...v0.1.0) (2026-09-06)


### Features

* publish as @hawkeyexl/manni, starting the 0.x line ([3ad7c6d](https://github.com/hawkeyexl/manni/commit/3ad7c6d034e3ac67fd1546ad1d17c322b7544fc1))

## [4.13.1](https://github.com/hawkeyexl/docmeta/compare/v4.13.0...v4.13.1) (2026-09-04)


### Bug Fixes

* **docs:** keep rewritten frontmatter descriptions on one line ([485f7a9](https://github.com/hawkeyexl/docmeta/commit/485f7a9bdea1803fa9f4e1ae30d6cbfa09e50e57))

# [4.13.0](https://github.com/hawkeyexl/docmeta/compare/v4.12.0...v4.13.0) (2026-09-01)


### Bug Fixes

* **0023:** constrain metadata.docmeta-vocabularies in artifact-evals ([f1004df](https://github.com/hawkeyexl/docmeta/commit/f1004df8a3565dbaeb06a62eca5f521668cf27de))


### Features

* **0023:** allow weight on the use: form, and floor the vocabulary map ([67e8475](https://github.com/hawkeyexl/docmeta/commit/67e8475c47793016a88a2ebc0030e83eb41296ac))

# [4.12.0](https://github.com/hawkeyexl/docmeta/compare/v4.11.0...v4.12.0) (2026-08-28)


### Features

* **config:** let an overrides entry carry a list of globs ([a556323](https://github.com/hawkeyexl/docmeta/commit/a556323746cc53e19d3165eada9d8c3fadb68840))

# [4.11.0](https://github.com/hawkeyexl/docmeta/compare/v4.10.0...v4.11.0) (2026-08-28)


### Bug Fixes

* **schemas:** accept a quoted effort integer and catch the whitespace-only drops ([2771d72](https://github.com/hawkeyexl/docmeta/commit/2771d720a118abbe944bb3b88c3a77685d4b7334))
* **schemas:** pin the effort/maxTurns asymmetry and split a misleading test ([9dcc362](https://github.com/hawkeyexl/docmeta/commit/9dcc362f46ea480f131c38ec08d99f827b81e8f8))


### Features

* **schemas:** add the Claude Code subagent definition schema ([2353511](https://github.com/hawkeyexl/docmeta/commit/23535113c89a22e2c333397929b826ef820de183))

# [4.10.0](https://github.com/hawkeyexl/docmeta/compare/v4.9.0...v4.10.0) (2026-08-28)


### Bug Fixes

* **cli:** say in --help that --offline is a no-op where it is one ([2b77f5e](https://github.com/hawkeyexl/docmeta/commit/2b77f5edfc7a005d69f1c9b10c4ff1f9361dc460))
* **get:** keep the parse diagnostic sound when a throw is not an Error ([87b9e97](https://github.com/hawkeyexl/docmeta/commit/87b9e971065c56bc7dc6efb9160d40105a49e54a))
* **get:** name the file when its frontmatter will not parse ([5458375](https://github.com/hawkeyexl/docmeta/commit/545837592e6a84f9bb2c8ae54dd1cd059334b181))
* **get:** report an unreadable metadata block per file, not as a run failure ([337fde8](https://github.com/hawkeyexl/docmeta/commit/337fde8a59cc651b5516103edd95dced87fbc6d6))
* **reporters:** name the .gitignore skip count on the infer headline ([434b7d6](https://github.com/hawkeyexl/docmeta/commit/434b7d688fdec323f0f3fe3f6d0b26c65270bd0d))


### Features

* **cli:** give schemas infer the shared input flags ([cdc0bd4](https://github.com/hawkeyexl/docmeta/commit/cdc0bd4cde0423fbb3ae7f0244383e954501a703))
* **schemas:** add the MkDocs Material front matter schema ([8c00731](https://github.com/hawkeyexl/docmeta/commit/8c0073178c4ae14a6161748426118736fb98b1ac))

# [4.9.0](https://github.com/hawkeyexl/docmeta/compare/v4.8.2...v4.9.0) (2026-08-28)


### Bug Fixes

* **query:** a cli-named builtin fork repoints by identity, or refuses as an orphan ([a5afe12](https://github.com/hawkeyexl/docmeta/commit/a5afe12e19259a56f0bf1d1052ff79d8dbe92cf3)), closes [#139](https://github.com/hawkeyexl/docmeta/issues/139)
* **query:** key schema-file identity and pins by resolved path ([e2438e5](https://github.com/hawkeyexl/docmeta/commit/e2438e5e60f6085851eee17613fff036c7c857cc)), closes [#139](https://github.com/hawkeyexl/docmeta/issues/139)
* **query:** name the --db residue in the orphan refusal ([3390b62](https://github.com/hawkeyexl/docmeta/commit/3390b623bfc71a10957739034baad516825c5f1e))
* **query:** refuse an ADD that cannot tell which builtin to fork ([d78c711](https://github.com/hawkeyexl/docmeta/commit/d78c71163cca19bf0a3adb852507c9c4898d370f)), closes [#139](https://github.com/hawkeyexl/docmeta/issues/139)
* **query:** refuse schemas and params on export-only runs in the core ([6edc774](https://github.com/hawkeyexl/docmeta/commit/6edc77474c96cc39e950b229a78714a9fa33f0cc)), closes [#139](https://github.com/hawkeyexl/docmeta/issues/139)
* **query:** scope the export-only -s gate's wording to what it guards ([926bb1d](https://github.com/hawkeyexl/docmeta/commit/926bb1df4fa5cf4956fa8fc5dc4facc09e619477))
* **query:** tell the truth in the -s refusals ([3169947](https://github.com/hawkeyexl/docmeta/commit/316994716b7969c782ce521b5386147909e446c2))


### Features

* **query:** -s/--schema names the DDL target set ([7fb87ab](https://github.com/hawkeyexl/docmeta/commit/7fb87ab6bbcce5c54e533533d1fa66fe41b55489))

## [4.8.2](https://github.com/hawkeyexl/docmeta/compare/v4.8.1...v4.8.2) (2026-08-28)


### Bug Fixes

* **query:** eager views for catalog observers; newline-safe retry; bracket-aware scan ([70753c1](https://github.com/hawkeyexl/docmeta/commit/70753c138ce9ecaf4ba20090da3ac27136ac521d))
* **query:** skip comments in the catalog CHECK scan ([35c0739](https://github.com/hawkeyexl/docmeta/commit/35c07395a77857898715db601a3b479c07c29909))
* **query:** skip comments in the SET-expression scan ([b2ae16b](https://github.com/hawkeyexl/docmeta/commit/b2ae16bbd87675011acfcd6a5ab9e75ae7a98344))
* **query:** skip comments when counting parens in the CHECK scan ([9af3bf1](https://github.com/hawkeyexl/docmeta/commit/9af3bf18d810d25a4c8954eb0bcbafa17b650a80))


### Performance Improvements

* **query:** build collection views lazily, on first reference ([b6c516b](https://github.com/hawkeyexl/docmeta/commit/b6c516bbf2acd38dce6548cad028f71448de22a4)), closes [UPDATE-throu#view](https://github.com/UPDATE-throu/issues/view)
* **query:** prepare before the baseline snapshots in runOnce ([544e0b0](https://github.com/hawkeyexl/docmeta/commit/544e0b0bb72e1554b5cdcf559aeabd32398be148))
* **validate:** reuse the per-file resolution walk for check collections ([1ba3a76](https://github.com/hawkeyexl/docmeta/commit/1ba3a761a5d4cf21c6bc4c902d7b608f44711c98))

## [4.8.1](https://github.com/hawkeyexl/docmeta/compare/v4.8.0...v4.8.1) (2026-08-27)


### Bug Fixes

* **deps:** clear the fast-uri advisory reaching users through ajv ([6299637](https://github.com/hawkeyexl/docmeta/commit/62996371ebe5cda6e2c30fd555e85552a8cfe54f))

# [4.8.0](https://github.com/hawkeyexl/docmeta/compare/v4.7.0...v4.8.0) (2026-08-27)


### Bug Fixes

* **checks:** make checks SELECT-only, parameterless, and identity-honest ([58ae47d](https://github.com/hawkeyexl/docmeta/commit/58ae47d4d3f6e598a9c9c5ae5c0c5abba4b4f699))
* **query:** close the parameter-identity and format-dispatch holes ([d7a6d7e](https://github.com/hawkeyexl/docmeta/commit/d7a6d7e28948f7ba37ff549fc1582157ea313190))
* **query:** un-gate the format DEFAULT guard from the broad type ([fcefb23](https://github.com/hawkeyexl/docmeta/commit/fcefb23386e51d416e1385458fea0a8355a4ddac))


### Features

* **query:** bridge formats, booleans, and enums into DDL (proposal 0028) ([9b5823a](https://github.com/hawkeyexl/docmeta/commit/9b5823a891a2950f8cfb2af5d5ec9fe8126f77b4))

# [4.7.0](https://github.com/hawkeyexl/docmeta/compare/v4.6.0...v4.7.0) (2026-08-27)


### Bug Fixes

* **query:** case-fold collection-name dedup, capture spaced view names ([7e16669](https://github.com/hawkeyexl/docmeta/commit/7e16669e85264079f81e538b79adb99dc3b4f750)), closes [write-throu#view](https://github.com/write-throu/issues/view)


### Features

* **query:** named collections — override groups as views (proposal 0027) ([0774c6e](https://github.com/hawkeyexl/docmeta/commit/0774c6ee9fd0ccea172fb71656b0e41e1043bf72)), closes [write-throu#docs](https://github.com/write-throu/issues/docs)

# [4.6.0](https://github.com/hawkeyexl/docmeta/compare/v4.5.1...v4.6.0) (2026-08-27)


### Bug Fixes

* **checks:** omit NULL cells from the synthesized message ([577b362](https://github.com/hawkeyexl/docmeta/commit/577b362d577e29c6fde7e8991905e185a2967d2f))
* **query:** refuse --param names outside the SQL token grammar ([ed96990](https://github.com/hawkeyexl/docmeta/commit/ed96990f68636f00eadf7b0f5aedb82c1d36bb00)), closes [false-green-throu#a-typo](https://github.com/false-green-throu/issues/a-typo)
* **query:** restore the exhaustiveness guard in the format switch ([a69bf0f](https://github.com/hawkeyexl/docmeta/commit/a69bf0fc18d17672c19c617bbd6bb9c7e8434eb7))


### Features

* corpus checks are findings (proposal 0026) ([a9e8d83](https://github.com/hawkeyexl/docmeta/commit/a9e8d83b88af42120a285014ff0c1bf390afb804))
* **query:** csv output and named bind parameters (proposal 0029) ([52d5c45](https://github.com/hawkeyexl/docmeta/commit/52d5c45fc5fda78120948dd5c14433a721c02ffb))

## [4.5.1](https://github.com/hawkeyexl/docmeta/compare/v4.5.0...v4.5.1) (2026-08-26)


### Bug Fixes

* **query:** apply by default and preview with --dry-run, matching fill ([a8e28f7](https://github.com/hawkeyexl/docmeta/commit/a8e28f729600fa8f710b4d9de5e6b6e46db853a1))

# [4.5.0](https://github.com/hawkeyexl/docmeta/compare/v4.4.0...v4.5.0) (2026-08-26)


### Features

* **schemas:** add the two Agent Skills SKILL.md schemas ([98f705b](https://github.com/hawkeyexl/docmeta/commit/98f705bc0115db2bc5387b577e71750acffd3124))

# [4.4.0](https://github.com/hawkeyexl/docmeta/compare/v4.3.0...v4.4.0) (2026-08-26)


### Bug Fixes

* **extractors:** normalize TOML's native dates to the strings they were written as ([1ac5162](https://github.com/hawkeyexl/docmeta/commit/1ac5162eef000d8b1425388cbb1c161c2d107e85))
* **schemas:** split Hugo's build flags, and give X Cards' pixel floor both channels ([de6379d](https://github.com/hawkeyexl/docmeta/commit/de6379dcf7caf3b0f17dd48a093faeb5dcc8b03f))


### Features

* **schemas:** add Hugo, Jekyll, VitePress and X Cards ([de1b8af](https://github.com/hawkeyexl/docmeta/commit/de1b8afbb98ce08a34ec39b2441be3859e907442))

# [4.3.0](https://github.com/hawkeyexl/docmeta/compare/v4.2.0...v4.3.0) (2026-08-26)


### Bug Fixes

* **query:** close the comment-prefix guard bypass, classify DML structurally ([8acb460](https://github.com/hawkeyexl/docmeta/commit/8acb460886dfba8bd51ac549d6f1243ae9126aab))
* **query:** compare schema sets order-insensitively in the split guard ([90d974e](https://github.com/hawkeyexl/docmeta/commit/90d974ed73138ccba3490017a4bb129f403694db))
* **query:** create the export's parent directories ([f269aa1](https://github.com/hawkeyexl/docmeta/commit/f269aa194e024838afc329b9784a2f9f541dc1bd))
* **query:** harden the DDL edges the folded review flagged ([44c8ba1](https://github.com/hawkeyexl/docmeta/commit/44c8ba1b6800ea46c8c6868bdd152fb6fc88bc4d))
* **query:** honest no-op for delete-only on a block-less document ([1685c2a](https://github.com/hawkeyexl/docmeta/commit/1685c2a81b85ed358cea367dbb487dce758cba82))
* **query:** judge DELETE's strippability per extraction, not per extractor ([e24b03f](https://github.com/hawkeyexl/docmeta/commit/e24b03f568bb0585149dfcd198f5fbc42ca80f9a))
* **query:** load the projection in one transaction, and answer the query_only question in place ([fa000f7](https://github.com/hawkeyexl/docmeta/commit/fa000f7c36a06a79e5033b6510a6ef850783145e))
* **query:** name the format when stdin has no extension to read as ([6cf6d8e](https://github.com/hawkeyexl/docmeta/commit/6cf6d8e99df8f35eb12dfc872211942838b5d031))
* **query:** narrow a schema's required list to its string entries ([50bc4ad](https://github.com/hawkeyexl/docmeta/commit/50bc4adf37c7ec1db2431efccd2e54b74970f95c))
* **query:** re-check the rename destination at apply time ([a80bcdd](https://github.com/hawkeyexl/docmeta/commit/a80bcddb7352cfb36a15b7eecec61a94d963f10e))
* **query:** refuse an element-backed DELETE at preview time ([3da692a](https://github.com/hawkeyexl/docmeta/commit/3da692ad6332b15c08530bd40564988bc0d0cbfe))
* **query:** route DDL through the trust, config, and pin machinery it bypassed ([020eb07](https://github.com/hawkeyexl/docmeta/commit/020eb07e1a0f9d8df6349d3c3d03215ba5ccc66a))
* **query:** strip the BOM before sniffing a schema's indent ([b56e04f](https://github.com/hawkeyexl/docmeta/commit/b56e04ffef594bb5ae10ce528d9ac18a9001fed9))
* **query:** surface the unwritable-INSERT refusal at preview time ([640c1af](https://github.com/hawkeyexl/docmeta/commit/640c1af8fd6a654aec2b3c819d6d9ca24b9a394e))
* **query:** write content before moving files, and let refusals name a bigint ([2bcee63](https://github.com/hawkeyexl/docmeta/commit/2bcee63764fffc6a279bce9ffd81d36c10d2c998))


### Features

* **query:** --db writes the corpus database for any SQLite front-end ([59ba86e](https://github.com/hawkeyexl/docmeta/commit/59ba86ec491e2aca71d578a8b72175c5deeec100))
* **query:** --write applies an UPDATE to the files, preview by default ([afdc74c](https://github.com/hawkeyexl/docmeta/commit/afdc74c132182ad2e251a9003d4d2d337cd507d5))
* **query:** full CRUD — corpus-new keys and key deletion ([fdd1167](https://github.com/hawkeyexl/docmeta/commit/fdd1167b66924c16efccde3a01399b4c3914d051))
* **query:** run SQL across the metadata corpus, --check as a CI gate ([8cd7624](https://github.com/hawkeyexl/docmeta/commit/8cd76243c113166432fb4f83688a51332d41ba91))
* **query:** schema DDL — fork builtins, edit local schemas in place ([53a23c2](https://github.com/hawkeyexl/docmeta/commit/53a23c2ef7afe515fc744c913e1a0f516ff4ba14))
* **query:** standard DML — DELETE strips, INSERT creates, _path moves, NULL deletes ([d794bd9](https://github.com/hawkeyexl/docmeta/commit/d794bd9ed3b543dfe47a31feb8b526611cc4e576))

# [4.2.0](https://github.com/hawkeyexl/docmeta/compare/v4.1.3...v4.2.0) (2026-08-24)


### Bug Fixes

* **extractors:** pair elements with values in HTML too, and share the helper ([cdfbbc8](https://github.com/hawkeyexl/docmeta/commit/cdfbbc8f56e70ff978901c73da2db2819d9c7a46))
* **extractors:** write element keys in HTML, and re-read with the same options ([4ef47f9](https://github.com/hawkeyexl/docmeta/commit/4ef47f99651ab54654b4ab9948b8d1d6452a64e2))


### Features

* **config:** add `elements:` for element paths the convention misses ([027bed4](https://github.com/hawkeyexl/docmeta/commit/027bed46f105dc107983d541a23b9b6fd9b324e3))
* **extractors:** create missing DITA metadata elements in content-model order ([0b72f4b](https://github.com/hawkeyexl/docmeta/commit/0b72f4b857b0ea3a0bf6ecc273523ef85ca09253))
* **extractors:** lift the rest of the DITA prolog, and check what the writer emits ([1273119](https://github.com/hawkeyexl/docmeta/commit/1273119b15b65ba67a7eab092a321c1895f00f6d))
* **extractors:** read DITA's typed prolog and topicmeta metadata ([997560a](https://github.com/hawkeyexl/docmeta/commit/997560a5bd495998a4c637b399a3844d2fd4ee23))
* **extractors:** read metadata from elements in XML and HTML ([0478d91](https://github.com/hawkeyexl/docmeta/commit/0478d91637a32cd829ec57bad932f1a354988322))
* **extractors:** write element-derived metadata back where it was read ([125524f](https://github.com/hawkeyexl/docmeta/commit/125524f7062e397ec344aab43496ae305183d67a))
* **schemas:** add oasis:dita-metadata:1.3, and document element metadata ([41a3177](https://github.com/hawkeyexl/docmeta/commit/41a3177866580fc2b4cbb5e126ef226374730772))
* **schemas:** add seven built-in schemas for platforms and vocabularies ([6f14fa3](https://github.com/hawkeyexl/docmeta/commit/6f14fa392c480b62566d9ce2b3840995b24683ce))

## [4.1.3](https://github.com/hawkeyexl/docmeta/compare/v4.1.2...v4.1.3) (2026-08-23)


### Bug Fixes

* **action:** stop the composite step aborting on bash 3.2 ([1885871](https://github.com/hawkeyexl/docmeta/commit/188587139b39f0bcb2b4c7f754765c50ba680a3f))
* **ci:** retry a transient HTTP status, not just a thrown fetch ([af45550](https://github.com/hawkeyexl/docmeta/commit/af45550ed319c4946d7a3d4ce23214f40831a25a))

## [4.1.2](https://github.com/hawkeyexl/docmeta/compare/v4.1.1...v4.1.2) (2026-08-22)


### Bug Fixes

* **deps:** require @hawkeyexl/inference 0.3.1 so --local works ([#107](https://github.com/hawkeyexl/docmeta/issues/107)) ([ad8db25](https://github.com/hawkeyexl/docmeta/commit/ad8db254cb76678f1b8ad713be0a384157860146)), closes [hawkeyexl/moose-inference#9](https://github.com/hawkeyexl/moose-inference/issues/9)

## [4.1.1](https://github.com/hawkeyexl/docmeta/compare/v4.1.0...v4.1.1) (2026-08-22)


### Bug Fixes

* **ci:** stop squash merges from skipping the release ([#106](https://github.com/hawkeyexl/docmeta/issues/106)) ([ea27022](https://github.com/hawkeyexl/docmeta/commit/ea27022adb218a217941320b96a146aff80e1523)), closes [#103](https://github.com/hawkeyexl/docmeta/issues/103)

# [4.1.0](https://github.com/hawkeyexl/docmeta/compare/v4.0.0...v4.1.0) (2026-08-22)


### Features

* ship a GitHub Action and a pre-commit hook ([#104](https://github.com/hawkeyexl/docmeta/issues/104)) ([6c5bc75](https://github.com/hawkeyexl/docmeta/commit/6c5bc75e568e6c280ea8c0150737d5bbcff7b666))

# [4.1.0-action-and-precommit-hook.4](https://github.com/hawkeyexl/docmeta/compare/v4.1.0-action-and-precommit-hook.3...v4.1.0-action-and-precommit-hook.4) (2026-08-22)


### Bug Fixes

* accept newline-separated paths and args, and warn on shell quotes ([9ed407d](https://github.com/hawkeyexl/docmeta/commit/9ed407daa4510edef599fb2a28f24bddcef480bf))

# [4.1.0-action-and-precommit-hook.3](https://github.com/hawkeyexl/docmeta/compare/v4.1.0-action-and-precommit-hook.2...v4.1.0-action-and-precommit-hook.3) (2026-08-22)


### Bug Fixes

* let a broken husky fail loudly in the prepare guard ([510121d](https://github.com/hawkeyexl/docmeta/commit/510121d9d5ab30f23f1e40459bc4bb5449197553)), closes [#104](https://github.com/hawkeyexl/docmeta/issues/104)

# [4.1.0-action-and-precommit-hook.2](https://github.com/hawkeyexl/docmeta/compare/v4.1.0-action-and-precommit-hook.1...v4.1.0-action-and-precommit-hook.2) (2026-08-22)


### Bug Fixes

* pin setup-node in the action, and locate the run block by id ([e39cff7](https://github.com/hawkeyexl/docmeta/commit/e39cff721baedaff627322abd098e9d3c8e30cb8)), closes [#104](https://github.com/hawkeyexl/docmeta/issues/104)

# [4.1.0-action-and-precommit-hook.1](https://github.com/hawkeyexl/docmeta/compare/v4.0.0...v4.1.0-action-and-precommit-hook.1) (2026-08-22)


### Bug Fixes

* write exit-code before the action's script aborts ([e7edb32](https://github.com/hawkeyexl/docmeta/commit/e7edb323433b63742d0f23e2dd1ae4018f632510))


### Features

* ship a GitHub Action and a pre-commit hook ([7ccab63](https://github.com/hawkeyexl/docmeta/commit/7ccab6302da9d0840b863c3d110fdce614057126))

# [4.0.0](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v4.0.0) (2026-08-22)


* feat(fill)!: send the whole document, and add --local ([#102](https://github.com/hawkeyexl/docmeta/issues/102)) ([37d19d3](https://github.com/hawkeyexl/docmeta/commit/37d19d34accb1651018f55d13106f0fcc0cbbd18)), closes [#74](https://github.com/hawkeyexl/docmeta/issues/74) [97-#99](https://github.com/97-/issues/99)


### Bug Fixes

* **extractors:** stop a BOM shifting the columns HTML reports ([#100](https://github.com/hawkeyexl/docmeta/issues/100)) ([e1a1483](https://github.com/hawkeyexl/docmeta/commit/e1a1483a2ad6595c5b5d3ce4301babf4d45bebde)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99)


### Features

* **extractors:** read and write DITA prolog metadata ([#99](https://github.com/hawkeyexl/docmeta/issues/99)) ([d56cc84](https://github.com/hawkeyexl/docmeta/commit/d56cc84c13a0069e232be4b210ce0e23f7a7ccdd))
* **extractors:** write metadata back to HTML ([#97](https://github.com/hawkeyexl/docmeta/issues/97)) ([43a9b0e](https://github.com/hawkeyexl/docmeta/commit/43a9b0e33aecbf6580732fe3ccfef84ed223f3db)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99) [#62](https://github.com/hawkeyexl/docmeta/issues/62)
* **extractors:** write metadata back to XML ([#98](https://github.com/hawkeyexl/docmeta/issues/98)) ([c2036e3](https://github.com/hawkeyexl/docmeta/commit/c2036e37b84f1acb4c0c45cc55118d2c7b0c79c1))


### BREAKING CHANGES

* `--max-cost-usd` and the `fill.maxCostUsd` config key are
removed. Use `--max-turns` / `fill.maxTurns` to bound a run, or `--local`, which
costs nothing.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* chore(release): 4.0.0-fill-local-and-chunking.1 [skip ci]

# [4.0.0-fill-local-and-chunking.1](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v4.0.0-fill-local-and-chunking.1) (2026-08-22)

* feat(fill)!: send the whole document, and add --local ([a92953e](https://github.com/hawkeyexl/docmeta/commit/a92953e3c8d8e6ed1fae1fada47a2ca9c56247f2)), closes [97-#99](https://github.com/97-/issues/99)

### Bug Fixes

* **extractors:** stop a BOM shifting the columns HTML reports ([#100](https://github.com/hawkeyexl/docmeta/issues/100)) ([e1a1483](https://github.com/hawkeyexl/docmeta/commit/e1a1483a2ad6595c5b5d3ce4301babf4d45bebde)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99)

### Features

* **extractors:** read and write DITA prolog metadata ([#99](https://github.com/hawkeyexl/docmeta/issues/99)) ([d56cc84](https://github.com/hawkeyexl/docmeta/commit/d56cc84c13a0069e232be4b210ce0e23f7a7ccdd))
* **extractors:** write metadata back to HTML ([#97](https://github.com/hawkeyexl/docmeta/issues/97)) ([43a9b0e](https://github.com/hawkeyexl/docmeta/commit/43a9b0e33aecbf6580732fe3ccfef84ed223f3db)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99) [#62](https://github.com/hawkeyexl/docmeta/issues/62)
* **extractors:** write metadata back to XML ([#98](https://github.com/hawkeyexl/docmeta/issues/98)) ([c2036e3](https://github.com/hawkeyexl/docmeta/commit/c2036e37b84f1acb4c0c45cc55118d2c7b0c79c1))

### BREAKING CHANGES

* `--max-cost-usd` and the `fill.maxCostUsd` config key are
removed. Use `--max-turns` / `fill.maxTurns` to bound a run, or `--local`, which
costs nothing.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(fill): refuse a document any failure cut short, not just the turn cap

Review found the same hole the turn-cap guard closed, reachable by a second
route. When a chunk failed part-way through a document, the guard only refused
if *nothing* had been collected — so one or more successful chunks were merged
and written as though they described the whole page.

Measured against a provider that succeeds twice then errors, on a file needing
seven chunks: the run reported no error and wrote a field inferred from two of
them. A transient upstream error on chunk three of a long reference page
therefore produced a `description` derived from its introduction, written into
the user's file, with nothing in the output saying the rest was never read.

The overflow path had it too: once the single halve-and-retry is spent, control
falls through and whatever chunks succeeded are accepted.

The guard is now "every chunk was read, or the document is refused", which
covers both routes and the turn cap, and a mutation test pins it.

Also sums token usage across chunks rather than caching the last call's, which
understated a chunked file by roughly its chunk count. Nothing reads it back
today — which is why it was worth correcting before something does.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* chore(release): 4.0.0-fill-local-and-chunking.2 [skip ci]

# [4.0.0-fill-local-and-chunking.2](https://github.com/hawkeyexl/docmeta/compare/v4.0.0-fill-local-and-chunking.1...v4.0.0-fill-local-and-chunking.2) (2026-08-22)

### Bug Fixes

* **fill:** refuse a document any failure cut short, not just the turn cap ([787607f](https://github.com/hawkeyexl/docmeta/commit/787607ff11db786cf168e4c3d0c852c068cd55d8))

* refactor(fill): drop two casts the library already types

Both were unnecessary rather than merely noisy, which is the reason to remove
them: `ProviderName` includes `"llama-cpp"`, so the literal is assignable to
`ProviderSelector` on its own, and `LLAMA_MODELS` is exported as
`Record<string, LlamaModelEntry>` with `sizeBytes` and an optional `tier`. Each
cast asserted a shape the compiler could already prove — and would have gone on
asserting it after the library changed.

Also records why the halve-and-retry path does not roll back its turn count:
those calls were made and billed, so un-counting them would make `--max-turns`
describe something other than what happened. It does mean a document that
triggers the retry costs more turns than its final chunk count suggests, which
is worth saying where the retry happens rather than leaving to be rediscovered.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* refactor(fill): drop dead billedCalls, and let the compiler find the next one

`billedCalls` was read only by `projectedCost()`, which computed the cost
reservation for `--max-cost-usd`. That function went with the priming machinery;
the declaration and the increment stayed, accumulating on every chunk call and
being discarded at the end of the run.

Enabling `noUnusedLocals` matters more than the deletion. `strict` does not
cover this class, so the only way to find it was to grep — which is not a check
anyone runs, and is exactly how it survived the removal that orphaned it. The
whole tree had two other violations, both unused imports (`ReportFormat` in
`cli.ts`, `Buffer` in `schemas.ts`), so the flag costs nothing and turns a
manual catch into a compiler guarantee. Verified against a deliberate write-only
local, which now fails the typecheck.

`noUnusedParameters` is left off: it still has one violation, and clearing it is
unrelated to this PR.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(fill): reset cached usage on retry, and pin the overflow matcher

Two review nits. One was right, one was not, and the second is the more useful
of the two to write down.

`usageTotal` accumulated across the halve-and-retry, so a document whose first
attempt overflowed part-way through had those chunks' tokens counted again by
the second attempt. Reset before the retry: the figure describes the document,
not the run, and nothing reads it back yet — which is the moment to make it
right rather than after something does.

The other nit proposed dropping bare `exceeds` from `looksLikeOverflow`, because
it would match "rate limit exceeded" and "quota exceeded". The consequence would
have been real: overflow triggers a halve-and-retry, and halving *doubles* the
call count, so answering a rate limit that way would send twice the requests
that provoked it.

It does not match them. "exceeded" does not contain "exceeds". Checked against
both, plus "429 Too Many Requests" — none match, before or after. Dropping it
cost a genuine overflow instead: "Your input exceeds the maximum allowed length"
matched before and would not after. So the change is reverted, and the one
letter now has a comment explaining why it is deliberate.

The regression test that came out of this is the part worth keeping. It asserts
both directions — a rate limit does not re-chunk, a real overflow does — because
the first assertion alone passed with the matcher broken, which is how the wrong
fix looked correct for a few minutes. Loosening `exceeds` to `exceed` now fails
it.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* chore(release): 4.0.0-fill-local-and-chunking.3 [skip ci]

# [4.0.0-fill-local-and-chunking.3](https://github.com/hawkeyexl/docmeta/compare/v4.0.0-fill-local-and-chunking.2...v4.0.0-fill-local-and-chunking.3) (2026-08-22)

### Bug Fixes

* **fill:** reset cached usage on retry, and pin the overflow matcher ([e86767d](https://github.com/hawkeyexl/docmeta/commit/e86767da91eff25c75f04caabaa97d964b88c48a))

# [4.0.0-fill-local-and-chunking.3](https://github.com/hawkeyexl/docmeta/compare/v4.0.0-fill-local-and-chunking.2...v4.0.0-fill-local-and-chunking.3) (2026-08-22)


### Bug Fixes

* **fill:** reset cached usage on retry, and pin the overflow matcher ([e86767d](https://github.com/hawkeyexl/docmeta/commit/e86767da91eff25c75f04caabaa97d964b88c48a))

# [4.0.0-fill-local-and-chunking.2](https://github.com/hawkeyexl/docmeta/compare/v4.0.0-fill-local-and-chunking.1...v4.0.0-fill-local-and-chunking.2) (2026-08-22)


### Bug Fixes

* **fill:** refuse a document any failure cut short, not just the turn cap ([787607f](https://github.com/hawkeyexl/docmeta/commit/787607ff11db786cf168e4c3d0c852c068cd55d8))

# [4.0.0-fill-local-and-chunking.1](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v4.0.0-fill-local-and-chunking.1) (2026-08-22)


* feat(fill)!: send the whole document, and add --local ([a92953e](https://github.com/hawkeyexl/docmeta/commit/a92953e3c8d8e6ed1fae1fada47a2ca9c56247f2)), closes [97-#99](https://github.com/97-/issues/99)


### Bug Fixes

* **extractors:** stop a BOM shifting the columns HTML reports ([#100](https://github.com/hawkeyexl/docmeta/issues/100)) ([e1a1483](https://github.com/hawkeyexl/docmeta/commit/e1a1483a2ad6595c5b5d3ce4301babf4d45bebde)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99)


### Features

* **extractors:** read and write DITA prolog metadata ([#99](https://github.com/hawkeyexl/docmeta/issues/99)) ([d56cc84](https://github.com/hawkeyexl/docmeta/commit/d56cc84c13a0069e232be4b210ce0e23f7a7ccdd))
* **extractors:** write metadata back to HTML ([#97](https://github.com/hawkeyexl/docmeta/issues/97)) ([43a9b0e](https://github.com/hawkeyexl/docmeta/commit/43a9b0e33aecbf6580732fe3ccfef84ed223f3db)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99) [#62](https://github.com/hawkeyexl/docmeta/issues/62)
* **extractors:** write metadata back to XML ([#98](https://github.com/hawkeyexl/docmeta/issues/98)) ([c2036e3](https://github.com/hawkeyexl/docmeta/commit/c2036e37b84f1acb4c0c45cc55118d2c7b0c79c1))


### BREAKING CHANGES

* `--max-cost-usd` and the `fill.maxCostUsd` config key are
removed. Use `--max-turns` / `fill.maxTurns` to bound a run, or `--local`, which
costs nothing.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

# [3.14.0-dita-write.1](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v3.14.0-dita-write.1) (2026-08-22)


### Features

* **extractors:** read and write DITA prolog metadata ([62ace6a](https://github.com/hawkeyexl/docmeta/commit/62ace6a2518c4c663b7a352f052e0ca123d0e4f0))
* **extractors:** write metadata back to HTML ([#97](https://github.com/hawkeyexl/docmeta/issues/97)) ([43a9b0e](https://github.com/hawkeyexl/docmeta/commit/43a9b0e33aecbf6580732fe3ccfef84ed223f3db)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99) [#62](https://github.com/hawkeyexl/docmeta/issues/62)
* **extractors:** write metadata back to XML ([#98](https://github.com/hawkeyexl/docmeta/issues/98)) ([c2036e3](https://github.com/hawkeyexl/docmeta/commit/c2036e37b84f1acb4c0c45cc55118d2c7b0c79c1))

# [3.14.0-xml-write.1](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v3.14.0-xml-write.1) (2026-08-22)


### Features

* **extractors:** write metadata back to HTML ([#97](https://github.com/hawkeyexl/docmeta/issues/97)) ([43a9b0e](https://github.com/hawkeyexl/docmeta/commit/43a9b0e33aecbf6580732fe3ccfef84ed223f3db)), closes [#99](https://github.com/hawkeyexl/docmeta/issues/99) [#62](https://github.com/hawkeyexl/docmeta/issues/62)
* **extractors:** write metadata back to XML ([8a1ba20](https://github.com/hawkeyexl/docmeta/commit/8a1ba20f7c40d1390a0a4325047abf736367b987))

# [3.14.0-html-write.1](https://github.com/hawkeyexl/docmeta/compare/v3.13.0...v3.14.0-html-write.1) (2026-08-21)


### Features

* **extractors:** write metadata back to HTML ([f085872](https://github.com/hawkeyexl/docmeta/commit/f0858726313359e6754fbb7f9d478c3ec5613326))

# [3.13.0](https://github.com/hawkeyexl/docmeta/compare/v3.12.1...v3.13.0) (2026-08-21)


### Features

* **schemas:** report metadata coverage with `docmeta schemas infer` ([#96](https://github.com/hawkeyexl/docmeta/issues/96)) ([88492bb](https://github.com/hawkeyexl/docmeta/commit/88492bb9b1e59c749c17b33569a8f3d34aae2f26))

## [3.12.1](https://github.com/hawkeyexl/docmeta/compare/v3.12.0...v3.12.1) (2026-08-20)


### Bug Fixes

* proposal 0013 cleanup — dead code, the unpopulated `col`, strict config keys ([#92](https://github.com/hawkeyexl/docmeta/issues/92)) ([1dde5b9](https://github.com/hawkeyexl/docmeta/commit/1dde5b9f54e1c1f938a86e4c7ea670554d96e832)), closes [#84](https://github.com/hawkeyexl/docmeta/issues/84)

# [3.12.0](https://github.com/hawkeyexl/docmeta/compare/v3.11.1...v3.12.0) (2026-08-20)


### Features

* **schemas:** publish the built-in schemas at stable URLs ([#91](https://github.com/hawkeyexl/docmeta/issues/91)) ([a9df163](https://github.com/hawkeyexl/docmeta/commit/a9df1632d9362f019dcfe14b7bc4f0a5a0033ef8))

## [3.11.1](https://github.com/hawkeyexl/docmeta/compare/v3.11.0...v3.11.1) (2026-08-20)


### Bug Fixes

* **schemas:** strip a leading BOM before parsing, never before hashing ([#94](https://github.com/hawkeyexl/docmeta/issues/94)) ([cde18dc](https://github.com/hawkeyexl/docmeta/commit/cde18dc7d3aef9d76ce77ce00388cc85f6b70d20))

# [3.11.0](https://github.com/hawkeyexl/docmeta/compare/v3.10.0...v3.11.0) (2026-08-20)


### Features

* **schemas:** let a repo constrain what a document's `$schema` may name ([#88](https://github.com/hawkeyexl/docmeta/issues/88)) ([214bbaa](https://github.com/hawkeyexl/docmeta/commit/214bbaa05498b4a802734c27d14d1677200b3242)), closes [#74](https://github.com/hawkeyexl/docmeta/issues/74) [#73](https://github.com/hawkeyexl/docmeta/issues/73)

# [3.10.0](https://github.com/hawkeyexl/docmeta/compare/v3.9.1...v3.10.0) (2026-08-20)


### Features

* **cli:** one input and output surface across validate, get, and fill ([#86](https://github.com/hawkeyexl/docmeta/issues/86)) ([7ecde9b](https://github.com/hawkeyexl/docmeta/commit/7ecde9bbf20c8154adebadb0565fd02c50cc24bd))

## [3.9.1](https://github.com/hawkeyexl/docmeta/compare/v3.9.0...v3.9.1) (2026-08-20)


### Bug Fixes

* **cli:** usage errors exit 2, and two adjacent output bugs ([#84](https://github.com/hawkeyexl/docmeta/issues/84)) ([6fed95a](https://github.com/hawkeyexl/docmeta/commit/6fed95af39c8cba6da249fc4a52c112981fb67b7))

# [3.9.0](https://github.com/hawkeyexl/docmeta/compare/v3.8.0...v3.9.0) (2026-08-20)


### Features

* **schemas:** vendor a remote schema into the repository and pin it ([#82](https://github.com/hawkeyexl/docmeta/issues/82)) ([ee70724](https://github.com/hawkeyexl/docmeta/commit/ee70724e9cb78c0b99b52baf499c019f2bd70d53))

# [3.8.0](https://github.com/hawkeyexl/docmeta/compare/v3.7.1...v3.8.0) (2026-08-20)


### Bug Fixes

* **schemas:** three schema-loading fixes — relative config refs, --offline dedup, future cache mtime ([#83](https://github.com/hawkeyexl/docmeta/issues/83)) ([92fc048](https://github.com/hawkeyexl/docmeta/commit/92fc048e39795a5f46d7df3f6635c208500127fa))


### Features

* **schemas:** cache fetched schemas across runs, and add --offline ([#81](https://github.com/hawkeyexl/docmeta/issues/81)) ([0b9a6d3](https://github.com/hawkeyexl/docmeta/commit/0b9a6d39bfc7aefca50e882cf038d2d4f552168f))

## [3.7.1](https://github.com/hawkeyexl/docmeta/compare/v3.7.0...v3.7.1) (2026-08-19)


### Bug Fixes

* **schemas:** reject a fetched payload that constrains nothing ([#80](https://github.com/hawkeyexl/docmeta/issues/80)) ([ad60b70](https://github.com/hawkeyexl/docmeta/commit/ad60b70b7add86f4be179d4e4abc443540e6a49e))

# [3.7.0](https://github.com/hawkeyexl/docmeta/compare/v3.6.0...v3.7.0) (2026-08-19)


### Features

* **reporters:** add SARIF and JUnit output ([#79](https://github.com/hawkeyexl/docmeta/issues/79)) ([bc01a59](https://github.com/hawkeyexl/docmeta/commit/bc01a59e737705b876bbbd2b155ba55179b1321f))

# [3.6.0](https://github.com/hawkeyexl/docmeta/compare/v3.5.0...v3.6.0) (2026-08-19)


### Features

* **cli:** honor .gitignore when walking directories and globs ([#77](https://github.com/hawkeyexl/docmeta/issues/77)) ([1f501ae](https://github.com/hawkeyexl/docmeta/commit/1f501aeee734384185f95fbd140a6ab8dd56953a))

# [3.5.0](https://github.com/hawkeyexl/docmeta/compare/v3.4.2...v3.5.0) (2026-08-19)


### Features

* **validate:** add a baseline so a standard can tighten today ([#76](https://github.com/hawkeyexl/docmeta/issues/76)) ([10421ac](https://github.com/hawkeyexl/docmeta/commit/10421ac7605208a4cb15e2933f50ed5abf7eb723))

## [3.4.2](https://github.com/hawkeyexl/docmeta/compare/v3.4.1...v3.4.2) (2026-08-19)


### Bug Fixes

* **config:** discover docmeta.config.yaml in ancestor directories ([#74](https://github.com/hawkeyexl/docmeta/issues/74)) ([8da9b0e](https://github.com/hawkeyexl/docmeta/commit/8da9b0e146aab3f08a9250e7d81835f55b552517))

## [3.4.1](https://github.com/hawkeyexl/docmeta/compare/v3.4.0...v3.4.1) (2026-08-18)


### Bug Fixes

* **cli:** treat an empty input set as an error, not success ([#73](https://github.com/hawkeyexl/docmeta/issues/73)) ([d448b81](https://github.com/hawkeyexl/docmeta/commit/d448b813d3df81d2d01233b474b4776be68ce149))

# [3.4.0](https://github.com/hawkeyexl/docmeta/compare/v3.3.0...v3.4.0) (2026-08-11)


### Features

* **schemas:** add built-in Docusaurus 3.10 front matter schemas ([#67](https://github.com/hawkeyexl/docmeta/issues/67)) ([2d308f1](https://github.com/hawkeyexl/docmeta/commit/2d308f15422e3fb37cacc8d4dc4b5c9295273c48))

# [3.3.0](https://github.com/hawkeyexl/docmeta/compare/v3.2.2...v3.3.0) (2026-08-11)


### Features

* **fill:** name the local model by its catalog alias ([#68](https://github.com/hawkeyexl/docmeta/issues/68)) ([cebded8](https://github.com/hawkeyexl/docmeta/commit/cebded8c686c04bdc0d17c9e998e4b50aa30f8d3))

## [3.2.2](https://github.com/hawkeyexl/docmeta/compare/v3.2.1...v3.2.2) (2026-08-10)


### Bug Fixes

* **validator:** compile each schema once, keyed by ref and by $id ([#65](https://github.com/hawkeyexl/docmeta/issues/65)) ([1462b6d](https://github.com/hawkeyexl/docmeta/commit/1462b6d921b029154ef96728dfec78f7c6c8a11b))

## [3.2.1](https://github.com/hawkeyexl/docmeta/compare/v3.2.0...v3.2.1) (2026-08-10)


### Bug Fixes

* **fill:** make schema-set order irrelevant to what `fill` proposes ([#64](https://github.com/hawkeyexl/docmeta/issues/64)) ([4c14a39](https://github.com/hawkeyexl/docmeta/commit/4c14a39e468abf5fab04a4e68154f093b65dddcd))

# [3.2.0](https://github.com/hawkeyexl/docmeta/compare/v3.1.0...v3.2.0) (2026-08-10)


### Features

* **fill:** detect an inference provider instead of assuming anthropic ([#62](https://github.com/hawkeyexl/docmeta/issues/62)) ([2f60978](https://github.com/hawkeyexl/docmeta/commit/2f60978e9ec3c5c872fd33d9714773f77ab6429f))

# [3.1.0](https://github.com/hawkeyexl/docmeta/compare/v3.0.1...v3.1.0) (2026-08-10)


### Features

* **extractors:** read .dita and .ditamap as XML ([#63](https://github.com/hawkeyexl/docmeta/issues/63)) ([09a8e22](https://github.com/hawkeyexl/docmeta/commit/09a8e22f71bc20938704474d9b5173d9e420732e))

## [3.0.1](https://github.com/hawkeyexl/docmeta/compare/v3.0.0...v3.0.1) (2026-08-10)


### Bug Fixes

* **schemas:** require `type` on the Diataxis vocabulary ([#61](https://github.com/hawkeyexl/docmeta/issues/61)) ([f7e611b](https://github.com/hawkeyexl/docmeta/commit/f7e611bafcdd6c9b3888a6a7f6e3cda5c9e7a115))

# [3.0.0](https://github.com/hawkeyexl/docmeta/compare/v2.0.0...v3.0.0) (2026-08-10)


### Features

* **schemas:** add a built-in Good Docs Project vocabulary ([#60](https://github.com/hawkeyexl/docmeta/issues/60)) ([4a3ea3b](https://github.com/hawkeyexl/docmeta/commit/4a3ea3b6b22c3706558268e66dc842a668817ede))


### BREAKING CHANGES

* **schemas:** `tgdp:templates:1.0` requires `type`. A document with no
`type` now fails against it where an earlier build of this branch passed.
Nothing released is affected, since the schema ships for the first time in
this change.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

# [2.0.0](https://github.com/hawkeyexl/docmeta/compare/v1.4.1...v2.0.0) (2026-08-09)


* feat(schemas)!: add built-in Diataxis and Seven-Action vocabularies ([#56](https://github.com/hawkeyexl/docmeta/issues/56)) ([057f007](https://github.com/hawkeyexl/docmeta/commit/057f0078a466f7c381bd880f9bb3cde86aeeaa75))


### BREAKING CHANGES

* the `DEFAULT_SCHEMA` export is removed from the package
entry point. Use `DEFAULT_SCHEMAS`, which is a `readonly string[]` holding
the built-in default set rather than a single schema id.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

* fix(schemas): freeze the exported default set

`DEFAULT_SCHEMAS` is part of the package entry point, and `readonly
string[]` is a compile-time constraint only — a JS consumer, or a TS one
casting it, could push onto the shared array and change the default for
every later resolution in a long-lived process. Freeze it, and cover both
halves: the export throws on mutation, and `resolveSchemaSet` keeps
handing back a fresh array callers may edit freely.

Also names the default *set* where docs/schemas/index.mdx still read as
though the fallback were OKF alone.
* `docmeta fill` now proposes an `action` value for every
document by default. Seven-Action is in the built-in default set, and
`fill` treats any schema property a document lacks as fillable regardless
of whether it is required — so a bare `docmeta fill` makes an inference
call per file. A document that already has an `action` meaning something
else is worse off: an invalid value is a candidate for *replacement*, and
fill writes to disk unless `--dry-run` is passed. To opt out, list the
schemas you want under `schemas:` in docmeta.config.yaml; that replaces
the default set entirely.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

## [1.4.1](https://github.com/hawkeyexl/docmeta/compare/v1.4.0...v1.4.1) (2026-08-04)


### Bug Fixes

* **docs:** repair frontmatter broken by the em-dash cleanup ([#54](https://github.com/hawkeyexl/docmeta/issues/54)) ([b1219d4](https://github.com/hawkeyexl/docmeta/commit/b1219d40bee004d144f58edcbfcca1d9d0ed1840)), closes [#52](https://github.com/hawkeyexl/docmeta/issues/52)

# [1.4.0](https://github.com/hawkeyexl/docmeta/compare/v1.3.0...v1.4.0) (2026-08-04)


### Features

* **cli:** add a fill subcommand that infers metadata behind a confidence gate ([#52](https://github.com/hawkeyexl/docmeta/issues/52)) ([dc341ab](https://github.com/hawkeyexl/docmeta/commit/dc341ab547cb7ae455b6432233b79e647bad264f))

# [1.3.0](https://github.com/hawkeyexl/docmeta/compare/v1.2.0...v1.3.0) (2026-07-21)


### Features

* **api:** export the frontmatter extractor ([#42](https://github.com/hawkeyexl/docmeta/issues/42)) ([2d6d212](https://github.com/hawkeyexl/docmeta/commit/2d6d21265e71cd0caa675e401a41c3feadc9e662))

# [1.3.0-docevals-builtin-schema.2](https://github.com/hawkeyexl/docmeta/compare/v1.3.0-docevals-builtin-schema.1...v1.3.0-docevals-builtin-schema.2) (2026-07-21)


### Bug Fixes

* **schemas:** correct stale key name in docevals reference; tighten llm allOf guard ([d3151fc](https://github.com/hawkeyexl/docmeta/commit/d3151fc11385f47a8936fb51a769127b67e0d499)), closes [#42](https://github.com/hawkeyexl/docmeta/issues/42)

# [1.3.0-docevals-builtin-schema.1](https://github.com/hawkeyexl/docmeta/compare/v1.2.0...v1.3.0-docevals-builtin-schema.1) (2026-07-21)


### Features

* **schemas:** add docevals:frontmatter:0.1 built-in and export extractFrontmatter ([99f7b11](https://github.com/hawkeyexl/docmeta/commit/99f7b1148ce71914c6684acf6a6c89f2dc334f81))
* **schemas:** add dockg:frontmatter:0.1 built-in schema ([7259f2b](https://github.com/hawkeyexl/docmeta/commit/7259f2b4d083a114797f0236efbd8e60681255be))

# [1.2.0](https://github.com/hawkeyexl/docmeta/compare/v1.1.0...v1.2.0) (2026-07-07)


### Bug Fixes

* **extractors:** correct TOML nested-key line map and rst fence fallback ([c8cdcb5](https://github.com/hawkeyexl/docmeta/commit/c8cdcb59ab45b29e11f7a7b177978b9a05f94ad4))
* **extractors:** recover AsciiDoc title after an unterminated fence ([f3a8bc8](https://github.com/hawkeyexl/docmeta/commit/f3a8bc8956932d9c44ad4c6186fd19c795b4ffab))
* **extractors:** reject a non-object frontmatter root ([84f8366](https://github.com/hawkeyexl/docmeta/commit/84f8366427f0083086097ead418aa94a9bda09cf))


### Features

* **extractors:** add TOML and JSON frontmatter support ([9089ddc](https://github.com/hawkeyexl/docmeta/commit/9089ddc1e71edf2a583e96a200fbf1813a2475ca))

# [1.1.0](https://github.com/hawkeyexl/docmeta/compare/v1.0.0...v1.1.0) (2026-06-27)


### Bug Fixes

* **get:** guard nested lookups against inherited props; address review nits ([c0fb28f](https://github.com/hawkeyexl/docmeta/commit/c0fb28f0296a2f918c7f91fc7ec4dbeba257aeab))


### Features

* **get:** resolve nested fields via dot-notation and JSON Pointer ([ae16994](https://github.com/hawkeyexl/docmeta/commit/ae16994bd64bf1b648ab9ea08043a818aa5825f7))

# [1.0.0](https://github.com/hawkeyexl/docmeta/compare/v0.1.0...v1.0.0) (2026-06-27)


* feat!: raise minimum Node to 24 and restore commander 15 ([f62532a](https://github.com/hawkeyexl/docmeta/commit/f62532af74c384f1871ec8e0f315b0f775346092))


### Bug Fixes

* **deps:** keep Node 20 support and repair lockfile sync for CI ([fab363e](https://github.com/hawkeyexl/docmeta/commit/fab363e999347804fe6093161c719b57836605bf))
* **extractors:** don't annotate RST errors at line 1 when no docinfo ([c0fddc1](https://github.com/hawkeyexl/docmeta/commit/c0fddc104c15790267f4d675c06e3f61b4f806b1))
* **extractors:** harden AsciiDoc frontmatter fallback and line mapping ([c7a4193](https://github.com/hawkeyexl/docmeta/commit/c7a4193d5db2fae08b3a7c3cd0ae82926094dd92))
* **extractors:** honor bare top-level keys in lineFor ([#7](https://github.com/hawkeyexl/docmeta/issues/7)) ([43c7eb0](https://github.com/hawkeyexl/docmeta/commit/43c7eb0071fbf718b95833e887fe5dc88fa0eb4d))
* **extractors:** validate RST title adornment char and length ([846b8bd](https://github.com/hawkeyexl/docmeta/commit/846b8bdb9889219f7242a774fda153271b304cc4))


### Features

* **cli:** unify get input handling with validate ([755dbfe](https://github.com/hawkeyexl/docmeta/commit/755dbfe7470f0b83680b528484c18408fb6d71e7))
* **core:** fetch and use externally-specified $schema URIs across dialects ([#8](https://github.com/hawkeyexl/docmeta/issues/8)) ([e775712](https://github.com/hawkeyexl/docmeta/commit/e77571278598eebab6e54f1f454e5a3ebac3c118))
* expose programmatic API via package exports and add CLI-reference drift check ([c92ab88](https://github.com/hawkeyexl/docmeta/commit/c92ab88b834dde1ccb20bad5df93769f4355d185))
* **extractors:** add AsciiDoc metadata support ([261c69b](https://github.com/hawkeyexl/docmeta/commit/261c69bff417c7b49dc58d1c9cd9796eca692ebf))
* **extractors:** add reStructuredText metadata support ([55ebdba](https://github.com/hawkeyexl/docmeta/commit/55ebdbae877ce62445c1ba78b6d66ec23dee94ec))
* **extractors:** add XML and HTML metadata support ([#5](https://github.com/hawkeyexl/docmeta/issues/5)) ([349b179](https://github.com/hawkeyexl/docmeta/commit/349b179fc5dadb7b79b01a4b72f1121196f6996f))
* **extractors:** extract the RST document title into metadata ([6b9d2ce](https://github.com/hawkeyexl/docmeta/commit/6b9d2ce8b3c3848866b4819e7d4da9626f09d910))


### BREAKING CHANGES

* docmeta now requires Node.js 24 or newer.

Verified with `npm ci`: typecheck, build and 124/124 tests pass; the
docs CLI-reference sync check passes.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
