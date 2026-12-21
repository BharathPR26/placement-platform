// Each function receives one input. Test cases are practice feedback, not a trusted exam.
export const problems=[
  ['Sum the even integers in the array. Return zero for an empty array.',[[[1,2,4],6],[[],0],[[-2,3,6],4]],'Accumulate only values divisible by two.'],
  ['Return the first negative number, or null when none exists.',[[[2,-3,-4],-3],[[],null],[[0,4],null]],'Scan from left to right and return immediately on a negative value.'],
  ['Count the vowels a, e, i, o and u in a string. Ignore case.',[['Java',2],['AEIOU',5],['sky',0]],'Convert to lowercase and test membership for each character.'],
  ['Return the second largest distinct integer or null if it does not exist.',[[[3,7,7,1],3],[[1,1],null],[[-8,-1,-4],-4]],'Keep two distinct maxima or sort the unique values numerically.'],
  ['Return true if any two different positions sum to zero.',[[[1,2,-1],true],[[0],false],[[0,0],true],[[1,2],false]],'Look for the negative of each value in a set of earlier values.'],
  ['Return the first character occurring once, or null. Input is lowercase English.',[['swiss','w'],['aabb',null],['aabcc','b']],'Count occurrences before scanning in original order.'],
  ['Return the largest sum of a nonempty contiguous subarray. Input has at least one integer.',[[[-2,1,-3,4,-1,2,1,-5],6],[[-3,-1],-1],[[2,3],5]],'Track the best sum ending here and the best seen anywhere.'],
  ['Return true only for properly balanced and nested brackets. Input contains only ()[]{}.',[['([])',true],['([)]',false],['',true],[']',false],['((',false]],'Push each opener and check every closer against the stack top.'],
  ['Return the length of the longest substring without repeated characters. Input is lowercase English.',[['abba',2],['',0],['abcabcbb',3],['pwwkew',3]],'Maintain a sliding window and move its left edge past duplicates.'],
  ['Count contiguous, nonempty subarrays whose sum is zero. Values can be negative.',[[[1,-1,0],3],[[0,0,0],6],[[2,-2,2,-2],4],[[1,2,3],0]],'Count earlier occurrences of each running sum. Start with one occurrence of zero.']
];

