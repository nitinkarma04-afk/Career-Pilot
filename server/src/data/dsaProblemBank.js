const { ARRAYS_STRINGS_SHEET } = require('./sheets/arraysStringsSheet');
const { LINKED_LIST_STACKS_QUEUES_SHEET } = require('./sheets/linkedListStacksQueuesSheet');
const { TREES_GRAPHS_SHEET } = require('./sheets/treesGraphsSheet');
const { DP_BACKTRACKING_GREEDY_SHEET } = require('./sheets/dpBacktrackingGreedySheet');
const { PLACEMENT_250_ADDON_SHEET } = require('./sheets/placement250AddonSheet');

const DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stacks',
  'Queues',
  'Trees',
  'Graphs',
  'Backtracking',
  'Dynamic Programming'
];

const RAW_COMBINED = [
  ...ARRAYS_STRINGS_SHEET,
  ...LINKED_LIST_STACKS_QUEUES_SHEET,
  ...TREES_GRAPHS_SHEET,
  ...DP_BACKTRACKING_GREEDY_SHEET,
  ...PLACEMENT_250_ADDON_SHEET
];

// Deduplicate strictly by problemId and normalized title
const seenIds = new Set();
const seenTitles = new Set();
const DSA_PROBLEM_BANK = [];

for (const prob of RAW_COMBINED) {
  const normTitle = String(prob.title || '').trim().toLowerCase();
  if (seenIds.has(prob.problemId) || seenTitles.has(normTitle)) continue;
  seenIds.add(prob.problemId);
  seenTitles.add(normTitle);
  DSA_PROBLEM_BANK.push(prob);
}

module.exports = { DSA_PROBLEM_BANK, DSA_TOPICS };
