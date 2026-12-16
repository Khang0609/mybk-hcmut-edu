import type { Rule } from 'eslint';

interface FnState {
  hasThrow: boolean;
  hasOkFalseReturn: boolean;
  node: Rule.Node;
}

function isOkFalseReturn(arg: unknown): boolean {
  if (!arg || typeof arg !== 'object') return false;
  const expr = arg as { type?: string; properties?: Array<{ type?: string; key?: { name?: string }; value?: { value?: unknown } }> };
  if (expr.type !== 'ObjectExpression' || !Array.isArray(expr.properties)) return false;
  return expr.properties.some(
    p => p.type === 'Property' && p.key?.name === 'ok' && p.value?.value === false
  );
}

const noDualChannelError: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow throwing and returning { ok: false } in the same function' }
  },
  create(context) {
    const stack: FnState[] = [];
    const enterFn = (node: Rule.Node) => stack.push({ hasThrow: false, hasOkFalseReturn: false, node });
    const exitFn = () => {
      const top = stack.pop();
      if (top && top.hasThrow && top.hasOkFalseReturn) {
        context.report({
          node: top.node,
          message: 'Không trả lỗi song kênh: hàm vừa throw vừa return { ok: false }. Hãy chọn 1 kênh duy nhất.'
        });
      }
    };

    return {
      FunctionDeclaration: enterFn,
      'FunctionDeclaration:exit': exitFn,
      FunctionExpression: enterFn,
      'FunctionExpression:exit': exitFn,
      ArrowFunctionExpression: enterFn,
      'ArrowFunctionExpression:exit': exitFn,
      ThrowStatement() {
        const top = stack[stack.length - 1];
        if (top) top.hasThrow = true;
      },
      ReturnStatement(node) {
        const top = stack[stack.length - 1];
        if (top && isOkFalseReturn(node.argument)) top.hasOkFalseReturn = true;
      }
    };
  }
};

const noTryCatchInFeatures: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow try/catch in UI feature modules; handle errors at core/apiClient boundary' }
  },
  create(context) {
    return {
      TryStatement(node) {
        context.report({
          node,
          message: 'Tránh rào try/catch trong UI/feature. Hãy xử lý boundary tại core/apiClient và trả kết quả rõ ràng.'
        });
      }
    };
  }
};

export const errorContractPlugin = {
  rules: {
    'no-dual-channel-error': noDualChannelError,
    'no-try-catch-in-features': noTryCatchInFeatures
  }
};
