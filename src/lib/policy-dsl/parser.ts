// Policy DSL Parser
// Parses human-readable policy definitions into structured format

import type {
  PolicyDefinition,
  PolicyRule,
  RuleExpression,
  SimpleCondition,
  CompoundCondition,
  FormulaExpression,
  CovenantPolicy,
  CovenantRule,
  BorrowingBasePolicy,
  ARIneligibilityRule,
  RuleOperator,
  ThresholdSchedule,
} from './types';

export interface ParseResult<T = PolicyDefinition> {
  success: boolean;
  policy?: T;
  errors: ParseError[];
  warnings: ParseWarning[];
}

export interface ParseError {
  line?: number;
  column?: number;
  message: string;
  code: string;
}

export interface ParseWarning {
  line?: number;
  message: string;
  suggestion?: string;
}

// Token types for lexer
type TokenType = 
  | 'KEYWORD' | 'IDENTIFIER' | 'STRING' | 'NUMBER' | 'OPERATOR'
  | 'LBRACE' | 'RBRACE' | 'LPAREN' | 'RPAREN' | 'LBRACKET' | 'RBRACKET'
  | 'COLON' | 'COMMA' | 'NEWLINE' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

// Reserved keywords
const KEYWORDS = new Set([
  'COVENANT', 'BORROWING_BASE', 'WATERFALL', 'POLICY',
  'METRIC', 'FORMULA', 'THRESHOLD', 'FREQUENCY', 'RULE',
  'IF', 'THEN', 'ELSE', 'AND', 'OR', 'NOT',
  'ON_BREACH', 'ON_WARNING', 'NOTIFY', 'BLOCK', 'EXCLUDE',
  'ELIGIBLE_AR', 'ELIGIBLE_INVENTORY', 'RESERVES', 'ADVANCE_RATE',
  'INELIGIBILITY_RULES', 'CONCENTRATION', 'SUB_LIMIT',
  'type', 'schedule', 'source', 'capped_at', 'through', 'after', 'value',
]);

const OPERATORS: Record<string, RuleOperator> = {
  '==': 'equals',
  '!=': 'not_equals',
  '>': 'greater_than',
  '>=': 'greater_than_or_equal',
  '<': 'less_than',
  '<=': 'less_than_or_equal',
  'IN': 'in',
  'NOT IN': 'not_in',
  'CONTAINS': 'contains',
  'EXISTS': 'exists',
};

export class PolicyParser {
  private tokens: Token[] = [];
  private position = 0;
  private errors: ParseError[] = [];
  private warnings: ParseWarning[] = [];

  /**
   * Parse a DSL string into a PolicyDefinition
   */
  parse(dslString: string): ParseResult {
    this.reset();
    this.tokens = this.tokenize(dslString);
    
    try {
      const policy = this.parsePolicy();
      return {
        success: this.errors.length === 0,
        policy,
        errors: this.errors,
        warnings: this.warnings,
      };
    } catch (error) {
      this.errors.push({
        message: error instanceof Error ? error.message : 'Unknown parse error',
        code: 'PARSE_ERROR',
      });
      return {
        success: false,
        errors: this.errors,
        warnings: this.warnings,
      };
    }
  }

  /**
   * Parse a covenant-specific DSL
   */
  parseCovenant(dslString: string): ParseResult<CovenantPolicy> {
    const result = this.parse(dslString);
    if (result.policy && result.policy.type === 'covenant') {
      return result as ParseResult<CovenantPolicy>;
    }
    this.errors.push({
      message: 'Expected covenant policy type',
      code: 'TYPE_MISMATCH',
    });
    return {
      success: false,
      errors: this.errors,
      warnings: this.warnings,
    };
  }

  /**
   * Parse a borrowing base DSL
   */
  parseBorrowingBase(dslString: string): ParseResult<BorrowingBasePolicy> {
    const result = this.parse(dslString);
    if (result.policy && result.policy.type === 'borrowing_base') {
      return result as ParseResult<BorrowingBasePolicy>;
    }
    this.errors.push({
      message: 'Expected borrowing_base policy type',
      code: 'TYPE_MISMATCH',
    });
    return {
      success: false,
      errors: this.errors,
      warnings: this.warnings,
    };
  }

  /**
   * Validate a policy definition
   */
  validate(policy: PolicyDefinition): { valid: boolean; errors: ParseError[] } {
    const errors: ParseError[] = [];

    // Required fields
    if (!policy.id) errors.push({ message: 'Policy id is required', code: 'MISSING_FIELD' });
    if (!policy.name) errors.push({ message: 'Policy name is required', code: 'MISSING_FIELD' });
    if (!policy.type) errors.push({ message: 'Policy type is required', code: 'MISSING_FIELD' });
    if (!policy.version) errors.push({ message: 'Policy version is required', code: 'MISSING_FIELD' });
    if (!policy.effectiveDate) errors.push({ message: 'Effective date is required', code: 'MISSING_FIELD' });

    // Validate rules
    if (policy.rules) {
      policy.rules.forEach((rule, index) => {
        if (!rule.id) errors.push({ message: `Rule ${index} missing id`, code: 'MISSING_FIELD' });
        if (!rule.name) errors.push({ message: `Rule ${index} missing name`, code: 'MISSING_FIELD' });
        if (!rule.expression) errors.push({ message: `Rule ${index} missing expression`, code: 'MISSING_FIELD' });
      });
    }

    // Type-specific validation
    if (policy.type === 'covenant') {
      const covenantPolicy = policy as CovenantPolicy;
      if (!covenantPolicy.covenants || covenantPolicy.covenants.length === 0) {
        errors.push({ message: 'Covenant policy must have at least one covenant', code: 'MISSING_FIELD' });
      }
    }

    if (policy.type === 'borrowing_base') {
      const bbPolicy = policy as BorrowingBasePolicy;
      if (!bbPolicy.advanceRates || bbPolicy.advanceRates.length === 0) {
        errors.push({ message: 'Borrowing base policy must have advance rates', code: 'MISSING_FIELD' });
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Convert policy to DSL string
   */
  serialize(policy: PolicyDefinition): string {
    const lines: string[] = [];

    if (policy.type === 'covenant') {
      lines.push(`COVENANT "${policy.name}" {`);
      const covenantPolicy = policy as CovenantPolicy;
      covenantPolicy.covenants?.forEach(covenant => {
        lines.push(`  METRIC ${covenant.metric}`);
        lines.push(`  FORMULA {`);
        lines.push(`    expression: "${covenant.formula.expression}"`);
        lines.push(`  }`);
        lines.push(`  THRESHOLD {`);
        lines.push(`    type: ${covenant.thresholdType}`);
        if (typeof covenant.threshold === 'number') {
          lines.push(`    value: ${covenant.threshold}`);
        } else {
          lines.push(`    schedule: [`);
          covenant.threshold.steps.forEach(step => {
            if (step.through) {
              lines.push(`      { through: "${step.through}", value: ${step.value} },`);
            } else if (step.after) {
              lines.push(`      { after: "${step.after}", value: ${step.value} }`);
            }
          });
          lines.push(`    ]`);
        }
        lines.push(`  }`);
        lines.push(`  FREQUENCY ${covenant.frequency}`);
        lines.push(`  CURE_PERIOD ${covenant.curePeriod} days`);
        lines.push('');
      });
      lines.push('}');
    } else if (policy.type === 'borrowing_base') {
      lines.push(`BORROWING_BASE "${policy.name}" {`);
      const bbPolicy = policy as BorrowingBasePolicy;
      
      if (bbPolicy.arRules && bbPolicy.arRules.length > 0) {
        lines.push(`  ELIGIBLE_AR {`);
        lines.push(`    INELIGIBILITY_RULES {`);
        bbPolicy.arRules.forEach(rule => {
          lines.push(`      RULE "${rule.name}" {`);
          lines.push(`        priority: ${rule.priority}`);
          lines.push(`        action: ${rule.action}`);
          lines.push(`      }`);
        });
        lines.push(`    }`);
        lines.push(`  }`);
      }
      
      lines.push('}');
    } else {
      lines.push(`POLICY "${policy.name}" {`);
      lines.push(`  type: ${policy.type}`);
      lines.push(`  version: "${policy.version}"`);
      lines.push('}');
    }

    return lines.join('\n');
  }

  // ============ Private Methods ============

  private reset(): void {
    this.tokens = [];
    this.position = 0;
    this.errors = [];
    this.warnings = [];
  }

  private tokenize(input: string): Token[] {
    const tokens: Token[] = [];
    let line = 1;
    let column = 1;
    let i = 0;

    while (i < input.length) {
      const char = input[i];

      // Skip whitespace (except newlines)
      if (char === ' ' || char === '\t' || char === '\r') {
        column++;
        i++;
        continue;
      }

      // Newlines
      if (char === '\n') {
        tokens.push({ type: 'NEWLINE', value: '\n', line, column });
        line++;
        column = 1;
        i++;
        continue;
      }

      // Comments (skip to end of line)
      if (char === '/' && input[i + 1] === '/') {
        while (i < input.length && input[i] !== '\n') i++;
        continue;
      }

      // Strings
      if (char === '"' || char === "'") {
        const quote = char;
        let value = '';
        i++;
        column++;
        while (i < input.length && input[i] !== quote) {
          value += input[i];
          i++;
          column++;
        }
        i++; // Skip closing quote
        column++;
        tokens.push({ type: 'STRING', value, line, column });
        continue;
      }

      // Numbers
      if (/[0-9]/.test(char) || (char === '-' && /[0-9]/.test(input[i + 1]))) {
        let value = char;
        i++;
        column++;
        while (i < input.length && /[0-9.]/.test(input[i])) {
          value += input[i];
          i++;
          column++;
        }
        // Handle percentage
        if (input[i] === '%') {
          value += '%';
          i++;
          column++;
        }
        tokens.push({ type: 'NUMBER', value, line, column });
        continue;
      }

      // Identifiers and keywords
      if (/[a-zA-Z_]/.test(char)) {
        let value = char;
        i++;
        column++;
        while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
          value += input[i];
          i++;
          column++;
        }
        const type = KEYWORDS.has(value) ? 'KEYWORD' : 'IDENTIFIER';
        tokens.push({ type, value, line, column });
        continue;
      }

      // Operators
      if (['<', '>', '=', '!', '+', '-', '*', '/'].includes(char)) {
        let value = char;
        if (input[i + 1] === '=' || (char === '-' && input[i + 1] === '>')) {
          value += input[i + 1];
          i++;
          column++;
        }
        tokens.push({ type: 'OPERATOR', value, line, column });
        i++;
        column++;
        continue;
      }

      // Braces and brackets
      const brackets: Record<string, TokenType> = {
        '{': 'LBRACE', '}': 'RBRACE',
        '(': 'LPAREN', ')': 'RPAREN',
        '[': 'LBRACKET', ']': 'RBRACKET',
      };
      if (brackets[char]) {
        tokens.push({ type: brackets[char], value: char, line, column });
        i++;
        column++;
        continue;
      }

      // Colon and comma
      if (char === ':') {
        tokens.push({ type: 'COLON', value: char, line, column });
        i++;
        column++;
        continue;
      }
      if (char === ',') {
        tokens.push({ type: 'COMMA', value: char, line, column });
        i++;
        column++;
        continue;
      }

      // Unknown character - skip
      i++;
      column++;
    }

    tokens.push({ type: 'EOF', value: '', line, column });
    return tokens;
  }

  private parsePolicy(): PolicyDefinition {
    const token = this.peek();
    
    if (token.type === 'KEYWORD') {
      switch (token.value) {
        case 'COVENANT':
          return this.parseCovenantPolicy();
        case 'BORROWING_BASE':
          return this.parseBorrowingBasePolicy();
        case 'POLICY':
          return this.parseGenericPolicy();
        default:
          throw new Error(`Unknown policy type: ${token.value}`);
      }
    }

    throw new Error(`Expected policy definition, got ${token.type}`);
  }

  private parseCovenantPolicy(): CovenantPolicy {
    this.expect('KEYWORD', 'COVENANT');
    const name = this.expect('STRING').value;
    this.expect('LBRACE');

    const covenants: CovenantRule[] = [];
    let metric = '';
    let formula = { expression: '', components: [] };
    let threshold: number | ThresholdSchedule = 0;
    let thresholdType: 'maximum' | 'minimum' = 'maximum';
    let frequency = 'quarterly';
    let curePeriod = 30;

    while (!this.check('RBRACE') && !this.isAtEnd()) {
      this.skipNewlines();
      const token = this.peek();

      if (token.type === 'KEYWORD' && token.value === 'METRIC') {
        this.advance();
        metric = this.expect('IDENTIFIER').value;
      } else if (token.type === 'KEYWORD' && token.value === 'FORMULA') {
        this.advance();
        this.expect('LBRACE');
        while (!this.check('RBRACE')) {
          this.skipNewlines();
          if (this.check('IDENTIFIER') && this.peek().value === 'expression') {
            this.advance();
            this.expect('COLON');
            formula.expression = this.expect('STRING').value;
          }
          this.skipNewlines();
          if (this.check('RBRACE')) break;
          this.advance();
        }
        this.expect('RBRACE');
      } else if (token.type === 'KEYWORD' && token.value === 'THRESHOLD') {
        this.advance();
        this.expect('LBRACE');
        while (!this.check('RBRACE')) {
          this.skipNewlines();
          if (this.check('KEYWORD') && this.peek().value === 'type') {
            this.advance();
            this.expect('COLON');
            thresholdType = this.expect('IDENTIFIER').value as 'maximum' | 'minimum';
          } else if (this.check('KEYWORD') && this.peek().value === 'value') {
            this.advance();
            this.expect('COLON');
            threshold = this.parseNumber();
          } else if (this.check('KEYWORD') && this.peek().value === 'schedule') {
            this.advance();
            this.expect('COLON');
            threshold = this.parseThresholdSchedule();
          }
          this.skipNewlines();
          if (this.check('RBRACE')) break;
          if (!this.check('KEYWORD')) this.advance();
        }
        this.expect('RBRACE');
      } else if (token.type === 'KEYWORD' && token.value === 'FREQUENCY') {
        this.advance();
        frequency = this.expect('IDENTIFIER').value;
      } else if (token.type === 'KEYWORD' && token.value === 'CURE_PERIOD') {
        this.advance();
        curePeriod = this.parseNumber();
        if (this.check('IDENTIFIER') && this.peek().value === 'days') {
          this.advance();
        }
      } else {
        this.advance();
      }
    }

    this.expect('RBRACE');

    // Create covenant rule
    if (metric) {
      covenants.push({
        id: `covenant_${metric}`,
        name: name,
        metric,
        formula: { expression: formula.expression, components: [] },
        thresholdType,
        threshold,
        frequency: frequency as any,
        testDate: 'last day of quarter',
        curePeriod,
        waiverEligible: true,
        breachActions: [],
      });
    }

    return {
      id: `policy_${Date.now()}`,
      type: 'covenant',
      name,
      version: '1.0.0',
      effectiveDate: new Date().toISOString(),
      rules: [],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      covenants,
    };
  }

  private parseBorrowingBasePolicy(): BorrowingBasePolicy {
    this.expect('KEYWORD', 'BORROWING_BASE');
    const name = this.expect('STRING').value;
    this.expect('LBRACE');

    const arRules: ARIneligibilityRule[] = [];
    const inventoryRules: any[] = [];
    const reserves: any[] = [];
    const advanceRates: any[] = [];
    const concentrationLimits: any[] = [];

    while (!this.check('RBRACE') && !this.isAtEnd()) {
      this.skipNewlines();
      const token = this.peek();

      if (token.type === 'KEYWORD' && token.value === 'ELIGIBLE_AR') {
        this.advance();
        this.expect('LBRACE');
        while (!this.check('RBRACE')) {
          this.skipNewlines();
          if (this.check('KEYWORD') && this.peek().value === 'INELIGIBILITY_RULES') {
            this.advance();
            this.expect('LBRACE');
            while (!this.check('RBRACE')) {
              this.skipNewlines();
              if (this.check('KEYWORD') && this.peek().value === 'RULE') {
                const rule = this.parseARRule();
                arRules.push(rule);
              }
              this.skipNewlines();
              if (this.check('RBRACE')) break;
            }
            this.expect('RBRACE');
          }
          this.skipNewlines();
          if (this.check('RBRACE')) break;
          if (!this.check('KEYWORD')) this.advance();
        }
        this.expect('RBRACE');
      } else if (token.type === 'KEYWORD' && token.value === 'ADVANCE_RATE') {
        this.advance();
        this.expect('LBRACE');
        while (!this.check('RBRACE')) {
          this.skipNewlines();
          if (this.check('IDENTIFIER')) {
            const collateralType = this.advance().value;
            this.expect('COLON');
            const rate = this.parseNumber();
            advanceRates.push({
              id: `advance_${collateralType}`,
              collateralType: collateralType === 'base' ? 'ar' : collateralType,
              baseRate: rate,
            });
          }
          this.skipNewlines();
          if (this.check('RBRACE')) break;
        }
        this.expect('RBRACE');
      } else {
        this.advance();
      }
    }

    this.expect('RBRACE');

    return {
      id: `policy_${Date.now()}`,
      type: 'borrowing_base',
      name,
      version: '1.0.0',
      effectiveDate: new Date().toISOString(),
      rules: [],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      arRules,
      inventoryRules,
      reserves,
      advanceRates,
      concentrationLimits,
    };
  }

  private parseARRule(): ARIneligibilityRule {
    this.expect('KEYWORD', 'RULE');
    const name = this.expect('STRING').value;
    this.expect('LBRACE');

    let priority = 1;
    let action: 'exclude' | 'reduce' | 'taint' = 'exclude';
    let threshold: number | undefined;
    let waivable = false;

    while (!this.check('RBRACE')) {
      this.skipNewlines();
      if (this.check('IDENTIFIER')) {
        const field = this.advance().value;
        this.expect('COLON');
        
        if (field === 'priority') {
          priority = this.parseNumber();
        } else if (field === 'action') {
          action = this.expect('IDENTIFIER').value as any;
        } else if (field === 'threshold') {
          threshold = this.parseNumber();
        } else if (field === 'waivable') {
          waivable = this.expect('IDENTIFIER').value === 'true';
        }
      }
      this.skipNewlines();
      if (this.check('RBRACE')) break;
    }

    this.expect('RBRACE');

    return {
      id: `rule_${name.replace(/\s+/g, '_').toLowerCase()}`,
      name,
      condition: { type: 'simple' },
      action,
      priority,
      waivable,
      threshold,
    };
  }

  private parseGenericPolicy(): PolicyDefinition {
    this.expect('KEYWORD', 'POLICY');
    const name = this.expect('STRING').value;
    this.expect('LBRACE');

    let type: any = 'covenant';
    let version = '1.0.0';

    while (!this.check('RBRACE') && !this.isAtEnd()) {
      this.skipNewlines();
      if (this.check('IDENTIFIER')) {
        const field = this.advance().value;
        this.expect('COLON');
        
        if (field === 'type') {
          type = this.expect('IDENTIFIER').value;
        } else if (field === 'version') {
          version = this.expect('STRING').value;
        }
      }
      this.skipNewlines();
      if (this.check('RBRACE')) break;
      if (!this.check('IDENTIFIER')) this.advance();
    }

    this.expect('RBRACE');

    return {
      id: `policy_${Date.now()}`,
      type,
      name,
      version,
      effectiveDate: new Date().toISOString(),
      rules: [],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  private parseThresholdSchedule(): ThresholdSchedule {
    this.expect('LBRACKET');
    const steps: any[] = [];

    while (!this.check('RBRACKET')) {
      this.skipNewlines();
      if (this.check('LBRACE')) {
        this.advance();
        let through: string | undefined;
        let after: string | undefined;
        let value = 0;

        while (!this.check('RBRACE')) {
          this.skipNewlines();
          if (this.check('KEYWORD') || this.check('IDENTIFIER')) {
            const field = this.advance().value;
            this.expect('COLON');
            
            if (field === 'through') {
              through = this.expect('STRING').value;
            } else if (field === 'after') {
              after = this.expect('STRING').value;
            } else if (field === 'value') {
              value = this.parseNumber();
            }
          }
          this.skipNewlines();
          if (this.check('COMMA')) this.advance();
          if (this.check('RBRACE')) break;
        }
        this.expect('RBRACE');
        steps.push({ through, after, value });
      }
      this.skipNewlines();
      if (this.check('COMMA')) this.advance();
      if (this.check('RBRACKET')) break;
    }

    this.expect('RBRACKET');
    return { steps };
  }

  private parseNumber(): number {
    const token = this.advance();
    let value = token.value;
    
    // Handle percentage
    if (value.endsWith('%')) {
      return parseFloat(value.slice(0, -1)) / 100;
    }
    
    return parseFloat(value);
  }

  private skipNewlines(): void {
    while (this.check('NEWLINE')) {
      this.advance();
    }
  }

  private peek(): Token {
    return this.tokens[this.position] || { type: 'EOF', value: '', line: 0, column: 0 };
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.position++;
    return this.tokens[this.position - 1];
  }

  private check(type: TokenType, value?: string): boolean {
    const token = this.peek();
    if (token.type !== type) return false;
    if (value !== undefined && token.value !== value) return false;
    return true;
  }

  private expect(type: TokenType, value?: string): Token {
    if (this.check(type, value)) {
      return this.advance();
    }
    const token = this.peek();
    throw new Error(`Expected ${type}${value ? ` "${value}"` : ''}, got ${token.type} "${token.value}" at line ${token.line}`);
  }

  private isAtEnd(): boolean {
    return this.peek().type === 'EOF';
  }
}

// Export singleton instance
export const policyParser = new PolicyParser();
