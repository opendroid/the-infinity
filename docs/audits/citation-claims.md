# Citations against their abstracts

A screen of every citation in `content/nodes` against its arXiv abstract, for
[`LAUNCH.md`](../LAUNCH.md) §6. #562 read 20 citations by hand and found three on the wrong
topic; this reads all of them. The question for each (node, citation) pair is whether the
paper's abstract covers what the node uses it for. A `flag` or `weak` is for Ajay to confirm
or dismiss; a follow-up issue fixes the ones he confirms. Nothing here changes a citation.

The screen is split at an id. Nodes before `lottery-ticket-hypothesis` are #582 and are below;
nodes from it onward are #583, which adds its own section to this file.

## Method

**Evidence.** Each verdict rests on the paper's arXiv abstract and nothing else, read against
the node's three bodies (intuition, engineer, math). Not the paper's body, and not anyone's
memory of the paper. An abstract is less than its paper, so the rule leans one way: where the
abstract is silent but the title and abstract together make support plausible, the verdict is
`weak`, not `flag`.

The abstracts come from the `citation-abstracts` artifact (#581):

| | |
|---|---|
| Workflow run | [47966620068](https://github.com/opendroid/the-infinity/actions/runs/47966620068) |
| Artifact | `citation-abstracts`, id 16126271182 |
| `generated_at` | `2026-12-08T01:56:57.226Z` |
| Papers | 485, with 0 in `missing` |

Neither the artifact nor the abstracts are committed.

**Verdicts.** Four, as #582 defines them:

- **`supports`**: the abstract is about the node's core idea or a central claim the node makes.
  The reason is left empty.
- **`weak`**: the paper is related, but its abstract does not carry the claim the node leans on
  it for.
- **`flag`**: the abstract is about something else. The paper is real and the topic is wrong.
- **`no-abstract`**: the ref is in the artifact's `missing` list. No ref was, so no row has it.

A `weak` or `flag` reason names the node's claim and what the abstract is actually about.

**Where the line between `weak` and `flag` was drawn.** `flag` was kept for a paper whose
abstract touches neither the node's concept nor a mechanism the node describes, so that the two
share only a broad field: a code pretraining corpus cited for code search, or noise-contrastive
estimation cited for hidden Markov models. A paper on the same mechanism at a different stage
(training energy cited for inference energy), a survey whose scope contains the concept without
naming it, and a system that uses the concept without describing it are all `weak`. A `supports`
needs the abstract itself to carry the idea. A famous paper whose abstract never mentions the
thing it is cited for, such as the Transformer for causal masking, is `weak` even where the
body almost certainly covers it.

**Who read it.** A Claude Code session read every pair, with no paid API call (CLAUDE.md §3).
The 20 pairs Ajay judged on #562 were judged blind, before #562 or its comments were opened.
One thing leaked: the list of open issues this session read to choose its work showed #580's
title, which names three nodes (`model-card`, `expectation-maximization`, `self-play`), though
not which of their citations it means. #580 itself was not opened.
The PR that adds this section compares the verdicts with his.

Coverage is checked rather than asserted. This exits 0 only when the rows below are exactly the
(node, ref) pairs in `content/nodes` for nodes before the bound, each once, each with one of the
four verdicts:

```zsh
node web/scripts/audit-citation-coverage.mjs docs/audits/citation-claims.md --before lottery-ticket-hypothesis
```

## Nodes before `lottery-ticket-hypothesis` (#582)

**292 supports, 95 weak, 15 flag, 0 no-abstract**, over 402 citations of 241 nodes.

The 15 flags, for Ajay to confirm or dismiss first:

- `active-learning`: [arXiv:1206.5533](https://arxiv.org/abs/1206.5533)
- `annotation-quality`: [arXiv:2406.11794](https://arxiv.org/abs/2406.11794)
- `code-search`: [arXiv:2211.15533](https://arxiv.org/abs/2211.15533)
- `code-switching`: [arXiv:2003.11080](https://arxiv.org/abs/2003.11080)
- `context-compression`: [arXiv:2402.10171](https://arxiv.org/abs/2402.10171)
- `curriculum`: [arXiv:2305.16264](https://arxiv.org/abs/2305.16264)
- `dynamic-programming-inference`: [arXiv:1409.0473](https://arxiv.org/abs/1409.0473)
- `early-stopping`: [arXiv:1710.09412](https://arxiv.org/abs/1710.09412)
- `ensemble-methods`: [arXiv:1411.1792](https://arxiv.org/abs/1411.1792)
- `expectation-maximization`: [arXiv:1506.02142](https://arxiv.org/abs/1506.02142)
- `hidden-markov-model`: [arXiv:1206.6426](https://arxiv.org/abs/1206.6426)
- `hidden-markov-model`: [arXiv:1301.3781](https://arxiv.org/abs/1301.3781)
- `image-generation-evaluation`: [arXiv:2311.15127](https://arxiv.org/abs/2311.15127)
- `k-means-clustering`: [arXiv:1702.08734](https://arxiv.org/abs/1702.08734)
- `logical-constraint`: [arXiv:2306.08302](https://arxiv.org/abs/2306.08302)

| node | ref | verdict | reason |
|---|---|---|---|
| ablation | arXiv:1909.03004 | weak | The node leans on it for ablation: removing a component invalidates the tuning, and one-at-a-time removal misses interactions. The abstract is about reporting expected validation performance against hyperparameter-search budget when comparing models; ablation is not mentioned. |
| ablation | arXiv:2103.03098 | weak | The node's claim is about ablation design (re-tuning after removal, interactions). The abstract is about variance from data sampling, initialisation and hyperparameters in benchmark comparisons, not removing components. |
| accelerator-utilization | arXiv:2204.02311 | weak | The node defines model FLOPs utilisation and the 30–50% range. The abstract is about PaLM's scale and few-shot results; it says only that Pathways trains efficiently on 6144 TPU v4 chips, with no utilisation figure or metric. |
| accelerator-utilization | arXiv:2201.11990 | weak | The node's claim is utilisation and where the gap goes. The abstract describes MT-NLG's 3D-parallel training infrastructure and data curation, with no utilisation measurement. |
| action-chunking | arXiv:2304.13705 | supports |  |
| action-chunking | arXiv:2303.04137 | weak | The node is about predicting and executing chunks of actions. The abstract is about policies as conditional denoising diffusion; action sequences appear only as "receding horizon control" among its contributions. |
| activation-checkpointing | arXiv:1604.06174 | supports |  |
| activation-checkpointing | arXiv:2205.05198 | supports |  |
| activation-function | arXiv:1606.08415 | supports |  |
| activation-function | arXiv:2002.05202 | supports |  |
| activation-patching | arXiv:2202.05262 | supports |  |
| activation-patching | arXiv:2211.00593 | supports |  |
| activation-steering | arXiv:2308.10248 | supports |  |
| activation-steering | arXiv:2310.01405 | supports |  |
| active-learning | arXiv:1703.02910 | supports |  |
| active-learning | arXiv:1206.5533 | flag | The node cites it for active learning: choosing which points to label. The abstract is a practical guide to hyperparameters for gradient-based training of deep networks and never mentions label selection. |
| actor-critic | arXiv:1602.01783 | supports |  |
| actor-critic | arXiv:1506.02438 | supports |  |
| adam | arXiv:1412.6980 | supports |  |
| adam | arXiv:1904.09237 | supports |  |
| adamw | arXiv:1711.05101 | supports |  |
| adaptive-computation | arXiv:2207.07061 | supports |  |
| adaptive-computation | arXiv:2403.02419 | weak | The node is about varying compute per input by difficulty. The abstract is about how majority-vote accuracy scales with the number of LM calls, with easy and hard queries responding differently; it is related but does not allocate compute per input. |
| advantage-estimation | arXiv:1506.02438 | supports |  |
| advantage-estimation | arXiv:1707.06347 | weak | The node is about estimating the advantage and the λ bias-variance trade. The abstract introduces PPO's clipped surrogate objective and never mentions advantage estimation. |
| adversarial-example | arXiv:1312.6199 | supports |  |
| adversarial-example | arXiv:1412.6572 | supports |  |
| adversarial-example | arXiv:1905.02175 | supports |  |
| adversarial-training | arXiv:1706.06083 | supports |  |
| agent-evaluation | arXiv:2406.12045 | supports |  |
| agent-evaluation | arXiv:2310.06770 | supports |  |
| agent-memory | arXiv:2310.08560 | supports |  |
| agent-memory | arXiv:2304.03442 | supports |  |
| agentic-coding | arXiv:2405.15793 | supports |  |
| agentic-coding | arXiv:2310.06770 | supports |  |
| aleatoric-uncertainty | arXiv:1703.04977 | supports |  |
| alibi | arXiv:2108.12409 | supports |  |
| annotation-quality | arXiv:2406.11794 | flag | The node cites it for annotator disagreement and inter-annotator agreement as the ceiling on model scores. The abstract is DCLM, a testbed for curating pretraining corpora (deduplication, filtering, mixing); it has nothing on human labels or agreement. |
| any-to-any-model | arXiv:2405.09818 | supports |  |
| any-to-any-model | arXiv:2301.12597 | weak | The node is about one model that reads and writes every modality as tokens. The abstract is BLIP-2, which bridges a frozen image encoder to a frozen LLM for image-to-text, the bolted-on design the node contrasts with. |
| approximate-nearest-neighbor | arXiv:1603.09320 | supports |  |
| approximate-nearest-neighbor | arXiv:1702.08734 | supports |  |
| arithmetic-intensity | arXiv:2205.14135 | supports |  |
| arithmetic-intensity | arXiv:2007.00072 | supports |  |
| arithmetic-intensity | arXiv:2211.05102 | weak | The node's claim is the roofline: operations per byte decide whether a kernel is memory- or compute-bound. The abstract is about partitioning large-model inference on TPU v4 for latency and MFU; it mentions int8 weights but not arithmetic intensity. |
| attention | arXiv:1409.0473 | supports |  |
| attention | arXiv:1508.04025 | supports |  |
| attention | arXiv:1706.03762 | supports |  |
| attention-sink | arXiv:2309.17453 | supports |  |
| audio-generation | arXiv:2301.11325 | supports |  |
| audio-generation | arXiv:2209.03143 | supports |  |
| audio-visual-learning | arXiv:2104.11178 | supports |  |
| audio-visual-learning | arXiv:2103.00020 | weak | The node is about the free correspondence between a video's audio and its pixels. The abstract is CLIP, contrastive pretraining on image–caption pairs; the objective is analogous but there is no audio. |
| autoencoder | arXiv:2111.06377 | supports |  |
| automatic-speech-recognition | arXiv:2212.04356 | supports |  |
| automatic-speech-recognition | arXiv:1508.01211 | supports |  |
| autoregressive-decoding | arXiv:2005.14165 | weak | The node is about the token-by-token decoding loop and why it is memory-bound. The abstract is GPT-3's few-shot results; it calls the model autoregressive and says nothing about decoding. |
| autoregressive-decoding | arXiv:2211.05102 | supports |  |
| autotuning | arXiv:2006.06762 | supports |  |
| autotuning | arXiv:1805.08166 | supports |  |
| backdoor-attack | arXiv:1708.06733 | supports |  |
| backpropagation | arXiv:1502.05767 | supports |  |
| batch-inference | arXiv:2309.06180 | weak | The node is about offline batch scoring where only throughput matters. The abstract is vLLM's KV-cache paging for online serving at fixed latency; it supports the batching-raises-throughput point but not the offline setting. |
| batch-inference | arXiv:2205.02302 | weak | The node's claim is that batch inference is a data pipeline problem (partitioning, retries, idempotency). The abstract is a general MLOps overview and definition; batch scoring is not mentioned. |
| batch-normalization | arXiv:1502.03167 | supports |  |
| batch-normalization | arXiv:1607.06450 | supports |  |
| batch-size | arXiv:1706.02677 | supports |  |
| batch-size | arXiv:1812.06162 | supports |  |
| batch-size | arXiv:1609.04836 | supports |  |
| bayesian-inference | arXiv:1506.02142 | supports |  |
| bayesian-inference | arXiv:1312.6114 | supports |  |
| bayesian-neural-network | arXiv:1506.02142 | supports |  |
| bayesian-neural-network | arXiv:2002.02405 | supports |  |
| beam-search | arXiv:1908.10090 | supports |  |
| beam-search | arXiv:2010.02650 | supports |  |
| beam-search-tradeoffs | arXiv:2010.02650 | supports |  |
| beam-search-tradeoffs | arXiv:1808.10006 | supports |  |
| bellman-equation | arXiv:1312.5602 | weak | The node is about the Bellman equation itself, its discount and its contraction. The abstract is DQN learning Atari control from pixels with a Q-learning variant; the equation is implied, not discussed. |
| bellman-equation | arXiv:1506.02438 | weak | The node's claim is the Bellman recursion and why γ < 1 makes it a contraction. The abstract is about variance reduction for policy gradients with a TD(λ)-like advantage estimator and trust regions. |
| benchmark-contamination | arXiv:2311.04850 | supports |  |
| benchmark-contamination | arXiv:2403.07974 | supports |  |
| bias-mitigation | arXiv:1610.02413 | supports |  |
| bias-mitigation | arXiv:1607.06520 | supports |  |
| bias-variance-tradeoff | arXiv:1812.11118 | supports |  |
| bias-variance-tradeoff | arXiv:1611.03530 | weak | The node leans on it for the bias-variance decomposition and double descent. The abstract shows networks fit random labels yet generalise, a generalisation puzzle, but it does not address the bias-variance curve. |
| byte-pair-encoding | arXiv:1508.07909 | supports |  |
| byte-pair-encoding | arXiv:1909.03341 | supports |  |
| calibration | arXiv:2207.05221 | supports |  |
| calibration | arXiv:2303.08774 | weak | The node cites it for RLHF damaging calibration. The abstract is GPT-4's capabilities and predictable scaling, and says post-training improves factuality; calibration is not mentioned. |
| calibration | arXiv:1706.04599 | supports |  |
| canary-rollout | arXiv:2103.03098 | weak | The node's claim is that a small canary slice is noisy and alert thresholds need to account for it. The abstract is about variance in ML benchmark comparisons; the detection-error point is analogous but not about deployment. |
| canary-rollout | arXiv:2003.05155 | weak | The node is about canary deployment and its detection arithmetic. The abstract is CRISP-ML(Q), a six-phase ML process model with QA; monitoring is one phase, and canaries are not mentioned. |
| candidate-generation | arXiv:1906.00091 | weak | The node is about the cheap retrieval stage whose recall caps a recommender. The abstract is DLRM, a ranking model with embedding tables and its parallelisation; candidate retrieval is not discussed. |
| carbon-accounting | arXiv:2104.10350 | supports |  |
| carbon-accounting | arXiv:2211.02001 | supports |  |
| catastrophic-forgetting | arXiv:1802.07569 | supports |  |
| causal-discovery | arXiv:1803.01422 | supports |  |
| causal-discovery | arXiv:1309.6779 | supports |  |
| causal-inference | arXiv:2002.02770 | supports |  |
| causal-inference | arXiv:2102.11107 | supports |  |
| causal-masking | arXiv:1706.03762 | weak | The node is about masking future positions in decoder attention. The abstract introduces the Transformer for translation and never mentions masking, though the paper's decoder plausibly uses it. |
| certified-robustness | arXiv:1902.02918 | supports |  |
| chain-of-thought | arXiv:2201.11903 | supports |  |
| chain-of-thought | arXiv:2305.04388 | supports |  |
| checkpointing-strategy | arXiv:2010.08679 | supports |  |
| checkpointing-strategy | arXiv:2310.12670 | supports |  |
| chunking | arXiv:2004.04906 | weak | The node is about choosing the retrieval unit and its size. The abstract is dense dual-encoder passage retrieval beating BM25; it retrieves passages but does not study how to chunk them. |
| chunking | arXiv:2307.03172 | weak | The node's claim is that oversized chunks bury the answer. The abstract shows LMs use information in the middle of long contexts poorly, which is related, but it is about context position, not chunking. |
| classifier-free-guidance | arXiv:2207.12598 | supports |  |
| clip | arXiv:2103.00020 | supports |  |
| code-generation | arXiv:2107.03374 | supports |  |
| code-generation | arXiv:2108.07732 | supports |  |
| code-search | arXiv:2102.04664 | weak | The node is about searching a codebase, structure against semantics. The abstract is CodeXGLUE, a 10-task code benchmark; code search may be one of the tasks, but the abstract names none of them. |
| code-search | arXiv:2211.15533 | flag | The node cites it for code search: symbol indices narrowing candidates and semantic ranking within them. The abstract is The Stack, a 3.1 TB permissively licensed pretraining corpus, its governance and deduplication; retrieval over a codebase is not its subject. |
| code-switching | arXiv:2003.11080 | flag | The node is about switching languages mid-utterance and how to evaluate it. The abstract is XTREME, a benchmark of cross-lingual transfer across 40 languages with monolingual inputs; mixed-language input is not mentioned. |
| cold-start | arXiv:1606.07792 | weak | The node is about recommending for new users and items with no history. The abstract is Wide & Deep, combining memorisation and generalisation in a recommender; it notes sparse interactions but not cold start or content fallback. |
| collaborative-filtering | arXiv:1708.05031 | supports |  |
| collaborative-filtering | arXiv:1907.06902 | weak | The node is about collaborative filtering's low-rank assumption and implicit signal. The abstract is a reproducibility study finding neural top-n recommenders lose to simple neighbour baselines; it does not carry the node's claims. |
| collective-communication | arXiv:1802.05799 | supports |  |
| compilation-cache | arXiv:2006.06762 | weak | The node is about caching compiled kernels and what the cache key must contain. The abstract is Ansor's search for fast tensor programs; it shows compilation is costly but says nothing about caching it. |
| compression-quality-tradeoff | arXiv:2103.13630 | weak | The node's claim is that compression quality falls off a cliff that aggregate scores and perplexity hide. The abstract is a general survey of quantisation methods and their memory and latency savings. |
| compute-optimal-training | arXiv:2203.15556 | supports |  |
| computer-use | arXiv:2404.07972 | supports |  |
| computer-use | arXiv:2307.13854 | supports |  |
| conditional-computation | arXiv:1511.06297 | supports |  |
| conditional-computation | arXiv:1308.3432 | supports |  |
| conditional-random-field | arXiv:1508.01991 | supports |  |
| conditional-random-field | arXiv:1603.01360 | supports |  |
| conformal-prediction | arXiv:2107.07511 | supports |  |
| conformal-prediction | arXiv:1905.02928 | supports |  |
| confounding | arXiv:2002.02770 | weak | The node is about confounders, colliders, Simpson's paradox and back-door adjustment. The abstract is a broad survey of potential-outcome causal effect estimation; confounding is not named. |
| connectionist-temporal-classification | arXiv:1412.5567 | weak | The node is about CTC's blank symbol and sum over alignments. The abstract is Deep Speech's end-to-end recogniser and data synthesis; it does not mention CTC or alignment. |
| connectionist-temporal-classification | arXiv:1211.3711 | supports |  |
| constitutional-ai | arXiv:2212.08073 | supports |  |
| constrained-decoding | arXiv:2307.09702 | supports |  |
| contact-dynamics | arXiv:1808.00177 | weak | The node's claim is that contact discontinuities make simulators disagree with reality. The abstract is sim-to-real dexterous manipulation by randomising physics such as friction; contact is implied but not analysed. |
| context-compression | arXiv:2402.10171 | flag | The node cites it for compressing context before the model reads it. The abstract is about continual pretraining data to extend a model's context to 128K tokens, which lengthens the window rather than shortening what goes in it. |
| context-compression | arXiv:2307.03172 | weak | The node is about compressing context. The abstract shows models use the middle of long contexts poorly, a motivation for compression but not compression itself. |
| context-window | arXiv:1901.02860 | supports |  |
| context-window | arXiv:2004.05150 | supports |  |
| context-window | arXiv:2306.15595 | supports |  |
| continual-learning | arXiv:1802.07569 | supports |  |
| continual-learning | arXiv:1904.07734 | supports |  |
| continuous-batching | arXiv:2309.06180 | weak | The node is about iteration-level scheduling that refills a batch as sequences finish. The abstract is PagedAttention's KV-cache paging, which the node calls its partner; it raises batch size but does not describe continuous batching. |
| contrastive-learning | arXiv:1807.03748 | supports |  |
| contrastive-learning | arXiv:2002.05709 | supports |  |
| convexity | arXiv:1412.0233 | supports |  |
| convexity | arXiv:1712.09913 | supports |  |
| convolutional-network | arXiv:1512.03385 | weak | The node's claim is weight sharing and locality, and why parameter count is independent of resolution. The abstract is ResNet's residual connections for training very deep networks; convolution's properties are not discussed. |
| convolutional-network | arXiv:1608.06993 | weak | The node is about what a convolution assumes and buys. The abstract is DenseNet's dense connectivity between layers; it is a convolutional network but says nothing about weight sharing or locality. |
| counterfactual | arXiv:1703.06856 | supports |  |
| credit-assignment | arXiv:1806.07857 | supports |  |
| credit-assignment | arXiv:1506.02438 | weak | The node is about assigning a delayed reward to earlier actions. The abstract is about reducing policy-gradient variance with an advantage estimator and trust regions; delayed reward is not its framing. |
| cross-attention | arXiv:1706.03762 | supports |  |
| cross-entropy-loss | arXiv:1312.3005 | weak | The node is about the cross-entropy loss, its gradient with softmax and perplexity. The abstract is the One Billion Word benchmark corpus; it reports perplexity and cross-entropy reductions but does not discuss the loss. |
| cross-lingual-transfer | arXiv:1906.01502 | supports |  |
| cross-lingual-transfer | arXiv:2003.11080 | supports |  |
| cross-modal-retrieval | arXiv:2103.00020 | supports |  |
| cross-modal-retrieval | arXiv:2301.12597 | weak | The node is about retrieval across modalities in a shared embedding space and the modality gap. The abstract is BLIP-2's frozen-encoder pretraining for VQA and captioning; retrieval is not mentioned. |
| cross-validation | arXiv:2104.00673 | supports |  |
| curriculum | arXiv:2305.16264 | flag | The node cites it for curriculum learning, ordering examples from easy to hard. The abstract is about scaling laws under repeated data in data-constrained pretraining; ordering by difficulty is not its subject. |
| custom-kernel | arXiv:1802.04799 | weak | The node is about hand-writing kernels in block-level languages such as Triton. The abstract is TVM, an automated compiler that replaces hand-tuned kernels, the alternative the node contrasts with. |
| dangerous-capability-evaluation | arXiv:2403.13793 | supports |  |
| dangerous-capability-evaluation | arXiv:2212.09251 | weak | The node is about eliciting dangerous capabilities, where a negative result is a lower bound. The abstract is about LM-written evaluations of behaviours such as sycophancy and stated desire for power; it measures dispositions, not capabilities. |
| data-augmentation | arXiv:1710.09412 | supports |  |
| data-augmentation | arXiv:1805.09501 | supports |  |
| data-filtering | arXiv:2406.11794 | supports |  |
| data-filtering | arXiv:2101.00027 | weak | The node is about filtering a web crawl by heuristics and classifiers. The abstract is The Pile, a corpus assembled from 22 curated sources; it is about diversity of sources rather than filtering. |
| data-mixing | arXiv:2305.10429 | supports |  |
| data-parallelism | arXiv:2006.15704 | supports |  |
| data-poisoning | arXiv:2302.10149 | supports |  |
| data-provenance | arXiv:2310.20707 | supports |  |
| data-provenance | arXiv:2406.11794 | weak | The node is about recording where each document came from, and why that cannot be recovered later. The abstract is DCLM, a testbed for comparing curation strategies on a standard corpus; provenance is not discussed. |
| data-scaling-laws | arXiv:2305.16264 | supports |  |
| data-versioning | arXiv:2205.02302 | weak | The node is about naming and retrieving the exact data a run used. The abstract is a general MLOps overview and definition; data versioning is not mentioned. |
| data-versioning | arXiv:2011.09926 | weak | The node is about data versioning and content-addressed storage. The abstract surveys challenges at each stage of ML deployment in general; versioning is not named. |
| deceptive-alignment | arXiv:2401.05566 | supports |  |
| deceptive-alignment | arXiv:2209.00626 | supports |  |
| decision-tree | arXiv:2207.08815 | supports |  |
| decoder-only-transformer | arXiv:2005.14165 | supports |  |
| decoder-only-transformer | arXiv:2302.13971 | weak | The node is about the decoder-only architecture. The abstract is LLaMA's training on public data and benchmark results; the architecture is not described. |
| deduplication | arXiv:2107.06499 | supports |  |
| deep-ensemble | arXiv:1612.01474 | supports |  |
| deep-ensemble | arXiv:1906.02530 | supports |  |
| denoising-schedule | arXiv:2006.11239 | weak | The node is about choosing which noise levels to visit at sampling time. The abstract is DDPM's training objective and sample quality; the sampling schedule is not discussed. |
| denoising-schedule | arXiv:2011.13456 | supports |  |
| dense-retrieval | arXiv:2004.04906 | supports |  |
| determinism-and-reproducibility | arXiv:2003.12206 | weak | The node is about run-to-run nondeterminism (reduction order, atomics) and measuring seed variance. The abstract is the NeurIPS 2019 reproducibility programme: code policy, challenge and checklist. |
| determinism-and-reproducibility | arXiv:2402.15627 | weak | The node's claim is about nondeterministic kernels and the spread across reruns. The abstract is MegaScale's efficiency, fault tolerance and straggler mitigation at 10,000 GPUs; its "stability" means sustained throughput, not reproducibility. |
| differential-privacy | arXiv:1607.00133 | supports |  |
| diffusion-model | arXiv:2006.11239 | supports |  |
| dilated-convolution | arXiv:1803.01271 | weak | The node is about dilated convolutions and receptive fields that grow exponentially with depth. The abstract compares generic convolutional and recurrent sequence models; it notes longer effective memory but does not mention dilation. |
| direct-preference-optimization | arXiv:2305.18290 | supports |  |
| disaggregated-serving | arXiv:2401.09670 | supports |  |
| disaggregated-serving | arXiv:2311.18677 | supports |  |
| disparate-impact | arXiv:1808.00023 | supports |  |
| disparate-impact | arXiv:1908.09635 | weak | The node is about disparate impact and the four-fifths rule. The abstract is a broad survey and taxonomy of bias and fairness definitions; disparate impact is not named. |
| distribution-shift | arXiv:1906.02530 | supports |  |
| distribution-shift | arXiv:2012.07421 | supports |  |
| document-understanding | arXiv:1912.13318 | supports |  |
| document-understanding | arXiv:2110.08518 | supports |  |
| double-descent | arXiv:1912.02292 | supports |  |
| dp-sgd | arXiv:1607.00133 | supports |  |
| dp-sgd | arXiv:2007.14191 | supports |  |
| dropout | arXiv:1207.0580 | supports |  |
| dynamic-programming-inference | arXiv:1603.01360 | weak | The node is about Viterbi and the forward algorithm over a lattice. The abstract introduces a BiLSTM-CRF tagger for NER, which needs that inference, but it does not mention dynamic programming. |
| dynamic-programming-inference | arXiv:1409.0473 | flag | The node cites it for dynamic-programming inference (Viterbi, forward algorithm). The abstract is soft attention for neural machine translation, which replaces a fixed-length encoding; there is no lattice or dynamic programme. |
| early-exit | arXiv:2004.12993 | supports |  |
| early-exit | arXiv:1709.01686 | supports |  |
| early-stopping | arXiv:1611.03530 | weak | The node is about early stopping and the selection bias of a validation set. The abstract shows networks fit random labels despite regularisation; early stopping is not mentioned. |
| early-stopping | arXiv:1710.09412 | flag | The node cites it for early stopping and validation-set selection bias. The abstract is mixup, training on convex combinations of example pairs as a regulariser; when to stop training is not its subject. |
| edge-of-stability | arXiv:2103.00065 | supports |  |
| effective-context-length | arXiv:2404.06654 | supports |  |
| effective-context-length | arXiv:2406.17419 | supports |  |
| elastic-training | arXiv:2111.04007 | supports |  |
| elastic-training | arXiv:2204.12013 | supports |  |
| elastic-weight-consolidation | arXiv:1612.00796 | supports |  |
| elo-rating | arXiv:2403.04132 | supports |  |
| elo-rating | arXiv:2306.05685 | weak | The node is about Elo ratings from pairwise human votes. The abstract is about LLM-as-a-judge agreement with humans; Chatbot Arena appears as a data source, not ratings. |
| embodiment-gap | arXiv:2310.08864 | supports |  |
| emergent-abilities | arXiv:2206.07682 | supports |  |
| emergent-abilities | arXiv:2304.15004 | supports |  |
| encoder-decoder | arXiv:1706.03762 | supports |  |
| encoder-decoder | arXiv:1409.3215 | supports |  |
| encoder-decoder | arXiv:1910.10683 | weak | The node is about the encoder-decoder architecture and when it fits. The abstract is T5's text-to-text transfer-learning study; it compares architectures but does not say encoder-decoder. |
| energy-cost-of-inference | arXiv:1906.02243 | weak | The node's claim is that cumulative inference energy overtakes training energy. The abstract quantifies the cost of training NLP models only. |
| energy-cost-of-inference | arXiv:2007.03051 | weak | The node is about inference energy. The abstract is Carbontracker, a tool for tracking the energy and carbon of training. |
| energy-cost-of-training | arXiv:1906.02243 | supports |  |
| energy-cost-of-training | arXiv:2211.02001 | supports |  |
| ensemble-methods | arXiv:1612.01474 | supports |  |
| ensemble-methods | arXiv:1411.1792 | flag | The node cites it for ensembles: bagging, boosting and why decorrelated members help. The abstract measures how transferable each layer's features are between tasks; ensembling is not its subject. |
| entity-linking | arXiv:2002.00388 | weak | The node is about linking a mention to a node in a knowledge graph. The abstract is a broad knowledge-graph survey of embeddings, completion and applications; entity linking is not named. |
| entity-linking | arXiv:1904.09537 | weak | The node's claim is that linking errors compound over multi-hop traversals. The abstract is PullNet's iterative retrieval over a KB and text for multi-hop QA; it does not discuss linking. |
| entropy | arXiv:2309.10668 | supports |  |
| epistemic-uncertainty | arXiv:1703.04977 | supports |  |
| epistemic-uncertainty | arXiv:1612.01474 | supports |  |
| evaluation-disaggregation | arXiv:1810.03993 | supports |  |
| evaluation-disaggregation | arXiv:1906.02659 | supports |  |
| evidence-lower-bound | arXiv:1312.6114 | supports |  |
| execution-feedback | arXiv:2402.01030 | supports |  |
| execution-verification | arXiv:2207.10397 | supports |  |
| execution-verification | arXiv:2401.03065 | weak | The node is about running code against tests to verify it, and the tests' blind spots. The abstract is CRUXEval, a benchmark asking models to predict a function's input or output; it tests reasoning about execution, not verification by execution. |
| expectation-maximization | arXiv:1312.6114 | weak | The node is about EM's alternating E and M steps and its monotone likelihood guarantee. The abstract is stochastic variational inference with a reparameterised lower bound, the case the node says EM generalises to, and does not mention EM. |
| expectation-maximization | arXiv:1506.02142 | flag | The node cites it for expectation-maximisation: fitting latent-variable models by alternating assignment and refit. The abstract recasts dropout as approximate Bayesian inference to get model uncertainty; it has no latent assignments, EM or likelihood bound. |
| experience-replay | arXiv:1706.08840 | supports |  |
| experiment-tracking | arXiv:2003.12206 | weak | The node is about automatically recording code, config, data and seed for every run. The abstract is the NeurIPS 2019 reproducibility programme (code policy, challenge, checklist); tracking is not discussed. |
| experiment-tracking | arXiv:2205.02302 | weak | The node is about experiment tracking. The abstract is a general MLOps overview and definition; tracking is not named. |
| expert-parallelism | arXiv:2006.16668 | supports |  |
| expert-parallelism | arXiv:2101.03961 | supports |  |
| exploration-exploitation | arXiv:1705.05363 | supports |  |
| exploration-exploitation | arXiv:cs/9605103 | supports |  |
| exposure-bias | arXiv:1511.06732 | supports |  |
| exposure-bias | arXiv:1506.03099 | supports |  |
| failure-recovery | arXiv:2407.21783 | weak | The node cites it for Llama 3's failure rate during training and recovery. The abstract presents the Llama 3 models and evaluations; failures and recovery are not mentioned. |
| failure-recovery | arXiv:2403.07648 | supports |  |
| fairness-criteria | arXiv:1610.02413 | supports |  |
| fairness-criteria | arXiv:1811.07867 | supports |  |
| feature-attribution | arXiv:1703.01365 | supports |  |
| feature-attribution | arXiv:1706.03825 | supports |  |
| feature-attribution | arXiv:1810.03292 | supports |  |
| feature-pyramid | arXiv:1612.03144 | supports |  |
| feature-pyramid | arXiv:1506.01497 | weak | The node is about multi-scale feature pyramids. The abstract is Faster R-CNN's region proposal network; it is the detector FPN plugs into, but multi-scale features are not discussed. |
| feature-store | arXiv:2205.02302 | weak | The node is about a feature store and point-in-time joins that prevent training-serving skew. The abstract is a general MLOps overview; feature stores are not named. |
| feature-store | arXiv:2209.09125 | weak | The node is about feature stores. The abstract is an interview study of MLOps practice (velocity, validation, versioning); feature stores and point-in-time correctness are not mentioned. |
| federated-learning | arXiv:1602.05629 | supports |  |
| federated-learning | arXiv:1912.04977 | supports |  |
| feed-forward-network | arXiv:1706.03762 | weak | The node is about the transformer's position-wise feed-forward block. The abstract introduces the Transformer as attention-only and does not mention the feed-forward sublayer. |
| feed-forward-network | arXiv:2002.05202 | supports |  |
| feedback-loop | arXiv:1902.10730 | supports |  |
| few-shot-learning | arXiv:1703.05175 | supports |  |
| few-shot-learning | arXiv:1606.04080 | supports |  |
| fill-in-the-middle | arXiv:2207.14255 | supports |  |
| fill-in-the-middle | arXiv:2308.12950 | supports |  |
| fine-tuning | arXiv:2109.01652 | supports |  |
| fisher-weighted-merging | arXiv:2306.01708 | weak | The node is about weighting each parameter by its Fisher information when averaging models. The abstract is TIES-Merging, which trims small changes and resolves sign conflicts; Fisher weighting is not mentioned. |
| fisher-weighted-merging | arXiv:2403.13187 | weak | The node's claim is that Fisher weighting lets a merge hold the weights each model relies on. The abstract searches merging recipes by evolution in parameter and data-flow space; it does not use Fisher information. |
| flash-attention | arXiv:2205.14135 | supports |  |
| flash-attention | arXiv:2307.08691 | supports |  |
| flops | arXiv:2001.08361 | supports |  |
| flops | arXiv:2203.15556 | supports |  |
| flow-matching | arXiv:2210.02747 | supports |  |
| foundation-model | arXiv:2108.07258 | supports |  |
| foundation-model | arXiv:2005.14165 | supports |  |
| function-calling | arXiv:2302.04761 | supports |  |
| function-calling | arXiv:2305.15334 | supports |  |
| generative-adversarial-network | arXiv:1406.2661 | supports |  |
| generative-adversarial-network | arXiv:1701.07875 | supports |  |
| generative-adversarial-network | arXiv:1711.10337 | supports |  |
| gpu-memory-hierarchy | arXiv:2205.14135 | supports |  |
| gradient-accumulation | arXiv:1706.02677 | weak | The node is about summing micro-batch gradients before one step to reach a large effective batch. The abstract is about large-minibatch training split across 256 GPUs with linear LR scaling and warmup; accumulation is not mentioned. |
| gradient-boosting | arXiv:1603.02754 | supports |  |
| gradient-boosting | arXiv:2207.08815 | supports |  |
| gradient-clipping | arXiv:1211.5063 | supports |  |
| gradient-descent | arXiv:1609.04747 | supports |  |
| gradient-descent | arXiv:1412.0233 | supports |  |
| gradient-leakage | arXiv:1906.08935 | supports |  |
| grammar-constrained-decoding | arXiv:2307.09702 | supports |  |
| grammar-constrained-decoding | arXiv:2403.06988 | supports |  |
| graph-attention | arXiv:1710.10903 | supports |  |
| graph-capture | arXiv:2002.03794 | weak | The node is about recovering a graph from eager code by tracing or bytecode capture, and graph breaks. The abstract surveys DL compiler IRs and optimisations; how the graph is captured is not discussed. |
| graph-convolution | arXiv:1609.02907 | supports |  |
| graph-expressivity | arXiv:1810.00826 | supports |  |
| graph-neural-network | arXiv:1806.01261 | supports |  |
| graph-transformer | arXiv:2106.05234 | supports |  |
| grokking | arXiv:2201.02177 | supports |  |
| grounding | arXiv:2005.11401 | supports |  |
| grounding | arXiv:2307.03172 | supports |  |
| group-vs-individual-fairness | arXiv:1104.3913 | supports |  |
| group-vs-individual-fairness | arXiv:1712.03586 | weak | The node contrasts group fairness with individual fairness and its similarity metric. The abstract reads fairness definitions through political philosophy (egalitarianism, harms to the least advantaged); the group/individual split is not named. |
| grouped-query-attention | arXiv:2305.13245 | supports |  |
| guardrail | arXiv:2310.10501 | supports |  |
| guardrail | arXiv:2308.13387 | supports |  |
| hallucination | arXiv:2311.05232 | supports |  |
| hallucination | arXiv:2202.03629 | supports |  |
| hidden-markov-model | arXiv:1206.6426 | flag | The node cites it for hidden Markov models: hidden states, emissions and the forward and Viterbi recursions. The abstract is noise-contrastive estimation for training neural probabilistic language models faster; there are no hidden states. |
| hidden-markov-model | arXiv:1301.3781 | flag | The node cites it for hidden Markov models. The abstract is word2vec, learning continuous word vectors from large corpora; it has nothing on state sequences or HMM inference. |
| hierarchical-rl | arXiv:1703.01161 | supports |  |
| human-evaluation | arXiv:2202.06935 | supports |  |
| human-evaluation | arXiv:2009.01325 | weak | The node is about the reliability of human evaluation: rubrics, rater counts, agreement statistics. The abstract trains a summariser from human comparisons and judges it by human preference; it uses human judgment but does not examine its reliability. |
| human-in-the-loop | arXiv:2406.12045 | weak | The node is about when an agent should ask a person to approve an action. The abstract is τ-bench, which tests agents conversing with a simulated user under domain rules; approval gates are not discussed. |
| hybrid-search | arXiv:2210.11934 | supports |  |
| hybrid-search | arXiv:2104.08663 | weak | The node is about fusing lexical and dense rankings. The abstract is BEIR, a zero-shot retrieval benchmark showing BM25 is robust and dense models generalise poorly; it compares systems but does not combine them. |
| image-generation-evaluation | arXiv:1706.08500 | supports |  |
| image-generation-evaluation | arXiv:2311.15127 | flag | The node cites it for evaluating image generators by comparing distributions (FID). The abstract is Stable Video Diffusion's training stages and data curation for text-to-video; evaluation metrics are not its subject. |
| imitation-learning | arXiv:1606.03476 | supports |  |
| implicit-feedback | arXiv:1205.2618 | supports |  |
| implicit-regularization | arXiv:2010.01412 | weak | The node is about the optimiser selecting a generalising solution without any explicit term. The abstract is SAM, an explicit objective that minimises sharpness; it is about loss geometry and generalisation, not the implicit bias of plain gradient descent. |
| impossibility-result | arXiv:1609.05807 | supports |  |
| impossibility-result | arXiv:1703.00056 | supports |  |
| in-context-learning | arXiv:2005.14165 | supports |  |
| in-context-learning | arXiv:2104.08786 | supports |  |
| induction-head | arXiv:2209.11895 | supports |  |
| inductive-bias | arXiv:1806.01261 | supports |  |
| inductive-bias | arXiv:2010.11929 | supports |  |
| inference-accelerator | arXiv:2110.02861 | weak | The node is about how serving hardware differs from training hardware. The abstract is 8-bit optimiser states to save training memory; it supports the optimiser-state arithmetic but says nothing about inference chips. |
| inference-accelerator | arXiv:2211.10438 | weak | The node's claim is that serving silicon can lean on low-precision integer units. The abstract is SmoothQuant's W8A8 post-training quantisation for LLM inference; it is about the software side, not accelerator design. |
| inference-scaling-law | arXiv:2408.03314 | supports |  |
| inference-scaling-law | arXiv:2412.16720 | weak | The node is about accuracy scaling predictably with inference compute and trading against parameters. The abstract is the o1 system card's safety evaluations of a chain-of-thought model; scaling with test-time compute is not stated. |
| information-bottleneck | arXiv:physics/0004057 | supports |  |
| information-bottleneck | arXiv:1703.00810 | supports |  |
| information-bottleneck | arXiv:1503.02406 | supports |  |
| instance-segmentation | arXiv:1703.06870 | supports |  |
| instance-segmentation | arXiv:1405.0312 | supports |  |
| instruction-tuning | arXiv:2109.01652 | supports |  |
| instruction-tuning | arXiv:2203.02155 | supports |  |
| instrumental-variable | arXiv:2011.04216 | weak | The node is about instruments, the exclusion restriction and the Wald estimator. The abstract is DoWhy, a library for modelling, identifying, estimating and refuting causal effects; instrumental variables are not mentioned. |
| interconnect-topology | arXiv:2402.15627 | weak | The node is about mapping tensor, pipeline and data parallelism onto a cluster's fast and slow links. The abstract is MegaScale's full-stack efficiency work, which lists network tuning among many items but does not discuss placement by topology. |
| interconnect-topology | arXiv:1909.08053 | weak | The node's claim is that the chattiest parallelism belongs inside a node. The abstract is Megatron-LM's intra-layer model parallelism and its scaling efficiency; it does not discuss where the parallel groups are placed. |
| intervention | arXiv:2002.02770 | weak | The node is about the do-operator as graph surgery and modularity. The abstract is a survey of potential-outcome effect estimation; interventions are not described in graph terms. |
| invariant-risk-minimization | arXiv:1907.02893 | supports |  |
| jailbreak | arXiv:2307.15043 | supports |  |
| job-scheduling | arXiv:2008.12260 | supports |  |
| job-scheduling | arXiv:2403.07648 | weak | The node is about gang-scheduling training jobs on a shared cluster and the utilisation-queueing trade. The abstract characterises an LLM datacenter's workload and failures and adds evaluation scheduling; cluster job scheduling is not its subject. |
| k-means-clustering | arXiv:1702.08734 | flag | The node cites it for k-means clustering, and itself warns that k-means is not k-nearest-neighbours. The abstract is GPU nearest-neighbour similarity search (Faiss): k-selection, brute-force and product-quantised search; clustering is not mentioned. |
| k-nearest-neighbors | arXiv:1603.09320 | supports |  |
| kernel-fusion | arXiv:2007.00072 | supports |  |
| kernel-fusion | arXiv:2205.14135 | supports |  |
| kl-divergence | arXiv:1312.6114 | weak | The node is about KL divergence and the forward/reverse asymmetry. The abstract is variational inference with a reparameterised lower bound; KL is implicit in the bound but not discussed. |
| knowledge-conflict | arXiv:2109.05052 | supports |  |
| knowledge-conflict | arXiv:1909.01066 | weak | The node is about conflicts between retrieved context and parametric knowledge. The abstract (LAMA) measures how much relational knowledge BERT stores; it covers only the parametric side, with no conflict. |
| knowledge-distillation | arXiv:1503.02531 | supports |  |
| knowledge-graph | arXiv:2002.00388 | supports |  |
| knowledge-graph | arXiv:1503.00759 | supports |  |
| knowledge-graph-embedding | arXiv:1902.10197 | supports |  |
| knowledge-graph-embedding | arXiv:1707.01476 | supports |  |
| kv-cache | arXiv:1911.02150 | supports |  |
| kv-cache | arXiv:2309.06180 | supports |  |
| kv-cache | arXiv:2305.13245 | supports |  |
| label-smoothing | arXiv:1906.02629 | supports |  |
| label-smoothing | arXiv:1512.00567 | weak | The node is about label smoothing. The abstract is Inception-v3's factorised convolutions and "aggressive regularization"; label smoothing is not named, though the paper plausibly introduces it. |
| language-imbalance | arXiv:1911.02116 | supports |  |
| language-imbalance | arXiv:2004.09095 | supports |  |
| latent-diffusion | arXiv:2112.10752 | supports |  |
| latent-diffusion | arXiv:1711.00937 | weak | The node is about running diffusion in a pretrained autoencoder's latent space. The abstract is VQ-VAE, a discrete-latent autoencoder with an autoregressive prior; it is a precursor of the compression stage but involves no diffusion. |
| layer-normalization | arXiv:1607.06450 | supports |  |
| layer-normalization | arXiv:2002.04745 | supports |  |
| learning-rate | arXiv:1706.02677 | supports |  |
| learning-rate-schedule | arXiv:1608.03983 | supports |  |
| length-extrapolation | arXiv:2108.12409 | supports |  |
| length-extrapolation | arXiv:2310.05209 | supports |  |
| likelihood-vs-sample-quality | arXiv:1511.01844 | supports |  |
| linear-regression | arXiv:1903.08560 | supports |  |
| llm-as-judge | arXiv:2306.05685 | supports |  |
| logical-constraint | arXiv:1805.10872 | weak | The node is about enforcing logical constraints on outputs, by loss or at decoding. The abstract is DeepProbLog, probabilistic logic programming with neural predicates; it integrates logic and learning but does not address constraining a generator's output. |
| logical-constraint | arXiv:2306.08302 | flag | The node cites it for logical constraints a learned system must respect. The abstract is a roadmap for combining LLMs and knowledge graphs (KG-enhanced LLMs, LLM-augmented KGs); constraint enforcement is not its subject. |
| logistic-regression | arXiv:1710.10345 | supports |  |
| logit | arXiv:1706.04599 | supports |  |
| logit | arXiv:1503.02531 | weak | The node is about logits, softmax shift invariance and temperature. The abstract is distilling an ensemble into one model; it does not mention logits or temperature. |
| long-context-training | arXiv:2402.10171 | supports |  |
| long-context-training | arXiv:2309.00071 | supports |  |
| long-horizon-agent | arXiv:2310.06770 | weak | The node is about per-step reliability compounding over long agent runs and recovery. The abstract is SWE-bench, multi-file repository tasks; it shows such tasks are hard but does not discuss horizon length or compounding. |
| long-horizon-agent | arXiv:2308.03688 | supports |  |
| long-range-dependency | arXiv:2111.00396 | supports |  |
| long-short-term-memory | arXiv:1406.1078 | weak | The node is about the LSTM's gated cell state and the simplified variants that merged the gates. The abstract is the RNN encoder-decoder for phrase translation; it does not describe gating. |
| long-short-term-memory | arXiv:1211.5063 | supports |  |
| lora | arXiv:2106.09685 | supports |  |
| loss-function | arXiv:1611.03530 | weak | The node is about the loss as a proxy and the gap between empirical and true risk. The abstract shows networks fit random labels and generalisation is unexplained; it does not discuss loss functions. |
| loss-landscape | arXiv:1712.09913 | supports |  |
| loss-spike | arXiv:2204.02311 | weak | The node cites PaLM's rewind-and-skip response to loss spikes. The abstract presents PaLM's scale and results; spikes and the recovery procedure are not mentioned. |
| loss-spike | arXiv:2309.14322 | supports |  |
| lost-in-the-middle | arXiv:2307.03172 | supports |  |
| lost-in-the-middle | arXiv:2406.17419 | weak | The node is about the U-shaped accuracy curve over the position of relevant information. The abstract is Loong, a multi-document long-context benchmark; it shows models struggle but does not examine position. |
