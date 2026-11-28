import { Rule } from './catalog';
import { Issue, Token } from './types';

/** Collects issues. Rules call it instead of building Issue objects by hand. */
export class Reporter {
    readonly issues: Issue[] = [];

    atToken<Args extends unknown[]>(token: Token, rule: Rule<Args>, ...args: Args): void {
        this.atTokens(token, token, rule, ...args);
    }

    /** Underlines everything from the start of `first` to the end of `last`. */
    atTokens<Args extends unknown[]>(first: Token, last: Token, rule: Rule<Args>, ...args: Args): void {
        this.atPosition(first.line, first.col, last.line, last.endCol, rule, ...args);
    }

    atPosition<Args extends unknown[]>(
        line: number, col: number, endLine: number, endCol: number, rule: Rule<Args>, ...args: Args
    ): void {
        this.issues.push({
            line, col, endLine, endCol, code: rule.code, severity: rule.severity, message: rule.message(...args),
        });
    }
}
