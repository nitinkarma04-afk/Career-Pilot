const mongoose = require('mongoose');
const DSAProblem = require('../models/DSAProblem');
const DSAAssessment = require('../models/DSAAssessment');
const DSAUserProgress = require('../models/DSAUserProgress');
const Roadmap = require('../models/Roadmap');
const { DSA_PROBLEM_BANK, DSA_TOPICS } = require('../data/dsaProblemBank');
const { executeCodeAgainstTestCases } = require('../services/codeExecutionService');
const { processDSAFeedback } = require('../services/dsaFeedbackService');

const TOPICS = DSA_TOPICS;
const BANK_PROBLEM_IDS = DSA_PROBLEM_BANK.map((p) => p.problemId);

let seedPromise = null;

async function ensureProblemsSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingCount = await DSAProblem.countDocuments({
        problemId: { $in: BANK_PROBLEM_IDS }
      });
      if (existingCount >= DSA_PROBLEM_BANK.length) {
        return;
      }
      const ops = DSA_PROBLEM_BANK.map((p) => ({
        updateOne: {
          filter: { problemId: p.problemId },
          update: {
            $set: {
              problemId: p.problemId,
              title: p.title,
              description: p.description,
              difficulty: p.difficulty,
              topic: p.topic,
              acceptanceRate: p.acceptanceRate,
              sheetTag: p.sheetTag || 'Top 250 Placement Sheet',
              companyTags: p.companyTags,
              constraints: p.constraints || [],
              hints: p.hints || [],
              optimalComplexity: p.optimalComplexity || '',
              leetcodeUrl: p.leetcodeUrl || '',
              gfgUrl: p.gfgUrl,
              striverUrl: p.striverUrl,
              functionName: p.functionName,
              examples: p.examples,
              starterCode: p.starterCodeByLang?.javascript || '',
              starterCodeByLang: p.starterCodeByLang,
              testCases: p.testCases,
              assessmentQuestion: p.assessmentQuestion,
              options: p.assessmentQuestion?.options || [],
              correctOptionIndex: p.assessmentQuestion?.correctOptionIndex ?? 0
            }
          },
          upsert: true
        }
      }));
      if (ops.length > 0) {
        await DSAProblem.bulkWrite(ops, { ordered: false });
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

exports.ensureProblemsSeeded = ensureProblemsSeeded;

exports.getProblems = async (req, res, next) => {
  try {
    const { topic, difficulty, search, status, bookmarked, company } = req.query;

    let [rawProblems, progressDocs] = await Promise.all([
      DSAProblem.find({ problemId: { $in: BANK_PROBLEM_IDS } })
        .select('-testCases -starterCodeByLang')
        .lean(),
      DSAUserProgress.find({ userId: req.user.id }).lean()
    ]);

    if (rawProblems.length === 0) {
      await ensureProblemsSeeded();
      rawProblems = await DSAProblem.find({ problemId: { $in: BANK_PROBLEM_IDS } })
        .select('-testCases -starterCodeByLang')
        .lean();
    }

    const allProblems = rawProblems.sort((a, b) => {
      const numA = parseInt(String(a.problemId || '').replace(/\D+/g, ''), 10) || 0;
      const numB = parseInt(String(b.problemId || '').replace(/\D+/g, ''), 10) || 0;
      return numA - numB;
    });

    const progressMap = new Map(progressDocs.map((p) => [p.problemId, p]));

    const enrichedAll = allProblems.map((problem) => {
      const prog = progressMap.get(problem.problemId);
      return {
        ...problem,
        leetcodeUrl:
          problem.leetcodeUrl ||
          `https://leetcode.com/problemset/?search=${encodeURIComponent(problem.title)}`,
        gfgUrl:
          problem.gfgUrl ||
          `https://www.geeksforgeeks.org/explore?page=1&search=${encodeURIComponent(problem.title)}`,
        status: prog?.status || 'Todo',
        bookmarked: Boolean(prog?.bookmarked),
        lastLanguage: prog?.lastLanguage || 'javascript',
        submissionsCount: prog?.submissionsCount || 0,
        lastRuntimeMs: prog?.lastRuntimeMs || 0,
        solvedAt: prog?.solvedAt || null
      };
    });

    // Build per-topic stats across all 12 topics
    const topicStats = TOPICS.map((t) => {
      const inTopic = enrichedAll.filter((p) => p.topic === t);
      const solved = inTopic.filter((p) => p.status === 'Solved').length;
      const attempted = inTopic.filter((p) => p.status === 'Attempted').length;
      return {
        topic: t,
        total: inTopic.length,
        solved,
        attempted,
        completionPercentage: inTopic.length > 0 ? Math.round((solved / inTopic.length) * 100) : 0
      };
    });

    const totalProblems = enrichedAll.length;
    const solvedTotal = enrichedAll.filter((p) => p.status === 'Solved').length;
    const attemptedTotal = enrichedAll.filter((p) => p.status === 'Attempted').length;
    const bookmarkedTotal = enrichedAll.filter((p) => p.bookmarked).length;
    const byDifficulty = {
      Easy: {
        total: enrichedAll.filter((p) => p.difficulty === 'Easy').length,
        solved: enrichedAll.filter((p) => p.difficulty === 'Easy' && p.status === 'Solved').length
      },
      Medium: {
        total: enrichedAll.filter((p) => p.difficulty === 'Medium').length,
        solved: enrichedAll.filter((p) => p.difficulty === 'Medium' && p.status === 'Solved').length
      },
      Hard: {
        total: enrichedAll.filter((p) => p.difficulty === 'Hard').length,
        solved: enrichedAll.filter((p) => p.difficulty === 'Hard' && p.status === 'Solved').length
      }
    };

    const overallStats = {
      totalProblems,
      solvedTotal,
      attemptedTotal,
      bookmarkedTotal,
      completionPercentage: totalProblems > 0 ? Math.round((solvedTotal / totalProblems) * 100) : 0,
      byDifficulty
    };

    // Apply optional query filters
    let filtered = enrichedAll;
    if (topic && topic !== 'All') {
      filtered = filtered.filter((p) => p.topic === topic);
    }
    if (company && company !== 'All') {
      filtered = filtered.filter((p) => (p.companyTags || []).includes(company));
    }
    if (difficulty && difficulty !== 'All') {
      filtered = filtered.filter((p) => p.difficulty === difficulty);
    }
    if (status && status !== 'All') {
      filtered = filtered.filter((p) => p.status === status);
    }
    if (bookmarked === 'true') {
      filtered = filtered.filter((p) => p.bookmarked);
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.topic.toLowerCase().includes(q) ||
          (p.companyTags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    }

    res.json({
      problems: filtered,
      topicStats,
      overallStats
    });
  } catch (err) {
    next(err);
  }
};

exports.getProblemById = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const problem = await findProblemByIdentifier(req.params.problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    const prog = await DSAUserProgress.findOne({
      userId: req.user.id,
      problemId: problem.problemId
    }).lean();

    res.json({
      success: true,
      problem: {
        ...problem,
        status: prog?.status || 'Todo',
        bookmarked: Boolean(prog?.bookmarked),
        lastLanguage: prog?.lastLanguage || 'javascript',
        savedCodeByLang: prog?.savedCodeByLang || {},
        submissionsCount: prog?.submissionsCount || 0,
        lastRuntimeMs: prog?.lastRuntimeMs || 0,
        solvedAt: prog?.solvedAt || null
      }
    });
  } catch (err) {
    next(err);
  }
};

async function findProblemByIdentifier(identifier) {
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { $or: [{ problemId: identifier }, { _id: identifier }] }
    : { problemId: identifier };
  let problem = await DSAProblem.findOne(query).lean();
  if (!problem) {
    problem = DSA_PROBLEM_BANK.find((p) => p.problemId === identifier) || null;
  }
  return problem;
}

exports.runCode = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const userId = req.user?._id || req.user?.id;
    const { problemId, language = 'javascript', code = '' } = req.body;

    if (!problemId) {
      return res.status(400).json({ message: 'problemId is required' });
    }

    const problem = await findProblemByIdentifier(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }
    const canonicalProblemId = problem.problemId;

    const result = await executeCodeAgainstTestCases({ problem, language, code });

    const existing = await DSAUserProgress.findOne({
      userId,
      problemId: canonicalProblemId
    });
    const nextStatus = existing?.status === 'Solved' ? 'Solved' : 'Attempted';

    await DSAUserProgress.findOneAndUpdate(
      { userId, problemId: canonicalProblemId },
      {
        $set: {
          status: nextStatus,
          lastLanguage: language,
          [`savedCodeByLang.${language}`]: code,
          lastRuntimeMs: result.runtimeMs
        }
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      ...result,
      passedAll: result.allPassed,
      memoryMb: result.memoryMb || 42.1,
      status: nextStatus
    });
  } catch (err) {
    next(err);
  }
};

exports.submitCode = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const userId = req.user?._id || req.user?.id;
    const { problemId, language = 'javascript', code = '' } = req.body;

    if (!problemId) {
      return res.status(400).json({ message: 'problemId is required' });
    }

    const problem = await findProblemByIdentifier(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }
    const canonicalProblemId = problem.problemId;

    const result = await executeCodeAgainstTestCases({ problem, language, code });

    const existing = await DSAUserProgress.findOne({
      userId,
      problemId: canonicalProblemId
    });
    const nextStatus = result.allPassed
      ? 'Solved'
      : existing?.status === 'Solved'
      ? 'Solved'
      : 'Attempted';

    const updateSet = {
      status: nextStatus,
      lastLanguage: language,
      [`savedCodeByLang.${language}`]: code,
      lastRuntimeMs: result.runtimeMs
    };
    if (result.allPassed && !existing?.solvedAt) {
      updateSet.solvedAt = new Date();
    }

    const updatedProgress = await DSAUserProgress.findOneAndUpdate(
      { userId, problemId: canonicalProblemId },
      {
        $set: updateSet,
        $inc: { submissionsCount: 1 }
      },
      { upsert: true, new: true }
    );

    // Lightweight Roadmap sync: if solved, mark matching DSA practice task in roadmap if present
    let roadmapSynced = false;
    if (result.allPassed) {
      const roadmap = await Roadmap.findOne({ userId });
      if (roadmap && Array.isArray(roadmap.weeks)) {
        const topicLower = problem.topic.toLowerCase();
        for (const week of roadmap.weeks) {
          for (const task of week.tasks || []) {
            if (
              !task.completed &&
              task.category === 'DSA' &&
              (task.title.toLowerCase().includes(topicLower) ||
                task.description?.toLowerCase().includes(topicLower))
            ) {
              task.completed = true;
              roadmapSynced = true;
              break;
            }
          }
          if (roadmapSynced) break;
        }
        if (roadmapSynced) {
          await roadmap.save();
        }
      }
    }

    res.json({
      success: true,
      ...result,
      passedAll: result.allPassed,
      memoryMb: result.memoryMb || 42.1,
      status: nextStatus,
      roadmapSynced,
      progress: {
        status: updatedProgress.status,
        submissionsCount: updatedProgress.submissionsCount,
        solvedAt: updatedProgress.solvedAt
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleBookmark = async (req, res, next) => {
  try {
    const problem = await findProblemByIdentifier(req.params.problemId);
    const problemId = problem ? problem.problemId : req.params.problemId;
    const existing = await DSAUserProgress.findOne({ userId: req.user.id, problemId });
    const nextBookmarked = !(existing?.bookmarked);

    await DSAUserProgress.findOneAndUpdate(
      { userId: req.user.id, problemId },
      { $set: { bookmarked: nextBookmarked } },
      { upsert: true, new: true }
    );

    res.json({ success: true, problemId, bookmarked: nextBookmarked });
  } catch (err) {
    next(err);
  }
};

exports.toggleSolved = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const problem = await findProblemByIdentifier(req.params.problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }
    const problemId = problem.problemId;
    const existing = await DSAUserProgress.findOne({ userId: req.user.id, problemId });
    const nextStatus = existing?.status === 'Solved' ? 'Todo' : 'Solved';

    const updateSet = { status: nextStatus };
    if (nextStatus === 'Solved') {
      updateSet.solvedAt = existing?.solvedAt || new Date();
    }

    await DSAUserProgress.findOneAndUpdate(
      { userId: req.user.id, problemId },
      { $set: updateSet },
      { upsert: true, new: true }
    );

    res.json({ success: true, problemId, status: nextStatus });
  } catch (err) {
    next(err);
  }
};

const TOPIC_DISTRACTOR_POOLS = {
  Arrays: [
    'Use a `PriorityQueue` (min-heap) of size `n` to sort elements on every insertion in `O(n log n)`',
    'Run a nested `O(n^2)` pair scan without caching previously seen indices or prefix sums',
    'Apply DFS with a visited matrix even though the input is a 1D linear array'
  ],
  Strings: [
    'Reconstruct immutable string concatenations inside a loop, causing `O(n^2)` allocations',
    'Convert the string into a balanced BST and perform in-order traversal for every character',
    'Sort all substrings lexicographically before comparing character frequencies in `O(n^2 log n)`'
  ],
  'Two Pointers': [
    'Maintain a `O(n^2)` nested loop without advancing pointers monotonically',
    'Build an adjacency list graph over array indices and run Dijkstra’s shortest path',
    'Use a recursive backtracking tree to enumerate all index pairs in `O(2^n)`'
  ],
  'Sliding Window': [
    'Recompute the entire window aggregate from scratch at each index in `O(n * k)` time',
    'Sort the subarray inside each window step instead of updating counts incrementally',
    'Use a topological sort on window boundaries before scanning elements'
  ],
  'Binary Search': [
    'Perform a linear `O(n)` scan from left to right ignoring sorted/monotonic order',
    'Build a Trie over numeric values to check target existence',
    'Use Floyd-Warshall all-pairs relaxation to narrow the search range'
  ],
  'Linked List': [
    'Copy all node values into an external `O(n^2)` matrix and run bubble sort',
    'Use random-access indexing `head[i]` directly on singly-linked nodes',
    'Run BFS with a 2D grid visited array instead of pointer manipulation'
  ],
  Stacks: [
    'Re-sort the remaining elements after every push/pop operation in `O(n log n)`',
    'Use a FIFO queue only without LIFO monotonic ordering checks',
    'Scan backward from the end of the array on every element in `O(n^2)`'
  ],
  Queues: [
    'Use unbounded depth-first recursion without level tracking',
    'Sort the entire buffer after every `enqueue` and `dequeue` operation',
    'Use a LIFO stack alone without preserving FIFO arrival order'
  ],
  Trees: [
    'Flatten the tree into an `O(n^2)` adjacency matrix before checking node relationships',
    'Run Kruskal’s MST algorithm on an already acyclic binary tree',
    'Use a sliding window over level indices without tracking parent-child links'
  ],
  Graphs: [
    'Traverse neighbors without a `visited` set, causing infinite cycles on cyclic graphs',
    'Sort all edges and apply binary search on edge weights for unweighted reachability',
    'Use a single pointer scan assuming the graph is a sorted 1D array'
  ],
  Backtracking: [
    'Greedily commit to the first local choice without undoing state on return',
    'Use a `O(n)` two-pointer scan assuming decisions are independent',
    'Run BFS without cloning or restoring partial path state'
  ],
  'Dynamic Programming': [
    'Recompute overlapping subproblems via naive recursion in `O(2^n)` without memoization',
    'Pick the locally optimal greedy step at every index without verifying optimal substructure',
    'Sort the input array first even when index order defines valid state transitions'
  ]
};

const COMPLEXITY_DISTRACTORS = [
  'Time: O(n^2) | Space: O(n^2)',
  'Time: O(n log n) | Space: O(n)',
  'Time: O(2^n) | Space: O(n)',
  'Time: O(n * k) | Space: O(1)',
  'Time: O(V^2) | Space: O(V)',
  'Time: O(n) | Space: O(n)',
  'Time: O(log n) | Space: O(1)'
];

function deterministicHash(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithCorrect(correctText, distractors, seedKey) {
  const uniqueDistractors = [];
  for (const d of distractors) {
    if (d && d !== correctText && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }
  while (uniqueDistractors.length < 3) {
    uniqueDistractors.push(`Suboptimal brute-force pass (${uniqueDistractors.length + 1})`);
  }
  const combined = [
    { text: correctText, isCorrect: true },
    ...uniqueDistractors.map((t) => ({ text: t, isCorrect: false }))
  ];
  // Deterministic Fisher-Yates shuffle
  let seed = deterministicHash(seedKey);
  for (let i = combined.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = combined[i];
    combined[i] = combined[j];
    combined[j] = tmp;
  }
  return {
    options: combined.map((c) => c.text),
    correctOptionIndex: combined.findIndex((c) => c.isCorrect)
  };
}

const TOPIC_OPTIMAL_STRATEGIES = {
  Arrays: 'Single-pass Hash Map or prefix-state tracking to resolve lookups in `O(1)` amortized time',
  Strings: 'Frequency array (`int[26]`/`int[128]`) or two-pointer scan without repeated string copies',
  'Two Pointers': 'Converging `left`/`right` pointers advancing monotonically based on sorted or partition invariants',
  'Sliding Window': 'Expand `right` pointer and shrink `left` only when the window constraint is violated',
  'Binary Search': 'Maintain monotonic `[lo, hi]` search bounds and discard half the search space per iteration',
  'Linked List': 'In-place `prev`/`curr`/`next` pointer rewiring or fast/slow (`2x`/`1x`) pointers in `O(1)` space',
  Stacks: 'Monotonic Stack storing unresolved indices so each element is pushed and popped at most once',
  Queues: 'FIFO Queue / Deque preserving level-order or sliding-window extremum candidates in `O(n)`',
  Trees: 'Recursive DFS post-order/pre-order state propagation or BFS level-order queue traversal',
  Graphs: 'Adjacency list traversal (`BFS`/`DFS`) with a `visited` set/array to prevent cycle re-visitation',
  Backtracking: 'Choose -> Recurse -> Undo state in-place on a decision tree with early pruning',
  'Dynamic Programming': 'Define recurrence state `dp[i]` and reuse overlapping subproblem results bottom-up or via memoization'
};

const isGenericHint = (text = '') =>
  /identify the core .* invariant|avoid redundant recomputation|optimal .* pattern/i.test(text);

function buildRichAssessmentQuestion(problem, variant = 0) {
  const topic = problem.topic || 'Arrays';
  const complexity = problem.optimalComplexity || 'Time: O(n) | Space: O(1)';
  const hints = problem.hints || [];
  const ex1 = problem.examples?.[0];
  const topicPool = TOPIC_DISTRACTOR_POOLS[topic] || TOPIC_DISTRACTOR_POOLS.Arrays;
  const fallbackStrategy = TOPIC_OPTIMAL_STRATEGIES[topic] || TOPIC_OPTIMAL_STRATEGIES.Arrays;
  const seedKey = `${problem.problemId}::v${variant}`;

  if (variant === 1) {
    const { options, correctOptionIndex } = shuffleWithCorrect(
      complexity,
      COMPLEXITY_DISTRACTORS,
      seedKey
    );
    const contextSnippet = ex1?.input ? ` (e.g., \`${ex1.input}\`)` : '';
    return {
      variant: 1,
      prompt: `What is the optimal Time and Space complexity for \`${problem.title}\`${contextSnippet}?`,
      options,
      correctOptionIndex,
      explanation: `Optimal \`${problem.title}\` achieves \`${complexity}\`. ${
        !isGenericHint(hints[1]) && hints[1] ? hints[1] : fallbackStrategy
      }`.trim()
    };
  }

  if (variant === 2) {
    const rawHint0 = hints[0] || '';
    const correctInvariant =
      rawHint0 && !isGenericHint(rawHint0) ? rawHint0 : fallbackStrategy;
    const { options, correctOptionIndex } = shuffleWithCorrect(
      correctInvariant,
      topicPool,
      seedKey
    );
    const contextSnippet = ex1?.input ? ` on inputs like \`${ex1.input}\`` : '';
    return {
      variant: 2,
      prompt: `Which algorithmic invariant is critical when implementing \`${problem.title}\`${contextSnippet}?`,
      options,
      correctOptionIndex,
      explanation: `${correctInvariant}. Target complexity: \`${complexity}\`.`
    };
  }

  // Variant 0: Concrete Pattern & Optimal Strategy
  const rawHint1 = hints[1] || '';
  const correctStrategy =
    rawHint1 && !isGenericHint(rawHint1) ? rawHint1 : fallbackStrategy;
  const { options, correctOptionIndex } = shuffleWithCorrect(
    correctStrategy,
    topicPool,
    seedKey
  );
  const exampleHint = ex1?.input && ex1?.output ? ` (e.g., \`${ex1.input}\` -> \`${ex1.output}\`)` : '';
  return {
    variant: 0,
    prompt: `Which approach solves \`${problem.title}\`${exampleHint} in optimal \`${complexity}\`?`,
    options,
    correctOptionIndex,
    explanation: `${correctStrategy}. Optimal complexity: \`${complexity}\`.`
  };
}

exports.getAssessmentQuestions = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const { track = 'full', topic = 'Arrays' } = req.query;

    const allProblems = await DSAProblem.find({ problemId: { $in: BANK_PROBLEM_IDS } })
      .select('-testCases -starterCodeByLang')
      .lean();

    let count = 10;
    let pool = [];

    if (track === 'custom' || track === 'sprint') {
      count = 6;
      const normalizedTopic = String(topic || 'Arrays').trim();
      if (normalizedTopic === 'Stacks & Queues') {
        pool = allProblems.filter((p) => p.topic === 'Stacks' || p.topic === 'Queues');
      } else {
        pool = allProblems.filter((p) => p.topic === normalizedTopic);
      }
      pool = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
    } else if (track === 'tcs_nqt' || track === 'tcs') {
      count = 8;
      const tcsTopics = new Set(['Arrays', 'Strings', 'Two Pointers', 'Stacks', 'Queues']);
      const candidates = allProblems.filter((p) => tcsTopics.has(p.topic));
      pool = [...candidates].sort(() => Math.random() - 0.5).slice(0, count);
    } else if (track === 'trees_graphs_dp' || track === 'deep') {
      count = 8;
      const deepTopics = new Set(['Trees', 'Graphs', 'Dynamic Programming', 'Backtracking']);
      const candidates = allProblems.filter((p) => deepTopics.has(p.topic));
      pool = [...candidates].sort(() => Math.random() - 0.5).slice(0, count);
    } else {
      count = 10;
      const pickedIds = new Set();
      const seenTopics = new Set();
      const shuffled = [...allProblems].sort(() => Math.random() - 0.5);
      for (const p of shuffled) {
        if (!seenTopics.has(p.topic) && pool.length < count) {
          seenTopics.add(p.topic);
          pickedIds.add(p.problemId);
          pool.push(p);
        }
      }
      for (const p of shuffled) {
        if (pool.length >= count) break;
        if (!pickedIds.has(p.problemId)) {
          pickedIds.add(p.problemId);
          pool.push(p);
        }
      }
    }

    const questions = pool.map((p, idx) => {
      const variant = idx % 3;
      const richQ = buildRichAssessmentQuestion(p, variant);
      return {
        problemId: p.problemId,
        title: p.title,
        topic: p.topic,
        difficulty: p.difficulty,
        description: p.description,
        optimalComplexity: p.optimalComplexity,
        variant,
        assessmentQuestion: {
          prompt: richQ.prompt,
          options: richQ.options,
          codeSnippet: p.assessmentQuestion?.codeSnippet || undefined
        }
      };
    });

    res.json({
      success: true,
      track,
      topic: track === 'custom' || track === 'sprint' ? topic : 'Mixed',
      questions
    });
  } catch (err) {
    next(err);
  }
};

exports.submitAssessment = async (req, res, next) => {
  try {
    await ensureProblemsSeeded();
    const {
      answers = [],
      difficulty = 'Mixed',
      topicFilter = 'Mixed',
      timeTakenSeconds = 0
    } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ message: 'At least one question is required' });
    }

    const requestedIds = answers.map((a) => a.problemId).filter(Boolean);
    const dbProblems = await DSAProblem.find({
      problemId: { $in: requestedIds }
    }).lean();
    const problemMap = new Map(dbProblems.map((p) => [p.problemId, p]));
    for (const bp of DSA_PROBLEM_BANK) {
      if (!problemMap.has(bp.problemId) && requestedIds.includes(bp.problemId)) {
        problemMap.set(bp.problemId, bp);
      }
    }

    let correctCount = 0;
    const topicMap = new Map();
    const evaluatedAnswers = [];
    const reviewAnswers = [];

    for (const ans of answers) {
      const problem = problemMap.get(ans.problemId);
      if (!problem) continue;

      const useRichVariant = ans.variant !== undefined && ans.variant !== null;
      const richQ = useRichVariant
        ? buildRichAssessmentQuestion(problem, Number(ans.variant) || 0)
        : null;

      const correctIdx = richQ
        ? richQ.correctOptionIndex
        : problem.assessmentQuestion?.correctOptionIndex ?? problem.correctOptionIndex ?? 0;
      const options = richQ
        ? richQ.options
        : problem.assessmentQuestion?.options || problem.options || [];
      const promptText = richQ
        ? richQ.prompt
        : problem.assessmentQuestion?.prompt || problem.description;
      const explanationText = richQ
        ? richQ.explanation
        : problem.assessmentQuestion?.explanation ||
          `Review ${problem.topic} fundamentals for ${problem.title}.`;

      const rawChoice =
        ans.selectedOption !== undefined ? ans.selectedOption : ans.selectedOptionIndex;
      const chosenIdx =
        rawChoice === null || rawChoice === undefined || Number.isNaN(Number(rawChoice))
          ? -1
          : Number(rawChoice);
      const isCorrect = chosenIdx >= 0 && chosenIdx === Number(correctIdx);

      if (isCorrect) correctCount += 1;

      const topicEntry = topicMap.get(problem.topic) || { correct: 0, total: 0 };
      topicEntry.total += 1;
      if (isCorrect) topicEntry.correct += 1;
      topicMap.set(problem.topic, topicEntry);

      evaluatedAnswers.push({
        problemId: problem.problemId,
        selectedOption: chosenIdx,
        selectedOptionIndex: chosenIdx,
        isCorrect,
        topic: problem.topic
      });

      reviewAnswers.push({
        problemId: problem.problemId,
        title: problem.title,
        topic: problem.topic,
        difficulty: problem.difficulty,
        optimalComplexity: problem.optimalComplexity || '',
        prompt: promptText,
        options,
        selectedOption: chosenIdx,
        selectedOptionIndex: chosenIdx,
        correctOptionIndex: correctIdx,
        isCorrect,
        explanation: explanationText
      });
    }

    const totalQuestions = evaluatedAnswers.length || 1;
    const score = Math.round((correctCount / totalQuestions) * 100);

    const topicBreakdown = Array.from(topicMap.entries()).map(([topic, stats]) => {
      const pct = Math.round((stats.correct / stats.total) * 100);
      return {
        topic,
        correct: stats.correct,
        total: stats.total,
        percentage: pct,
        accuracy: pct
      };
    });

    const weakTopics = topicBreakdown
      .filter((t) => t.accuracy < 50)
      .map((t) => t.topic);

    const userId =
      req.user?._id || req.user?.id || req.user?.userId || req.user?.sub || req.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const assessment = await DSAAssessment.create({
      userId,
      score,
      totalQuestions,
      correctAnswers: correctCount,
      difficulty,
      topicFilter,
      timeTakenSeconds,
      answers: evaluatedAnswers,
      topicBreakdown,
      weakTopics
    });

    // Auto-inject weak topics (< 50%) into the student's Roadmap
    let roadmapUpdated = false;
    const existingRoadmap = await Roadmap.findOne({ userId });
    if (existingRoadmap) {
      const { roadmap: updatedRoadmap, modified } = processDSAFeedback(
        { topicBreakdown, weakTopics },
        existingRoadmap
      );
      if (modified) {
        await updatedRoadmap.save();
        roadmapUpdated = true;
      }
    }

    const recommendedActions =
      weakTopics.length > 0
        ? weakTopics.map((t) => `Practice 3–5 ${t} problems in the DSA Sheet to raise mastery above 50%.`)
        : ['Maintain momentum by tackling Medium/Hard problems in the Top 250 Placement Sheet.'];

    res.status(201).json({
      success: true,
      assessment,
      reviewAnswers,
      reviewDetails: reviewAnswers,
      weakTopics,
      recommendedActions,
      roadmapUpdated
    });
  } catch (err) {
    next(err);
  }
};

exports.getAssessmentHistory = async (req, res, next) => {
  try {
    const userId =
      req.user?._id || req.user?.id || req.user?.userId || req.user?.sub || req.userId;
    const assessments = await DSAAssessment.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    res.json({ success: true, assessments });
  } catch (err) {
    next(err);
  }
};
