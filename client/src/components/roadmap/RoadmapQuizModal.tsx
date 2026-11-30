import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Award,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { RoadmapTask } from '../../types';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface RoadmapQuizModalProps {
  isOpen: boolean;
  task: RoadmapTask | null;
  onClose: () => void;
  onPassed: (score: number) => void;
}

const QUESTION_BANKS: Record<string, QuizQuestion[]> = {
  sql: [
    {
      id: 'sql-1',
      question: 'Which SQL clause filters groups after an aggregation like COUNT() or SUM()?',
      options: ['WHERE', 'HAVING', 'GROUP BY', 'ORDER BY'],
      correctIndex: 1,
      explanation: 'WHERE filters individual rows before grouping, whereas HAVING filters aggregated groups.',
    },
    {
      id: 'sql-2',
      question: 'What is the primary benefit of adding a B-Tree index on a frequently queried column?',
      options: [
        'Reduces disk storage used by the table',
        'Speeds up SELECT lookups from O(N) scan to O(log N)',
        'Eliminates the need for primary keys',
        'Makes INSERT and DELETE operations faster',
      ],
      correctIndex: 1,
      explanation: 'Indexes accelerate read lookups using sorted tree traversal at the cost of slightly slower writes.',
    },
    {
      id: 'sql-3',
      question: 'Which JOIN returns all rows from the left table and matching rows from the right table (or NULL if no match)?',
      options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'],
      correctIndex: 1,
      explanation: 'LEFT JOIN preserves every row from the left table even when no matching row exists in the right table.',
    },
    {
      id: 'sql-4',
      question: 'In ACID transactions, what does "Atomicity" guarantee?',
      options: [
        'Data is replicated across multiple regions',
        'All operations in a transaction succeed together or roll back completely',
        'Queries always execute in under 10ms',
        'Tables are normalized to 3NF',
      ],
      correctIndex: 1,
      explanation: 'Atomicity ensures an all-or-nothing execution unit so partial updates never persist on failure.',
    },
    {
      id: 'sql-5',
      question: 'Which command helps inspect the execution plan and see if a query uses an index or full table scan?',
      options: ['DESCRIBE', 'EXPLAIN', 'ANALYZE TABLE', 'SHOW INDEXES'],
      correctIndex: 1,
      explanation: 'EXPLAIN (or EXPLAIN ANALYZE) shows the query planner’s chosen scan type, indexes, and cost.',
    },
    {
      id: 'sql-6',
      question: 'Why does a composite index on (user_id, created_at) speed up `WHERE user_id = 5 ORDER BY created_at DESC`?',
      options: [
        'It compresses the created_at column',
        'It satisfies both the equality filter and sort order using the leftmost prefix',
        'It automatically partitions the table by day',
        'It converts joins into subqueries',
      ],
      correctIndex: 1,
      explanation: 'Following the leftmost prefix rule lets the engine filter user_id and read created_at in sorted order.',
    },
    {
      id: 'sql-7',
      question: 'What is the N+1 query problem in backend applications?',
      options: [
        'Running 1 query to fetch N parent records followed by N separate queries for child records',
        'Having more than N+1 indexes on a single table',
        'Returning N+1 columns in SELECT *',
        'Using 1-based indexing in SQL',
      ],
      correctIndex: 0,
      explanation: 'N+1 queries cause excessive database round-trips; batching with JOIN or IN (...) solves it.',
    },
    {
      id: 'sql-8',
      question: 'Which SQL constraint ensures every value in a column matches a primary key in another table?',
      options: ['UNIQUE', 'CHECK', 'FOREIGN KEY', 'DEFAULT'],
      correctIndex: 2,
      explanation: 'FOREIGN KEY enforces referential integrity between related tables.',
    },
    {
      id: 'sql-9',
      question: 'When should you prefer cursor-based pagination over OFFSET/LIMIT on large tables?',
      options: [
        'When the table has fewer than 50 rows',
        'When deep pages cause slow scans because OFFSET must skip thousands of rows',
        'When you need random page jumping to page 500',
        'When the table has no primary key or timestamp',
      ],
      correctIndex: 1,
      explanation: 'Cursor (keyset) pagination uses indexed comparisons (e.g. id < last_id) to stay O(log N) at any depth.',
    },
    {
      id: 'sql-10',
      question: 'In MongoDB vs PostgreSQL, when is a relational database generally preferred?',
      options: [
        'When storing unstructured binary blobs only',
        'When strict schemas, multi-row ACID transactions, and complex joins are required',
        'When you never need indexing',
        'When data has zero relationships',
      ],
      correctIndex: 1,
      explanation: 'Relational databases excel at structured schemas, complex joins, and strong ACID guarantees.',
    },
  ],
  redis: [
    {
      id: 'redis-1',
      question: 'Why is Redis significantly faster than traditional disk-based databases for hot reads?',
      options: [
        'It stores data primarily in-memory (RAM) with single-threaded event-loop execution',
        'It compresses all values into ZIP archives',
        'It runs only inside the browser',
        'It uses HTTP/3 instead of TCP',
      ],
      correctIndex: 0,
      explanation: 'In-memory storage avoids disk seek latency, enabling sub-millisecond reads and writes.',
    },
    {
      id: 'redis-2',
      question: 'In the Cache-Aside pattern, what happens on a cache miss?',
      options: [
        'The server returns 404 immediately',
        'The app queries the primary DB, returns the data, and writes it to Redis with a TTL',
        'Redis automatically queries PostgreSQL itself',
        'All keys in Redis are flushed',
      ],
      correctIndex: 1,
      explanation: 'Cache-aside lets the application populate the cache lazily from the database on a miss.',
    },
    {
      id: 'redis-3',
      question: 'What does setting a TTL (Time-To-Live) on a Redis key prevent?',
      options: [
        'TCP connection timeouts',
        'Stale data persisting forever and unbounded memory growth',
        'SQL injection attacks',
        'JSON serialization errors',
      ],
      correctIndex: 1,
      explanation: 'TTL expires cached keys automatically so stale entries are evicted and memory stays bounded.',
    },
    {
      id: 'redis-4',
      question: 'Which Redis data structure is ideal for implementing a real-time leaderboard?',
      options: ['String', 'Sorted Set (ZSET)', 'HyperLogLog', 'Bitmap'],
      correctIndex: 1,
      explanation: 'Sorted Sets maintain elements ordered by a numeric score in O(log N) time.',
    },
    {
      id: 'redis-5',
      question: 'Which Redis command atomically increments a counter (useful for API rate limiting)?',
      options: ['APPEND', 'INCR', 'HGET', 'LPUSH'],
      correctIndex: 1,
      explanation: 'INCR atomically increments an integer key, making it safe for concurrent rate-limit counters.',
    },
    {
      id: 'redis-6',
      question: 'What is a "Cache Stampede" (Thundering Herd) problem?',
      options: [
        'When a popular key expires and thousands of concurrent requests hit the DB simultaneously',
        'When Redis runs out of CPU cores',
        'When two keys share the same TTL',
        'When a client forgets to close a socket',
      ],
      correctIndex: 0,
      explanation: 'Request coalescing, mutex locks, or probabilistic early expiration prevent stampedes on hot keys.',
    },
    {
      id: 'redis-7',
      question: 'Which eviction policy evicts the least recently accessed keys when Redis reaches maxmemory?',
      options: ['noeviction', 'allkeys-lru', 'volatile-ttl', 'random-flush'],
      correctIndex: 1,
      explanation: 'allkeys-lru removes the least recently used keys to make room for new hot entries.',
    },
    {
      id: 'redis-8',
      question: 'How does Redis Pub/Sub differ from Redis Streams?',
      options: [
        'Pub/Sub is fire-and-forget without persistence; Streams persist messages with consumer groups',
        'Pub/Sub only works for numbers',
        'Streams cannot have multiple consumers',
        'They are identical',
      ],
      correctIndex: 0,
      explanation: 'Pub/Sub drops messages if no subscriber is listening, whereas Streams store durable logs.',
    },
    {
      id: 'redis-9',
      question: 'What is "Write-Through" caching?',
      options: [
        'Writing only to cache and never to the DB',
        'Writing to both the cache and the database synchronously on every write',
        'Deleting cache keys once a month',
        'Reading from cache only during weekends',
      ],
      correctIndex: 1,
      explanation: 'Write-through keeps the cache and primary store consistent on writes at the cost of write latency.',
    },
    {
      id: 'redis-10',
      question: 'Why should you avoid running `KEYS *` in a production Redis instance?',
      options: [
        'It deletes all keys',
        'It blocks the single-threaded event loop while scanning the entire keyspace',
        'It disables persistence',
        'It restarts the Redis server',
      ],
      correctIndex: 1,
      explanation: 'KEYS * is O(N) and blocks all other commands; use SCAN for non-blocking iteration.',
    },
  ],
  docker: [
    {
      id: 'docker-1',
      question: 'What is the main difference between a Docker Image and a Docker Container?',
      options: [
        'An image is a read-only template; a container is a running instance of that image',
        'A container is stored on Docker Hub; an image runs in memory',
        'Images are only for Linux; containers are only for Windows',
        'There is no difference',
      ],
      correctIndex: 0,
      explanation: 'A Docker image is an immutable blueprint, while a container adds a writable layer and active processes.',
    },
    {
      id: 'docker-2',
      question: 'Why are multi-stage builds recommended in production Dockerfiles?',
      options: [
        'They allow running two databases in one container',
        'They discard build tools/dev dependencies from the final image, shrinking size and attack surface',
        'They disable layer caching',
        'They automatically deploy to AWS ECS',
      ],
      correctIndex: 1,
      explanation: 'Multi-stage builds copy only compiled artifacts into a lean runtime image.',
    },
    {
      id: 'docker-3',
      question: 'Why should `COPY package*.json ./` and `RUN npm ci` come before `COPY . .` in a Node.js Dockerfile?',
      options: [
        'Docker requires package.json to be at the top',
        'To leverage Docker layer caching so dependencies aren’t reinstalled when only source code changes',
        'To reduce the container port count',
        'Because npm ci deletes source files',
      ],
      correctIndex: 1,
      explanation: 'Ordering stable dependency files before frequently edited source code maximizes cache hits.',
    },
    {
      id: 'docker-4',
      question: 'What is the purpose of a `.dockerignore` file?',
      options: [
        'To stop Docker from running on startup',
        'To exclude files like node_modules, .env, and .git from the build context',
        'To hide containers from docker ps',
        'To encrypt environment variables',
      ],
      correctIndex: 1,
      explanation: '.dockerignore speeds up builds and prevents leaking secrets or bloated folders into the image.',
    },
    {
      id: 'docker-5',
      question: 'How do you persist database data across container restarts?',
      options: [
        'Store it in /tmp inside the container',
        'Attach a Docker Volume or bind mount',
        'Restart with --rm flag',
        'Rebuild the image every hour',
      ],
      correctIndex: 1,
      explanation: 'Volumes live outside the container’s ephemeral writable layer so data survives restarts.',
    },
    {
      id: 'docker-6',
      question: 'What does `docker-compose.yml` primarily help with?',
      options: [
        'Compiling TypeScript to JavaScript',
        'Defining and running multi-container applications (e.g., API + DB + Redis) together',
        'Replacing Git branches',
        'Minifying CSS files',
      ],
      correctIndex: 1,
      explanation: 'Docker Compose orchestrates services, networks, and volumes declaratively.',
    },
    {
      id: 'docker-7',
      question: 'In `docker run -p 8080:5000 my-app`, what do 8080 and 5000 represent?',
      options: [
        '8080 is container port, 5000 is host port',
        '8080 is host port, 5000 is container port',
        '8080 is memory limit, 5000 is CPU shares',
        'Both are container ports',
      ],
      correctIndex: 1,
      explanation: 'The `-p HOST:CONTAINER` flag maps host port 8080 to container port 5000.',
    },
    {
      id: 'docker-8',
      question: 'Why should production containers avoid running processes as `root`?',
      options: [
        'Root cannot bind to ports above 1024',
        'Running as a non-root user limits damage if the application is compromised',
        'Non-root users get double CPU allocation',
        'Docker refuses to push root images',
      ],
      correctIndex: 1,
      explanation: 'Principle of least privilege reduces container breakout and host escalation risks.',
    },
    {
      id: 'docker-9',
      question: 'What is the difference between `CMD` and `ENTRYPOINT` in a Dockerfile?',
      options: [
        'ENTRYPOINT sets the fixed executable; CMD provides default arguments that can be overridden',
        'CMD runs at build time; ENTRYPOINT runs at stop time',
        'ENTRYPOINT only works on Alpine Linux',
        'CMD is deprecated',
      ],
      correctIndex: 0,
      explanation: 'Combining ENTRYPOINT with CMD lets you define a base command with overridable flags.',
    },
    {
      id: 'docker-10',
      question: 'In cloud deployments (AWS/GCP), what does a CI/CD pipeline typically do after tests pass?',
      options: [
        'Manually SSHs into laptops',
        'Builds and tags the container image, pushes to a registry, and rolls out to the target service',
        'Deletes the repository history',
        'Disables HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Automated CI/CD builds immutable artifacts, pushes them to a registry, and triggers zero-downtime deploys.',
    },
  ],
  systemDesign: [
    {
      id: 'sd-1',
      question: 'What is the primary role of a Load Balancer in a scalable web architecture?',
      options: [
        'Compile frontend assets',
        'Distribute incoming traffic across multiple healthy backend instances',
        'Replace the database',
        'Store user passwords in plain text',
      ],
      correctIndex: 1,
      explanation: 'Load balancers prevent single-server bottlenecks and route around unhealthy nodes.',
    },
    {
      id: 'sd-2',
      question: 'According to the CAP theorem, during a network partition (P), a distributed data store must choose between:',
      options: [
        'Caching and Pagination',
        'Consistency (C) and Availability (A)',
        'Latency and Throughput',
        'SQL and GraphQL',
      ],
      correctIndex: 1,
      explanation: 'In the presence of a partition, nodes must either reject stale reads/writes (CP) or stay available (AP).',
    },
    {
      id: 'sd-3',
      question: 'Why do high-traffic systems place a CDN (Content Delivery Network) in front of static assets?',
      options: [
        'To cache assets at edge locations close to users, reducing latency and origin load',
        'To run database migrations',
        'To encrypt localStorage',
        'To increase DNS lookup time',
      ],
      correctIndex: 0,
      explanation: 'Edge caching serves JS/CSS/images from geographically nearby PoPs.',
    },
    {
      id: 'sd-4',
      question: 'When should you introduce a message queue (e.g., RabbitMQ, SQS, Kafka) between services?',
      options: [
        'When a user needs an instant synchronous validation error',
        'To decouple slow background tasks (emails, PDF parsing, video processing) from HTTP request latency',
        'To replace all GET endpoints',
        'Only for CSS animations',
      ],
      correctIndex: 1,
      explanation: 'Async queues smooth traffic spikes and keep user-facing API responses fast.',
    },
    {
      id: 'sd-5',
      question: 'What is Horizontal Scaling (Scaling Out)?',
      options: [
        'Upgrading a single server’s RAM and CPU',
        'Adding more server instances behind a load balancer',
        'Increasing font size on mobile',
        'Adding more columns to a table',
      ],
      correctIndex: 1,
      explanation: 'Horizontal scaling adds more machines to share load and improve fault tolerance.',
    },
    {
      id: 'sd-6',
      question: 'What does Database Sharding accomplish?',
      options: [
        'Splits a large dataset horizontally across multiple database nodes by a shard key',
        'Deletes old backups automatically',
        'Converts SQL to HTML',
        'Replaces TLS certificates',
      ],
      correctIndex: 0,
      explanation: 'Sharding partitions rows across servers when a single machine cannot hold or serve the data.',
    },
    {
      id: 'sd-7',
      question: 'Why are stateless REST API servers easier to autoscale than stateful ones?',
      options: [
        'They never use databases',
        'Any server instance can handle any request when session state lives in JWTs or Redis',
        'They skip authentication',
        'They require sticky sessions',
      ],
      correctIndex: 1,
      explanation: 'Stateless nodes can be added or terminated freely without losing user session state.',
    },
    {
      id: 'sd-8',
      question: 'What does Rate Limiting (e.g., Token Bucket) protect an API against?',
      options: [
        'Brute-force abuse, DDoS spikes, and noisy-neighbor resource exhaustion',
        'CSS layout shifts',
        'Syntax errors in TypeScript',
        'Browser cache hits',
      ],
      correctIndex: 0,
      explanation: 'Rate limiting caps requests per client/IP to preserve availability for legitimate users.',
    },
    {
      id: 'sd-9',
      question: 'What is the purpose of a Circuit Breaker in microservices?',
      options: [
        'Shut down the entire cloud account',
        'Fail fast when a downstream dependency is unhealthy instead of piling up hanging threads',
        'Encrypt JWT tokens',
        'Compress JSON payloads',
      ],
      correctIndex: 1,
      explanation: 'Circuit breakers prevent cascading failures across dependent services.',
    },
    {
      id: 'sd-10',
      question: 'Which HTTP status code is most appropriate for a rate-limited request?',
      options: ['200 OK', '404 Not Found', '429 Too Many Requests', '500 Internal Server Error'],
      correctIndex: 2,
      explanation: 'HTTP 429 explicitly signals that the client has exceeded its allowed request rate.',
    },
  ],
  dsa: [
    {
      id: 'dsa-1',
      question: 'What is the time complexity of finding an element in a balanced Binary Search Tree (BST)?',
      options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
      correctIndex: 1,
      explanation: 'Each comparison eliminates half of the remaining subtree in a balanced BST.',
    },
    {
      id: 'dsa-2',
      question: 'Which technique solves "Longest Substring Without Repeating Characters" in O(N) time?',
      options: [
        'Nested brute-force loops',
        'Sliding Window with a Hash Set / Map',
        'Bubble Sort',
        'Depth-First Search on a matrix',
      ],
      correctIndex: 1,
      explanation: 'A sliding window expands right and shrinks left when a duplicate character appears.',
    },
    {
      id: 'dsa-3',
      question: 'Which traversal of a Binary Search Tree yields node values in sorted ascending order?',
      options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
      correctIndex: 1,
      explanation: 'Inorder (Left → Root → Right) visits BST nodes in non-decreasing sorted order.',
    },
    {
      id: 'dsa-4',
      question: 'Which algorithm finds the shortest path in an unweighted graph?',
      options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Kruskal’s Algorithm', 'QuickSort'],
      correctIndex: 1,
      explanation: 'BFS explores vertices layer by layer in order of edge distance from the source.',
    },
    {
      id: 'dsa-5',
      question: 'When is Dynamic Programming applicable to a problem?',
      options: [
        'When the problem has overlapping subproblems and optimal substructure',
        'Only when the input array is sorted',
        'Only for string problems',
        'When O(2^N) time is required',
      ],
      correctIndex: 0,
      explanation: 'Memoizing or tabulating overlapping subproblems avoids recomputing identical states.',
    },
    {
      id: 'dsa-6',
      question: 'What data structure is best suited for finding the K largest elements in a stream of N numbers?',
      options: ['Stack', 'Min-Heap of size K', 'Singly Linked List', 'Queue'],
      correctIndex: 1,
      explanation: 'Maintaining a Min-Heap of size K keeps the K largest elements in O(N log K) time.',
    },
    {
      id: 'dsa-7',
      question: 'What is the worst-case time complexity of looking up a key in a Hash Map?',
      options: ['O(1) average, O(N) worst-case on heavy collisions', 'O(log N) always', 'O(N^2) average', 'O(1) strictly guaranteed with no collisions'],
      correctIndex: 0,
      explanation: 'Good hash functions give O(1) expected lookup, though pathological collisions degrade to O(N).',
    },
    {
      id: 'dsa-8',
      question: 'Which two-pointer pattern detects a cycle in a singly linked list in O(1) extra space?',
      options: [
        'Floyd’s Tortoise and Hare (slow/fast pointers)',
        'Binary Search on linked list',
        'Merge Sort',
        'Prefix Sum',
      ],
      correctIndex: 0,
      explanation: 'A fast pointer moving 2 steps and slow pointer moving 1 step will meet if a cycle exists.',
    },
    {
      id: 'dsa-9',
      question: 'What is the time complexity of Merge Sort across best, average, and worst cases?',
      options: ['O(N)', 'O(N log N)', 'O(N^2)', 'O(log N)'],
      correctIndex: 1,
      explanation: 'Merge Sort always divides the array in half and merges in linear time: O(N log N).',
    },
    {
      id: 'dsa-10',
      question: 'Which data structure supports LIFO (Last-In, First-Out) ordering, ideal for valid parentheses checks?',
      options: ['Queue', 'Stack', 'Heap', 'Trie'],
      correctIndex: 1,
      explanation: 'Stacks push opening brackets and pop to match the most recent unclosed bracket.',
    },
  ],
  fullstack: [
    {
      id: 'fs-1',
      question: 'In Express.js, what is the purpose of calling `next(err)` inside an async controller?',
      options: [
        'Restarts the Node.js process',
        'Forwards the error to the centralized Express error-handling middleware',
        'Sends a 200 OK response',
        'Clears all cookies',
      ],
      correctIndex: 1,
      explanation: 'Passing an error to next(err) delegates formatting and status codes to your error handler.',
    },
    {
      id: 'fs-2',
      question: 'Why should JWT secrets and API keys be stored in `.env` and never hardcoded in frontend React bundles?',
      options: [
        'Frontend JS is shipped to the user’s browser and can be inspected by anyone',
        'React cannot read strings',
        'Browsers block .env files from compiling',
        'JWTs only work in TypeScript',
      ],
      correctIndex: 0,
      explanation: 'Client bundles are public; secrets must remain strictly on the backend server.',
    },
    {
      id: 'fs-3',
      question: 'In React, why should list items have a stable, unique `key` prop instead of using array index on dynamic lists?',
      options: [
        'Array indexes cause TypeScript errors',
        'Stable keys help React reconcile insertions, deletions, and reorders without mixing component state',
        'Keys automatically style the list',
        'Keys disable re-rendering forever',
      ],
      correctIndex: 1,
      explanation: 'React uses keys to track element identity across renders.',
    },
    {
      id: 'fs-4',
      question: 'Which HTTP method is idempotent and typically used to replace or update an existing resource?',
      options: ['POST', 'PUT', 'CONNECT', 'TRACE'],
      correctIndex: 1,
      explanation: 'Repeating an identical PUT request produces the same server state (idempotent), unlike POST.',
    },
    {
      id: 'fs-5',
      question: 'What does `Promise.all([p1, p2, p3])` do compared to awaiting them sequentially?',
      options: [
        'Runs them concurrently and resolves when all succeed, cutting total wait time',
        'Ignores errors from p2 and p3',
        'Executes only p1',
        'Converts promises into synchronous code',
      ],
      correctIndex: 0,
      explanation: 'Independent async I/O calls should run in parallel with Promise.all for lower latency.',
    },
    {
      id: 'fs-6',
      question: 'In Mongoose/MongoDB, what does `.lean()` do on a `find()` query?',
      options: [
        'Deletes empty fields from the database',
        'Returns plain JS objects instead of full Mongoose documents, reducing memory & overhead for reads',
        'Encrypts the query',
        'Enforces strict TypeScript types at runtime',
      ],
      correctIndex: 1,
      explanation: '.lean() skips Mongoose hydration when you only need read-only JSON.',
    },
    {
      id: 'fs-7',
      question: 'What is CORS (Cross-Origin Resource Sharing)?',
      options: [
        'A browser security mechanism controlled by server headers allowing cross-origin API calls',
        'A React state management library',
        'A CSS grid property',
        'A database backup format',
      ],
      correctIndex: 0,
      explanation: 'Servers emit Access-Control-Allow-Origin headers to permit trusted frontend origins.',
    },
    {
      id: 'fs-8',
      question: 'Which status code should a REST API return when authentication is missing or JWT is invalid?',
      options: ['400 Bad Request', '401 Unauthorized', '404 Not Found', '503 Service Unavailable'],
      correctIndex: 1,
      explanation: '401 indicates missing or invalid authentication credentials.',
    },
    {
      id: 'fs-9',
      question: 'In React, what is the purpose of the dependency array `[userId]` in `useEffect`?',
      options: [
        'Runs the effect only on mount and whenever `userId` changes',
        'Prevents the component from rendering',
        'Caches the component in localStorage',
        'Runs the effect on every mouse move',
      ],
      correctIndex: 0,
      explanation: 'The dependency array controls when React re-runs the side effect.',
    },
    {
      id: 'fs-10',
      question: 'Why do we validate request payloads on the backend even when the frontend already validates forms?',
      options: [
        'Attackers can bypass the browser and send direct curl/Postman requests to the API',
        'Frontend validation is only for styling',
        'TypeScript removes all runtime checks on the client',
        'Both A and C are true',
      ],
      correctIndex: 3,
      explanation: 'Client validation improves UX, while backend validation enforces security and data integrity.',
    },
  ],
  career: [
    {
      id: 'car-1',
      question: 'What is Google’s XYZ formula for writing strong engineering resume bullets?',
      options: [
        'Listed [X] tools, worked [Y] hours, attended [Z] meetings',
        'Accomplished [X] as measured by [Y], by doing [Z]',
        'Used [X] language for [Y] months at [Z] company',
        'Built [X] app with [Y] colors and [Z] pages',
      ],
      correctIndex: 1,
      explanation: 'The XYZ formula pairs a clear outcome with quantified impact and the technical action taken.',
    },
    {
      id: 'car-2',
      question: 'Which framework is best for structuring behavioral interview answers (e.g., "Tell me about a tough bug")?',
      options: ['SOLID', 'STAR (Situation, Task, Action, Result)', 'CRUD', 'REST'],
      correctIndex: 1,
      explanation: 'STAR keeps behavioral stories concise, structured, and focused on your personal impact.',
    },
    {
      id: 'car-3',
      question: 'Why do ATS (Applicant Tracking Systems) struggle with multi-column infographic resumes?',
      options: [
        'Parsers read text linearly and can scramble columns, tables, or text inside images',
        'ATS rejects any PDF smaller than 10MB',
        'ATS requires dark mode backgrounds',
        'ATS only accepts Word 97 files',
      ],
      correctIndex: 0,
      explanation: 'Clean single-column text-based PDFs parse accurately into structured ATS fields.',
    },
    {
      id: 'car-4',
      question: 'During a technical coding interview, what should you do BEFORE writing code?',
      options: [
        'Start typing immediately in silence',
        'Clarify constraints/edge cases, discuss brute-force vs optimal approach, and confirm time/space complexity',
        'Ask the interviewer to solve it first',
        'Skip examples completely',
      ],
      correctIndex: 1,
      explanation: 'Communicating trade-offs and edge cases upfront shows structured engineering thinking.',
    },
    {
      id: 'car-5',
      question: 'Which bullet point is strongest for an engineering resume?',
      options: [
        'Worked on backend APIs for a student app',
        'Responsible for database tasks',
        'Engineered indexed PostgreSQL queries and Redis caching, cutting p95 API latency from 420ms to 140ms',
        'Helped the team with Express.js',
      ],
      correctIndex: 2,
      explanation: 'It starts with an active verb, specifies concrete technologies, and quantifies the latency improvement.',
    },
    {
      id: 'car-6',
      question: 'When listing projects on a resume, what makes a project stand out most to recruiters?',
      options: [
        'Generic tutorial clones with no README',
        'Real problem solved, architecture choices, live/GitHub link, and measurable metrics',
        'Listing 25 buzzwords without context',
        'Hiding the tech stack',
      ],
      correctIndex: 1,
      explanation: 'Recruiters look for ownership, real-world utility, and clear technical depth.',
    },
    {
      id: 'car-7',
      question: 'What should you do if you get stuck in a live mock or real technical interview?',
      options: [
        'Stay silent for 5 minutes',
        'Think aloud, test a small concrete example, and explain what invariant you are trying to maintain',
        'Close the browser tab',
        'Guess random syntax',
      ],
      correctIndex: 1,
      explanation: 'Thinking aloud lets the interviewer follow your reasoning and offer helpful nudges.',
    },
    {
      id: 'car-8',
      question: 'How long should an undergraduate or entry-level engineering resume ideally be?',
      options: ['1 concise page', '4–5 pages', '10 pages', 'Half a paragraph'],
      correctIndex: 0,
      explanation: 'A crisp 1-page resume maximizes readability during 10-second recruiter scans.',
    },
    {
      id: 'car-9',
      question: 'Why should you tailor resume keywords to a target Job Description?',
      options: [
        'To align your authentic experience with the exact terminology recruiters and ATS search for',
        'To copy-paste the entire JD in white font',
        'To remove your contact links',
        'To make the PDF unreadable',
      ],
      correctIndex: 0,
      explanation: 'Accurate keyword alignment improves both ATS matching and human relevance.',
    },
    {
      id: 'car-10',
      question: 'What is a great question to ask an interviewer at the end of a technical round?',
      options: [
        'No questions, I’m good',
        'Ask about engineering team workflows, current technical challenges, or onboarding expectations',
        'Ask what the company does',
        'Ask for the answers immediately',
      ],
      correctIndex: 1,
      explanation: 'Thoughtful questions demonstrate genuine curiosity and engineering maturity.',
    },
  ],
};

function selectQuestionsForTask(task: RoadmapTask | null): QuizQuestion[] {
  if (!task) return QUESTION_BANKS.fullstack;
  const text = `${task.title} ${task.description} ${task.category}`.toLowerCase();

  if (text.includes('redis') || text.includes('cache') || text.includes('caching')) {
    return QUESTION_BANKS.redis;
  }
  if (
    text.includes('sql') ||
    text.includes('postgres') ||
    text.includes('mysql') ||
    text.includes('mongo') ||
    text.includes('database') ||
    text.includes('index')
  ) {
    return QUESTION_BANKS.sql;
  }
  if (
    text.includes('docker') ||
    text.includes('kubernetes') ||
    text.includes('aws') ||
    text.includes('cloud') ||
    text.includes('ci/cd') ||
    text.includes('deploy')
  ) {
    return QUESTION_BANKS.docker;
  }
  if (
    task.category === 'System Design' ||
    text.includes('system design') ||
    text.includes('scalab') ||
    text.includes('load balanc') ||
    text.includes('microservice')
  ) {
    return QUESTION_BANKS.systemDesign;
  }
  if (
    task.category === 'DSA' ||
    text.includes('array') ||
    text.includes('string') ||
    text.includes('tree') ||
    text.includes('graph') ||
    text.includes('dynamic programming') ||
    text.includes('dp') ||
    text.includes('dsa')
  ) {
    return QUESTION_BANKS.dsa;
  }
  if (
    task.category === 'Resume' ||
    task.category === 'Interview' ||
    text.includes('resume') ||
    text.includes('ats') ||
    text.includes('interview')
  ) {
    return QUESTION_BANKS.career;
  }

  return QUESTION_BANKS.fullstack;
}

export const RoadmapQuizModal: React.FC<RoadmapQuizModalProps> = ({
  isOpen,
  task,
  onClose,
  onPassed,
}) => {
  const questions = useMemo(() => selectQuestionsForTask(task), [task]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentIdx(0);
      setAnswers({});
      setSubmitted(false);
    }
  }, [isOpen, task?.taskId]);

  if (!isOpen || !task) return null;

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;
  const currentQ = questions[currentIdx];

  const correctCount = questions.reduce(
    (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const passed = correctCount >= 7;

  const handleSelectOption = (optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [currentIdx]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    if (!allAnswered) return;
    setSubmitted(true);
    if (correctCount >= 7) {
      onPassed(correctCount);
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setCurrentIdx(0);
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#111113] border border-white/15 shadow-2xl p-6 text-zinc-100 max-h-[90vh] flex flex-col overflow-hidden before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/60 before:to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4 flex-shrink-0">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" /> 10-Question Verification Quiz • Pass: 7/10
            </span>
            <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base sm:text-lg font-bold text-zinc-50 truncate mt-0.5">
              {task.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-50 hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close quiz"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {!submitted ? (
          <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
            {/* Progress Bar & Question Pills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300 tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-emerald-300 font-semibold tabular-nums">
                  {answeredCount}/{questions.length} answered
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = answers[idx] !== undefined;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`w-7 h-7 rounded-lg text-[11px] font-bold tabular-nums border transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                          : isAnswered
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-zinc-950 text-zinc-400 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Card */}
            <div className="p-5 rounded-xl bg-zinc-950/85 border border-white/10 space-y-4">
              <p className="text-sm font-semibold text-zinc-100 leading-relaxed">
                {currentQ.question}
              </p>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, optIdx) => {
                  const isSelected = answers[currentIdx] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      className={`w-full p-3.5 rounded-xl border text-left text-xs flex items-center gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200 font-semibold'
                          : 'bg-[#111113] border-white/10 text-zinc-300 hover:border-emerald-500/40 hover:text-zinc-100'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center text-[11px] font-bold flex-shrink-0 ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                            : 'bg-zinc-950 border-white/15 text-zinc-400'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Results View */
          <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
            <div
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                passed
                  ? 'bg-emerald-500/10 border-emerald-500/35'
                  : 'bg-rose-500/10 border-rose-500/35'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center border flex-shrink-0 ${
                    passed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-rose-500/20 border-rose-400 text-rose-300'
                  }`}
                >
                  {passed ? <Award className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                    {passed
                      ? `Quiz Passed (${correctCount}/10) — Task Verified!`
                      : `Score: ${correctCount}/10 — Need 7/10 to Pass`}
                  </h3>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {passed
                      ? 'Great job! This task has been marked completed on your roadmap.'
                      : 'Review the explanations below and retry to verify this task.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Question Review */}
            <div className="space-y-2.5">
              {questions.map((q, idx) => {
                const userAnswer = answers[idx];
                const isCorrect = userAnswer === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      isCorrect
                        ? 'bg-emerald-500/[0.04] border-emerald-500/25'
                        : 'bg-rose-500/[0.05] border-rose-500/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-zinc-100">
                        {idx + 1}. {q.question}
                      </span>
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      )}
                    </div>
                    {!isCorrect && (
                      <p className="text-[11px] text-emerald-300">
                        Correct Answer: <strong>{q.options[q.correctIndex]}</strong>
                      </p>
                    )}
                    <p className="text-[11px] text-zinc-400">{q.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3 flex-shrink-0">
          {!submitted ? (
            <>
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-zinc-50 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Previous
              </button>

              <div className="flex items-center gap-2">
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Next <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={!allAnswered}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold shadow-[0_0_20px_-6px_rgba(16,185,129,0.6)] disabled:opacity-40 cursor-pointer"
                >
                  Submit Quiz ({answeredCount}/10)
                </button>
              </div>
            </>
          ) : passed ? (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold cursor-pointer"
            >
              Done &amp; Return to Roadmap
            </button>
          ) : (
            <div className="w-full flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Study More First
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry Quiz
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
