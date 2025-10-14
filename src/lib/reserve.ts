interface Options {
  /**
   * Whether to include bypassed names in the reserved list.
   * Default: `false`
   */
  includeBypass?: boolean;
}

/**
 * A rule can be:
 * - A string with optional `*` wildcard markers (`admin*`, `*panel`, `*word*`)
 * - An object rule with explicit pattern and mode.
 */
type Rule =
  | string
  | {
      /** The string or regex pattern to match */
      pattern: string;
      /** Matching mode for the rule */
      mode: 'exact' | 'prefix' | 'suffix' | 'contains' | 'regex';
    };

/**
 * NameReservers is used to check if a username (or string)
 * matches against a reserved list of words.
 *
 * Supports:
 * - Exact matches (`word`)
 * - Prefix rules (`word*`)
 * - Suffix rules (`*word`)
 * - Contains rules (`*word*`)
 * - Regex rules (`{ pattern: '^root[0-9]+$', mode: 'regex' }`)
 *
 * Example:
 * ```ts
 * const guard = new NameReservers(['admin*', '*panel']);
 * guard.isReserved('admin123'); // true
 * guard.isReserved('controlpanel'); // true
 * ```
 */
export class NameReservers {
  private exactRules: Set<string>;
  private prefixRules: string[];
  private suffixRules: string[];
  private containsRules: string[];
  private regexRules: string[];
  private bypassList: string[];
  private includeBypass: boolean;
  private userAdded: Rule[];

  constructor(newList: Rule[] = [], bypassList: string[] = [], options: Options = {}) {
    this.includeBypass = options.includeBypass ?? false;
    this.userAdded = newList.map((n) => typeof n === 'string' ? this.normalizeRule(n) : n);

    const allRules = this.userAdded;

    this.regexRules = [];
    this.prefixRules = [];
    this.suffixRules = [];
    this.containsRules = [];
    this.exactRules = new Set();

    allRules.forEach((rule) => {
      if (typeof rule === 'string') {
        this.exactRules.add(rule.toLowerCase());
        return;
      }
      const p = rule.pattern.toLowerCase();
      switch (rule.mode) {
        case 'exact':
          this.exactRules.add(p);
          break;
        case 'prefix':
          this.prefixRules.push(p);
          break;
        case 'suffix':
          this.suffixRules.push(p);
          break;
        case 'contains':
          this.containsRules.push(p);
          break;
        case 'regex':
          this.regexRules.push(p);
          break;
      }
    });

    this.bypassList = bypassList.map((n) => n.toLowerCase());
  }

  private normalizeRule(name: string): Rule {
    if (name.startsWith('*') && name.endsWith('*')) {
      return { pattern: name.slice(1, -1), mode: 'contains' };
    } else if (name.startsWith('*')) {
      return { pattern: name.slice(1), mode: 'suffix' };
    } else if (name.endsWith('*')) {
      return { pattern: name.slice(0, -1), mode: 'prefix' };
    }
    return { pattern: name, mode: 'exact' };
  }

  private isBypassed(pattern: string) {
    return !this.includeBypass && this.bypassList.includes(pattern);
  }

  isReserved(name: string): boolean {
    if (!name) return false;
    return !!this.getBlockingRule(name);
  }

  getBlockingRule(name: string): Rule | null {
    if (!name) return null;
    const lowered = name.toLowerCase();

    if (this.exactRules.has(lowered) && !this.isBypassed(lowered))
      return lowered;

    for (const prefix of this.prefixRules) {
      if (lowered.startsWith(prefix) && !this.isBypassed(prefix))
        return { pattern: prefix, mode: 'prefix' };
    }
    for (const suffix of this.suffixRules) {
      if (lowered.endsWith(suffix) && !this.isBypassed(suffix))
        return { pattern: suffix, mode: 'suffix' };
    }
    for (const substr of this.containsRules) {
      if (lowered.includes(substr) && !this.isBypassed(substr))
        return { pattern: substr, mode: 'contains' };
    }
    for (const pattern of this.regexRules) {
      if (new RegExp(pattern).test(lowered) && !this.isBypassed(pattern))
        return { pattern, mode: 'regex' };
    }

    return null;
  }

  getReserved(includeNewLists = false): Rule[] {
    const rules: Rule[] = [];

    const sources = [
      { list: this.exactRules, mode: 'exact' },
      { list: this.prefixRules, mode: 'prefix' },
      { list: this.suffixRules, mode: 'suffix' },
      { list: this.containsRules, mode: 'contains' },
      { list: this.regexRules, mode: 'regex' },
    ] as const;

    for (const { list, mode } of sources) {
      list.forEach((r) => {
        if (!this.isBypassed(r)) {
          rules.push({ pattern: r, mode });
        }
      });
    }

    if (includeNewLists) {
      this.userAdded.forEach((rule) => {
        rules.push(
          typeof rule === 'string' ? { pattern: rule, mode: 'exact' } : rule
        );
      });
    }

    return rules;
  }

  getAllReservesCsv(includeNewLists = false): string {
    return this.getReserved(includeNewLists)
      .map((r) => (typeof r === 'string' ? r : this.formatRule(r)))
      .join(',');
  }

  getAllReservesPlainText(includeNewLists = false): string {
    return this.getReserved(includeNewLists)
      .map((r) => (typeof r === 'string' ? r : this.formatRule(r)))
      .join('\n');
  }

  getAllReservesJson(includeNewLists = false): string[] {
    const rules: string[] = [];
    const reservedRules = includeNewLists
      ? this.getReserved()
      : this.getReserved().filter((r) => !this.userAdded.includes(r));
    reservedRules.forEach((r) => {
      rules.push(typeof r === 'string' ? r : this.formatRule(r));
    });
    return rules;
  }

  private formatRule(rule: Exclude<Rule, string>): string {
    switch (rule.mode) {
      case 'prefix':
        return rule.pattern + '*';
      case 'suffix':
        return '*' + rule.pattern;
      case 'contains':
        return '*' + rule.pattern + '*';
      case 'regex':
        return `regex:${rule.pattern}`;
      default:
        return rule.pattern;
    }
  }

  getUserAdded(): Rule[] {
    return this.userAdded;
  }

  getBypassList(): string[] {
    return this.bypassList;
  }

  getIncludeBypass(): boolean {
    return this.includeBypass;
  }
}
