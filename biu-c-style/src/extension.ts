import * as vscode from 'vscode';
import { checkC, Issue } from './checker';

const SEVERITY: Record<Issue['severity'], vscode.DiagnosticSeverity> = {
    error: vscode.DiagnosticSeverity.Error,
    warning: vscode.DiagnosticSeverity.Warning,
    info: vscode.DiagnosticSeverity.Information,
};

export function activate(context: vscode.ExtensionContext): void {
    const collection = vscode.languages.createDiagnosticCollection('c-style');
    context.subscriptions.push(collection);
    const timers = new Map<string, NodeJS.Timeout>();

    const lint = (doc: vscode.TextDocument): void => {
        if (doc.languageId !== 'c') { return; }
        const cfg = vscode.workspace.getConfiguration('cStyle', doc.uri);
        if (!cfg.get<boolean>('enable', true)) { collection.delete(doc.uri); return; }
        let issues: Issue[] = [];
        try {
            issues = checkC(doc.getText(), {
                maxLineLength: cfg.get<number>('maxLineLength', 120),
                maxNesting: cfg.get<number>('maxNesting', 3),
                disabledRules: cfg.get<string[]>('disabledRules', []),
                isHeader: doc.fileName.toLowerCase().endsWith('.h'),
            });
        } catch (err) {
            // A bug in the checker must never break the editor; just show nothing.
            console.error('C Style checker failed:', err);
        }
        collection.set(doc.uri, issues.map(i => {
            const d = new vscode.Diagnostic(
                new vscode.Range(i.line, i.col, i.endLine, Math.max(i.endCol, i.col + 1)),
                i.message,
                SEVERITY[i.severity],
            );
            d.source = 'C Style';
            d.code = i.code;
            return d;
        }));
    };

    const lintLater = (doc: vscode.TextDocument): void => {
        const key = doc.uri.toString();
        const old = timers.get(key);
        if (old) { clearTimeout(old); }
        timers.set(key, setTimeout(() => { timers.delete(key); lint(doc); }, 300));
    };

    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument(lint),
        vscode.workspace.onDidSaveTextDocument(lint),
        vscode.workspace.onDidChangeTextDocument(e => {
            if (vscode.workspace.getConfiguration('cStyle', e.document.uri).get<boolean>('checkOnType', true)) {
                lintLater(e.document);
            }
        }),
        vscode.workspace.onDidCloseTextDocument(doc => collection.delete(doc.uri)),
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('cStyle')) { vscode.workspace.textDocuments.forEach(lint); }
        }),
    );
    vscode.workspace.textDocuments.forEach(lint);
}

export function deactivate(): void { /* nothing to clean up */ }
