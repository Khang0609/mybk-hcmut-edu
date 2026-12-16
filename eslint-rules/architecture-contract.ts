import type { Rule } from 'eslint';

const DKMH_TABLES = new Set([
  'dkmh_periods',
  'dkmh_course_catalog',
  'dkmh_groups',
  'dkmh_schedules',
  'dkmh_registrations',
  'dkmh_history'
]);

function getEnclosingFnName(ancestors: ReadonlyArray<unknown>): string {
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const n = ancestors[i] as { type?: string; id?: { name?: string }; parent?: { type?: string; id?: { name?: string } } };
    if (n.type === 'FunctionDeclaration' && n.id?.name) return n.id.name;
    if ((n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression') && n.parent?.type === 'VariableDeclarator' && n.parent.id?.name) {
      return n.parent.id.name;
    }
  }
  return '';
}

const noInlineDbPrepare: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require db.prepare() calls in repositories to live inside prepare* factory functions' }
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee as { type?: string; object?: { name?: string }; property?: { name?: string } };
        if (callee.type !== 'MemberExpression' || callee.object?.name !== 'db' || callee.property?.name !== 'prepare') {
          return;
        }
        const fnName = getEnclosingFnName(context.sourceCode.getAncestors(node));
        if (!fnName.startsWith('prepare')) {
          context.report({
            node,
            message: 'Không gọi db.prepare() trực tiếp trong hàm truy vấn/mutation. Hãy cache statement trong hàm prepare*().'
          });
        }
      }
    };
  }
};

function extractSqlString(node: { type?: string; value?: unknown; quasis?: Array<{ value: { raw: string } }> }): string | null {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && Array.isArray(node.quasis)) {
    return node.quasis.map(q => q.value.raw).join(' ');
  }
  return null;
}

const noCrossModuleSqlJoin: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow cross-module SQL JOINs in DKMH repository queries' }
  },
  create(context) {
    const filename = context.filename.replace(/\\/g, '/').toLowerCase();
    const isDkmhRepo = filename.includes('dkmh');
    if (!isDkmhRepo) return {};

    return {
      'Literal, TemplateLiteral'(node: Rule.Node) {
        const sql = extractSqlString(node as unknown as { type?: string; value?: unknown; quasis?: Array<{ value: { raw: string } }> });
        if (!sql || !/\bJOIN\b/i.test(sql)) return;
        const matches = sql.matchAll(/\bJOIN\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi);
        for (const m of matches) {
          const table = (m[1] ?? '').toLowerCase();
          if (table && !DKMH_TABLES.has(table)) {
            context.report({
              node,
              message: `Cấm SQL JOIN chéo module sang bảng '${table}'. Giao tiếp giữa module phải đi qua Service.`
            });
          }
        }
      }
    };
  }
};

export const architectureContractPlugin = {
  rules: {
    'no-inline-db-prepare': noInlineDbPrepare,
    'no-cross-module-sql-join': noCrossModuleSqlJoin
  }
};
