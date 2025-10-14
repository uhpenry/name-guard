import { NameReservers } from './reserve';

console.log('\n=== NAME RESERVERS EXAMPLES ===\n');

// Example 1: Basic usage with exact + prefix rules
const guard1 = new NameReservers(['admin', 'sys*']);
console.log('--- Example 1: Basic Rules ---');
console.log("isReserved('admin') →", guard1.isReserved('admin')); // true
console.log("isReserved('system') →", guard1.isReserved('system')); // true
console.log("isReserved('random') →", guard1.isReserved('random')); // false

// Example 2: Suffix + Contains rules
const guard2 = new NameReservers(['*panel', '*test*', 'dashboard']);
console.log('\n--- Example 2: Suffix & Contains ---');
console.log(
  "isReserved('control-panel') →",
  guard2.isReserved('control-panel')
); // true
console.log("isReserved('paneladmin') →", guard2.isReserved('paneladmin')); // false
console.log(
  "isReserved('unit-test-case') →",
  guard2.isReserved('unit-test-case')
); // true
console.log("isReserved('dashboard-x') →", guard2.isReserved('dashboard-x')); // false

// Example 3: Regex rule
const guard3 = new NameReservers([
  { pattern: '^console[0-9]+$', mode: 'regex' },
]);
console.log('\n--- Example 3: Regex ---');
console.log("isReserved('console1') →", guard3.isReserved('console1')); // true
console.log("isReserved('console123') →", guard3.isReserved('console123')); // true
console.log("isReserved('console') →", guard3.isReserved('console')); // false
console.log("isReserved('32323console') →", guard3.isReserved('32323console')); // false

// Example 4: Using bypass list
const guard4 = new NameReservers(['sys*', 'root'], ['sys*'], {
  includeBypass: false,
});
console.log('\n--- Example 4: Bypass List ---');
console.log("isReserved('system32') →", guard4.isReserved('system32')); // false (bypassed)
console.log("isReserved('root') →", guard4.isReserved('root')); // true

// Example 5: includeBypass = true (ignore bypass list)
const guard5 = new NameReservers(['sys*', 'root'], ['sys*'], {
  includeBypass: true,
});
console.log('\n--- Example 5: includeBypass = true ---');
console.log("isReserved('system32') →", guard5.isReserved('system32')); // true
console.log("isReserved('root') →", guard5.isReserved('root')); // true

// Example 6: Using debug helpers
const guard6 = new NameReservers(['admin', '*panel', '*test*'], ['*panel'], {
  includeBypass: false,
});
console.log('\n--- Example 6: Debug Helpers ---');
console.log('User Added:', guard6.getUserAdded());
console.log('Bypass List:', guard6.getBypassList());
console.log('IncludeBypass:', guard6.getIncludeBypass());

// Example 7: getReserved with includeUserAdded
console.log('\n--- Example 7: getReserved(includeUserAdded) ---');
console.log('Reserved without user-added:', guard6.getReserved(false));
console.log('Reserved including user-added:', guard6.getReserved(true));

// Example 8: getAllReservesCsv / PlainText / JSON
console.log('\n--- Example 8: Export Helpers ---');
console.log('CSV:', guard6.getAllReservesCsv(true)); // include user-added
console.log('Plain Text:', guard6.getAllReservesPlainText(true));
console.log('JSON:', guard6.getAllReservesJson(true));

// Example 9: Blocking rule detection
console.log('\n--- Example 9: getBlockingRule ---');
const guard9 = new NameReservers(
  ['admin*', '*panel', '*sys*', { pattern: '^test[0-9]+$', mode: 'regex' }],
  ['*panel']
);
console.log(
  'Blocking rule for "adminpanel":',
  guard9.getBlockingRule('adminpanel')
); // prefix "admin*"
console.log(
  'Blocking rule for "mysystem":',
  guard9.getBlockingRule('mysystem')
); // contains "*sys*"
console.log(
  'Blocking rule for "controlpanel":',
  guard9.getBlockingRule('controlpanel')
); // bypassed → null

// Example 10: Edge cases and combined rules
console.log('\n--- Example 10: Complex Checks ---');
const guard10 = new NameReservers(
  [
    'root', // exact
    'admin*', // prefix
    '*panel', // suffix
    '*sys*', // contains
    { pattern: '^test[0-9]+$', mode: 'regex' }, // regex
  ],
  ['*panel'],
  { includeBypass: false }
);

console.log('root →', guard10.isReserved('root')); // true (exact)
console.log('admin123 →', guard10.isReserved('admin123')); // true (prefix)
console.log('controlpanel →', guard10.isReserved('controlpanel')); // false (suffix bypassed)
console.log('mysystem →', guard10.isReserved('mysystem')); // true (contains)
console.log('test123 →', guard10.isReserved('test123')); // true (regex)
console.log('user123 →', guard10.isReserved('user123')); // false (safe)

console.log('\n--- End of Examples ---\n');
