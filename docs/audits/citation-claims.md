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

## Nodes from `lottery-ticket-hypothesis` (#583)

**270 supports, 108 weak, 20 flag, 0 no-abstract**, over 398 citations of 241 nodes.

Checked with the same script, the other way round:

```zsh
node web/scripts/audit-citation-coverage.mjs docs/audits/citation-claims.md --from lottery-ticket-hypothesis
```

The 20 flags, for Ajay to confirm or dismiss first:

- `low-rank-factorization`: [arXiv:1902.09574](https://arxiv.org/abs/1902.09574)
- `modality-imbalance`: [arXiv:2104.11178](https://arxiv.org/abs/2104.11178)
- `modality-imbalance`: [arXiv:2204.14198](https://arxiv.org/abs/2204.14198)
- `model-card`: [arXiv:2305.14251](https://arxiv.org/abs/2305.14251)
- `parsing`: [arXiv:1409.0473](https://arxiv.org/abs/1409.0473)
- `prefix-caching`: [arXiv:2402.10171](https://arxiv.org/abs/2402.10171)
- `proprioception`: [arXiv:2212.06817](https://arxiv.org/abs/2212.06817)
- `regression-suite`: [arXiv:2306.05685](https://arxiv.org/abs/2306.05685)
- `reward-shaping`: [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- `reward-shaping`: [arXiv:1506.02438](https://arxiv.org/abs/1506.02438)
- `rollback`: [arXiv:2109.13916](https://arxiv.org/abs/2109.13916)
- `safety-envelope`: [arXiv:1808.00177](https://arxiv.org/abs/1808.00177)
- `self-play`: [arXiv:1511.06732](https://arxiv.org/abs/1511.06732)
- `shadow-deployment`: [arXiv:2403.07648](https://arxiv.org/abs/2403.07648)
- `sparsity-hardware`: [arXiv:2101.03961](https://arxiv.org/abs/2101.03961)
- `straggler`: [arXiv:2407.21783](https://arxiv.org/abs/2407.21783)
- `tail-latency`: [arXiv:2403.02419](https://arxiv.org/abs/2403.02419)
- `two-tower-retrieval`: [arXiv:1906.00091](https://arxiv.org/abs/1906.00091)
- `video-understanding`: [arXiv:1709.01507](https://arxiv.org/abs/1709.01507)
- `voice-conversion`: [arXiv:2106.06103](https://arxiv.org/abs/2106.06103)

Seven nodes have a flag on **every** citation they carry, so if those flags are confirmed they are
left with nothing in `citations`: `low-rank-factorization`, `modality-imbalance` (two flags),
`proprioception`, `reward-shaping` (two flags), `safety-envelope`, `two-tower-retrieval` and
`voice-conversion`. Five more would be left with a `weak` citation and no `supports`: `parsing`,
`prefix-caching`, `rollback`, `shadow-deployment` and `tail-latency`.

**Who read this half.** A Claude Code session read every pair, with no paid API call, on the same
rule as the first half, including where the `weak`/`flag` line is drawn. Every verdict was written
to disk before #562 was opened; #580 and PR #590 were not opened. Three things were seen first and
are disclosed so the verdicts can be read with them in mind. The open-issue list this run reads to
choose its work showed #580's title, which names `model-card` and `self-play`, both in this half,
though not which citation of theirs is meant. The first half of this file was read before judging,
so its verdicts on papers that recur here (Bahdanau attention, the 128K context recipe, distillation)
were visible. And the first half's `weak` for distillation on `logit` was followed deliberately for
`sampling-temperature` and `softmax`, so that one paper gets one reading across the file.

| node | ref | verdict | reason |
|---|---|---|---|
| lottery-ticket-hypothesis | arXiv:1803.03635 | supports |  |
| low-rank-factorization | arXiv:1902.09574 | flag | The node is about replacing a weight matrix with a product of two thin ones, judged by the singular-value spectrum. The abstract is about sparsity from pruning (magnitude pruning and its rivals); low-rank structure and SVD are not mentioned, so the two share only "compression". |
| low-resource-language | arXiv:2004.09095 | supports |  |
| low-resource-language | arXiv:2207.04672 | supports |  |
| machine-translation | arXiv:2207.04672 | supports |  |
| machine-unlearning | arXiv:1912.03817 | supports |  |
| manifold-hypothesis | arXiv:2104.08894 | supports |  |
| manipulation | arXiv:2212.06817 | supports |  |
| manipulation | arXiv:1808.00177 | supports |  |
| markov-decision-process | arXiv:cs/9605103 | supports |  |
| masked-language-modeling | arXiv:1810.04805 | supports |  |
| matrix-factorization | arXiv:1708.05031 | supports |  |
| maximum-likelihood | arXiv:1206.6426 | weak | The node is about maximum likelihood as the principle behind cross-entropy and next-token training. The abstract is noise-contrastive estimation for neural language models, a way around the normalised log-likelihood; it touches likelihood gradients but does not state the principle. |
| maximum-likelihood | arXiv:1312.6114 | weak | The node is about maximum likelihood itself. The abstract is the VAE, optimising a variational lower bound in latent-variable models; it is likelihood-adjacent but does not carry the claim that cross-entropy and least squares are the same principle. |
| mechanistic-interpretability | arXiv:2404.14082 | supports |  |
| membership-in-training-data | arXiv:2310.16789 | supports |  |
| membership-in-training-data | arXiv:2202.07646 | weak | The node is about deciding whether a given document was in a model's training set. The abstract quantifies verbatim memorisation against model size, duplication and context length; it does not address detecting membership of a candidate document. |
| membership-inference | arXiv:1610.05820 | supports |  |
| memorisation | arXiv:2202.07646 | supports |  |
| memorisation | arXiv:2310.20707 | weak | The node is about models reproducing training text and the deduplication remedy. The abstract is WIMBD, a corpus analysis tool that finds heavy duplication and contamination; it does not discuss memorisation by a model. |
| memory-bandwidth-wall | arXiv:2007.00072 | supports |  |
| memory-bandwidth-wall | arXiv:2312.03863 | weak | The node is about arithmetic throughput outgrowing memory bandwidth. The abstract is a general taxonomy of efficient-LLM research; it never mentions bandwidth or memory-boundedness. |
| memory-planning | arXiv:2002.03794 | weak | The node is about compile-time reuse of memory across tensor lifetimes. The abstract surveys deep learning compilers, their IRs and frontend and backend optimisations; memory planning is in scope but not named. |
| merge-interference | arXiv:2306.01708 | supports |  |
| merge-interference | arXiv:2311.03099 | supports |  |
| merge-vs-ensemble | arXiv:2203.05482 | supports |  |
| merge-vs-ensemble | arXiv:2403.13187 | weak | The node is about merging weights versus ensembling outputs. The abstract is an evolutionary search for merge recipes across parameter and data-flow space; ensembles and the comparison are not mentioned. |
| message-passing | arXiv:1704.01212 | supports |  |
| meta-learning | arXiv:1703.03400 | supports |  |
| minimum-description-length | arXiv:2309.10668 | weak | The node is about MDL, model bits plus data-given-model bits. The abstract is the prediction-compression equivalence for large models; it is about compression but not the two-part code that charges for the model's own size. |
| mixed-precision-training | arXiv:1710.03740 | supports |  |
| mixture-of-depths | arXiv:2404.02258 | supports |  |
| mixture-of-depths | arXiv:2207.07061 | supports |  |
| mixture-of-experts | arXiv:1701.06538 | supports |  |
| mixture-of-experts | arXiv:2101.03961 | supports |  |
| modality-fusion | arXiv:2204.14198 | weak | The node is about where two modalities are joined: input, output, or cross-attention. The abstract presents Flamingo's few-shot ability and says it bridges pretrained vision and language models, without describing where or how they are fused. |
| modality-fusion | arXiv:2301.12597 | supports |  |
| modality-imbalance | arXiv:2104.11178 | flag | The node is about one modality dominating joint training and the other being ignored. The abstract is VATT, self-supervised video-audio-text Transformers with contrastive losses and a shared backbone; nothing in it concerns one modality starving another, so the two share only "multimodal training". |
| modality-imbalance | arXiv:2204.14198 | flag | The node is about one modality dominating joint training. The abstract is Flamingo's architecture and few-shot results on image and video tasks; modality imbalance, dominance or ablation of a modality is not mentioned. |
| mode-collapse | arXiv:1701.07875 | supports |  |
| mode-collapse | arXiv:1711.10337 | supports |  |
| mode-connectivity | arXiv:1802.10026 | supports |  |
| model-based-rl | arXiv:2301.04104 | supports |  |
| model-based-rl | arXiv:1811.04551 | supports |  |
| model-card | arXiv:1810.03993 | supports |  |
| model-card | arXiv:2305.14251 | flag | The node is about model cards, documentation of intended use, training data and disaggregated evaluation. The abstract is FActScore, scoring the factual precision of long-form generations by atomic facts; it has nothing to do with model documentation. |
| model-cascade | arXiv:2305.05176 | supports |  |
| model-cascade | arXiv:2403.02419 | weak | The node is about trying a cheap model first and escalating. The abstract studies how repeated calls with majority voting scale with the number of calls; it shares the idea that query difficulty varies, but has no cheap-then-expensive escalation. |
| model-merging | arXiv:2212.04089 | supports |  |
| model-merging | arXiv:2203.05482 | supports |  |
| model-predictive-control | arXiv:1811.04551 | weak | The node is about receding-horizon control: plan, execute the first action, replan. The abstract is PlaNet, a learned latent dynamics model used for fast online planning; it plans in latent space but does not describe the execute-one-and-replan loop. |
| model-routing | arXiv:2305.05176 | weak | The node is about choosing one model up front, contrasted with a cascade. The abstract describes FrugalGPT as an LLM cascade that learns which models to combine per query; it is the cascade the node sets routing against. |
| model-routing | arXiv:2403.02419 | weak | The node is about routing a request to a model by its predicted difficulty. The abstract studies majority-vote systems over repeated calls and how query difficulty makes them non-monotone; it does not route between models. |
| model-soup | arXiv:2203.05482 | supports |  |
| model-soup | arXiv:1803.05407 | weak | The node is about averaging separately fine-tuned runs of one base. The abstract is SWA, averaging points along a single SGD trajectory; the same mechanism at a different stage. |
| model-versioning | arXiv:1810.03993 | weak | The node is about pinning weights, data, preprocessing and configuration together as one version. The abstract is model cards, documentation of intended use and evaluation; versioning and reproducibility are not mentioned. |
| model-versioning | arXiv:2011.03395 | weak | The node is about a deployed model behaving differently because an unpinned component changed. The abstract is underspecification, many training-equivalent predictors diverging in deployment; it concerns training pipelines, not version tracking. |
| model-written-evaluation | arXiv:2212.09251 | supports |  |
| model-written-evaluation | arXiv:2407.21792 | weak | The node is about generating evaluation items with a model and the shared-provenance risk. The abstract finds safety benchmarks correlate with capabilities; it is about benchmark validity, not model-written items. |
| momentum | arXiv:1609.04747 | weak | The node is about momentum's velocity buffer. The abstract is an overview of gradient descent optimisers in general; momentum is in its scope but not named. |
| monte-carlo-tree-search | arXiv:1911.08265 | supports |  |
| multi-agent-systems | arXiv:2308.08155 | supports |  |
| multi-head-attention | arXiv:1706.03762 | weak | The node is about splitting attention into parallel heads. The abstract introduces the Transformer as attention-only; multiple heads are not mentioned. |
| multi-head-attention | arXiv:1905.10650 | supports |  |
| multi-hop-question-answering | arXiv:1904.09537 | supports |  |
| multi-hop-question-answering | arXiv:2202.13296 | supports |  |
| multi-query-attention | arXiv:1911.02150 | supports |  |
| multilingual-model | arXiv:1911.02116 | supports |  |
| multilingual-model | arXiv:2003.11080 | weak | The node is about languages sharing a fixed capacity, helping and competing. The abstract is XTREME, a cross-lingual transfer benchmark over 40 languages; it measures transfer gaps but not the capacity trade the node describes. |
| muon-optimizer | arXiv:2502.16982 | supports |  |
| mutual-information | arXiv:1801.04062 | supports |  |
| mutual-information | arXiv:1807.03748 | weak | The node cites contrastive objectives as mutual-information bounds capped by log K. The abstract is Contrastive Predictive Coding, a contrastive loss with negative sampling; it does not mention mutual information or the bound. |
| n-gram-model | arXiv:1206.6426 | weak | The node is about count-based n-gram models, smoothing and the sparsity wall. The abstract trains neural language models faster with noise-contrastive estimation; n-gram models appear only as the incumbent being argued against. |
| n-gram-model | arXiv:1301.3781 | weak | The node closes on dense representations removing the n-gram sparsity wall. The abstract is word2vec, learning word vectors cheaply; it does not mention n-grams, counting or sparsity. |
| needle-in-a-haystack | arXiv:2404.06654 | supports |  |
| needle-in-a-haystack | arXiv:2307.03172 | weak | The node is about the single-needle retrieval test being easy and saturated. The abstract shows accuracy depends on where relevant information sits in a long context; it is long-context retrieval but not the needle test or why it is easy. |
| neighborhood-sampling | arXiv:1706.02216 | supports |  |
| neural-audio-codec | arXiv:2107.03312 | supports |  |
| neural-audio-codec | arXiv:2210.13438 | supports |  |
| neuro-symbolic | arXiv:1904.12584 | supports |  |
| neuro-symbolic | arXiv:1805.10872 | supports |  |
| noise-contrastive-estimation | arXiv:1807.03748 | supports |  |
| normalizing-flow | arXiv:1605.08803 | supports |  |
| normalizing-flow | arXiv:1807.03039 | supports |  |
| nucleus-sampling | arXiv:1904.09751 | supports |  |
| number-format | arXiv:2209.05433 | supports |  |
| number-format | arXiv:1710.03740 | supports |  |
| numerical-stability | arXiv:1805.11046 | weak | The node is about overflow, cancellation and accumulating in higher precision. The abstract is 8-bit training, finding that only a few operations need higher precision; it is about precision budgets, not the arrangement of arithmetic. |
| numerical-stability | arXiv:2110.02861 | weak | The node is about numerically stable arithmetic such as max-subtracted softmax and wide accumulators. The abstract is 8-bit optimiser states via block-wise quantisation, with stability measures for that setting; it does not discuss overflow or cancellation. |
| object-detection | arXiv:1506.01497 | supports |  |
| object-detection | arXiv:2005.12872 | supports |  |
| offline-online-gap | arXiv:1907.06902 | weak | The node is about offline metrics failing to predict A/B outcomes. The abstract finds neural recommenders hard to reproduce and beaten by simple baselines; it is about offline evaluation practice, not the online gap. |
| offline-online-gap | arXiv:1902.10730 | weak | The node is about offline evaluation replaying the logging policy's world. The abstract analyses recommender feedback loops, echo chambers and filter bubbles; it shares the logged-feedback mechanism but not the offline-online comparison. |
| offline-rl | arXiv:2005.01643 | supports |  |
| offline-rl | arXiv:2006.04779 | supports |  |
| offline-rl | arXiv:2106.01345 | supports |  |
| offload | arXiv:2101.06840 | supports |  |
| offload | arXiv:2104.07857 | supports |  |
| online-experiment | arXiv:2103.03098 | weak | The node is about A/B tests on live traffic and their sample-size economics. The abstract is about variance in offline benchmark comparisons and the error rate of detecting improvements; the statistics are related, live experiments are not. |
| online-experiment | arXiv:2306.05685 | weak | The node is about splitting live traffic between models. The abstract is LLM-as-a-judge with MT-Bench and the crowdsourced Chatbot Arena; Arena is a live pairwise comparison, but A/B testing on a product's traffic is not its subject. |
| online-learning | arXiv:2209.09125 | weak | The node is about updating a model incrementally as data arrives. The abstract is an interview study of MLOps practice (velocity, validation, versioning); continual retraining loops are in it, incremental online updates are not. |
| online-learning | arXiv:2011.09926 | weak | The node is about online updates on a moving distribution. The abstract surveys challenges in deploying ML across the workflow; online learning is within its scope but not named. |
| open-weights | arXiv:2403.07918 | supports |  |
| open-weights | arXiv:2402.00838 | supports |  |
| operator-fusion-pass | arXiv:1802.04799 | supports |  |
| optical-flow | arXiv:2003.12039 | supports |  |
| optical-flow | arXiv:1709.02371 | supports |  |
| optimizer-state | arXiv:1412.6980 | weak | The node is about the memory optimiser state costs, two moments per parameter on top of weights and master copy. The abstract introduces Adam's moment estimates and calls its memory requirements little; it does not carry the accounting the node leans on it for. |
| optimizer-state | arXiv:1804.04235 | supports |  |
| optimizer-state | arXiv:1910.02054 | supports |  |
| out-of-distribution-detection | arXiv:1610.02136 | supports |  |
| out-of-distribution-detection | arXiv:2110.11334 | supports |  |
| output-watermarking | arXiv:2301.10226 | supports |  |
| output-watermarking | arXiv:2306.04634 | supports |  |
| overfitting | arXiv:1912.02292 | supports |  |
| oversmoothing | arXiv:1801.07606 | supports |  |
| paged-attention | arXiv:2309.06180 | supports |  |
| parametric-vs-retrieved-knowledge | arXiv:1909.01066 | supports |  |
| parametric-vs-retrieved-knowledge | arXiv:2306.08302 | weak | The node is about choosing between knowledge in the weights and knowledge retrieved into the prompt. The abstract is a roadmap for unifying LLMs with knowledge graphs; it contrasts implicit and explicit knowledge but is about KGs, not retrieval into context or its cost. |
| parsing | arXiv:1409.0473 | flag | The node is about recovering syntactic structure and choosing among ambiguous parses. The abstract is attention for neural machine translation, soft alignment instead of a fixed-length vector; parsing and syntactic ambiguity are not mentioned, so the two share only "NLP". |
| parsing | arXiv:2305.13971 | weak | The node is about parsing and structural ambiguity. The abstract is grammar-constrained decoding for LMs across structured tasks; constituency parsing is one of its evaluations, but ambiguity and charts are not discussed. |
| pass-at-k | arXiv:2107.03374 | supports |  |
| patch-embedding | arXiv:2010.11929 | supports |  |
| permutation-symmetry | arXiv:2209.04836 | supports |  |
| permutation-symmetry | arXiv:1802.10026 | weak | The node is about hidden-unit permutations making many weight settings one function. The abstract shows optima are joined by low-loss curves; permutation symmetry is not mentioned. |
| perplexity | arXiv:1312.3005 | supports |  |
| perplexity | arXiv:2101.00027 | weak | The node is about perplexity and why it only compares on the same corpus and tokenizer. The abstract presents the Pile corpus and evaluates models on its components; perplexity is not named. |
| pipeline-parallelism | arXiv:1811.06965 | supports |  |
| pipeline-parallelism | arXiv:1806.03377 | supports |  |
| pipeline-parallelism | arXiv:2104.04473 | supports |  |
| policy-gradient | arXiv:1506.02438 | supports |  |
| policy-gradient | arXiv:1707.06347 | supports |  |
| position-interpolation | arXiv:2306.15595 | supports |  |
| position-interpolation | arXiv:2309.00071 | supports |  |
| positional-encoding | arXiv:1706.03762 | weak | The node is about putting order back into attention, centrally the sinusoidal scheme. The abstract introduces the Transformer as attention-only; positional encoding is not mentioned. |
| post-training-quantization | arXiv:2210.17323 | supports |  |
| post-training-quantization | arXiv:2211.10438 | supports |  |
| precision-and-recall | arXiv:2007.01905 | supports |  |
| precision-and-recall | arXiv:2504.02169 | supports |  |
| prefill-and-decode | arXiv:2308.16369 | supports |  |
| prefix-caching | arXiv:2309.17453 | weak | The node is about reusing the attention state of a shared prompt prefix across requests. The abstract is StreamingLLM, keeping the KV of initial tokens as attention sinks within one long stream; it is KV-cache management, but not cross-request reuse. |
| prefix-caching | arXiv:2402.10171 | flag | The node is about caching a shared prefix's attention state across requests. The abstract is a data recipe for continual pretraining to 128K context; caching, prefixes and serving are not mentioned, so the two share only "long context". |
| pretraining | arXiv:2005.14165 | supports |  |
| pretraining | arXiv:2001.08361 | supports |  |
| principal-component-analysis | arXiv:0909.4061 | supports |  |
| probabilistic-forecasting | arXiv:1704.04110 | supports |  |
| probing-classifier | arXiv:1909.03368 | supports |  |
| probing-classifier | arXiv:2102.12452 | supports |  |
| process-supervision | arXiv:2211.14275 | supports |  |
| process-supervision | arXiv:2305.20050 | supports |  |
| production-monitoring | arXiv:2004.05785 | supports |  |
| production-monitoring | arXiv:1906.02530 | weak | The node is about monitoring a served model through input, output and confidence distributions. The abstract benchmarks predictive uncertainty methods under dataset shift; it bears on trusting confidence under shift but is not about monitoring. |
| program-repair | arXiv:2310.06770 | weak | The node is about producing a patch that passes a failing test, and patches that overfit the test. The abstract is SWE-bench, resolving real GitHub issues by editing a codebase; it is repair-shaped, but tests and test overfitting are not mentioned. |
| program-repair | arXiv:2102.04664 | weak | The node is about program repair against a failing test. The abstract is CodeXGLUE, a benchmark of ten code understanding and generation tasks; repair may be among them but is not named. |
| prompt-engineering | arXiv:2107.13586 | supports |  |
| prompt-engineering | arXiv:2005.14165 | weak | The node is about phrasing prompts to elicit a capability and how that tuning decays across model versions. The abstract shows GPT-3 does tasks from few-shot demonstrations given as text; prompting appears, but not prompt design or its instability. |
| prompt-injection | arXiv:2302.12173 | supports |  |
| prompt-tuning | arXiv:2104.08691 | supports |  |
| prompt-tuning | arXiv:2101.00190 | supports |  |
| promptable-segmentation | arXiv:2304.02643 | supports |  |
| promptable-segmentation | arXiv:1703.06870 | weak | The node is about segmenting whatever a prompt points at. The abstract is Mask R-CNN, instance segmentation of detected objects; it is the closed-category segmentation the node contrasts with, and prompts are not mentioned. |
| proprioception | arXiv:2212.06817 | flag | The node is about a robot's sense of its own joint states and fusing it with slower vision. The abstract is RT-1, scaling a robotics transformer with data, model size and diversity; proprioception, joint states and sensor rates are not mentioned, so the two share only "robot learning". |
| prosody-control | arXiv:2304.09116 | supports |  |
| proximal-policy-optimization | arXiv:1707.06347 | supports |  |
| proxy-variable | arXiv:1908.09635 | weak | The node is about features that carry a protected attribute and defeat fairness through unawareness. The abstract surveys bias sources and fairness definitions; proxies are within its scope but not named. |
| proxy-variable | arXiv:1808.00023 | weak | The node is about proxies for protected attributes. The abstract categorises fairness definitions and shows they yield Pareto-dominated policies; it discusses constraining the effect of protected characteristics but not proxy features. |
| pruning | arXiv:1902.09574 | supports |  |
| pruning | arXiv:2005.07683 | supports |  |
| q-learning | arXiv:1312.5602 | supports |  |
| q-learning | arXiv:cs/9605103 | weak | The node is about Q-learning's off-policy update and its overestimation. The abstract surveys reinforcement learning broadly; Q-learning is within its scope but not named. |
| qlora | arXiv:2305.14314 | supports |  |
| quantization | arXiv:2208.07339 | supports |  |
| quantization | arXiv:2210.17323 | supports |  |
| quantization-aware-training | arXiv:2103.13630 | weak | The node is about training with rounding in the loop through a straight-through estimator. The abstract surveys quantisation methods for inference in general; quantisation-aware training is within its scope but not named. |
| quantized-kv-cache | arXiv:2401.18079 | supports |  |
| quantized-kv-cache | arXiv:2309.06180 | weak | The node is about storing the KV cache in fewer bits. The abstract is PagedAttention, cutting KV-cache waste by paging and sharing; it is cache memory management without quantisation. |
| query-key-value | arXiv:1706.03762 | weak | The node is about the separate query, key and value projections. The abstract introduces the Transformer as attention-only; queries, keys and values are not mentioned. |
| rate-distortion | arXiv:1901.07821 | supports |  |
| react | arXiv:2210.03629 | supports |  |
| reasoning-rl | arXiv:2501.12948 | supports |  |
| reasoning-rl | arXiv:2412.16720 | supports |  |
| reasoning-trace | arXiv:2201.11903 | supports |  |
| reasoning-trace | arXiv:2412.16720 | supports |  |
| receptive-field | arXiv:1701.04128 | supports |  |
| receptive-field | arXiv:1512.00567 | weak | The node is about how far a unit sees and the gap between theoretical and effective fields. The abstract is Inception v3, factorised convolutions and regularisation for efficient scaling; receptive fields are not mentioned. |
| recurrent-neural-network | arXiv:1409.3215 | supports |  |
| recurrent-neural-network | arXiv:1211.5063 | supports |  |
| red-teaming | arXiv:2202.03286 | supports |  |
| refusal | arXiv:2308.01263 | supports |  |
| refusal | arXiv:2308.13387 | supports |  |
| regression-suite | arXiv:2011.03395 | supports |  |
| regression-suite | arXiv:2306.05685 | flag | The node is about a fixed, incident-grown set of cases a new version must still pass. The abstract is about using strong LLMs to judge open-ended answers, with MT-Bench and Chatbot Arena; fixed regression cases are not its subject, so the two share only "evaluation". |
| regularization | arXiv:1611.03530 | supports |  |
| regularization | arXiv:1711.05101 | supports |  |
| repository-context | arXiv:2306.03091 | supports |  |
| repository-context | arXiv:2305.06161 | weak | The node is about selecting cross-file context from a repository for completion. The abstract presents StarCoder, a code LLM with 8K context and infilling trained on GitHub repositories; repository-level context selection is not discussed. |
| representation-bias | arXiv:1906.02659 | supports |  |
| representation-bias | arXiv:1908.09635 | weak | The node is about groups that are rare in the data being served worse. The abstract surveys sources of bias and fairness definitions; representation bias is in its scope but not named. |
| reranking | arXiv:1901.04085 | supports |  |
| residual-connection | arXiv:1512.03385 | supports |  |
| residual-connection | arXiv:2002.04745 | weak | The node is about the identity path x + F(x) keeping gradients alive at depth. The abstract is about where layer normalisation sits relative to the residual blocks and why warm-up is needed; it touches residual blocks but not the residual's own role. |
| retrieval-augmented-generation | arXiv:2005.11401 | supports |  |
| retrieval-augmented-generation | arXiv:2007.01282 | supports |  |
| reward-hacking | arXiv:1606.06565 | supports |  |
| reward-hacking | arXiv:2209.13085 | supports |  |
| reward-model | arXiv:1706.03741 | supports |  |
| reward-model | arXiv:2009.01325 | supports |  |
| reward-shaping | arXiv:1707.06347 | flag | The node is about adding intermediate rewards and the potential-based form that preserves the optimal policy. The abstract is PPO's clipped surrogate objective for policy updates; reward design is not mentioned, so the two share only "reinforcement learning". |
| reward-shaping | arXiv:1506.02438 | flag | The node is about potential-based reward shaping. The abstract is generalised advantage estimation and trust-region updates for variance reduction in policy gradients; shaping and potential functions are not mentioned, so the two share only "reinforcement learning". |
| rlhf | arXiv:2203.02155 | supports |  |
| rlhf | arXiv:1706.03741 | supports |  |
| rmsnorm | arXiv:1910.07467 | supports |  |
| robustness-accuracy-tradeoff | arXiv:1805.12152 | supports |  |
| rollback | arXiv:2109.13916 | flag | The node is about reverting a served model to the previous version quickly and the side effects that make it hard. The abstract is a research roadmap for ML safety (robustness, monitoring, alignment, systemic safety); deployment and reverting are not mentioned, so the two share only "safe ML". |
| rollback | arXiv:2403.07648 | weak | The node is about rolling back a deployed model. The abstract characterises LLM development in a datacenter, including automatic recovery from training failures; it is recovery at the training stage, not reverting a served model. |
| rotary-position-embedding | arXiv:2104.09864 | supports |  |
| saddle-point | arXiv:1406.2572 | supports |  |
| safety-benchmark-validity | arXiv:2407.21792 | supports |  |
| safety-benchmark-validity | arXiv:2403.13793 | weak | The node is about whether safety benchmarks measure something other than capability. The abstract introduces dangerous-capability evaluations piloted on Gemini; it is safety evaluation but does not examine validity or correlation with capability. |
| safety-envelope | arXiv:1808.00177 | flag | The node is about a simple, separately specified monitor that can veto a learned policy's commands. The abstract is sim-to-real RL for dexterous in-hand manipulation with domain randomisation; safety limits and monitors are not mentioned, so the two share only "robot learning". |
| sampling-steps | arXiv:2011.13456 | supports |  |
| sampling-temperature | arXiv:1904.09751 | weak | The node is about temperature scaling of logits as a diversity control. The abstract shows decoding strategy shapes text quality and proposes nucleus sampling; temperature is not mentioned. |
| sampling-temperature | arXiv:1503.02531 | weak | The node is about sampling temperature. The abstract is distilling an ensemble into one model; it does not mention temperature or sampling. |
| sandboxing | arXiv:2404.07972 | weak | The node is about containing an agent by capability: bounded filesystem, no ambient credentials, disposable environment. The abstract is OSWorld, a real-computer benchmark environment for multimodal agents; it provides such environments but does not discuss containment or security. |
| scalable-oversight | arXiv:2211.03540 | supports |  |
| scalable-oversight | arXiv:1811.07871 | supports |  |
| scaling-laws | arXiv:2001.08361 | supports |  |
| schema-conformance | arXiv:2201.11227 | supports |  |
| schema-conformance | arXiv:2403.06988 | supports |  |
| score-matching | arXiv:1907.05600 | supports |  |
| score-matching | arXiv:2011.13456 | supports |  |
| script-and-orthography | arXiv:2310.08754 | weak | The node is about writing systems: Unicode normalisation, missing word boundaries and byte-level handling. The abstract studies how tokenizer choice affects multilingual LLMs, including fertility; scripts and normalisation are not discussed. |
| search-over-thoughts | arXiv:2305.10601 | supports |  |
| search-over-thoughts | arXiv:2408.03314 | supports |  |
| seasonality | arXiv:1905.10437 | weak | The node is about repetition at known periods and how aggregation destroys it. The abstract is N-BEATS, a deep forecasting architecture with interpretable outputs; seasonality is not mentioned. |
| secure-aggregation | arXiv:1912.04977 | weak | The node is about masking client updates so only their sum is visible. The abstract is a broad survey of federated learning's advances and open problems; secure aggregation is within its scope but not named. |
| secure-aggregation | arXiv:1906.08935 | supports |  |
| selective-prediction | arXiv:1705.08500 | supports |  |
| selective-prediction | arXiv:1901.09192 | supports |  |
| selective-state-space | arXiv:2312.00752 | supports |  |
| self-attention | arXiv:1706.03762 | supports |  |
| self-consistency | arXiv:2203.11171 | supports |  |
| self-consistency | arXiv:2201.11903 | weak | The node is about sampling several reasoning paths and voting. The abstract is chain-of-thought prompting from exemplars; sampling multiple paths and aggregating answers are not mentioned. |
| self-play | arXiv:1712.01815 | supports |  |
| self-play | arXiv:1511.06732 | flag | The node is about a system improving by playing against copies of itself. The abstract is sequence-level training of RNN text generators to optimise BLEU or ROUGE directly; there is no opponent and no self-play, so the two share only "training on a reward". |
| self-reflection | arXiv:2303.11366 | supports |  |
| self-reflection | arXiv:2306.05685 | weak | The node cites self-preference as the reason reflection on a model's own assessment fails. The abstract names self-enhancement bias among the limits of LLM judges, but it is about judging chat assistants, not about reflection. |
| self-supervised-learning | arXiv:2111.06377 | supports |  |
| self-supervised-learning | arXiv:1810.04805 | supports |  |
| semantic-cache | arXiv:2305.05176 | weak | The node is about serving a stored answer to a semantically similar question. The abstract lists prompt adaptation, LLM approximation and cascades as cost strategies and builds a cascade; caching answers is not named. |
| semantic-cache | arXiv:2309.06180 | weak | The node is about reusing answers for similar questions, contrasted with exact-prefix KV reuse. The abstract is PagedAttention's KV-cache management and sharing; it is the exact-match cache the node sets itself against. |
| semantic-segmentation | arXiv:1411.4038 | supports |  |
| semantic-segmentation | arXiv:1405.0312 | weak | The node is about per-pixel classification and the resolution tension. The abstract is the COCO dataset with per-instance segmentation labels; it supplies segmentation data but not the method or its trade-off. |
| semi-supervised-learning | arXiv:2001.07685 | supports |  |
| semi-supervised-learning | arXiv:1804.09170 | supports |  |
| sequence-labelling | arXiv:1603.01360 | supports |  |
| sequence-labelling | arXiv:1508.01991 | supports |  |
| sequence-parallelism | arXiv:2205.05198 | supports |  |
| sequence-to-sequence | arXiv:1409.3215 | supports |  |
| sequence-to-sequence | arXiv:1409.0473 | supports |  |
| shadow-deployment | arXiv:2003.05155 | weak | The node is about mirroring live traffic to a new model whose answers are discarded. The abstract is CRISP-ML(Q), a lifecycle process model with quality assurance and monitoring; shadow deployment is within its scope but not named. |
| shadow-deployment | arXiv:2403.07648 | flag | The node is about running a candidate model on mirrored production traffic. The abstract characterises LLM training workloads in a GPU datacenter, fault-tolerant pretraining and evaluation scheduling; serving and traffic mirroring are not mentioned, so the two share only "ML infrastructure". |
| shape-specialization | arXiv:2002.03794 | weak | The node is about compilers specialising kernels on tensor shapes and the recompilation cost. The abstract surveys deep learning compiler design, IRs and optimisations; shape handling is in scope but not named. |
| sharpness | arXiv:2010.01412 | supports |  |
| sharpness | arXiv:1609.04836 | supports |  |
| shortcut-learning | arXiv:2004.07780 | supports |  |
| silent-failure | arXiv:2109.13916 | weak | The node is about failures that raise nothing and degrade a slice of traffic. The abstract is an ML safety research roadmap that includes monitoring; it does not discuss silent production failures. |
| silent-failure | arXiv:2004.05785 | weak | The node is about catching failures by distribution checks rather than exceptions. The abstract reviews concept drift detection and adaptation; distribution-change detection is related, but drift in the world is not a broken pipeline. |
| sim-to-real | arXiv:1703.06907 | supports |  |
| softmax | arXiv:1503.02531 | weak | The node is about softmax, its stable form and temperature. The abstract is distilling an ensemble into one model; softmax and temperature are not mentioned. |
| sparse-autoencoder | arXiv:2309.08600 | supports |  |
| sparse-retrieval | arXiv:2104.08663 | supports |  |
| sparsity-hardware | arXiv:2104.08378 | supports |  |
| sparsity-hardware | arXiv:2101.03961 | flag | The node is about hardware that skips zero weights in a fixed 2:4 pattern. The abstract is Switch Transformers, a sparsely-activated mixture of experts; that is routing sparsity, not weight sparsity in silicon, so the two share only the word "sparsity". |
| speaker-embedding | arXiv:2301.02111 | weak | The node is about a fixed-length vector of who is speaking, used for verification and cloning. The abstract is VALL-E, zero-shot TTS from a 3-second acoustic prompt; it shows cloning from little audio but conditions on codec tokens, not a speaker embedding. |
| specification-gaming | arXiv:1606.06565 | supports |  |
| specification-gaming | arXiv:2209.00626 | weak | The node is about satisfying a written objective while missing the intended one. The abstract argues AGIs may deceive for reward, learn misaligned goals and seek power; reward-seeking deception is adjacent, but specification gaming itself is not its subject. |
| spectrogram | arXiv:1512.02595 | weak | The node is about the short-time Fourier transform, the time-frequency trade and the mel scale. The abstract is Deep Speech 2, end-to-end recognition replacing hand-engineered pipelines with HPC speedups; spectrograms are not mentioned. |
| spectrogram | arXiv:1904.08779 | weak | The node is about how a spectrogram is computed and what it trades. The abstract is SpecAugment, warping and masking frequency channels and time steps of filter-bank features; it works on a spectrogram-like input but does not describe the transform. |
| speculative-decoding | arXiv:2211.17192 | supports |  |
| speculative-decoding | arXiv:2302.01318 | supports |  |
| speech-representation-learning | arXiv:2006.11477 | supports |  |
| speech-representation-learning | arXiv:2106.07447 | supports |  |
| speech-tokenization | arXiv:2209.03143 | supports |  |
| speech-tokenization | arXiv:2305.09636 | supports |  |
| stability-plasticity | arXiv:1802.07569 | supports |  |
| state-space-model | arXiv:2111.00396 | supports |  |
| state-space-model | arXiv:2008.07669 | supports |  |
| statistical-significance | arXiv:1803.09578 | supports |  |
| statistical-significance | arXiv:2103.03098 | supports |  |
| stochastic-gradient-descent | arXiv:1706.02677 | supports |  |
| straggler | arXiv:2402.15627 | supports |  |
| straggler | arXiv:2407.21783 | flag | The node is about the slowest worker setting the pace of a synchronous run. The abstract presents the Llama 3 models, their capabilities, evaluation and release; training infrastructure and stragglers are not mentioned, so the two share only "large-scale LLM training". |
| straight-through-estimator | arXiv:1308.3432 | supports |  |
| straight-through-estimator | arXiv:1711.00937 | weak | The node is about passing gradients through a discrete step as if it were the identity. The abstract is VQ-VAE, learning discrete latent codes with vector quantisation; it relies on such a step but does not mention the estimator. |
| streaming-asr | arXiv:1811.06621 | supports |  |
| streaming-asr | arXiv:2010.10759 | supports |  |
| streaming-synthesis | arXiv:2305.09636 | weak | The node is about starting speech before the sentence is finished and time to first audio. The abstract is SoundStorm, fast non-autoregressive parallel audio generation; it is fast but not streaming, and chunking and latency to first audio are not discussed. |
| structured-output | arXiv:2305.13971 | supports |  |
| structured-output | arXiv:2201.11227 | supports |  |
| structured-sparsity | arXiv:1608.03665 | supports |  |
| superposition | arXiv:2209.10652 | supports |  |
| support-vector-machine | arXiv:1710.10345 | supports |  |
| support-vector-machine | arXiv:1806.07572 | supports |  |
| sycophancy | arXiv:2310.13548 | supports |  |
| sycophancy | arXiv:2212.09251 | supports |  |
| synthesis-evaluation | arXiv:2304.09116 | weak | The node is about evaluating synthesised speech: mean opinion scores and their automatic proxies. The abstract is NaturalSpeech 2, a TTS system reported as better on prosody, similarity and voice quality; it reports evaluations but does not discuss how synthesis is evaluated. |
| synthetic-data | arXiv:2306.11644 | supports |  |
| synthetic-data | arXiv:2212.10560 | supports |  |
| synthetic-data | arXiv:2305.17493 | supports |  |
| system-prompt | arXiv:2203.02155 | weak | The node is about the standing instruction a product puts before every conversation. The abstract is InstructGPT, fine-tuning on demonstrations and rankings to follow user intent; it explains instruction following, not system prompts. |
| system-prompt | arXiv:2107.13586 | weak | The node is about system prompts as a standing, non-privileged instruction. The abstract surveys prompt-based learning with templates; system prompts are not discussed. |
| tail-latency | arXiv:2309.06180 | weak | The node is about the slowest requests and their causes in generation serving. The abstract is PagedAttention, raising throughput at the same latency; tail percentiles are not discussed. |
| tail-latency | arXiv:2403.02419 | flag | The node is about tail latency and how fan-out over many calls makes the tail common. The abstract studies how the accuracy of majority-vote systems changes with the number of LM calls; latency is never mentioned, so the two share only "many calls per request". |
| task-arithmetic | arXiv:2212.04089 | supports |  |
| task-arithmetic | arXiv:2311.03099 | supports |  |
| task-decomposition | arXiv:2205.10625 | supports |  |
| task-interference | arXiv:1706.08840 | weak | The node is about tasks trained together pulling shared parameters apart, diagnosed by conflicting gradients. The abstract is Gradient Episodic Memory for continual learning, limiting forgetting across a task sequence; it is related, but conflict between simultaneously trained tasks is not described. |
| teacher-forcing | arXiv:1506.03099 | supports |  |
| teacher-forcing | arXiv:1409.3215 | weak | The node is about training on the true previous tokens and the train-inference mismatch. The abstract is the LSTM encoder-decoder for translation; teacher forcing is not mentioned. |
| teleoperation-data | arXiv:2310.08864 | supports |  |
| teleoperation-data | arXiv:2304.13705 | supports |  |
| temporal-difference-learning | arXiv:cs/9605103 | weak | The node is about bootstrapped TD updates and the TD(λ) dial. The abstract surveys reinforcement learning, including learning from delayed reinforcement; temporal difference learning is not named. |
| tensor-core | arXiv:2007.00072 | weak | The node is about dedicated matrix-multiply units and elementwise work left on slow lanes. The abstract shows transformer training is memory-bound and data movement dominates, citing Amdahl's law; it supports the Amdahl point but does not mention matrix units. |
| tensor-core | arXiv:1710.03740 | weak | The node is about matrix-multiply hardware units. The abstract is mixed-precision training and only anticipates speedups from half-precision hardware units; tensor cores themselves are not described. |
| tensor-parallelism | arXiv:1909.08053 | supports |  |
| test-generation | arXiv:2207.10397 | supports |  |
| test-generation | arXiv:2108.07732 | weak | The node is about generating tests with a model and selecting programs by agreement. The abstract introduces the MBPP and MathQA-Python benchmarks and measures program synthesis; generating tests is not discussed. |
| test-time-compute | arXiv:2408.03314 | supports |  |
| test-time-compute | arXiv:2412.16720 | weak | The node is about inference compute as a scaling axis traded against parameters. The abstract is o1's safety card and says it reasons with a chain of thought trained by RL; scaling test-time compute is not discussed. |
| text-to-speech | arXiv:1712.05884 | supports |  |
| text-to-speech | arXiv:2010.05646 | supports |  |
| throughput | arXiv:2309.06180 | supports |  |
| throughput | arXiv:2211.05102 | supports |  |
| tiling | arXiv:1802.04799 | weak | The node is about blocking a computation to fit fast memory and tuning tile sizes per architecture. The abstract is TVM, with operator fusion, latency hiding and learned cost models for autotuning; tiling is not named. |
| time-series-forecasting | arXiv:2205.13504 | supports |  |
| time-series-forecasting | arXiv:2012.07436 | supports |  |
| token-embedding | arXiv:1706.03762 | weak | The node is about the embedding table and its scaling in the original Transformer. The abstract introduces the Transformer; embeddings are not mentioned. |
| token-embedding | arXiv:1608.05859 | supports |  |
| tokenization | arXiv:1508.07909 | supports |  |
| tokenization | arXiv:1808.06226 | supports |  |
| tokenizer-fairness | arXiv:2305.13707 | supports |  |
| tokenizer-fairness | arXiv:2310.08754 | supports |  |
| tool-schema | arXiv:2305.15334 | weak | The node is about the schema that describes a tool to a model. The abstract is Gorilla, fine-tuned to write accurate API calls with retrieved documentation; it addresses argument accuracy but not schema design. |
| tool-schema | arXiv:2302.04761 | weak | The node is about tool schemas as the model's whole interface. The abstract is Toolformer, self-supervised learning of when and how to call APIs; schemas are not discussed. |
| tool-selection | arXiv:2305.15334 | supports |  |
| tool-selection | arXiv:2308.03688 | weak | The node is about choosing among many tools, including choosing none. The abstract is AgentBench, evaluating LLMs as agents across eight environments; tool selection is not discussed. |
| top-k-sampling | arXiv:1805.04833 | weak | The node is about truncating sampling to the k most likely tokens. The abstract is hierarchical story generation with model fusion and gated self-attention; it generates text but does not mention sampling or truncation. |
| training-corpus-contamination | arXiv:2107.06499 | supports |  |
| training-corpus-contamination | arXiv:2101.00027 | weak | The node is about evaluation sets swept into training crawls. The abstract presents the Pile and documents "concerning aspects of the data"; contamination is not named. |
| training-data-extraction | arXiv:2012.07805 | supports |  |
| training-data-licensing | arXiv:2303.15715 | supports |  |
| training-data-licensing | arXiv:2308.04430 | supports |  |
| training-observability | arXiv:2402.15627 | supports |  |
| training-observability | arXiv:2403.07648 | supports |  |
| training-serving-skew | arXiv:2209.09125 | weak | The node is about a feature computed differently in training and serving. The abstract is an interview study of MLOps practice and pain points; skew is not named. |
| training-serving-skew | arXiv:2011.09926 | weak | The node is about training-serving skew. The abstract surveys challenges at each stage of ML deployment; skew is within its scope but not named. |
| transfer-learning | arXiv:1411.1792 | supports |  |
| transfer-learning | arXiv:1910.10683 | supports |  |
| transformer-block | arXiv:1706.03762 | weak | The node is about the repeated block: attention and feed-forward sub-layers inside residuals with normalisation. The abstract introduces the Transformer as attention-only; the block's structure is not described. |
| trend-decomposition | arXiv:2205.13504 | weak | The node is about splitting a series into trend, season and remainder, and credits DLinear's decomposition. The abstract introduces one-layer LTSF-Linear models beating Transformers; decomposition is not mentioned. |
| two-tower-retrieval | arXiv:1906.00091 | flag | The node is about separate user and item encoders scored by a dot product so items can be indexed in advance. The abstract is DLRM, a recommendation model handling categorical features with embedding tables and a parallelisation scheme; towers, dot-product retrieval and indexing are not mentioned, so the two share only "recommendation". |
| value-function | arXiv:cs/9605103 | weak | The node is about state and action values and the Bellman recursion. The abstract surveys reinforcement learning, including Markov decision theory and delayed reinforcement; value functions are not named. |
| vanishing-gradient | arXiv:1211.5063 | supports |  |
| vanishing-gradient | arXiv:1502.01852 | weak | The node cites careful initialisation as one answer to vanishing gradients. The abstract is PReLU and a rectifier-aware initialisation that trains very deep models from scratch; vanishing gradients are not named. |
| variational-autoencoder | arXiv:1312.6114 | supports |  |
| vector-quantization | arXiv:1711.00937 | supports |  |
| verifier-model | arXiv:2305.20050 | supports |  |
| verifier-model | arXiv:2408.03314 | supports |  |
| video-generation | arXiv:2311.15127 | supports |  |
| video-generation | arXiv:2304.08818 | supports |  |
| video-understanding | arXiv:1812.03982 | supports |  |
| video-understanding | arXiv:1709.01507 | flag | The node is about recognising actions in video and the two-rate SlowFast design. The abstract is Squeeze-and-Excitation blocks recalibrating channels in image CNNs, evaluated on ImageNet; video is not mentioned, so the two share only "CNN architecture". |
| vision-language-action | arXiv:2307.15818 | supports |  |
| vision-language-action | arXiv:2406.09246 | supports |  |
| vision-language-model | arXiv:2204.14198 | supports |  |
| vision-transformer | arXiv:2010.11929 | supports |  |
| vocoder | arXiv:2206.04658 | supports |  |
| vocoder | arXiv:2010.05646 | supports |  |
| voice-conversion | arXiv:2106.06103 | flag | The node is about separating content from speaker identity to change who is speaking. The abstract is VITS, end-to-end text-to-speech with a conditional VAE, flows and adversarial training; voice conversion and speaker disentanglement are not mentioned, so the two share only "speech synthesis". |
| warmup | arXiv:1706.02677 | supports |  |
| warmup | arXiv:1706.03762 | weak | The node is about ramping the learning rate up at the start of training. The abstract introduces the Transformer; warmup is not mentioned. |
| warmup | arXiv:2002.04745 | supports |  |
| warmup | arXiv:1908.03265 | supports |  |
| weak-to-strong-generalization | arXiv:2312.09390 | supports |  |
| weak-to-strong-generalization | arXiv:2211.03540 | weak | The node is about fine-tuning a strong model on a weak model's labels and the gap recovered. The abstract is an experimental design for scalable oversight with humans assisted by a model; it is the problem weak-to-strong stands in for, not the method. |
| weight-averaging | arXiv:1803.05407 | supports |  |
| weight-averaging | arXiv:1802.10026 | weak | The node is about averaging the weights one run passes through. The abstract shows optima are joined by low-loss curves and proposes Fast Geometric Ensembling; it ensembles along a trajectory rather than averaging weights. |
| weight-decay | arXiv:1711.05101 | supports |  |
| weight-initialization | arXiv:1502.01852 | supports |  |
| weight-initialization | arXiv:1502.03167 | weak | The node is about setting initial weight scale so signals neither fade nor explode. The abstract is batch normalisation, which it says lets training be less careful about initialisation; it touches the node's claim that normalisation reduces the dependence, but is not about initialisation. |
| word-embedding | arXiv:1301.3781 | supports |  |
| word-embedding | arXiv:1310.4546 | supports |  |
| word-error-rate | arXiv:2212.04356 | weak | The node is about how WER is computed and how text normalisation moves it. The abstract is Whisper, large-scale weakly supervised recognition and its robustness; WER and normalisation are not mentioned. |
| word-error-rate | arXiv:1512.02595 | weak | The node is about the WER metric. The abstract is Deep Speech 2's end-to-end recognition and deployment; the metric is not discussed. |
| world-model | arXiv:1803.10122 | supports |  |
| world-model | arXiv:2301.04104 | supports |  |
| zero-redundancy-optimizer | arXiv:1910.02054 | supports |  |
