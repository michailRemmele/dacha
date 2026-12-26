const path = require('node:path');
const ts = require('typescript');

const findFieldImports = (source, engine) => {
  const decorators = new Set();

  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      statement.importClause?.isTypeOnly
    ) {
      continue;
    }

    const request = statement.moduleSpecifier.text;
    if (engine) {
      const resolved = path.resolve(path.dirname(source.fileName), request);
      if (resolved !== path.join(engine, 'engine/decorators')) {
        continue;
      }
    } else if (request !== 'dacha') {
      continue;
    }

    const bindings = statement.importClause?.namedBindings;
    if (!bindings) {
      continue;
    }

    if (ts.isNamespaceImport(bindings)) {
      decorators.add(bindings.name.text + '.DefineField');
      continue;
    }

    for (const item of bindings.elements) {
      if (
        !item.isTypeOnly &&
        (item.propertyName ?? item.name).text === 'DefineField'
      ) {
        decorators.add(item.name.text);
      }
    }
  }

  return decorators;
};

const readComment = (member) => {
  const doc = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc).at(-1);
  if (
    !doc?.comment ||
    doc.tags?.some((tag) => tag.tagName.text === 'internal')
  ) {
    return;
  }

  const text =
    typeof doc.comment === 'string'
      ? doc.comment
      : doc.comment
          .map((part) => {
            if (part.kind === ts.SyntaxKind.JSDocText) {
              return part.text;
            }

            return part.text.replace(/^\s*\|\s*/, '') || part.name?.getText();
          })
          .join('');

  return text
    .trim()
    .split(/\r?\n\s*\r?\n/)[0]
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ');
};

const describeMember = (member) => {
  const text = readComment(member);
  if (text || !(ts.isGetAccessor(member) || ts.isSetAccessor(member))) {
    return text;
  }

  const isOtherHalf = ts.isGetAccessor(member)
    ? ts.isSetAccessor
    : ts.isGetAccessor;
  const other = member.parent.members.find(
    (candidate) =>
      isOtherHalf(candidate) &&
      candidate.name.getText() === member.name.getText() &&
      !(ts.getCombinedModifierFlags(candidate) & ts.ModifierFlags.Static),
  );
  return other && readComment(other);
};

// Leave dynamic options alone. They can supply a description at runtime.
const canDescribe = (options) =>
  ts.isObjectLiteralExpression(options) &&
  options.properties.every(
    (property) =>
      property.name &&
      !ts.isComputedPropertyName(property.name) &&
      property.name.text !== 'description',
  );

const createFieldTransformer = (engine) => (context) => (source) => {
  const decorators = findFieldImports(source, engine);
  if (!decorators.size) {
    return source;
  }

  const { factory } = context;
  const visitDecorator = (node) => {
    if (!ts.isDecorator(node) || !ts.isCallExpression(node.expression)) {
      return node;
    }

    const call = node.expression;
    if (
      !decorators.has(call.expression.getText(source)) ||
      call.arguments.length > 1
    ) {
      return node;
    }

    const options =
      call.arguments[0] ?? factory.createObjectLiteralExpression();
    if (!canDescribe(options)) {
      return node;
    }

    const description = describeMember(node.parent);
    if (!description) {
      return node;
    }

    const next = factory.updateObjectLiteralExpression(options, [
      ...options.properties,
      factory.createPropertyAssignment(
        'description',
        factory.createStringLiteral(description),
      ),
    ]);
    return factory.updateDecorator(
      node,
      factory.updateCallExpression(call, call.expression, call.typeArguments, [
        next,
      ]),
    );
  };

  // Only visit module-level classes. Nested declarations may shadow the import.
  const visitMember = (member) => {
    if (!ts.isClassElement(member) || !ts.canHaveDecorators(member)) {
      return member;
    }
    return ts.visitEachChild(member, visitDecorator, context);
  };

  return ts.visitEachChild(
    source,
    (statement) => {
      if (!ts.isClassDeclaration(statement)) {
        return statement;
      }
      return ts.visitEachChild(statement, visitMember, context);
    },
    context,
  );
};

module.exports = createFieldTransformer;
