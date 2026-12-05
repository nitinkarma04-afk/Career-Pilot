const { buildProblem } = require('./sheetBuilder');

/**
 * Sheet 3: Binary Trees, BST & Graphs (50 problems: dsa-106 .. dsa-155)
 */
const RAW_TREES_GRAPHS = [
  // --- TREES (25) ---
  {
    problemId: 'dsa-106',
    title: 'Invert Binary Tree',
    description: 'Given the root of a binary tree, invert the tree (mirror its left and right subtrees) and return its root.',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '78.2%',
    companyTags: ['Google', 'Amazon', 'TCS NQT'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Swap root.left and root.right.', 'Recursively invert both subtrees (or use a BFS queue).']
  },
  {
    problemId: 'dsa-107',
    title: 'Maximum Depth of Binary Tree',
    description: 'Return the maximum depth of a binary tree (number of nodes along the longest root-to-leaf path).',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '76.4%',
    companyTags: ['TCS NQT', 'Infosys', 'Amazon'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Base case: null node has depth 0.', 'Return 1 + max(maxDepth(root.left), maxDepth(root.right)).']
  },
  {
    problemId: 'dsa-108',
    title: 'Diameter of Binary Tree',
    description: 'Return the length (number of edges) of the longest path between any two nodes in a tree.',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '61.5%',
    companyTags: ['Amazon', 'Microsoft', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Diameter through node = leftHeight + rightHeight.', 'Compute heights bottom-up while updating global maxDiameter.']
  },
  {
    problemId: 'dsa-109',
    title: 'Balanced Binary Tree',
    description: 'Determine if a binary tree is height-balanced (subtree heights differ by at most 1).',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '53.4%',
    companyTags: ['TCS NQT', 'Wipro', 'Amazon'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Return -1 from height helper whenever an unbalanced subtree is detected.', 'Avoid recomputing height from scratch at each node.']
  },
  {
    problemId: 'dsa-110',
    title: 'Same Tree',
    description: 'Given roots of two binary trees p and q, check if they are structurally identical with equal node values.',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '63.6%',
    companyTags: ['Infosys', 'Cognizant', 'Amazon'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['If both nodes are null return true; if only one is null return false.', 'Check p.val === q.val and recurse on left and right.']
  },
  {
    problemId: 'dsa-111',
    title: 'Subtree of Another Tree',
    description: 'Return true if there is a subtree of root with the same structure and node values as subRoot.',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '49.0%',
    companyTags: ['Amazon', 'Microsoft', 'Accenture'],
    optimalComplexity: 'Time: O(m * n) | Space: O(h)',
    hints: ['At each node in root, check isSameTree(root, subRoot).', 'Otherwise recurse on root.left or root.right.']
  },
  {
    problemId: 'dsa-112',
    title: 'Lowest Common Ancestor of a BST',
    description: 'Find the lowest common ancestor (LCA) node of two given nodes p and q in a Binary Search Tree.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '66.4%',
    companyTags: ['Amazon', 'Microsoft', 'TCS NQT'],
    optimalComplexity: 'Time: O(h) | Space: O(1)',
    hints: ['If both p and q are smaller than root, go left; if both greater, go right.', 'The first split point is the LCA.']
  },
  {
    problemId: 'dsa-113',
    title: 'Binary Tree Level Order Traversal',
    description: 'Return the level order traversal of a binary tree’s node values (left to right, level by level).',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '68.6%',
    companyTags: ['Amazon', 'Microsoft', 'Infosys'],
    optimalComplexity: 'Time: O(n) | Space: O(n)',
    hints: ['Use a Queue initialized with root.', 'Process levelSize = queue.length nodes per iteration.']
  },
  {
    problemId: 'dsa-114',
    title: 'Binary Tree Right Side View',
    description: 'Return the values of the nodes you can see ordered from top to bottom when standing on the right side.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '64.6%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(n) | Space: O(n)',
    hints: ['Run BFS level order and record the last node of each level.', 'Or run DFS visiting right child before left child, recording first node at each depth.']
  },
  {
    problemId: 'dsa-115',
    title: 'Count Good Nodes in Binary Tree',
    description: 'A node X is good if in the path from root to X there are no nodes with a value greater than X.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '73.3%',
    companyTags: ['Microsoft', 'Amazon', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Pass maxSoFar down the DFS path.', 'Increment count when node.val >= maxSoFar.']
  },
  {
    problemId: 'dsa-116',
    title: 'Validate Binary Search Tree',
    description: 'Determine if a binary tree is a valid Binary Search Tree (BST).',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '33.6%',
    companyTags: ['Amazon', 'Microsoft', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Pass valid (minBound, maxBound) range down recursively.', 'Ensure minBound < node.val < maxBound at every node.']
  },
  {
    problemId: 'dsa-117',
    title: 'Kth Smallest Element in a BST',
    description: 'Given the root of a BST and an integer k, return the kth smallest value in the tree.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '73.9%',
    companyTags: ['Amazon', 'Google', 'TCS NQT'],
    optimalComplexity: 'Time: O(h + k) | Space: O(h)',
    hints: ['Inorder traversal of a BST visits nodes in sorted ascending order.', 'Use an iterative stack to stop early at the kth visited node.']
  },
  {
    problemId: 'dsa-118',
    title: 'Construct Binary Tree from Preorder & Inorder',
    description: 'Reconstruct a binary tree from its preorder and inorder traversal arrays.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '65.3%',
    companyTags: ['Amazon', 'Microsoft', 'Infosys'],
    optimalComplexity: 'Time: O(n) | Space: O(n)',
    hints: ['Preorder[0] is always the root.', 'Use a Hash Map of inorder indices to split left and right subtrees in O(1).']
  },
  {
    problemId: 'dsa-119',
    title: 'Binary Tree Maximum Path Sum',
    description: 'Return the maximum path sum of any non-empty path in a binary tree.',
    difficulty: 'Hard',
    topic: 'Trees',
    acceptanceRate: '40.5%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Clamp negative branch gains to 0: max(0, dfs(child)).', 'Update globalMax with node.val + leftGain + rightGain, but return node.val + max(leftGain, rightGain).']
  },
  {
    problemId: 'dsa-120',
    title: 'Serialize and Deserialize Binary Tree',
    description: 'Design an algorithm to serialize a binary tree to a string and deserialize it back.',
    difficulty: 'Hard',
    topic: 'Trees',
    acceptanceRate: '57.7%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n) | Space: O(n)',
    hints: ['Use Preorder DFS recording "N" for null nodes.', 'Deserialize by consuming tokens from a queue/index pointer.']
  },
  {
    problemId: 'dsa-121',
    title: 'Lowest Common Ancestor of a Binary Tree',
    description: 'Find the lowest common ancestor of two nodes p and q in a general binary tree.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '64.3%',
    companyTags: ['Amazon', 'Microsoft', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['If root is null, p, or q, return root.', 'If both left and right calls return non-null, current root is the LCA.']
  },
  {
    problemId: 'dsa-122',
    title: 'Binary Tree Zigzag Level Order Traversal',
    description: 'Return the zigzag level order traversal (left-to-right, then right-to-left alternating).',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '60.2%',
    companyTags: ['Amazon', 'Microsoft', 'Infosys'],
    optimalComplexity: 'Time: O(n) | Space: O(n)',
    hints: ['Run standard BFS level order.', 'Reverse or insert from back on odd-numbered levels.']
  },
  {
    problemId: 'dsa-123',
    title: 'Symmetric Tree',
    description: 'Check whether a binary tree is a mirror of itself around its center.',
    difficulty: 'Easy',
    topic: 'Trees',
    acceptanceRate: '57.8%',
    companyTags: ['TCS NQT', 'Wipro', 'Amazon'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Compare left and right subtrees with a mirror helper.', 'Verify left.val === right.val, isMirror(left.left, right.right), and isMirror(left.right, right.left).']
  },
  {
    problemId: 'dsa-124',
    title: 'Path Sum II',
    description: 'Return all root-to-leaf paths where the sum of the node values equals targetSum.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '59.4%',
    companyTags: ['Amazon', 'Accenture', 'Infosys'],
    optimalComplexity: 'Time: O(n^2) | Space: O(h)',
    hints: ['Use DFS with backtracking on the current path array.', 'Record a copy of path when reaching a leaf with remainingSum === node.val.']
  },
  {
    problemId: 'dsa-125',
    title: 'Flatten Binary Tree to Linked List',
    description: 'Flatten a binary tree into a right-skewed linked list in-place in preorder order.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '66.9%',
    companyTags: ['Microsoft', 'Amazon', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(1)',
    hints: ['For each node with a left child, find the rightmost node of its left subtree.', 'Attach node.right to that rightmost node and move node.left to node.right.']
  },
  {
    problemId: 'dsa-126',
    title: 'Delete Node in a BST',
    description: 'Delete a node with value key from a BST and return the updated root.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '52.1%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(h) | Space: O(h)',
    hints: ['Search for key using BST property.', 'When a node has 2 children, replace its value with its inorder successor and delete the successor.']
  },
  {
    problemId: 'dsa-127',
    title: 'Vertical Order Traversal of a Binary Tree',
    description: 'Return vertical order traversal sorted by column, then row, then node value.',
    difficulty: 'Hard',
    topic: 'Trees',
    acceptanceRate: '49.1%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n log n) | Space: O(n)',
    hints: ['Track (col, row, val) during BFS or DFS.', 'Group by col and sort nodes sharing (col, row) by value.']
  },
  {
    problemId: 'dsa-128',
    title: 'Populating Next Right Pointers in Each Node',
    description: 'Populate each next pointer to point to its next right node at the same level.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '63.8%',
    companyTags: ['Microsoft', 'Amazon', 'TCS NQT'],
    optimalComplexity: 'Time: O(n) | Space: O(1)',
    hints: ['Use already established next pointers at level L to connect level L + 1.', 'Connect left.next = right and right.next = curr.next.left.']
  },
  {
    problemId: 'dsa-129',
    title: 'Boundary Traversal of Binary Tree',
    description: 'Return the anti-clockwise boundary traversal (left boundary, leaves, reverse right boundary).',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '48.2%',
    companyTags: ['TCS NQT', 'Amazon', 'Infosys'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Handle root, left boundary (excluding leaves), all leaves via DFS, and right boundary in reverse.', 'Skip leaves when collecting left/right boundaries to avoid duplicates.']
  },
  {
    problemId: 'dsa-130',
    title: 'Recover Binary Search Tree',
    description: 'Two elements of a BST were swapped by mistake. Recover the tree without changing its structure.',
    difficulty: 'Medium',
    topic: 'Trees',
    acceptanceRate: '54.7%',
    companyTags: ['Amazon', 'Microsoft', 'Google'],
    optimalComplexity: 'Time: O(n) | Space: O(h)',
    hints: ['Inorder traversal should be strictly increasing.', 'Find the first and last inversions where prev.val > curr.val and swap their values.']
  },

  // --- GRAPHS (25) ---
  {
    problemId: 'dsa-131',
    title: 'Number of Islands',
    description: 'Given an m x n 2D grid of "1"s (land) and "0"s (water), return the number of islands.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '60.6%',
    companyTags: ['Amazon', 'Microsoft', 'Google'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['Iterate cells; on "1", increment count and flood-fill with DFS/BFS.', 'Mark visited land cells as "0" to prevent re-visiting.']
  },
  {
    problemId: 'dsa-132',
    title: 'Clone Graph',
    description: 'Return a deep copy (clone) of a connected undirected graph.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '59.6%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V)',
    hints: ['Keep a Map from original Node -> cloned Node.', 'Clone neighbors recursively via DFS or iteratively via BFS.']
  },
  {
    problemId: 'dsa-133',
    title: 'Max Area of Island',
    description: 'Return the maximum area of an island (connected 4-directionally) in a binary grid.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '72.6%',
    companyTags: ['Amazon', 'Google', 'Infosys'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['DFS returns 1 + sum of 4-directional neighbor areas.', 'Track maxArea across all starting land cells.']
  },
  {
    problemId: 'dsa-134',
    title: 'Pacific Atlantic Water Flow',
    description: 'Return coordinates where water can flow to both the Pacific and Atlantic oceans.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '56.4%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['Reverse the flow: start DFS/BFS from ocean borders moving uphill.', 'Return the intersection of cells reachable from both oceans.']
  },
  {
    problemId: 'dsa-135',
    title: 'Surrounded Regions',
    description: 'Capture all regions of "O" that are 4-directionally surrounded by "X" by flipping them to "X".',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '41.0%',
    companyTags: ['Amazon', 'Microsoft', 'Accenture'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['Any "O" connected to the grid border cannot be captured.', 'Mark border-connected "O"s as safe ("T"), flip remaining "O" -> "X", then restore "T" -> "O".']
  },
  {
    problemId: 'dsa-136',
    title: 'Rotting Oranges',
    description: 'Return the minimum minutes until no fresh orange remains, or -1 if impossible.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '55.4%',
    companyTags: ['Amazon', 'Microsoft', 'TCS NQT'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['Use multi-source BFS starting with all initially rotten oranges in the queue.', 'Track freshCount and decrement it as adjacent oranges rot minute by minute.']
  },
  {
    problemId: 'dsa-137',
    title: 'Course Schedule (Cycle Detection)',
    description: 'Return true if you can finish all numCourses given prerequisite pairs [a, b].',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '47.8%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V + E)',
    hints: ['Build a directed adjacency list and in-degree array.', 'Run Kahn’s BFS Topological Sort; return processedCount === numCourses.']
  },
  {
    problemId: 'dsa-138',
    title: 'Course Schedule II (Topological Order)',
    description: 'Return a valid ordering of courses to finish all courses, or [] if impossible.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '51.9%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V + E)',
    hints: ['Enqueue all nodes with inDegree === 0.', 'Pop nodes, append to order, and decrement neighbors’ in-degrees.']
  },
  {
    problemId: 'dsa-139',
    title: 'Number of Connected Components (Union-Find)',
    description: 'Count the number of connected components in an undirected graph of n nodes.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '63.4%',
    companyTags: ['Google', 'Amazon', 'Infosys'],
    optimalComplexity: 'Time: O(E * alpha(V)) | Space: O(V)',
    hints: ['Initialize parent[i] = i and components = n.', 'Union each edge; decrement components whenever two distinct roots merge.']
  },
  {
    problemId: 'dsa-140',
    title: 'Redundant Connection',
    description: 'Find an edge that can be removed so the resulting graph of n nodes is a tree.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '63.9%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n * alpha(n)) | Space: O(n)',
    hints: ['Process edges in order using Union-Find.', 'The first edge whose endpoints already share the same root creates the cycle.']
  },
  {
    problemId: 'dsa-141',
    title: 'Word Ladder',
    description: 'Find the length of the shortest transformation sequence from beginWord to endWord changing 1 letter at a time.',
    difficulty: 'Hard',
    topic: 'Graphs',
    acceptanceRate: '40.8%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(M^2 * N) | Space: O(M * N)',
    hints: ['Run BFS from beginWord using a Set of unvisited dictionary words.', 'Generate all 26 single-character mutations at each position.']
  },
  {
    problemId: 'dsa-142',
    title: 'Is Graph Bipartite?',
    description: 'Return true if the graph nodes can be 2-colored such that no two adjacent nodes share a color.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '56.6%',
    companyTags: ['Amazon', 'Google', 'TCS NQT'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V)',
    hints: ['Color unvisited components with 0 and 1 using BFS/DFS.', 'If a neighbor already has the same color, return false.']
  },
  {
    problemId: 'dsa-143',
    title: 'Shortest Path in Binary Matrix',
    description: 'Return the length of the shortest clear path from top-left to bottom-right moving 8-directionally.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '48.6%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n^2) | Space: O(n^2)',
    hints: ['Use BFS from (0, 0) if grid[0][0] === 0.', 'Mark visited cells in-place to guarantee shortest path in unweighted grid.']
  },
  {
    problemId: 'dsa-144',
    title: 'Network Delay Time (Dijkstra)',
    description: 'Return the minimum time it takes for all n nodes to receive a signal sent from node k.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '55.3%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(E log V) | Space: O(V + E)',
    hints: ['Run Dijkstra’s shortest-path algorithm with a Min-Heap from source k.', 'Answer is max(dist[1..n]), or -1 if any node is unreachable.']
  },
  {
    problemId: 'dsa-145',
    title: 'Cheapest Flights Within K Stops',
    description: 'Find the cheapest price from src to dst with at most k stops.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '39.6%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(k * E) | Space: O(V)',
    hints: ['Use Bellman-Ford for k + 1 iterations.', 'Relax edges using a copy of distances from the previous iteration so stops stay <= k.']
  },
  {
    problemId: 'dsa-146',
    title: 'Flood Fill',
    description: 'Perform a flood fill on an image starting from pixel (sr, sc) with newColor.',
    difficulty: 'Easy',
    topic: 'Graphs',
    acceptanceRate: '65.1%',
    companyTags: ['TCS NQT', 'Infosys', 'Wipro'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['If originalColor === newColor, return image immediately.', 'DFS/BFS 4-directionally replacing originalColor with newColor.']
  },
  {
    problemId: 'dsa-147',
    title: 'Find Eventual Safe States',
    description: 'Return all nodes in a directed graph that do not lead to any cycle.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '63.9%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V)',
    hints: ['Use 3-state DFS (0=unvisited, 1=visiting, 2=safe).', 'A node is safe iff all its outgoing neighbors are safe.']
  },
  {
    problemId: 'dsa-148',
    title: 'Accounts Merge',
    description: 'Merge user accounts that share at least one common email address.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '58.3%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(N log N) | Space: O(N)',
    hints: ['Map each email to the first account index that owns it and Union-Find accounts.', 'Group emails by root account and sort lexicographically.']
  },
  {
    problemId: 'dsa-149',
    title: 'Min Cost to Connect All Points (MST)',
    description: 'Return the minimum Manhattan distance cost to connect all 2D points into a single spanning tree.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '67.7%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(n^2) | Space: O(n)',
    hints: ['Use Prim’s MST algorithm without building all O(n^2) edges upfront.', 'Maintain minDist[i] to the current MST and pick the closest unvisited node each step.']
  },
  {
    problemId: 'dsa-150',
    title: 'Alien Dictionary',
    description: 'Derive the character order of an alien language from a sorted list of words.',
    difficulty: 'Hard',
    topic: 'Graphs',
    acceptanceRate: '36.2%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(C) | Space: O(1)',
    hints: ['Compare adjacent words to find the first differing character and add a directed edge.', 'Check invalid prefix cases (e.g. "abc" before "ab") and run Topological Sort.']
  },
  {
    problemId: 'dsa-151',
    title: 'Swim in Rising Water',
    description: 'Find the minimum time t to swim from (0, 0) to (n-1, n-1) where elevation <= t.',
    difficulty: 'Hard',
    topic: 'Graphs',
    acceptanceRate: '61.7%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(n^2 log n) | Space: O(n^2)',
    hints: ['Run Dijkstra tracking the maximum elevation along the path.', 'Use a Min-Heap ordered by maxElevation so far.']
  },
  {
    problemId: 'dsa-152',
    title: '01 Matrix (Nearest Zero Distance)',
    description: 'Return the distance of the nearest 0 for each cell in a binary matrix.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '49.9%',
    companyTags: ['Amazon', 'Infosys', 'Accenture'],
    optimalComplexity: 'Time: O(m * n) | Space: O(m * n)',
    hints: ['Enqueue all 0 cells at distance 0 in a multi-source BFS.', 'Relax 1 cells with dist + 1 when first visited.']
  },
  {
    problemId: 'dsa-153',
    title: 'Path With Minimum Effort',
    description: 'Find a route from top-left to bottom-right minimizing the maximum absolute height difference between adjacent cells.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '60.4%',
    companyTags: ['Google', 'Amazon', 'Microsoft'],
    optimalComplexity: 'Time: O(m * n log(m * n)) | Space: O(m * n)',
    hints: ['Run modified Dijkstra where edge weight is |h1 - h2| and path cost is max edge.', 'Pop smallest effort cell from Min-Heap until reaching (m-1, n-1).']
  },
  {
    problemId: 'dsa-154',
    title: 'Critical Connections in a Network (Bridges)',
    description: 'Return all bridge edges in an undirected connected network.',
    difficulty: 'Hard',
    topic: 'Graphs',
    acceptanceRate: '56.9%',
    companyTags: ['Amazon', 'Google', 'Microsoft'],
    optimalComplexity: 'Time: O(V + E) | Space: O(V + E)',
    hints: ['Run Tarjan’s Bridge-Finding DFS tracking discovery time tin[u] and low[u].', 'Edge (u, v) is a bridge if low[v] > tin[u].']
  },
  {
    problemId: 'dsa-155',
    title: 'Number of Provinces',
    description: 'Given an n x n adjacency matrix isConnected, return the total number of provinces.',
    difficulty: 'Medium',
    topic: 'Graphs',
    acceptanceRate: '67.4%',
    companyTags: ['TCS NQT', 'Infosys', 'Amazon'],
    optimalComplexity: 'Time: O(n^2) | Space: O(n)',
    hints: ['Track a visited array of length n.', 'Run DFS/BFS or Union-Find for each unvisited city and increment province count.']
  }
];

const TREES_GRAPHS_SHEET = RAW_TREES_GRAPHS.map(buildProblem);
module.exports = { TREES_GRAPHS_SHEET };
