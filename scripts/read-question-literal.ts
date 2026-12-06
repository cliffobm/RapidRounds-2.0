import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Read embedded prototype content without importing client pages or executing
// their code. Reject new non-literal expressions instead of silently skipping.
export function readQuestionLiteral(file: string, variable: string): unknown {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  let initializer: ts.Expression | undefined
  const visit = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === variable
    )
      initializer = node.initializer
    ts.forEachChild(node, visit)
  }
  visit(source)
  if (!initializer) throw new Error(`${file}: missing literal ${variable}`)
  const literal = (node: ts.Expression): unknown => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
      return node.text
    if (ts.isNumericLiteral(node)) return Number(node.text)
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false
    if (node.kind === ts.SyntaxKind.NullKeyword) return null
    if (
      ts.isAsExpression(node) ||
      ts.isTypeAssertionExpression(node) ||
      ts.isParenthesizedExpression(node)
    )
      return literal(node.expression)
    if (ts.isArrayLiteralExpression(node))
      return node.elements.map((e) => literal(e as ts.Expression))
    if (ts.isObjectLiteralExpression(node))
      return Object.fromEntries(
        node.properties.map((p) => {
          if (
            !ts.isPropertyAssignment(p) ||
            !(
              ts.isIdentifier(p.name) ||
              ts.isStringLiteral(p.name) ||
              ts.isNumericLiteral(p.name)
            )
          )
            throw new Error(`${file}: unsupported prototype property`)
          return [p.name.text, literal(p.initializer)]
        })
      )
    throw new Error(
      `${file}: ${variable} must contain literal data only (${ts.SyntaxKind[node.kind]})`
    )
  }
  return literal(initializer)
}
