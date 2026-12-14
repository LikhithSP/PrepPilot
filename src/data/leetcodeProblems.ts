export type CodingDifficulty = 'Easy' | 'Medium' | 'Hard';
export type CodingLanguage = 'javascript' | 'typescript' | 'python' | 'java' | 'cpp';

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface JsTestCase {
  label: string;
  args: any[];
  expected: any;
}

export interface LeetCodeProblem {
  id: string;
  leetcodeNumber: number;
  title: string;
  difficulty: CodingDifficulty;
  tags: string[];
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  functionName: string;
  starterCode: Record<CodingLanguage, string>;
  jsTestCases?: JsTestCase[];
}

export const LEETCODE_PROBLEMS: LeetCodeProblem[] = [
  // ================= EASY =================
  {
    id: 'two-sum',
    leetcodeNumber: 1,
    title: 'Two Sum',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    description:
      'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice. Return the answer in any order.',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] == 9, so return [0, 1].' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Only one valid answer exists.'],
    functionName: 'twoSum',
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  // Write your solution here\n  \n}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {\n  // Write your solution here\n  return [];\n}`,
      python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        # Write your solution here\n        pass`,
      java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Example 1', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: 'Example 2', args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: 'Duplicates', args: [[3, 3], 6], expected: [0, 1] },
    ],
  },
  {
    id: 'valid-parentheses',
    leetcodeNumber: 20,
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    tags: ['String', 'Stack'],
    description:
      "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.\n\nAn input string is valid if:\n1. Open brackets must be closed by the same type of brackets.\n2. Open brackets must be closed in the correct order.\n3. Every close bracket has a corresponding open bracket of the same type.",
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 10^4', "s consists of parentheses only '()[]{}'."],
    functionName: 'isValid',
    starterCode: {
      javascript: `function isValid(s) {\n  // Write your solution here\n  \n}`,
      typescript: `function isValid(s: string): boolean {\n  // Write your solution here\n  return false;\n}`,
      python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        # Write your solution here\n        pass`,
      java: `class Solution {\n    public boolean isValid(String s) {\n        // Write your solution here\n        return false;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    bool isValid(string s) {\n        // Write your solution here\n        return false;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Simple', args: ['()'], expected: true },
      { label: 'Mixed', args: ['()[]{}'], expected: true },
      { label: 'Mismatched', args: ['(]'], expected: false },
      { label: 'Nested', args: ['({[]})'], expected: true },
    ],
  },
  {
    id: 'best-time-stock',
    leetcodeNumber: 121,
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    tags: ['Array', 'Dynamic Programming'],
    description:
      'You are given an array `prices` where `prices[i]` is the price of a given stock on the `i`th day.\n\nYou want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit you can achieve from this transaction. If you cannot achieve any profit, return `0`.',
    examples: [
      { input: 'prices = [7,1,5,3,6,4]', output: '5', explanation: 'Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5.' },
      { input: 'prices = [7,6,4,3,1]', output: '0' },
    ],
    constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
    functionName: 'maxProfit',
    starterCode: {
      javascript: `function maxProfit(prices) {\n  // Write your solution here\n  \n}`,
      typescript: `function maxProfit(prices: number[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def maxProfit(self, prices: list[int]) -> int:\n        pass`,
      java: `class Solution {\n    public int maxProfit(int[] prices) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int maxProfit(vector<int>& prices) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Standard profit', args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { label: 'Decreasing prices', args: [[7, 6, 4, 3, 1]], expected: 0 },
    ],
  },
  {
    id: 'binary-search',
    leetcodeNumber: 704,
    title: 'Binary Search',
    difficulty: 'Easy',
    tags: ['Array', 'Binary Search'],
    description:
      'Given an array of integers `nums` which is sorted in ascending order, and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index. Otherwise, return `-1`.\n\nYou must write an algorithm with `O(log n)` runtime complexity.',
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 10^4', 'All integers in nums are unique.', 'nums is sorted in ascending order.'],
    functionName: 'search',
    starterCode: {
      javascript: `function search(nums, target) {\n  // O(log n) binary search\n  \n}`,
      typescript: `function search(nums: number[], target: number): number {\n  return -1;\n}`,
      python: `class Solution:\n    def search(self, nums: list[int], target: int) -> int:\n        pass`,
      java: `class Solution {\n    public int search(int[] nums, int target) {\n        return -1;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        return -1;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Found', args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { label: 'Missing', args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
    ],
  },
  {
    id: 'valid-anagram',
    leetcodeNumber: 242,
    title: 'Valid Anagram',
    difficulty: 'Easy',
    tags: ['Hash Table', 'String', 'Sorting'],
    description:
      'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.',
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true' },
      { input: 's = "rat", t = "car"', output: 'false' },
    ],
    constraints: ['1 <= s.length, t.length <= 5 * 10^4', 's and t consist of lowercase English letters.'],
    functionName: 'isAnagram',
    starterCode: {
      javascript: `function isAnagram(s, t) {\n  // Write your solution here\n  \n}`,
      typescript: `function isAnagram(s: string, t: string): boolean {\n  return false;\n}`,
      python: `class Solution:\n    def isAnagram(self, s: str, t: str) -> bool:\n        pass`,
      java: `class Solution {\n    public boolean isAnagram(String s, String t) {\n        return false;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    bool isAnagram(string s, string t) {\n        return false;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Valid', args: ['anagram', 'nagaram'], expected: true },
      { label: 'Invalid', args: ['rat', 'car'], expected: false },
    ],
  },
  {
    id: 'contains-duplicate',
    leetcodeNumber: 217,
    title: 'Contains Duplicate',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    description:
      'Given an integer array `nums`, return `true` if any value appears at least twice in the array, and return `false` if every element is distinct.',
    examples: [
      { input: 'nums = [1,2,3,1]', output: 'true' },
      { input: 'nums = [1,2,3,4]', output: 'false' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    functionName: 'containsDuplicate',
    starterCode: {
      javascript: `function containsDuplicate(nums) {\n  // Write your solution here\n  \n}`,
      typescript: `function containsDuplicate(nums: number[]): boolean {\n  return false;\n}`,
      python: `class Solution:\n    def containsDuplicate(self, nums: list[int]) -> bool:\n        pass`,
      java: `class Solution {\n    public boolean containsDuplicate(int[] nums) {\n        return false;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    bool containsDuplicate(vector<int>& nums) {\n        return false;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Has duplicate', args: [[1, 2, 3, 1]], expected: true },
      { label: 'All unique', args: [[1, 2, 3, 4]], expected: false },
    ],
  },

  // ================= MEDIUM =================
  {
    id: 'maximum-subarray',
    leetcodeNumber: 53,
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    tags: ['Array', 'Divide and Conquer', 'Dynamic Programming'],
    description:
      'Given an integer array `nums`, find the subarray with the largest sum, and return its sum.',
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'The subarray [4,-1,2,1] has the largest sum 6.' },
      { input: 'nums = [5,4,-1,7,8]', output: '23' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    functionName: 'maxSubArray',
    starterCode: {
      javascript: `function maxSubArray(nums) {\n  // Kadane's algorithm\n  \n}`,
      typescript: `function maxSubArray(nums: number[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        pass`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Mixed', args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: 'Single negative', args: [[-1]], expected: -1 },
      { label: 'All positive', args: [[5, 4, -1, 7, 8]], expected: 23 },
    ],
  },
  {
    id: 'product-except-self',
    leetcodeNumber: 238,
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    tags: ['Array', 'Prefix Sum'],
    description:
      'Given an integer array `nums`, return an array `answer` such that `answer[i]` is equal to the product of all the elements of `nums` except `nums[i]`.\n\nYou must write an algorithm that runs in `O(n)` time and without using the division operation.',
    examples: [
      { input: 'nums = [1,2,3,4]', output: '[24,12,8,6]' },
      { input: 'nums = [-1,1,0,-3,3]', output: '[0,0,9,0,0]' },
    ],
    constraints: ['2 <= nums.length <= 10^5', '-30 <= nums[i] <= 30', 'Do not use division.'],
    functionName: 'productExceptSelf',
    starterCode: {
      javascript: `function productExceptSelf(nums) {\n  // O(n) prefix & suffix products\n  \n}`,
      typescript: `function productExceptSelf(nums: number[]): number[] {\n  return [];\n}`,
      python: `class Solution:\n    def productExceptSelf(self, nums: list[int]) -> list[int]:\n        pass`,
      java: `class Solution {\n    public int[] productExceptSelf(int[] nums) {\n        return new int[]{};\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> productExceptSelf(vector<int>& nums) {\n        return {};\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Example 1', args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { label: 'With zero', args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
    ],
  },
  {
    id: 'merge-intervals',
    leetcodeNumber: 56,
    title: 'Merge Intervals',
    difficulty: 'Medium',
    tags: ['Array', 'Sorting'],
    description:
      'Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.',
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]' },
    ],
    constraints: ['1 <= intervals.length <= 10^4', 'intervals[i].length == 2'],
    functionName: 'merge',
    starterCode: {
      javascript: `function merge(intervals) {\n  // Sort and merge overlapping ranges\n  \n}`,
      typescript: `function merge(intervals: number[][]): number[][] {\n  return [];\n}`,
      python: `class Solution:\n    def merge(self, intervals: list[list[int]]) -> list[list[int]]:\n        pass`,
      java: `class Solution {\n    public int[][] merge(int[][] intervals) {\n        return new int[][]{};\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<vector<int>> merge(vector<vector<int>>& intervals) {\n        return {};\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Overlapping', args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
      { label: 'Touching', args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
    ],
  },
  {
    id: 'coin-change',
    leetcodeNumber: 322,
    title: 'Coin Change',
    difficulty: 'Medium',
    tags: ['Array', 'Dynamic Programming', 'BFS'],
    description:
      'You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money.\n\nReturn the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return `-1`. You may assume you have an infinite number of each kind of coin.',
    examples: [
      { input: 'coins = [1,2,5], amount = 11', output: '3', explanation: '11 = 5 + 5 + 1' },
      { input: 'coins = [2], amount = 3', output: '-1' },
    ],
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 10^4'],
    functionName: 'coinChange',
    starterCode: {
      javascript: `function coinChange(coins, amount) {\n  // Bottom-up DP\n  \n}`,
      typescript: `function coinChange(coins: number[], amount: number): number {\n  return -1;\n}`,
      python: `class Solution:\n    def coinChange(self, coins: list[int], amount: int) -> int:\n        pass`,
      java: `class Solution {\n    public int coinChange(int[] coins, int amount) {\n        return -1;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int coinChange(vector<int>& coins, int amount) {\n        return -1;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Standard', args: [[1, 2, 5], 11], expected: 3 },
      { label: 'Impossible', args: [[2], 3], expected: -1 },
      { label: 'Zero amount', args: [[1], 0], expected: 0 },
    ],
  },
  {
    id: 'longest-substring-no-repeat',
    leetcodeNumber: 3,
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    tags: ['Hash Table', 'String', 'Sliding Window'],
    description:
      'Given a string `s`, find the length of the longest substring without repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", with the length of 3.' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces.'],
    functionName: 'lengthOfLongestSubstring',
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  // Sliding window\n  \n}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {\n  return 0;\n}`,
      python: `class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        pass`,
      java: `class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'abcabcbb', args: ['abcabcbb'], expected: 3 },
      { label: 'bbbbb', args: ['bbbbb'], expected: 1 },
      { label: 'pwwkew', args: ['pwwkew'], expected: 3 },
    ],
  },
  {
    id: 'number-of-islands',
    leetcodeNumber: 200,
    title: 'Number of Islands',
    difficulty: 'Medium',
    tags: ['Array', 'DFS', 'BFS', 'Union Find'],
    description:
      "Given an `m x n` 2D binary grid `grid` which represents a map of `'1'`s (land) and `'0'`s (water), return the number of islands.\n\nAn island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.",
    examples: [
      {
        input: 'grid = [["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]',
        output: '3',
      },
    ],
    constraints: ['1 <= m, n <= 300', "grid[i][j] is '0' or '1'."],
    functionName: 'numIslands',
    starterCode: {
      javascript: `function numIslands(grid) {\n  // DFS or BFS flood fill\n  \n}`,
      typescript: `function numIslands(grid: string[][]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def numIslands(self, grid: list[list[str]]) -> int:\n        pass`,
      java: `class Solution {\n    public int numIslands(char[][] grid) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int numIslands(vector<vector<char>>& grid) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      {
        label: '3 islands',
        args: [[['1', '1', '0', '0', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '1', '0', '0'], ['0', '0', '0', '1', '1']]],
        expected: 3,
      },
      {
        label: '1 island',
        args: [[['1', '1', '1'], ['0', '1', '0'], ['1', '1', '1']]],
        expected: 1,
      },
    ],
  },

  // ================= HARD =================
  {
    id: 'trapping-rain-water',
    leetcodeNumber: 42,
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    tags: ['Array', 'Two Pointers', 'Dynamic Programming', 'Monotonic Stack'],
    description:
      'Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.',
    examples: [
      { input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' },
      { input: 'height = [4,2,0,3,2,5]', output: '9' },
    ],
    constraints: ['1 <= height.length <= 2 * 10^4', '0 <= height[i] <= 10^5'],
    functionName: 'trap',
    starterCode: {
      javascript: `function trap(height) {\n  // Two-pointer O(n) time, O(1) space\n  \n}`,
      typescript: `function trap(height: number[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def trap(self, height: list[int]) -> int:\n        pass`,
      java: `class Solution {\n    public int trap(int[] height) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int trap(vector<int>& height) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Example 1', args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { label: 'Example 2', args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
    ],
  },
  {
    id: 'median-two-sorted-arrays',
    leetcodeNumber: 4,
    title: 'Median of Two Sorted Arrays',
    difficulty: 'Hard',
    tags: ['Array', 'Binary Search', 'Divide and Conquer'],
    description:
      'Given two sorted arrays `nums1` and `nums2` of size `m` and `n` respectively, return the median of the two sorted arrays.\n\nThe overall run time complexity should be `O(log (m+n))`.',
    examples: [
      { input: 'nums1 = [1,3], nums2 = [2]', output: '2.0' },
      { input: 'nums1 = [1,2], nums2 = [3,4]', output: '2.5' },
    ],
    constraints: ['0 <= m, n <= 1000', '1 <= m + n <= 2000'],
    functionName: 'findMedianSortedArrays',
    starterCode: {
      javascript: `function findMedianSortedArrays(nums1, nums2) {\n  // Binary search partition\n  \n}`,
      typescript: `function findMedianSortedArrays(nums1: number[], nums2: number[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def findMedianSortedArrays(self, nums1: list[int], nums2: list[int]) -> float:\n        pass`,
      java: `class Solution {\n    public double findMedianSortedArrays(int[] nums1, int[] nums2) {\n        return 0.0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {\n        return 0.0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Odd total', args: [[1, 3], [2]], expected: 2 },
      { label: 'Even total', args: [[1, 2], [3, 4]], expected: 2.5 },
    ],
  },
  {
    id: 'edit-distance',
    leetcodeNumber: 72,
    title: 'Edit Distance',
    difficulty: 'Hard',
    tags: ['String', 'Dynamic Programming'],
    description:
      'Given two strings `word1` and `word2`, return the minimum number of operations required to convert `word1` to `word2`.\n\nYou have the following three operations permitted on a word:\n- Insert a character\n- Delete a character\n- Replace a character',
    examples: [
      { input: 'word1 = "horse", word2 = "ros"', output: '3' },
      { input: 'word1 = "intention", word2 = "execution"', output: '5' },
    ],
    constraints: ['0 <= word1.length, word2.length <= 500', 'word1 and word2 consist of lowercase English letters.'],
    functionName: 'minDistance',
    starterCode: {
      javascript: `function minDistance(word1, word2) {\n  // 2D / 1D Dynamic Programming\n  \n}`,
      typescript: `function minDistance(word1: string, word2: string): number {\n  return 0;\n}`,
      python: `class Solution:\n    def minDistance(self, word1: str, word2: str) -> int:\n        pass`,
      java: `class Solution {\n    public int minDistance(String word1, String word2) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int minDistance(string word1, string word2) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'horse -> ros', args: ['horse', 'ros'], expected: 3 },
      { label: 'intention -> execution', args: ['intention', 'execution'], expected: 5 },
    ],
  },
  {
    id: 'word-ladder',
    leetcodeNumber: 127,
    title: 'Word Ladder',
    difficulty: 'Hard',
    tags: ['Hash Table', 'String', 'BFS'],
    description:
      'Given two words, `beginWord` and `endWord`, and a dictionary `wordList`, return the number of words in the shortest transformation sequence from `beginWord` to `endWord` (changing one letter at a time, with each intermediate word in `wordList`), or `0` if no such sequence exists.',
    examples: [
      { input: 'beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]', output: '5' },
      { input: 'beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log"]', output: '0' },
    ],
    constraints: ['1 <= beginWord.length <= 10', '1 <= wordList.length <= 5000'],
    functionName: 'ladderLength',
    starterCode: {
      javascript: `function ladderLength(beginWord, endWord, wordList) {\n  // Shortest path via BFS\n  \n}`,
      typescript: `function ladderLength(beginWord: string, endWord: string, wordList: string[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def ladderLength(self, beginWord: str, endWord: str, wordList: list[str]) -> int:\n        pass`,
      java: `class Solution {\n    public int ladderLength(String beginWord, String endWord, List<String> wordList) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Reachable', args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog']], expected: 5 },
      { label: 'Unreachable', args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log']], expected: 0 },
    ],
  },
  {
    id: 'largest-rectangle-histogram',
    leetcodeNumber: 84,
    title: 'Largest Rectangle in Histogram',
    difficulty: 'Hard',
    tags: ['Array', 'Stack', 'Monotonic Stack'],
    description:
      'Given an array of integers `heights` representing the histogram bar height where the width of each bar is `1`, return the area of the largest rectangle in the histogram.',
    examples: [
      { input: 'heights = [2,1,5,6,2,3]', output: '10' },
      { input: 'heights = [2,4]', output: '4' },
    ],
    constraints: ['1 <= heights.length <= 10^5', '0 <= heights[i] <= 10^4'],
    functionName: 'largestRectangleArea',
    starterCode: {
      javascript: `function largestRectangleArea(heights) {\n  // Monotonic increasing stack\n  \n}`,
      typescript: `function largestRectangleArea(heights: number[]): number {\n  return 0;\n}`,
      python: `class Solution:\n    def largestRectangleArea(self, heights: list[int]) -> int:\n        pass`,
      java: `class Solution {\n    public int largestRectangleArea(int[] heights) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int largestRectangleArea(vector<int>& heights) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Example 1', args: [[2, 1, 5, 6, 2, 3]], expected: 10 },
      { label: 'Example 2', args: [[2, 4]], expected: 4 },
    ],
  },
  {
    id: 'longest-valid-parentheses',
    leetcodeNumber: 32,
    title: 'Longest Valid Parentheses',
    difficulty: 'Hard',
    tags: ['String', 'Dynamic Programming', 'Stack'],
    description:
      "Given a string containing just the characters `'('` and `')'`, return the length of the longest valid (well-formed) parentheses substring.",
    examples: [
      { input: 's = "(()"', output: '2' },
      { input: 's = ")()())"', output: '4' },
    ],
    constraints: ['0 <= s.length <= 3 * 10^4', "s[i] is '(' or ')'."],
    functionName: 'longestValidParentheses',
    starterCode: {
      javascript: `function longestValidParentheses(s) {\n  // Stack or DP\n  \n}`,
      typescript: `function longestValidParentheses(s: string): number {\n  return 0;\n}`,
      python: `class Solution:\n    def longestValidParentheses(self, s: str) -> int:\n        pass`,
      java: `class Solution {\n    public int longestValidParentheses(String s) {\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int longestValidParentheses(string s) {\n        return 0;\n    }\n};`,
    },
    jsTestCases: [
      { label: 'Example 1', args: ['(()'], expected: 2 },
      { label: 'Example 2', args: [')()())'], expected: 4 },
      { label: 'Empty', args: [''], expected: 0 },
    ],
  },
];

export function pickRandomProblem(
  difficulty: CodingDifficulty,
  excludeId?: string
): LeetCodeProblem {
  const pool = LEETCODE_PROBLEMS.filter(
    (p) => p.difficulty === difficulty && p.id !== excludeId
  );
  const candidates = pool.length > 0 ? pool : LEETCODE_PROBLEMS.filter((p) => p.difficulty === difficulty);
  return candidates[Math.floor(Math.random() * candidates.length)];
}
